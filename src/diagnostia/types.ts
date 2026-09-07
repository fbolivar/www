/* ══════════════════════════════════════════════════════════════
   DiagnostIA — Tipos del dominio
   Fuente única de verdad. Todo lo demás (banco de preguntas,
   scoring, IA, persistencia) se tipa contra este archivo.
   ══════════════════════════════════════════════════════════════ */

/* ---------- 1. Dominios ---------- */

export const DOMAIN_IDS = [
  'identidad',
  'dispositivos',
  'red',
  'datos',
  'correo',
  'continuidad',
  'personas',
] as const;

export type DomainId = (typeof DOMAIN_IDS)[number];

export interface Domain {
  readonly id: DomainId;
  /** Nombre visible en progreso y radar. Corto: cabe en el eje del radar. */
  readonly name: string;
  /** Una línea que explica al usuario qué se le va a preguntar. */
  readonly intro: string;
}

/* ---------- 2. Niveles de madurez ---------- */

export const LEVEL_IDS = ['critico', 'vulnerable', 'en_desarrollo', 'maduro'] as const;

export type LevelId = (typeof LEVEL_IDS)[number];

export interface LevelDefinition {
  readonly id: LevelId;
  readonly name: string;
  /** Puntaje mínimo inclusivo que otorga este nivel (0-100). */
  readonly min: number;
  /** Lectura de negocio del nivel, en una frase. */
  readonly summary: string;
}

/* ---------- 3. Severidad de riesgos ---------- */

export const SEVERITY_IDS = ['critica', 'alta', 'media', 'baja'] as const;

export type SeverityId = (typeof SEVERITY_IDS)[number];

/* ---------- 4. Banco de preguntas ---------- */

/**
 * Peso normalizado de una opción: 0 = máxima exposición, 1 = práctica
 * de gestión continua. Los valores intermedios son la escalera de madurez.
 */
export type OptionWeight = 0 | 0.1 | 0.33 | 0.67 | 1;

export interface QuestionOption {
  readonly id: string;
  /** Describe una situación reconocible, nunca una configuración. */
  readonly label: string;
  readonly weight: OptionWeight;
  /** "No sé": cuenta como exposición y se señala distinto en el reporte. */
  readonly unknown?: true;
}

/**
 * Regla de ramificación: la pregunta se muestra solo si la respuesta a
 * `questionId` está entre `optionIds`. Varias reglas se evalúan en AND.
 */
export interface ShowIfRule {
  readonly questionId: string;
  readonly optionIds: readonly string[];
}

/**
 * Riesgo que se activa cuando la opción elegida queda por debajo de
 * `threshold`. Es contenido: el motor solo decide si aplica y con qué
 * severidad, nunca redacta.
 */
export interface QuestionRisk {
  readonly title: string;
  /** Por qué le importa al negocio, en lenguaje de dueño de PYME. */
  readonly impact: string;
  /** Peso máximo (inclusive) que dispara el riesgo. Por defecto 0.33. */
  readonly threshold?: OptionWeight;
}

export interface Question {
  readonly id: string;
  readonly domain: DomainId;
  /** Pregunta situacional. */
  readonly text: string;
  /** Subtítulo educativo de una línea: define el término y da una salida. */
  readonly help: string;
  /** Escalera de madurez, de más expuesto a más controlado. */
  readonly options: readonly QuestionOption[];
  /** Importancia relativa dentro del dominio. Por defecto 1. */
  readonly weight?: number;
  /**
   * `false` en preguntas de contexto que solo sirven para ramificar
   * (tamaño del equipo, dónde viven los sistemas). No suman al puntaje:
   * describen la operación, no su madurez.
   */
  readonly scored?: false;
  readonly showIf?: readonly ShowIfRule[];
  readonly risk?: QuestionRisk;
}

/* ---------- 5. Respuestas ---------- */

/** Mapa preguntaId → opciónId. Es lo que se persiste como `answers`. */
export type AnswerMap = Readonly<Record<string, string>>;

export interface Answer {
  readonly questionId: string;
  readonly optionId: string;
}

/* ---------- 6. Resultado del scoring ---------- */

export interface DomainScore {
  readonly domain: DomainId;
  /** 0-100, entero. */
  readonly score: number;
  readonly level: LevelId;
  /** Preguntas que aplicaron tras la ramificación. */
  readonly answered: number;
  /** Cuántas se respondieron "No sé": mide ceguera, no solo exposición. */
  readonly unknowns: number;
}

export interface Risk {
  readonly questionId: string;
  readonly domain: DomainId;
  readonly title: string;
  readonly impact: string;
  readonly severity: SeverityId;
  /** Peso de la opción elegida. Ordena el top 5 de forma determinística. */
  readonly weight: number;
}

export interface ScoreResult {
  /** 0-100, entero. Promedio ponderado de los dominios aplicables. */
  readonly globalScore: number;
  readonly globalLevel: LevelId;
  readonly domainScores: readonly DomainScore[];
  /** Ya ordenados y recortados a 5 por el motor. */
  readonly topRisks: readonly Risk[];
}

/* ---------- 7. Narrativa (IA) ---------- */

export interface NarrativeStep {
  readonly title: string;
  readonly detail: string;
}

export interface Narrative {
  /** Qué significa el resultado, 2-3 frases. */
  readonly summary: string;
  /** Por qué importa para este negocio, 2-3 frases. */
  readonly why: string;
  /** Exactamente 3 primeros pasos concretos. */
  readonly steps: readonly NarrativeStep[];
}

/* ---------- 8. Persistencia ---------- */

export interface Lead {
  readonly id: string;
  readonly email: string;
  readonly createdAt: string;
  readonly source: string;
}

export interface DiagnosisResult {
  readonly id: string;
  readonly leadId: string;
  readonly answers: AnswerMap;
  readonly score: ScoreResult;
  readonly globalLevel: LevelId;
  /** null cuando la generación falló: el reporte se renderiza igual. */
  readonly narrative: Narrative | null;
  readonly createdAt: string;
}
