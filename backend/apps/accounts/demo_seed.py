"""Seed idempotente del caso empresarial realista: Financiera Amazónica S.A."""

from __future__ import annotations

from datetime import date

from django.contrib.auth import get_user_model
from django.db import transaction

from apps.assessments.models import Assessment, ObjectiveEvaluation
from apps.assessments.services import (
    compute_current_level_from_practices,
    ensure_assessment_objectives,
)
from apps.diagnosis.models import DesignProfile
from apps.evidence.models import Evidence
from apps.frameworks.cobit2019 import OBJECTIVES_BY_CODE, compute_cobit_prioritization
from apps.improvement.models import ImprovementAction
from apps.organizations.models import Organization

DEMO_USERNAME = "demo_financiera"
DEMO_PASSWORD = "GobernaTIK2026!"

DEMO_DESIGN_FACTORS = {
    "DF1": {
        "growth": 4,
        "innovation": 4,
        "cost_leadership": 3,
        "client_service": 5,
    },
    "DF2": {
        "EG01": 4,
        "EG02": 5,  # Riesgos de negocio gestionados
        "EG03": 5,  # Cumplimiento regulatorio SBS
        "EG04": 4,
        "EG05": 5,  # Cultura de servicio cliente
        "EG06": 5,  # Continuidad y disponibilidad
        "EG07": 4,
        "EG08": 4,
        "EG09": 3,
        "EG10": 3,
        "EG11": 4,
        "EG12": 5,  # Transformación digital (banca digital)
        "EG13": 4,
    },
    "DF3": {
        "security_cyber": 5,
        "service_disruption": 5,
        "change_failure": 4,
        "regulatory_noncompliance": 5,
        "third_party": 4,
    },
    "DF4": {
        "shadow_it": 2,
        "security_incidents": 3,
        "failed_changes": 3,
        "service_outages": 3,
        "audit_findings": 3,
    },
    "DF5": "high",
    "DF6": "high",
    "DF7": "strategic",
    "DF8": "hybrid",
    "DF9": "hybrid",
    "DF10": "follower",
}

# 15 objetivos priorizados en los 5 dominios con calificaciones realistas y brechas marcadas en
# BAI06 (Cambios), DSS04 (Continuidad), APO13 (Seguridad) y DSS05 (Servicios de Seguridad)
DEMO_SCORES: dict[str, dict] = {
    "EDM01": {
        "target": 4,
        "ratings": {"EDM01.01": ("L", 3), "EDM01.02": ("L", 3), "EDM01.03": ("P", 3)},
        "notes": "Existe Comité de Gobierno de TI con actas trimestrales; falta seguimiento formal a KPIs estratégicos.",
    },
    "EDM03": {
        "target": 4,
        "ratings": {"EDM03.01": ("L", 3), "EDM03.02": ("L", 3), "EDM03.03": ("P", 3)},
        "notes": "El Directorio aprueba el apetito de riesgo global, pero los umbrales de riesgo cibernético requieren actualización anual.",
    },
    "APO01": {
        "target": 4,
        "ratings": {"APO01.01": ("L", 3), "APO01.02": ("L", 3), "APO01.03": ("L", 3), "APO01.04": ("L", 3), "APO01.05": ("P", 3)},
        "notes": "Políticas de TI alineadas al marco regulatorio SBS; matriz RACI parcial para nuevos equipos de Banca Digital.",
    },
    "APO02": {
        "target": 3,
        "ratings": {"APO02.01": ("F", 3), "APO02.02": ("L", 3), "APO02.03": ("L", 3), "APO02.04": ("L", 3)},
        "notes": "Plan Estratégico de TI 2025-2027 aprobado y alineado a la expansión de billetera y banca móvil.",
    },
    "APO10": {
        "target": 3,
        "ratings": {"APO10.01": ("L", 3), "APO10.02": ("L", 3), "APO10.03": ("P", 3), "APO10.04": ("P", 2)},
        "notes": "Contratos con proveedores cloud y core bancario vigentes, pero revisiones de SLA de seguridad son esporádicas.",
    },
    "APO12": {
        "target": 4,
        "ratings": {"APO12.01": ("L", 3), "APO12.02": ("L", 3), "APO12.03": ("L", 3), "APO12.04": ("P", 3), "APO12.05": ("P", 3)},
        "notes": "Matriz de riesgos tecnológicos integrada con Riesgo Operacional; seguimiento a planes de mitigación con retrasos.",
    },
    "APO13": {
        "target": 4,
        "ratings": {"APO13.01": ("P", 3), "APO13.02": ("P", 2), "APO13.03": ("P", 2)},
        "notes": "BRECHA CRÍTICA: SGSI en proceso de adecuación a ISO 27001:2022 y reglamento SBS; plan de tratamiento incompleto para canales digitales.",
    },
    "BAI02": {
        "target": 3,
        "ratings": {"BAI02.01": ("L", 3), "BAI02.02": ("L", 3), "BAI02.03": ("P", 3), "BAI02.04": ("L", 3)},
        "notes": "Historias de usuario y requerimientos funcionales documentados; falta incluir criterios de seguridad desde el diseño.",
    },
    "BAI06": {
        "target": 4,
        "ratings": {"BAI06.01": ("P", 2), "BAI06.02": ("N", 2), "BAI06.03": ("P", 2), "BAI06.04": ("P", 2)},
        "notes": "BRECHA CRÍTICA: Despliegues de emergencia en Banca Digital ejecutados sin comité CAB formal ni pruebas verificadas de rollback.",
    },
    "BAI10": {
        "target": 3,
        "ratings": {"BAI10.01": ("P", 2), "BAI10.02": ("P", 2), "BAI10.03": ("P", 2), "BAI10.04": ("N", 2)},
        "notes": "Inventario parcial de servidores y microservicios; CMDB desactualizada respecto a ambientes cloud y APIs de pagos.",
    },
    "DSS01": {
        "target": 3,
        "ratings": {"DSS01.01": ("L", 3), "DSS01.02": ("L", 3), "DSS01.03": ("L", 3), "DSS01.04": ("F", 3)},
        "notes": "Operación diaria de centro de datos y monitoreo de infraestructura estables con turnos 24x7.",
    },
    "DSS02": {
        "target": 3,
        "ratings": {"DSS02.01": ("F", 3), "DSS02.02": ("F", 3), "DSS02.03": ("L", 3), "DSS02.04": ("L", 3)},
        "notes": "Mesa de ayuda con herramienta ITSM madura, clasificación de prioridades y cumplimiento SLA superior al 91%.",
    },
    "DSS04": {
        "target": 4,
        "ratings": {"DSS04.01": ("L", 3), "DSS04.02": ("P", 2), "DSS04.03": ("P", 2), "DSS04.04": ("N", 2), "DSS04.05": ("P", 2)},
        "notes": "BRECHA CRÍTICA: BIA y DRP documentados hace 18 meses, pero sin simulacro integral de conmutación en sitio alterno ni validación de RTO/RPO.",
    },
    "DSS05": {
        "target": 4,
        "ratings": {"DSS05.01": ("L", 3), "DSS05.02": ("L", 3), "DSS05.03": ("P", 2), "DSS05.04": ("P", 2), "DSS05.05": ("P", 2)},
        "notes": "BRECHA ALTA: Revisión de accesos privilegiados manual y parcial; correlación SIEM pendiente de integrar APIs de Banca Móvil.",
    },
    "MEA01": {
        "target": 3,
        "ratings": {"MEA01.01": ("L", 3), "MEA01.02": ("L", 3), "MEA01.03": ("P", 3), "MEA01.04": ("P", 3)},
        "notes": "Indicadores operativos reportados mensualmente; falta tablero consolidado de cumplimiento y desempeño de gobierno.",
    },
    "MEA03": {
        "target": 4,
        "ratings": {"MEA03.01": ("F", 4), "MEA03.02": ("L", 3), "MEA03.03": ("L", 3)},
        "notes": "Matriz de cumplimiento SBS (Resolución N.° 504-2021 y Ley de Protección de Datos) monitoreada con auditoría interna.",
    },
}

DEMO_EVIDENCES = [
    (
        "EDM01",
        "Acta del Comité de Gobierno de TI — Q3 2026",
        Evidence.TYPE_RECORD,
        "https://intranet.finamazonica.pe/gobierno/actas/CGTI-2026-Q3.pdf",
        "Aprobación de lineamientos de gobierno digital y presupuesto de modernización.",
    ),
    (
        "APO01",
        "Manual de Políticas Generales de Seguridad y TI v3.2",
        Evidence.TYPE_POLICY,
        "https://intranet.finamazonica.pe/normativa/POL-TI-001-v3.2.pdf",
        "Vigente y aprobado por Gerencia General; pendiente anexar matriz RACI de squads digitales.",
    ),
    (
        "APO12",
        "Matriz Corporativa de Riesgos Tecnológicos y Cibernéticos 2026",
        Evidence.TYPE_DOCUMENT,
        "https://intranet.finamazonica.pe/riesgos/matriz-riesgos-ti-2026.xlsx",
        "Incluye 42 escenarios evaluados con probabilidad, impacto y controles mitigantes.",
    ),
    (
        "APO13",
        "Informe de Diagnóstico de Brechas SGSI (ISO 27001 / SBS 504-2021)",
        Evidence.TYPE_DOCUMENT,
        "https://intranet.finamazonica.pe/seguridad/gap-sgsi-2026.pdf",
        "Identifica controles pendientes en gestión de identidad, cifrado en tránsito y terceros.",
    ),
    (
        "BAI06",
        "Registro de Pases a Producción — Canal Banca Digital (Jul–Oct 2026)",
        Evidence.TYPE_SYSTEM_LOG,
        "https://devops.finamazonica.pe/auditoria/cambios-2026-q3",
        "Se evidencian 7 cambios de emergencia sin acta CAB previa y 2 incidentes por rollback incompleto.",
    ),
    (
        "BAI10",
        "Exportación de Inventario de Activos e Infraestructura Cloud",
        Evidence.TYPE_RECORD,
        "https://cmdb.finamazonica.pe/export/activos-oct-2026.csv",
        "Cubre el 68% de servicios productivos; faltan dependencias de microservicios de pagos.",
    ),
    (
        "DSS02",
        "Reporte Mensual de SLA Mesa de Servicios ITSM — Octubre 2026",
        Evidence.TYPE_DOCUMENT,
        "https://itsm.finamazonica.pe/reportes/sla-oct-2026.pdf",
        "Cumplimiento promedio de 92.4% en incidentes P1/P2 y satisfacción usuaria de 4.4/5.",
    ),
    (
        "DSS04",
        "Plan de Continuidad Tecnológica (DRP) y BIA v2.0",
        Evidence.TYPE_POLICY,
        "https://intranet.finamazonica.pe/continuidad/DRP-TI-v2.0.pdf",
        "Documento aprobado, sin evidencia de simulacro completo en los últimos 12 meses.",
    ),
    (
        "DSS05",
        "Reporte Trimestral de Vulnerabilidades y Logs SIEM (Q3 2026)",
        Evidence.TYPE_SYSTEM_LOG,
        "https://soc.finamazonica.pe/reportes/siem-q3-2026.pdf",
        "14 vulnerabilidades altas en remediación; pendiente onboarding de logs de API Gateway.",
    ),
    (
        "MEA03",
        "Matriz de Cumplimiento Normativo SBS — Seguridad de la Información y Ciberseguridad",
        Evidence.TYPE_DOCUMENT,
        "https://intranet.finamazonica.pe/cumplimiento/matriz-sbs-504-2026.pdf",
        "Seguimiento semestral presentado a Oficialía de Cumplimiento y Auditoría Interna.",
    ),
]

DEMO_ACTIONS = [
    {
        "objective_code": "BAI06",
        "finding_title": "Cambios de emergencia en Banca Digital sin autorización CAB ni plan de reversión probado",
        "finding_detail": "Durante el Q3 2026 se ejecutaron 7 cambios de emergencia sin aprobación previa ni validación formal de rollback, generando 2 interrupciones breves en el canal móvil.",
        "action_title": "Implementar flujo obligatorio de Comité de Cambios (CAB) y gates automatizados CI/CD",
        "action_description": "Exigir ticket aprobado, evaluación de impacto, plan de rollback validado en QA y revisión post-implementación en 48h para todo cambio de emergencia.",
        "priority": ImprovementAction.PRIORITY_CRITICAL,
        "status": ImprovementAction.STATUS_IN_PROGRESS,
        "responsible": "Jefe de Ingeniería y DevSecOps",
        "due_date": date(2027, 2, 15),
        "progress": 45,
        "gap_at_creation": 2.85,
    },
    {
        "objective_code": "DSS04",
        "finding_title": "Ausencia de simulacros anuales de contingencia tecnológica y validación de RTO/RPO",
        "finding_detail": "El DRP y BIA no han sido ejercitados en un failover real en más de 18 meses, exponiendo la continuidad del core financiero y canales digitales.",
        "action_title": "Ejecutar simulacro integral de conmutación DRP y actualizar pruebas trimestrales de backups",
        "action_description": "Programar ejercicio completo hacia sitio alterno con medición de RTO (<=2h) y RPO (<=15m), levantar acta de lecciones aprendidas y automatizar verificación de respaldos.",
        "priority": ImprovementAction.PRIORITY_CRITICAL,
        "status": ImprovementAction.STATUS_IN_PROGRESS,
        "responsible": "Jefe de Infraestructura y Continuidad Operativa",
        "due_date": date(2027, 2, 28),
        "progress": 30,
        "gap_at_creation": 2.42,
    },
    {
        "objective_code": "APO13",
        "finding_title": "SGSI con brechas de adecuación regulatoria en canales digitales y tratamiento de riesgos",
        "finding_detail": "El Sistema de Gestión de Seguridad de la Información no cubre de forma homogénea los nuevos microservicios de banca móvil ni cuenta con revisión periódica de eficacia.",
        "action_title": "Completar plan de tratamiento de riesgos SGSI alineado a SBS N.° 504-2021 e ISO 27001",
        "action_description": "Cerrar brechas priorizadas del SGSI, formalizar indicadores KRI de ciberseguridad para el Directorio y ejecutar auditoría interna pre-certificación.",
        "priority": ImprovementAction.PRIORITY_CRITICAL,
        "status": ImprovementAction.STATUS_IN_PROGRESS,
        "responsible": "Oficial de Seguridad de la Información (CISO)",
        "due_date": date(2027, 3, 20),
        "progress": 55,
        "gap_at_creation": 2.48,
    },
    {
        "objective_code": "DSS05",
        "finding_title": "Control parcial de accesos privilegiados y cobertura incompleta del monitoreo SIEM",
        "finding_detail": "Las recertificaciones de cuentas privilegiadas se realizan manualmente y las APIs de Banca Móvil aún no correlacionan alertas en tiempo real en el SOC.",
        "action_title": "Desplegar PAM/MFA para accesos privilegiados e integrar APIs de Banca Digital al SIEM",
        "action_description": "Incorporar 100% de cuentas administrativas en bóveda PAM con MFA obligatorio, recertificación trimestral automatizada e integración de logs críticos al SOC 24x7.",
        "priority": ImprovementAction.PRIORITY_HIGH,
        "status": ImprovementAction.STATUS_IN_PROGRESS,
        "responsible": "Líder de Operaciones de Seguridad (SOC)",
        "due_date": date(2027, 3, 31),
        "progress": 40,
        "gap_at_creation": 2.04,
    },
    {
        "objective_code": "BAI10",
        "finding_title": "CMDB desactualizada sin trazabilidad de dependencias en nube y microservicios",
        "finding_detail": "La falta de línea base actualizada dificulta evaluar el impacto real antes de aprobar cambios y retrasa el diagnóstico de incidentes mayores.",
        "action_title": "Automatizar descubrimiento de elementos de configuración (CI) y mapa de dependencias",
        "action_description": "Conectar agentes de descubrimiento en nube/on-premise con la CMDB e integrar la verificación de CIs al proceso de gestión de cambios (BAI06).",
        "priority": ImprovementAction.PRIORITY_HIGH,
        "status": ImprovementAction.STATUS_PENDING,
        "responsible": "Coordinador de Arquitectura e Infraestructura",
        "due_date": date(2027, 4, 15),
        "progress": 15,
        "gap_at_creation": 1.90,
    },
    {
        "objective_code": "APO12",
        "finding_title": "Retrasos en el cierre de planes de mitigación de riesgos tecnológicos",
        "finding_detail": "El 35% de los riesgos tecnológicos medios y altos exceden su fecha comprometida de mitigación sin escalamiento automático al Comité de Riesgos.",
        "action_title": "Implementar seguimiento mensual de KRI y escalamiento automático en Comité de Riesgos",
        "action_description": "Definir umbrales de tolerancia, alertas tempranas de vencimiento y reporte ejecutivo consolidado al Comité Integral de Riesgos.",
        "priority": ImprovementAction.PRIORITY_HIGH,
        "status": ImprovementAction.STATUS_IN_PROGRESS,
        "responsible": "Gerente de Riesgo Operacional y Tecnológico",
        "due_date": date(2027, 3, 10),
        "progress": 60,
        "gap_at_creation": 1.62,
    },
    {
        "objective_code": "APO10",
        "finding_title": "Evaluación esporádica de cláusulas de ciberseguridad y SLA de proveedores críticos",
        "finding_detail": "Los proveedores de nube y procesamiento de pagos no cuentan con auditoría anual de cumplimiento de controles de seguridad ni planes de salida probados.",
        "action_title": "Establecer evaluación anual de riesgos y cumplimiento SLA para proveedores críticos de TI",
        "action_description": "Aplicar cuestionario de diligencia debida, revisar reportes SOC 2 Type II y exigir planes de continuidad a los 6 proveedores críticos.",
        "priority": ImprovementAction.PRIORITY_MEDIUM,
        "status": ImprovementAction.STATUS_PENDING,
        "responsible": "Jefe de Gestión de Proveedores y Compras TI",
        "due_date": date(2027, 5, 15),
        "progress": 10,
        "gap_at_creation": 1.12,
    },
    {
        "objective_code": "EDM01",
        "finding_title": "Seguimiento parcial de métricas de gobierno de TI en el Comité de Directorio",
        "finding_detail": "El Comité de Gobierno de TI sesiona regularmente, pero requiere un tablero estandarizado de madurez COBIT y cierre de brechas para toma de decisiones.",
        "action_title": "Institucionalizar tablero trimestral de Gobierno de TI basado en GOBERNATIK",
        "action_description": "Incorporar el informe ejecutivo COBIT 2019 como insumo obligatorio en las sesiones trimestrales del Comité de Gobierno de TI.",
        "priority": ImprovementAction.PRIORITY_MEDIUM,
        "status": ImprovementAction.STATUS_COMPLETED,
        "responsible": "Gerente de Tecnologías de la Información (CIO)",
        "due_date": date(2027, 1, 30),
        "progress": 100,
        "gap_at_creation": 1.55,
    },
]


@transaction.atomic
def ensure_demo_dataset():
    """Crea de forma idempotente la cuenta demo y el caso Financiera Amazónica S.A."""
    User = get_user_model()
    user, created = User.objects.get_or_create(username=DEMO_USERNAME)
    if created or not user.check_password(DEMO_PASSWORD):
        user.set_password(DEMO_PASSWORD)
        user.save()

    org, _ = Organization.objects.get_or_create(
        owner=user,
        name="Financiera Amazónica S.A.",
        defaults={
            "sector": "Sector Financiero / Microfinanzas (Perú)",
            "scope": (
                "Gerencia de Tecnologías de la Información, Banca Digital y "
                "Seguridad de la Información"
            ),
            "context": (
                "Entidad financiera regulada por la SBS en Perú con alta exigencia normativa "
                "y de ciberseguridad, en proceso de modernización de canales digitales (banca móvil, "
                "billetera y pasarela de pagos), priorizando el cierre de brechas en gestión de "
                "cambios (BAI06), continuidad del servicio (DSS04) y seguridad de la información "
                "(APO13 / DSS05)."
            ),
        },
    )

    DesignProfile.objects.update_or_create(
        organization=org,
        defaults={"design_factors": DEMO_DESIGN_FACTORS},
    )

    assessment, created_assessment = Assessment.objects.get_or_create(
        organization=org,
        title="Evaluación Integral de Gobierno y Gestión de TI — 2026",
        defaults={
            "status": Assessment.STATUS_IN_PROGRESS,
            "notes": (
                "Evaluación basada en COBIT 2019 enfocada en los 16 objetivos prioritarios "
                "derivados de la Cascada de Metas y Factores de Diseño (DF1–DF10) para la "
                "Gerencia de TI, Banca Digital y Seguridad de la Información."
            ),
        },
    )

    # Poblar evaluaciones de objetivos solo si aún no tienen ratings cargados
    has_ratings = assessment.objective_evaluations.filter(current_level__gt=0).exists()
    if created_assessment or not has_ratings:
        prioritization = compute_cobit_prioritization(DEMO_DESIGN_FACTORS)
        prio_map = {item["code"]: item for item in prioritization["prioritized_objectives"]}
        ensure_assessment_objectives(
            assessment,
            selected_codes=list(DEMO_SCORES.keys()),
            replace_scope=True,
        )
        for code, cfg in DEMO_SCORES.items():
            if code not in OBJECTIVES_BY_CODE:
                continue
            practice_ratings = {
                p_code: {"rating": rating, "level": level, "notes": ""}
                for p_code, (rating, level) in cfg["ratings"].items()
            }
            cur_lvl = compute_current_level_from_practices(code, practice_ratings)
            ObjectiveEvaluation.objects.update_or_create(
                assessment=assessment,
                objective_code=code,
                defaults={
                    "in_scope": True,
                    "priority_score": prio_map[code]["score"],
                    "target_level": cfg["target"],
                    "current_level": cur_lvl,
                    "practice_ratings": practice_ratings,
                    "auditor_notes": cfg["notes"],
                },
            )

    if not assessment.evidences.exists():
        for obj_code, title, ev_type, ref_url, notes in DEMO_EVIDENCES:
            Evidence.objects.create(
                assessment=assessment,
                objective_code=obj_code,
                title=title,
                evidence_type=ev_type,
                reference_url=ref_url,
                notes=notes,
                verified=True,
            )

    if not assessment.improvement_actions.exists():
        for act in DEMO_ACTIONS:
            ImprovementAction.objects.create(assessment=assessment, **act)

    return user, org, assessment
