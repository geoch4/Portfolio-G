/** Idempotent. Sent as one batch, so Postgres runs it in a single transaction behind the advisory lock. */
export const SCHEMA = `
select pg_advisory_xact_lock(732104);
create table if not exists settings(key text primary key, value jsonb not null);
create table if not exists sessions(id text primary key, created_at timestamptz not null default now(), seen_at timestamptz not null default now(), expires_at timestamptz not null, device text, place text);
create table if not exists login_log(id serial primary key, at timestamptz not null default now(), ok boolean not null, device text, place text);
create table if not exists rate_log(key text not null, at timestamptz not null default now());
create index if not exists rate_log_i on rate_log(key, at);
create table if not exists changelog(id serial primary key, day text not null, title text not null, body text not null default '', public boolean not null default true);
create table if not exists recruits(id serial primary key, slug text unique not null, company text not null, role text not null default '', contact text not null default '', ad_url text not null default '', ad_text text not null default '', status text not null default 'Intressant', next_step text not null default '', next_date text not null default '', notes text not null default '', pitch text not null default '', public boolean not null default false, created_at timestamptz not null default now());
create table if not exists slots(id serial primary key, starts_at timestamptz unique not null, minutes int not null default 30, status text not null default 'ledig', name text, email text, company text, message text, booked_at timestamptz);
create table if not exists leads(id serial primary key, at timestamptz not null default now(), name text not null, email text not null default '', company text not null default '', message text not null default '', source text not null default 'Manuell', status text not null default 'Ny', notes text not null default '', draft text not null default '');
create table if not exists lab(id serial primary key, title text not null, body text not null default '', url text not null default '', stage text not null default 'Idé', public boolean not null default false, updated_at timestamptz not null default now());
create table if not exists visits(id bigserial primary key, at timestamptz not null default now(), visitor text not null, type text not null, path text not null, label text not null default '', source text not null default '', link text not null default '', country text not null default '', city text not null default '', device text not null default '', browser text not null default '');
create index if not exists visits_i on visits(at);
create table if not exists cv_files(id serial primary key, at timestamptz not null default now(), name text not null, size int not null, active boolean not null default false, data bytea not null);
create table if not exists ai_log(id serial primary key, at timestamptz not null default now(), feature text not null, model text not null, tokens_in int not null, tokens_out int not null, usd double precision not null);
`;
