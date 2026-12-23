#!/usr/bin/env bash
# Falla si en el código público aparece información personal o secretos (OPSEC).
# Aquí solo van patrones GENÉRICOS: este fichero también es público. Los términos concretos viven en el
# repositorio privado (opsec.txt, uno por línea) y se comprueban en local antes de subir.
set -euo pipefail
cd "$(dirname "$0")/.."
YO='opsec_guard.sh'
busca() { grep -RInE --exclude-dir=.git --exclude-dir=node_modules --exclude="$YO" "$@" . ; }
fallo() { echo "❌ OPSEC: posible dato personal o secreto en el repositorio público"; exit 1; }
if busca -i 'authtoken=[a-z0-9]|userid=[0-9]+|AEN/20[0-9]{2}|-----BEGIN [A-Z ]*PRIVATE KEY'; then fallo; fi
if busca '\b(github_pat_[A-Za-z0-9]{20}|gh[pousr]_[A-Za-z0-9]{20})|\b([0-9]{8}|[XYZ][0-9]{7})-?[A-HJ-NP-TV-Z]\b'; then fallo; fi
PRIVADO="${OPSEC_PRIVADO:-../cyber-roadmap-data/opsec.txt}"
if [ -s "$PRIVADO" ]; then
  # Este fichero sí se revisa a sí mismo contra los términos privados
  if grep -RIniFq --exclude-dir=.git --exclude-dir=node_modules -f "$PRIVADO" . ; then
    grep -RIliF --exclude-dir=.git --exclude-dir=node_modules -f "$PRIVADO" . ; fallo; fi
  echo "✅ Términos privados: ninguno"
fi
echo "✅ OPSEC: sin datos personales ni secretos"
