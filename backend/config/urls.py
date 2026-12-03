from django.urls import path

from apps.accounts.views import (
    DashboardOverviewView,
    DemoAccessView,
    RegistrationView,
    SessionView,
)
from apps.assessments.views import (
    AssessmentDetailView,
    AssessmentInitializeScopeView,
    AssessmentListView,
    ObjectiveEvaluationUpdateView,
)
from apps.diagnosis.views import OrganizationDesignFactorsView
from apps.evidence.views import (
    AssessmentEvidenceListView,
    EvidenceDetailView,
    EvidenceDownloadView,
)
from apps.gobernapedia.views import (
    GobernapediaObjectiveDetailView,
    GobernapediaOverviewView,
)
from apps.improvement.views import (
    AssessmentImprovementListView,
    GenerateImprovementActionsView,
    ImprovementActionDetailView,
)
from apps.organizations.views import OrganizationDetailView, OrganizationListView
from apps.reports.views import (
    AssessmentExportDocxView,
    AssessmentExportPdfView,
    AssessmentReportSummaryView,
)

from .views import HealthView

urlpatterns = [
    path("api/health/", HealthView.as_view(), name="health"),
    path("api/session/", SessionView.as_view(), name="session"),
    path("api/registration/", RegistrationView.as_view(), name="registration"),
    path("api/demo-access/", DemoAccessView.as_view(), name="demo-access"),
    path("api/dashboard/", DashboardOverviewView.as_view(), name="dashboard"),
    # GOBERNAPEDIA (público)
    path("api/gobernapedia/", GobernapediaOverviewView.as_view(), name="gobernapedia-overview"),
    path(
        "api/gobernapedia/objectives/<str:code>/",
        GobernapediaObjectiveDetailView.as_view(),
        name="gobernapedia-objective",
    ),
    # Organizaciones y Factores de Diseño (COBIT 2019)
    path("api/organizations/", OrganizationListView.as_view(), name="organizations"),
    path("api/organizations/<int:pk>/", OrganizationDetailView.as_view(), name="organization"),
    path(
        "api/organizations/<int:organization_id>/design-factors/",
        OrganizationDesignFactorsView.as_view(),
        name="organization-design-factors",
    ),
    # Evaluaciones y Cuestionario de Prácticas
    path(
        "api/organizations/<int:organization_id>/assessments/",
        AssessmentListView.as_view(),
        name="assessments",
    ),
    path("api/assessments/<int:pk>/", AssessmentDetailView.as_view(), name="assessment-detail"),
    path(
        "api/assessments/<int:pk>/initialize-scope/",
        AssessmentInitializeScopeView.as_view(),
        name="assessment-initialize-scope",
    ),
    path(
        "api/assessments/<int:pk>/objectives/<str:code>/",
        ObjectiveEvaluationUpdateView.as_view(),
        name="assessment-objective-update",
    ),
    # Evidencias
    path(
        "api/assessments/<int:assessment_id>/evidences/",
        AssessmentEvidenceListView.as_view(),
        name="assessment-evidences",
    ),
    path("api/evidences/<int:pk>/", EvidenceDetailView.as_view(), name="evidence-detail"),
    path(
        "api/evidences/<int:pk>/download/",
        EvidenceDownloadView.as_view(),
        name="evidence-download",
    ),
    # Plan de Mejora
    path(
        "api/assessments/<int:assessment_id>/actions/",
        AssessmentImprovementListView.as_view(),
        name="assessment-actions",
    ),
    path(
        "api/assessments/<int:assessment_id>/actions/generate/",
        GenerateImprovementActionsView.as_view(),
        name="assessment-actions-generate",
    ),
    path("api/actions/<int:pk>/", ImprovementActionDetailView.as_view(), name="action-detail"),
    # Reportes y Exportación Word / PDF
    path(
        "api/assessments/<int:assessment_id>/report-summary/",
        AssessmentReportSummaryView.as_view(),
        name="assessment-report-summary",
    ),
    path(
        "api/assessments/<int:assessment_id>/export/docx/",
        AssessmentExportDocxView.as_view(),
        name="assessment-export-docx",
    ),
    path(
        "api/assessments/<int:assessment_id>/export/pdf/",
        AssessmentExportPdfView.as_view(),
        name="assessment-export-pdf",
    ),
]
