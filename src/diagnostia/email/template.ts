import type { ScoreResult } from '../types.js';
import { DOMAINS, LEVELS } from '../data/config.js';

/**
 * El correo con el reporte.
 *
 * Lleva el resultado y un enlace, no el informe completo: el radar, la
 * narrativa y el único CTA hacia la consultoría viven en la web, y el correo
 * existe para llevar al cliente de vuelta allí. Aun así debe tener valor por
 * sí solo, porque mucha gente lo abrirá en el celular y no hará clic.
 *
 * Sin imágenes, sin rastreadores y sin CSS externo: los clientes de correo lo
 * romperían y, en una herramienta de seguridad, un píxel de seguimiento sería
 * una contradicción.
 */

export interface ReportEmail {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

/** Escapa el texto que se interpola en el HTML del correo. */
function escape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const SEVERITY_LABEL: Record<string, string> = {
  critica: 'Crítica',
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
};

export function buildReportEmail(score: ScoreResult, reportUrl: string): ReportEmail {
  const level = LEVELS.find((l) => l.id === score.globalLevel);
  const levelName = level?.name ?? '';
  const domainName = new Map(DOMAINS.map((d) => [d.id, d.name]));

  const weakest = score.domainScores
    .slice()
    .sort((a, b) => a.score - b.score)
    .slice(0, 3);

  const subject = `Tu diagnóstico de ciberseguridad: ${levelName} (${score.globalScore}/100)`;

  /* ---------- Texto plano ---------- */

  const risksText =
    score.topRisks.length > 0
      ? score.topRisks
          .map((r, i) => `  ${i + 1}. [${SEVERITY_LABEL[r.severity] ?? r.severity}] ${r.title}`)
          .join('\n')
      : '  No encontramos riesgos por encima del umbral.';

  const text = `Tu diagnóstico está listo.

RESULTADO: ${score.globalScore}/100 — nivel ${levelName}
${level?.summary ?? ''}

LO MÁS DÉBIL:
${weakest.map((d) => `  · ${domainName.get(d.domain) ?? d.domain}: ${d.score}/100`).join('\n')}

TUS RIESGOS PRINCIPALES:
${risksText}

Ver el reporte completo, con el radar de los siete dominios y los tres
primeros pasos recomendados:
${reportUrl}

Guarda este enlace: es la única forma de volver a tu reporte.

—
Fernando Bolívar Buitrago
Consultoría en ciberseguridad · fernandobolivar.app

Recibes este correo porque solicitaste tu diagnóstico en DiagnostIA y
autorizaste el tratamiento de tus datos. Si quieres que eliminemos tu
información, respóndenos a este correo y lo hacemos.`;

  /* ---------- HTML ---------- */

  const risksHtml =
    score.topRisks.length > 0
      ? score.topRisks
          .map(
            (r) =>
              `<tr><td style="padding:8px 0;border-bottom:1px solid #E2E8F1;">
                 <span style="display:inline-block;font-size:11px;font-weight:700;color:#5B6B7C;letter-spacing:.06em;text-transform:uppercase;">${escape(SEVERITY_LABEL[r.severity] ?? r.severity)}</span><br>
                 <span style="font-size:15px;color:#0B2545;font-weight:600;">${escape(r.title)}</span>
               </td></tr>`,
          )
          .join('')
      : `<tr><td style="padding:8px 0;color:#5B6B7C;">No encontramos riesgos por encima del umbral.</td></tr>`;

  const weakestHtml = weakest
    .map(
      (d) =>
        `<tr>
           <td style="padding:6px 0;font-size:14px;color:#3E4C5B;">${escape(domainName.get(d.domain) ?? d.domain)}</td>
           <td style="padding:6px 0;font-size:14px;color:#0B2545;font-weight:700;text-align:right;">${d.score}/100</td>
         </tr>`,
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F1F4F8;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F1F4F8;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:14px;padding:32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">

        <tr><td>
          <p style="margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#1789FC;font-weight:700;">DiagnostIA</p>
          <h1 style="margin:0 0 20px;font-size:24px;line-height:1.25;color:#0B2545;">Tu diagnóstico está listo</h1>
        </td></tr>

        <tr><td style="padding:20px;background:#F1F4F8;border-radius:12px;border-left:4px solid #1789FC;">
          <p style="margin:0;font-size:34px;font-weight:800;color:#0B2545;line-height:1;">${score.globalScore}<span style="font-size:16px;color:#5B6B7C;">/100</span></p>
          <p style="margin:6px 0 8px;font-size:18px;font-weight:700;color:#0B2545;">${escape(levelName)}</p>
          <p style="margin:0;font-size:14px;color:#3E4C5B;line-height:1.5;">${escape(level?.summary ?? '')}</p>
        </td></tr>

        <tr><td style="padding-top:28px;">
          <h2 style="margin:0 0 10px;font-size:15px;color:#0B2545;">Dónde estás más débil</h2>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${weakestHtml}</table>
        </td></tr>

        <tr><td style="padding-top:28px;">
          <h2 style="margin:0 0 10px;font-size:15px;color:#0B2545;">Tus riesgos principales</h2>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${risksHtml}</table>
        </td></tr>

        <tr><td align="center" style="padding:32px 0 8px;">
          <a href="${escape(reportUrl)}" style="display:inline-block;background:#00D4AA;color:#043027;font-weight:700;font-size:16px;text-decoration:none;padding:14px 28px;border-radius:999px;">Ver mi reporte completo</a>
          <p style="margin:14px 0 0;font-size:13px;color:#5B6B7C;">Con el radar de los siete dominios y tus tres primeros pasos.</p>
        </td></tr>

        <tr><td style="padding-top:24px;border-top:1px solid #E2E8F1;">
          <p style="margin:16px 0 0;font-size:13px;color:#5B6B7C;line-height:1.5;">
            Guarda este correo: el enlace es la única forma de volver a tu reporte.
          </p>
          <p style="margin:16px 0 0;font-size:13px;color:#5B6B7C;line-height:1.5;">
            Fernando Bolívar Buitrago · Consultoría en ciberseguridad<br>
            <a href="https://fernandobolivar.app" style="color:#1789FC;">fernandobolivar.app</a>
          </p>
          <p style="margin:14px 0 0;font-size:11px;color:#9DB0C6;line-height:1.5;">
            Recibes este correo porque solicitaste tu diagnóstico en DiagnostIA y autorizaste
            el tratamiento de tus datos. Si quieres que eliminemos tu información, responde a
            este correo y lo hacemos.
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body></html>`;

  return { subject, text, html };
}
