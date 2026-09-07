import type { AnswerMap, Question } from '../types.js';
import { QUESTIONS, QUESTIONS_BY_ID } from '../data/questions.js';

/**
 * ¿Se le debe mostrar esta pregunta a alguien que ha respondido `answers`?
 *
 * Una pregunta aplica cuando todas sus reglas `showIf` se cumplen y, además,
 * la pregunta de la que depende también aplica. Esa transitividad importa:
 * si mañana una condicional cuelga de otra condicional, la rama entera
 * desaparece junta en vez de dejar preguntas huérfanas visibles.
 */
export function isApplicable(
  question: Question,
  answers: AnswerMap,
  seen: ReadonlySet<string> = new Set(),
): boolean {
  const rules = question.showIf;
  if (!rules) return true;

  // Un ciclo en los datos no puede colgar el cuestionario.
  if (seen.has(question.id)) return false;
  const chain = new Set(seen).add(question.id);

  return rules.every((rule) => {
    const chosen = answers[rule.questionId];
    if (chosen === undefined || !rule.optionIds.includes(chosen)) return false;

    const parent = QUESTIONS_BY_ID.get(rule.questionId);
    return parent === undefined || isApplicable(parent, answers, chain);
  });
}

/** Preguntas que aplican, en el orden del banco. */
export function applicableQuestions(
  answers: AnswerMap,
  questions: readonly Question[] = QUESTIONS,
): readonly Question[] {
  return questions.filter((q) => isApplicable(q, answers));
}

/**
 * Respuestas que dejaron de aplicar tras cambiar una respuesta anterior.
 * El cuestionario las descarta al retroceder: una respuesta huérfana no
 * debe puntuar ni viajar a la base de datos.
 */
export function prunedAnswers(answers: AnswerMap): AnswerMap {
  const visible = new Set(applicableQuestions(answers).map((q) => q.id));
  const result: Record<string, string> = {};
  for (const [questionId, optionId] of Object.entries(answers)) {
    if (visible.has(questionId)) result[questionId] = optionId;
  }
  return result;
}
