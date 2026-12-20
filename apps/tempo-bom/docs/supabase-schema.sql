-- PROPOSTA (não publicada): sincronização opcional do Tempo Bom no Supabase.
-- Só deve ser ativada com nova versão do consentimento, política de privacidade publicada e encarregado (DPO).
-- Regra geral: cada família só enxerga as próprias linhas (Row Level Security).

create table familias (
  id uuid primary key default gen_random_uuid(),
  criada_em timestamptz not null default now(),
  consentimento_versao text not null,
  consentimento_em timestamptz not null,
  ia_contexto boolean not null default false,
  chat_dias int not null default 30 check (chat_dias in (7, 30, 90))
);

create table responsaveis (
  familia_id uuid not null references familias(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  papel text not null check (papel in ('titular', 'cuidador')),
  primary key (familia_id, usuario_id)
);

create table filhos (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null references familias(id) on delete cascade,
  apelido text not null check (char_length(apelido) <= 24),
  idade int not null check (idade between 2 and 18),
  interesses text[] not null default '{}'
);

-- Estado do app em JSON, cifrado no aparelho (AES-GCM) antes do envio: o servidor guarda só o texto cifrado.
create table estado_cifrado (
  familia_id uuid primary key references familias(id) on delete cascade,
  versao int not null,
  iv bytea not null,
  dados bytea not null,
  atualizado_em timestamptz not null default now()
);

alter table familias enable row level security;
alter table responsaveis enable row level security;
alter table filhos enable row level security;
alter table estado_cifrado enable row level security;

create function minha_familia(f uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from responsaveis r where r.familia_id = f and r.usuario_id = auth.uid()) $$;

create policy fam_le on familias for select using (minha_familia(id));
create policy fam_altera on familias for update using (minha_familia(id));
create policy resp_le on responsaveis for select using (minha_familia(familia_id));
create policy filhos_tudo on filhos for all using (minha_familia(familia_id)) with check (minha_familia(familia_id));
create policy estado_tudo on estado_cifrado for all using (minha_familia(familia_id)) with check (minha_familia(familia_id));

-- Direito de apagar (LGPD art. 18): apagar a família apaga tudo em cascata.
-- Conversas com a IA NÃO são guardadas no servidor nesta proposta.
