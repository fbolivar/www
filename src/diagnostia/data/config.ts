import type { Domain, LevelDefinition } from '../types.js';

/* Orden canónico: define el orden del cuestionario y los ejes del radar. */
export const DOMAINS: readonly Domain[] = [
  {
    id: 'identidad',
    name: 'Identidad y accesos',
    intro: 'Quién entra a los sistemas de tu empresa y con qué llaves.',
  },
  {
    id: 'dispositivos',
    name: 'Dispositivos',
    intro: 'Los computadores y celulares con los que trabaja tu gente.',
  },
  {
    id: 'red',
    name: 'Red y perímetro',
    intro: 'Por dónde entra y sale la información de tu oficina.',
  },
  {
    id: 'datos',
    name: 'Datos y respaldos',
    intro: 'Tu información: dónde está, quién la ve y si podrías recuperarla.',
  },
  {
    id: 'correo',
    name: 'Correo y fraude',
    intro: 'El canal por donde entra la mayoría de los ataques a una PYME.',
  },
  {
    id: 'continuidad',
    name: 'Continuidad e incidentes',
    intro: 'Qué pasaría el día que algo salga mal.',
  },
  {
    id: 'personas',
    name: 'Personas y cultura',
    intro: 'Lo que tu equipo sabe, hace y se atreve a contar.',
  },
];

/**
 * Umbrales de nivel. Ordenados de mayor a menor: el motor toma el primero
 * cuyo `min` alcanza el puntaje.
 *
 * Están alineados con la escalera de madurez de las preguntas: responder
 * siempre el primer peldaño da 0, el segundo 33, el tercero 67 y el cuarto
 * 100. Cada umbral cae justo debajo de su peldaño, de modo que un puntaje
 * se puede explicar sin recurrir al motor: "contestaste sobre todo el
 * segundo nivel" equivale a "vulnerable".
 */
export const LEVELS: readonly LevelDefinition[] = [
  {
    id: 'maduro',
    name: 'Maduro',
    min: 75,
    summary:
      'La seguridad está gestionada, no improvisada. Quedan brechas puntuales que conviene cerrar antes de que se vuelvan costumbre.',
  },
  {
    id: 'en_desarrollo',
    name: 'En desarrollo',
    min: 50,
    summary:
      'Hay buenas prácticas funcionando, pero dependen de personas y no de procesos. Formalizarlas es lo que hace la diferencia.',
  },
  {
    id: 'vulnerable',
    name: 'Vulnerable',
    min: 25,
    summary:
      'Existen protecciones básicas, aunque insuficientes frente a los ataques que hoy afectan a empresas de tu tamaño.',
  },
  {
    id: 'critico',
    name: 'Crítico',
    min: 0,
    summary:
      'La empresa está expuesta a incidentes que pueden detener la operación o comprometer información de clientes. Requiere acción inmediata.',
  },
];

/** Cuántos riesgos muestra el reporte. */
export const TOP_RISKS_COUNT = 5;
