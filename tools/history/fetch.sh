#!/usr/bin/env bash
# Baja las fuentes a una carpeta de trabajo (fuera del repo):
#   $1/f1db      f1db en un tag fijo (CC BY 4.0)
#   $1/ti/<año>  TracingInsights, sólo tiempos por vuelta de carrera y clasificación (MIT / Apache-2.0)
# Uso: tools/history/fetch.sh /ruta/trabajo [tag-f1db]
set -euo pipefail
work="${1:?carpeta de trabajo}"; tag="${2:-v2026.23.0}"
mkdir -p "$work/ti"
[ -d "$work/f1db" ] || git clone -q --depth 1 --branch "$tag" https://github.com/f1db/f1db.git "$work/f1db"
for y in 2019 2020 2021 2022 2023 2024 2025 2026; do
  org=TracingInsights-Archive; [ "$y" -ge 2025 ] && org=TracingInsights
  d="$work/ti/$y"
  [ -d "$d" ] || git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$org/$y.git" "$d"
  git -C "$d" config core.quotePath false
  git -C "$d" sparse-checkout set --no-cone '/LICENSE' \
    '/*/Race/*/laptimes.json' '/*/Race/*.json' '/*/Qualifying/*/laptimes.json' '/*/Qualifying/*.json'
  git -C "$d" checkout -q
  echo "$y: $(find "$d" -name laptimes.json | wc -l) archivos de vueltas"
done
