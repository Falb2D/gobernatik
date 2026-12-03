import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  CheckSquare,
  ClipboardCheck,
  Download,
  ExternalLink,
  FilePlus2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { DomainRadarChart, ObjectiveGapBarChart } from "../components/Charts";
import {
  createEvidence,
  deleteEvidence,
  fetchAssessmentDetail,
  fetchEvidences,
  initializeAssessmentScope,
  updateAssessmentMeta,
  updateObjectiveEvaluation,
} from "../services/cobit";
import type {
  AssessmentAnalytics,
  ObjectiveEvaluationRow,
  PracticeRating,
} from "../services/cobit";
import {
  createAssessment,
  errorMessage,
  fetchAssessments,
} from "../services/workspace";
import type { Organization } from "../services/workspace";

const RATINGS: ("N" | "P" | "L" | "F")[] = ["N", "P", "L", "F"];
const RATING_LABELS: Record<"N" | "P" | "L" | "F", string> = {
  N: "N · No logrado",
  P: "P · Parcial",
  L: "L · Amplio",
  F: "F · Total",
};

const EVIDENCE_TYPES = [
  { value: "document", label: "Documento / Informe" },
  { value: "policy", label: "Política / Procedimiento" },
  { value: "record", label: "Registro / Acta" },
  { value: "interview", label: "Entrevista" },
  { value: "system_log", label: "Bitácora / Log de sistema" },
  { value: "link", label: "Enlace / Repositorio" },
];

function ObjectiveEditor({
  assessmentId,
  objective,
  token,
  onUpdated,
}: {
  assessmentId: number;
  objective: ObjectiveEvaluationRow;
  token: string;
  onUpdated: (analytics: AssessmentAnalytics) => void;
}) {
  const cache = useQueryClient();
  const [targetLevel, setTargetLevel] = useState(objective.target_level);
  const [auditorNotes, setAuditorNotes] = useState(objective.auditor_notes);
  const [ratings, setRatings] = useState<Record<string, PracticeRating>>(
    () => objective.practice_ratings ?? {},
  );
  const [savedNotice, setSavedNotice] = useState(false);

  // Evidences state
  const [evTitle, setEvTitle] = useState("");
  const [evType, setEvType] = useState("document");
  const [evUrl, setEvUrl] = useState("");
  const [evNotes, setEvNotes] = useState("");
  const [evFile, setEvFile] = useState<File | null>(null);

  const evidencesQuery = useQuery({
    queryKey: ["evidences", assessmentId, objective.objective_code],
    queryFn: ({ signal }) =>
      fetchEvidences(assessmentId, objective.objective_code, signal),
  });

  const saveObjective = useMutation({
    mutationFn: () =>
      updateObjectiveEvaluation(assessmentId, objective.objective_code, token, {
        in_scope: objective.in_scope,
        target_level: targetLevel,
        practice_ratings: ratings,
        auditor_notes: auditorNotes,
      }),
    onSuccess: (updated) => {
      onUpdated(updated);
      setSavedNotice(true);
    },
  });

  const addEvidence = useMutation({
    mutationFn: (formData: FormData) =>
      createEvidence(assessmentId, token, formData),
    onSuccess: async () => {
      setEvTitle("");
      setEvUrl("");
      setEvNotes("");
      setEvFile(null);
      await cache.invalidateQueries({
        queryKey: ["evidences", assessmentId, objective.objective_code],
      });
      await cache.invalidateQueries({
        queryKey: ["assessment-detail", assessmentId],
      });
    },
  });

  const removeEvidence = useMutation({
    mutationFn: (id: number) => deleteEvidence(id, token),
    onSuccess: async () => {
      await cache.invalidateQueries({
        queryKey: ["evidences", assessmentId, objective.objective_code],
      });
      await cache.invalidateQueries({
        queryKey: ["assessment-detail", assessmentId],
      });
    },
  });

  function setPracticeValue(
    practiceCode: string,
    patch: Partial<PracticeRating>,
  ) {
    setSavedNotice(false);
    setRatings((prev) => {
      const current = prev[practiceCode] ?? {
        rating: "P",
        level: 2,
        notes: "",
      };
      return {
        ...prev,
        [practiceCode]: { ...current, ...patch },
      };
    });
  }

  function submitEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!evTitle.trim()) return;
    const fd = new FormData();
    fd.append("objective_code", objective.objective_code);
    fd.append("title", evTitle.trim());
    fd.append("evidence_type", evType);
    fd.append("reference_url", evUrl.trim());
    fd.append("notes", evNotes.trim());
    if (evFile) fd.append("file", evFile);
    addEvidence.mutate(fd);
  }

  return (
    <div className="stack-gap">
      <div className="detail-header">
        <span
          className={`domain-badge domain-${objective.domain.toLowerCase()}`}
        >
          {objective.objective_code}
        </span>
        <span className="area-tag">
          Prioridad DF: {objective.priority_score}/100
        </span>
        <span
          className={
            objective.gap >= 1.5
              ? "status-badge badge-critical"
              : objective.gap > 0.25
                ? "status-badge badge-high"
                : "status-badge badge-ok"
          }
        >
          Actual: {objective.current_level.toFixed(2)} · Obj: {targetLevel} ·
          Brecha: {objective.gap.toFixed(2)}
        </span>
      </div>

      <div>
        <h2>{objective.name}</h2>
        <p className="muted-note">{objective.purpose}</p>
      </div>

      <div className="workspace-form">
        <div className="workspace-fields">
          <label>
            Nivel de Capacidad Objetivo (1 a 5)
            <select
              value={targetLevel}
              onChange={(e) => {
                setTargetLevel(Number(e.target.value));
                setSavedNotice(false);
              }}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  Nivel {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Observaciones del auditor / Hallazgo preliminar
            <input
              value={auditorNotes}
              onChange={(e) => {
                setAuditorNotes(e.target.value);
                setSavedNotice(false);
              }}
              placeholder="Resume fortalezas o debilidades encontradas…"
            />
          </label>
        </div>
      </div>

      <div className="subpanel">
        <h3>
          Cuestionario de Prácticas COBIT 2019 (Escala N / P / L / F y Nivel
          0–5)
        </h3>
        <div className="practice-eval-list">
          {objective.practices.map((practice) => {
            const current = ratings[practice.code] ?? {
              rating: "N" as const,
              level: 1,
              notes: "",
            };
            return (
              <div key={practice.code} className="practice-eval-row">
                <div className="practice-eval-info">
                  <strong>{practice.code}</strong>
                  <span>{practice.name}</span>
                </div>
                <div className="practice-eval-controls">
                  <div
                    className="rating-group"
                    role="group"
                    aria-label={`Calificación ${practice.code}`}
                  >
                    {RATINGS.map((code) => (
                      <button
                        key={code}
                        type="button"
                        title={RATING_LABELS[code]}
                        className={
                          current.rating === code
                            ? `rating-btn rating-${code.toLowerCase()} is-active`
                            : "rating-btn"
                        }
                        onClick={() =>
                          setPracticeValue(practice.code, { rating: code })
                        }
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label={`Nivel ${practice.code}`}
                    value={current.level}
                    onChange={(e) =>
                      setPracticeValue(practice.code, {
                        level: Number(e.target.value),
                      })
                    }
                  >
                    {[0, 1, 2, 3, 4, 5].map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Nivel {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>

        <div className="workspace-actions" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="button button-solid"
            disabled={saveObjective.isPending}
            onClick={() => saveObjective.mutate()}
          >
            <Save size={16} />
            {saveObjective.isPending
              ? "Guardando…"
              : "Guardar calificación y recalcular brecha"}
          </button>
          {savedNotice && (
            <span className="workspace-success" aria-live="polite">
              Calificación de {objective.objective_code} guardada.
            </span>
          )}
          {saveObjective.isError && (
            <span className="workspace-error" role="alert">
              {errorMessage(
                saveObjective.error,
                "No se pudo guardar la calificación.",
              )}
            </span>
          )}
        </div>
      </div>

      {/* Evidencias */}
      <div className="subpanel">
        <h3>Evidencias verificables ({evidencesQuery.data?.length ?? 0})</h3>

        {evidencesQuery.data && evidencesQuery.data.length > 0 ? (
          <ul className="evidence-list">
            {evidencesQuery.data.map((ev) => (
              <li key={ev.id}>
                <div>
                  <strong>{ev.title}</strong>
                  <p className="muted-note">
                    {EVIDENCE_TYPES.find((t) => t.value === ev.evidence_type)
                      ?.label ?? ev.evidence_type}
                    {ev.notes ? ` · ${ev.notes}` : ""}
                  </p>
                </div>
                <div className="workspace-actions">
                  {ev.download_url && (
                    <a
                      className="button button-outline button-sm"
                      href={ev.download_url}
                      download={ev.original_filename || "evidencia"}
                    >
                      <Download size={14} />
                      {ev.original_filename || "Descargar"}
                    </a>
                  )}
                  {ev.reference_url && (
                    <a
                      className="button button-outline button-sm"
                      href={ev.reference_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink size={14} />
                      Enlace
                    </a>
                  )}
                  <button
                    type="button"
                    className="button button-danger button-sm"
                    aria-label={`Eliminar evidencia ${ev.title}`}
                    disabled={removeEvidence.isPending}
                    onClick={() => removeEvidence.mutate(ev.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted-note">
            Aún no hay evidencias registradas para {objective.objective_code}.
          </p>
        )}

        <form
          className="workspace-form evidence-form"
          onSubmit={submitEvidence}
        >
          <h4>Registrar nueva evidencia para {objective.objective_code}</h4>
          <div className="workspace-fields">
            <label>
              Título de la evidencia
              <input
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Ej. Acta de Comité CAB o Política aprobada"
                required
              />
            </label>
            <label>
              Tipo de evidencia
              <select
                value={evType}
                onChange={(e) => setEvType(e.target.value)}
              >
                {EVIDENCE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="workspace-fields">
            <label>
              URL o código de repositorio (opcional)
              <input
                value={evUrl}
                onChange={(e) => setEvUrl(e.target.value)}
                placeholder="https://intranet.empresa.pe/..."
              />
            </label>
            <label>
              Adjuntar archivo verificable (opcional)
              <input
                type="file"
                onChange={(e) => setEvFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <label>
            Notas de verificación
            <input
              value={evNotes}
              onChange={(e) => setEvNotes(e.target.value)}
              placeholder="Ej. Vigencia verificada, cobertura parcial en canales digitales"
            />
          </label>
          <div className="workspace-actions">
            <button
              type="submit"
              className="button button-outline"
              disabled={addEvidence.isPending || !evTitle.trim()}
            >
              <FilePlus2 size={16} />
              {addEvidence.isPending ? "Adjuntando…" : "Agregar evidencia"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EvaluationView({
  organizations,
  token,
  userId,
}: {
  organizations: Organization[];
  token: string;
  userId: number;
}) {
  const cache = useQueryClient();
  const [selectedOrgId, setSelectedOrgId] = useState<string>("");
  const organization =
    organizations.find((item) => String(item.id) === selectedOrgId) ??
    organizations[0];

  const [newTitle, setNewTitle] = useState("");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<
    number | null
  >(null);
  const [subTab, setSubTab] = useState<
    "cuestionario" | "alcance" | "resultados"
  >("cuestionario");
  const [selectedObjCode, setSelectedObjCode] = useState<string>("");
  const [domainFilter, setDomainFilter] = useState<string>("");

  const listQueryKey = ["workspace", userId, "assessments", organization?.id];
  const assessmentsQuery = useQuery({
    queryKey: listQueryKey,
    queryFn: ({ signal }) => fetchAssessments(organization.id, signal),
    enabled: Boolean(organization),
    retry: false,
  });

  const assessments = assessmentsQuery.data ?? [];
  const activeId =
    assessments.find((a) => a.id === selectedAssessmentId)?.id ??
    assessments[0]?.id ??
    null;

  const detailQueryKey = ["assessment-detail", activeId];
  const detailQuery = useQuery({
    queryKey: detailQueryKey,
    queryFn: ({ signal }) => fetchAssessmentDetail(activeId!, signal),
    enabled: activeId !== null,
    retry: false,
  });

  const createDraft = useMutation({
    mutationFn: (title: string) =>
      createAssessment(token, organization.id, title),
    onSuccess: async (created) => {
      setNewTitle("");
      await cache.invalidateQueries({ queryKey: listQueryKey });
      setSelectedAssessmentId(created.id);
    },
  });

  const syncScope = useMutation({
    mutationFn: (codes?: string[]) =>
      initializeAssessmentScope(activeId!, token, codes),
    onSuccess: (updated) => {
      cache.setQueryData(detailQueryKey, updated);
    },
  });

  const updateStatus = useMutation({
    mutationFn: (status: string) =>
      updateAssessmentMeta(activeId!, token, { status }),
    onSuccess: (updated) => {
      cache.setQueryData(detailQueryKey, updated);
      void cache.invalidateQueries({ queryKey: listQueryKey });
    },
  });

  const toggleScope = useMutation({
    mutationFn: ({ code, inScope }: { code: string; inScope: boolean }) =>
      updateObjectiveEvaluation(activeId!, code, token, { in_scope: inScope }),
    onSuccess: (updated) => {
      cache.setQueryData(detailQueryKey, updated);
    },
  });

  if (!organization) {
    return (
      <section className="workspace-panel">
        <h2>Iniciar evaluación COBIT 2019</h2>
        <p>Primero registra una organización en Caracterización.</p>
        <a className="button button-outline" href="#caracterizacion">
          Ir a caracterización
        </a>
      </section>
    );
  }

  const analytics = detailQuery.data;
  const inScopeObjectives =
    analytics?.objectives.filter((o) => o.in_scope) ?? [];
  const activeObjective =
    inScopeObjectives.find((o) => o.objective_code === selectedObjCode) ??
    inScopeObjectives[0] ??
    null;

  return (
    <div className="cobit-module stack-gap">
      {/* Selector de organización y evaluación + creador de borrador */}
      <section className="workspace-panel">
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
              {organizations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.sector}
                </option>
              ))}
            </select>
          </label>

          <label className="field-label">
            Evaluación activa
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
                <option value="">Sin evaluaciones registradas</option>
              )}
            </select>
          </label>
        </div>

        <form
          className="inline-create-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (newTitle.trim()) createDraft.mutate(newTitle.trim());
          }}
        >
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Nueva evaluación (ej. Auditoría COBIT 2019 — Banca Móvil 2026)"
            maxLength={160}
          />
          <button
            type="submit"
            className="button button-solid"
            disabled={createDraft.isPending || !newTitle.trim()}
          >
            <Plus size={16} />
            {createDraft.isPending ? "Creando…" : "Crear evaluación"}
          </button>
        </form>
      </section>

      {analytics && (
        <>
          {/* KPIs rápidos + cambio de estado */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <span>Capacidad Actual</span>
              <strong>
                {analytics.kpis.overall_current_level.toFixed(2)} / 5
              </strong>
              <small>Promedio en alcance</small>
            </div>
            <div className="kpi-card">
              <span>Capacidad Objetivo</span>
              <strong>
                {analytics.kpis.overall_target_level.toFixed(2)} / 5
              </strong>
              <small>Según Factores de Diseño</small>
            </div>
            <div className="kpi-card">
              <span>Brecha Consolidada</span>
              <strong
                className={analytics.kpis.overall_gap >= 1 ? "text-danger" : ""}
              >
                {analytics.kpis.overall_gap.toFixed(2)}
              </strong>
              <small>
                {analytics.kpis.critical_gaps_count} brechas críticas
              </small>
            </div>
            <div className="kpi-card">
              <span>Cobertura y Evidencias</span>
              <strong>
                {analytics.kpis.evaluated_count}/{analytics.kpis.in_scope_count}
              </strong>
              <small>
                {analytics.kpis.total_evidences} evidencias registradas
              </small>
            </div>
          </div>

          {/* Sub-navegación de evaluación */}
          <div className="cobit-toolbar">
            <div className="cobit-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={subTab === "cuestionario"}
                className={
                  subTab === "cuestionario" ? "tab-btn is-active" : "tab-btn"
                }
                onClick={() => setSubTab("cuestionario")}
              >
                <ClipboardCheck size={16} />
                Cuestionario y Evidencias ({inScopeObjectives.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === "alcance"}
                className={
                  subTab === "alcance" ? "tab-btn is-active" : "tab-btn"
                }
                onClick={() => setSubTab("alcance")}
              >
                <CheckSquare size={16} />
                Selección de Alcance (40 Obj.)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === "resultados"}
                className={
                  subTab === "resultados" ? "tab-btn is-active" : "tab-btn"
                }
                onClick={() => setSubTab("resultados")}
              >
                <BarChart3 size={16} />
                Resultados y Brechas
              </button>
            </div>

            <div className="workspace-actions">
              <select
                aria-label="Estado de evaluación"
                className="compact-select"
                value={analytics.status}
                onChange={(e) => updateStatus.mutate(e.target.value)}
              >
                <option value="draft">Estado: Borrador</option>
                <option value="in_progress">Estado: En progreso</option>
                <option value="completed">Estado: Completada</option>
              </select>
              <a className="button button-outline" href="#mejora">
                Ir a Plan de Mejora →
              </a>
            </div>
          </div>

          {subTab === "cuestionario" && (
            <div className="split-pane">
              <section className="pane-list">
                <p className="pane-count">
                  Objetivos en alcance (
                  <strong>{inScopeObjectives.length}</strong>)
                </p>
                <ul className="objective-list">
                  {inScopeObjectives.map((obj) => (
                    <li key={obj.objective_code}>
                      <button
                        type="button"
                        className={
                          activeObjective?.objective_code === obj.objective_code
                            ? "objective-item is-selected"
                            : "objective-item"
                        }
                        onClick={() => setSelectedObjCode(obj.objective_code)}
                      >
                        <div className="objective-item-head">
                          <span
                            className={`domain-badge domain-${obj.domain.toLowerCase()}`}
                          >
                            {obj.objective_code}
                          </span>
                          <span
                            className={
                              obj.gap >= 1.5
                                ? "status-badge badge-critical"
                                : obj.gap > 0.25
                                  ? "status-badge badge-high"
                                  : "status-badge badge-ok"
                            }
                          >
                            {obj.current_level.toFixed(1)} / {obj.target_level}
                          </span>
                        </div>
                        <strong>{obj.name}</strong>
                        <p>
                          Prácticas: {obj.evaluated_practices}/
                          {obj.total_practices} · Evidencias:{" "}
                          {obj.evidence_count}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="pane-detail workspace-panel">
                {activeObjective ? (
                  <ObjectiveEditor
                    key={`${analytics.id}-${activeObjective.objective_code}`}
                    assessmentId={analytics.id}
                    objective={activeObjective}
                    token={token}
                    onUpdated={(updated) =>
                      cache.setQueryData(detailQueryKey, updated)
                    }
                  />
                ) : (
                  <p>
                    Selecciona objetivos en la pestaña Alcance para evaluarlos.
                  </p>
                )}
              </section>
            </div>
          )}

          {subTab === "alcance" && (
            <section className="workspace-panel stack-gap">
              <div className="panel-head-row">
                <div>
                  <h3>
                    Catálogo de los 40 Objetivos COBIT 2019 en esta Evaluación
                  </h3>
                  <p className="muted-note">
                    Marca o desmarca los objetivos que formarán parte del
                    alcance de auditoría.
                  </p>
                </div>
                <button
                  type="button"
                  className="button button-outline"
                  disabled={syncScope.isPending}
                  onClick={() => syncScope.mutate(undefined)}
                >
                  <RefreshCw size={15} />
                  Sincronizar Top 15 desde Factores de Diseño
                </button>
              </div>

              <div className="filter-pills">
                {["", "EDM", "APO", "BAI", "DSS", "MEA"].map((d) => (
                  <button
                    key={d || "ALL"}
                    type="button"
                    className={domainFilter === d ? "pill is-active" : "pill"}
                    onClick={() => setDomainFilter(d)}
                  >
                    {d || "Todos (40)"}
                  </button>
                ))}
              </div>

              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>En alcance</th>
                      <th>Código</th>
                      <th>Objetivo COBIT 2019</th>
                      <th>Prioridad DF</th>
                      <th>Actual</th>
                      <th>Objetivo</th>
                      <th>Brecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.objectives
                      .filter((o) => !domainFilter || o.domain === domainFilter)
                      .map((obj) => (
                        <tr key={obj.objective_code}>
                          <td>
                            <input
                              type="checkbox"
                              checked={obj.in_scope}
                              aria-label={`Incluir ${obj.objective_code}`}
                              onChange={(e) =>
                                toggleScope.mutate({
                                  code: obj.objective_code,
                                  inScope: e.target.checked,
                                })
                              }
                            />
                          </td>
                          <td>
                            <span
                              className={`domain-badge domain-${obj.domain.toLowerCase()}`}
                            >
                              {obj.objective_code}
                            </span>
                          </td>
                          <td>{obj.name}</td>
                          <td>{obj.priority_score}/100</td>
                          <td>{obj.current_level.toFixed(2)}</td>
                          <td>Nivel {obj.target_level}</td>
                          <td>
                            <strong
                              className={obj.gap >= 1.5 ? "text-danger" : ""}
                            >
                              {obj.gap.toFixed(2)}
                            </strong>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {subTab === "resultados" && (
            <div className="stack-gap">
              <div className="card-grid-2">
                <section className="workspace-panel">
                  <h3>Radar de Madurez por Dominio COBIT 2019</h3>
                  <DomainRadarChart domains={analytics.domain_summary} />
                </section>
                <section className="workspace-panel">
                  <h3>Capacidad Actual vs. Objetivo por Objetivo</h3>
                  <ObjectiveGapBarChart objectives={analytics.objectives} />
                </section>
              </div>

              <section className="workspace-panel">
                <div className="panel-head-row">
                  <h3>Principales Brechas Detectadas</h3>
                  <a className="button button-solid" href="#mejora">
                    Gestionar Plan de Mejora →
                  </a>
                </div>
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Objetivo</th>
                        <th>Actual</th>
                        <th>Objetivo</th>
                        <th>Brecha</th>
                        <th>Observación del auditor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.top_gaps.map((g) => (
                        <tr key={g.objective_code}>
                          <td>
                            <strong>{g.objective_code}</strong> · {g.name}
                          </td>
                          <td>{g.current_level.toFixed(2)}</td>
                          <td>{g.target_level}</td>
                          <td>
                            <span
                              className={
                                g.gap >= 1.5
                                  ? "status-badge badge-critical"
                                  : "status-badge badge-high"
                              }
                            >
                              -{g.gap.toFixed(2)}
                            </span>
                          </td>
                          <td>{g.auditor_notes || "Sin observación"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
