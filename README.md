# Invitación de boda digital (demo)

Invitación web pensada para celular: se abre tocando un sello de lacre, suena la música y, al deslizar, la tarjeta sale de un sobre con forro de acuarela. Incluye ceremonia y recepción con botones de ubicación, cuenta regresiva, padrinos, vestimenta, mesa de regalos y confirmación con los pases que asignó el anfitrión.

Los nombres, fechas y lugares son de demostración. Se editan en el bloque `DATOS` al final de `index.html`.

Hecha con HTML, CSS y JavaScript, sin dependencias.

## Preparar una boda real

1. En `index.html`, llena el bloque `DATOS` y pon `demo: false`.
2. Al inicio de `index.html`, cambia el título y las etiquetas `og:` (vista previa de WhatsApp) y reemplaza `img/vista-previa.jpg` (1200 × 630).
3. Música: `musica.mp3` es el Canon de Pachelbel (dominio público) en una versión sintetizada para este proyecto. Para usar la canción del cliente, reemplaza ese archivo.
4. En `anfitrion.html#nuevo`, crea el evento y entrega al anfitrión su enlace privado.

## Pases

| Página | Quién la usa |
|---|---|
| `anfitrion.html#CLAVE` | Los novios: agregan familias, asignan pases, mandan el enlace y ven respuestas |
| `/?c=CÓDIGO` | Cada familia: ve sus lugares y confirma |
| `anfitrion.html#demo` | Ejemplo para enseñar a clientes. No guarda nada |

Necesitan Cloudflare con base de datos D1. Sin ella funciona solo la demo. El detalle está en [ARQUITECTURA-PASES.md](ARQUITECTURA-PASES.md).

## Publicar

Los pasos para Cloudflare Pages están en [PUBLICAR.md](PUBLICAR.md). `publicar.sh` arma la carpeta `dist` y pone la dirección correcta en la vista previa de WhatsApp.
