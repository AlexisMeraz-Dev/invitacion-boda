# Sistema de entrega

Estado: construido y ensayado con una boda ficticia (pasos 1 a 4 del orden de trabajo). Falta activarlo en Cloudflare.

Los mensajes para cada etapa están en [clientes/MENSAJES.md](clientes/MENSAJES.md). Lo demás es propuesta.

## Regla central

**Todo llega probado. El cliente solo revisa el diseño.**

Los datos se aprueban antes de armar la invitación y el funcionamiento lo prueba el estudio. Ninguno de los dos entra en las rondas de revisión.

| | Quién responde | Cuándo se cierra |
|---|---|---|
| **Datos:** nombres, fecha, horas, lugares, padrinos | Cliente | Antes de armar, con su visto bueno por escrito |
| **Funcionamiento:** enlaces, pases, música, carga, celulares | Estudio | Antes de enseñar la primera versión |
| **Diseño:** lo de la lista de abajo | Cliente | En 2 rondas |
| **Invitados y pases** | Cliente, desde su panel | Abierto hasta la fecha límite |

## Etapas de un pedido

| # | Etapa | Termina cuando |
|---|---|---|
| 1 | Pedido | Hay anticipo y paquete elegido |
| 2 | Datos | El cliente responde "datos correctos" al resumen |
| 3 | Armado | La lista de control del estudio está completa |
| 4 | Revisión de diseño 1 | El cliente manda todos sus cambios en un solo mensaje |
| 5 | Revisión de diseño 2 | El cliente responde "diseño aprobado" |
| 6 | Entrega | Está liquidado y tiene su invitación y su panel |
| 7 | Cierre | Pasados 30 días de la boda, los datos de invitados se borran solos y tú borras la carpeta de la boda |

No se pasa de etapa sin lo de la columna derecha.

## Qué puede revisar el cliente

| Entra en las 2 rondas | No entra |
|---|---|
| Foto y encuadre | Animaciones o secciones nuevas |
| Estilo, elegido entre los disponibles | Otro formato u orden de secciones |
| Ocultar secciones que no use | Colores o letras fuera de los estilos |
| Canción, elegida al inicio y cambiable una vez | Cambios después de "diseño aprobado" |
| Frases: vestimenta, regalos y despedida | |

- Un error del estudio se corrige siempre y no gasta ronda.
- Un dato que el cliente aprobó y luego cambia (hora, lugar) se corrige una vez sin costo. Después se cobra.
- Lo que no entra se cotiza aparte.

## Datos que se piden una sola vez

1. Nombres como quieren que aparezcan
2. Padres de cada uno, y cuáles no deben aparecer
3. Fecha y hora de ceremonia y recepción
4. Nombre del lugar y enlace de Google Maps de cada uno
5. Padrinos, vestimenta y mesa de regalos, si llevan
6. Último día para confirmar y total de lugares
7. Una foto original, no captura ni reenviada por WhatsApp
8. Canción
9. Estilo elegido

## Lista de control del estudio

- [ ] El evento está creado y hay una "Familia de prueba": con su enlace revisa el cliente
- [ ] La demostración está apagada y no queda ningún dato de ejemplo ni espacio pendiente
- [ ] Fecha igual en tarjeta, cuenta regresiva y vista previa de WhatsApp
- [ ] Los dos mapas abren en el lugar correcto
- [ ] Vista previa de WhatsApp con sus nombres e imagen
- [ ] Familia de prueba: confirma, cambia y rechaza; el panel lo refleja; después se borra
- [ ] La música suena en iPhone y Android
- [ ] Abre con datos de Telcel
- [ ] El panel tiene la fecha límite y el total de lugares correctos

## Qué recibe el cliente

1. El enlace de su invitación
2. El enlace privado de su panel
3. La guía de uso, que está dentro del panel

## Qué falta para poder cumplirlo

Los puntos 1 a 8 y 10 ya están resueltos; se conservan como referencia de lo que cuidan las herramientas.

| # | Problema | Solución | Estado |
|---|---|---|---|
| 1 | Los datos se escriben dentro de `index.html`: un sitio completo por boda | Una carpeta por cliente con su archivo de datos, foto y canción; `publicar.sh` arma todas | Listo |
| 2 | La fecha se escribe en cuatro lugares (tarjeta, cuenta regresiva, dos descripciones) y la fecha límite en dos | Escribir cada una una vez y generar las demás | Listo |
| 3 | La vista previa de WhatsApp se hace a mano | Generarla con los nombres y la foto | Listo |
| 4 | Un dato vacío, como un padre que no debe aparecer, puede verse como espacio pendiente | Ocultarlo, y no publicar si falta un dato obligatorio | Listo |
| 5 | Si se olvida apagar `demo`, los invitados ven una familia de ejemplo | Las carpetas de clientes nunca son demo | Listo |
| 6 | La fecha límite y el total de lugares no se pueden cambiar después de crear el evento | Se cambia en `estudio.html` | Listo |
| 7 | Si el anfitrión pierde su enlace, no se puede recuperar | Se da uno nuevo en `estudio.html` | Listo |
| 8 | Hay un solo estilo y los colores están en el código | Café, olivo y noche; cada uno con su demo | Listo |
| 9 | El repositorio es público: los datos de clientes quedarían a la vista | Hacerlo privado antes del primer cliente (Cloudflare Pages lo admite; el enlace de GitHub Pages dejaría de servir en el plan gratis) | Pendiente |
| 10 | La invitación puede salir en buscadores | Pedir que no se indexe | Listo |

## Orden de trabajo

1. **Base (lista):** puntos 1 a 5 y 10. Una boda nueva sin tocar código.
2. **Estudio (listo):** puntos 6 y 7.
3. **Estilos (listo):** punto 8.
4. **Entrada (lista):** QR en la invitación y escáner en `entrada.html`.
5. **Ensayo (hecho):** una boda ficticia completa, de los datos a la entrega, midiendo el tiempo.

El punto 9 y activar Cloudflare se hacen antes del primer cliente real.

## Borrado de datos

- A partir del día 31 después de la boda se borran nombres, teléfonos y respuestas de los invitados. Ocurre la primera vez que alguien usa el sistema, no a una hora fija.
- El panel avisa a los novios la fecha y les deja descargar su lista. En la zona del estudio se puede borrar antes, pero nunca antes de la boda.
- No se acepta mover la boda a una fecha pasada, para que un error al escribir no borre una lista vigente.
- La carpeta de la boda (nombres, padres, foto) la borras tú; al publicar, un aviso te lo recuerda. Queda en el historial del repositorio, por eso debe ser privado.
- Cloudflare guarda copias de recuperación de la base durante algunos días más.
