import { describe, expect, it } from 'vitest';
import { buildReportEmail } from '../src/diagnostia/email/template.js';
import { calculateScores } from '../src/diagnostia/scoring/index.js';
import { TEST_PROFILES } from '../src/diagnostia/data/profiles.js';

const URL_REPORTE = 'https://fernandobolivar.app/diagnostia/resultado/abc-123';

describe('correo del reporte', () => {
  const critico = calculateScores(TEST_PROFILES[0]!.answers);
  const maduro = calculateScores(TEST_PROFILES[3]!.answers);

  it('lleva el resultado en el asunto', () => {
    const { subject } = buildReportEmail(critico, URL_REPORTE);
    expect(subject).toContain('Crítico');
    expect(subject).toContain(`${critico.globalScore}/100`);
  });

  it('incluye el enlace al reporte en ambas versiones', () => {
    const { text, html } = buildReportEmail(critico, URL_REPORTE);
    expect(text).toContain(URL_REPORTE);
    expect(html).toContain(URL_REPORTE);
  });

  it('siempre trae versión en texto plano, no solo HTML', () => {
    const { text } = buildReportEmail(critico, URL_REPORTE);
    expect(text.length).toBeGreaterThan(200);
    expect(text).not.toContain('<');
  });

  it('muestra los riesgos que encontró el motor', () => {
    const { text, html } = buildReportEmail(critico, URL_REPORTE);
    for (const risk of critico.topRisks) {
      expect(text).toContain(risk.title);
      expect(html).toContain(risk.title);
    }
  });

  it('no se rompe cuando no hay riesgos que reportar', () => {
    const { text, html } = buildReportEmail(maduro, URL_REPORTE);
    expect(maduro.topRisks.length).toBeLessThanOrEqual(1);
    expect(text).toContain(URL_REPORTE);
    expect(html).toContain('Ver mi reporte completo');
  });

  it('no incluye imágenes ni rastreadores', () => {
    const { html } = buildReportEmail(critico, URL_REPORTE);
    expect(html).not.toMatch(/<img/i);
    expect(html).not.toMatch(/<script/i);
    // Ningún recurso externo salvo el enlace al propio sitio.
    const enlaces = html.match(/https?:\/\/[^"'\s]+/g) ?? [];
    for (const enlace of enlaces) {
      expect(enlace.startsWith('https://fernandobolivar.app')).toBe(true);
    }
  });

  it('menciona el derecho a que se eliminen los datos', () => {
    const { text, html } = buildReportEmail(critico, URL_REPORTE);
    // El texto plano va justificado a mano, asi que la frase puede partirse
    // en dos lineas: se comparan sin importar donde caiga el salto.
    const plano = (v: string) => v.toLowerCase().replace(/\s+/g, ' ');
    expect(plano(text)).toContain('eliminemos tu información');
    expect(plano(html)).toContain('eliminemos tu información');
  });

  it('escapa el contenido que se interpola en el HTML', () => {
    const conInyeccion = {
      ...critico,
      topRisks: [
        {
          questionId: 'x',
          domain: 'red' as const,
          title: '<script>alert(1)</script>',
          impact: 'irrelevante',
          severity: 'critica' as const,
          weight: 0,
        },
      ],
    };
    const { html } = buildReportEmail(conInyeccion, URL_REPORTE);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
