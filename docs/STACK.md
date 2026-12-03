# Stack tecnológico

| Componente | Configuración del proyecto |
| --- | --- |
| Frontend | Node.js 26.13.1 LTS, npm, React 19, TypeScript 6, Vite 8, Ant Design 6, React Router 8, TanStack Query 5, Axios 1, Apache ECharts 6, Lucide React 1, i18next 27, react-i18next 18 y CSS personalizado. |
| Backend | Python 3.13, uv 0.13.6, Django 5.2 LTS y su ORM, Django REST Framework, psycopg 3, drf-spectacular, Pydantic 2 y Gunicorn. |
| Base de datos | PostgreSQL 18, pgvector (`vector`), `pg_trgm`, `unaccent` y Full Text Search. |
| IA | SDK oficial de OpenAI para Python. Responses API, Structured Outputs y RAG previstos. Identificadores de modelos configurables en el entorno y aún sin valor. |
| Documentos | pypdf, python-docx, openpyxl, pandas, Pillow y WeasyPrint. Tesseract OCR con español e inglés en la imagen del backend. |
| Infraestructura | Docker Engine, Docker Compose V2, Buildx, Nginx para servir el frontend, GitHub Actions y preparación técnica para Render. |
| Calidad | Ruff, Pytest, pytest-django, ESLint, Prettier, Vitest y Playwright. |

Los rangos completos están en [package.json](../frontend/package.json) y [pyproject.toml](../backend/pyproject.toml). Consultar [el registro de avance](PROGRESS.md) para las versiones realmente disponibles y las comprobaciones pendientes.
