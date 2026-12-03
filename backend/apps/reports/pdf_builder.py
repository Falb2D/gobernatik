"""Generador resiliente de Informe Ejecutivo en PDF (.pdf).

- En entornos Linux/Docker con librerías GTK/Pango, usa WeasyPrint con HTML/CSS ejecutivo.
- En entornos Windows sin DLLs GTK nativas, utiliza un generador PDF 1.4 puro en Python
  con diseño corporativo (encabezado azul marino/turquesa, tarjetas KPI, barras de madurez
  por dominio, tablas de objetivos y plan de mejora, paginación automática y acentos en español).
"""

from __future__ import annotations

import textwrap
from datetime import datetime
from typing import Any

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


def _pdf_escape(text: str) -> str:
    """Convierte texto UTF-8 a Latin-1/WinAnsi escapado para literales PDF."""
    cleaned = (
        str(text)
        .replace("—", "-")
        .replace("–", "-")
        .replace("·", "-")
        .replace("•", "-")
        .replace("“", '"')
        .replace("”", '"')
        .replace("‘", "'")
        .replace("’", "'")
        .replace("…", "...")
    )
    encoded = cleaned.encode("latin-1", errors="replace").decode("latin-1")
    return encoded.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


class _SimpleExecutivePDF:
    """Constructor minimalista y robusto de PDF 1.4 multipágina (A4: 595 x 842 pt)."""

    WIDTH = 595
    HEIGHT = 842
    MARGIN = 42

    def __init__(self) -> None:
        self.pages: list[list[str]] = []
        self.y = self.HEIGHT - self.MARGIN
        self._new_page()

    def _new_page(self) -> None:
        self.pages.append([])
        self.y = self.HEIGHT - self.MARGIN

    @property
    def cur(self) -> list[str]:
        return self.pages[-1]

    def ensure_space(self, needed: float) -> None:
        if self.y - needed < 54:
            self._new_page()
            # Barra sutil superior en páginas siguientes
            self.draw_rect(0, self.HEIGHT - 24, self.WIDTH, 24, (0.063, 0.118, 0.204))
            self.draw_text(
                self.MARGIN,
                self.HEIGHT - 16,
                "GOBERNATIK - Informe Ejecutivo COBIT 2019",
                size=8.5,
                bold=True,
                color=(0.64, 0.94, 0.88),
            )
            self.y = self.HEIGHT - 46

    def draw_rect(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        fill_rgb: tuple[float, float, float],
        stroke_rgb: tuple[float, float, float] | None = None,
    ) -> None:
        r, g, b = fill_rgb
        cmd = f"q {r:.3f} {g:.3f} {b:.3f} rg "
        if stroke_rgb:
            sr, sg, sb = stroke_rgb
            cmd += f"{sr:.3f} {sg:.3f} {sb:.3f} RG 0.6 w {x:.1f} {y:.1f} {w:.1f} {h:.1f} re B Q"
        else:
            cmd += f"{x:.1f} {y:.1f} {w:.1f} {h:.1f} re f Q"
        self.cur.append(cmd)

    def draw_text(
        self,
        x: float,
        y: float,
        text: str,
        size: float = 9.5,
        bold: bool = False,
        color: tuple[float, float, float] = (0.08, 0.14, 0.23),
    ) -> None:
        font = "F2" if bold else "F1"
        r, g, b = color
        esc = _pdf_escape(text)
        self.cur.append(
            f"BT /{font} {size:.1f} Tf {r:.3f} {g:.3f} {b:.3f} rg 1 0 0 1 {x:.1f} {y:.1f} Tm ({esc}) Tj ET"
        )

    def add_section_title(self, title: str) -> None:
        self.ensure_space(34)
        self.y -= 8
        self.draw_rect(self.MARGIN, self.y - 4, 4, 15, (0.071, 0.392, 0.357))
        self.draw_text(
            self.MARGIN + 10, self.y, title, size=12, bold=True, color=(0.063, 0.118, 0.204)
        )
        self.y -= 18

    def add_paragraph(self, text: str, size: float = 9.2, width_chars: int = 96) -> None:
        for line in textwrap.wrap(text, width=width_chars) or [""]:
            self.ensure_space(14)
            self.draw_text(self.MARGIN, self.y, line, size=size, color=(0.24, 0.32, 0.42))
            self.y -= 13
        self.y -= 4

    def add_table(self, headers: list[str], col_widths: list[float], rows: list[list[str]]) -> None:
        total_w = sum(col_widths)
        row_h = 18
        self.ensure_space(row_h * 2 + 10)
        # Header
        self.draw_rect(self.MARGIN, self.y - row_h + 4, total_w, row_h, (0.063, 0.118, 0.204))
        cx = self.MARGIN + 4
        for hdr, w in zip(headers, col_widths):
            self.draw_text(cx, self.y - 9, hdr, size=8.2, bold=True, color=(1, 1, 1))
            cx += w
        self.y -= row_h

        for idx, row in enumerate(rows):
            self.ensure_space(row_h + 4)
            bg = (0.96, 0.98, 0.99) if idx % 2 == 1 else (1.0, 1.0, 1.0)
            self.draw_rect(
                self.MARGIN,
                self.y - row_h + 4,
                total_w,
                row_h,
                bg,
                stroke_rgb=(0.86, 0.90, 0.94),
            )
            cx = self.MARGIN + 4
            for val, w in zip(row, col_widths):
                max_chars = max(6, int(w / 4.7))
                txt = str(val)
                if len(txt) > max_chars:
                    txt = txt[: max_chars - 2] + ".."
                self.draw_text(cx, self.y - 9, txt, size=8.0)
                cx += w
            self.y -= row_h
        self.y -= 10

    def render(self) -> bytes:
        # Añadir pie de página numerado
        total_pages = len(self.pages)
        for idx, page in enumerate(self.pages, start=1):
            footer = f"GOBERNATIK · Marco COBIT 2019 · Página {idx} de {total_pages}"
            page.append(
                f"BT /F1 8 Tf 0.40 0.48 0.56 rg 1 0 0 1 {self.MARGIN} 26 Tm ({_pdf_escape(footer)}) Tj ET"
            )

        objects: list[bytes] = []

        def add_obj(body: bytes) -> int:
            objects.append(body)
            return len(objects)

        font_regular = add_obj(
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"
        )
        font_bold = add_obj(
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"
        )

        pages_placeholder_id = add_obj(b"")  # se rellena luego
        page_ids: list[int] = []

        for page_cmds in self.pages:
            stream_bytes = "\n".join(page_cmds).encode("latin-1", errors="replace")
            content_id = add_obj(
                f"<< /Length {len(stream_bytes)} >>\nstream\n".encode("ascii")
                + stream_bytes
                + b"\nendstream"
            )
            page_id = add_obj(
                (
                    f"<< /Type /Page /Parent {pages_placeholder_id} 0 R "
                    f"/MediaBox [0 0 {self.WIDTH} {self.HEIGHT}] "
                    f"/Resources << /Font << /F1 {font_regular} 0 R /F2 {font_bold} 0 R >> >> "
                    f"/Contents {content_id} 0 R >>"
                ).encode("ascii")
            )
            page_ids.append(page_id)

        kids = " ".join(f"{pid} 0 R" for pid in page_ids)
        objects[pages_placeholder_id - 1] = (
            f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("ascii")
        )
        catalog_id = add_obj(
            f"<< /Type /Catalog /Pages {pages_placeholder_id} 0 R >>".encode("ascii")
        )

        output = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        offsets: list[int] = [0]
        for idx, obj in enumerate(objects, start=1):
            offsets.append(len(output))
            output.extend(f"{idx} 0 obj\n".encode("ascii"))
            output.extend(obj)
            output.extend(b"\nendobj\n")

        xref_offset = len(output)
        output.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
        output.extend(b"0000000000 65535 f \n")
        for off in offsets[1:]:
            output.extend(f"{off:010d} 00000 n \n".encode("ascii"))

        output.extend(
            (
                f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\n"
                f"startxref\n{xref_offset}\n%%EOF\n"
            ).encode("ascii")
        )
        return bytes(output)


def _build_pure_python_pdf(payload: dict[str, Any]) -> bytes:
    org = payload["organization"]
    assessment = payload["assessment"]
    kpis = assessment["kpis"]
    domains = assessment["domain_summary"]
    in_scope = [o for o in assessment["objectives"] if o["in_scope"]]
    evidences = payload["evidences"]
    actions = payload["actions"]

    pdf = _SimpleExecutivePDF()

    # Banner portada corporativo
    pdf.draw_rect(0, pdf.HEIGHT - 122, pdf.WIDTH, 122, (0.063, 0.118, 0.204))
    pdf.draw_text(
        pdf.MARGIN,
        pdf.HEIGHT - 36,
        "GOBERNATIK - PLATAFORMA DE GOBIERNO Y GESTION DE TI (COBIT 2019)",
        size=8.5,
        bold=True,
        color=(0.44, 0.92, 0.84),
    )
    pdf.draw_text(
        pdf.MARGIN,
        pdf.HEIGHT - 64,
        f"Informe Ejecutivo: {org['name']}",
        size=18,
        bold=True,
        color=(1, 1, 1),
    )
    pdf.draw_text(
        pdf.MARGIN,
        pdf.HEIGHT - 86,
        f"Evaluacion: {assessment['title']}",
        size=10.5,
        color=(0.86, 0.91, 0.97),
    )
    pdf.draw_text(
        pdf.MARGIN,
        pdf.HEIGHT - 104,
        f"Sector: {org['sector']}  |  Emitido: {datetime.now().strftime('%d/%m/%Y %H:%M')}",
        size=8.8,
        color=(0.72, 0.80, 0.90),
    )
    pdf.y = pdf.HEIGHT - 144

    # 4 tarjetas KPI
    cards = [
        ("Capacidad Actual", f"{kpis['overall_current_level']:.2f} / 5.00"),
        ("Capacidad Objetivo", f"{kpis['overall_target_level']:.2f} / 5.00"),
        ("Brecha Promedio", f"{kpis['overall_gap']:.2f} niveles"),
        ("Avance Plan Mejora", f"{kpis['improvement_progress_pct']}% ({kpis['total_actions']} acc.)"),
    ]
    card_w = 122
    gap_x = 8
    for idx, (label, value) in enumerate(cards):
        cx = pdf.MARGIN + idx * (card_w + gap_x)
        pdf.draw_rect(
            cx, pdf.y - 46, card_w, 46, (0.94, 0.97, 0.98), stroke_rgb=(0.80, 0.88, 0.92)
        )
        pdf.draw_text(cx + 8, pdf.y - 16, label, size=7.8, bold=True, color=(0.28, 0.36, 0.45))
        pdf.draw_text(cx + 8, pdf.y - 35, value, size=11.5, bold=True, color=(0.07, 0.39, 0.36))
    pdf.y -= 62

    # 1. Caracterización
    pdf.add_section_title("1. Caracterización y Alcance Organizacional")
    pdf.add_paragraph(f"Alcance de TI: {org['scope']}")
    if org.get("context"):
        pdf.add_paragraph(f"Contexto organizacional: {org['context']}")

    # 2. Madurez por Dominio (con barras visuales vectoriales)
    pdf.add_section_title("2. Madurez y Brechas por Dominio COBIT 2019")
    for dom in domains:
        pdf.ensure_space(28)
        label = f"{dom['code']} - {dom['name']} ({dom['in_scope_count']} obj.)"
        pdf.draw_text(pdf.MARGIN, pdf.y, label, size=8.8, bold=True)
        pdf.draw_text(
            pdf.MARGIN + 370,
            pdf.y,
            f"Actual: {dom['average_current']:.2f}  |  Obj: {dom['average_target']:.2f}  |  Brecha: {dom['average_gap']:.2f}",
            size=8.0,
            color=(0.28, 0.36, 0.45),
        )
        bar_y = pdf.y - 12
        bar_w = 340
        pdf.draw_rect(pdf.MARGIN, bar_y, bar_w, 7, (0.89, 0.93, 0.96))
        tgt_w = min(bar_w, (dom["average_target"] / 5.0) * bar_w)
        cur_w = min(bar_w, (dom["average_current"] / 5.0) * bar_w)
        pdf.draw_rect(pdf.MARGIN, bar_y, tgt_w, 7, (0.76, 0.86, 0.92))
        pdf.draw_rect(pdf.MARGIN, bar_y, cur_w, 7, (0.071, 0.392, 0.357))
        pdf.y -= 25

    # 3. Objetivos en alcance
    pdf.add_section_title("3. Evaluación de Objetivos en Alcance")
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
    pdf.add_table(
        ["Cod.", "Objetivo COBIT 2019", "Prio", "Actual", "Obj.", "Brecha", "Evid"],
        [44, 240, 38, 48, 38, 52, 48],
        obj_rows,
    )

    # 4. Evidencias
    pdf.add_section_title("4. Evidencias Verificables Registradas")
    if evidences:
        ev_rows = [
            [
                e["objective_code"],
                e["title"],
                e["evidence_type"],
                e.get("original_filename") or e.get("reference_url") or "Documento registrado",
            ]
            for e in evidences
        ]
        pdf.add_table(
            ["Obj.", "Título de Evidencia", "Tipo", "Referencia / Archivo"],
            [48, 200, 82, 178],
            ev_rows,
        )
    else:
        pdf.add_paragraph("No se registraron evidencias adjuntas en esta evaluación.")

    # 5. Plan de Mejora
    pdf.add_section_title("5. Plan de Mejora Priorizado")
    if actions:
        act_rows = [
            [
                a["objective_code"],
                a["action_title"],
                PRIORITY_LABELS.get(a["priority"], a["priority"]),
                a.get("responsible") or "Por asignar",
                str(a.get("due_date") or "-"),
                f"{STATUS_LABELS.get(a['status'], a['status'])} {a['progress']}%",
            ]
            for a in actions
        ]
        pdf.add_table(
            ["Obj.", "Acción de Mejora", "Prioridad", "Responsable", "Plazo", "Estado"],
            [42, 180, 56, 108, 58, 64],
            act_rows,
        )
    else:
        pdf.add_paragraph("No existen acciones registradas en el plan de mejora.")

    return pdf.render()


def build_pdf_report(payload: dict[str, Any]) -> bytes:
    """Genera el reporte PDF usando WeasyPrint si está disponible y operativo; si no, usa el motor PDF puro."""
    try:
        from weasyprint import HTML  # type: ignore[import-not-found]

        org = payload["organization"]
        assessment = payload["assessment"]
        kpis = assessment["kpis"]
        domains = assessment["domain_summary"]
        in_scope = [o for o in assessment["objectives"] if o["in_scope"]]
        actions = payload["actions"]

        domain_rows = "".join(
            f"<tr><td><strong>{d['code']}</strong> · {d['name']}</td><td>{d['in_scope_count']}</td>"
            f"<td>{d['average_current']:.2f}</td><td>{d['average_target']:.2f}</td>"
            f"<td>{d['average_gap']:.2f}</td></tr>"
            for d in domains
        )
        obj_rows = "".join(
            f"<tr><td><strong>{o['objective_code']}</strong></td><td>{o['name']}</td>"
            f"<td>{o['priority_score']}</td><td>{o['current_level']:.2f}</td>"
            f"<td>{o['target_level']}</td><td>{o['gap']:.2f}</td></tr>"
            for o in in_scope
        )
        action_rows = "".join(
            f"<tr><td><strong>{a['objective_code']}</strong></td><td>{a['action_title']}</td>"
            f"<td>{PRIORITY_LABELS.get(a['priority'], a['priority'])}</td>"
            f"<td>{a.get('responsible') or '-'}</td><td>{a.get('due_date') or '-'}</td>"
            f"<td>{a['progress']}%</td></tr>"
            for a in actions
        )

        html = f"""<!doctype html>
        <html lang="es"><head><meta charset="utf-8"><style>
          body {{ font-family: DejaVu Sans, sans-serif; color: #14243b; font-size: 11px; margin: 24px; }}
          .banner {{ background: #101e34; color: #fff; padding: 20px; border-radius: 10px; }}
          .eyebrow {{ color: #70ebd6; font-weight: bold; font-size: 9px; letter-spacing: 1px; }}
          h1 {{ margin: 6px 0; font-size: 20px; }}
          h2 {{ color: #12645b; border-bottom: 1px solid #dbe4ef; padding-bottom: 4px; margin-top: 18px; }}
          table {{ width: 100%; border-collapse: collapse; margin-top: 8px; }}
          th {{ background: #101e34; color: #fff; text-align: left; padding: 6px; font-size: 10px; }}
          td {{ border: 1px solid #dbe4ef; padding: 5px 6px; }}
          .kpis {{ display: flex; gap: 10px; margin: 14px 0; }}
          .kpi {{ flex: 1; background: #f3f6fa; border: 1px solid #dbe4ef; padding: 10px; border-radius: 8px; }}
          .kpi strong {{ display: block; font-size: 15px; color: #12645b; margin-top: 4px; }}
        </style></head><body>
          <div class="banner">
            <div class="eyebrow">GOBERNATIK · MARCO COBIT 2019</div>
            <h1>Informe Ejecutivo — {org['name']}</h1>
            <div>{assessment['title']} · {org['sector']}</div>
          </div>
          <div class="kpis">
            <div class="kpi">Capacidad Actual<strong>{kpis['overall_current_level']:.2f} / 5</strong></div>
            <div class="kpi">Capacidad Objetivo<strong>{kpis['overall_target_level']:.2f} / 5</strong></div>
            <div class="kpi">Brecha Promedio<strong>{kpis['overall_gap']:.2f}</strong></div>
            <div class="kpi">Avance Mejora<strong>{kpis['improvement_progress_pct']}%</strong></div>
          </div>
          <h2>1. Alcance y Contexto</h2>
          <p><strong>Alcance de TI:</strong> {org['scope']}</p>
          <p><strong>Contexto:</strong> {org.get('context', '')}</p>
          <h2>2. Resultados por Dominio COBIT 2019</h2>
          <table><thead><tr><th>Dominio</th><th>Alcance</th><th>Actual</th><th>Objetivo</th><th>Brecha</th></tr></thead>
          <tbody>{domain_rows}</tbody></table>
          <h2>3. Evaluación por Objetivo</h2>
          <table><thead><tr><th>Código</th><th>Objetivo</th><th>Prioridad</th><th>Actual</th><th>Objetivo</th><th>Brecha</th></tr></thead>
          <tbody>{obj_rows}</tbody></table>
          <h2>4. Plan de Mejora</h2>
          <table><thead><tr><th>Obj.</th><th>Acción</th><th>Prioridad</th><th>Responsable</th><th>Plazo</th><th>Avance</th></tr></thead>
          <tbody>{action_rows}</tbody></table>
        </body></html>"""
        return HTML(string=html).write_pdf()
    except (ImportError, OSError, RuntimeError):
        return _build_pure_python_pdf(payload)
