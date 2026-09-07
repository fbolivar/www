/*
 * Tests de las API routes.
 *
 * Viven fuera de `api/` a propósito: Vercel convierte en función pública
 * TODO archivo dentro de esa carpeta, tests incluidos. Tenerlos ahí publicaba
 * un endpoint /api/diagnostia/api.test en cada despliegue.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { TEST_PROFILES } from '../src/diagnostia/data/profiles.js';
import type { AnswerMap, ScoreResult } from '../src/diagnostia/types.js';

/* La base y el modelo se simulan: aquí se prueba el contrato de las rutas,
   no Supabase ni Anthropic. */

const saveLead = vi.fn(async (_email: string, _source?: string) => 'lead-1');
const saveDiagnosis = vi.fn(
  async (_leadId: string, _answers: AnswerMap, _score: ScoreResult) => 'diag-1',
);
const saveNarrative = vi.fn(async () => undefined);
const getDiagnosis = vi.fn();
const generateNarrative = vi.fn();
const sendReportEmail = vi.fn(async () => 'enviado');

vi.mock('../src/diagnostia/db/repository.js', () => ({
  saveLead,
  saveDiagnosis,
  saveNarrative,
  getDiagnosis,
}));

vi.mock('../src/diagnostia/ai/narrative.js', () => ({ generateNarrative }));

vi.mock('../src/diagnostia/email/sender.js', () => ({ sendReportEmail }));

const { default: diagnostico } = await import('../api/diagnostia/diagnostico.js');
const { default: narrativa } = await import('../api/diagnostia/narrativa.js');
const { default: reporte } = await import('../api/diagnostia/reporte.js');

interface Captured {
  status: number;
  body: unknown;
  headers: Record<string, string>;
}

function mockRes(): { res: VercelResponse; captured: Captured } {
  const captured: Captured = { status: 0, body: null, headers: {} };
  const res = {
    status(code: number) {
      captured.status = code;
      return this;
    },
    json(body: unknown) {
      captured.body = body;
      return this;
    },
    setHeader(name: string, value: string) {
      captured.headers[name] = value;
      return this;
    },
  } as unknown as VercelResponse;
  return { res, captured };
}

const req = (init: Partial<VercelRequest>): VercelRequest =>
  ({ method: 'POST', body: {}, query: {}, ...init }) as VercelRequest;

const VALID = { email: 'ana@empresa.co', consent: true, answers: TEST_PROFILES[0]!.answers };

describe('POST /api/diagnostia/diagnostico', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('guarda y devuelve el identificador del reporte', async () => {
    const { res, captured } = mockRes();
    await diagnostico(req({ body: VALID }), res);

    expect(captured.status).toBe(201);
    expect(captured.body).toEqual({ id: 'diag-1', emailSent: true });
    expect(saveLead).toHaveBeenCalledWith('ana@empresa.co');
  });

  it('puntúa en el servidor e ignora cualquier puntaje que mande el cliente', async () => {
    const { res } = mockRes();
    await diagnostico(req({ body: { ...VALID, globalScore: 100, globalLevel: 'maduro' } }), res);

    const score = saveDiagnosis.mock.calls[0]![2];
    expect(score.globalScore).toBe(2);
    expect(score.globalLevel).toBe('critico');
  });

  it('descarta respuestas inventadas antes de guardar', async () => {
    const { res, captured } = mockRes();
    await diagnostico(
      req({
        body: {
          ...VALID,
          answers: { ...VALID.answers, 'pregunta-que-no-existe': 'x', 'id-mfa': 'opcion-falsa' },
        },
      }),
      res,
    );

    expect(captured.status).toBe(201);
    const answers = saveDiagnosis.mock.calls[0]![1];
    expect(answers['pregunta-que-no-existe']).toBeUndefined();
    expect(answers['id-mfa']).toBeUndefined();
  });

  it('no guarda respuestas de ramas que no aplican', async () => {
    const { res } = mockRes();
    await diagnostico(
      req({
        body: {
          ...VALID,
          // Dice que no tiene servidores y a la vez responde por el servidor.
          answers: { ...VALID.answers, 'dis-servidores': 'nube', 'dis-servidor-mantenimiento': 'nadie' },
        },
      }),
      res,
    );

    const answers = saveDiagnosis.mock.calls[0]![1];
    expect(answers['dis-servidor-mantenimiento']).toBeUndefined();
  });

  it('rechaza sin consentimiento y sin correo válido', async () => {
    for (const body of [
      { ...VALID, consent: false },
      { ...VALID, email: 'no-es-un-correo' },
      { ...VALID, answers: {} },
    ]) {
      const { res, captured } = mockRes();
      await diagnostico(req({ body }), res);
      expect(captured.status).toBe(400);
      expect(saveDiagnosis).not.toHaveBeenCalled();
    }
  });

  it('rechaza métodos distintos de POST', async () => {
    const { res, captured } = mockRes();
    await diagnostico(req({ method: 'GET' }), res);
    expect(captured.status).toBe(405);
  });

  it('envia el reporte al correo del lead', async () => {
    const { res, captured } = mockRes();
    await diagnostico(req({ body: VALID }), res);

    expect(sendReportEmail).toHaveBeenCalledOnce();
    const [destinatario, , id] = sendReportEmail.mock.calls[0] as unknown as [string, unknown, string];
    expect(destinatario).toBe('ana@empresa.co');
    expect(id).toBe('diag-1');
    expect(captured.body).toEqual({ id: 'diag-1', emailSent: true });
  });

  it('guarda el diagnostico aunque el correo falle', async () => {
    sendReportEmail.mockResolvedValueOnce('fallido');
    const { res, captured } = mockRes();
    await diagnostico(req({ body: VALID }), res);

    // El diagnostico esta guardado: el correo es un extra, no un requisito.
    expect(saveDiagnosis).toHaveBeenCalledOnce();
    expect(captured.status).toBe(201);
    expect(captured.body).toEqual({ id: 'diag-1', emailSent: false });
  });

  it('no se cae si faltan las credenciales de correo', async () => {
    sendReportEmail.mockResolvedValueOnce('sin-credenciales');
    const { res, captured } = mockRes();
    await diagnostico(req({ body: VALID }), res);

    expect(captured.status).toBe(201);
    expect(captured.body).toEqual({ id: 'diag-1', emailSent: false });
  });

  it('no filtra el detalle del error al usuario', async () => {
    saveLead.mockRejectedValueOnce(new Error('connection string postgres://usuario:clave@host'));
    const { res, captured } = mockRes();
    await diagnostico(req({ body: VALID }), res);

    expect(captured.status).toBe(500);
    expect(JSON.stringify(captured.body)).not.toMatch(/postgres|clave/);
  });
});

describe('GET /api/diagnostia/reporte', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('nunca devuelve el correo del lead', async () => {
    getDiagnosis.mockResolvedValueOnce({
      id: 'diag-1',
      leadId: 'lead-1',
      answers: {},
      score: { globalScore: 2, globalLevel: 'critico', domainScores: [], topRisks: [] },
      globalLevel: 'critico',
      narrative: null,
      createdAt: '2026-09-06T00:00:00Z',
    });

    const { res, captured } = mockRes();
    await reporte(req({ method: 'GET', query: { id: '11111111-1111-4111-8111-111111111111' } }), res);

    expect(captured.status).toBe(200);
    expect(JSON.stringify(captured.body)).not.toMatch(/lead|@/);
    expect(captured.headers['Cache-Control']).toBe('private, no-store');
  });

  it('rechaza identificadores que no son UUID', async () => {
    const { res, captured } = mockRes();
    await reporte(req({ method: 'GET', query: { id: '1 or 1=1' } }), res);
    expect(captured.status).toBe(400);
    expect(getDiagnosis).not.toHaveBeenCalled();
  });

  it('responde 404 cuando el diagnóstico no existe', async () => {
    getDiagnosis.mockResolvedValueOnce(null);
    const { res, captured } = mockRes();
    await reporte(req({ method: 'GET', query: { id: '11111111-1111-4111-8111-111111111111' } }), res);
    expect(captured.status).toBe(404);
  });
});

describe('POST /api/diagnostia/narrativa', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const base = {
    id,
    leadId: 'lead-1',
    answers: {},
    score: { globalScore: 2, globalLevel: 'critico', domainScores: [], topRisks: [] },
    globalLevel: 'critico',
    createdAt: '2026-09-06T00:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('genera la narrativa y la guarda', async () => {
    const narrative = { summary: 's', why: 'w', steps: [] };
    getDiagnosis.mockResolvedValueOnce({ ...base, narrative: null });
    generateNarrative.mockResolvedValueOnce(narrative);

    const { res, captured } = mockRes();
    await narrativa(req({ body: { id } }), res);

    expect(captured.status).toBe(201);
    expect(saveNarrative).toHaveBeenCalledWith(id, narrative);
  });

  it('no vuelve a llamar al modelo si ya existe la narrativa', async () => {
    const narrative = { summary: 'ya estaba', why: 'w', steps: [] };
    getDiagnosis.mockResolvedValueOnce({ ...base, narrative });

    const { res, captured } = mockRes();
    await narrativa(req({ body: { id } }), res);

    expect(captured.status).toBe(200);
    expect(captured.body).toEqual({ narrative });
    expect(generateNarrative).not.toHaveBeenCalled();
  });

  it('falla de forma aislada cuando el modelo no responde', async () => {
    getDiagnosis.mockResolvedValueOnce({ ...base, narrative: null });
    generateNarrative.mockRejectedValueOnce(new Error('429 rate limit'));

    const { res, captured } = mockRes();
    await narrativa(req({ body: { id } }), res);

    // 503: el reporte sigue siendo válido, solo falta este texto.
    expect(captured.status).toBe(503);
    expect(saveNarrative).not.toHaveBeenCalled();
  });
});
