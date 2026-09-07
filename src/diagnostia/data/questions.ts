import type { Question } from '../types.js';
import { DOMAINS } from './config.js';
import { IDENTIDAD } from './domains/identidad.js';
import { DISPOSITIVOS } from './domains/dispositivos.js';
import { RED } from './domains/red.js';
import { DATOS } from './domains/datos.js';
import { CORREO } from './domains/correo.js';
import { CONTINUIDAD } from './domains/continuidad.js';
import { PERSONAS } from './domains/personas.js';

/**
 * Banco completo, en el orden en que se presenta el cuestionario.
 * Editar una pregunta se hace en su archivo de dominio; nada de esto
 * debería obligar a tocar un componente.
 */
export const QUESTIONS: readonly Question[] = [
  ...IDENTIDAD,
  ...DISPOSITIVOS,
  ...RED,
  ...DATOS,
  ...CORREO,
  ...CONTINUIDAD,
  ...PERSONAS,
];

export const QUESTIONS_BY_ID: ReadonlyMap<string, Question> = new Map(
  QUESTIONS.map((q) => [q.id, q]),
);

export function questionsOfDomain(domain: Question['domain']): readonly Question[] {
  return QUESTIONS.filter((q) => q.domain === domain);
}

/* ---------- Integridad del banco ---------- */

/** Dominios donde "No sé" es obligatorio: no saber es exposición. */
const UNKNOWN_REQUIRED = new Set(['red', 'dispositivos', 'datos']);

/**
 * Excepciones dentro de esos dominios. Son preguntas sobre decisiones de
 * negocio que el dueño conoce por definición, no sobre configuraciones
 * técnicas: ofrecer "No sé" ahí invita a esquivar la pregunta y ensucia
 * el diagnóstico. Cada excepción se justifica o no entra.
 */
const UNKNOWN_EXEMPT = new Set([
  // El dueño sabe si su gente trabaja con equipos propios.
  'dis-personales',
  // Qué datos de personas guarda su empresa es una decisión suya.
  'dat-personales',
  // Quién puede abrir la información sensible lo definió él mismo.
  'dat-acceso',
  // Cómo salen los archivos de la empresa es una práctica que observa a diario.
  'dat-compartir',
]);

/**
 * Valida la consistencia estructural del banco. Se ejecuta en los tests y
 * en desarrollo: un banco inconsistente produce diagnósticos inconsistentes,
 * y eso es exactamente lo que no puede pasar.
 */
export function validateQuestionBank(questions: readonly Question[] = QUESTIONS): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const domainIds = new Set<string>(DOMAINS.map((d) => d.id));

  for (const q of questions) {
    if (ids.has(q.id)) errors.push(`Pregunta duplicada: ${q.id}`);
    ids.add(q.id);

    if (!domainIds.has(q.domain)) errors.push(`${q.id}: dominio desconocido "${q.domain}"`);

    const optionIds = new Set<string>();
    for (const o of q.options) {
      if (optionIds.has(o.id)) errors.push(`${q.id}: opción duplicada "${o.id}"`);
      optionIds.add(o.id);
    }

    const scored = q.scored !== false;
    if (scored) {
      const ladder = q.options.filter((o) => !o.unknown).map((o) => o.weight);
      if (ladder.length !== 4) {
        errors.push(`${q.id}: la escalera debe tener 4 niveles, tiene ${ladder.length}`);
      }
      const ordered = ladder.every((w, i) => i === 0 || w > ladder[i - 1]!);
      if (!ordered) errors.push(`${q.id}: la escalera no va de menor a mayor madurez`);

      const unknowns = q.options.filter((o) => o.unknown);
      if (unknowns.length > 1) errors.push(`${q.id}: más de una opción "No sé"`);
      if (UNKNOWN_REQUIRED.has(q.domain) && unknowns.length === 0 && !UNKNOWN_EXEMPT.has(q.id)) {
        errors.push(`${q.id}: el dominio "${q.domain}" exige opción "No sé"`);
      }
    }

    for (const rule of q.showIf ?? []) {
      const parent = questions.find((p) => p.id === rule.questionId);
      if (!parent) {
        errors.push(`${q.id}: showIf apunta a "${rule.questionId}", que no existe`);
        continue;
      }
      if (questions.indexOf(parent) > questions.indexOf(q)) {
        errors.push(`${q.id}: depende de "${parent.id}", que se pregunta después`);
      }
      for (const optionId of rule.optionIds) {
        if (!parent.options.some((o) => o.id === optionId)) {
          errors.push(`${q.id}: showIf usa la opción "${optionId}", ausente en ${parent.id}`);
        }
      }
    }
  }

  return errors;
}
