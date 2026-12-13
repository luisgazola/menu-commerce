#!/usr/bin/env bash
# Backup do PostgreSQL do MenuCommerce.
#
# Uso:
#   scripts/backup-db.sh             # gera um backup novo e apaga os antigos
#   scripts/backup-db.sh --restore ARQUIVO.dump   # restaura um backup (pede confirmação)
#
# Lê DATABASE_URL do ambiente ou do .env na raiz. Usa pg_dump/pg_restore locais se
# existirem; senão, roda dentro do contêiner do Postgres do docker compose.
# Para agendar (todo dia às 3h):  0 3 * * * /caminho/menu-commerce/scripts/backup-db.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [[ -f "$ROOT/.env" ]]; then
  set -a; source "$ROOT/.env"; set +a
fi

: "${DATABASE_URL:?Defina DATABASE_URL (ou crie o .env na raiz)}"
DB_URL="${DATABASE_URL%%\?*}"   # pg_dump não entende ?schema=public
BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups}"
[[ "$BACKUP_DIR" = /* ]] || BACKUP_DIR="$ROOT/${BACKUP_DIR#./}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
CONTAINER="${POSTGRES_CONTAINER:-menu-commerce-postgres}"

run_pg() {
  local tool="$1"; shift
  if command -v "$tool" >/dev/null 2>&1; then
    "$tool" "$@"
  else
    # Dentro do contêiner o host é localhost, mesmo que a URL use outro nome.
    local inner_url
    inner_url="$(sed -E 's#@[^/:]+(:[0-9]+)?/#@localhost:5432/#' <<<"$DB_URL")"
    local args=() a
    for a in "$@"; do [[ "$a" == "$DB_URL" ]] && args+=("$inner_url") || args+=("$a"); done
    docker exec -i "$CONTAINER" "$tool" "${args[@]}"
  fi
}

if [[ "${1:-}" == "--restore" ]]; then
  FILE="${2:?Informe o arquivo .dump a restaurar}"
  [[ -f "$FILE" ]] || { echo "Arquivo não encontrado: $FILE" >&2; exit 1; }
  read -r -p "Isso SUBSTITUI os dados atuais do banco por $FILE. Digite RESTAURAR para continuar: " ok
  [[ "$ok" == "RESTAURAR" ]] || { echo "Cancelado."; exit 1; }
  run_pg pg_restore --clean --if-exists --no-owner --dbname="$DB_URL" < "$FILE"
  echo "Restauração concluída."
  exit 0
fi

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="$BACKUP_DIR/menu-commerce-$STAMP.dump"
TMP="$OUT.partial"

run_pg pg_dump --format=custom --no-owner --dbname="$DB_URL" > "$TMP"
# Confere se o arquivo é um dump válido antes de considerá-lo pronto.
run_pg pg_restore --list < "$TMP" >/dev/null
mv "$TMP" "$OUT"
chmod 600 "$OUT"
echo "Backup criado: $OUT ($(du -h "$OUT" | cut -f1))"

find "$BACKUP_DIR" -name 'menu-commerce-*.dump' -type f -mtime +"$RETENTION_DAYS" -print -delete \
  | sed 's/^/Removido (mais de '"$RETENTION_DAYS"' dias): /'
