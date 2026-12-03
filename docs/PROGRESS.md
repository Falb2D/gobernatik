# Avance del Bloque 00

## Corrección CSRF local y Arquitectura Híbrida para Vercel (Standalone)

2 de diciembre de 2026 (Lima).

- **Causa raíz corregida en acceso Demo local (`http://localhost:5173/`):** `POST /api/demo-access/` respondía HTTP `403` (`Origin checking failed - http://localhost:5173 does not match any trusted origins`) por ausencia de `CSRF_TRUSTED_ORIGINS` en `backend/config/settings.py`. Se añadió `CSRF_TRUSTED_ORIGINS` configurable vía `DJANGO_CSRF_TRUSTED_ORIGINS` (incluyendo `localhost:5173`, `127.0.0.1:5173`, `localhost:4173` y `localhost:8080`), se agregó feedback visual de carga/error y redirección inmediata a `#inicio` tras iniciar el Caso Demo.
- **Arquitectura híbrida API Django + Motor Standalone para Vercel (`frontend/src/services/mode.ts`, `frontend/src/standalone/`):**
  - Con `npm run dev` o `VITE_API_URL` definido, usa la API Django.
  - En producción estática en Vercel (`PROD` sin `VITE_API_URL`), activa automáticamente el Motor Standalone persistente en `localStorage` (`gobernatik_standalone_v1`) con catálogo completo de 40 objetivos COBIT 2019 (`cobitCatalog.json`), Caso Demo *Financiera Amazónica S.A.*, cálculo real DF1–DF10 y Cascada de Metas, cuestionario N/P/L/F (0–5), evidencias, Plan de Mejora y generadores nativos en navegador de informes Word (`.docx`) y PDF (`.pdf`).
- **Configuración Vercel:** Se creó `frontend/vercel.json` con `framework: "vite"` y rewrites SPA hacia `/index.html`.
- **Verificaciones:** `prettier --check .`, `eslint .`, `tsc --noEmit && vite build` (sin warnings), `vitest run` (3/3 tests incluyendo `standalone.test.ts`), `pytest -v` (6/6 tests) y prueba HTTP en vivo con `Origin: http://localhost:5173` -> `POST /api/demo-access/` HTTP `200 OK`.

## Implementación funcional MVP COBIT 2019 (Demo en vivo)

2 de diciembre de 2026 (Lima).

- **Entorno dual Windows / Docker:** Se conservó intacta la configuración de Docker Compose con PostgreSQL 18 (`compose.yaml`, Dockerfiles y `scripts/postgres-init.sql`) y se añadió soporte opt-in `DB_ENGINE=sqlite` en `backend/config/settings.py` para ejecución directa local en Windows con Python 3.13 y Node 22 (`scripts/iniciar-windows.ps1`). Las variables de OpenAI permanecen vacías y `.env` y `storage/` siguen privados.
- **Núcleo COBIT 2019 y GOBERNAPEDIA (`apps.frameworks`, `apps.gobernapedia`):** Catálogo maestro completo en español con los 40 Objetivos COBIT 2019 (5 EDM, 14 APO, 11 BAI, 6 DSS, 4 MEA), sus prácticas clave, métricas sugeridas, 13 Metas Empresariales (EG01–EG13), 13 Metas de Alineamiento (AG01–AG13), matriz de Cascada de Metas, glosario oficial y 4 guías prácticas, accesibles públicamente sin login con buscador y filtros por dominio.
- **Factores de Diseño y Priorización (`apps.diagnosis`):** Editor interactivo de los 10 Factores de Diseño (DF1–DF10) y Metas Empresariales vinculado a cada organización, con cálculo en tiempo real de la Cascada de Metas y la priorización/capacidad objetivo de los 40 objetivos.
- **Evaluación, Cuestionario y Evidencias (`apps.assessments`, `apps.evidence`):** Gestión de alcance sobre los 40 objetivos, cuestionario interactivo de prácticas con escala N/P/L/F y niveles de capacidad 0–5, carga/descarga de evidencias verificables en `storage/evidence/` y cálculo automático de brechas y madurez por dominio.
- **Plan de Mejora (`apps.improvement`):** Generación automática de hallazgos desde brechas COBIT, alta manual, filtros por prioridad/estado y actualización en vivo de responsables, plazos y porcentaje de avance.
- **Dashboards ECharts y Reportes Word/PDF (`apps.reports`):** Integración de Apache ECharts 6 (radar por dominio EDM/APO/BAI/DSS/MEA, barras Actual vs. Objetivo y barras de priorización DF) y descarga real de Informes Ejecutivos en Word (`.docx` con `python-docx`) y PDF (`.pdf` con WeasyPrint en Linux/Docker y motor PDF 1.4 puro en Windows).
- **Caso empresarial precargado (`manage.py seed_demo` y `POST /api/demo-access/`):** *Financiera Amazónica S.A.* (Sector Financiero / Microfinanzas en Perú) con DF1–DF10 configurados, 16 objetivos evaluados con brechas realistas en BAI06, DSS04, APO13 y DSS05, 10 evidencias verificables y 8 acciones en el Plan de Mejora.
- **Verificaciones ejecutadas:**
  - Backend: `manage.py check`, `migrate`, `seed_demo`, `ruff check apps config tests --extend-exclude "*/migrations/*"` (0 errores) y `pytest -v` (6/6 pruebas aprobadas, incluyendo flujo completo COBIT + `.docx` + `.pdf`).
  - Frontend: `prettier --check .`, `eslint .`, `tsc --noEmit && vite build` y `vitest run` (2/2 pruebas aprobadas).
  - Integración local en vivo: servidores Django (`127.0.0.1:8000`) y Vite (`localhost:5173`) levantados y validados extremo a extremo vía proxy HTTP (`/api/health/`, `/api/gobernapedia/`, `/api/demo-access/`, `/api/dashboard/`, `/api/organizations/<id>/design-factors/`, `/api/assessments/<id>/report-summary/`, `/export/docx/` y `/export/pdf/`).
  - Nota de entorno: la verificación automatizada en Chrome DevTools no pudo conectarse por no tener habilitado el puerto de depuración remota de Chrome en el equipo; el flujo HTTP real vía Vite+Django quedó validado al 100%.

## Última ejecución del script

<!-- bloque-00-script:inicio -->
**2026-11-30 21:21 (Lima). Incompleto. Última etapa iniciada: Docker Engine, Buildx y Compose V2 (salida 28).**

<!-- bloque-00-script:fin -->

Desde la raíz del proyecto:

```bash
bash scripts/finalizar-bloque-00.sh
```

El instalador reanuda solo Docker y la integración. Consulta la transacción por D-Bus con permisos administrativos puntuales, muestra nuevos eventos de trabajo y limita la observación a cinco minutos. Si identifica una transacción `PkgChange` sin eventos durante tres minutos, ofrece cancelarla y verifica de nuevo su identidad antes de hacerlo. Pide confirmación antes del reinicio y reanuda con el mismo comando después de arrancar.

## Maquetado del frontend

1 de diciembre de 2026 (Lima).

- La vista general presenta la ruta de evaluación y enlaza las pantallas de caracterización, evaluación, plan de mejora, reportes y GOBERNAPEDIA. Las pantallas describen la estructura prevista de cada módulo. La barra lateral conserva el indicador de conexión con la API.
- Pasaron la compilación de TypeScript y Vite, ESLint, la comprobación de formato de Prettier, las dos pruebas unitarias del frontend y `docker compose config --quiet`.
- La revisión en navegador quedó pendiente. El entorno aislado denegó la apertura del puerto de Vite, el inicio de Chromium y el acceso al socket de Docker. Desde la terminal del equipo, ejecutar `npm run dev` en `frontend/` para abrir la maqueta en `http://localhost:5173`.

## Primer flujo funcional

1 de diciembre de 2026 (Lima).

- La aplicación permite crear una cuenta, iniciar y cerrar sesión, y registrar, consultar y editar la caracterización de una organización. La evaluación permite crear y consultar borradores vinculados a una organización propia.
- La caracterización recoge nombre, sector, alcance de TI y contexto. Los borradores registran título y fecha. Quedan pendientes la priorización, el cuestionario y los resultados de evaluación, así como el plan de mejora, los reportes y el catálogo de GOBERNAPEDIA.
- Pasaron las pruebas de Django con SQLite en memoria, que cubren sesiones, CSRF, persistencia, validación y acceso entre cuentas. Pasaron también Ruff, las comprobaciones de Django y de migraciones, la compilación y las comprobaciones del frontend y la validación estática de Compose.
- El entorno aislado no pudo acceder al socket de Docker ni a los puertos locales. Quedaron pendientes la aplicación de las migraciones en el PostgreSQL del equipo y la verificación en navegador con los servicios conectados.

## Diagnóstico inicial

30 de noviembre de 2026.

## Entorno comprobado

| Tecnología | Versión o estado |
| --- | --- |
| Bazzite | 44.20261026.0 (Kinoite) |
| Git y GitHub CLI | Git 2.56.0 y gh 2.103.3 |
| Node.js y npm | Node.js 26.12.1 y npm 11.20.0 en el equipo. La primera versión LTS de Node 26 fue 26.13.0. El repositorio fija 26.13.1 LTS para frontend, Docker y CI. |
| Python y uv | Python del sistema 3.14.8 con pip 26.0.1. Entorno `backend/.venv` creado con CPython 3.13.18, reutilizado mediante uv 0.13.6. |
| Otras herramientas detectadas | Podman 5.8.9 según el paquete RPM y Homebrew 7.0.11. |
| Docker Engine y Compose V2 | Ausentes durante el diagnóstico. Instalación y reinicio autorizados, pendientes de ejecución. |
| PostgreSQL y Tesseract | Los ejecutables están ausentes en el equipo. Ambos se prepararon para ejecutarse en contenedores. |

[Primera versión LTS de Node 26](https://nodejs.org/en/blog/release/v26.13.0/) · [Versión seleccionada](https://nodejs.org/en/blog/release/v26.13.1/)

## Archivos y verificaciones

- Se conservaron los directorios existentes. Se prepararon React/Vite, Django/DRF, la ruta de salud, Compose, las imágenes, la inicialización de extensiones PostgreSQL, la plantilla de entorno, la CI y las configuraciones de calidad.
- Se verificaron la sintaxis de siete archivos Python con CPython 3.13.18, la transpilación aislada de siete archivos TS/TSX con TypeScript 6.0.3 disponible en el equipo, y la sintaxis de ESLint, JSON, TOML, YAML y los comandos Bash. La inspección estática de Compose cubrió rutas de Dockerfiles, servicios, puertos, volumen y host de base de datos.
- Git comprobó las exclusiones de `.env`, variantes anidadas, `bibliography/`, `storage/`, `.aws/`, el entorno virtual y los resultados de pruebas. `.gitignore` y `.env.example` son versionables. Rama local `main` sin commits y remoto `origin` vinculado a `Falb2D/gobernatik`. DNS impidió consultar las referencias remotas. Sin push.
- `npm install --package-lock-only` y `uv lock` fallaron al resolver los registros por DNS. No se generaron `frontend/package-lock.json` ni `backend/uv.lock`. `npm run build` se detuvo al faltar `tsc` y `manage.py check` al faltar Django. `docker compose config --quiet` se detuvo al faltar Docker. El estado de servicios y el endpoint quedan sin verificación en ejecución.

## Bloqueo de la sesión aislada

- El usuario confirmó que DNS, npm y GitHub funcionan en la terminal real y que `origin` está vinculado. La sesión aislada no pudo resolver `nodejs.org`, `registry.npmjs.org` y `pypi.org`. La revisión automática rechazó la solicitud de acceso de red para comprobar la descarga de Node.js antes de ejecutar el comando.
- El usuario autorizó la instalación de Docker y el reinicio. En esta sesión, `sudo` se detuvo por la restricción `no new privileges`. Docker quedó sin instalar y el equipo no se reinició.
- Se creó `.env` desde la plantilla con permisos `0600` y se confirmó su exclusión de Git. Las variables de OpenAI quedaron vacías. Ese diagnóstico precede a la instalación de dependencias y a las verificaciones locales registradas arriba.
