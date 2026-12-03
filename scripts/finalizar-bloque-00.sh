#!/usr/bin/env bash
set -Eeuo pipefail

if [[ ${1:-} == --help && $# == 1 ]]; then
  printf 'Uso: bash scripts/finalizar-bloque-00.sh\nEjecutar como usuario normal en la terminal de Bazzite. Si se reinicia, volver a ejecutar el mismo comando.\n'
  exit 0
fi

fail() {
  printf 'Error: %s\n' "$*" >&2
  exit 1
}

[[ $# == 0 ]] || fail 'Usar --help para consultar la ejecución.'
(( EUID != 0 )) || fail 'Ejecutar el script sin sudo. Solo las operaciones administrativas usarán sudo.'
[[ ${CODEX_SANDBOX_NETWORK_DISABLED:-0} != 1 ]] ||
  fail 'Esta sesión tiene la red aislada. Ejecutar el script en la terminal real de Bazzite.'
[[ $(uname -m) == x86_64 ]] || fail 'Los binarios verificados corresponden a Linux x86_64.'
source /etc/os-release
[[ $ID == bazzite ]] || fail 'La instalación de Docker de este script requiere Bazzite.'
unset ID VERSION_ID

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
[[ -f compose.yaml && -f docs/PROGRESS.md ]] || fail 'Ejecutar desde una copia del proyecto GOBERNATIK.'
exec 9<.
flock -n 9 || fail 'Ya hay otra ejecución del Bloque 00 en esta copia del proyecto.'

stage='Precondiciones'
verified=()
reboot_requested=0
workspace_tmp=$(mktemp -d)

section() {
  stage=$1
  printf '\n== %s ==\n' "$stage"
  write_progress "En curso. $stage"
}

write_progress() {
  python3 - "$1" "${verified[@]}" <<'PY'
from datetime import datetime
from pathlib import Path
from tempfile import NamedTemporaryFile
from zoneinfo import ZoneInfo
import stat
import sys

path = Path("docs/PROGRESS.md")
start = "<!-- bloque-00-script:inicio -->"
end = "<!-- bloque-00-script:fin -->"
now = datetime.now(ZoneInfo("America/Lima")).strftime("%Y-%m-%d %H:%M")
items = "".join(f"- {item}\n" for item in sys.argv[2:])
block = f"{start}\n**{now} (Lima). {sys.argv[1]}.**\n\n{items}{end}"
text = path.read_text()
head, found, tail = text.partition(start)
if not found or end not in tail:
    raise SystemExit("Falta la sección reservada en docs/PROGRESS.md.")
updated = head + block + tail.split(end, 1)[1]
with NamedTemporaryFile("w", dir=path.parent, delete=False) as output:
    output.write(updated)
temp = Path(output.name)
try:
    temp.chmod(stat.S_IMODE(path.stat().st_mode))
    temp.replace(path)
finally:
    temp.unlink(missing_ok=True)
PY
}

ostree_transaction() {
  sudo -n busctl --system --timeout=8s --json=short get-property \
    org.projectatomic.rpmostree1 /org/projectatomic/rpmostree1/Sysroot \
    org.projectatomic.rpmostree1.Sysroot ActiveTransaction |
    python3 -c '
import json, sys
reply = json.load(sys.stdin)
data = reply["data"]
if len(data) == 1 and isinstance(data[0], list):
    data = data[0]
if reply["type"] != "(sss)" or len(data) != 3 or not all(isinstance(x, str) for x in data):
    sys.exit("Respuesta inesperada de rpm-ostree.")
print(json.dumps(data) if any(data) else "idle")
'
}

ostree_activity() {
  timeout 8s journalctl -b -u rpm-ostreed -n 250 --no-pager -o json \
    --grep='Initiated txn|client\(.*vanished|Downloading:|Resolving dependencies|Downloading packages|Importing|Checking out tree|Applying|Writing|Preparing|Deploying|Processing' |
    python3 -c '
import json, re, sys, time
_, sender, _ = json.loads(sys.argv[1])
sender_pattern = re.compile(r"\bdbus::?" + re.escape(sender.lstrip(":")) + r"(?=\s|\))")
started = latest = None
seen = set()
detached = False
for item in sorted(map(json.loads, sys.stdin), key=lambda event: int(event["__MONOTONIC_TIMESTAMP"])):
    message = item["MESSAGE"]
    if message.startswith("Initiated txn "):
        if started:
            started = latest = None
            detached = False
            seen.clear()
        if sender and sender_pattern.search(message):
            started = latest = item
        continue
    if not started or item.get("_PID") != started.get("_PID"):
        continue
    if message.startswith("client("):
        detached |= bool(sender_pattern.search(message) and "vanished" in message)
    elif message not in seen:
        seen.add(message)
        latest = item
if latest:
    age = max(0, int(time.monotonic() - int(latest["__MONOTONIC_TIMESTAMP"]) / 1e6))
    print(age)
    print(started["MESSAGE"].split(" for client", 1)[0])
    print(latest["MESSAGE"])
    print("desconectado" if detached else "sin desconexión registrada")
' "$1"
}

wait_for_ostree() {
  local transaction current started=$SECONDS changed=$SECONDS previous='' last_event='' age
  local answer snapshot
  local -a activity=()
  while (( SECONDS - started < 300 )); do
    transaction=$(ostree_transaction) || fail 'No se pudo consultar la transacción mediante el bus del sistema.'
    [[ $transaction == idle ]] && return 0
    if [[ $transaction != "$previous" ]]; then
      printf 'Transacción de rpm-ostree activa %s\n' "$transaction"
      write_progress 'Docker pendiente. Consultando la transacción activa de rpm-ostree'
      previous=$transaction
      changed=$SECONDS
      last_event=''
    fi
    snapshot=$(ostree_activity "$transaction" || true)
    mapfile -t activity <<< "$snapshot"
    age=$(( SECONDS - changed ))
    if [[ ${activity[0]:-} =~ ^[0-9]+$ ]]; then
      age=${activity[0]}
      if [[ ${activity[2]} != "$last_event" ]]; then
        printf 'Último avance del journal (%s s): %s\n' "$age" "${activity[2]}"
        last_event=${activity[2]}
      fi
    fi
    if (( age >= 180 )); then
      printf 'Sin nuevos eventos de trabajo durante %s s. Cliente %s.\n' "$age" "${activity[3]:-sin identificar}"
      [[ ${activity[1]:-} == 'Initiated txn PkgChange' ]] ||
        fail 'No se pudo atribuir el bloqueo a una transacción PkgChange.'
      if [[ ! -t 0 ]] || ! read -r -t 45 -p '¿Autorizas cancelar esta transacción PkgChange de rpm-ostree? [s/N] ' answer ||
        [[ ! $answer =~ ^[sS]$ ]]; then
        fail 'Cancelación sin autorizar. La transacción permanece intacta.'
      fi
      sudo -v
      current=$(ostree_transaction) || fail 'No se pudo verificar la transacción antes de cancelar.'
      [[ $current == idle ]] && return 0
      [[ $current == "$transaction" ]] || fail 'La transacción cambió durante la confirmación.'
      snapshot=$(ostree_activity "$current" || true)
      mapfile -t activity <<< "$snapshot"
      [[ ${activity[0]:-} =~ ^[0-9]+$ && ${activity[1]:-} == 'Initiated txn PkgChange' &&
        ${activity[2]:-} == "$last_event" ]] && (( activity[0] >= 180 )) ||
        fail 'El estado o el progreso cambió antes de la cancelación.'
      timeout --foreground 25s sudo -n rpm-ostree cancel
      for (( age=0; age<6; age++ )); do
        current=$(ostree_transaction) || fail 'No se pudo confirmar el fin de la cancelación.'
        [[ $current == idle ]] && return 0
        [[ $current == "$transaction" ]] || fail 'Apareció otra transacción de rpm-ostree.'
        sleep 5
      done
      fail 'La cancelación fue solicitada y rpm-ostree aún está ocupado.'
    fi
    sleep 10
  done
  fail 'Límite de cinco minutos de observación alcanzado. La transacción permanece intacta.'
}

finish() {
  local result=$? state report_written=1
  trap - EXIT
  rm -rf -- "$workspace_tmp"
  case $result in
    0) state='Validado integralmente' ;;
    75) state='Instalación de Docker preparada. Reinicio pendiente' ;;
    *) state="Incompleto. Última etapa iniciada: $stage (salida $result)" ;;
  esac
  if ! write_progress "$state"; then
    printf 'Error al actualizar docs/PROGRESS.md.\n' >&2
    report_written=0
    (( result != 0 )) || result=1
  fi
  printf '\n%s.\n' "$state"
  if (( result == 75 && reboot_requested && report_written )); then
    if [[ $(ostree_transaction) == idle ]]; then
      sudo systemctl reboot || printf 'No se pudo reiniciar. Vuelve a ejecutar el script para intentarlo.\n' >&2
    else
      printf 'Reinicio pospuesto. rpm-ostree no confirmó que estuviera inactivo.\n' >&2
    fi
  fi
  exit "$result"
}
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

download() {
  curl --proto '=https' --proto-redir '=https' --fail --location --progress-bar \
    --connect-timeout 20 --retry 2 --speed-limit 1 --speed-time 60 \
    --write-out '\nDescargados %{size_download} bytes · velocidad media %{speed_download} B/s\n' \
    --output "$2" "$1"
}

verify_sha256() {
  printf '%s  %s\n' "$1" "$2" | sha256sum --check -
}

[[ -f .env && -s frontend/package-lock.json && -s backend/uv.lock ]] ||
  fail 'Falta .env o un lockfile requerido por Docker Compose.'
export OPENAI_API_KEY='' OPENAI_MODEL='' OPENAI_EMBEDDING_MODEL=''

section 'Docker Engine, Buildx y Compose V2'
missing_rpms=()
for package in docker-ce docker-ce-cli containerd.io docker-buildx-plugin; do
  rpm -q --quiet "$package" || missing_rpms+=("$package")
done

if (( ${#missing_rpms[@]} )); then
  sudo -v
  wait_for_ostree
  deployment=$(timeout --foreground 20s sudo -n rpm-ostree status --json | python3 -c '
import json, sys
deployments = json.load(sys.stdin)["deployments"]
target = deployments[0]
if target.get("booted"):
    print("booted")
elif set(sys.argv[1:]).issubset(target.get("requested-packages", [])):
    print("docker-pending")
else:
    print("unrelated-pending")
' "${missing_rpms[@]}")

  [[ $deployment != unrelated-pending ]] ||
    fail 'Hay un despliegue de Bazzite pendiente. Completarlo antes de instalar Docker.'
  if [[ $deployment == booted ]]; then
    sudo -v
    repo_file=/etc/yum.repos.d/docker-ce.repo
    repo_candidate=$repo_file
    if [[ ! -f $repo_file ]]; then
      repo_candidate="$workspace_tmp/docker-ce.repo"
      download 'https://download.docker.com/linux/fedora/docker-ce.repo' "$repo_candidate"
    fi
    python3 - "$repo_candidate" <<'PY'
from configparser import ConfigParser
import sys

config = ConfigParser(interpolation=None)
config.read(sys.argv[1])
stable = config["docker-ce-stable"]
if (
    not stable.getboolean("enabled", fallback=False)
    or not stable.getboolean("gpgcheck", fallback=False)
    or stable.get("baseurl") != "https://download.docker.com/linux/fedora/$releasever/$basearch/stable"
    or stable.get("gpgkey") != "https://download.docker.com/linux/fedora/gpg"
):
    raise SystemExit("El repositorio Docker CE debe usar el canal estable oficial y verificar firmas.")
PY
    if [[ $repo_candidate != "$repo_file" ]]; then
      sudo install -m 0644 "$repo_candidate" "$repo_file"
    fi
    wait_for_ostree
    if timeout --foreground 15m sudo -n rpm-ostree install "${missing_rpms[@]}"; then
      :
    else
      result=$?
      if (( result == 124 )); then
        printf 'Se agotó el límite del cliente de instalación. Consultando la transacción del sistema.\n'
        sudo -v
        wait_for_ostree
      fi
      fail "rpm-ostree install salió con código $result. Reejecutar para comprobar el despliegue antes de continuar."
    fi
    sudo -v
  fi
  wait_for_ostree
  verified+=('Despliegue de Bazzite con los paquetes de Docker preparado.')
  printf 'Después del reinicio, vuelve a ejecutar: bash scripts/finalizar-bloque-00.sh\n'
  if [[ -t 0 ]] && read -r -t 45 -p '¿Reiniciar Bazzite ahora? [s/N] ' confirm && [[ $confirm =~ ^[sS]$ ]]; then
    reboot_requested=1
  fi
  exit 75
fi

unset DOCKER_CONTEXT DOCKER_HOST DOCKER_TLS_VERIFY DOCKER_CERT_PATH COMPOSE_REMOVE_ORPHANS
docker_cli=(/usr/bin/docker --host unix:///var/run/docker.sock)
if ! systemctl is-active --quiet docker; then
  sudo systemctl enable --now docker
fi
if ! "${docker_cli[@]}" info --format '{{.ServerVersion}}' >/dev/null 2>&1; then
  docker_cli=(sudo "${docker_cli[@]}")
fi
engine=$("${docker_cli[@]}" version --format '{{.Server.Platform.Name}} {{.Server.Version}}')
[[ $engine == 'Docker Engine'* ]] || fail 'El socket local no pertenece a Docker Engine.'

compose_version=$("${docker_cli[@]}" compose version --short 2>/dev/null || true)
if [[ ${compose_version#v} != 2.* ]]; then
  download 'https://github.com/docker/compose/releases/download/v2.40.3/docker-compose-linux-x86_64' \
    "$workspace_tmp/docker-compose"
  verify_sha256 'dba9d98e1ba5bfe11d88c99b9bd32fc4a0624a30fafe68eea34d61a3e42fd372' "$workspace_tmp/docker-compose"
  sudo install -D -m 0755 "$workspace_tmp/docker-compose" /usr/local/lib/docker/cli-plugins/docker-compose
  compose_version=$("${docker_cli[@]}" compose version --short)
fi
[[ ${compose_version#v} == 2.* ]] || fail 'Docker debe resolver el complemento Compose V2.'
buildx_version=$("${docker_cli[@]}" buildx version)
printf '%s · Compose %s · %s\n' "$engine" "$compose_version" "$buildx_version"
verified+=("$engine, Compose $compose_version y $buildx_version.")

compose() {
  "${docker_cli[@]}" compose --progress plain --project-name gobernatik --file compose.yaml --env-file .env "$@"
}

postgres() {
  compose exec -T db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$@"' sh "$@"
}

section 'Validar Compose, construir y arrancar'
compose config --quiet
verified+=('Configuración validada con Docker Compose V2.')
compose up --build --wait --wait-timeout 180
compose ps
verified+=('Imágenes construidas con la compilación de React y tres servicios saludables en Compose.')

section 'PostgreSQL, migraciones y endpoint de salud'
pg_major=$(postgres -Atc "SELECT current_setting('server_version_num')::int / 10000")
[[ $pg_major == 18 ]] || fail "Versión de PostgreSQL inesperada: $pg_major."
if [[ $(postgres -Atc "SELECT count(*) FROM pg_extension WHERE extname IN ('vector', 'pg_trgm', 'unaccent')") != 3 ]]; then
  postgres -f - < scripts/postgres-init.sql
fi
pg_verified=$(postgres -At <<'SQL'
SELECT (SELECT count(*) FROM pg_extension WHERE extname IN ('vector', 'pg_trgm', 'unaccent')) = 3
  AND vector_dims('[1,2]'::vector) = 2
  AND similarity('gobernatik', 'gobernatik') = 1
  AND to_tsvector('spanish', unaccent('tecnología')) @@ plainto_tsquery('spanish', 'tecnologia');
SQL
)
[[ $pg_verified == t ]] || fail 'Falló la comprobación de extensiones o Full Text Search.'
pg_version=$(postgres -Atc 'SHOW server_version')
printf 'PostgreSQL %s · vector, pg_trgm, unaccent y Full Text Search verificados.\n' "$pg_version"
verified+=("PostgreSQL $pg_version. vector, pg_trgm, unaccent y Full Text Search comprobados.")

compose exec -T backend python manage.py check
compose exec -T backend python manage.py migrate --noinput
compose exec -T backend python manage.py migrate --check
django_version=$(compose exec -T backend python -m django --version)
verified+=("Django $django_version comprobado y migraciones aplicadas.")
languages=$(compose exec -T backend tesseract --list-langs)
grep -Fxq eng <<< "$languages"
grep -Fxq spa <<< "$languages"
compose exec -T backend weasyprint --info
for port in 8000 8080; do
  status=$(curl --fail --show-error --no-progress-meter --max-time 10 \
    --output "$workspace_tmp/health.json" --write-out '%{http_code}' "http://127.0.0.1:$port/api/health/")
  [[ $status == 200 ]] || fail "El endpoint de salud en el puerto $port devolvió $status."
  python3 -c 'import json, sys; sys.exit(json.load(sys.stdin) != {"status": "ok"})' \
    < "$workspace_tmp/health.json"
done
verified+=('Tesseract (inglés y español), WeasyPrint y HTTP 200 de salud en Django y Nginx verificados.')

section 'Pruebas de integración en Chromium'
node_dest="$HOME/.local/opt/node-v26.13.1-linux-x64"
if [[ -x $node_dest/bin/node ]]; then
  export PATH="$node_dest/bin:$PATH"
fi
[[ $(node --version) == "v$(<frontend/.nvmrc)" ]] ||
  fail 'La prueba requiere la versión de Node.js ya instalada para el proyecto.'

# La imagen oficial contiene Chromium y sus bibliotecas. Solo se copian las pruebas y los paquetes de Playwright.
playwright_version=$(cd frontend && node -p 'require("@playwright/test/package.json").version')
[[ $playwright_version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail 'Se esperaba una versión estable de Playwright.'
tar -C frontend -cf - playwright.config.ts tests \
  node_modules/@playwright/test node_modules/playwright node_modules/playwright-core |
  "${docker_cli[@]}" run --rm -i --init --user pwuser --network host --shm-size 512m \
    --env PLAYWRIGHT_BASE_URL=http://127.0.0.1:8080 --workdir /tmp \
    "mcr.microsoft.com/playwright:v$playwright_version-noble" sh -ec '
      test_dir=$(mktemp -d)
      cd "$test_dir"
      tar -xf -
      node node_modules/@playwright/test/cli.js test --reporter=line
    '
verified+=("Playwright $playwright_version verificó React y el endpoint desde Chromium.")

printf '\nServicios locales disponibles en http://127.0.0.1:8080.\n'
