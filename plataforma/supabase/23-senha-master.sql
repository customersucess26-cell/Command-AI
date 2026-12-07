-- Senha master por loja: exigida para EXCLUIR pedidos no painel.
-- A senha fica só como hash (bcrypt) numa tabela que nem o painel consegue ler;
-- a conferência é feita aqui no banco. Rode uma vez no SQL Editor do Supabase.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.lojas_senha_master (
  loja_id       uuid primary key references public.lojas (id) on delete cascade,
  hash          text not null,
  atualizado_em timestamptz not null default now()
);
create table if not exists public.senha_master_erros (
  loja_id uuid not null references public.lojas (id) on delete cascade,
  em      timestamptz not null default now()
);
alter table public.lojas_senha_master enable row level security;
alter table public.senha_master_erros enable row level security;
revoke all on public.lojas_senha_master, public.senha_master_erros from anon, authenticated;

-- Cria ou troca a senha master. Só o dono da loja (ou admin da plataforma).
-- Para trocar, é preciso informar a senha atual.
create or replace function public.definir_senha_master(p_loja uuid, p_nova text, p_atual text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare h text;
begin
  if not public.pode(p_loja, array['dono']) then
    raise exception 'Só o dono da loja pode definir a senha master.';
  end if;
  if coalesce(length(p_nova), 0) < 6 then
    raise exception 'A senha master precisa ter pelo menos 6 caracteres.';
  end if;
  select s.hash into h from public.lojas_senha_master s where s.loja_id = p_loja;
  if h is not null and (p_atual is null or extensions.crypt(p_atual, h) <> h) then
    raise exception 'Senha master atual incorreta.';
  end if;
  insert into public.lojas_senha_master (loja_id, hash)
  values (p_loja, extensions.crypt(p_nova, extensions.gen_salt('bf', 10)))
  on conflict (loja_id) do update set hash = excluded.hash, atualizado_em = now();
end $$;

-- Exclui um pedido se a senha master da loja estiver certa.
-- Responde: 'ok', 'senha' (errada), 'limite' (5 erros em 10 min) ou 'sem_senha'.
create or replace function public.excluir_pedido(p_pedido uuid, p_senha text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_loja uuid; h text;
begin
  select o.loja_id into v_loja from public.orders o where o.id = p_pedido;
  if v_loja is null then raise exception 'Pedido não encontrado.'; end if;
  if not public.pode(v_loja) then raise exception 'Sem permissão para esta loja.'; end if;
  select s.hash into h from public.lojas_senha_master s where s.loja_id = v_loja;
  if h is null then return 'sem_senha'; end if;
  if (select count(*) from public.senha_master_erros e
       where e.loja_id = v_loja and e.em > now() - interval '10 minutes') >= 5 then
    return 'limite';
  end if;
  if p_senha is null or extensions.crypt(p_senha, h) <> h then
    insert into public.senha_master_erros (loja_id) values (v_loja);
    return 'senha';
  end if;
  delete from public.orders o where o.id = p_pedido;
  return 'ok';
end $$;

revoke all on function public.definir_senha_master(uuid, text, text) from public, anon;
revoke all on function public.excluir_pedido(uuid, text) from public, anon;
grant execute on function public.definir_senha_master(uuid, text, text) to authenticated;
grant execute on function public.excluir_pedido(uuid, text) to authenticated;

-- Esqueceu a senha master de uma loja? Apague a linha dela (troque o slug) e crie de novo pelo painel:
-- delete from public.lojas_senha_master where loja_id = (select id from public.lojas where slug = 'lui');
