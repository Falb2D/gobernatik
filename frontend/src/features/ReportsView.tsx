import { useQuery } from "@tanstack/react-query";
import { FileDown, FileText, Printer } from "lucide-react";
import { useState } from "react";
import { DomainRadarChart, ObjectiveGapBarChart } from "../components/Charts";
import {
  downloadDocxReport,
  downloadPdfReport,
  fetchReportSummary,
} from "../services/cobit";
import { fetchAssessments } from "../services/workspace";
import type { Organization } from "../services/workspace";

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

export function ReportsView({
  organizations,
  userId,
}: {
  organizations: Organization[];
  userId: number;
}) {
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const organization =
    organizations.find((o) => String(o.id) === selectedOrgId) ??
    organizations[0];

  const [selectedAssessmentId, setSelectedAssessmentId] = useState<
    number | null
  >(null);

  const assessmentsQuery = useQuery({
    queryKey: ["workspace", userId, "assessments", organization?.id],
    queryFn: ({ signal }) => fetchAssessments(organization.id, signal),
    enabled: Boolean(organization),
    retry: false,
  });

  const assessments = assessmentsQuery.data ?? [];
  const activeId =
    assessments.find((a) => a.id === selectedAssessmentId)?.id ??
    assessments[0]?.id ??
    null;

  const reportQuery = useQuery({
    queryKey: ["report-summary", activeId],
    queryFn: ({ signal }) => fetchReportSummary(activeId!, signal),
    enabled: activeId !== null,
    retry: false,
  });

  if (!organization) {
    return (
      <section className="workspace-panel">
        <h2>Reportes Ejecutivos COBIT 2019</h2>
        <p>Registra una organización y una evaluación para emitir reportes.</p>
        <a className="button button-outline" href="#caracterizacion">
          Ir a caracterización
        </a>
      </section>
    );
  }

  const report = reportQuery.data;

  return (
    <div className="cobit-module stack-gap">
      <section className="workspace-panel no-print">
        <div className="workspace-fields">
          <label className="field-label">
            Organización
            <select
              value={organization.id}
              onChange={(e) => {
                setSelectedOrgId(e.target.value);
                setSelectedAssessmentId(null);
              }}
            >
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} · {o.sector}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Evaluación para el reporte
            <select
              value={activeId ?? ""}
              disabled={!assessments.length}
              onChange={(e) => setSelectedAssessmentId(Number(e.target.value))}
            >
              {assessments.length ? (
                assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))
              ) : (
                <option value="">Sin evaluaciones</option>
              )}
            </select>
          </label>
        </div>

        {activeId && (
          <div className="workspace-actions" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="button button-solid"
              onClick={() => downloadDocxReport(activeId, report)}
            >
              <FileText size={16} />
              Descargar Informe Word (.docx)
            </button>
            <button
              type="button"
              className="button button-solid"
              onClick={() => downloadPdfReport(activeId, report)}
            >
              <FileDown size={16} />
              Descargar Informe PDF (.pdf)
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              Imprimir vista ejecutiva
            </button>
          </div>
        )}
      </section>

      {reportQuery.isPending && (
        <p className="muted-note">Generando vista previa del informe…</p>
      )}

      {report && (
        <div className="report-sheet stack-gap">
          <section className="report-banner">
            <p className="eyebrow hero-eyebrow">
              INFORME EJECUTIVO DE GOBIERNO Y GESTIÓN DE TI · COBIT 2019
            </p>
            <h2>{report.organization.name}</h2>
            <p className="report-subtitle">
              {report.assessment.title} · {report.organization.sector}
            </p>
            <p className="report-scope">
              <strong>Alcance de TI:</strong> {report.organization.scope}
            </p>
          </section>

          <div className="kpi-grid">
            <div className="kpi-card">
              <span>Capacidad Actual Global</span>
              <strong>
                {report.assessment.kpis.overall_current_level.toFixed(2)} / 5
              </strong>
              <small>Nivel de madurez promedio</small>
            </div>
            <div className="kpi-card">
              <span>Capacidad Objetivo</span>
              <strong>
                {report.assessment.kpis.overall_target_level.toFixed(2)} / 5
              </strong>
              <small>Meta según DF1–DF10</small>
            </div>
            <div className="kpi-card">
              <span>Brecha Promedio</span>
              <strong className="text-danger">
                -{report.assessment.kpis.overall_gap.toFixed(2)}
              </strong>
              <small>
                {report.assessment.kpis.critical_gaps_count} brechas críticas
              </small>
            </div>
            <div className="kpi-card">
              <span>Plan de Mejora y Evidencias</span>
              <strong>
                {report.assessment.kpis.improvement_progress_pct}%
              </strong>
              <small>
                {report.actions.length} acciones · {report.evidences.length}{" "}
                evidencias
              </small>
            </div>
          </div>

          <div className="card-grid-2">
            <section className="workspace-panel">
              <h3>Radar de Madurez por Dominio COBIT 2019</h3>
              <DomainRadarChart domains={report.assessment.domain_summary} />
            </section>
            <section className="workspace-panel">
              <h3>Capacidad Actual vs. Objetivo (Objetivos en Alcance)</h3>
              <ObjectiveGapBarChart objectives={report.assessment.objectives} />
            </section>
          </div>

          <section className="workspace-panel">
            <h3>Resumen por Dominio COBIT 2019</h3>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Dominio</th>
                    <th>Área</th>
                    <th>Objetivos</th>
                    <th>Capacidad Actual</th>
                    <th>Capacidad Objetivo</th>
                    <th>Brecha</th>
                  </tr>
                </thead>
                <tbody>
                  {report.assessment.domain_summary.map((d) => (
                    <tr key={d.code}>
                      <td>
                        <span
                          className={`domain-badge domain-${d.code.toLowerCase()}`}
                        >
                          {d.code}
                        </span>{" "}
                        {d.name}
                      </td>
                      <td>{d.area}</td>
                      <td>{d.in_scope_count}</td>
                      <td>{d.average_current.toFixed(2)}</td>
                      <td>{d.average_target.toFixed(2)}</td>
                      <td>
                        <strong
                          className={d.average_gap >= 1.2 ? "text-danger" : ""}
                        >
                          {d.average_gap.toFixed(2)}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="workspace-panel">
            <h3>
              Plan de Mejora Priorizado ({report.actions.length} acciones)
            </h3>
            {report.actions.length ? (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Obj.</th>
                      <th>Hallazgo</th>
                      <th>Acción de Mejora</th>
                      <th>Prioridad</th>
                      <th>Responsable</th>
                      <th>Plazo</th>
                      <th>Estado / Avance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.actions.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <strong>{a.objective_code}</strong>
                        </td>
                        <td>{a.finding_title}</td>
                        <td>{a.action_title}</td>
                        <td>
                          <span
                            className={
                              a.priority === "critical"
                                ? "status-badge badge-critical"
                                : a.priority === "high"
                                  ? "status-badge badge-high"
                                  : "status-badge badge-neutral"
                            }
                          >
                            {PRIORITY_LABELS[a.priority] ?? a.priority}
                          </span>
                        </td>
                        <td>{a.responsible || "Por asignar"}</td>
                        <td>{a.due_date || "Sin definir"}</td>
                        <td>
                          {STATUS_LABELS[a.status] ?? a.status} ({a.progress}%)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted-note">
                No hay acciones registradas en el plan de mejora.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
