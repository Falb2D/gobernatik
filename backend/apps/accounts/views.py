from collections.abc import Mapping

from django.contrib.auth import login, logout
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.db import IntegrityError, transaction
from django.middleware.csrf import get_token, rotate_token
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.assessments.models import Assessment
from apps.assessments.services import build_assessment_analytics
from apps.organizations.models import Organization

from .demo_seed import ensure_demo_dataset


def session_data(request):
    return {
        "user": (
            {"id": request.user.pk, "username": request.user.get_username()}
            if request.user.is_authenticated
            else None
        ),
        "csrfToken": get_token(request),
    }


@method_decorator([never_cache, csrf_protect], name="dispatch")
class SessionView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        return Response(session_data(request))

    def post(self, request):
        if not isinstance(request.data, Mapping):
            return Response(
                {"detail": "Datos de acceso inválidos."}, status=status.HTTP_400_BAD_REQUEST
            )
        form = AuthenticationForm(request, data=request.data)
        if not form.is_valid():
            return Response(form.errors, status=status.HTTP_400_BAD_REQUEST)
        login(request, form.get_user())
        return Response(session_data(request))

    def delete(self, request):
        logout(request)
        rotate_token(request)
        return Response(session_data(request))


@method_decorator([never_cache, csrf_protect], name="dispatch")
class RegistrationView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        if not isinstance(request.data, Mapping):
            return Response(
                {"detail": "Datos de registro inválidos."}, status=status.HTTP_400_BAD_REQUEST
            )
        if request.user.is_authenticated:
            return Response(
                {"detail": "Cierra la sesión para crear otra cuenta."},
                status=status.HTTP_409_CONFLICT,
            )

        form = UserCreationForm(data=request.data)
        if not form.is_valid():
            return Response(form.errors, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                user = form.save()
        except IntegrityError:
            return Response(
                {"username": ["Este nombre de usuario ya está en uso."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        login(request, user)
        return Response(session_data(request), status=status.HTTP_201_CREATED)


@method_decorator([never_cache, csrf_protect], name="dispatch")
class DemoAccessView(APIView):
    """Garantiza el caso demo Financiera Amazónica S.A. e inicia sesión en un clic."""

    permission_classes = (AllowAny,)

    def post(self, request):
        user, org, assessment = ensure_demo_dataset()
        login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        data = session_data(request)
        data["demo"] = {
            "organization_id": org.id,
            "organization_name": org.name,
            "assessment_id": assessment.id,
            "assessment_title": assessment.title,
        }
        return Response(data)


@method_decorator(never_cache, name="dispatch")
class DashboardOverviewView(APIView):
    """Resumen ejecutivo consolidado del usuario autenticado para la Vista General."""

    def get(self, request):
        orgs = list(Organization.objects.filter(owner=request.user))
        assessments = list(
            Assessment.objects.filter(organization__owner=request.user).select_related(
                "organization"
            )
        )
        active = assessments[0] if assessments else None
        active_analytics = build_assessment_analytics(active) if active else None

        return Response(
            {
                "organizations_count": len(orgs),
                "assessments_count": len(assessments),
                "organizations": [
                    {"id": o.id, "name": o.name, "sector": o.sector} for o in orgs
                ],
                "recent_assessments": [
                    {
                        "id": a.id,
                        "title": a.title,
                        "status": a.status,
                        "organization_id": a.organization_id,
                        "organization_name": a.organization.name,
                        "created_at": a.created_at,
                    }
                    for a in assessments[:6]
                ],
                "active_assessment": active_analytics,
            }
        )
