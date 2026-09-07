/**
 * `process.env.NODE_ENV` lo reemplaza esbuild en tiempo de compilación para el
 * bundle del navegador; el resto de variables solo existen en el servidor.
 * Se declara aquí para no arrastrar @types/node al código de cliente.
 */
declare const process: {
  readonly env: { readonly NODE_ENV: string } & Readonly<Record<string, string | undefined>>;
};
