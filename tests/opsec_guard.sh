#!/usr/bin/env bash
# Falla si en el código público aparece información personal o secretos (OPSEC).
set -euo pipefail
PATTERNS='colegio|brains|authtoken=|github_pat_[A-Za-z0-9]{20}|ghp_[A-Za-z0-9]{20}|userid=[0-9]+|AEN/20[0-9]{2}|70928080|@colegiobrains'
if grep -RInEi --exclude-dir=.git --exclude-dir=tests --exclude-dir=.github "$PATTERNS" . ; then
  echo "❌ OPSEC: posible dato personal o secreto en el repositorio público"; exit 1
fi
echo "✅ OPSEC: sin datos personales ni secretos"
