import type { DomainScore } from '../types.js';
import { DOMAINS } from '../data/config.js';

/**
 * Radar de los siete dominios, en SVG generado a mano.
 *
 * Sin librería de gráficas: el sitio no tiene build de framework y la CSP no
 * admite scripts de terceros. Siete ejes y un polígono no justifican una
 * dependencia.
 */

const SIZE = 460;
const CENTER = SIZE / 2;
const RADIUS = 160;
const RINGS = [25, 50, 75, 100];
const SVG_NS = 'http://www.w3.org/2000/svg';

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Ángulo del eje `index`, empezando arriba y girando en sentido horario. */
function pointAt(index: number, total: number, value: number): Point {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  const distance = (value / 100) * RADIUS;
  return {
    x: CENTER + Math.cos(angle) * distance,
    y: CENTER + Math.sin(angle) * distance,
  };
}

function node<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    element.setAttribute(name, String(value));
  }
  return element;
}

function polygonPoints(points: readonly Point[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export function radarChart(scores: readonly DomainScore[]): SVGSVGElement {
  const ordered = DOMAINS.map(
    (domain) => scores.find((s) => s.domain === domain.id) ?? { domain: domain.id, score: 0 },
  );
  const total = ordered.length;

  const svg = node('svg', {
    viewBox: `0 0 ${SIZE} ${SIZE}`,
    class: 'radar',
    role: 'img',
    'aria-label': `Radar de madurez por dominio: ${DOMAINS.map(
      (d, i) => `${d.name} ${ordered[i]!.score} de 100`,
    ).join('; ')}`,
  });

  // Anillos de referencia (25 / 50 / 75 / 100).
  for (const ring of RINGS) {
    const points = Array.from({ length: total }, (_, i) => pointAt(i, total, ring));
    svg.append(
      node('polygon', {
        points: polygonPoints(points),
        class: ring === 100 ? 'radar-ring radar-ring--edge' : 'radar-ring',
      }),
    );
  }

  // Ejes y etiquetas.
  DOMAINS.forEach((domain, i) => {
    const edge = pointAt(i, total, 100);
    svg.append(node('line', { x1: CENTER, y1: CENTER, x2: edge.x, y2: edge.y, class: 'radar-axis' }));

    const label = pointAt(i, total, 122);
    const text = node('text', {
      x: label.x,
      y: label.y,
      class: 'radar-label',
      'text-anchor': label.x > CENTER + 6 ? 'start' : label.x < CENTER - 6 ? 'end' : 'middle',
      'dominant-baseline': 'middle',
    });
    text.textContent = domain.name;
    svg.append(text);
  });

  // El polígono del resultado.
  const shape = ordered.map((score, i) => pointAt(i, total, score.score));
  svg.append(node('polygon', { points: polygonPoints(shape), class: 'radar-shape' }));

  for (const point of shape) {
    svg.append(node('circle', { cx: point.x, cy: point.y, r: 4, class: 'radar-dot' }));
  }

  return svg;
}
