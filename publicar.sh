#!/bin/sh
# Prepara la carpeta "dist" que publica Cloudflare Pages.
# Copia solo lo que debe ser público y pone la dirección correcta en la vista previa de WhatsApp.
#
# Dirección que usa, en este orden:
#   1. SITIO_URL: tu dominio propio, ej. https://midominio.com (se configura en Cloudflare)
#   2. CF_PAGES_URL: la que Cloudflare asigna sola, ej. https://a1b2c3d4.invitacion-boda.pages.dev
set -eu
cd "$(dirname "$0")"

URL="${SITIO_URL:-}"
if [ -z "$URL" ]; then
  URL="${CF_PAGES_URL:-}"
  # En la rama principal se quita el código de cada publicación: queda https://invitacion-boda.pages.dev
  if [ "${CF_PAGES_BRANCH:-}" = "main" ]; then
    URL=$(printf '%s' "$URL" | sed -E 's#^https://[0-9a-f]{8}\.([^./]+\.pages\.dev)#https://\1#')
  fi
fi
URL="${URL%/}"
case "$URL" in
  https://*) ;;
  *) echo "Falta la dirección del sitio: define SITIO_URL, ej. https://midominio.com" >&2; exit 1 ;;
esac

rm -rf dist
mkdir dist
cp -R index.html anfitrion.html estudio.html entrada.html entrada-sw.js 404.html img lib _headers dist/
for f in *.mp3; do if [ -f "$f" ]; then cp "$f" dist/; fi; done

sed "s#https://alexismeraz-dev\.github\.io/invitacion-boda#$URL#g" index.html > dist/index.html
if ! grep -q "content=\"$URL/img/vista-previa.jpg\"" dist/index.html; then
  echo "No se pudo poner la dirección en la vista previa (og:image)." >&2; exit 1
fi
node herramientas/armar.mjs "$URL"
echo "Listo: dist/ para $URL"
