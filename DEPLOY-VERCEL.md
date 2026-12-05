# Publicar en Vercel (React + Neon)

Stack: **React (Vite)** + **API Node** en `/api` + **Postgres (Neon)**.

---

## 1. Neon (base de datos)

1. [neon.tech](https://neon.tech) → crear proyecto.
2. Copiar **Connection string** (`postgres://...`).
3. En Vercel la variable se llama **`DATABASE_URL`**.

Al primer request se crean tablas y eventos demo.

---

## 2. GitHub

```bash
cd Terapia-Ancianos
git init
git add .
git commit -m "React + API Vercel"
git remote add origin TU_REPO
git push -u origin main
```

---

## 3. Vercel

1. Importar repo en [vercel.com](https://vercel.com).
2. Framework: **Other** (usa `vercel.json`).
3. **Root Directory:** dejalo en **la raíz del repo** (`Terapia-Ancianos`, no la carpeta `client`). Si ponés `client`, el build rompe con `client/client/package.json` y **no se despliega la API** (`/api`).
4. **Node.js 22** (el proyecto declara `engines.node` en `package.json`; Vite 8 no compila en Node 18).
5. Variables de entorno:

| Variable | Valor |
|----------|--------|
| `DATABASE_URL` | Connection string de Neon |
| `POSTGRES_URL` | Solo si Vercel/Neon la provee; si no, usá `DATABASE_URL` |
| `ADMIN_USER` | Usuario del panel admin |
| `ADMIN_PASS` | Contraseña fuerte |
| `ADMIN_JWT_SECRET` | Texto largo aleatorio (recomendado en producción) |
| `SMTP_HOST` | `smtp.gmail.com` (cuenta `gerontologiayfamilia.ar@gmail.com` + contraseña de aplicación) |
| `SMTP_PORT` | `587` (típico) |
| `SMTP_USER` | Cuenta que envía |
| `SMTP_PASS` | Contraseña de aplicación / SMTP |
| `MAIL_FROM` | `Gerontología y Familia <correo@dominio.com>` |
| `BOOKING_NOTIFY_EMAIL` | Aviso de nueva reserva / voto |
| `ALLOWED_ORIGINS` | Dominios del sitio + previews Vercel + localhost (ver `.env.example`) |
| `VITE_API_ORIGIN` | Opcional (tipo **plain**, no secret): URL del deploy con `/api` si el dominio propio no la expone |

Plantilla completa: **`.env.example`** en la raíz del repo.

**Correo:** `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` y `BOOKING_NOTIFY_EMAIL` deben usar **`gerontologiayfamilia.ar@gmail.com`** (contraseña de aplicación de esa cuenta). Repetí las mismas variables en **cada proyecto de Vercel** que exponga `/api` (p. ej. `gerontologiayfamilia` y `terapia-ancianos-iota` si sigue en uso).

Comprobación tras el deploy: `GET /api/health` → `smtpAccountOk`, `notifyEmailOk` y `mailFromOk` en `true`.

6. **Deploy**.

URLs:
- Sitio: `/`
- Admin: `/admin/login`

---

## 4. Desarrollo local

Una sola terminal (React + API; necesitás `DATABASE_URL` en `.env`):

```bash
npm install
cp .env.example .env
# Editá .env y pegá DATABASE_URL de Neon
npm run dev:local
```

Abrí **http://localhost:3001** (Vite y `/api` juntos). No uses `npm run dev` en la raíz dentro de otro `vercel dev` (provoca error recursivo).

---

## Estructura

| Carpeta | Qué es |
|---------|--------|
| `client/` | App React |
| `api/` | Funciones serverless (reservas, eventos, admin) |
| `legacy-php/` | PHP viejo (solo referencia, no se usa en Vercel) |
