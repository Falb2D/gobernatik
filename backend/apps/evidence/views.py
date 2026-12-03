import mimetypes

from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework import generics, serializers, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.assessments.models import Assessment
from apps.frameworks.cobit2019 import OBJECTIVES_BY_CODE

from .models import Evidence


class EvidenceSerializer(serializers.ModelSerializer):
    has_file = serializers.SerializerMethodField()
    download_url = serializers.SerializerMethodField()

    class Meta:
        model = Evidence
        fields = (
            "id",
            "assessment",
            "objective_code",
            "title",
            "evidence_type",
            "reference_url",
            "original_filename",
            "notes",
            "verified",
            "has_file",
            "download_url",
            "created_at",
        )
        read_only_fields = (
            "id",
            "assessment",
            "original_filename",
            "has_file",
            "download_url",
            "created_at",
        )

    def get_has_file(self, obj: Evidence) -> bool:
        return bool(obj.file)

    def get_download_url(self, obj: Evidence) -> str | None:
        return f"/api/evidences/{obj.id}/download/" if obj.file else None

    def validate_objective_code(self, value: str) -> str:
        code = value.strip().upper()
        if code not in OBJECTIVES_BY_CODE:
            raise serializers.ValidationError("Código de objetivo COBIT inválido.")
        return code


@method_decorator(never_cache, name="dispatch")
class AssessmentEvidenceListView(generics.ListCreateAPIView):
    serializer_class = EvidenceSerializer
    parser_classes = (JSONParser, MultiPartParser, FormParser)

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        self.assessment = get_object_or_404(
            Assessment, pk=kwargs["assessment_id"], organization__owner=request.user
        )

    def get_queryset(self):
        qs = self.assessment.evidences.all()
        obj_code = (self.request.query_params.get("objective_code") or "").strip().upper()
        if obj_code:
            qs = qs.filter(objective_code=obj_code)
        return qs

    def perform_create(self, serializer):
        uploaded = self.request.FILES.get("file")
        extra = {}
        if uploaded:
            extra["file"] = uploaded
            extra["original_filename"] = uploaded.name[:255]
        serializer.save(assessment=self.assessment, **extra)


@method_decorator(never_cache, name="dispatch")
class EvidenceDetailView(APIView):
    def delete(self, request, pk: int):
        evidence = get_object_or_404(Evidence, pk=pk, assessment__organization__owner=request.user)
        if evidence.file:
            evidence.file.close()
            evidence.file.delete(save=False)
        evidence.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@method_decorator(never_cache, name="dispatch")
class EvidenceDownloadView(APIView):
    def get(self, request, pk: int):
        evidence = get_object_or_404(Evidence, pk=pk, assessment__organization__owner=request.user)
        if not evidence.file:
            return Response(
                {"detail": "Esta evidencia no tiene archivo adjunto."},
                status=status.HTTP_404_NOT_FOUND,
            )
        filename = evidence.original_filename or evidence.file.name.split("/")[-1]
        with evidence.file.open("rb") as fh:
            content = fh.read()
        mime_type, _ = mimetypes.guess_type(filename)
        response = HttpResponse(content, content_type=mime_type or "application/octet-stream")
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response
