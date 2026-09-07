// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { mountQuestionnaire } from './questionnaire.js';
import { buildPages } from './pages.js';
import { QUESTIONS } from '../data/questions.js';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

function setup(): HTMLElement {
  sessionStorage.clear();
  document.body.innerHTML = '<div id="cuestionario"></div>';
  mountQuestionnaire();
  return document.querySelector<HTMLElement>('#cuestionario')!;
}

function questionTexts(root: HTMLElement): string[] {
  return [...root.querySelectorAll('.q-text')].map((n) => n.textContent ?? '');
}

function optionInputs(root: HTMLElement, questionId: string): HTMLInputElement[] {
  return [...root.querySelectorAll<HTMLInputElement>(`input[name="${questionId}"]`)];
}

function choose(root: HTMLElement, questionId: string, optionId: string): void {
  const input = optionInputs(root, questionId).find((i) => i.value === optionId);
  if (input === undefined) throw new Error(`No existe la opción ${questionId}/${optionId}`);
  input.checked = true;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function button(root: HTMLElement, label: string): HTMLButtonElement {
  const found = [...root.querySelectorAll('button')].find((b) => b.textContent === label);
  if (found === undefined) throw new Error(`No hay botón "${label}"`);
  return found;
}

describe('cuestionario', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('arranca en el primer dominio y muestra el progreso', () => {
    const root = setup();
    expect(root.querySelector('.q-progress-domain')?.textContent).toBe('Identidad y accesos');
    expect(root.querySelector('.q-progress-count')?.textContent).toMatch(/^Preguntas 1–3 de \d+$/);
  });

  it('muestra el enunciado, el subtítulo educativo y las opciones', () => {
    const root = setup();
    const first = QUESTIONS[0]!;
    expect(questionTexts(root)[0]).toBe(first.text);
    expect(root.querySelector('.q-help')?.textContent).toBe(first.help);
    expect(optionInputs(root, first.id).length).toBe(first.options.length);
  });

  it('no deja avanzar hasta responder toda la página', () => {
    const root = setup();
    expect(button(root, 'Siguiente').disabled).toBe(true);

    choose(root, 'id-contrasenas', 'papel');
    expect(button(root, 'Siguiente').disabled).toBe(true);

    choose(root, 'id-mfa', 'nada');
    choose(root, 'id-compartidas', 'normal');
    expect(button(root, 'Siguiente').disabled).toBe(false);
  });

  it('deshabilita «Anterior» en la primera pantalla y navega en ambos sentidos', () => {
    const root = setup();
    expect(button(root, 'Anterior').disabled).toBe(true);

    choose(root, 'id-contrasenas', 'papel');
    choose(root, 'id-mfa', 'nada');
    choose(root, 'id-compartidas', 'normal');
    button(root, 'Siguiente').click();

    expect(questionTexts(root)[0]).not.toBe(QUESTIONS[0]!.text);
    expect(button(root, 'Anterior').disabled).toBe(false);

    button(root, 'Anterior').click();
    expect(questionTexts(root)[0]).toBe(QUESTIONS[0]!.text);
  });

  it('conserva la respuesta marcada al volver atrás', () => {
    const root = setup();
    choose(root, 'id-contrasenas', 'memoria');
    choose(root, 'id-mfa', 'nada');
    choose(root, 'id-compartidas', 'normal');
    button(root, 'Siguiente').click();
    button(root, 'Anterior').click();

    const marcada = optionInputs(root, 'id-contrasenas').find((i) => i.checked);
    expect(marcada?.value).toBe('memoria');
  });

  it('sobrevive a una recarga a mitad del cuestionario', () => {
    const root = setup();
    choose(root, 'id-contrasenas', 'papel');
    choose(root, 'id-mfa', 'nada');
    choose(root, 'id-compartidas', 'normal');
    button(root, 'Siguiente').click();
    const antes = questionTexts(root);

    // Simula la recarga: se remonta desde cero leyendo sessionStorage.
    document.body.innerHTML = '<div id="cuestionario"></div>';
    mountQuestionnaire();
    const despues = questionTexts(document.querySelector<HTMLElement>('#cuestionario')!);

    expect(despues).toEqual(antes);
  });

  it('la ramificación cambia lo que se pregunta después', () => {
    const conNube = buildPages({ 'dis-servidores': 'nube' }).flatMap((p) => p.questions);
    const conServidor = buildPages({ 'dis-servidores': 'servidor' }).flatMap((p) => p.questions);

    expect(conNube.some((q) => q.id === 'dis-servidor-mantenimiento')).toBe(false);
    expect(conServidor.some((q) => q.id === 'dis-servidor-mantenimiento')).toBe(true);
    expect(conServidor.length).toBe(conNube.length + 1);
  });

  it('ninguna pantalla mezcla dominios ni pasa de tres preguntas', () => {
    for (const page of buildPages({})) {
      expect(page.questions.length).toBeLessThanOrEqual(3);
      const dominios = new Set(page.questions.map((q) => q.domain));
      expect(dominios.size).toBe(1);
      expect([...dominios][0]).toBe(page.domain.id);
    }
  });

  it('aplica el ancho de la barra por CSSOM, no como atributo de markup', () => {
    // La CSP del sitio declara style-src 'self' sin 'unsafe-inline': fijar
    // style="width:40%" con setAttribute queda bloqueado y la barra se vería
    // siempre vacía en producción. Escribirlo por CSSOM sí está permitido.
    const root = setup();
    expect(root.querySelector<HTMLElement>('.q-progress-fill')?.style.width).toMatch(/^\d+%$/);
  });

  it('ningún componente pasa un atributo style a el()', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const sources = readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
    expect(sources.length).toBeGreaterThan(0);

    for (const file of sources) {
      const code = readFileSync(join(dir, file), 'utf8');
      expect(code, `${file} pasa un atributo style, que la CSP bloquea`).not.toMatch(/style:\s/);
    }
  });

  it('no filtra los pesos del scoring al navegador del usuario', () => {
    const root = setup();
    expect(root.innerHTML).not.toMatch(/0\.33|0\.67|weight/);
  });
});
