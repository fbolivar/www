# Fernando Bolívar — Landing de consultoría en ciberseguridad

Sitio estático de una sola página. HTML + CSS + JavaScript vanilla.
Three.js (r160, auto-hospedado) solo para la escena 3D del hero.
**Sin build step.**

## Estructura

```
index.html              Markup, SEO, JSON-LD
styles.css              Estilos (tokens, layout, responsive)
app.js                  Nav, contadores, tilt de tarjetas
scene.js                Escena Three.js del hero (ES module)
vendor/three.module.min.js   Three.js r160 auto-hospedado
assets/og-cover.png     Imagen Open Graph (1200×630)
favicon.svg             Favicon hexagonal
vercel.json             Cabeceras de seguridad + CSP
robots.txt / sitemap.xml
.well-known/security.txt
```

## Desarrollo local

No requiere Node. Sirve la carpeta con cualquier servidor estático
(los ES modules necesitan http://, no file://):

```bash
npx serve .
# o
python -m http.server 8000
```

Abre http://localhost:3000 (o el puerto que indique).

## Despliegue en Vercel

Este directorio es un proyecto independiente. **No** lo despliegues junto
con la app Next.js; es su propio proyecto.

**Opción A — CLI:**
```bash
npm i -g vercel
cd fernandobolivar-landing
vercel --prod
```
Cuando pregunte el framework, elige **Other** (sin build). Output dir: `./`.

**Opción B — Git + dashboard:**
1. Sube esta carpeta a su propio repositorio.
2. En Vercel: *New Project* → importar el repo.
3. Framework Preset: **Other**. Build Command: *(vacío)*. Output Directory: `./`.
4. Deploy.

Luego apunta el dominio `fernandobolivar.app` al proyecto en Vercel.

## Notas

- Las cabeceras de seguridad (CSP, HSTS, etc.) las aplica Vercel vía `vercel.json`
  y **solo funcionan en el deploy**, no en `file://` ni en algunos servidores locales.
- La CSP no usa `'unsafe-inline'`: CSS y JS van en archivos externos.
- Three.js es first-party (`/vendor/`), por eso `script-src 'self'` es suficiente.
- Objetivo: A/A+ en https://securityheaders.com y Lighthouse ≥ 90.
