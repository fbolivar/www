/**
 * `process.env.NODE_ENV` lo reemplaza esbuild en tiempo de compilación.
 * No existe en el navegador: se declara solo para que TypeScript lo acepte.
 */
declare const process: { readonly env: { readonly NODE_ENV: string } };
