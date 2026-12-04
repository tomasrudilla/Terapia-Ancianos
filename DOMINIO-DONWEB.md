# Dominio DonWeb + hosting en Vercel

Si ves *「No se pudo cargar el calendario…」* en **gerontologiayfamilia.com** pero en `*.vercel.app` funciona, casi siempre es **configuración de dominio o de proyecto en Vercel**, no del código React.

## Comprobar rápido

En el navegador o terminal:

| URL | Debe dar |
|-----|----------|
| `https://TU-PROYECTO.vercel.app/api/slots?month=2026-12` | JSON (200) |
| `https://www.gerontologiayfamilia.com/api/slots?month=2026-12` | **El mismo JSON** (200) |
| `https://www.gerontologiayfamilia.com/reservar` | Página de reserva (200), no «NOT_FOUND» |

Si `.vercel.app` va bien y el dominio propio devuelve **404** en `/api` o `/reservar`, el dominio **no está en el mismo deploy** que la API.

**Mientras tanto:** el sitio intenta usar la API del proyecto `*.vercel.app` (con CORS). Deberían funcionar reservas y calendario en el dominio propio tras un deploy reciente. La solución definitiva sigue siendo un solo proyecto Vercel con raíz correcta (abajo).

---

## 1. Un solo proyecto en Vercel

1. Entrá a [vercel.com](https://vercel.com) → proyecto **Terapia-Ancianos** (el que tiene la API).
2. **Settings → Domains**
3. Agregá **las dos**:
   - `gerontologiayfamilia.com`
   - `www.gerontologiayfamilia.com`
4. Si el dominio aparece en **otro** proyecto de Vercel, **sacalo de ahí** (solo puede apuntar a un proyecto).

---

## 2. Root Directory = raíz del repo

**Settings → General → Root Directory**

- Debe estar **vacío** o en `.` (carpeta **Terapia-Ancianos**).
- **No** uses solo `client`: sin la carpeta `api/` del repo **no hay reservas ni calendario**.

Guardá y hacé **Redeploy** del último commit en `main`.

---

## 3. DNS en DonWeb

En el panel DNS del dominio:

| Host | Tipo | Valor |
|------|------|--------|
| `@` (raíz) | **A** | `76.76.21.21` |
| `www` | **CNAME** | el que muestra Vercel (ej. `xxxx.vercel-dns-017.com`) |

Importante:

- En **www** usá **solo CNAME** a Vercel (como indica Vercel al agregar el dominio).
- Si DonWeb tiene **registros A** en `www` además del CNAME, **eliminá los A** de `www` para que no reparta tráfico a otro servidor.

La propagación puede tardar hasta unas horas.

---

## 4. Variables de entorno

En el **mismo** proyecto donde está el dominio:

- `DATABASE_URL` (Neon)
- `ADMIN_*`, `SMTP_*`, etc. (ver `DEPLOY-VERCEL.md`)

Sin `DATABASE_URL`, la API puede fallar aunque responda 200 en algunos casos.

---

## 5. Redirección apex → www

Vercel suele redirigir `gerontologiayfamilia.com` → `www.gerontologiayfamilia.com`. Está bien **si ambos hostnames están en el mismo proyecto** y el paso 2 está bien hecho.