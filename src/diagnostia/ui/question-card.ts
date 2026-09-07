import type { AnswerMap, Question } from '../types.js';
import { el } from './dom.js';

/**
 * Una pregunta: enunciado situacional, subtítulo educativo y la escalera de
 * opciones. Las opciones se pintan en el orden del banco (de más expuesto a
 * más controlado) y nunca muestran su peso: el usuario responde sobre su
 * realidad, no sobre el puntaje.
 */
export function questionCard(
  question: Question,
  answers: AnswerMap,
  onAnswer: (questionId: string, optionId: string) => void,
): HTMLElement {
  const chosen = answers[question.id];
  const helpId = `${question.id}-ayuda`;

  const options = question.options.map((option) => {
    const input = el('input', {
      type: 'radio',
      name: question.id,
      value: option.id,
      id: `${question.id}-${option.id}`,
      class: 'q-radio',
      checked: chosen === option.id,
    });
    input.addEventListener('change', () => onAnswer(question.id, option.id));

    return el(
      'label',
      {
        class: option.unknown ? 'q-option q-option--unknown' : 'q-option',
        for: `${question.id}-${option.id}`,
      },
      [input, el('span', { class: 'q-option-text' }, [option.label])],
    );
  });

  return el('fieldset', { class: 'q-card', 'aria-describedby': helpId }, [
    el('legend', { class: 'q-text' }, [question.text]),
    el('p', { class: 'q-help', id: helpId }, [question.help]),
    el('div', { class: 'q-options' }, options),
  ]);
}
