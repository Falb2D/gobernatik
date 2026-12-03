import { useQuery } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, Layers, Search, Sparkles } from "lucide-react";
import { useState } from "react";
import { fetchGobernapedia, fetchObjectiveDetail } from "../services/cobit";

type TabId = "objetivos" | "conceptos" | "guias";

export function GobernapediaView() {
  const [tab, setTab] = useState<TabId>("objetivos");
  const [domain, setDomain] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCode, setSelectedCode] = useState<string>("APO13");

  const catalog = useQuery({
    queryKey: ["gobernapedia", domain, search],
    queryFn: ({ signal }) =>
      fetchGobernapedia(
        { domain: domain || undefined, q: search.trim() || undefined },
        signal,
      ),
  });

  const detail = useQuery({
    queryKey: ["gobernapedia-detail", selectedCode],
    queryFn: ({ signal }) => fetchObjectiveDetail(selectedCode, signal),
    enabled: Boolean(selectedCode),
  });

  const data = catalog.data;

  return (
    <div className="cobit-module">
      <div className="cobit-toolbar">
        <div
          className="cobit-tabs"
          role="tablist"
          aria-label="Secciones de GOBERNAPEDIA"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "objetivos"}
            className={tab === "objetivos" ? "tab-btn is-active" : "tab-btn"}
            onClick={() => setTab("objetivos")}
          >
            <Layers size={16} />
            40 Objetivos COBIT 2019
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "conceptos"}
            className={tab === "conceptos" ? "tab-btn is-active" : "tab-btn"}
            onClick={() => setTab("conceptos")}
          >
            <BookOpen size={16} />
            Conceptos y Cascada de Metas
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "guias"}
            className={tab === "guias" ? "tab-btn is-active" : "tab-btn"}
            onClick={() => setTab("guias")}
          >
            <Sparkles size={16} />
            Guías de Aplicación
          </button>
        </div>

        <label className="search-box">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar objetivo, práctica o concepto (ej. seguridad, BAI06, riesgo)…"
          />
        </label>
      </div>

      {catalog.isPending && (
        <p className="muted-note">Cargando catálogo COBIT 2019…</p>
      )}
      {catalog.isError && (
        <p className="workspace-error" role="alert">
          No se pudo consultar GOBERNAPEDIA. Comprueba que la API de Django esté
          activa.
        </p>
      )}

      {data && tab === "objetivos" && (
        <>
          <div className="filter-pills">
            <button
              type="button"
              className={!domain ? "pill is-active" : "pill"}
              onClick={() => setDomain("")}
            >
              Todos ({data.total_objectives})
            </button>
            {data.domains.map((dom) => (
              <button
                key={dom.code}
                type="button"
                className={domain === dom.code ? "pill is-active" : "pill"}
                onClick={() => setDomain(dom.code)}
              >
                {dom.code} · {dom.name}
              </button>
            ))}
          </div>

          <div className="split-pane">
            <section
              className="pane-list"
              aria-label="Listado de objetivos COBIT 2019"
            >
              <p className="pane-count">
                Mostrando <strong>{data.objectives.length}</strong> objetivos
              </p>
              <ul className="objective-list">
                {data.objectives.map((obj) => (
                  <li key={obj.code}>
                    <button
                      type="button"
                      className={
                        selectedCode === obj.code
                          ? "objective-item is-selected"
                          : "objective-item"
                      }
                      onClick={() => setSelectedCode(obj.code)}
                    >
                      <div className="objective-item-head">
                        <span
                          className={`domain-badge domain-${obj.domain.toLowerCase()}`}
                        >
                          {obj.code}
                        </span>
                        <span className="area-tag">{obj.area}</span>
                      </div>
                      <strong>{obj.name}</strong>
                      <p>{obj.purpose}</p>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="pane-detail workspace-panel" aria-live="polite">
              {detail.isPending && <p>Cargando ficha técnica…</p>}
              {detail.data && (
                <>
                  <div className="detail-header">
                    <span
                      className={`domain-badge domain-${detail.data.domain.toLowerCase()}`}
                    >
                      {detail.data.code}
                    </span>
                    <span className="area-tag">
                      {detail.data.domain_info?.name} · {detail.data.area}
                    </span>
                  </div>
                  <h2>{detail.data.name}</h2>
                  <p className="lead-text">{detail.data.purpose}</p>
                  <p>{detail.data.description}</p>

                  <h3>Prácticas clave de {detail.data.area}</h3>
                  <ul className="practice-chip-list">
                    {detail.data.practices.map((p) => (
                      <li key={p.code}>
                        <CheckCircle2 size={16} />
                        <span>
                          <strong>{p.code}</strong> — {p.name}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <h3>Metas de Alineamiento soportadas</h3>
                  <div className="tag-wrap">
                    {detail.data.related_alignment_goals.map((ag) => (
                      <span key={ag.code} className="info-tag">
                        <strong>{ag.code}</strong>: {ag.name}
                      </span>
                    ))}
                  </div>

                  <h3>Métricas sugeridas de seguimiento</h3>
                  <ul className="bullet-list">
                    {detail.data.metrics.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>

                  <h3>Referencia de Niveles de Capacidad (0 a 5)</h3>
                  <div className="mini-grid-3">
                    {detail.data.capability_levels.map((lvl) => (
                      <div key={lvl.level} className="mini-card">
                        <strong>
                          {lvl.short}: {lvl.name}
                        </strong>
                        <p>{lvl.description}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        </>
      )}

      {data && tab === "conceptos" && (
        <div className="stack-gap">
          <section className="workspace-panel">
            <h2>Glosario esencial COBIT 2019</h2>
            <div className="card-grid-2">
              {data.concepts.map((c) => (
                <article key={c.term} className="concept-card">
                  <span className="area-tag">{c.category}</span>
                  <h3>{c.term}</h3>
                  <p>{c.definition}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="workspace-panel">
            <h2>
              Cascada de Metas: 13 Metas Empresariales → 13 Metas de
              Alineamiento
            </h2>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Dimensión BSC</th>
                    <th>Meta Empresarial</th>
                    <th>Metas de Alineamiento Primarias</th>
                  </tr>
                </thead>
                <tbody>
                  {data.enterprise_goals.map((eg) => (
                    <tr key={eg.code}>
                      <td>
                        <strong>{eg.code}</strong>
                      </td>
                      <td>{eg.dimension}</td>
                      <td>{eg.name}</td>
                      <td>
                        <div className="tag-wrap">
                          {eg.mapped_alignment_goals.map((ag) => (
                            <span key={ag} className="code-pill">
                              {ag}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {data && tab === "guias" && (
        <div className="card-grid-2">
          {data.guides.map((guide) => (
            <article key={guide.id} className="workspace-panel">
              <h3>{guide.title}</h3>
              <p className="muted-note">{guide.summary}</p>
              <ol className="guide-steps">
                {guide.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
