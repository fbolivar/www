import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { getDiagnosis } from '../../src/diagnostia/db/repository.js';

/**
 * Entrega un diagnóstico por su identificador.
 *
 * El id es un UUID v4 no adivinable: es la única credencial del reporte, así
 * que la respuesta nunca incluye el correo del lead. Quien tenga el enlace ve
 * su diagnóstico, no la identidad de quien lo hizo.
 */

const IdSchema = z.string().uuid();

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Método no permitido' });
    return;
  }

  const parsed = IdSchema.safeParse(req.query.id);
  if (!parsed.success) {
    res.status(400).json({ error: 'Identificador de reporte inválido' });
    return;
  }

  try {
    const diagnosis = await getDiagnosis(parsed.data);
    if (diagnosis === null) {
      res.status(404).json({ error: 'No encontramos ese diagnóstico' });
      return;
    }

    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).json({
      id: diagnosis.id,
      score: diagnosis.score,
      narrative: diagnosis.narrative,
      createdAt: diagnosis.createdAt,
    });
  } catch (error) {
    console.error('[diagnostia] error al leer el diagnóstico', error);
    res.status(500).json({ error: 'No pudimos recuperar tu diagnóstico' });
  }
}
