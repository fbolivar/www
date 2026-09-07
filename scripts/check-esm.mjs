/**
 * Comprueba que las funciones de /api se puedan importar con el resolvedor de
 * módulos de Node, que es el que usa Vercel en producción.
 *
 * Existe porque este error ya llegó a producción una vez: el proyecto es ESM
 * ("type": "module") y en Node los imports relativos sin extensión fallan en
 * tiempo de ejecución. Ni tsc, ni vitest, ni esbuild lo detectan, porque los
 * tres usan resolvedores más permisivos que resuelven './config' solos. Las
 * funciones compilaban, pasaban los tests y reventaban al invocarse.
 *
 * Transpila src/ y api/ a JavaScript conservando la estructura de módulos (sin
 * empaquetar, que es lo que ocultaba el problema) e importa cada handler.
 *
 * Uso: npm run check:esm
 */
import { build } from 'esbuild';
import { mkdtemp, rm, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Dentro del proyecto a proposito: fuera de el, Node no encontraria
// node_modules y fallaria por una razon que no es la que buscamos.
const outdir = await mkdtemp(join(process.cwd(), '.esm-check-'));
let fallos = 0;

try {
  await build({
    entryPoints: ['src/**/*.ts', 'api/**/*.ts'],
    outdir,
    outbase: '.',
    format: 'esm',
    platform: 'node',
    target: 'node20',
    bundle: false, // sin empaquetar: así se conservan los imports reales
    logLevel: 'error',
  });

  // package.json con type: module, igual que el proyecto real.
  await writeFile(join(outdir, 'package.json'), JSON.stringify({ type: 'module' }));

  const handlers = (await readdir(join(outdir, 'api/diagnostia'))).filter((f) => f.endsWith('.js'));
  if (handlers.length === 0) throw new Error('No se encontró ninguna función en api/diagnostia');

  for (const archivo of handlers) {
    const ruta = pathToFileURL(join(outdir, 'api/diagnostia', archivo)).href;
    try {
      const modulo = await import(ruta);
      if (typeof modulo.default !== 'function') {
        console.error(`  ✗ ${archivo}: no exporta un handler por defecto`);
        fallos += 1;
      } else {
        console.log(`  ✓ ${archivo}`);
      }
    } catch (error) {
      console.error(`  ✗ ${archivo}: ${error instanceof Error ? error.message : String(error)}`);
      fallos += 1;
    }
  }
} finally {
  await rm(outdir, { recursive: true, force: true });
}

if (fallos > 0) {
  console.error(`\n${fallos} función(es) no se pueden importar en producción.`);
  process.exit(1);
}
console.log('\nTodas las funciones se importan correctamente con el resolvedor de Node.');
