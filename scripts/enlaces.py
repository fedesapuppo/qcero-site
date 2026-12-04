import os, re, sys
from urllib.parse import urlparse, unquote

sitio = sys.argv[1]
base = sys.argv[2] if len(sys.argv) > 2 else ""
viejas = sys.argv[3] if len(sys.argv) > 3 else None

def existe(ruta):
    ruta = unquote(ruta.split("#")[0].split("?")[0])
    if base and ruta.startswith(base):
        ruta = ruta[len(base):]
    destino = os.path.join(sitio, ruta.lstrip("/"))
    return os.path.isfile(destino) or os.path.isfile(os.path.join(destino, "index.html"))

rotos = []
for carpeta, _, archivos in os.walk(sitio):
    for a in archivos:
        if not a.endswith(".html"):
            continue
        pagina = os.path.join(carpeta, a)
        html = open(pagina, encoding="utf-8").read()
        for ref in re.findall(r'(?:href|src)="([^"]+)"', html) + [u.split()[0] for s in re.findall(r'srcset="([^"]+)"', html) for u in s.split(",")]:
            ref = ref.strip()
            if not ref.startswith("/") or ref.startswith("//"):
                continue
            if not existe(ref):
                rotos.append(f"{os.path.relpath(pagina, sitio)}: {ref}")

if viejas:
    for linea in open(viejas, encoding="utf-8"):
        ruta = urlparse(linea.strip()).path
        if ruta and not existe(base + ruta):
            rotos.append(f"URL vieja sin destino: {ruta}")

for r in sorted(set(rotos)):
    print(r)
print(f"{len(set(rotos))} rotos")
sys.exit(1 if rotos else 0)
