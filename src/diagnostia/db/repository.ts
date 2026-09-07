import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AnswerMap, DiagnosisResult, Narrative, ScoreResult } from '../types.js';

/**
 * Única puerta a la base de datos.
 *
 * Usa la service role key, que omite RLS por diseño. Por eso este módulo solo
 * puede importarse desde funciones del servidor: si termina en un bundle del
 * navegador, la clave viaja con él. Las tablas tienen RLS en denegación total
 * y sin grants para `anon`, de modo que no hay un segundo camino.
 */

let cached: SupabaseClient | null = null;

function client(): SupabaseClient {
  if (cached !== null) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      'Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en las variables de entorno',
    );
  }

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}

/** Normaliza el correo igual que la restricción de la tabla. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Crea el lead o devuelve el existente. Volver a hacer el diagnóstico con el
 * mismo correo no duplica el contacto ni pierde el diagnóstico anterior.
 */
export async function saveLead(email: string, source = 'diagnostia'): Promise<string> {
  const { data, error } = await client()
    .from('leads')
    .upsert({ email: normalizeEmail(email), source }, { onConflict: 'email,source' })
    .select('id')
    .single();

  if (error !== null) throw new Error(`No se pudo guardar el lead: ${error.message}`);
  return data.id as string;
}

export async function saveDiagnosis(
  leadId: string,
  answers: AnswerMap,
  score: ScoreResult,
): Promise<string> {
  const { data, error } = await client()
    .from('diagnosticos')
    .insert({
      lead_id: leadId,
      answers,
      domain_scores: score.domainScores,
      risks: score.topRisks,
      global_score: score.globalScore,
      global_level: score.globalLevel,
    })
    .select('id')
    .single();

  if (error !== null) throw new Error(`No se pudo guardar el diagnóstico: ${error.message}`);
  return data.id as string;
}

export async function saveNarrative(diagnosisId: string, narrative: Narrative): Promise<void> {
  const { error } = await client()
    .from('diagnosticos')
    .update({ narrative })
    .eq('id', diagnosisId);

  if (error !== null) throw new Error(`No se pudo guardar la narrativa: ${error.message}`);
}

export async function getDiagnosis(id: string): Promise<DiagnosisResult | null> {
  const { data, error } = await client()
    .from('diagnosticos')
    .select('id, lead_id, answers, domain_scores, risks, global_score, global_level, narrative, created_at')
    .eq('id', id)
    .maybeSingle();

  if (error !== null) throw new Error(`No se pudo leer el diagnóstico: ${error.message}`);
  if (data === null) return null;

  return {
    id: data.id as string,
    leadId: data.lead_id as string,
    answers: data.answers as AnswerMap,
    score: {
      globalScore: data.global_score as number,
      globalLevel: data.global_level as DiagnosisResult['globalLevel'],
      domainScores: data.domain_scores as ScoreResult['domainScores'],
      topRisks: data.risks as ScoreResult['topRisks'],
    },
    globalLevel: data.global_level as DiagnosisResult['globalLevel'],
    narrative: (data.narrative as Narrative | null) ?? null,
    createdAt: data.created_at as string,
  };
}
