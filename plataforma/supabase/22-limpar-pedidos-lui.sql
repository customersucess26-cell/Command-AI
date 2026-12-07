-- Apaga TODOS os pedidos da loja Luï (slug 'lui'), que hoje são só de teste.
-- O histórico de status (order_events) sai junto. A numeração volta para #1.
-- Não mexe no cardápio, na loja nem nos acessos. Não dá para desfazer.

select count(*) as pedidos_que_serao_apagados
from public.orders o join public.lojas l on l.id = o.loja_id
where l.slug = 'lui';

delete from public.orders o
using public.lojas l
where l.id = o.loja_id and l.slug = 'lui';

select count(*) as pedidos_restantes
from public.orders o join public.lojas l on l.id = o.loja_id
where l.slug = 'lui';
