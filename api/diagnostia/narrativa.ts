import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { generateNarrative } from '../../src/diagnostia/ai/narrative.js';
import { getDiagnosis, saveNarrative } from '../../src/diagnostia/db/repository.js';

/**
 * Genera (o devuelve) la narrativa de un diagnóstico.
 *
 * Se llama después de pintar el reporte, no antes: el usuario ya está viendo
 * su radar y sus riesgos mientras esto ocurre. Si falla, el reporte sigue
 * completo y la página ofrece reintentar solo esta parte.
 *
 * La narrativa se calcula sobre el resultado guardado en la base, no sobre lo
 * que mande el cliente: la IA solo puede redactar sobre datos ya verificados.
 */

const BodySchema = z.object({ id: z.string().uuid() });

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Método no permitido' });
    return;
  }

  const parsed = BodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Identificador de reporte inválido' });
    return;
  }

  try {
    const diagnosis = await getDiagnosis(parsed.data.id);
    if (diagnosis === null) {
      res.status(404).json({ error: 'No encontramos ese diagnóstico' });
      return;
    }

    // Idempotente: volver a pedirla no vuelve a gastar una llamada al modelo.
    if (diagnosis.narrative !== null) {
      res.status(200).json({ narrative: diagnosis.narrative });
      return;
    }

    const narrative = await generateNarrative(diagnosis.score);
    await saveNarrative(diagnosis.id, narrative);
    res.status(201).json({ narrative });
  } catch (error) {
    console.error('[diagnostia] error al generar la narrativa', error);
    res.status(503).json({ error: 'No pudimos redactar la interpretación en este momento' });
  }
}
