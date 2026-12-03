# Arquitectura inicial

El navegador carga React desde Nginx. Nginx reenvía `/api/` a Django REST Framework. Django usa su ORM y psycopg para acceder a PostgreSQL en la red de Compose. Vite aplica un proxy equivalente durante el desarrollo local.

| Servicio | Acceso local | Comprobación |
| --- | --- | --- |
| Frontend | `127.0.0.1:8080` | La interfaz muestra el estado que devuelve la API. |
| Backend | `127.0.0.1:8000` | `GET /api/health/` consulta PostgreSQL mediante `SELECT 1`. |
| PostgreSQL | `127.0.0.1:5432` | `pg_isready` y verificación de versión, extensiones y Full Text Search en CI. |

El volumen `postgres-data` se monta en `/var/lib/postgresql`. El [script de extensiones](../scripts/postgres-init.sql) se ejecuta al inicializar el volumen por primera vez. Para un volumen existente se puede aplicar el mismo script con `psql`.

## Preparación para Render

El backend admite el puerto `PORT` y configuración de conexión PostgreSQL y hosts por variables de entorno. En un futuro despliegue, suministrar los campos de conexión del PostgreSQL administrado, configurar `DB_SSLMODE`, aplicar el SQL de extensiones y ejecutar las migraciones. Para publicar el frontend se deberá dirigir `/api/` al backend por el dominio del despliegue. El nombre DNS `backend` de Nginx corresponde a la red local de Compose.

[Guía de Django en Render](https://render.com/docs/deploy-django) · [Extensiones PostgreSQL en Render](https://render.com/docs/postgresql-extensions)
