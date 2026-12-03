from datetime import date, timedelta

from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework import generics, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.assessments.models import Assessment
from apps.assessments.services import build_assessment_analytics
from apps.frameworks.cobit2019 import OBJECTIVES_BY_CODE

from .models import ImprovementAction


class ImprovementActionSerializer(serializers.ModelSerializer):
    objective_name = serializers.SerializerMethodField()
    objective_domain = serializers.SerializerMethodField()

    class Meta:
        model = ImprovementAction
        fields = (
            "id",
            "assessment",
            "objective_code",
            "objective_name",
            "objective_domain",
            "finding_title",
            "finding_detail",
            "action_title",
            "action_description",
            "priority",
            "status",
            "responsible",
            "due_date",
            "progress",
            "gap_at_creation",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "assessment",
            "objective_name",
            "objective_domain",
            "created_at",
            "updated_at",
        )

    def get_objective_name(self, obj: ImprovementAction) -> str:
        meta = OBJECTIVES_BY_CODE.get(obj.objective_code, {})
        return meta.get("name", obj.objective_code)

    def get_objective_domain(self, obj: ImprovementAction) -> str:
        meta = OBJECTIVES_BY_CODE.get(obj.objective_code, {})
        return meta.get("domain", "")

    def validate_objective_code(self, value: str) -> str:
        code = value.strip().upper()
        if code not in OBJECTIVES_BY_CODE:
            raise serializers.ValidationError("Código de objetivo COBIT inválido.")
        return code

    def validate_progress(self, value: int) -> int:
        if not 0 <= value <= 100:
            raise serializers.ValidationError("El avance debe estar entre 0 y 100.")
        return value


@method_decorator(never_cache, name="dispatch")
class AssessmentImprovementListView(generics.ListCreateAPIView):
    serializer_class = ImprovementActionSerializer

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        self.assessment = get_object_or_404(
            Assessment, pk=kwargs["assessment_id"], organization__owner=request.user
        )

    def get_queryset(self):
        return self.assessment.improvement_actions.all()

    def perform_create(self, serializer):
        serializer.save(assessment=self.assessment)


@method_decorator(never_cache, name="dispatch")
class ImprovementActionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ImprovementActionSerializer

    def get_queryset(self):
        return ImprovementAction.objects.filter(
            assessment__organization__owner=self.request.user
        )


@method_decorator(never_cache, name="dispatch")
class GenerateImprovementActionsView(APIView):
    """Genera hallazgos y acciones de mejora automáticas para objetivos con brecha negativa."""

    def post(self, request, assessment_id: int):
        assessment = get_object_or_404(
            Assessment, pk=assessment_id, organization__owner=request.user
        )
        analytics = build_assessment_analytics(assessment)
        existing_codes = set(
            assessment.improvement_actions.values_list("objective_code", flat=True)
        )

        created_items: list[ImprovementAction] = []
        today = date.today()
        for row in analytics["objectives"]:
            if not row["in_scope"] or row["gap"] <= 0.25:
                continue
            code = row["objective_code"]
            if code in existing_codes:
                continue

            gap = float(row["gap"])
            if gap >= 1.75:
                priority = ImprovementAction.PRIORITY_CRITICAL
                days = 45
            elif gap >= 1.0:
                priority = ImprovementAction.PRIORITY_HIGH
                days = 75
            elif gap >= 0.5:
                priority = ImprovementAction.PRIORITY_MEDIUM
                days = 120
            else:
                priority = ImprovementAction.PRIORITY_LOW
                days = 150

            meta = OBJECTIVES_BY_CODE.get(code, {})
            practices_list = meta.get("practices", [])
            key_practices = ", ".join(p["code"] for p in practices_list[:3])

            item = ImprovementAction.objects.create(
                assessment=assessment,
                objective_code=code,
                finding_title=(
                    f"Brecha de capacidad en {code} ({row['current_level']:.1f} vs. objetivo "
                    f"{row['target_level']})"
                ),
                finding_detail=(
                    f"El objetivo {code} — {row['name']} presenta una brecha de {gap:.2f} niveles "
                    f"respecto a la capacidad objetivo definida según los Factores de Diseño."
                ),
                action_title=f"Fortalecer controles y prácticas de {code}: {row['name']}",
                action_description=(
                    f"Formalizar procedimientos, controles verificables y métricas en las prácticas "
                    f"clave ({key_practices}) para elevar la capacidad hasta el Nivel "
                    f"{row['target_level']}."
                ),
                priority=priority,
                status=ImprovementAction.STATUS_PENDING,
                responsible="Gerencia de TI / Oficial de Gobierno de TI",
                due_date=today + timedelta(days=days),
                progress=0,
                gap_at_creation=gap,
            )
            created_items.append(item)

        serializer = ImprovementActionSerializer(
            assessment.improvement_actions.all(), many=True
        )
        return Response(
            {
                "created_count": len(created_items),
                "actions": serializer.data,
            },
            status=status.HTTP_201_CREATED if created_items else status.HTTP_200_OK,
        )
