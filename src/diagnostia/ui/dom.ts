/**
 * Helpers mínimos de DOM.
 *
 * Todo el texto entra como textContent, nunca como innerHTML: el contenido
 * del banco y las respuestas del usuario no pueden inyectar markup. Es una
 * herramienta de seguridad; no puede ser el eslabón débil.
 */

type Attrs = Record<string, string | number | boolean | undefined>;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  children: readonly (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);

  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    if (name === 'class') node.className = String(value);
    else if (value === true) node.setAttribute(name, '');
    else node.setAttribute(name, String(value));
  }

  for (const child of children) {
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }

  return node;
}

/**
 * Fija el ancho de una barra por CSSOM, no por atributo `style`.
 *
 * La CSP del sitio declara `style-src 'self'` sin `'unsafe-inline'`, así que
 * un atributo `style="width:40%"` quedaría bloqueado en producción y la barra
 * se vería siempre vacía. Escribir la propiedad desde JavaScript no pasa por
 * esa restricción.
 */
export function setWidthPercent(node: HTMLElement, percent: number): void {
  node.style.width = `${Math.max(0, Math.min(100, percent))}%`;
}

export function clear(node: Element): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function mustFind<T extends Element = HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (node === null) throw new Error(`Falta el elemento "${selector}" en la página`);
  return node;
}
