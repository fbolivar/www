import { describe, expect, it } from 'vitest';
import type { AnswerMap, Question } from '../types.js';
import { DOMAINS } from '../data/config.js';
import { QUESTIONS, validateQuestionBank } from '../data/questions.js';
import { TEST_PROFILES } from '../data/profiles.js';
import { applicableQuestions, calculateScores, levelFor, prunedAnswers } from './index.js';

/** Responde todas las preguntas visibles con la opción del peldaño `rung`. */
function answerEveryQuestion(rung: number): AnswerMap {
  const answers: Record<string, string> = {};
  // Varias pasadas: al responder una pregunta se abren sus condicionales.
  for (let pass = 0; pass < 5; pass++) {
    for (const q of applicableQuestions(answers)) {
      if (answers[q.id] !== undefined) continue;
      const ladder = q.options.filter((o) => !o.unknown);
      answers[q.id] = (ladder[rung] ?? ladder[ladder.length - 1]!).id;
    }
  }
  return answers;
}

describe('banco de preguntas', () => {
  it('es estructuralmente íntegro', () => {
    expect(validateQuestionBank()).toEqual([]);
  });

  it('cubre los siete dominios', () => {
    for (const domain of DOMAINS) {
      const scored = QUESTIONS.filter((q) => q.domain === domain.id && q.scored !== false);
      expect(scored.length, `dominio ${domain.id}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('ramificación', () => {
  it('oculta las condicionales mientras no se responda la pregunta madre', () => {
    const visible = applicableQuestions({});
    expect(visible.some((q) => q.id === 'dis-servidor-mantenimiento')).toBe(false);
    expect(visible.some((q) => q.id === 'dis-servidores')).toBe(true);
  });

  it('no pregunta por el servidor a quien no tiene servidores', () => {
    const enLaNube = applicableQuestions({ 'dis-servidores': 'nube' });
    expect(enLaNube.some((q) => q.id === 'dis-servidor-mantenimiento')).toBe(false);

    const conServidor = applicableQuestions({ 'dis-servidores': 'servidor' });
    expect(conServidor.some((q) => q.id === 'dis-servidor-mantenimiento')).toBe(true);
  });

  it('no pregunta por restaurar copias a quien no tiene copias', () => {
    const sinCopias = applicableQuestions({ 'dat-respaldos': 'ninguno' });
    expect(sinCopias.some((q) => q.id === 'dat-restauracion')).toBe(false);
    expect(sinCopias.some((q) => q.id === 'dat-fuera')).toBe(false);
  });

  it('descarta las respuestas que dejaron de aplicar al cambiar de opinión', () => {
    const antes: AnswerMap = { 'dat-respaldos': 'manual', 'dat-restauracion': 'nunca' };
    const despues = prunedAnswers({ ...antes, 'dat-respaldos': 'ninguno' });
    expect(despues['dat-restauracion']).toBeUndefined();
    expect(despues['dat-respaldos']).toBe('ninguno');
  });
});

describe('motor de scoring', () => {
  it('es determinístico: mismas respuestas, mismo resultado', () => {
    const answers = TEST_PROFILES[0]!.answers;
    expect(calculateScores(answers)).toEqual(calculateScores(answers));
  });

  it('no depende del orden en que se respondieron las preguntas', () => {
    const answers = TEST_PROFILES[1]!.answers;
    const invertidas = Object.fromEntries(Object.entries(answers).reverse());
    expect(calculateScores(invertidas).globalScore).toBe(calculateScores(answers).globalScore);
  });

  it('mapea los peldaños de la escalera a 0, 33, 67 y 100', () => {
    expect(calculateScores(answerEveryQuestion(0)).globalScore).toBe(0);
    expect(calculateScores(answerEveryQuestion(3)).globalScore).toBe(100);

    const segundo = calculateScores(answerEveryQuestion(1)).globalScore;
    const tercero = calculateScores(answerEveryQuestion(2)).globalScore;
    expect(segundo).toBeGreaterThanOrEqual(32);
    expect(segundo).toBeLessThanOrEqual(34);
    expect(tercero).toBeGreaterThanOrEqual(66);
    expect(tercero).toBeLessThanOrEqual(68);
  });

  it('asigna cada peldaño a su nivel de madurez', () => {
    expect(levelFor(0)).toBe('critico');
    expect(levelFor(33)).toBe('vulnerable');
    expect(levelFor(67)).toBe('en_desarrollo');
    expect(levelFor(100)).toBe('maduro');
  });

  it('no penaliza a la empresa por las preguntas que no le aplican', () => {
    // Ambas responden igual lo que sí aplica; una además tiene servidor.
    const base = answerEveryQuestion(3);
    const sinServidor: AnswerMap = { ...base, 'dis-servidores': 'nube' };
    const conServidor: AnswerMap = { ...base, 'dis-servidores': 'servidor' };
    const scoreDe = (a: AnswerMap) =>
      calculateScores(prunedAnswers(a)).domainScores.find((d) => d.domain === 'dispositivos')!.score;
    expect(scoreDe(sinServidor)).toBe(scoreDe(conServidor));
  });

  it('ignora las preguntas de contexto al puntuar', () => {
    const contexto = QUESTIONS.filter((q) => q.scored === false);
    expect(contexto.length).toBeGreaterThan(0);

    const base = answerEveryQuestion(3);
    // Cambiar el tamaño de la empresa no puede mover el puntaje de personas.
    const grande: AnswerMap = { ...base, 'per-tamano': 'mediana' };
    const solo = prunedAnswers({ ...base, 'per-tamano': 'solo' });
    const personasDe = (a: AnswerMap) =>
      calculateScores(a).domainScores.find((d) => d.domain === 'personas')!.score;
    expect(personasDe(solo)).toBe(personasDe(grande));
  });

  it('cuenta los "No sé" como exposición, no como respuesta neutra', () => {
    const conNoSe: AnswerMap = { 'red-firewall': 'no-se' };
    const conLoPeor: AnswerMap = { 'red-firewall': 'router-isp' };
    const red = (a: AnswerMap) => calculateScores(a).domainScores.find((d) => d.domain === 'red')!;

    expect(red(conNoSe).unknowns).toBe(1);
    expect(red(conNoSe).score).toBeLessThan(15);
    expect(red(conNoSe).score).toBeGreaterThan(red(conLoPeor).score);
  });

  it('devuelve como máximo cinco riesgos, ordenados por severidad', () => {
    const { topRisks } = calculateScores(TEST_PROFILES[0]!.answers);
    expect(topRisks.length).toBe(5);

    const rank = { critica: 4, alta: 3, media: 2, baja: 1 } as const;
    for (let i = 1; i < topRisks.length; i++) {
      expect(rank[topRisks[i]!.severity]).toBeLessThanOrEqual(rank[topRisks[i - 1]!.severity]);
    }
  });

  it('encabeza el top con el riesgo de mayor exposición, no con el primero del banco', () => {
    const { topRisks } = calculateScores(TEST_PROFILES[0]!.answers);
    // Respaldos pesa 2: sin copias, nada del resto importa tanto. Debe ir
    // primero aunque identidad se pregunte antes en el cuestionario.
    expect(topRisks[0]!.questionId).toBe('dat-respaldos');
  });

  it('no reporta riesgos de preguntas que no se hicieron', () => {
    const { topRisks } = calculateScores(TEST_PROFILES[0]!.answers);
    const visibles = new Set(applicableQuestions(TEST_PROFILES[0]!.answers).map((q) => q.id));
    for (const risk of topRisks) {
      expect(visibles.has(risk.questionId), risk.questionId).toBe(true);
    }
  });

  it('no reporta riesgo cuando la respuesta está por encima del umbral', () => {
    const { topRisks } = calculateScores(answerEveryQuestion(3));
    expect(topRisks).toEqual([]);
  });
});

describe('perfiles de prueba', () => {
  for (const profile of TEST_PROFILES) {
    it(`${profile.company} alcanza el nivel ${profile.expectedLevel}`, () => {
      const result = calculateScores(profile.answers);
      expect(result.globalLevel, `puntaje ${result.globalScore}`).toBe(profile.expectedLevel);
    });

    it(`${profile.company} responde todo lo que se le pregunta`, () => {
      const pendientes = applicableQuestions(profile.answers)
        .filter((q: Question) => profile.answers[q.id] === undefined)
        .map((q) => q.id);
      expect(pendientes).toEqual([]);
    });

    it(`${profile.company} no arrastra respuestas que no le aplican`, () => {
      expect(prunedAnswers(profile.answers)).toEqual(profile.answers);
    });
  }

  it('produce cuatro radares claramente distintos', () => {
    const scores = TEST_PROFILES.map((p) => calculateScores(p.answers).globalScore);
    const ordenados = [...scores].sort((a, b) => a - b);
    expect(scores).toEqual(ordenados); // ya vienen de menor a mayor madurez
    for (let i = 1; i < ordenados.length; i++) {
      expect(ordenados[i]! - ordenados[i - 1]!).toBeGreaterThanOrEqual(15);
    }
  });
});
