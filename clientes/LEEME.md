# Una carpeta por boda

> **El repositorio es público.** Mientras lo sea, `.gitignore` impide subir carpetas de clientes. Primero hazlo privado; después borra de `.gitignore` las dos líneas de `clientes/`.

1. Copia `_plantilla` con el nombre que irá en el enlace, ej. `renata-y-emilio` queda en `tusitio.com/renata-y-emilio/`. Solo minúsculas, números y guiones.
2. Llena `datos.json`.
3. Agrega la foto original como `foto.jpg` (o `.png`, `.webp`) y, si hay canción propia, `musica.mp3`.
4. Corre `node herramientas/preparar.mjs renata-y-emilio`. Revisa los datos, ajusta la foto y crea la imagen de WhatsApp en `listo/`.
5. Sube los cambios. Si algo falta o quedó viejo, no se publica y se dice qué es.
6. Abre `tusitio.com/renata-y-emilio/anfitrion.html#nuevo` y crea el evento: nombre, fecha límite y lugares ya aparecen llenos.

## Cómo se escriben los datos

| Dato | Forma |
|---|---|
| `fecha`, `confirmarAntes` | `2027-10-16`. Se escriben una vez; la tarjeta, la cuenta regresiva y WhatsApp los toman de aquí |
| `horaCeremonia`, `horaRecepcion` | 24 horas: `17:00` |
| `zonaHoraria` | `America/Mexico_City`, `America/Mazatlan` (Sinaloa, Nayarit, BCS), `America/Hermosillo`, `America/Tijuana`, `America/Cancun` |
| `mapaCeremonia`, `mapaRecepcion` | Enlace completo de Google Maps |
| `estilo` | `cafe` (café y dorado), `olivo` (verde olivo y dorado) o `noche` (azul noche y plata). El cliente los ve en `/`, `/demo-olivo/` y `/demo-noche/` |
| `musica` | `canon`, `propia` (usa `musica.mp3`) o `ninguna` |
| `fotoEncuadre` | De 0 (muestra la parte de arriba) a 100 (la de abajo) |

Son opcionales los padres, los padrinos, la vestimenta y los regalos: lo que se deja en `""` no aparece.
