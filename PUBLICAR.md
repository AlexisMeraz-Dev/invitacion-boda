# Publicar en Cloudflare Pages

El código ya está preparado. Estos pasos se hacen una sola vez, con tu cuenta. Los nombres de los botones pueden variar un poco.

## 1. Crear la cuenta

1. Entra a https://dash.cloudflare.com/sign-up y regístrate con tu correo. El plan gratis es suficiente.
2. Confirma el correo que te llega.

## 2. Conectar GitHub

1. En el panel, abre **Workers & Pages** y elige **Create application**.
2. Elige **Pages** y luego **Connect to Git**. Si solo ves la opción de Workers, busca el enlace a Pages en esa misma pantalla.
3. Autoriza GitHub y dale acceso **solo** al repositorio `invitacion-boda`.

## 3. Configurar y publicar

| Campo | Valor |
|---|---|
| Project name | `invitacion-boda` (será parte de tu enlace) |
| Production branch | `main` |
| Framework preset | None |
| Build command | `sh publicar.sh` |
| Build output directory | `dist` |

Presiona **Save and Deploy**. Al terminar te da un enlace parecido a `https://invitacion-boda.pages.dev`. Si el nombre ya está ocupado, Cloudflare le agrega algo: usa el enlace que te muestre.

Desde ahí, cada cambio en `main` se publica solo.

## 4. Probar con Telcel antes de comprar el dominio

Apaga el Wi-Fi y usa datos de Telcel:

- [ ] El enlace `pages.dev` abre y se ve el sello.
- [ ] La tarjeta sale del sobre y se ven las imágenes.
- [ ] Ubicación, Calendario, Confirmar y Regalos abren.
- [ ] Al mandar el enlace por WhatsApp salen la imagen, los nombres y la fecha.
- [ ] Abre también en otro celular con Telcel y, si puedes, con AT&T o Movistar.

Si `pages.dev` **no abre** con Telcel, no compres el dominio todavía. Un dominio propio puede resolverlo si el bloqueo es por nombre, pero no si es a los servidores de Cloudflare. Prueba antes si con Telcel abre https://www.cloudflare.com.

## 5. Dominio propio (después)

1. Compra el dominio y agrégalo en el proyecto, en **Custom domains**.
2. En **Settings > Environment variables**, crea `SITIO_URL` para producción con tu dirección completa, ej. `https://midominio.com`.
3. Vuelve a publicar (**Retry deployment**) para que la vista previa de WhatsApp use el dominio.
