import type { AnswerMap, Domain, Question } from '../types.js';
import { DOMAINS } from '../data/config.js';
import { applicableQuestions } from '../scoring/index.js';

/** Cuántas preguntas caben en una pantalla sin abrumar. */
const QUESTIONS_PER_PAGE = 3;

export interface Page {
  readonly domain: Domain;
  readonly questions: readonly Question[];
  /** Posición de la primera pregunta de la página entre las visibles (1-based). */
  readonly firstQuestionNumber: number;
}

const DOMAIN_BY_ID = new Map(DOMAINS.map((d) => [d.id, d]));

/**
 * Reparte las preguntas visibles en pantallas cortas, sin mezclar dominios.
 *
 * Se recalcula en cada render porque la ramificación cambia qué se ve: si
 * alguien vuelve atrás y dice que no tiene servidores, la pregunta por el
 * mantenimiento del servidor desaparece de las páginas siguientes.
 */
export function buildPages(answers: AnswerMap): readonly Page[] {
  const visible = applicableQuestions(answers);
  const pages: Page[] = [];

  let index = 0;
  while (index < visible.length) {
    const first = visible[index]!;
    const domain = DOMAIN_BY_ID.get(first.domain);
    if (domain === undefined) {
      index += 1;
      continue;
    }

    const questions: Question[] = [];
    while (
      index < visible.length &&
      questions.length < QUESTIONS_PER_PAGE &&
      visible[index]!.domain === domain.id
    ) {
      questions.push(visible[index]!);
      index += 1;
    }

    pages.push({
      domain,
      questions,
      firstQuestionNumber: index - questions.length + 1,
    });
  }

  return pages;
}

export function totalVisibleQuestions(answers: AnswerMap): number {
  return applicableQuestions(answers).length;
}

/** ¿Están respondidas todas las preguntas de esta página? */
export function isPageComplete(page: Page, answers: AnswerMap): boolean {
  return page.questions.every((q) => answers[q.id] !== undefined);
}

/** Preguntas visibles que siguen sin responder, en orden de banco. */
export function pendingQuestions(answers: AnswerMap): readonly Question[] {
  return applicableQuestions(answers).filter((q) => answers[q.id] === undefined);
}
