import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, CheckCircle2, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { DesignPriorityBarChart } from "../components/Charts";
import { fetchDesignFactors, saveDesignFactors } from "../services/cobit";
import type { DesignFactorsResponse } from "../services/cobit";
import { errorMessage } from "../services/workspace";

type DesignMap = Record<string, Record<string, number> | string>;

export function DesignFactorsPanel({
  organizationId,
  organizationName,
  token,
}: {
  organizationId: number;
  organizationName: string;
  token: string;
}) {
  const cache = useQueryClient();
  const queryKey = ["design-factors", organizationId];

  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => fetchDesignFactors(organizationId, signal),
    retry: false,
  });

  const [draft, setDraft] = useState<DesignMap | null>(null);
  const [activeTab, setActiveTab] = useState<
    "factores" | "cascada" | "priorizacion"
  >("factores");
  const [domainFilter, setDomainFilter] = useState("");
  const [savedFlag, setSavedFlag] = useState(false);

  const save = useMutation({
    mutationFn: (nextFactors: DesignMap) =>
      saveDesignFactors(organizationId, token, nextFactors),
    onSuccess: (updated: DesignFactorsResponse) => {
      cache.setQueryData(queryKey, updated);
      setDraft(null);
      setSavedFlag(true);
    },
  });

  const data = query.data;
  const currentFactors: DesignMap = draft ?? data?.design_factors ?? {};

  function updateRating(dfCode: string, itemKey: string, val: number) {
    setSavedFlag(false);
    const base = structuredClone(currentFactors);
    const group =
      typeof base[dfCode] === "object" && base[dfCode] !== null
        ? { ...(base[dfCode] as Record<string, number>) }
        : {};
    group[itemKey] = val;
    base[dfCode] = group;
    setDraft(base);
  }

  function updateChoice(dfCode: string, value: string) {
    setSavedFlag(false);
    const base = structuredClone(currentFactors);
    base[dfCode] = value;
    setDraft(base);
  }

  if (query.isPending) {
    return (
      <p className="muted-note">Cargando Factores de Diseño COBIT 2019…</p>
    );
  }
  if (query.isError || !data) {
    return (
      <p className="workspace-error" role="alert">
        {errorMessage(
          query.error,
          "No se pudieron cargar los Factores de Diseño.",
        )}
      </p>
    );
  }

  const filteredPriorities = data.prioritized_objectives.filter(
    (item) => !domainFilter || item.domain === domainFilter,
  );

  return (
    <section className="workspace-panel stack-gap">
      <div className="panel-head-row">
        <div>
          <p className="eyebrow">DISEÑO DEL SISTEMA DE GOBIERNO · COBIT 2019</p>
          <h2>
            Factores de Diseño (DF1–DF10) y Cascada de Metas —{" "}
            {organizationName}
          </h2>
          <p className="muted-note">
            Ajusta el perfil de riesgo, metas empresariales y contexto de TI
            para calcular automáticamente la importancia y el nivel objetivo de
            los 40 objetivos COBIT.
          </p>
        </div>
        <div className="workspace-actions">
          <button
            type="button"
            className="button button-solid"
            disabled={save.isPending}
            onClick={() => save.mutate(currentFactors)}
          >
            <Calculator size={17} />
            {save.isPending
              ? "Calculando…"
              : "Guardar y Recalcular Priorización"}
          </button>
          <a className="button button-outline" href="#evaluacion">
            Ir a Evaluación →
          </a>
        </div>
      </div>

      {savedFlag && (
        <p className="workspace-success" aria-live="polite">
          <CheckCircle2 size={16} style={{ verticalAlign: "text-bottom" }} />{" "}
          Factores de Diseño guardados y priorización de los 40 objetivos COBIT
          2019 recalculada.
        </p>
      )}
      {save.isError && (
        <p className="workspace-error" role="alert">
          {errorMessage(
            save.error,
            "No se pudieron guardar los factores de diseño.",
          )}
        </p>
      )}

      <div className="cobit-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "factores"}
          className={activeTab === "factores" ? "tab-btn is-active" : "tab-btn"}
          onClick={() => setActiveTab("factores")}
        >
          <SlidersHorizontal size={15} />
          Configurar DF1–DF10
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "cascada"}
          className={activeTab === "cascada" ? "tab-btn is-active" : "tab-btn"}
          onClick={() => setActiveTab("cascada")}
        >
          Cascada de Metas (13 EG → 13 AG)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "priorizacion"}
          className={
            activeTab === "priorizacion" ? "tab-btn is-active" : "tab-btn"
          }
          onClick={() => setActiveTab("priorizacion")}
        >
          Priorización de los 40 Objetivos
        </button>
      </div>

      {activeTab === "factores" && (
        <div className="df-grid">
          {data.schema.map((df) => {
            const val = currentFactors[df.code];
            return (
              <article
                key={df.code}
                className={
                  df.type === "goals_link" ? "df-card df-card-wide" : "df-card"
                }
              >
                <div className="df-card-head">
                  <span className="code-pill">{df.code}</span>
                  <h3>{df.name}</h3>
                </div>
                <p className="muted-note">{df.description}</p>

                {df.type === "choice" && df.options && (
                  <select
                    aria-label={df.name}
                    value={typeof val === "string" ? val : (df.default ?? "")}
                    onChange={(e) => updateChoice(df.code, e.target.value)}
                  >
                    {df.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}

                {(df.type === "ratings" ||
                  df.type === "severity" ||
                  df.type === "goals_link") &&
                  df.items && (
                    <div
                      className={
                        df.type === "goals_link"
                          ? "slider-grid-2"
                          : "slider-stack"
                      }
                    >
                      {df.items.map((item) => {
                        const maxVal = df.type === "severity" ? 3 : 5;
                        const numVal =
                          typeof val === "object" && val !== null
                            ? Number(
                                val[item.key] ??
                                  (df.type === "severity" ? 2 : 3),
                              )
                            : df.type === "severity"
                              ? 2
                              : 3;
                        return (
                          <div key={item.key} className="slider-row">
                            <div className="slider-label">
                              <span>{item.label}</span>
                              <strong>
                                {numVal} / {maxVal}
                              </strong>
                            </div>
                            <input
                              type="range"
                              min={1}
                              max={maxVal}
                              step={1}
                              value={numVal}
                              onChange={(e) =>
                                updateRating(
                                  df.code,
                                  item.key,
                                  Number(e.target.value),
                                )
                              }
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
              </article>
            );
          })}
        </div>
      )}

      {activeTab === "cascada" && (
        <div className="card-grid-2">
          <div className="subpanel">
            <h3>Metas Empresariales Priorizadas (DF2)</h3>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Meta</th>
                    <th>Dimensión</th>
                    <th>Peso</th>
                    <th>AG Vinculadas</th>
                  </tr>
                </thead>
                <tbody>
                  {data.cascade.enterprise_goals.map((eg) => (
                    <tr key={eg.code}>
                      <td>
                        <strong>{eg.code}</strong> · {eg.name}
                      </td>
                      <td>{eg.dimension}</td>
                      <td>
                        <span
                          className={
                            (eg.priority ?? 3) >= 5
                              ? "status-badge badge-critical"
                              : (eg.priority ?? 3) >= 4
                                ? "status-badge badge-high"
                                : "status-badge badge-neutral"
                          }
                        >
                          {eg.priority ?? 3}/5
                        </span>
                      </td>
                      <td>{eg.mapped_alignment_goals.join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="subpanel">
            <h3>Metas de Alineamiento Derivadas (AG01–AG13)</h3>
            <div className="cascade-bars">
              {data.cascade.alignment_goals.map((ag) => (
                <div key={ag.code} className="cascade-bar-row">
                  <div className="slider-label">
                    <span>
                      <strong>{ag.code}</strong> · {ag.name}
                    </span>
                    <strong>{ag.relative_score ?? 0}%</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${ag.relative_score ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "priorizacion" && (
        <div className="stack-gap">
          <div className="subpanel">
            <h3>
              Top 12 Objetivos COBIT 2019 Priorizados por Factores de Diseño
            </h3>
            <DesignPriorityBarChart
              objectives={data.prioritized_objectives}
              height={330}
            />
          </div>

          <div className="filter-pills">
            {["", "EDM", "APO", "BAI", "DSS", "MEA"].map((dom) => (
              <button
                key={dom || "ALL"}
                type="button"
                className={domainFilter === dom ? "pill is-active" : "pill"}
                onClick={() => setDomainFilter(dom)}
              >
                {dom || "Todos (40)"}
              </button>
            ))}
          </div>

          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Objetivo COBIT 2019</th>
                  <th>Puntaje</th>
                  <th>Prioridad</th>
                  <th>Cap. Objetivo Sugerida</th>
                  <th>Factores Impulsores</th>
                </tr>
              </thead>
              <tbody>
                {filteredPriorities.map((obj) => (
                  <tr key={obj.code}>
                    <td>
                      <span
                        className={`domain-badge domain-${obj.domain.toLowerCase()}`}
                      >
                        {obj.code}
                      </span>
                    </td>
                    <td>{obj.name}</td>
                    <td>
                      <strong>{obj.score}</strong> / 100
                    </td>
                    <td>
                      <span
                        className={
                          obj.priority_level === "Crítica"
                            ? "status-badge badge-critical"
                            : obj.priority_level === "Alta"
                              ? "status-badge badge-high"
                              : "status-badge badge-neutral"
                        }
                      >
                        {obj.priority_level}
                      </span>
                    </td>
                    <td>Nivel {obj.suggested_target_level}</td>
                    <td>{obj.top_drivers.join(" · ") || "Línea base COBIT"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
