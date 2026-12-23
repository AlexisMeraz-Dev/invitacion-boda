# Publicar en Cloudflare Pages

El código ya está preparado. Estos pasos se hacen una sola vez, con tu cuenta. Los nombres de los botones pueden variar un poco.

## Estado actual

Publicado el 22 de diciembre de 2026 en https://invitacion-boda-8cn.pages.dev por **subida directa**, no conectado a GitHub. Ya tiene la base `pases` (variable `DB`) y el secreto `ADMIN_CLAVE`.

- Subir cambios a GitHub **no** actualiza este sitio: hay que volver a publicar.
- Para publicar: `SITIO_URL=https://invitacion-boda-8cn.pages.dev sh publicar.sh` y después `npx wrangler pages deploy dist --project-name invitacion-boda --branch main`. Necesita una llave con `Cloudflare Pages: Edit` y el identificador de la cuenta (`CLOUDFLARE_ACCOUNT_ID`).
- `publicar.sh` arma solo las bodas que estén en `clientes/`. Una boda que falte ahí desaparece del sitio al publicar.
- Las secciones 1 a 3 y 6 sirven solo si algún día se rehace el proyecto. Un proyecto de subida directa no se puede cambiar después a conexión con GitHub.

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
- [ ] Suena la música y abren las ubicaciones.
- [ ] Al mandar el enlace por WhatsApp salen la imagen, los nombres y la fecha.
- [ ] Abre también en otro celular con Telcel y, si puedes, con AT&T o Movistar.

Si `pages.dev` **no abre** con Telcel, no compres el dominio todavía. Un dominio propio puede resolverlo si el bloqueo es por nombre, pero no si es a los servidores de Cloudflare. Prueba antes si con Telcel abre https://www.cloudflare.com.

## 5. Dominio propio (después)

1. Compra el dominio y agrégalo en el proyecto, en **Custom domains**.
2. En **Settings > Environment variables**, crea `SITIO_URL` para producción con tu dirección completa, ej. `https://midominio.com`.
3. Vuelve a publicar (**Retry deployment**) para que la vista previa de WhatsApp use el dominio.

## 6. Activar los pases

1. En Cloudflare, abre **Storage & Databases > D1** y crea una base llamada `pases`. No hay que crear tablas.
2. En tu proyecto de Pages, abre **Settings > Bindings**, agrega **D1 database** con el nombre de variable `DB` y elige `pases`.
3. En **Settings > Variables and Secrets**, agrega `ADMIN_CLAVE`, márcala como secreta (**Encrypt**) y pon una clave de 20 letras o más. Es solo tuya: no la compartas ni la subas al repositorio.
4. Vuelve a publicar (**Retry deployment**).
5. Abre `https://TU-SITIO/CARPETA-DE-LA-BODA/anfitrion.html#nuevo` (o sin la carpeta, para ensayar con la demo), crea el evento y guarda el enlace privado que te da. No se vuelve a mostrar.
6. Prueba: agrega una familia con 2 pases, abre su enlace en otro celular y confirma.
7. En el panel, crea el enlace del escáner, ábrelo en un tercer celular y escanea el pase de esa familia. Prueba también en modo avión.

La cámara solo funciona con `https`. Si el enlace se abre dentro de WhatsApp y no aparece la cámara, hay que abrirlo en Safari o Chrome.
