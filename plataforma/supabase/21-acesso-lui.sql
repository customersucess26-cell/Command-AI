-- Acesso ao painel da Luï. Rode no SQL Editor do Supabase.
-- Troque o e-mail abaixo (nas 2 partes) se for outro.

-- 1) Dá acesso de dono da Luï para a conta com este e-mail (a conta precisa existir).
insert into public.membros (loja_id, user_id, papel, email)
select l.id, u.id, 'dono', u.email
from public.lojas l, auth.users u
where l.slug = 'lui' and lower(u.email) = lower('adilsonrutes@gmail.com')
on conflict (loja_id, user_id) do nothing;

-- 2) Mostra quem tem acesso à Luï e se a conta já confirmou o e-mail.
select m.email, m.papel, u.email_confirmed_at is not null as email_confirmado
from public.membros m
join public.lojas l on l.id = m.loja_id
join auth.users u on u.id = m.user_id
where l.slug = 'lui';
