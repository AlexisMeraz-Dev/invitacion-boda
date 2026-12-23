# Arquitectura de los pases

**Construido:** base de datos, confirmación del invitado con límite y panel del anfitrión (`functions/api/`, `anfitrion.html`). Probado en local; falta activarlo en Cloudflare.
**Pendiente:** historial de cambios. El QR y el escáner (`entrada.html`) ya están hechos.
## Regla central

**El anfitrión asigna los pases. El invitado solo responde.**

| Persona | Decide | No puede |
|---|---|---|
| Estudio | Crea el evento, el diseño y el tope de invitados | |
| Anfitrión (novios) | Familias, pases de cada una, fecha límite y cambios de último momento | Pasar del tope contratado sin avisar al estudio |
| Invitado | Si asiste y cuántos de sus lugares usará | Pedir o ponerse más pases, ver a otras familias |
| Personal de entrada | Registra cuántos entran | Cambiar pases o ver teléfonos |

El límite se revisa en el servidor. Cambiar el enlace o la página no da más lugares.

## Piezas

```
Invitado   /?c=CÓDIGO ──┐
Anfitrión  /anfitrion ──┼──> Cloudflare Pages ──> Functions (/api) ──> D1 (base de datos)
Entrada    /entrada  ───┘     páginas fijas        reglas y permisos     una para todos los eventos
```

Los enlaces se mandan por WhatsApp con un botón que abre el mensaje ya escrito. No se usa la API de pago de WhatsApp.

## Recorrido

1. El estudio crea el evento y entrega al anfitrión su enlace privado.
2. El anfitrión agrega "Familia Ríos Montoya, 4 pases" y toca **Enviar por WhatsApp**.
3. La familia abre su enlace: la invitación la saluda por su nombre y en **Confirma tu asistencia** dice "les reservaron 4 lugares".
4. Confirma 3. El servidor revisa que sean 4 o menos y que no haya vencido la fecha. Aparece su QR.
5. El anfitrión ve: 4 asignados, 3 confirmados, 1 lugar libre que puede reasignar.
6. En la entrada se escanea el QR y se registra cuántos llegaron, aunque lleguen en grupos.

## Datos

| Tabla | Campos |
|---|---|
| `eventos` | id, nombre, fecha, limite, tope, sitio (carpeta de la boda), clave_hash (la clave no se guarda), borrado, creado |
| `familias` | id, evento_id, codigo, nombre, telefono, pases, asistiran (vacío = sin responder, 0 = no asiste), respondio |
| `entradas` (pendiente) | id (lo genera el escáner), familia_id, personas, hora, dispositivo, anulada |
| `cambios` (pendiente) | familia_id, quién, qué cambió, hora |

- `codigo` abre la invitación. `qr` es distinto y solo se entrega a quien confirmó, así que conocer el enlace no basta para fabricar un QR.
- Lo que entró se calcula sumando `entradas`; nunca se guarda como un número suelto.

## API

| Ruta | Quién | Para qué |
|---|---|---|
| `GET /api/invitacion/:codigo` | Invitado | Nombre, pases y respuesta actual. Nunca el teléfono |
| `POST /api/invitacion/:codigo` | Invitado | `{asistiran}`, de 0 a sus pases |
| `POST /api/eventos` | Estudio | Crea el evento y devuelve la clave del anfitrión |
| `GET /api/eventos`, `PATCH /api/eventos/:id` | Estudio | Lista con conteos, sin nombres de invitados; cambia nombre, fecha límite y total |
| `DELETE /api/eventos/:id/invitados` | Estudio | Borra los datos de invitados; solo después de la boda |
| `POST /api/eventos/:id/enlace` | Estudio | Clave nueva para el anfitrión; la anterior deja de servir |
| `GET, POST, PATCH, DELETE /api/familias` | Anfitrión | Lista, pases y cambios |
| `POST /api/entrada/buscar` (pendiente) | Entrada | Familia y lugares restantes |
| `GET /api/entrada` | Entrada | Lista con nombres y lugares, sin teléfonos |
| `POST /api/entrada` | Entrada | `{registros: [{id, familia, personas, hora, paso}], deshacer: [id]}`. `paso`: ya entraron sin internet |
| `POST /api/puerta` | Anfitrión | Enlace nuevo del escáner; cancela el anterior |
| `DELETE /api/puerta` | Anfitrión | Borra entradas de práctica, solo antes del día de la boda |
| `GET /api/entrada/lista` (pendiente) | Entrada | Copia para trabajar sin internet |

## Casos que hay que resolver

| Caso | Qué pasa |
|---|---|
| El anfitrión baja de 4 a 2 pases y ya confirmaron 3 | Se le avisa antes de guardar; la familia debe volver a confirmar |
| La familia cambia de opinión | Puede hacerlo hasta la fecha límite; después, solo el anfitrión |
| Se corta el internet en la puerta | El escáner usa la lista descargada, guarda los registros y los manda al volver la señal |
| Se reintenta un registro ya guardado | Lleva el mismo `id`, así que no se cuenta dos veces |
| Dos escáneres leen el mismo QR a la vez | La base suma y registra en una sola operación; el segundo ve los lugares que quedan |
| Los dos escáneres están sin internet | No se puede impedir el duplicado; se marca al sincronizar. Conviene que cada familia entre por una sola puerta |
| Alguien prueba muchos PIN | Se bloquea ese dispositivo o conexión, no toda la entrada |
| Reenvían el QR | Vale por el total confirmado: quien llega primero lo usa. La pantalla muestra nombre y cuántos ya entraron |

## Por qué D1 y no Google Sheets

| | D1 en Cloudflare | Google Sheets + Apps Script |
|---|---|---|
| Panel del anfitrión | Hay que construirlo | La hoja ya sirve de panel |
| Montar cada evento | Se agrega un registro | Copiar hoja, pegar código, autorizar y publicar |
| Reglas de pases | Las cuida la base | Una persona puede romperlas editando la hoja |
| Costo al empezar | Plan gratis | Gratis |

Se elige D1 porque el panel es parte de lo que se vende y porque montar una hoja por boda no escala para una sola persona. A cambio, la primera versión tarda más. La lista se podrá descargar en CSV.

**Carga:** 300 familias que abren 10 veces son unas 3,000 consultas repartidas en semanas. El plan gratis de Workers permite 100,000 solicitudes al día y D1 5 millones de filas leídas al día.

## Datos personales

- El repositorio es público: ni teléfonos, ni listas, ni PIN van ahí.
- Solo se guarda nombre de familia y teléfono. Se borran 30 días después del evento.
- Hace falta un aviso de privacidad corto antes de vender.

## Etapas

1. **Publicación:** comprobar que `pages.dev` abre con Telcel. Si no abre, cambia dónde vive todo lo demás.
2. **Invitado:** base de datos, enlace por familia y confirmación con tope. Al inicio, el estudio carga las familias.
3. **Anfitrión:** panel con pases, envío por WhatsApp, conteo y CSV.
4. **Entrada:** QR, escáner, modo sin internet y ensayo con varios celulares.

Cada etapa se puede vender: la 2 es el paquete Completa; la 3 y la 4, el Premium.

## Qué revisar cuando crezca

- Cloudflare recomienda Workers para proyectos nuevos. Las funciones se escribirán para poder pasarlas sin rehacerlas.
- Cuentas con correo para los anfitriones, si un enlace privado se queda corto.
