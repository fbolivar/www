/**
 * Genera supabase/seed.sql a partir de los perfiles de prueba y del motor de
 * scoring real, para que los datos sembrados sean los mismos que produciría un
 * usuario respondiendo el cuestionario.
 *
 * Uso: npm run seed:sql
 */
import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const outdir = await mkdtemp(join(tmpdir(), 'diagnostia-seed-'));

try {
  await build({
    entryPoints: ['src/diagnostia/data/profiles.ts', 'src/diagnostia/scoring/index.ts'],
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'error',
    outdir,
  });

  const { TEST_PROFILES } = await import(pathToFileURL(join(outdir, 'data/profiles.js')).href);
  const { calculateScores } = await import(pathToFileURL(join(outdir, 'scoring/index.js')).href);

  const jsonb = (value) => `'${JSON.stringify(value).replaceAll("'", "''")}'::jsonb`;

  const rows = TEST_PROFILES.slice(0, 3).map((profile) => {
    const score = calculateScores(profile.answers);
    return `('demo.${profile.id}@ejemplo.test', ${jsonb(profile.answers)}, ${jsonb(
      score.domainScores,
    )}, ${jsonb(score.topRisks)}, ${score.globalScore}, '${score.globalLevel}')`;
  });

  process.stdout.write(`-- Seeds de desarrollo para DiagnostIA.
-- Generado por: npm run seed:sql  (perfiles de prueba + motor de scoring real).
-- Aplicar con el editor SQL de Supabase o la CLI. No ejecutar en producción:
-- los correos usan el dominio reservado .test y la fuente 'diagnostia-seed'.

with nuevos(email, answers, domain_scores, risks, global_score, global_level) as (
  values
${rows.join(',\n')}
), l as (
  insert into public.leads (email, source)
  select email, 'diagnostia-seed' from nuevos
  on conflict (email, source) do update set email = excluded.email
  returning id, email
)
insert into public.diagnosticos (lead_id, answers, domain_scores, risks, global_score, global_level)
select l.id, n.answers, n.domain_scores, n.risks, n.global_score, n.global_level
from nuevos n join l on l.email = n.email;
`);
} finally {
  await rm(outdir, { recursive: true, force: true });
}
