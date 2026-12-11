-- Bistrô Connect · loja de demonstração "Estrela Gastrobar" (endereço /l/estrela-gastrobar).
-- Gerado por ferramentas/semente-loja-sql.py a partir de /home/user/Command-AI/plataforma/supabase/sementes/estrela-gastrobar.json. Edite a semente e gere de novo.
-- Rode no SQL Editor do Supabase (projeto plataforma), DEPOIS dos arquivos 01 a 14.
-- Cria a loja se ela não existir (com os mesmos donos da loja "padaria") e troca o cardápio inteiro.
do $$
declare
  v_loja uuid; v_pad uuid;
  cardapio jsonb := '[{"nome": "Carnes e camarões", "itens": [{"nome": "Filé mignon ao molho de vinho", "desc": "Medalhão grelhado no ponto, com molho de vinho tinto.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/mignon.jpg", "destaque": true, "selo": "Mais pedido", "opcoes": []}, {"nome": "Corte grelhado na tábua", "desc": "Carne nobre fatiada, servida na tábua com acompanhamentos.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/corte.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Camarões", "desc": "Camarões salteados, servidos com limão e ervas.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/camarao.jpg", "destaque": true, "selo": "", "opcoes": []}, {"nome": "Salmão grelhado", "desc": "Posta de salmão com legumes salteados.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/salmao.jpg", "destaque": false, "selo": "", "opcoes": []}]}, {"nome": "Massas e risotos", "itens": [{"nome": "Risoto de cogumelos", "desc": "Arroz arbóreo cremoso com mix de cogumelos.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/risoto.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Risoto trufado", "desc": "Risoto cremoso finalizado com azeite trufado e parmesão.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/trufado.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Ravióli artesanal", "desc": "Massa fresca recheada, com molho da estação.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/ravioli.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Massa recheada na manteiga", "desc": "Massa fresca na manteiga com ervas.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/agnolotti.jpg", "destaque": false, "selo": "", "opcoes": []}]}, {"nome": "Porções e petiscos", "itens": [{"nome": "Batata frita", "desc": "Porção crocante, ideal para acompanhar a cerveja.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/fritas.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Batata especial", "desc": "Batata frita coberta com cheddar e bacon.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/batata.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Onion rings", "desc": "Anéis de cebola empanados com molho barbecue.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/onion.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Tábua de frios", "desc": "Frios, queijos, castanhas e torradas para dividir.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/tabua.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Bruschetta", "desc": "Pão tostado com tomate, manjericão e azeite.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/bruschetta.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Carpaccio", "desc": "Lâminas finas de carne com rúcula, alcaparras e parmesão.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/carpaccio.jpg", "destaque": false, "selo": "", "opcoes": []}]}, {"nome": "Sobremesas", "itens": [{"nome": "Petit gâteau", "desc": "Bolo de chocolate com o centro cremoso.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/fondant.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Tiramisù", "desc": "Camadas de café, mascarpone e cacau.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/tiramisu.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Cheesecake", "desc": "Torta cremosa de queijo com calda.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/cheesecake.jpg", "destaque": false, "selo": "", "opcoes": []}, {"nome": "Torta de limão", "desc": "Creme de limão com merengue tostado.", "preco": 0, "unid": "", "foto": "/estrelagastrobar/img/pratos/torta.jpg", "destaque": false, "selo": "", "opcoes": []}]}]'::jsonb;
  c jsonb; p jsonb; cid text; pos int := 0; k int;
begin
  select id into v_loja from public.lojas where slug = 'estrela-gastrobar';
  if v_loja is null then
    select id into v_pad from public.lojas where slug = 'padaria';
    insert into public.lojas (slug, store_name, modelo, criado_por)
    values ('estrela-gastrobar', 'Estrela Gastrobar', 'restaurante', (select criado_por from public.lojas where id = v_pad))
    returning id into v_loja;
    if v_pad is not null then
      insert into public.membros (loja_id, user_id, papel, email)
      select v_loja, m.user_id, m.papel, m.email from public.membros m where m.loja_id = v_pad
      on conflict (loja_id, user_id) do nothing;
    end if;
  end if;

  update public.lojas set
    store_name = 'Estrela Gastrobar', modelo = 'restaurante', descricao = 'Carnes, camarões, massas, risotos e porções. Peça aqui e acompanhe o seu pedido.',
    whatsapp = '5542999006578', address = 'Rua Osório de Almeida Taques, 400 · Estrela · Ponta Grossa', hours = 'Todos os dias · 11h às 23h30',
    instagram = '@estrelagastrobar', cor = '#8E1C22',
    logo_url = '/estrelagastrobar/img/logo.png', capa_url = '/estrelagastrobar/img/topo.jpg',
    delivery_fee = 0.0, min_order = 0.0,
    accept_orders = false, faz_entrega = false, faz_retirada = true, pagamentos = array['Pix','Cartão','Dinheiro'], status = 'ativa',
    extra = coalesce(extra, '{}'::jsonb) || '{"paleta": "premium", "etiqueta": "Gastrobar · Ponta Grossa", "secoes": {"sobre": {"titulo": "Sabores inesquecíveis em um só lugar", "texto": "À noite, cardápio à la carte com carnes, camarões, massas, risotos e porções.\nPeça aqui e acompanhe o seu pedido até a sua porta.", "foto": "/estrelagastrobar/img/pratos/tabua.jpg"}, "galeria": {"fotos": ["/estrelagastrobar/img/pratos/mignon.jpg", "/estrelagastrobar/img/pratos/camarao.jpg", "/estrelagastrobar/img/pratos/trufado.jpg", "/estrelagastrobar/img/pratos/tabua.jpg", "/estrelagastrobar/img/pratos/salmao.jpg", "/estrelagastrobar/img/pratos/fondant.jpg"]}}}'::jsonb
  where id = v_loja;

  delete from public.products where loja_id = v_loja;
  delete from public.categories where loja_id = v_loja;
  for c in select * from jsonb_array_elements(cardapio) loop
    pos := pos + 1;
    insert into public.categories (loja_id, name, position) values (v_loja, c ->> 'nome', pos) returning id into cid;
    k := 0;
    for p in select * from jsonb_array_elements(c -> 'itens') loop
      k := k + 1;
      insert into public.products (loja_id, category_id, name, description, price, unit, image_url, active, featured, badge, position, opcoes)
      values (v_loja, cid, p ->> 'nome', coalesce(p ->> 'desc', ''), (p ->> 'preco')::numeric, coalesce(p ->> 'unid', ''),
              coalesce(p ->> 'foto', ''), true, coalesce((p ->> 'destaque')::boolean, false), coalesce(p ->> 'selo', ''), k,
              coalesce(p -> 'opcoes', '[]'::jsonb));
    end loop;
  end loop;
  raise notice 'Pronto: % com % categorias e % produtos.', 'Estrela Gastrobar', pos, (select count(*) from public.products where loja_id = v_loja);
end $$;
