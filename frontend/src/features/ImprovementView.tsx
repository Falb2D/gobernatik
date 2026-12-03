import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import {
  createAction,
  deleteAction,
  fetchActions,
  generateActions,
  updateAction,
} from "../services/cobit";
import type { ImprovementActionItem } from "../services/cobit";
import { errorMessage, fetchAssessments } from "../services/workspace";
import type { Organization } from "../services/workspace";

const PRIORITY_LABELS: Record<ImprovementActionItem["priority"], string> = {
  critical: "Crítica",
  high: "Alta",
  medium: "Media",
  low: "Baja",
};

const COMMON_OBJECTIVES = [
  "EDM01",
  "EDM02",
  "EDM03",
  "EDM04",
  "EDM05",
  "APO01",
  "APO02",
  "APO03",
  "APO04",
  "APO05",
  "APO06",
  "APO07",
  "APO08",
  "APO09",
  "APO10",
  "APO11",
  "APO12",
  "APO13",
  "APO14",
  "BAI01",
  "BAI02",
  "BAI03",
  "BAI04",
  "BAI05",
  "BAI06",
  "BAI07",
  "BAI08",
  "BAI09",
  "BAI10",
  "BAI11",
  "DSS01",
  "DSS02",
  "DSS03",
  "DSS04",
  "DSS05",
  "DSS06",
  "MEA01",
  "MEA02",
  "MEA03",
  "MEA04",
];

export function ImprovementView({
  organizations,
  token,
  userId,
}: {
  organizations: Organization[];
  token: string;
  userId: number;
}) {
  const cache = useQueryClient();
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const organization =
    organizations.find((o) => String(o.id) === selectedOrgId) ??
    organizations[0];

  const [selectedAssessmentId, setSelectedAssessmentId] = useState<
    number | null
  >(null);
  const [priorityFilter, setPriorityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");

  // New action form state
  const [objCode, setObjCode] = useState("BAI06");
  const [findingTitle, setFindingTitle] = useState("");
  const [actionTitle, setActionTitle] = useState("");
  const [actionDescription, setActionDescription] = useState("");
  const [priority, setPriority] =
    useState<ImprovementActionItem["priority"]>("high");
  const [responsible, setResponsible] = useState("");
  const [dueDate, setDueDate] = useState("");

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

  const actionsQueryKey = ["actions", activeId];
  const actionsQuery = useQuery({
    queryKey: actionsQueryKey,
    queryFn: ({ signal }) => fetchActions(activeId!, signal),
    enabled: activeId !== null,
    retry: false,
  });

  const autoGenerate = useMutation({
    mutationFn: () => generateActions(activeId!, token),
    onSuccess: (res) => {
      cache.setQueryData(actionsQueryKey, res.actions);
      setNotice(
        res.created_count > 0
          ? `Se generaron ${res.created_count} nuevas acciones a partir de brechas COBIT.`
          : "Todas las brechas actuales ya tienen una acción vinculada en el plan.",
      );
    },
  });

  const addAction = useMutation({
    mutationFn: () =>
      createAction(activeId!, token, {
        objective_code: objCode,
        finding_title: findingTitle.trim(),
        action_title: actionTitle.trim(),
        action_description: actionDescription.trim(),
        priority,
        responsible: responsible.trim(),
        due_date: dueDate || null,
      }),
    onSuccess: async () => {
      setFindingTitle("");
      setActionTitle("");
      setActionDescription("");
      setResponsible("");
      setDueDate("");
      setShowForm(false);
      setNotice("Acción de mejora agregada correctamente.");
      await cache.invalidateQueries({ queryKey: actionsQueryKey });
    },
  });

  const patchAction = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: number;
      patch: Partial<ImprovementActionItem>;
    }) => updateAction(id, token, patch),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: actionsQueryKey });
    },
  });

  const removeAction = useMutation({
    mutationFn: (id: number) => deleteAction(id, token),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: actionsQueryKey });
    },
  });

  if (!organization) {
    return (
      <section className="workspace-panel">
        <h2>Plan de mejora COBIT 2019</h2>
        <p>Primero registra una organización y una evaluación.</p>
        <a className="button button-outline" href="#caracterizacion">
          Ir a caracterización
        </a>
      </section>
    );
  }

  const actions = actionsQuery.data ?? [];
  const filtered = actions.filter(
    (a) =>
      (!priorityFilter || a.priority === priorityFilter) &&
      (!statusFilter || a.status === statusFilter),
  );

  const avgProgress = actions.length
    ? Math.round(
        actions.reduce((acc, a) => acc + a.progress, 0) / actions.length,
      )
    : 0;
  const completedCount = actions.filter((a) => a.status === "completed").length;
  const criticalCount = actions.filter((a) => a.priority === "critical").length;

  function submitNew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!findingTitle.trim() || !actionTitle.trim()) return;
    addAction.mutate();
  }

  return (
    <div className="cobit-module stack-gap">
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
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} · {o.sector}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Evaluación vinculada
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
              disabled={autoGenerate.isPending}
              onClick={() => autoGenerate.mutate()}
            >
              <Sparkles size={16} />
              {autoGenerate.isPending
                ? "Analizando brechas…"
                : "Generar hallazgos desde brechas COBIT"}
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => setShowForm(!showForm)}
            >
              <Plus size={16} />
              {showForm ? "Ocultar formulario" : "Nueva acción manual"}
            </button>
            <a className="button button-outline" href="#reportes">
              Ver Reporte Ejecutivo →
            </a>
          </div>
        )}

        {notice && (
          <p
            className="workspace-success"
            aria-live="polite"
            style={{ marginTop: 10 }}
          >
            {notice}
          </p>
        )}
        {autoGenerate.isError && (
          <p className="workspace-error" role="alert">
            {errorMessage(
              autoGenerate.error,
              "No se pudieron generar acciones.",
            )}
          </p>
        )}
      </section>

      {activeId && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <span>Acciones en el Plan</span>
              <strong>{actions.length}</strong>
              <small>Trazables a objetivos COBIT</small>
            </div>
            <div className="kpi-card">
              <span>Prioridad Crítica</span>
              <strong className="text-danger">{criticalCount}</strong>
              <small>Atención inmediata</small>
            </div>
            <div className="kpi-card">
              <span>Completadas</span>
              <strong>
                {completedCount} / {actions.length}
              </strong>
              <small>Cierre verificado</small>
            </div>
            <div className="kpi-card">
              <span>Avance Promedio</span>
              <strong>{avgProgress}%</strong>
              <small>Ejecución consolidada</small>
            </div>
          </div>

          {showForm && (
            <form
              className="workspace-panel workspace-form"
              onSubmit={submitNew}
            >
              <h3>Registrar nueva acción de mejora</h3>
              <div className="workspace-fields">
                <label>
                  Objetivo COBIT 2019
                  <select
                    value={objCode}
                    onChange={(e) => setObjCode(e.target.value)}
                  >
                    {COMMON_OBJECTIVES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Prioridad
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(
                        e.target.value as ImprovementActionItem["priority"],
                      )
                    }
                  >
                    <option value="critical">Crítica</option>
                    <option value="high">Alta</option>
                    <option value="medium">Media</option>
                    <option value="low">Baja</option>
                  </select>
                </label>
              </div>
              <label>
                Hallazgo identificado
                <input
                  value={findingTitle}
                  onChange={(e) => setFindingTitle(e.target.value)}
                  placeholder="Ej. Falta de validación de rollback en cambios críticos"
                  required
                />
              </label>
              <label>
                Acción de mejora propuesta
                <input
                  value={actionTitle}
                  onChange={(e) => setActionTitle(e.target.value)}
                  placeholder="Ej. Implementar checklist CAB y automatización de reversión"
                  required
                />
              </label>
              <label>
                Detalle de implementación
                <textarea
                  rows={2}
                  value={actionDescription}
                  onChange={(e) => setActionDescription(e.target.value)}
                />
              </label>
              <div className="workspace-fields">
                <label>
                  Responsable
                  <input
                    value={responsible}
                    onChange={(e) => setResponsible(e.target.value)}
                    placeholder="Ej. Oficial de Seguridad (CISO)"
                  />
                </label>
                <label>
                  Fecha límite objetivo
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </label>
              </div>
              <div className="workspace-actions">
                <button
                  type="submit"
                  className="button button-solid"
                  disabled={addAction.isPending}
                >
                  {addAction.isPending ? "Guardando…" : "Guardar acción"}
                </button>
              </div>
            </form>
          )}

          <div className="cobit-toolbar">
            <div className="filter-pills">
              {["", "critical", "high", "medium", "low"].map((p) => (
                <button
                  key={p || "ALL"}
                  type="button"
                  className={priorityFilter === p ? "pill is-active" : "pill"}
                  onClick={() => setPriorityFilter(p)}
                >
                  {p
                    ? PRIORITY_LABELS[p as ImprovementActionItem["priority"]]
                    : `Todas (${actions.length})`}
                </button>
              ))}
            </div>
            <select
              aria-label="Filtrar por estado"
              className="compact-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Todos los estados</option>
              <option value="pending">Pendiente</option>
              <option value="in_progress">En curso</option>
              <option value="completed">Completada</option>
            </select>
          </div>

          <div className="action-cards">
            {filtered.length ? (
              filtered.map((act) => (
                <article key={act.id} className="workspace-panel action-card">
                  <div className="action-card-top">
                    <div className="detail-header">
                      <span
                        className={`domain-badge domain-${act.objective_domain.toLowerCase()}`}
                      >
                        {act.objective_code}
                      </span>
                      <span
                        className={
                          act.priority === "critical"
                            ? "status-badge badge-critical"
                            : act.priority === "high"
                              ? "status-badge badge-high"
                              : "status-badge badge-neutral"
                        }
                      >
                        Prioridad {PRIORITY_LABELS[act.priority]}
                      </span>
                      {act.gap_at_creation > 0 && (
                        <span className="area-tag">
                          Brecha origen: -{act.gap_at_creation.toFixed(2)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="button button-danger button-sm"
                      aria-label={`Eliminar acción ${act.action_title}`}
                      onClick={() => removeAction.mutate(act.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <h3>{act.action_title}</h3>
                  <p className="finding-box">
                    <strong>Hallazgo:</strong> {act.finding_title}
                  </p>
                  {act.action_description && (
                    <p className="muted-note">{act.action_description}</p>
                  )}

                  <div className="action-controls">
                    <div>
                      <small>Responsable</small>
                      <strong>{act.responsible || "Por asignar"}</strong>
                    </div>
                    <div>
                      <small>Plazo objetivo</small>
                      <strong>{act.due_date || "Sin definir"}</strong>
                    </div>
                    <label className="inline-control">
                      Estado
                      <select
                        value={act.status}
                        onChange={(e) => {
                          const nextStatus = e.target
                            .value as ImprovementActionItem["status"];
                          patchAction.mutate({
                            id: act.id,
                            patch: {
                              status: nextStatus,
                              progress:
                                nextStatus === "completed" ? 100 : act.progress,
                            },
                          });
                        }}
                      >
                        <option value="pending">Pendiente</option>
                        <option value="in_progress">En curso</option>
                        <option value="completed">Completada</option>
                      </select>
                    </label>
                    <label className="inline-control">
                      Avance: <strong>{act.progress}%</strong>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={act.progress}
                        onChange={(e) => {
                          const prog = Number(e.target.value);
                          patchAction.mutate({
                            id: act.id,
                            patch: {
                              progress: prog,
                              status:
                                prog === 100
                                  ? "completed"
                                  : prog > 0
                                    ? "in_progress"
                                    : "pending",
                            },
                          });
                        }}
                      />
                    </label>
                  </div>
                </article>
              ))
            ) : (
              <div className="workspace-panel">
                <p>
                  No hay acciones que coincidan con el filtro. Pulsa{" "}
                  <strong>Generar hallazgos desde brechas COBIT</strong> para
                  poblar el plan automáticamente.
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
