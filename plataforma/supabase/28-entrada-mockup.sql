-- Entrada do painel no modelo novo (foto do site + nome da loja + cartão). Rode no SQL Editor do Supabase.
-- Só acrescenta campos no extra; não mexe na capa do cardápio.
update public.lojas
   set extra = coalesce(extra, '{}'::jsonb) || '{"painelMarca": true, "fundoEntrada": "/luigastronomia/img/topo-lui-mesa-celular.webp", "fundoEntradaCelular": "/luigastronomia/img/topo-lui-mesa-celular.webp", "entradaMarca": {"titulo": "Luï", "sub": "Gastronomia · Ponta Grossa", "script": true}}'::jsonb
 where slug = 'lui';

update public.lojas
   set extra = coalesce(extra, '{}'::jsonb) || '{"fundoEntrada": "/estrelagastrobar/img/topo.jpg", "entradaMarca": {"titulo": "Estrela", "sub": "Gastrobar · Ponta Grossa", "script": true}}'::jsonb
 where slug = 'estrela-gastrobar';

select slug, extra->>'fundoEntrada' as foto, extra->'entradaMarca' as nome_na_foto from public.lojas where slug in ('lui','estrela-gastrobar');
