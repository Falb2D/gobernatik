"""Generador de Informe Ejecutivo COBIT 2019 en Word (.docx) usando python-docx."""

from __future__ import annotations

from datetime import datetime
from io import BytesIO
from typing import Any

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.shared import Inches, Pt, RGBColor

NAVY = RGBColor(0x10, 0x1E, 0x34)
TEAL = RGBColor(0x12, 0x64, 0x5B)
MUTED = RGBColor(0x46, 0x5A, 0x72)
DANGER = RGBColor(0x92, 0x2F, 0x35)

PRIORITY_LABELS = {
    "critical": "Crítica",
    "high": "Alta",
    "medium": "Media",
    "low": "Baja",
}
STATUS_LABELS = {
    "pending": "Pendiente",
    "in_progress": "En curso",
    "completed": "Completada",
}


def _add_heading(doc: Document, text: str, level: int = 1) -> None:
    p = doc.add_heading(text, level=level)
    for run in p.runs:
        run.font.color.rgb = NAVY if level == 1 else TEAL


def _style_table(table, headers: list[str], rows: list[list[str]]) -> None:
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    hdr_cells = table.rows[0].cells
    for idx, title in enumerate(headers):
        hdr_cells[idx].text = title
        for p in hdr_cells[idx].paragraphs:
            for r in p.runs:
                r.bold = True
                r.font.size = Pt(9.5)
                r.font.color.rgb = NAVY
    for row_vals in rows:
        row_cells = table.add_row().cells
        for idx, val in enumerate(row_vals):
            row_cells[idx].text = str(val)
            for p in row_cells[idx].paragraphs:
                for r in p.runs:
                    r.font.size = Pt(9)


def build_docx_report(payload: dict[str, Any]) -> bytes:
    """Construye el informe ejecutivo completo en formato .docx y retorna sus bytes."""
    doc = Document()

    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.8)
        section.right_margin = Inches(0.8)

    org = payload["organization"]
    assessment = payload["assessment"]
    kpis = assessment["kpis"]
    domains = assessment["domain_summary"]
    in_scope = [o for o in assessment["objectives"] if o["in_scope"]]
    evidences = payload["evidences"]
    actions = payload["actions"]

    # Portada / Encabezado ejecutivo
    eyebrow = doc.add_paragraph()
    run_e = eyebrow.add_run("GOBERNATIK · PLATAFORMA DE GOBIERNO Y GESTIÓN DE TI (COBIT 2019)")
    run_e.bold = True
    run_e.font.size = Pt(9)
    run_e.font.color.rgb = TEAL

    title_p = doc.add_paragraph()
    title_r = title_p.add_run(f"Informe Ejecutivo de Evaluación COBIT 2019\n{org['name']}")
    title_r.bold = True
    title_r.font.size = Pt(20)
    title_r.font.color.rgb = NAVY

    meta_p = doc.add_paragraph()
    meta_r = meta_p.add_run(
        f"Evaluación: {assessment['title']}  |  Sector: {org['sector']}\n"
        f"Fecha de emisión: {datetime.now().strftime('%d/%m/%Y %H:%M')}"
    )
    meta_r.font.size = Pt(10)
    meta_r.font.color.rgb = MUTED

    # 1. Caracterización de la organización
    _add_heading(doc, "1. Caracterización y Alcance Organizacional", level=1)
    p_scope = doc.add_paragraph()
    p_scope.add_run("Alcance de TI: ").bold = True
    p_scope.add_run(org["scope"])
    if org.get("context"):
        p_ctx = doc.add_paragraph()
        p_ctx.add_run("Contexto organizacional: ").bold = True
        p_ctx.add_run(org["context"])

    # 2. Resumen ejecutivo y KPIs
    _add_heading(doc, "2. Resumen Ejecutivo de Resultados", level=1)
    kpi_rows = [
        ["Capacidad actual promedio", f"{kpis['overall_current_level']:.2f} / 5.00"],
        ["Capacidad objetivo promedio", f"{kpis['overall_target_level']:.2f} / 5.00"],
        ["Brecha promedio consolidada", f"{kpis['overall_gap']:.2f} niveles"],
        [
            "Cobertura de objetivos en alcance",
            f"{kpis['evaluated_count']} de {kpis['in_scope_count']} evaluados ({kpis['completion_pct']}%)",
        ],
        ["Brechas críticas (>= 1.5 niveles)", str(kpis["critical_gaps_count"])],
        ["Evidencias verificables registradas", str(kpis["total_evidences"])],
        [
            "Plan de mejora",
            f"{kpis['total_actions']} acciones ({kpis['improvement_progress_pct']}% avance promedio)",
        ],
    ]
    _style_table(doc.add_table(rows=1, cols=2), ["Indicador Clave", "Resultado"], kpi_rows)

    # 3. Resultados por Dominio COBIT 2019
    _add_heading(doc, "3. Madurez y Brechas por Dominio COBIT 2019", level=1)
    dom_rows = [
        [
            f"{d['code']} · {d['name']}",
            str(d["in_scope_count"]),
            f"{d['average_current']:.2f}",
            f"{d['average_target']:.2f}",
            f"{d['average_gap']:.2f}",
        ]
        for d in domains
    ]
    _style_table(
        doc.add_table(rows=1, cols=5),
        ["Dominio", "Obj. en alcance", "Actual", "Objetivo", "Brecha"],
        dom_rows,
    )

    # 4. Detalle por Objetivo en Alcance
    _add_heading(doc, "4. Evaluación Detallada de Objetivos en Alcance", level=1)
    obj_rows = [
        [
            o["objective_code"],
            o["name"],
            str(o["priority_score"]),
            f"{o['current_level']:.2f}",
            str(o["target_level"]),
            f"{o['gap']:.2f}",
            str(o["evidence_count"]),
        ]
        for o in in_scope
    ]
    _style_table(
        doc.add_table(rows=1, cols=7),
        ["Código", "Objetivo COBIT 2019", "Prioridad", "Actual", "Objetivo", "Brecha", "Evid."],
        obj_rows,
    )

    # 5. Evidencias de Auditoría
    _add_heading(doc, "5. Evidencias Documentales Registradas", level=1)
    if evidences:
        ev_rows = [
            [
                e["objective_code"],
                e["title"],
                e["evidence_type"],
                e.get("original_filename") or e.get("reference_url") or "Registro documental",
            ]
            for e in evidences
        ]
        _style_table(
            doc.add_table(rows=1, cols=4),
            ["Objetivo", "Título de Evidencia", "Tipo", "Referencia / Archivo"],
            ev_rows,
        )
    else:
        doc.add_paragraph("No se registraron evidencias adjuntas en esta evaluación.")

    # 6. Plan de Mejora
    _add_heading(doc, "6. Plan de Mejora Priorizado", level=1)
    if actions:
        act_rows = [
            [
                a["objective_code"],
                a["finding_title"],
                a["action_title"],
                PRIORITY_LABELS.get(a["priority"], a["priority"]),
                a.get("responsible") or "Por asignar",
                str(a.get("due_date") or "Sin fecha"),
                f"{STATUS_LABELS.get(a['status'], a['status'])} ({a['progress']}%)",
            ]
            for a in actions
        ]
        _style_table(
            doc.add_table(rows=1, cols=7),
            ["Obj.", "Hallazgo", "Acción de Mejora", "Prioridad", "Responsable", "Plazo", "Estado"],
            act_rows,
        )
    else:
        doc.add_paragraph("Aún no se han definido acciones en el plan de mejora.")

    buffer = BytesIO()
    doc.save(buffer)
    return buffer.getvalue()
