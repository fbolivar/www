import type { Narrative, ScoreResult, SeverityId } from '../types.js';
import { DOMAINS, LEVELS } from '../data/config.js';
import { clear, el, mustFind, setWidthPercent } from './dom.js';
import { radarChart } from './radar.js';

/**
 * El reporte.
 *
 * Se pinta con los datos del scoring en cuanto llegan. La narrativa de la IA
 * se pide después y se inserta cuando está: si falla, el reporte sigue
 * completo y esa sección ofrece reintentar. Nunca un diagnóstico en blanco.
 */

const SEVERITY_LABEL: Record<SeverityId, string> = {
  critica: 'Crítica',
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
};

interface ReportPayload {
  readonly id: string;
  readonly score: ScoreResult;
  readonly narrative: Narrative | null;
}

/**
 * Aviso de que el reporte tambien fue al correo. Solo aparece si el servidor
 * confirmo el envio en esta misma sesion: prometer un correo que nunca salio
 * es peor que no decir nada.
 */
function emailNotice(): HTMLElement | null {
  let enviado: string | null = null;
  try {
    enviado = sessionStorage.getItem('diagnostia:correo-enviado');
  } catch {
    return null;
  }
  if (enviado !== 'si') return null;

  return el('p', { class: 'rep-email-notice' }, [
    'Te enviamos una copia de este reporte a tu correo. Guardala: el enlace es la unica forma de volver aqui.',
  ]);
}

function levelBlock(score: ScoreResult): HTMLElement {
  const level = LEVELS.find((l) => l.id === score.globalLevel);
  return el('section', { class: `rep-level rep-level--${score.globalLevel}` }, [
    el('div', { class: 'rep-score' }, [
      el('span', { class: 'rep-score-value' }, [String(score.globalScore)]),
      el('span', { class: 'rep-score-max' }, ['/100']),
    ]),
    el('div', {}, [
      el('p', { class: 'rep-level-name' }, [level?.name ?? '']),
      el('p', { class: 'rep-level-summary' }, [level?.summary ?? '']),
    ]),
  ]);
}

function radarBlock(score: ScoreResult): HTMLElement {
  const domainName = new Map(DOMAINS.map((d) => [d.id, d.name]));
  const rows = score.domainScores
    .slice()
    .sort((a, b) => a.score - b.score)
    .map((d) => {
      const fill = el('span', { class: `rep-domain-fill rep-domain-fill--${d.level}` });
      setWidthPercent(fill, d.score);
      return el('li', { class: 'rep-domain' }, [
        el('span', { class: 'rep-domain-name' }, [domainName.get(d.domain) ?? d.domain]),
        el('span', { class: 'rep-domain-bar' }, [fill]),
        el('span', { class: 'rep-domain-score' }, [String(d.score)]),
      ]);
    });

  return el('section', { class: 'rep-section' }, [
    el('h2', {}, ['Tu radar por dominios']),
    el('div', { class: 'rep-radar-wrap' }, [radarChart(score.domainScores)]),
    el('ul', { class: 'rep-domains' }, rows),
  ]);
}

function risksBlock(score: ScoreResult): HTMLElement {
  if (score.topRisks.length === 0) {
    return el('section', { class: 'rep-section' }, [
      el('h2', {}, ['Tus riesgos principales']),
      el('p', { class: 'rep-empty' }, [
        'No encontramos riesgos por encima del umbral. Es un buen resultado: mantener esto exige revisarlo con la misma constancia con la que se construyó.',
      ]),
    ]);
  }

  const items = score.topRisks.map((risk, index) =>
    el('li', { class: 'rep-risk' }, [
      el('span', { class: 'rep-risk-number' }, [String(index + 1)]),
      el('div', {}, [
        el('div', { class: 'rep-risk-head' }, [
          el('h3', { class: 'rep-risk-title' }, [risk.title]),
          el('span', { class: `rep-sev rep-sev--${risk.severity}` }, [SEVERITY_LABEL[risk.severity]]),
        ]),
        el('p', { class: 'rep-risk-impact' }, [risk.impact]),
      ]),
    ]),
  );

  return el('section', { class: 'rep-section' }, [
    el('h2', {}, ['Tus riesgos principales']),
    el('p', { class: 'rep-section-lead' }, [
      'Ordenados por exposición real: cuánto te expone la respuesta y cuánto pesa esa pregunta en tu operación.',
    ]),
    el('ol', { class: 'rep-risks' }, items),
  ]);
}

function narrativeBlock(narrative: Narrative): readonly HTMLElement[] {
  return [
    el('h2', {}, ['Qué significa este resultado']),
    el('p', { class: 'rep-narrative' }, [narrative.summary]),
    el('p', { class: 'rep-narrative' }, [narrative.why]),
    el('h3', { class: 'rep-steps-title' }, ['Tus tres primeros pasos']),
    el(
      'ol',
      { class: 'rep-steps' },
      narrative.steps.map((step) =>
        el('li', { class: 'rep-step' }, [
          el('h4', {}, [step.title]),
          el('p', {}, [step.detail]),
        ]),
      ),
    ),
  ];
}

function ctaBlock(): HTMLElement {
  return el('section', { class: 'rep-cta' }, [
    el('h2', {}, ['¿Quieres ayuda para resolver esto?']),
    el('p', {}, [
      'Este diagnóstico te dice dónde estás. Si quieres acompañamiento para cerrar las brechas en el orden correcto y con el presupuesto que tienes, hablemos.',
    ]),
    el('a', { class: 'btn btn-primary', href: '/#contacto' }, ['Hablar con Fernando Bolívar']),
  ]);
}

/** Pide la narrativa y la inserta. Si falla, deja un botón para reintentar. */
function mountNarrative(container: HTMLElement, id: string, existing: Narrative | null): void {
  clear(container);

  if (existing !== null) {
    container.append(...narrativeBlock(existing));
    return;
  }

  container.append(
    el('h2', {}, ['Qué significa este resultado']),
    el('p', { class: 'rep-loading' }, ['Redactando la interpretación de tu resultado…']),
  );

  void fetch('/api/diagnostia/narrativa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
    .then(async (response) => {
      if (!response.ok) throw new Error('narrativa no disponible');
      const payload = (await response.json()) as { narrative?: Narrative };
      if (payload.narrative === undefined) throw new Error('narrativa vacía');
      clear(container);
      container.append(...narrativeBlock(payload.narrative));
    })
    .catch(() => {
      clear(container);
      const retry = el('button', { type: 'button', class: 'btn btn-ghost' }, ['Reintentar']);
      retry.addEventListener('click', () => mountNarrative(container, id, null));
      container.append(
        el('h2', {}, ['Qué significa este resultado']),
        el('p', { class: 'rep-empty' }, [
          'No pudimos redactar la interpretación en este momento. Tu diagnóstico, tu radar y tus riesgos están completos y son correctos: solo falta este texto.',
        ]),
        retry,
      );
    });
}

export function mountReport(): void {
  const root = mustFind('#reporte');
  const id = window.location.pathname.split('/').filter(Boolean).pop() ?? '';

  void fetch(`/api/diagnostia/reporte?id=${encodeURIComponent(id)}`)
    .then(async (response) => {
      if (!response.ok) throw new Error('No encontramos ese diagnóstico');
      return (await response.json()) as ReportPayload;
    })
    .then((payload) => {
      clear(root);
      const narrative = el('section', { class: 'rep-section' });
      const aviso = emailNotice();
      root.append(levelBlock(payload.score));
      if (aviso !== null) root.append(aviso);
      root.append(radarBlock(payload.score), risksBlock(payload.score), narrative, ctaBlock());
      mountNarrative(narrative, payload.id, payload.narrative);
    })
    .catch(() => {
      clear(root);
      root.append(
        el('h1', {}, ['No encontramos ese diagnóstico']),
        el('p', {}, [
          'El enlace puede estar incompleto. Si guardaste el correo con tu reporte, ábrelo desde ahí; si no, puedes hacer el diagnóstico de nuevo.',
        ]),
        el('a', { class: 'btn btn-primary', href: '/diagnostia' }, ['Volver a DiagnostIA']),
      );
    });
}
