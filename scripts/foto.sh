#!/bin/sh
set -e
raiz="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$raiz/assets/img/s"
magick "$1[0]" -auto-orient -strip -resize '1600x1600>' -quality 76 "$raiz/assets/img/$2.webp"
magick "$1[0]" -auto-orient -strip -resize '640x640>' -quality 74 "$raiz/assets/img/s/$2.webp"
echo "$2.webp"
