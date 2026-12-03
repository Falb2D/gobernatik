# Estado de avance de GOBERNATIK

Corte al 2 de diciembre de 2026, hora de Lima.

GOBERNATIK es una plataforma web de gobierno, gestión y evaluación de TI basada en COBIT 2019. El proyecto llegó al primer flujo funcional de evaluación, desde la creación de una cuenta hasta el registro de un borrador asociado a una organización.

## Funciones disponibles

| Área | Avance |
| --- | --- |
| Interfaz | Vista general con navegación adaptable a escritorio y celular. Presenta la ruta desde Caracterización hasta Reportes y un acceso a GOBERNAPEDIA. |
| Cuentas | Registro, inicio y cierre de sesión mediante Django. Las operaciones de escritura con sesión usan protección CSRF. |
| Caracterización | Alta, consulta y edición de organizaciones. Se guardan nombre, sector, alcance de TI y contexto opcional. |
| Evaluación | Creación y consulta de borradores por organización, con título y fecha de registro. |
| Separación de datos | La API limita el acceso a las organizaciones y los borradores propios de la cuenta autenticada. |
| Base técnica | Frontend React con TypeScript y Vite, API Django REST Framework y configuración de PostgreSQL con Docker Compose. Se incluyen migraciones, archivos de bloqueo de dependencias y un endpoint de salud. |

## Funciones pendientes

- Completar los factores de diseño y la priorización de objetivos COBIT a partir de la caracterización.
- Implementar el cuestionario, el registro de evidencias y los resultados de la evaluación.
- Implementar el plan de mejora y la generación de reportes en Word y PDF.
- Implementar el catálogo, la búsqueda y las fichas públicas de GOBERNAPEDIA.
- Aplicar o comprobar las migraciones en el PostgreSQL del equipo y verificar el flujo completo desde el navegador.

## Verificaciones al cierre

| Comprobación | Resultado |
| --- | --- |
| Frontend | Compilación de TypeScript y Vite, ESLint y Prettier aprobados. Dos pruebas unitarias aprobadas. |
| Backend | Ruff y la comprobación de Django aprobados. Sin cambios de modelos pendientes de migración. Cuatro pruebas aprobadas con SQLite en memoria, incluidas sesión, CSRF y separación de datos. |
| Integración local | La configuración de Compose pasó la validación estática. La sesión de trabajo no pudo consultar Docker ni alcanzar los servicios locales, por lo que la validación contra PostgreSQL y en navegador sigue pendiente. |

## Cómo retomar el proyecto

El RAR contiene el código, las pruebas, las migraciones, la documentación, los archivos de bloqueo y la plantilla `.env.example`. Se excluyeron `.git/`, `.github/`, el archivo privado `.env`, las dependencias instaladas y los resultados generados. Las carpetas de bibliografía y almacenamiento se entregan vacías.

1. Extrae el RAR. Desde la raíz extraída, crea tu `.env` a partir de `.env.example` y define los valores privados de `DJANGO_SECRET_KEY` y `POSTGRES_PASSWORD` según el [README](README.md).
2. Levanta los servicios y aplica las migraciones. En Bazzite, usa el prefijo `sudo` si tu configuración de Docker lo requiere.

   ```bash
   docker compose up -d --build --wait
   docker compose exec -T backend python manage.py migrate --noinput
   ```

3. Abre [GOBERNATIK](http://127.0.0.1:8080/#caracterizacion), crea una cuenta, registra una organización y guarda un borrador en **Evaluación**.

El historial técnico queda en [docs/PROGRESS.md](docs/PROGRESS.md).
