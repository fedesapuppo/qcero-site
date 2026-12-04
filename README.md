# Qcero

Static site for qcero.com.ar, built with Jekyll.

- Products: `_productos/`, services: `_servicios/`, colors: `_colores/`.
- Company data (address, phone, branches, social): `_data/empresa.yml`.
- Images: `python3 scripts/imagenes.py <media-dir>` converts referenced originals to WebP in `assets/img/`.
- Uploaded images: `sh scripts/preparar.sh` (ImageMagick) writes the 800 px copy to `assets/img/s/` for each jpg, jpeg, png or webp in `assets/img/` that has none, and shrinks the large file to 1600 px when it is bigger or over 400 KB. It skips prepared images.
- The deploy runs it before `jekyll build`, so photos uploaded through `/admin/` need no manual step. Files it makes in CI are not committed.
- Local: `bundle install && bundle exec jekyll serve`.
- Pushing to `main` publishes through GitHub Actions.
