# GOBERNATIK

GOBERNATIK es una plataforma web de gobierno, gestión y evaluación de TI basada en COBIT 2019. Su enciclopedia especializada se denomina GOBERNAPEDIA.

## Bloque activo

El Bloque 00 se limita a instalación, configuración tecnológica y verificación. Conservar la estructura de directorios y el stack de [docs/STACK.md](docs/STACK.md). Usar Docker Engine con `docker compose`, PostgreSQL en contenedor y Python 3.13 gestionado con uv. Solicitar autorización antes de instalar con privilegios administrativos, modificar la imagen de Bazzite o reiniciar el equipo.

Mantener privados `.env`, `bibliography/`, `storage/` y las evidencias. Usar exclusivamente variables de entorno para secretos y modelos de OpenAI. Mantener vacíos los identificadores y evitar llamadas a OpenAI durante este bloque.

La implementación de GOBERNAPEDIA y de los módulos de negocio, el análisis de libros, el despliegue, el push y el avance al siguiente bloque requieren instrucciones posteriores. Usar datos verificables y registrar en [docs/PROGRESS.md](docs/PROGRESS.md) las pruebas ejecutadas y los bloqueos.
