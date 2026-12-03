# GOBERNATIK — Guía de inicio y continuidad

**Estado revisado el 2 de diciembre de 2026 (Lima).**

## Qué es GOBERNATIK

GOBERNATIK es una plataforma web para caracterizar una organización, evaluar su gobierno y gestión de TI con base en COBIT 2019 y convertir los hallazgos en un plan de mejora. El flujo previsto abarca la selección de objetivos, el cuestionario, las evidencias, los resultados y su presentación en reportes. **GOBERNAPEDIA** es la enciclopedia pública prevista para consultar objetivos, conceptos y guías de aplicación.

## Qué puedes ver y usar hoy

El proyecto **ya tiene un maquetado navegable**. La pantalla de inicio incluye una barra lateral y una ruta de evaluación. Desde ahí se accede a Caracterización, Evaluación, Plan de mejora, Reportes y GOBERNAPEDIA.

| Área | Estado |
| --- | --- |
| Cuentas | Puedes crear una cuenta, iniciar sesión y cerrarla. |
| Caracterización | Puedes registrar, consultar y editar organizaciones con su nombre, sector, alcance de TI y contexto opcional. |
| Evaluación | Puedes crear y consultar borradores por organización. Cada borrador muestra un título y la fecha de registro. |
| Datos de trabajo | Cada cuenta accede a sus propias organizaciones y borradores. |
| Plan de mejora, Reportes y GOBERNAPEDIA | Las pantallas muestran las secciones previstas. Sus funciones están pendientes. |

## Cómo iniciar el proyecto

Abre una terminal en la carpeta que contiene `compose.yaml`, `frontend/` y `backend/`. Si recibiste el proyecto como RAR, extráelo primero y abre la carpeta extraída. En la instalación actual de Bazzite puedes usar `cd ~/Escritorio/Proyectos/Gobernatik`.

### Opción A — Ver el maquetado con Vite

Requiere Node.js 26 de la rama LTS compatible con `frontend/package.json` (referencia del proyecto: 26.13.1) y npm. Desde la raíz del proyecto:

```bash
cd frontend
npm ci --engine-strict
npm run dev
```

Abre [http://localhost:5173/](http://localhost:5173/). Ejecuta `npm ci --engine-strict` al preparar la copia o cuando cambie el archivo de bloqueo. Si Vite ya está activo, usa la pestaña abierta. Presiona `Ctrl+C` en su terminal para detenerlo.

Vite muestra las pantallas y reenvía las solicitudes `/api/` a `127.0.0.1:8000`. Para probar cuentas, organizaciones y borradores mantén Vite abierto, prepara el entorno como se indica abajo y levanta Django y PostgreSQL desde otra terminal en la raíz:

```bash
docker compose up -d --build --wait db backend
docker compose exec -T backend python manage.py migrate --noinput
curl --fail http://127.0.0.1:8000/api/health/
```

### Opción B — Arrancar todos los servicios con Docker

Requiere Docker Engine en ejecución, Docker Compose V2 y Buildx. La primera compilación puede descargar imágenes y dependencias. Los archivos `frontend/package-lock.json` y `backend/uv.lock` ya vienen con el proyecto y los Dockerfiles instalan las dependencias dentro de sus imágenes. Si la instalación de Docker en Bazzite requiere permisos administrativos, antepón `sudo` a los comandos de Docker. El procedimiento del proyecto está en [docs/DECISIONS.md](docs/DECISIONS.md).

**Preparar el entorno para cualquiera de los dos arranques con backend.** Desde la raíz, si todavía no tienes `.env`, crea una copia privada de la plantilla:

```bash
(umask 077; cp -n .env.example .env)
```

Abre `.env` y completa `DJANGO_SECRET_KEY` y `POSTGRES_PASSWORD` con dos valores distintos. Ejecuta `openssl rand -hex 32` una vez para cada valor. En una instalación existente conserva sus credenciales. Deja vacías las variables de OpenAI durante el Bloque 00.

**Levantar todo el sistema.** Desde la raíz:

```bash
docker compose config --quiet &&
docker compose up -d --build --wait &&
docker compose exec -T backend python manage.py migrate --noinput &&
curl --fail http://127.0.0.1:8080/api/health/
```

Abre [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Si todo está conectado, el endpoint de salud responde HTTP 200 con `{"status":"ok"}` y la barra lateral muestra **Servicio conectado**. El endpoint comprueba la conexión con PostgreSQL. El comando `migrate` prepara las tablas que necesita el flujo funcional.

### Cómo probar el flujo y detener los servicios

1. En **Caracterización**, pulsa **Crear una cuenta** y registra un usuario de prueba.
2. En **Registrar organización**, guarda un nombre de prueba, el sector y el alcance de TI. Comprueba en **Mis organizaciones** que el registro aparece y se puede editar.
3. En **Evaluación**, selecciona esa organización, escribe un título y guarda el borrador. Recarga la página y comprueba que el borrador sigue disponible.
4. Para detener los contenedores desde la raíz, ejecuta `docker compose down`. El volumen de PostgreSQL conserva tus registros. Evita la opción `-v` si quieres conservarlos.

| Si ocurre esto | Qué revisar |
| --- | --- |
| Vite abre y el servicio aparece desconectado | Usa `docker compose ps` y comprueba que `db` y `backend` estén en ejecución. Prueba el endpoint del puerto 8000. |
| Compose no puede conectar con Docker | Comprueba que el servicio Docker esté activo. Si aparece un error de permisos de acceso al socket, ejecuta el comando con `sudo` en Bazzite si la instalación lo requiere. |
| La pantalla abre, pero el registro o guardado falla | Comprueba las migraciones con `docker compose exec -T backend python manage.py showmigrations` y revisa `docker compose logs --tail=100 backend db`. |
| Un puerto está ocupado | Comprueba si ya hay otra copia del proyecto o un servicio usando 5173 (Vite), 8080 (interfaz Docker), 8000 (API) o 5432 (PostgreSQL). |

## Dónde trabajar en el código

| Ubicación | Contenido |
| --- | --- |
| `frontend/src/app/App.tsx` | Vista general, navegación y pantallas del maquetado. |
| `frontend/src/features/Workspace.tsx` | Formularios de cuenta, caracterización y borradores. |
| `frontend/src/services/` y `frontend/src/styles/` | Cliente de la API y estilos de la interfaz. |
| `backend/apps/accounts/`, `organizations/` y `assessments/` | Cuentas, organizaciones y borradores en Django y Django REST Framework. |
| `backend/config/urls.py` | Rutas HTTP, incluida `/api/health/`. |
| `compose.yaml` y `scripts/postgres-init.sql` | Servicios locales y extensiones de PostgreSQL 18. |
| `docs/` | Stack, arquitectura, decisiones y registro de avance. |

El frontend usa React, TypeScript y Vite. En el arranque con Docker, Nginx sirve la interfaz y reenvía `/api/` a Django, que usa PostgreSQL. Para trabajar con Python fuera de Docker usa Python 3.13 gestionado por uv.

## Verificaciones y siguiente orden de trabajo

Se verificaron ESLint, Prettier, la compilación TypeScript/Vite, dos pruebas de frontend, Ruff, cuatro pruebas de backend con SQLite en memoria, la comprobación de Django, el estado de las migraciones y la configuración estática de Compose. Queda pendiente confirmar la aplicación de las migraciones en PostgreSQL y recorrer el flujo en navegador con los servicios conectados. La sesión de revisión no pudo acceder al socket de Docker ni a los puertos locales.

1. **Cerrar la verificación local.** Levantar los servicios, aplicar migraciones y probar cuenta → organización → borrador. Registrar los resultados y bloqueos en [docs/PROGRESS.md](docs/PROGRESS.md).
2. **Tras recibir instrucciones para continuar**, completar los factores de diseño y la priorización de objetivos COBIT. Después, implementar el cuestionario, el registro de evidencias y los resultados de evaluación.
3. **Incorporar el plan de mejora y los reportes.** Vincular las acciones a los hallazgos y añadir exportación a Word y PDF.
4. **Construir GOBERNAPEDIA.** Implementar el catálogo público, la búsqueda y las fichas con sus referencias.

Mantén privados `.env`, `bibliography/`, `storage/` y las evidencias. La implementación de los módulos pendientes, el despliegue y el push quedan sujetos a instrucciones posteriores.

[README del proyecto](README.md) · [Stack](docs/STACK.md) · [Arquitectura](docs/ARCHITECTURE.md) · [Registro de avance](docs/PROGRESS.md)
