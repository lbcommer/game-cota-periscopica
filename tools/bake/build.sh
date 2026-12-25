#!/bin/sh
# Regenera las texturas de assets/ (necesita gcc, Python y Pillow). Tarda unos minutos.
set -e
cd "$(dirname "$0")"
for n in column fire puff foam; do
  gcc -O3 -march=native -ffast-math "$n.c" -o "$n" -lm
  "./$n"
done
python3 to_webp.py
rm -f column fire puff foam ./*.rgba
