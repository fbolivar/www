-- ══════════════════════════════════════════════════════════════
-- DiagnostIA — esquema inicial
-- Dos tablas: lead capturado y diagnóstico calculado.
-- Sin auth de usuario final: RLS en denegación total para anon y
-- authenticated. Todo acceso pasa por API routes con service role.
-- ══════════════════════════════════════════════════════════════

create table if not exists public.leads (
  id         uuid primary key default gen_random_uuid(),
  email      text        not null,
  created_at timestamptz not null default now(),
  source     text        not null default 'diagnostia',
  constraint leads_email_format check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint leads_email_lowercase check (email = lower(email)),
  -- Un lead por correo y origen: retomar el diagnóstico reusa la fila.
  constraint leads_email_source_key unique (email, source)
);

create table if not exists public.diagnosticos (
  id            uuid primary key default gen_random_uuid(),
  lead_id       uuid        not null references public.leads (id) on delete cascade,
  answers       jsonb       not null,
  domain_scores jsonb       not null,
  risks         jsonb       not null default '[]'::jsonb,
  global_score  smallint    not null,
  global_level  text        not null,
  -- null cuando la narrativa de IA falló: el reporte se renderiza igual.
  narrative     jsonb,
  created_at    timestamptz not null default now(),
  constraint diagnosticos_global_score_range check (global_score between 0 and 100),
  constraint diagnosticos_global_level_valid
    check (global_level in ('critico', 'vulnerable', 'en_desarrollo', 'maduro'))
);

create index if not exists diagnosticos_lead_id_idx    on public.diagnosticos (lead_id);
create index if not exists diagnosticos_created_at_idx on public.diagnosticos (created_at desc);
create index if not exists leads_created_at_idx        on public.leads (created_at desc);

-- ---------- RLS: denegación total ----------
-- Ambas tablas con RLS activo y CERO políticas. Sin política, RLS niega
-- todo. El rol service_role omite RLS por diseño de Postgres (BYPASSRLS),
-- que es exactamente el único camino que queremos.

alter table public.leads        enable row level security;
alter table public.diagnosticos enable row level security;

alter table public.leads        force row level security;
alter table public.diagnosticos force row level security;

-- Defensa en profundidad: aunque RLS ya niega, retiramos los grants para
-- que las claves publicables no puedan siquiera intentar la consulta.
revoke all on public.leads        from anon, authenticated;
revoke all on public.diagnosticos from anon, authenticated;
