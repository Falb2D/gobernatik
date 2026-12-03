from collections.abc import Mapping

from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.frameworks.cobit2019 import (
    DESIGN_FACTORS,
    compute_cobit_prioritization,
    default_design_factors,
)
from apps.organizations.models import Organization

from .models import DesignProfile


@method_decorator(never_cache, name="dispatch")
class OrganizationDesignFactorsView(APIView):
    """Consulta y actualiza los 10 Factores de Diseño y devuelve la Cascada y Priorización COBIT."""

    def _get_organization(self, request, organization_id: int) -> Organization:
        return get_object_or_404(Organization, pk=organization_id, owner=request.user)

    def get(self, request, organization_id: int):
        organization = self._get_organization(request, organization_id)
        profile, _ = DesignProfile.objects.get_or_create(
            organization=organization,
            defaults={"design_factors": default_design_factors()},
        )
        computed = compute_cobit_prioritization(profile.design_factors)
        return Response(
            {
                "organization_id": organization.id,
                "organization_name": organization.name,
                "updated_at": profile.updated_at,
                "schema": DESIGN_FACTORS,
                **computed,
            }
        )

    def put(self, request, organization_id: int):
        organization = self._get_organization(request, organization_id)
        payload = request.data.get("design_factors", request.data)
        if not isinstance(payload, Mapping):
            return Response(
                {"detail": "Los factores de diseño deben enviarse como objeto JSON."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        computed = compute_cobit_prioritization(dict(payload))
        profile, _ = DesignProfile.objects.update_or_create(
            organization=organization,
            defaults={"design_factors": computed["design_factors"]},
        )
        return Response(
            {
                "organization_id": organization.id,
                "organization_name": organization.name,
                "updated_at": profile.updated_at,
                "schema": DESIGN_FACTORS,
                **computed,
            }
        )
