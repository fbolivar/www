import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import type { Narrative, ScoreResult } from '../types.js';
import { DOMAINS, LEVELS } from '../data/config.js';

/**
 * La IA interpreta y redacta; nunca calcula.
 *
 * Recibe el resultado del motor ya cerrado y lo traduce a lenguaje de dueño de
 * PYME. Si esta llamada falla, el reporte se renderiza igual con los datos del
 * scoring: la narrativa es una mejora, no un requisito.
 */

const NarrativeSchema = z.object({
  summary: z
    .string()
    .describe('Qué significa este resultado para la empresa, en 2 o 3 frases.'),
  why: z
    .string()
    .describe('Por qué importa, en términos de operación y dinero. 2 o 3 frases.'),
  steps: z
    .array(
      z.object({
        title: z.string().describe('El paso, en una frase imperativa y concreta.'),
        detail: z.string().describe('Cómo darlo y qué cambia al darlo. 2 frases.'),
      }),
    )
    .length(3)
    .describe('Exactamente 3 primeros pasos, ordenados por lo que conviene hacer antes.'),
});

const SYSTEM_PROMPT = `Eres un consultor senior en ciberseguridad que le explica a un dueño de PYME colombiana el resultado de su autodiagnóstico.

Cómo escribes:
- Español latinoamericano de Colombia, tratando al lector de "tú".
- Lenguaje de negocio. Si usas un término técnico, lo explicas en la misma frase.
- Concreto y sobrio. Sin alarmismo, sin catástrofes hipotéticas y sin adjetivos de venta.
- Hablas de la operación, el dinero y la responsabilidad legal, no de tecnología por la tecnología.

Qué no haces:
- No inventas hallazgos: solo puedes referirte a lo que aparece en los datos que recibes.
- No recalculas ni discutes el puntaje: viene de un motor determinístico y es correcto.
- No recomiendas productos, marcas ni proveedores.
- No prometes cumplimiento ni certificación de ninguna norma.
- No mencionas servicios de consultoría: el reporte tiene su propio cierre y no es tu tarea.`;

function buildPrompt(score: ScoreResult): string {
  const level = LEVELS.find((l) => l.id === score.globalLevel);
  const domainName = new Map(DOMAINS.map((d) => [d.id, d.name]));

  const domains = score.domainScores
    .slice()
    .sort((a, b) => a.score - b.score)
    .map((d) => {
      const unknowns = d.unknowns > 0 ? `, ${d.unknowns} respondidas "no sé"` : '';
      return `- ${domainName.get(d.domain) ?? d.domain}: ${d.score}/100 (${d.answered} preguntas${unknowns})`;
    })
    .join('\n');

  const risks =
    score.topRisks.length > 0
      ? score.topRisks
          .map((r, i) => `${i + 1}. [${r.severity}] ${r.title} — ${r.impact}`)
          .join('\n')
      : '(El motor no identificó riesgos por encima del umbral.)';

  return `Resultado del diagnóstico de esta empresa:

PUNTAJE GLOBAL: ${score.globalScore}/100 — nivel "${level?.name ?? score.globalLevel}"
Definición del nivel: ${level?.summary ?? ''}

PUNTAJE POR DOMINIO (de más débil a más fuerte):
${domains}

RIESGOS PRIORIZADOS QUE DETECTÓ EL MOTOR:
${risks}

Escribe la interpretación de este resultado:
- "summary": qué significa este resultado para su empresa.
- "why": por qué le importa a su operación y a su bolsillo.
- "steps": los 3 primeros pasos, en orden. Deben atacar los riesgos y dominios más débiles de la lista de arriba, ser realizables por una PYME sin equipo de seguridad, y estar redactados de forma que el lunes por la mañana sepa qué hacer.`;
}

export async function generateNarrative(score: ScoreResult): Promise<Narrative> {
  const client = new Anthropic();

  const response = await client.messages.parse({
    model: 'claude-opus-5',
    max_tokens: 4000,
    system: SYSTEM_PROMPT,
    output_config: { format: zodOutputFormat(NarrativeSchema) },
    messages: [{ role: 'user', content: buildPrompt(score) }],
  });

  const parsed = response.parsed_output;
  if (parsed === null || parsed === undefined) {
    throw new Error('La narrativa no cumplió el esquema esperado');
  }

  return parsed satisfies Narrative;
}
