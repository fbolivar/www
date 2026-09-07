import type {
  AnswerMap,
  DomainId,
  DomainScore,
  LevelId,
  Question,
  QuestionOption,
  Risk,
  ScoreResult,
  SeverityId,
} from '../types.js';
import { DOMAINS, LEVELS, TOP_RISKS_COUNT } from '../data/config.js';
import { QUESTIONS } from '../data/questions.js';
import { applicableQuestions } from './applicability.js';

export { isApplicable, applicableQuestions, prunedAnswers } from './applicability.js';

/** Peso por defecto de una pregunta dentro de su dominio. */
const DEFAULT_QUESTION_WEIGHT = 1;

/** Un riesgo se dispara si la opción elegida no supera este peso. */
const DEFAULT_RISK_THRESHOLD = 0.33;

/**
 * Cortes de severidad sobre la exposición de un riesgo, calculada como
 * `(1 - peso de la opción) × peso de la pregunta`. Combina qué tan mal está
 * la respuesta con cuánto importa la pregunta: no responder nada sobre
 * respaldos (peso 2) pesa más que no responder nada sobre retención (peso 1).
 */
const SEVERITY_CUTS: readonly (readonly [number, SeverityId])[] = [
  [1.25, 'critica'],
  [0.9, 'alta'],
  [0.55, 'media'],
];

export function levelFor(score: number): LevelId {
  for (const level of LEVELS) {
    if (score >= level.min) return level.id;
  }
  // LEVELS siempre termina en min: 0; esto solo protege de una edición futura.
  return 'critico';
}

function severityFor(exposure: number): SeverityId {
  for (const [min, severity] of SEVERITY_CUTS) {
    if (exposure >= min) return severity;
  }
  return 'baja';
}

function optionOf(question: Question, optionId: string | undefined): QuestionOption | undefined {
  if (optionId === undefined) return undefined;
  return question.options.find((o) => o.id === optionId);
}

/**
 * Motor determinístico: mismas respuestas, mismo resultado, siempre.
 * Función pura, sin fechas, sin azar y sin red. La IA no participa aquí.
 *
 * Las preguntas de contexto (`scored: false`) no puntúan: describen la
 * operación, no su madurez. Las preguntas que no aplican tras la
 * ramificación tampoco entran en el denominador, de modo que una empresa
 * sin servidores no queda penalizada por no mantener un servidor.
 */
export function calculateScores(
  answers: AnswerMap,
  questions: readonly Question[] = QUESTIONS,
): ScoreResult {
  const visible = applicableQuestions(answers, questions);

  const accumulator = new Map<DomainId, { points: number; weight: number; unknowns: number; answered: number }>();
  for (const domain of DOMAINS) {
    accumulator.set(domain.id, { points: 0, weight: 0, unknowns: 0, answered: 0 });
  }

  const risks: Risk[] = [];
  /** Exposición por riesgo: ordena el top 5 sin recalcular nada. */
  const exposureOf = new Map<string, number>();

  for (const question of visible) {
    if (question.scored === false) continue;

    const bucket = accumulator.get(question.domain);
    if (bucket === undefined) continue; // dominio desconocido: lo caza el validador del banco

    const option = optionOf(question, answers[question.id]);
    if (option === undefined) continue; // sin responder: no suma ni resta

    const questionWeight = question.weight ?? DEFAULT_QUESTION_WEIGHT;

    bucket.points += option.weight * questionWeight;
    bucket.weight += questionWeight;
    bucket.answered += 1;
    if (option.unknown) bucket.unknowns += 1;

    const risk = question.risk;
    if (risk !== undefined && option.weight <= (risk.threshold ?? DEFAULT_RISK_THRESHOLD)) {
      const exposure = (1 - option.weight) * questionWeight;
      exposureOf.set(question.id, exposure);
      risks.push({
        questionId: question.id,
        domain: question.domain,
        title: risk.title,
        impact: risk.impact,
        severity: severityFor(exposure),
        weight: option.weight,
      });
    }
  }

  const domainScores: DomainScore[] = DOMAINS.map((domain) => {
    const bucket = accumulator.get(domain.id)!;
    const score = bucket.weight > 0 ? Math.round((bucket.points / bucket.weight) * 100) : 0;
    return {
      domain: domain.id,
      score,
      level: levelFor(score),
      answered: bucket.answered,
      unknowns: bucket.unknowns,
    };
  });

  // Cada dominio pesa igual en el global: es lo que muestra el radar y lo
  // que se puede explicar sin abrir el motor. Un dominio sin preguntas
  // aplicables queda fuera del promedio en vez de arrastrarlo a cero.
  const scored = domainScores.filter((d) => d.answered > 0);
  const globalScore =
    scored.length > 0
      ? Math.round(scored.reduce((sum, d) => sum + d.score, 0) / scored.length)
      : 0;

  const domainOrder = new Map(DOMAINS.map((d, i) => [d.id, i]));
  const questionOrder = new Map(questions.map((q, i) => [q.id, i]));

  // Ordena por exposición, que ya combina qué tan mal está la respuesta con
  // cuánto importa la pregunta; la severidad se deriva de ese mismo número,
  // así que ordenar por exposición ordena también por severidad. Los empates
  // se rompen por orden de dominio y de banco: nunca por azar.
  const topRisks = risks
    .slice()
    .sort((a, b) => {
      const exposureDiff = (exposureOf.get(b.questionId) ?? 0) - (exposureOf.get(a.questionId) ?? 0);
      if (exposureDiff !== 0) return exposureDiff;
      const domainDiff = (domainOrder.get(a.domain) ?? 0) - (domainOrder.get(b.domain) ?? 0);
      if (domainDiff !== 0) return domainDiff;
      return (questionOrder.get(a.questionId) ?? 0) - (questionOrder.get(b.questionId) ?? 0);
    })
    .slice(0, TOP_RISKS_COUNT);

  return { globalScore, globalLevel: levelFor(globalScore), domainScores, topRisks };
}
