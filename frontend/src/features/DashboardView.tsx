import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  FileCheck,
  FileText,
  ListChecks,
  Loader2,
  Network,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { DomainRadarChart } from "../components/Charts";
import { demoAccess, fetchDashboard } from "../services/cobit";
import { errorMessage, fetchSession } from "../services/workspace";

const workflowCards = [
  {
    id: "caracterizacion",
    title: "Caracterización y Factores de Diseño",
    icon: Network,
    description:
      "Perfil de la organización, Cascada de Metas (13 EG → 13 AG) y Factores de Diseño DF1–DF10.",
  },
  {
    id: "evaluacion",
    title: "Evaluación y Evidencias",
    icon: ClipboardList,
    description:
      "Alcance sobre los 40 objetivos COBIT 2019, cuestionario N/P/L/F (0–5) y repositorio de evidencias.",
  },
  {
    id: "mejora",
    title: "Plan de mejora",
    icon: Target,
    description:
      "Generación automática de hallazgos desde brechas con responsables, plazos y seguimiento de avance.",
  },
  {
    id: "reportes",
    title: "Reportes Ejecutivos",
    icon: FileText,
    description:
      "Tablero radar de madurez por dominio y exportación descargable en Word (.docx) y PDF (.pdf).",
  },
];

export function DashboardView() {
  const cache = useQueryClient();
  const sessionQuery = useQuery({
    queryKey: ["session"],
    queryFn: ({ signal }) => fetchSession(signal),
    retry: false,
  });

  const user = sessionQuery.data?.user ?? null;
  const csrfToken = sessionQuery.data?.csrfToken ?? "";

  const dashboardQuery = useQuery({
    queryKey: ["dashboard", user?.id],
    queryFn: ({ signal }) => fetchDashboard(signal),
    enabled: Boolean(user),
    retry: false,
  });

  const enterDemo = useMutation({
    mutationFn: async () => {
      const token =
        csrfToken ||
        (await fetchSession(new AbortController().signal)).csrfToken;
      return demoAccess(token);
    },
    onSuccess: async (nextSession) => {
      cache.setQueryData(["session"], nextSession);
      await cache.invalidateQueries({ queryKey: ["dashboard"] });
      await cache.invalidateQueries({ queryKey: ["workspace"] });
      if (window.location.hash !== "#inicio") {
        window.location.hash = "#inicio";
      }
    },
  });

  const active = dashboardQuery.data?.active_assessment ?? null;

  return (
    <div className="stack-gap">
      <section className="hero" aria-labelledby="page-title">
        <div className="hero-content">
          <p className="eyebrow hero-eyebrow">
            MARCO DE REFERENCIA · COBIT 2019
          </p>
          <h1 id="page-title">Gobierno y Gestión de TI</h1>
          <p className="hero-description">
            Caracteriza tu organización con los 10 Factores de Diseño, evalúa
            los 40 objetivos COBIT 2019 con evidencias y genera planes de mejora
            e informes ejecutivos en vivo.
          </p>
          <div className="workspace-actions">
            {!user ? (
              <button
                type="button"
                className="button button-primary"
                disabled={enterDemo.isPending}
                onClick={() => enterDemo.mutate()}
              >
                {enterDemo.isPending ? (
                  <Loader2 size={18} className="spin" aria-hidden="true" />
                ) : (
                  <Sparkles size={18} aria-hidden="true" />
                )}
                {enterDemo.isPending
                  ? "Cargando Financiera Amazónica S.A.…"
                  : "Explorar Caso Demo: Financiera Amazónica S.A."}
              </button>
            ) : (
              <a className="button button-primary" href="#evaluacion">
                <ClipboardList size={18} aria-hidden="true" />
                Continuar Evaluación Activa
              </a>
            )}
            <a className="button button-hero-ghost" href="#gobernapedia">
              <BookOpen size={17} aria-hidden="true" />
              Abrir GOBERNAPEDIA (40 Objetivos)
            </a>
          </div>
          {enterDemo.isError && (
            <p className="hero-error" role="alert">
              {errorMessage(
                enterDemo.error,
                "No se pudo activar el Caso Demo. Verifica la conexión con la API.",
              )}
            </p>
          )}
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="orbit orbit-outer" />
          <span className="orbit orbit-middle" />
          <span className="orbit orbit-inner" />
          <span className="orbit-node orbit-node-top">
            <Network size={20} />
          </span>
          <span className="orbit-node orbit-node-right">
            <ListChecks size={20} />
          </span>
          <span className="orbit-node orbit-node-bottom">
            <FileCheck size={19} />
          </span>
          <span className="orbit-core">
            <ShieldCheck size={53} strokeWidth={1.4} />
          </span>
        </div>
      </section>

      {/* Si hay evaluación activa en sesión, mostrar resumen ejecutivo en vivo */}
      {active && (
        <section className="stack-gap" aria-label="Resumen ejecutivo activo">
          <div className="panel-head-row">
            <div>
              <p className="eyebrow">
                EVALUACIÓN ACTIVA · {active.organization_name}
              </p>
              <h2>{active.title}</h2>
            </div>
            <div className="workspace-actions">
              <a className="button button-outline" href="#reportes">
                Ver Reporte y Descargar Word/PDF <ArrowRight size={15} />
              </a>
            </div>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <span>Capacidad Actual</span>
              <strong>
                {active.kpis.overall_current_level.toFixed(2)} / 5
              </strong>
              <small>{active.kpis.in_scope_count} objetivos en alcance</small>
            </div>
            <div className="kpi-card">
              <span>Capacidad Objetivo</span>
              <strong>{active.kpis.overall_target_level.toFixed(2)} / 5</strong>
              <small>Derivado de DF1–DF10</small>
            </div>
            <div className="kpi-card">
              <span>Brechas Críticas</span>
              <strong className="text-danger">
                {active.kpis.critical_gaps_count}
              </strong>
              <small>Brecha media: -{active.kpis.overall_gap.toFixed(2)}</small>
            </div>
            <div className="kpi-card">
              <span>Plan de Mejora</span>
              <strong>{active.kpis.improvement_progress_pct}%</strong>
              <small>
                {active.kpis.total_actions} acciones ·{" "}
                {active.kpis.total_evidences} evidencias
              </small>
            </div>
          </div>

          <div className="card-grid-2">
            <article className="workspace-panel">
              <h3>
                Radar de Madurez por Dominio (EDM · APO · BAI · DSS · MEA)
              </h3>
              <DomainRadarChart domains={active.domain_summary} height={310} />
            </article>
            <article className="workspace-panel">
              <h3>Brechas Prioritarias de Atención</h3>
              <ul className="gap-summary-list">
                {active.top_gaps.slice(0, 6).map((g) => (
                  <li key={g.objective_code}>
                    <div>
                      <span
                        className={`domain-badge domain-${g.domain.toLowerCase()}`}
                      >
                        {g.objective_code}
                      </span>{" "}
                      <strong>{g.name}</strong>
                      <p className="muted-note">
                        Actual {g.current_level.toFixed(2)} vs. Objetivo{" "}
                        {g.target_level}
                      </p>
                    </div>
                    <span
                      className={
                        g.gap >= 1.5
                          ? "status-badge badge-critical"
                          : "status-badge badge-high"
                      }
                    >
                      -{g.gap.toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
              <a
                className="button button-outline"
                href="#mejora"
                style={{ marginTop: 10 }}
              >
                Ir al Plan de Mejora
              </a>
            </article>
          </div>
        </section>
      )}

      <div className="dashboard-grid">
        <section aria-labelledby="workflow-title">
          <h2 id="workflow-title">Ruta de evaluación COBIT 2019</h2>
          <div className="step-grid">
            {workflowCards.map(
              ({ id, title, description, icon: Icon }, index) => (
                <a className="step-card" key={id} href={`#${id}`}>
                  <span className="step-meta">
                    <span className="step-icon">
                      <Icon size={21} aria-hidden="true" />
                    </span>
                    <span className="step-number">Etapa {index + 1}</span>
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </a>
              ),
            )}
          </div>
        </section>

        <section
          className="reference-section"
          aria-labelledby="reference-title"
        >
          <h2 id="reference-title">Material de consulta público</h2>
          <div className="reference-card">
            <span className="reference-icon">
              <BookOpen size={25} aria-hidden="true" />
            </span>
            <h3>GOBERNAPEDIA</h3>
            <p>
              Consulta libremente los 40 Objetivos COBIT 2019, Cascada de Metas,
              glosario oficial y guías prácticas sin necesidad de iniciar
              sesión.
            </p>
            <a className="button button-outline" href="#gobernapedia">
              Explorar enciclopedia
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
