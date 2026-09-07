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

---

## DiagnostIA (`/diagnostia`)

Autodiagnóstico gratuito de ciberseguridad para PYMES. Vive dentro de este
mismo sitio, bajo `/diagnostia`, y comparte dominio, marca y despliegue.

### Estructura

```
diagnostia/                 Páginas (HTML estático) y estilos del módulo
src/diagnostia/
  types.ts                  Tipos del dominio: fuente única de verdad
  data/                     Banco de preguntas, dominios, niveles, perfiles
  scoring/                  Motor determinístico + tests
  ui/                       Cuestionario, captura, reporte, radar
  db/repository.ts          Única puerta a Supabase (solo servidor)
  ai/narrative.ts           Narrativa con Claude, validada con Zod
api/diagnostia/             Funciones de Vercel: diagnóstico, reporte, narrativa
supabase/migrations/        Esquema + RLS
supabase/seed.sql           Datos de desarrollo (generado)
```

### Desarrollo

```bash
npm install
npm run dev:build   # compila los bundles y queda observando cambios
npx serve .         # sirve el sitio en otra terminal
```

En desarrollo aparece una barra inferior con los cuatro perfiles de prueba
para saltar directo al reporte. Ese código no entra al bundle de producción.

```bash
npm test        # 54 tests: scoring, cuestionario y API routes
npm run check   # TypeScript en modo estricto
npm run build   # bundles de producción
npm run seed:sql   # regenera supabase/seed.sql desde los perfiles
```

### Variables de entorno

Ver `.env.local.example`. Las tres son **solo de servidor**: `SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY` y `ANTHROPIC_API_KEY`. Se configuran en Vercel
(Project Settings → Environment Variables). La service role key omite RLS por
diseño: trátala como credencial de administrador de base de datos.

### Decisiones que conviene no deshacer sin pensarlo

- **El scoring es determinístico y vive en el servidor.** El navegador manda
  respuestas, no puntajes. La IA interpreta y redacta; nunca calcula.
- **Nada de atributos `style` en el markup generado.** La CSP del sitio no
  incluye `'unsafe-inline'` en `style-src`. Usa `setWidthPercent()`.
- **Nada de librerías externas en el cliente.** `script-src 'self'` y sin build
  de framework: por eso el radar es SVG propio y el estado no usa Zustand.
- **El banco de preguntas es contenido, no código.** Ajustar una pregunta no
  debería tocar ningún componente.
