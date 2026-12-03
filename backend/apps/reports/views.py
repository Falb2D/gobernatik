from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.utils.text import slugify
from django.views.decorators.cache import never_cache
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.assessments.models import Assessment
from apps.assessments.services import build_assessment_analytics
from apps.diagnosis.models import DesignProfile
from apps.evidence.views import EvidenceSerializer
from apps.frameworks.cobit2019 import compute_cobit_prioritization, default_design_factors
from apps.improvement.views import ImprovementActionSerializer

from .docx_builder import build_docx_report
from .pdf_builder import build_pdf_report


def _build_report_payload(assessment: Assessment) -> dict:
    org = assessment.organization
    profile = DesignProfile.objects.filter(organization=org).first()
    prioritization = compute_cobit_prioritization(
        profile.design_factors if profile else default_design_factors()
    )
    analytics = build_assessment_analytics(assessment)
    evidences = EvidenceSerializer(assessment.evidences.all(), many=True).data
    actions = ImprovementActionSerializer(assessment.improvement_actions.all(), many=True).data
    return {
        "organization": {
            "id": org.id,
            "name": org.name,
            "sector": org.sector,
            "scope": org.scope,
            "context": org.context,
        },
        "design_prioritization": {
            "top_alignment_goals": prioritization["cascade"]["alignment_goals"][:5],
            "top_prioritized_objectives": prioritization["prioritized_objectives"][:10],
        },
        "assessment": analytics,
        "evidences": list(evidences),
        "actions": list(actions),
    }


@method_decorator(never_cache, name="dispatch")
class AssessmentReportSummaryView(APIView):
    def get(self, request, assessment_id: int):
        assessment = get_object_or_404(
            Assessment, pk=assessment_id, organization__owner=request.user
        )
        return Response(_build_report_payload(assessment))


@method_decorator(never_cache, name="dispatch")
class AssessmentExportDocxView(APIView):
    def get(self, request, assessment_id: int):
        assessment = get_object_or_404(
            Assessment, pk=assessment_id, organization__owner=request.user
        )
        payload = _build_report_payload(assessment)
        content = build_docx_report(payload)
        filename = f"informe-cobit-{slugify(assessment.organization.name) or 'gobernatik'}.docx"
        response = HttpResponse(
            content,
            content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        )
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response


@method_decorator(never_cache, name="dispatch")
class AssessmentExportPdfView(APIView):
    def get(self, request, assessment_id: int):
        assessment = get_object_or_404(
            Assessment, pk=assessment_id, organization__owner=request.user
        )
        payload = _build_report_payload(assessment)
        content = build_pdf_report(payload)
        filename = f"informe-cobit-{slugify(assessment.organization.name) or 'gobernatik'}.pdf"
        response = HttpResponse(content, content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response
