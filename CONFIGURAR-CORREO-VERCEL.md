# Configurar correo en Vercel (gerontologiayfamilia.ar@gmail.com)

## Qué está pasando

Las reservas las atiende **`/api/book` en el mismo proyecto** que sirve **https://www.gerontologiayfamilia.com**.

Si el mail no llega, abrí en el navegador:

**https://www.gerontologiayfamilia.com/api/health**

- `"ready": false` y `"smtpConfigured": false` → **en ese proyecto de Vercel no hay `SMTP_USER` / `SMTP_PASS`** (muy común si las cargaste solo en otro proyecto, p. ej. `terapia-ancianos-iota`).
- `"smtpAccountOk": false` y mensaje con `tomasrudilla` → hay que **cambiar** `SMTP_USER` a `gerontologiayfamilia.ar@gmail.com`.
- `"ready": true` → el servidor puede enviar; probá una reserva.

Cada deploy de Vercel tiene **sus propias** variables. El dominio **www** usa el proyecto **gerontologiayfamilia** (o el que tengas enlazado a ese dominio).

## Pasos en Vercel

1. [vercel.com](https://vercel.com) → proyecto que tiene el dominio **gerontologiayfamilia.com**.
2. **Settings → Environment Variables**.
3. Agregá o editá en **Production** (y Preview si querés):

| Nombre | Valor |
|--------|--------|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | `gerontologiayfamilia.ar@gmail.com` |
| `SMTP_PASS` | contraseña de aplicación de **16 caracteres** de esa cuenta |
| `MAIL_FROM` | `Gerontología y Familia <gerontologiayfamilia.ar@gmail.com>` |
| `BOOKING_NOTIFY_EMAIL` | `gerontologiayfamilia.ar@gmail.com` |

4. **Deployments → ⋮ en el último deploy → Redeploy** (sin cambiar código).
5. Volvé a abrir `/api/health` hasta ver `"ready": true`.

## Contraseña de aplicación Gmail

En la cuenta **gerontologiayfamilia.ar@gmail.com**: Google → Seguridad → Verificación en 2 pasos → **Contraseñas de aplicaciones** → generar una para “Correo” / “Otro”.

Esa clave va solo en `SMTP_PASS` en Vercel (nunca en el repositorio).

## Proyecto viejo `terapia-ancianos-iota`

Si ese proyecto sigue existiendo, **actualizá las mismas variables** o eliminá el deploy para no confundir. El sitio en producción debería usar la API del dominio propio.