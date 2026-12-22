# Invitación de boda digital (demo)

Invitación web pensada para celular: se abre tocando un sello de lacre, puede llevar música de fondo y, al deslizar, la tarjeta sale sola de un sobre con forro de acuarela. Todo cabe en unas tres pantallas: portada, tarjeta con lo esencial y detalles. Padrinos, vestimenta, regalos, itinerario, ubicación, calendario y confirmación por WhatsApp se abren en hojas desde abajo; los mosaicos sin datos se ocultan solos.

Los nombres, fechas y lugares son de demostración. Se editan en el bloque `DATOS` al final de `index.html`.

Hecha con HTML, CSS y JavaScript, sin dependencias.

## Preparar una boda real

1. En `index.html`, llena el bloque `DATOS` y pon `demo: false` y el `telefono` de WhatsApp.
2. Al inicio de `index.html`, cambia el título y las etiquetas `og:` (vista previa de WhatsApp) y reemplaza `img/vista-previa.jpg` (1200 × 630).
3. Si el cliente entrega canción, guárdala en la carpeta y escribe su nombre en `musica`. Sin canción, el botón no aparece.

## Publicar

Los pasos para Cloudflare Pages están en [PUBLICAR.md](PUBLICAR.md). `publicar.sh` arma la carpeta `dist` y pone la dirección correcta en la vista previa de WhatsApp.
