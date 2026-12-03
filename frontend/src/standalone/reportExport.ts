/**
 * Generadores 100% nativos en navegador de informes Word (.docx) y PDF (.pdf)
 * para el modo Standalone en Vercel (sin dependencias externas).
 */
import type { ReportSummaryPayload } from "../services/cobit";

const PRIORITY_LABELS: Record<string, string> = {
  critical: "Crítica",
  high: "Alta",
  medium: "Media",
  low: "Baja",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendiente",
  in_progress: "En curso",
  completed: "Completada",
};

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "gobernatik"
  );
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ============================================================================
// 1. GENERADOR WORD (.docx) — OOXML + ZIP STORE (CRC-32)
// ============================================================================

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipStore(
  entries: { name: string; content: string }[],
): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = encoder.encode(entry.content);
    const crc = crc32(dataBytes);

    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    new Uint8Array(localHeader, 30).set(nameBytes);

    localParts.push(new Uint8Array(localHeader), dataBytes);

    const centralHeader = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(centralHeader);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    new Uint8Array(centralHeader, 46).set(nameBytes);

    centralParts.push(new Uint8Array(centralHeader));
    offset += 30 + nameBytes.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + 22;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of [...localParts, ...centralParts, new Uint8Array(eocd)]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

function xmlEsc(text: string): string {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wPara(
  text: string,
  opts?: {
    bold?: boolean;
    sizeHalfPt?: number;
    color?: string;
    spaceAfter?: number;
  },
): string {
  const sz = opts?.sizeHalfPt ?? 20;
  const color = opts?.color ? `<w:color w:val="${opts.color}"/>` : "";
  const bold = opts?.bold ? "<w:b/>" : "";
  const after = opts?.spaceAfter ?? 120;
  return `<w:p><w:pPr><w:spacing w:after="${after}"/></w:pPr><w:r><w:rPr>${bold}${color}<w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${xmlEsc(text)}</w:t></w:r></w:p>`;
}

function wTable(headers: string[], rows: string[][]): string {
  const border =
    '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:color="E2E8F0"/><w:insideV w:val="single" w:sz="4" w:color="E2E8F0"/></w:tblBorders>';

  const hdrCells = headers
    .map(
      (h) =>
        `<w:tc><w:tcPr><w:shd w:val="clear" w:fill="101E34"/></w:tcPr>${wPara(h, { bold: true, sizeHalfPt: 18, color: "FFFFFF", spaceAfter: 40 })}</w:tc>`,
    )
    .join("");

  const bodyRows = rows
    .map(
      (r, idx) =>
        `<w:tr>${r
          .map(
            (cell) =>
              `<w:tc>${idx % 2 === 1 ? '<w:tcPr><w:shd w:val="clear" w:fill="F8FAFC"/></w:tcPr>' : ""}${wPara(cell, { sizeHalfPt: 17, spaceAfter: 40 })}</w:tc>`,
          )
          .join("")}</w:tr>`,
    )
    .join("");

  return `<w:tbl><w:tblPr><w:tblW w:w="9500" w:type="dxa"/>${border}</w:tblPr><w:tr>${hdrCells}</w:tr>${bodyRows}</w:tbl>`;
}

export function exportStandaloneDocx(payload: ReportSummaryPayload) {
  const { organization: org, assessment, evidences, actions } = payload;
  const kpis = assessment.kpis;
  const inScope = assessment.objectives.filter((o) => o.in_scope);
  const nowStr = new Date().toLocaleString("es-PE");

  const bodyXml = [
    wPara("GOBERNATIK · PLATAFORMA DE GOBIERNO Y GESTIÓN DE TI (COBIT 2019)", {
      bold: true,
      sizeHalfPt: 18,
      color: "12645B",
      spaceAfter: 80,
    }),
    wPara(`Informe Ejecutivo COBIT 2019 — ${org.name}`, {
      bold: true,
      sizeHalfPt: 36,
      color: "101E34",
      spaceAfter: 100,
    }),
    wPara(
      `Evaluación: ${assessment.title} | Sector: ${org.sector} | Emitido: ${nowStr}`,
      {
        sizeHalfPt: 18,
        color: "465A72",
        spaceAfter: 200,
      },
    ),
    wPara("1. Caracterización y Alcance Organizacional", {
      bold: true,
      sizeHalfPt: 26,
      color: "101E34",
    }),
    wPara(`Alcance de TI: ${org.scope}`),
    org.context ? wPara(`Contexto organizacional: ${org.context}`) : "",
    wPara("2. Resumen Ejecutivo de Resultados", {
      bold: true,
      sizeHalfPt: 26,
      color: "101E34",
    }),
    wTable(
      ["Indicador Clave", "Resultado"],
      [
        [
          "Capacidad actual promedio",
          `${kpis.overall_current_level.toFixed(2)} / 5.00`,
        ],
        [
          "Capacidad objetivo promedio",
          `${kpis.overall_target_level.toFixed(2)} / 5.00`,
        ],
        [
          "Brecha promedio consolidada",
          `${kpis.overall_gap.toFixed(2)} niveles`,
        ],
        [
          "Cobertura en alcance",
          `${kpis.evaluated_count} de ${kpis.in_scope_count} objetivos (${kpis.completion_pct}%)`,
        ],
        ["Brechas críticas (>= 1.5)", String(kpis.critical_gaps_count)],
        ["Evidencias registradas", String(kpis.total_evidences)],
        [
          "Plan de mejora",
          `${kpis.total_actions} acciones (${kpis.improvement_progress_pct}% avance)`,
        ],
      ],
    ),
    wPara("3. Madurez y Brechas por Dominio COBIT 2019", {
      bold: true,
      sizeHalfPt: 26,
      color: "101E34",
    }),
    wTable(
      ["Dominio", "Obj. alcance", "Actual", "Objetivo", "Brecha"],
      assessment.domain_summary.map((d) => [
        `${d.code} · ${d.name}`,
        String(d.in_scope_count),
        d.average_current.toFixed(2),
        d.average_target.toFixed(2),
        d.average_gap.toFixed(2),
      ]),
    ),
    wPara("4. Evaluación Detallada de Objetivos en Alcance", {
      bold: true,
      sizeHalfPt: 26,
      color: "101E34",
    }),
    wTable(
      [
        "Código",
        "Objetivo COBIT 2019",
        "Prio",
        "Actual",
        "Objetivo",
        "Brecha",
        "Evid.",
      ],
      inScope.map((o) => [
        o.objective_code,
        o.name,
        String(o.priority_score),
        o.current_level.toFixed(2),
        String(o.target_level),
        o.gap.toFixed(2),
        String(o.evidence_count),
      ]),
    ),
    wPara("5. Evidencias Documentales Registradas", {
      bold: true,
      sizeHalfPt: 26,
      color: "101E34",
    }),
    evidences.length
      ? wTable(
          ["Objetivo", "Evidencia", "Tipo", "Referencia"],
          evidences.map((e) => [
            e.objective_code,
            e.title,
            e.evidence_type,
            e.original_filename || e.reference_url || "Registro documental",
          ]),
        )
      : wPara("No se registraron evidencias."),
    wPara("6. Plan de Mejora Priorizado", {
      bold: true,
      sizeHalfPt: 26,
      color: "101E34",
    }),
    actions.length
      ? wTable(
          [
            "Obj.",
            "Hallazgo",
            "Acción de Mejora",
            "Prioridad",
            "Responsable",
            "Plazo",
            "Estado",
          ],
          actions.map((a) => [
            a.objective_code,
            a.finding_title,
            a.action_title,
            PRIORITY_LABELS[a.priority] ?? a.priority,
            a.responsible || "Por asignar",
            a.due_date || "Sin fecha",
            `${STATUS_LABELS[a.status] ?? a.status} (${a.progress}%)`,
          ]),
        )
      : wPara("No hay acciones definidas en el plan de mejora."),
  ].join("");

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${bodyXml}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000"/></w:sectPr></w:body>
</w:document>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`;

  const zipBytes = buildZipStore([
    { name: "[Content_Types].xml", content: contentTypes },
    { name: "_rels/.rels", content: rels },
    { name: "word/_rels/document.xml.rels", content: docRels },
    { name: "word/document.xml", content: documentXml },
  ]);

  const blob = new Blob([zipBytes.buffer as ArrayBuffer], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  triggerDownload(blob, `informe-cobit-${slugify(org.name)}.docx`);
}

// ============================================================================
// 2. GENERADOR PDF (.pdf) — PDF 1.4 multipágina corporativo en TypeScript puro
// ============================================================================

function pdfEscape(text: string): string {
  const cleaned = String(text)
    .replace(/—/g, "-")
    .replace(/–/g, "-")
    .replace(/·/g, "-")
    .replace(/•/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, "...");
  let out = "";
  for (let i = 0; i < cleaned.length; i++) {
    const code = cleaned.charCodeAt(i);
    const ch = code <= 255 ? cleaned[i] : "?";
    if (ch === "\\" || ch === "(" || ch === ")") out += "\\" + ch;
    else out += ch;
  }
  return out;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (!line) line = w;
    else if (line.length + 1 + w.length <= maxChars) line += " " + w;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function stringToLatin1Bytes(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    bytes[i] = code <= 255 ? code : 63;
  }
  return bytes;
}

class BrowserExecutivePDF {
  readonly WIDTH = 595;
  readonly HEIGHT = 842;
  readonly MARGIN = 42;
  pages: string[][] = [];
  y = 800;

  constructor() {
    this.newPage();
  }

  private newPage() {
    this.pages.push([]);
    this.y = this.HEIGHT - this.MARGIN;
  }

  private get cur() {
    return this.pages[this.pages.length - 1];
  }

  ensureSpace(needed: number) {
    if (this.y - needed < 54) {
      this.newPage();
      this.drawRect(0, this.HEIGHT - 24, this.WIDTH, 24, [0.063, 0.118, 0.204]);
      this.drawText(
        this.MARGIN,
        this.HEIGHT - 16,
        "GOBERNATIK - Informe Ejecutivo COBIT 2019",
        8.5,
        true,
        [0.64, 0.94, 0.88],
      );
      this.y = this.HEIGHT - 46;
    }
  }

  drawRect(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: [number, number, number],
    stroke?: [number, number, number],
  ) {
    const [r, g, b] = fill;
    let cmd = `q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg `;
    if (stroke) {
      const [sr, sg, sb] = stroke;
      cmd += `${sr.toFixed(3)} ${sg.toFixed(3)} ${sb.toFixed(3)} RG 0.6 w ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re B Q`;
    } else {
      cmd += `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f Q`;
    }
    this.cur.push(cmd);
  }

  drawText(
    x: number,
    y: number,
    text: string,
    size = 9.5,
    bold = false,
    color: [number, number, number] = [0.08, 0.14, 0.23],
  ) {
    const font = bold ? "F2" : "F1";
    const [r, g, b] = color;
    this.cur.push(
      `BT /${font} ${size.toFixed(1)} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${pdfEscape(text)}) Tj ET`,
    );
  }

  addSectionTitle(title: string) {
    this.ensureSpace(34);
    this.y -= 8;
    this.drawRect(this.MARGIN, this.y - 4, 4, 15, [0.071, 0.392, 0.357]);
    this.drawText(
      this.MARGIN + 10,
      this.y,
      title,
      12,
      true,
      [0.063, 0.118, 0.204],
    );
    this.y -= 18;
  }

  addParagraph(text: string) {
    for (const line of wrapText(text, 94)) {
      this.ensureSpace(14);
      this.drawText(this.MARGIN, this.y, line, 9.2, false, [0.24, 0.32, 0.42]);
      this.y -= 13;
    }
    this.y -= 4;
  }

  addTable(headers: string[], colWidths: number[], rows: string[][]) {
    const totalW = colWidths.reduce((a, b) => a + b, 0);
    const rowH = 18;
    this.ensureSpace(rowH * 2 + 10);
    this.drawRect(
      this.MARGIN,
      this.y - rowH + 4,
      totalW,
      rowH,
      [0.063, 0.118, 0.204],
    );
    let cx = this.MARGIN + 4;
    headers.forEach((h, i) => {
      this.drawText(cx, this.y - 9, h, 8.2, true, [1, 1, 1]);
      cx += colWidths[i];
    });
    this.y -= rowH;

    rows.forEach((row, idx) => {
      this.ensureSpace(rowH + 4);
      const bg: [number, number, number] =
        idx % 2 === 1 ? [0.96, 0.98, 0.99] : [1, 1, 1];
      this.drawRect(
        this.MARGIN,
        this.y - rowH + 4,
        totalW,
        rowH,
        bg,
        [0.86, 0.9, 0.94],
      );
      cx = this.MARGIN + 4;
      row.forEach((val, i) => {
        const maxChars = Math.max(6, Math.floor(colWidths[i] / 4.7));
        const txt =
          val.length > maxChars ? `${val.slice(0, maxChars - 2)}..` : val;
        this.drawText(cx, this.y - 9, txt, 8.0);
        cx += colWidths[i];
      });
      this.y -= rowH;
    });
    this.y -= 10;
  }

  render(): Uint8Array {
    const totalPages = this.pages.length;
    this.pages.forEach((page, idx) => {
      const footer = `GOBERNATIK - Marco COBIT 2019 - Pagina ${idx + 1} de ${totalPages}`;
      page.push(
        `BT /F1 8 Tf 0.40 0.48 0.56 rg 1 0 0 1 ${this.MARGIN} 26 Tm (${pdfEscape(footer)}) Tj ET`,
      );
    });

    const objects: string[] = [];
    const addObj = (body: string) => {
      objects.push(body);
      return objects.length;
    };

    const fontReg = addObj(
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    );
    const fontBold = addObj(
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    );
    const pagesId = addObj("");
    const pageIds: number[] = [];

    for (const cmds of this.pages) {
      const stream = cmds.join("\n");
      const contentId = addObj(
        `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      );
      const pid = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${this.WIDTH} ${this.HEIGHT}] /Resources << /Font << /F1 ${fontReg} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${contentId} 0 R >>`,
      );
      pageIds.push(pid);
    }

    objects[pagesId - 1] =
      `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

    let out = "%PDF-1.4\n";
    const offsets: number[] = [0];
    objects.forEach((obj, i) => {
      offsets.push(out.length);
      out += `${i + 1} 0 obj\n${obj}\nendobj\n`;
    });

    const xrefOffset = out.length;
    out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) {
      out += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    return stringToLatin1Bytes(out);
  }
}

export function exportStandalonePdf(payload: ReportSummaryPayload) {
  const { organization: org, assessment, evidences, actions } = payload;
  const kpis = assessment.kpis;
  const inScope = assessment.objectives.filter((o) => o.in_scope);
  const pdf = new BrowserExecutivePDF();

  // Banner portada
  pdf.drawRect(0, pdf.HEIGHT - 122, pdf.WIDTH, 122, [0.063, 0.118, 0.204]);
  pdf.drawText(
    pdf.MARGIN,
    pdf.HEIGHT - 36,
    "GOBERNATIK - PLATAFORMA DE GOBIERNO Y GESTION DE TI (COBIT 2019)",
    8.5,
    true,
    [0.44, 0.92, 0.84],
  );
  pdf.drawText(
    pdf.MARGIN,
    pdf.HEIGHT - 64,
    `Informe Ejecutivo: ${org.name}`,
    18,
    true,
    [1, 1, 1],
  );
  pdf.drawText(
    pdf.MARGIN,
    pdf.HEIGHT - 86,
    `Evaluacion: ${assessment.title}`,
    10.5,
    false,
    [0.86, 0.91, 0.97],
  );
  pdf.drawText(
    pdf.MARGIN,
    pdf.HEIGHT - 104,
    `Sector: ${org.sector} | Emitido: ${new Date().toLocaleDateString("es-PE")}`,
    8.8,
    false,
    [0.72, 0.8, 0.9],
  );
  pdf.y = pdf.HEIGHT - 144;

  // KPIs
  const cards: [string, string][] = [
    ["Capacidad Actual", `${kpis.overall_current_level.toFixed(2)} / 5.00`],
    ["Capacidad Objetivo", `${kpis.overall_target_level.toFixed(2)} / 5.00`],
    ["Brecha Promedio", `${kpis.overall_gap.toFixed(2)} niveles`],
    [
      "Avance Plan Mejora",
      `${kpis.improvement_progress_pct}% (${kpis.total_actions} acc.)`,
    ],
  ];
  cards.forEach(([label, val], idx) => {
    const cx = pdf.MARGIN + idx * 130;
    pdf.drawRect(
      cx,
      pdf.y - 46,
      122,
      46,
      [0.94, 0.97, 0.98],
      [0.8, 0.88, 0.92],
    );
    pdf.drawText(cx + 8, pdf.y - 16, label, 7.8, true, [0.28, 0.36, 0.45]);
    pdf.drawText(cx + 8, pdf.y - 35, val, 11.5, true, [0.07, 0.39, 0.36]);
  });
  pdf.y -= 62;

  pdf.addSectionTitle("1. Caracterización y Alcance Organizacional");
  pdf.addParagraph(`Alcance de TI: ${org.scope}`);
  if (org.context) pdf.addParagraph(`Contexto organizacional: ${org.context}`);

  pdf.addSectionTitle("2. Madurez y Brechas por Dominio COBIT 2019");
  for (const dom of assessment.domain_summary) {
    pdf.ensureSpace(28);
    pdf.drawText(
      pdf.MARGIN,
      pdf.y,
      `${dom.code} - ${dom.name} (${dom.in_scope_count} obj.)`,
      8.8,
      true,
    );
    pdf.drawText(
      pdf.MARGIN + 368,
      pdf.y,
      `Actual: ${dom.average_current.toFixed(2)} | Obj: ${dom.average_target.toFixed(2)} | Brecha: ${dom.average_gap.toFixed(2)}`,
      8.0,
      false,
      [0.28, 0.36, 0.45],
    );
    const barY = pdf.y - 12;
    const barW = 340;
    pdf.drawRect(pdf.MARGIN, barY, barW, 7, [0.89, 0.93, 0.96]);
    pdf.drawRect(
      pdf.MARGIN,
      barY,
      Math.min(barW, (dom.average_target / 5) * barW),
      7,
      [0.76, 0.86, 0.92],
    );
    pdf.drawRect(
      pdf.MARGIN,
      barY,
      Math.min(barW, (dom.average_current / 5) * barW),
      7,
      [0.071, 0.392, 0.357],
    );
    pdf.y -= 25;
  }

  pdf.addSectionTitle("3. Evaluación de Objetivos en Alcance");
  pdf.addTable(
    ["Cod.", "Objetivo COBIT 2019", "Prio", "Actual", "Obj.", "Brecha", "Evid"],
    [44, 240, 38, 48, 38, 52, 48],
    inScope.map((o) => [
      o.objective_code,
      o.name,
      String(o.priority_score),
      o.current_level.toFixed(2),
      String(o.target_level),
      o.gap.toFixed(2),
      String(o.evidence_count),
    ]),
  );

  pdf.addSectionTitle("4. Evidencias Verificables Registradas");
  if (evidences.length) {
    pdf.addTable(
      ["Obj.", "Título de Evidencia", "Tipo", "Referencia / Archivo"],
      [48, 200, 82, 178],
      evidences.map((e) => [
        e.objective_code,
        e.title,
        e.evidence_type,
        e.original_filename || e.reference_url || "Registro documental",
      ]),
    );
  } else {
    pdf.addParagraph("No se registraron evidencias.");
  }

  pdf.addSectionTitle("5. Plan de Mejora Priorizado");
  if (actions.length) {
    pdf.addTable(
      [
        "Obj.",
        "Acción de Mejora",
        "Prioridad",
        "Responsable",
        "Plazo",
        "Estado",
      ],
      [42, 180, 56, 108, 58, 64],
      actions.map((a) => [
        a.objective_code,
        a.action_title,
        PRIORITY_LABELS[a.priority] ?? a.priority,
        a.responsible || "Por asignar",
        a.due_date || "-",
        `${STATUS_LABELS[a.status] ?? a.status} ${a.progress}%`,
      ]),
    );
  } else {
    pdf.addParagraph("No existen acciones registradas.");
  }

  const pdfBytes = pdf.render();
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], {
    type: "application/pdf",
  });
  triggerDownload(blob, `informe-cobit-${slugify(org.name)}.pdf`);
}
