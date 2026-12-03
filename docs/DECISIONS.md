# Decisiones técnicas

- Python 3.13 se gestiona mediante uv y la rama LTS de Node se fija en `frontend/.nvmrc`. Las imágenes y la integración continua requieren los archivos de bloqueo de npm y uv.
- PostgreSQL 18 usa la imagen de pgvector y un SQL idempotente para habilitar las tres extensiones al inicializar un volumen. Full Text Search forma parte de PostgreSQL.
- Las herramientas nativas de OCR y las bibliotecas de WeasyPrint forman parte exclusivamente de la imagen del backend.
- En Compose, Nginx y el proxy de Vite mantienen el mismo origen para la interfaz y la API. Los servicios se publican en la interfaz local del equipo.

## Docker en Bazzite 44

Procedimiento autorizado. Requiere una terminal con permisos administrativos, una nueva imagen local mediante `rpm-ostree` y un reinicio. Conserva la edición actual. Usar el repositorio oficial de Docker para Fedora 44 y el complemento oficial Compose V2 para x86_64.

Ejecutar en una terminal de Bazzite. Reiniciar solo tras una instalación exitosa.

```bash
sudo curl -fsSL https://download.docker.com/linux/fedora/docker-ce.repo \
  -o /etc/yum.repos.d/docker-ce.repo &&
  sudo rpm-ostree install docker-ce docker-ce-cli containerd.io docker-buildx-plugin
```

```bash
sudo systemctl reboot
```

Después del reinicio:

```bash
sudo systemctl enable --now docker
(
  set -eu
  compose_bin=$(mktemp)
  trap 'rm -f "$compose_bin"' EXIT
  curl -fsSL https://github.com/docker/compose/releases/download/v2.40.3/docker-compose-linux-x86_64 \
    -o "$compose_bin"
  printf '%s  %s\n' dba9d98e1ba5bfe11d88c99b9bd32fc4a0624a30fafe68eea34d61a3e42fd372 "$compose_bin" \
    | sha256sum --check -
  sudo install -D -m 0755 "$compose_bin" /usr/local/lib/docker/cli-plugins/docker-compose
)
sudo docker version
sudo docker compose version
sudo docker buildx version
```

Fuentes oficiales de [Bazzite](https://docs.bazzite.gg/Installing_and_Managing_Software/rpm-ostree/), [Docker Engine en Fedora](https://docs.docker.com/engine/install/fedora/) y [Docker Compose](https://docs.docker.com/compose/install/linux/). El hash del complemento figura en la [imagen oficial de Docker](https://hub.docker.com/layers/library/docker/28.5-cli/images/sha256-46614afd2a03924b7e855830c9213ac0018635283e2142c154a497bf343cf0e4?tab=layers).
