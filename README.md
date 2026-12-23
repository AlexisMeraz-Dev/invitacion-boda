# Invitación de boda digital (demo)

Invitación web pensada para celular: se abre tocando un sello de lacre, suena la música y, al deslizar, la tarjeta sale de un sobre con forro de acuarela. Incluye ceremonia y recepción con botones de ubicación, cuenta regresiva, padrinos, vestimenta, mesa de regalos y confirmación con los pases que asignó el anfitrión.

`index.html` es la demo y también la plantilla de todas las bodas. Sus nombres, fechas y lugares son ficticios.

Hecha con HTML, CSS y JavaScript, sin dependencias.

Qué hace cada persona, listo para mandar por WhatsApp: [INSTRUCTIVO.md](INSTRUCTIVO.md).

## Preparar una boda real

Cada boda es una carpeta con sus datos, su foto y su canción; no se toca código. Los pasos están en [clientes/LEEME.md](clientes/LEEME.md) y el proceso con el cliente en [ENTREGA.md](ENTREGA.md).

`musica.mp3` es el Canon de Pachelbel (dominio público) en una versión sintetizada para este proyecto.

Pruebas: `node --test herramientas/*.test.mjs`

## Pases

| Página | Quién la usa |
|---|---|
| `/estudio.html` | El estudio, con su clave: ve todas las bodas, cambia fecha límite y lugares, da enlaces nuevos |
| `/boda/anfitrion.html#CLAVE` | Los novios: agregan familias, asignan pases, mandan el enlace y ven respuestas |
| `/boda/?c=CÓDIGO` | Cada familia: ve sus lugares y confirma |
| `anfitrion.html#demo` | Ejemplo para enseñar a clientes. No guarda nada |

Necesitan Cloudflare con base de datos D1. Sin ella funciona solo la demo. El detalle está en [ARQUITECTURA-PASES.md](ARQUITECTURA-PASES.md).

## Publicar

Los pasos para Cloudflare Pages están en [PUBLICAR.md](PUBLICAR.md). `publicar.sh` arma la carpeta `dist` y pone la dirección correcta en la vista previa de WhatsApp.
