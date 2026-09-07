import nodemailer, { type Transporter } from 'nodemailer';
import type { ScoreResult } from '../types.js';
import { buildReportEmail } from './template.js';

/**
 * Envío del reporte por correo, a través del SMTP de Google Workspace.
 *
 * El dominio ya tiene SPF, DKIM y DMARC en cuarentena apuntando a Google, así
 * que enviar desde ahí no requiere tocar el DNS ni arriesgar el correo de la
 * empresa.
 *
 * Degrada con elegancia: si faltan las credenciales o el envío falla, se
 * registra y se sigue. El diagnóstico ya está guardado y el usuario ya está
 * viendo su reporte; un fallo del correo no puede tumbar nada de eso.
 */

const SITE_URL = process.env.SITE_URL ?? 'https://fernandobolivar.app';

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_APP_PASSWORD;
  if (!user || !pass) return null;

  transporter ??= nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  return transporter;
}

export function reportUrlFor(diagnosisId: string): string {
  return `${SITE_URL}/diagnostia/resultado/${diagnosisId}`;
}

export type SendOutcome = 'enviado' | 'sin-credenciales' | 'fallido';

/**
 * Intenta enviar el reporte. Nunca lanza: devuelve qué ocurrió para que quien
 * llama pueda registrarlo sin envolver todo en un try/catch.
 */
export async function sendReportEmail(
  to: string,
  score: ScoreResult,
  diagnosisId: string,
): Promise<SendOutcome> {
  const transport = getTransporter();
  if (transport === null) return 'sin-credenciales';

  const { subject, text, html } = buildReportEmail(score, reportUrlFor(diagnosisId));

  try {
    await transport.sendMail({
      // El remitente debe ser la propia cuenta o un alias configurado en
      // Gmail como "Enviar como"; si no, Google reescribe la cabecera.
      from: process.env.MAIL_FROM ?? `DiagnostIA <${process.env.SMTP_USER}>`,
      replyTo: process.env.MAIL_REPLY_TO ?? process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
    return 'enviado';
  } catch (error) {
    console.error('[diagnostia] no se pudo enviar el reporte por correo', error);
    return 'fallido';
  }
}
