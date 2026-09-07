import type { AnswerMap } from '../types.js';
import { prunedAnswers } from '../scoring/index.js';

/**
 * Estado del cuestionario, persistido en sessionStorage.
 *
 * Recargar a mitad del cuestionario no puede costarle al usuario 15 minutos
 * de trabajo. Se usa sessionStorage y no localStorage a propósito: las
 * respuestas describen las debilidades de una empresa y no tienen por qué
 * sobrevivir al cierre de la pestaña.
 */
export interface QuestionnaireState {
  readonly answers: AnswerMap;
  readonly pageIndex: number;
}

const STORAGE_KEY = 'diagnostia:cuestionario';

type Listener = (state: QuestionnaireState) => void;

function readStored(): QuestionnaireState {
  const empty: QuestionnaireState = { answers: {}, pageIndex: 0 };
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw === null) return empty;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return empty;

    const { answers, pageIndex } = parsed as Partial<QuestionnaireState>;
    if (typeof answers !== 'object' || answers === null) return empty;

    // Solo strings: cualquier otra cosa en el almacenamiento es basura o
    // manipulación, y no debe llegar al motor.
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(answers)) {
      if (typeof value === 'string') clean[key] = value;
    }
    return {
      answers: prunedAnswers(clean),
      pageIndex: typeof pageIndex === 'number' && pageIndex >= 0 ? Math.floor(pageIndex) : 0,
    };
  } catch {
    // Modo privado, cuota llena o JSON corrupto: se empieza de cero.
    return empty;
  }
}

export function createStore() {
  let state = readStored();
  const listeners = new Set<Listener>();

  function persist(): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Sin almacenamiento el cuestionario sigue funcionando en memoria.
    }
  }

  function set(next: QuestionnaireState): void {
    state = next;
    persist();
    for (const listener of listeners) listener(state);
  }

  return {
    get(): QuestionnaireState {
      return state;
    },

    subscribe(listener: Listener): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    answer(questionId: string, optionId: string): void {
      // Al cambiar una respuesta pueden caer ramas completas: se descartan
      // aquí para que nunca puntúe una respuesta que ya no aplica.
      const answers = prunedAnswers({ ...state.answers, [questionId]: optionId });
      set({ ...state, answers });
    },

    goTo(pageIndex: number): void {
      set({ ...state, pageIndex: Math.max(0, pageIndex) });
    },

    reset(): void {
      set({ answers: {}, pageIndex: 0 });
    },
  };
}

export type Store = ReturnType<typeof createStore>;
