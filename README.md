# GOBERNATIK

Plataforma web de gobierno, gestión y evaluación de TI basada en COBIT 2019. El Bloque 00 prepara la base técnica para el desarrollo posterior.

## Requisitos

Docker Engine con Docker Compose V2 y Buildx. Para ejecutar las herramientas directamente en el equipo, usar Node.js 26.13.1 LTS, npm, uv 0.13.6 y Python 3.13 gestionado por uv. El procedimiento con `sudo` y reinicio para Bazzite está en [decisiones técnicas](docs/DECISIONS.md#docker-en-bazzite-44).

## Arranque local

Desde la raíz del proyecto, con acceso a npm, PyPI y los registros de imágenes:

```bash
uv python find --managed-python 3.13 || uv python install 3.13
(cd backend && uv lock)
(cd frontend && npm install --package-lock-only --engine-strict)
```

Los dos comandos de resolución se ejecutan en el primer arranque si faltan `backend/uv.lock` y `frontend/package-lock.json`. Versionar ambos archivos y usar `uv sync --locked` y `npm ci --engine-strict` para instalaciones posteriores.

Crear `.env` a partir de `.env.example` con permisos privados y completar `DJANGO_SECRET_KEY` y `POSTGRES_PASSWORD` con valores distintos generados mediante `openssl rand -hex 32`. Mantener vacías las variables de OpenAI durante este bloque.

```bash
(umask 077; cp -n .env.example .env)
```

```bash
docker compose config --quiet
docker compose up --build --wait
docker compose exec -T backend python manage.py check
docker compose exec -T backend python manage.py migrate --noinput
curl --fail http://127.0.0.1:8080/api/health/
```

En Bazzite, con el procedimiento documentado, anteponer `sudo` a los comandos `docker`. La interfaz local queda en `http://127.0.0.1:8080`. La ruta de salud devuelve `200` cuando Django consulta PostgreSQL y `503` cuando falla la conexión. `docker compose down` detiene los servicios y conserva el volumen.

## Probar el flujo de evaluación

Con los servicios levantados y las migraciones aplicadas, abre **Caracterización**, crea una cuenta y registra el nombre, el sector y el alcance de TI de la organización. Desde **Mis organizaciones** puedes editar ese registro. En **Evaluación**, selecciona la organización y guarda un borrador con su título.

Si ya tienes Vite abierto en `http://localhost:5173`, puedes iniciar solo los servicios que usa como API. Desde la raíz del proyecto en Bazzite:

```bash
sudo docker compose up -d --build --wait db backend
sudo docker compose exec -T backend python manage.py migrate --noinput
```

## Calidad

- En `frontend/`, ejecutar `npm ci --engine-strict`, `npm run lint`, `npm run format:check`, `npm test` y `npm run build`. Con Compose levantado, ejecutar `npm exec -- playwright install chromium` y `npm run test:e2e`.
- En `backend/`, ejecutar `uv sync --locked`, `uv run --locked ruff check .` y `uv run --locked --env-file ../.env pytest`. Si se ejecuta Django fuera del contenedor, usar `uv run --locked --env-file ../.env python manage.py runserver`. Vite reenvía `/api/` al puerto 8000.

[Stack](docs/STACK.md) · [Arquitectura](docs/ARCHITECTURE.md) · [Avance y bloqueos](docs/PROGRESS.md)
