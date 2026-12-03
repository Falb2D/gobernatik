from collections.abc import Mapping

from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework import generics, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.frameworks.cobit2019 import OBJECTIVES_BY_CODE
from apps.organizations.models import Organization

from .models import Assessment, ObjectiveEvaluation
from .services import (
    build_assessment_analytics,
    compute_current_level_from_practices,
    ensure_assessment_objectives,
)


class AssessmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assessment
        fields = ("id", "title", "status", "notes", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")


@method_decorator(never_cache, name="dispatch")
class AssessmentListView(generics.ListCreateAPIView):
    serializer_class = AssessmentSerializer

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        self.organization = get_object_or_404(
            Organization, pk=kwargs["organization_id"], owner=request.user
        )

    def get_queryset(self):
        return self.organization.assessments.all()

    def perform_create(self, serializer):
        assessment = serializer.save(organization=self.organization)
        ensure_assessment_objectives(assessment)


@method_decorator(never_cache, name="dispatch")
class AssessmentDetailView(APIView):
    """Detalle completo de una evaluación con sus 40 objetivos, brechas y resumen por dominio."""

    def _get_assessment(self, request, pk: int) -> Assessment:
        return get_object_or_404(Assessment, pk=pk, organization__owner=request.user)

    def get(self, request, pk: int):
        assessment = self._get_assessment(request, pk)
        return Response(build_assessment_analytics(assessment))

    def put(self, request, pk: int):
        assessment = self._get_assessment(request, pk)
        serializer = AssessmentSerializer(assessment, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(build_assessment_analytics(assessment))

    def delete(self, request, pk: int):
        assessment = self._get_assessment(request, pk)
        assessment.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@method_decorator(never_cache, name="dispatch")
class AssessmentInitializeScopeView(APIView):
    """Recalcula o actualiza el alcance de objetivos en una evaluación."""

    def post(self, request, pk: int):
        assessment = get_object_or_404(Assessment, pk=pk, organization__owner=request.user)
        selected_codes = request.data.get("objective_codes")
        if selected_codes is not None:
            if not isinstance(selected_codes, list):
                return Response(
                    {"detail": "objective_codes debe ser una lista de códigos COBIT."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            ensure_assessment_objectives(
                assessment, selected_codes=selected_codes, replace_scope=True
            )
        else:
            ensure_assessment_objectives(assessment, replace_scope=True)

        if assessment.status == Assessment.STATUS_DRAFT:
            assessment.status = Assessment.STATUS_IN_PROGRESS
            assessment.save(update_fields=["status", "updated_at"])

        return Response(build_assessment_analytics(assessment))


@method_decorator(never_cache, name="dispatch")
class ObjectiveEvaluationUpdateView(APIView):
    """Actualiza alcance, nivel objetivo, cuestionario de prácticas y notas de un objetivo."""

    def put(self, request, pk: int, code: str):
        assessment = get_object_or_404(Assessment, pk=pk, organization__owner=request.user)
        obj_code = code.upper()
        if obj_code not in OBJECTIVES_BY_CODE:
            return Response(
                {"detail": f"Objetivo COBIT '{code}' inválido."},
                status=status.HTTP_404_NOT_FOUND,
            )

        ev, _ = ObjectiveEvaluation.objects.get_or_create(
            assessment=assessment,
            objective_code=obj_code,
        )

        data = request.data
        if not isinstance(data, Mapping):
            return Response(
                {"detail": "Formato de datos inválido."}, status=status.HTTP_400_BAD_REQUEST
            )

        if "in_scope" in data:
            ev.in_scope = bool(data["in_scope"])
        if "target_level" in data:
            try:
                tgt = int(data["target_level"])
            except (TypeError, ValueError):
                return Response(
                    {"target_level": ["Debe ser un entero entre 1 y 5."]},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not 1 <= tgt <= 5:
                return Response(
                    {"target_level": ["Debe estar entre 1 y 5."]},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            ev.target_level = tgt

        if "auditor_notes" in data:
            ev.auditor_notes = str(data["auditor_notes"] or "")[:4000]

        if "practice_ratings" in data:
            if not isinstance(data["practice_ratings"], Mapping):
                return Response(
                    {"practice_ratings": ["Debe ser un objeto por código de práctica."]},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            ev.practice_ratings = dict(data["practice_ratings"])

        explicit_level = data.get("current_level")
        if "practice_ratings" in data:
            ev.current_level = compute_current_level_from_practices(
                obj_code, ev.practice_ratings, explicit_level
            )
        elif explicit_level is not None:
            try:
                lvl = float(explicit_level)
            except (TypeError, ValueError):
                return Response(
                    {"current_level": ["Debe ser un número entre 0 y 5."]},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            ev.current_level = round(max(0.0, min(5.0, lvl)), 2)

        ev.save()

        if assessment.status == Assessment.STATUS_DRAFT and (
            ev.current_level > 0 or bool(ev.practice_ratings)
        ):
            assessment.status = Assessment.STATUS_IN_PROGRESS
            assessment.save(update_fields=["status", "updated_at"])

        return Response(build_assessment_analytics(assessment))
