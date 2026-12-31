#!/bin/bash
# Installe la base deux fois : neuve, puis mise à jour par-dessus. Usage : PSQL="psql -U postgres" tests/base.sh
set -euo pipefail
cd "$(dirname "$0")/.."; P=${PSQL:-psql}; P="$P -w"
for t in neuve majour; do
  $P -q -d postgres -c "drop database if exists hop_$t" -c "create database hop_$t" 2>/dev/null
  $P -q -v ON_ERROR_STOP=1 -d hop_$t -f tests/base-faux.sql
  $P -q -v ON_ERROR_STOP=1 -d hop_$t -f supabase/schema.sql >/dev/null 2>/tmp/base.log || { grep -i error /tmp/base.log; exit 1; }
done
# Chaque fichier « à coller » doit pouvoir passer deux fois sur une base déjà installée, sans rien défaire
for i in 1 2; do for f in ajout-site ajout-compte ajout-emails ajout-pro ajout-fraicheur ajout-jardin ajout-roles ajout-commission ajout-google ajout-charte ajout-virements ajout-notifications ajout-equipe-commerce ajout-commerce ajout-categorie ajout-suivi ajout-fidelite ajout-vitrine ajout-appareils ajout-assistance; do $P -q -v ON_ERROR_STOP=1 -d hop_majour -f supabase/$f.sql >/dev/null 2>/tmp/base.log || { echo "$f"; grep -i error /tmp/base.log; exit 1; }; done; done
for t in neuve majour; do echo "base $t : $($P -qtA -d hop_$t -f tests/base.sql 2>&1 | grep -E 'ERROR|BASE OK' | tail -1)" | tee /tmp/base.out; grep -q "BASE OK" /tmp/base.out; done
