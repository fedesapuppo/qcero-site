#!/bin/sh
set -e
raiz="$(cd "$(dirname "$0")/.." && pwd)"
img="$raiz/assets/img"
if command -v magick >/dev/null 2>&1; then im=magick; else im=convert; fi
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$img/s"
for f in "$img"/*; do
  [ -f "$f" ] || continue
  nombre="$(basename "$f")"
  case "$(printf '%s' "$nombre" | tr '[:upper:]' '[:lower:]')" in
    *.jpg|*.jpeg|*.png|*.webp) ;;
    *) continue ;;
  esac
  [ -e "$img/s/$nombre" ] && continue
  lado="$($im "$f[0]" -format '%[fx:max(w,h)]' info:)"
  peso="$(wc -c < "$f" | tr -d ' ')"
  if [ "$lado" -gt 1600 ] || [ "$peso" -gt 400000 ]; then
    $im "$f[0]" -auto-orient -strip -resize '1600x1600>' -quality 76 "$tmp/$nombre"
    mv "$tmp/$nombre" "$f"
  fi
  $im "$f[0]" -auto-orient -strip -resize '800x>' -quality 74 "$tmp/$nombre"
  mv "$tmp/$nombre" "$img/s/$nombre"
  echo "$nombre"
done
