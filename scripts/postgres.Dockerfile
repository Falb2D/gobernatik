FROM pgvector/pgvector:pg18-trixie
COPY scripts/postgres-init.sql /docker-entrypoint-initdb.d/10-extensions.sql
