import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { calculateScores, prunedAnswers } from '../../src/diagnostia/scoring/index.js';
import { QUESTIONS_BY_ID } from '../../src/diagnostia/data/questions.js';
import { saveDiagnosis, saveLead } from '../../src/diagnostia/db/repository.js';
import { sendReportEmail } from '../../src/diagnostia/email/sender.js';

/**
 * Cierra el cuestionario: valida, puntúa en el servidor, guarda y devuelve el
 * identificador del reporte.
 *
 * El puntaje NO viaja desde el navegador. El cliente manda respuestas; el
 * servidor las vuelve a puntuar con el mismo motor determinístico. Así el
 * diagnóstico guardado no depende de lo que alguien edite en la consola.
 */

const BodySchema = z.object({
  email: z.string().trim().min(5).max(254).email(),
  consent: z.literal(true),
  answers: z.record(z.string().max(64), z.string().max(64)),
});

/** Descarta respuestas que no correspondan a una pregunta y opción reales. */
function sanitizeAnswers(raw: Record<string, string>): Record<string, string> {
  const clean: Record<string, string> = {};
  for (const [questionId, optionId] of Object.entries(raw)) {
    const question = QUESTIONS_BY_ID.get(questionId);
    if (question === undefined) continue;
    if (!question.options.some((o) => o.id === optionId)) continue;
    clean[questionId] = optionId;
  }
  return clean;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Método no permitido' });
    return;
  }

  const parsed = BodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Revisa el correo y la autorización de tratamiento de datos' });
    return;
  }

  // La ramificación se aplica de nuevo aquí: nunca se guarda una respuesta a
  // una pregunta que, según las demás, no se le hizo a esta empresa.
  const answers = prunedAnswers(sanitizeAnswers(parsed.data.answers));
  if (Object.keys(answers).length === 0) {
    res.status(400).json({ error: 'No recibimos respuestas válidas' });
    return;
  }

  try {
    const score = calculateScores(answers);
    const leadId = await saveLead(parsed.data.email);
    const id = await saveDiagnosis(leadId, answers, score);

    // El correo es un extra: el diagnóstico ya está guardado y el usuario va a
    // ver su reporte igual. Se espera al envío para saber si salió, pero un
    // fallo aquí no puede convertir un diagnóstico guardado en un error.
    const email = await sendReportEmail(parsed.data.email, score, id);
    if (email !== 'enviado') {
      console.warn(`[diagnostia] reporte ${id} guardado pero el correo no salió: ${email}`);
    }

    res.status(201).json({ id, emailSent: email === 'enviado' });
  } catch (error) {
    // El detalle va al log del servidor; al usuario solo lo accionable.
    console.error('[diagnostia] error al guardar el diagnóstico', error);
    res.status(500).json({ error: 'No pudimos guardar tu diagnóstico. Inténtalo de nuevo.' });
  }
}
