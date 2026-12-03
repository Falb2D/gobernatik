import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BookOpen,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Menu,
  Network,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DashboardView } from "../features/DashboardView";
import { GobernapediaView } from "../features/GobernapediaView";
import { Workspace } from "../features/Workspace";
import { fetchHealth } from "../services/health";
import { IS_STANDALONE } from "../services/mode";

const overview = {
  id: "inicio",
  title: "Vista general",
  icon: LayoutDashboard,
};

const steps = [
  {
    id: "caracterizacion",
    title: "Caracterización",
    icon: Network,
    description:
      "Perfil organizacional, Cascada de Metas y Factores de Diseño COBIT 2019 (DF1–DF10).",
  },
  {
    id: "evaluacion",
    title: "Evaluación",
    icon: ClipboardList,
    description:
      "Alcance sobre los 40 objetivos COBIT 2019, cuestionario de prácticas N/P/L/F y evidencias.",
  },
  {
    id: "mejora",
    title: "Plan de mejora",
    icon: Target,
    description:
      "Hallazgos trazables a brechas de capacidad, responsables, plazos y avance de remediación.",
  },
  {
    id: "reportes",
    title: "Reportes",
    icon: FileText,
    description:
      "Resultados ejecutivos interactivos y exportación descargable en Word (.docx) y PDF (.pdf).",
  },
];

const library = {
  id: "gobernapedia",
  title: "GOBERNAPEDIA",
  icon: BookOpen,
  description:
    "Enciclopedia pública de los 40 Objetivos COBIT 2019, Cascada de Metas, glosario y guías.",
};

const sections = [...steps, library];
const navigation = [overview, ...sections];

function subscribeToHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function readHash() {
  return window.location.hash.slice(1);
}

function SectionContainer({ section }: { section: (typeof sections)[number] }) {
  const Icon = section.icon;

  return (
    <section className="module-page" aria-labelledby="page-title">
      <header className="module-header no-print">
        <div className="module-header-row">
          <span className="step-icon">
            <Icon size={25} aria-hidden="true" />
          </span>
          <div>
            <h1 id="page-title">{section.title}</h1>
            <p>{section.description}</p>
          </div>
        </div>
      </header>
      {section.id === "gobernapedia" ? (
        <GobernapediaView />
      ) : (
        <Workspace screen={section.id} />
      )}
    </section>
  );
}

export function App() {
  const hash = useSyncExternalStore(subscribeToHash, readHash);
  const [menuOpen, setMenuOpen] = useState(false);
  const section = sections.find(({ id }) => id === hash);
  const selected = section ?? overview;
  const currentPage = useRef(selected.id);
  const mainContent = useRef<HTMLElement>(null);
  const health = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    retry: false,
  });

  useEffect(() => {
    if (currentPage.current !== selected.id) {
      currentPage.current = selected.id;
      mainContent.current?.focus();
    }
  }, [selected.id]);

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          mainContent.current?.focus();
        }}
      >
        Saltar al contenido
      </a>
      <aside className="sidebar no-print">
        <div className="sidebar-top">
          <a
            className="brand"
            href="#inicio"
            onClick={() => setMenuOpen(false)}
          >
            <span className="brand-icon">
              <ShieldCheck size={24} aria-hidden="true" />
            </span>
            <span>GOBERNATIK</span>
          </a>
          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-controls="workspace-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
        <nav
          id="workspace-navigation"
          className={menuOpen ? "navigation is-open" : "navigation"}
          aria-label="Navegación principal"
        >
          <p className="navigation-caption">ESPACIO DE TRABAJO</p>
          {navigation.map(({ id, title, icon: Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={id === selected.id ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={19} aria-hidden="true" />
              {title}
            </a>
          ))}
        </nav>
        <div className="sidebar-footer">
          <Activity size={16} aria-hidden="true" />
          <span role="status">
            {IS_STANDALONE
              ? "Servicio conectado · Standalone"
              : health.isPending
                ? "Comprobando conexión"
                : health.isSuccess
                  ? "Servicio conectado"
                  : "Servicio no disponible"}
          </span>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar no-print">
          <span>{selected.title}</span>
          <span className="prototype-label">COBIT 2019 · v1.0</span>
        </header>
        <main
          className="content"
          id="main-content"
          ref={mainContent}
          tabIndex={-1}
        >
          {section ? <SectionContainer section={section} /> : <DashboardView />}
        </main>
      </div>
    </div>
  );
}
