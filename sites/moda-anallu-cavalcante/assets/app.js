/* =========================================================================
   Loja: vitrine, sacola, checkout pelo WhatsApp.
   Segurança: nenhum texto vindo de dados entra como HTML (só textContent);
   preços sempre recalculados a partir do catálogo, nunca da sacola salva;
   nenhum dado de cartão é coletado no site.
   ========================================================================= */
(function () {
  'use strict';

  var L = window.LOJA, PRODUTOS = window.PRODUTOS, CATS = window.CATEGORIAS;
  var ILUS = window.ILUSTRACOES;
  var porId = {};
  PRODUTOS.forEach(function (p) { porId[p.id] = p; });
  /* endereço da página de cada peça, a partir do nome: #peca/vestido-midi-floral-azul */
  var porSlug = {};
  PRODUTOS.forEach(function (p) {
    var sl = normal(p.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (porSlug[sl]) sl += '-' + p.id;
    p.slug = sl; porSlug[sl] = p;
  });

  /* ---------- utilidades ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, attrs, filhos) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k === 'style') n.style.cssText = attrs[k]; /* CSSOM: permitido pela CSP */
      else if (k === 'html') n.innerHTML = attrs[k]; /* só ícones fixos deste arquivo, nunca dados */
      else n.setAttribute(k, attrs[k]);
    });
    (filhos || []).forEach(function (f) { if (f) n.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return n;
  }
  var fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  function brl(v) { return fmt.format(Math.round(v * 100) / 100); }
  function precoPix(v) { return v * (1 - L.descontoPix / 100); }
  function parcelas(v) {
    var n = Math.max(1, Math.min(L.parcelasSemJuros, Math.floor(v / L.parcelaMinima)));
    return { n: n, valor: v / n };
  }
  function nomeCat(id) { var c = CATS.filter(function (c) { return c.id === id; })[0]; return c ? c.nome : ''; }
  function ler(chave, padrao) { try { var v = JSON.parse(localStorage.getItem(chave)); return v == null ? padrao : v; } catch (e) { return padrao; } }
  function gravar(chave, v) { try { localStorage.setItem(chave, JSON.stringify(v)); } catch (e) { /* modo privado */ } }
  /* dado da loja ainda não preenchido (vazio ou de exemplo) não aparece no site */
  function dadoReal(v) { return !!v && !/seudominio|^00\.000\.000/.test(String(v)); }
  var numWhats = String(L.whatsapp || '').replace(/\D/g, '');
  var semWhats = numWhats.length < 12 || /^55?0+$/.test(numWhats);
  /* sem o número da loja (modo demonstração) o WhatsApp abre com a mensagem pronta e a pessoa escolhe a conversa */
  function linkWhats(msg) { return 'https://wa.me/' + (semWhats ? '' : numWhats) + '?text=' + encodeURIComponent(msg); }
  /* endereço do atendimento com IA no n8n (loja.js, chatbot). Só https; http apenas no próprio computador, para testes */
  var urlIA = String(L.chatbot || '').trim();
  if (!/^(https:\/\/[^\s/]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)\/\S*$/.test(urlIA)) urlIA = '';

  /* ---------- medição: Pixel da Meta e Google Analytics 4 ----------
     Só carregam com o ID preenchido em loja.js E depois que a cliente aceita no aviso de cookies. */
  var temMedicao = !!(L.metaPixel || L.googleAnalytics), medindo = false;
  function carrega(src) { var sc = document.createElement('script'); sc.async = true; sc.src = src; document.head.appendChild(sc); }
  function ligaMedicao() {
    if (medindo || !temMedicao) return;
    medindo = true;
    if (L.metaPixel) {
      var f = window.fbq = function () { if (f.callMethod) f.callMethod.apply(f, arguments); else f.queue.push(arguments); };
      if (!window._fbq) window._fbq = f;
      f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      carrega('https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', String(L.metaPixel).replace(/\D/g, ''));
      window.fbq('track', 'PageView');
    }
    if (L.googleAnalytics) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      carrega('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(L.googleAnalytics));
      window.gtag('js', new Date());
      window.gtag('config', String(L.googleAnalytics));
    }
  }
  /* evento: ver, sacola, checkout, pedido, contato. itens: [{ p: peça, qtd }]
     O pedido é enviado pelo WhatsApp e pago lá: "Purchase" conta pedidos enviados. */
  function mede(evento, itens, valor, codigo) {
    if (!medindo) return;
    var mapa = { ver: ['ViewContent', 'view_item'], sacola: ['AddToCart', 'add_to_cart'], checkout: ['InitiateCheckout', 'begin_checkout'], pedido: ['Purchase', 'purchase'], contato: ['Contact', 'generate_lead'] }[evento];
    if (!mapa) return;
    itens = itens || [];
    var total = valor != null ? valor : itens.reduce(function (t, i) { return t + i.p.preco * i.qtd; }, 0);
    total = Math.round(total * 100) / 100;
    if (window.fbq && L.metaPixel) {
      window.fbq('track', mapa[0], evento === 'contato' ? {} : { content_ids: itens.map(function (i) { return i.p.id; }), content_type: 'product', value: total, currency: 'BRL' });
    }
    if (window.gtag && L.googleAnalytics) {
      var dados = evento === 'contato' ? { method: 'WhatsApp' } : {
        currency: 'BRL', value: total,
        items: itens.map(function (i) { return { item_id: i.p.id, item_name: i.p.nome, item_category: nomeCat(i.p.categoria), price: i.p.preco, quantity: i.qtd }; })
      };
      if (codigo) dados.transaction_id = codigo;
      window.gtag('event', mapa[1], dados);
    }
  }

  /* Envio de formulário: tratado também no clique do botão, porque dentro de alguns
     visualizadores (moldura sem permissão de formulário) o evento submit nem acontece.
     Com Enter num campo, o navegador clica no botão e cai aqui do mesmo jeito. */
  function aoEnviar(form, fn) {
    form.addEventListener('submit', fn);
    $$('button[type=submit]', form).forEach(function (bt) { bt.addEventListener('click', function (e) { e.preventDefault(); fn.call(form, e); }); });
  }

  var toastT;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  /* Foto com ilustração no lugar enquanto não existe arquivo */
  function ilustracao(forma) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 200 260');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = ILUS[forma] || ILUS.vestido; /* conteúdo fixo do próprio site */
    return el('div', { class: 'ilus' }, [svg]);
  }
  /* A foto aparece inteira (sem cortar cabeça nem pés). O espaço que sobra na
     moldura é preenchido pela própria foto, desfocada, por trás. */
  function foto(box, src, forma, alt) {
    box.appendChild(ilustracao(forma));
    if (!src) return box;
    var inteira = box.getAttribute('data-enquadre') === 'inteiro';
    var img = el('img', { alt: alt || '', loading: 'lazy', decoding: 'async', class: 'principal' });
    if (!inteira) {
      var fundo = el('img', { alt: '', 'aria-hidden': 'true', loading: 'lazy', decoding: 'async', class: 'fundo' });
      fundo.src = src; box.appendChild(fundo);
      fundo.addEventListener('error', function () { fundo.remove(); });
    }
    img.addEventListener('load', function () { box.classList.add('tem-foto'); });
    img.addEventListener('error', function () { img.remove(); });
    img.src = src;
    box.appendChild(img);
    return box;
  }

  /* ---------- textos da loja ---------- */
  var textos = {
    nome: L.nome, assinatura: L.assinatura, cnpj: L.cnpj,
    freteGratis: brl(L.freteGratisAcima), parcelas: L.parcelasSemJuros + 'x',
    pix: L.descontoPix + '%', cupom: L.cupomBoasVindas.codigo,
    cupomPct: L.cupomBoasVindas.desconto + '% off',
    freteFrase: 'Acima de ' + brl(L.freteGratisAcima),
    lookTitulo: window.LOOK.titulo, lookSub: window.LOOK.subtitulo
  };
  $$('[data-txt]').forEach(function (n) { var v = textos[n.getAttribute('data-txt')]; if (v != null) n.textContent = v; });
  /* faixa duplicada para rolar sem emenda */
  $('#ano').textContent = new Date().getFullYear();
  var urlInsta = 'https://www.instagram.com/' + encodeURIComponent(L.instagram) + '/';
  if ($('#linkInsta')) { $('#linkInsta').textContent = '@' + L.instagram; $('#linkInsta').href = urlInsta; }
  if ($('#rodapeInsta')) { $('#rodapeInsta').href = urlInsta; $('#rodapeInsta span').textContent = '@' + L.instagram; }
  if ($('#redeInsta')) $('#redeInsta').href = urlInsta;
  if (dadoReal(L.email)) { $('#rodapeEmail').appendChild(document.createTextNode(L.email)); $('#rodapeEmail').href = 'mailto:' + L.email; }
  else $('#rodapeEmail').hidden = true;
  if (!dadoReal(L.cnpj)) $('#rodapeCnpj').hidden = true;
  $('#pixTxt').textContent = L.descontoPix + '% de desconto, aprovado na hora';
  $('#cartaoTxt').textContent = 'Em até ' + L.parcelasSemJuros + 'x sem juros';

  $$('.foto[data-foto]').forEach(function (f) {
    foto(f, L.fotos[f.getAttribute('data-foto')], f.getAttribute('data-forma'), L.nome);
  });

  /* ---------- favoritos ---------- */
  var favs = ler('ac_favs', []).filter(function (id) { return porId[id]; });
  function atualizaFavs() {
    var b = $('#qtdFav'); b.textContent = favs.length; b.hidden = !favs.length;
    $$('.fav').forEach(function (f) { f.setAttribute('aria-pressed', favs.indexOf(f.dataset.id) > -1 ? 'true' : 'false'); });
    var pf = $('#pgFav');
    if (pf && pg && pg.id) { var on = favs.indexOf(pg.id) > -1; pf.setAttribute('aria-pressed', on ? 'true' : 'false'); pf.lastChild.textContent = on ? 'Nos favoritos' : 'Favoritar'; }
  }
  function alternaFav(id) {
    var i = favs.indexOf(id);
    if (i > -1) favs.splice(i, 1); else { favs.push(id); toast('Adicionado aos favoritos'); }
    gravar('ac_favs', favs); atualizaFavs();
  }

  /* ---------- cartão de produto ---------- */
  var ICO_SACOLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
  var ICO_CARTAO = '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M6.5 15h4"/></svg>';
  function cardProduto(p) {
    /* a foto abre a peça com o mouse ou o toque; no teclado e no leitor de tela quem abre é o link do nome */
    var box = el('div', { class: 'foto card-foto' });
    foto(box, p.img, p.forma, p.nome);
    if (p.selo && p.selo !== 'Coleção Assinatura') box.appendChild(el('span', { class: 'card-selo', text: p.selo }));
    if (p.precoDe) box.appendChild(el('span', { class: 'card-selo off', text: '-' + Math.round((1 - p.preco / p.precoDe) * 100) + '%' }));
    var fav = el('button', { class: 'fav', 'data-id': p.id, 'aria-label': 'Favoritar ' + p.nome, 'aria-pressed': 'false' });
    fav.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
    fav.addEventListener('click', function (e) { e.stopPropagation(); alternaFav(p.id); });
    box.appendChild(fav);
    box.addEventListener('click', function () { irPara('peca/' + p.slug); });

    var pc = parcelas(p.preco);
    var nome = el('h3', { class: 'card-nome' }, [el('a', { href: '#peca/' + p.slug, text: p.nome })]);
    var info = el('div', { class: 'card-info' }, [
      nome,
      el('div', { class: 'precos' }, [p.precoDe ? el('span', { class: 'de', text: brl(p.precoDe) }) : null, el('span', { class: 'por', text: brl(p.preco) })]),
      el('span', { class: 'parc' }, [el('span', { class: 'parc-ico', 'aria-hidden': 'true', html: ICO_CARTAO }), document.createTextNode(pc.n + 'x de ' + brl(pc.valor) + ' sem juros')]),
      el('div', { class: 'bolinhas', 'aria-label': 'Cores: ' + p.cores.map(function (c) { return c[0]; }).join(', ') },
        p.cores.map(function (c) { return el('i', { style: 'background:' + c[1], title: c[0] }); }))
    ]);
    var comprar = el('button', { type: 'button', class: 'card-btn', 'aria-label': 'Comprar ' + p.nome, html: ICO_SACOLA + '<span>Comprar</span>' });
    comprar.addEventListener('click', function () { abrirProduto(p.id); });
    info.appendChild(comprar);
    return el('article', { class: 'card' }, [box, info]);
  }

  /* ---------- categorias ---------- */
  var ATALHOS = window.ATALHOS || [];

  /* ---------- vitrine da home: Destaques, Lançamentos, Mais vendidos ---------- */
  var VIT = (window.VITRINE || []).filter(function (v) { return v.ids && v.ids.length; });
  var trilho = $('#vitTrilho'), abas = [];
  function mostraAba(idx, foco) {
    var v = VIT[idx];
    abas.forEach(function (b, k) { b.setAttribute('aria-selected', k === idx ? 'true' : 'false'); b.tabIndex = k === idx ? 0 : -1; });
    trilho.setAttribute('aria-labelledby', 'aba-' + v.id);
    trilho.textContent = '';
    v.ids.forEach(function (id) { if (porId[id]) trilho.appendChild(cardProduto(porId[id])); });
    trilho.scrollLeft = 0;
    atualizaFavs();
    if (foco) abas[idx].focus();
  }
  VIT.forEach(function (v, k) {
    var b = el('button', { class: 'vit-aba', type: 'button', role: 'tab', id: 'aba-' + v.id, 'aria-controls': 'vitTrilho', text: v.nome });
    b.addEventListener('click', function () { mostraAba(k); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); mostraAba((k + 1) % VIT.length, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); mostraAba((k - 1 + VIT.length) % VIT.length, true); }
    });
    abas.push(b); $('#vitAbas').appendChild(b);
  });
  if (VIT.length) mostraAba(0);
  function rolaTrilho(dir) {
    var suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    trilho.scrollBy({ left: dir * trilho.clientWidth * 0.9, behavior: suave ? 'smooth' : 'auto' });
  }
  $('#vitAnt').addEventListener('click', function () { rolaTrilho(-1); });
  $('#vitProx').addEventListener('click', function () { rolaTrilho(1); });

  /* ---------- catálogo (página própria, aberta pelo menu e pelas categorias) ---------- */
  var filtros = [['todos', 'Todas as peças'], ['novidades', 'Novidades']].concat(CATS.map(function (c) { return [c.id, c.nome]; }), [['sale', 'Sale']]);
  filtros.forEach(function (f) {
    $('#filtros').appendChild(el('a', { class: 'chip', href: '#loja/' + f[0], 'data-f': f[0], text: f[0] === 'todos' ? 'Todas' : f[1] }));
  });
  function selecao(f) {
    var atalho = null, nome = null;
    ATALHOS.forEach(function (x) { if (x.id === f) atalho = x; });
    filtros.forEach(function (x) { if (x[0] === f) nome = x[1]; });
    if (!atalho && !nome) { f = 'todos'; nome = 'Todas as peças'; }
    var lista = PRODUTOS.filter(function (p) {
      if (atalho) {
        if (atalho.ids && atalho.ids.indexOf(p.id) > -1) return true;
        if (atalho.categoria && p.categoria !== atalho.categoria) return false;
        if (atalho.formas) return atalho.formas.indexOf(p.forma) > -1;
        return !!atalho.categoria;
      }
      if (f === 'todos') return true;
      if (f === 'novidades') return p.selo === 'Coleção Assinatura' || p.selo === 'Novo' || p.selo === 'Exclusivo' || p.selo === 'News da semana';
      if (f === 'sale') return !!p.precoDe;
      return p.categoria === f;
    });
    return { f: f, titulo: atalho ? atalho.nome : nome, lista: lista };
  }
  var selAtual = null;
  function desenhaCatalogo(f) {
    selAtual = selecao(f);
    var lista = selAtual.lista.slice(), ordem = $('#catOrdem').value;
    if (ordem === 'menor') lista.sort(function (a, b) { return a.preco - b.preco; });
    if (ordem === 'maior') lista.sort(function (a, b) { return b.preco - a.preco; });
    $('#tCatalogo').textContent = selAtual.titulo;
    $('#catMigalha').textContent = selAtual.titulo;
    $('#catQtd').textContent = lista.length === 1 ? '1 peça' : lista.length + ' peças';
    $$('#filtros .chip, #menu a').forEach(function (c) {
      var f = c.dataset.f || (c.getAttribute('href') || '').replace('#loja/', '');
      if (f === selAtual.f) c.setAttribute('aria-current', 'page'); else c.removeAttribute('aria-current');
    });
    var g = $('#grade'); g.textContent = '';
    if (!lista.length) {
      g.appendChild(el('p', { class: 'vazio' }, ['Nenhuma peça nesta seleção agora. ', el('a', { href: '#loja/todos', text: 'Ver todas as peças' })]));
    }
    lista.forEach(function (p) { g.appendChild(cardProduto(p)); });
    atualizaFavs();
  }
  $('#catOrdem').addEventListener('change', function () { if (selAtual) desenhaCatalogo(selAtual.f); });

  var tituloPagina = document.title;
  /* destino: vem do clique num link interno; sem ele, a rota sai do endereço (#...).
     posicoes: onde a cliente estava em cada página, para o Voltar devolver ao mesmo ponto */
  var hAtual = null, posicoes = {};
  function rota(e, destino) {
    var doClique = typeof destino === 'string';
    var h = doClique ? destino : decodeURIComponent(location.hash.replace(/^#/, ''));
    var peca = h.indexOf('peca/') === 0 ? porSlug[h.slice(5)] || porId[h.slice(5)] || null : null;
    if (h.indexOf('peca/') === 0 && !peca) h = 'loja/todos'; /* peça que saiu do catálogo */
    var naLoja = h === 'loja' || h.indexOf('loja/') === 0;
    var estavaFora = !$('#catalogo').hidden || !$('#peca').hidden;
    if (hAtual !== null) posicoes[hAtual] = window.scrollY;
    var volta = !doClique && posicoes[h] != null ? posicoes[h] : null;
    hAtual = h;
    fecharMenu();
    if (aberto && (naLoja || peca)) fecharPainel();
    $('#inicio').hidden = naLoja || !!peca; $('#catalogo').hidden = !naLoja; $('#peca').hidden = !peca;
    document.body.classList.toggle('inicio-on', !naLoja && !peca);
    if (!peca) tiraDadosPeca();
    if (naLoja) {
      desenhaCatalogo(h.slice(5) || 'todos');
      document.title = selAtual.titulo + ' | ' + L.nome;
      window.scrollTo({ top: volta || 0, behavior: 'instant' });
      $('#tCatalogo').focus({ preventScroll: true });
    } else if (peca) {
      $$('#menu a').forEach(function (c) { if (c.getAttribute('href') === '#loja/' + peca.categoria) c.setAttribute('aria-current', 'page'); else c.removeAttribute('aria-current'); });
      desenhaPeca(peca);
      document.title = peca.nome + ' | ' + L.nome;
      window.scrollTo({ top: volta || 0, behavior: 'instant' });
      $('#pgNome').focus({ preventScroll: true });
    } else {
      document.title = tituloPagina;
      $$('#menu a[aria-current]').forEach(function (c) { c.removeAttribute('aria-current'); });
      if (volta != null && estavaFora) { window.scrollTo({ top: volta, behavior: 'instant' }); return; }
      if (!estavaFora && !doClique) return;
      var jeito = estavaFora || semMovimento.matches ? 'instant' : 'smooth';
      var alvo = h && document.getElementById(h);
      if (alvo) alvo.scrollIntoView({ behavior: jeito }); else window.scrollTo({ top: 0, behavior: jeito });
      if (alvo && alvo.hasAttribute('tabindex')) alvo.focus({ preventScroll: true });
    }
  }
  var semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Vai para outra página do site (h sem o #) e guarda no endereço quando o navegador deixa */
  function irPara(h) {
    try {
      if (decodeURIComponent(location.hash.slice(1)) !== h) history.pushState(null, '', h ? '#' + h : location.pathname + location.search);
    } catch (x) { /* visualizador que não deixa mudar o endereço: a página troca do mesmo jeito */ }
    rota(null, h);
  }
  /* Links internos (#loja/vestidos, #peca/..., #monte, # do logo) tratados aqui, sem depender do
     endereço: assim o menu funciona também dentro de outra página ou de um visualizador */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-abrir') || a.hasAttribute('data-whats') || a.target) return;
    e.preventDefault();
    irPara(decodeURIComponent(a.getAttribute('href').slice(1)));
  });

  /* ---------- compre o look ---------- */
  var lookPecas = $('#lookPecas') ? window.LOOK.pecas.filter(function (id) { return porId[id]; }) : [];
  var somaLook = lookPecas.reduce(function (s, id) { return s + porId[id].preco; }, 0);
  if ($('#lookPecas')) lookPecas.forEach(function (id) {
    var p = porId[id];
    var b = el('button', { class: 'peca' }, [
      foto(el('div', { class: 'foto' }), p.img, p.forma, p.nome),
      el('div', null, [el('b', { text: p.nome }), el('span', { text: brl(p.preco) })])
    ]);
    b.addEventListener('click', function () { abrirProduto(id); });
    $('#lookPecas').appendChild(b);
  });
  if ($('#lookPecas')) {
    $('#lookDe').textContent = brl(somaLook);
    $('#lookPor').textContent = brl(somaLook * (1 - L.descontoLook / 100));
    $('#lookNota').textContent = L.descontoLook + '% off levando todas as peças';
    $('#levarLook').addEventListener('click', function () {
      iniciarFila(lookPecas.map(function (id) { return { id: id }; }));
    });
  }

  /* Coloca várias peças na sacola: as de tamanho único entram direto,
     as outras abrem uma a uma para a cliente escolher o tamanho. */
  function iniciarFila(itens) {
    var resto = [];
    itens.forEach(function (it) {
      var p = porId[it.id]; if (!p) return;
      if (p.tamanhos.length === 1) adicionar(p.id, it.cor || p.cores[0][0], p.tamanhos[0], 1);
      else resto.push(it);
    });
    if (resto.length) {
      toast('Escolha o tamanho de cada peça: o desconto entra sozinho na sacola');
      abrirProduto(resto[0].id, { fila: resto.slice(1), cor: resto[0].cor });
    } else { toast('Look completo na sacola'); abrirSacola(); }
  }

  /* ---------- monte seu look ---------- */
  var M = window.MONTE, partes = M.partes;
  var escolha = {}; /* parte -> { id, cor } */
  (function () {
    var salvo = ler('ac_monte', null);
    if (salvo === null) salvo = M.sugestao || {};
    partes.forEach(function (pt) {
      var it = salvo[pt.id], p = it && porId[it.id];
      if (p && pt.categorias.indexOf(p.categoria) > -1) escolha[pt.id] = { id: p.id, cor: p.cores.some(function (c) { return c[0] === it.cor; }) ? it.cor : p.cores[0][0] };
    });
  })();
  var parteAtiva = partes[0].id;
  $('#monteLead').textContent = 'Toque nas peças para vestir o look aqui na tela. Com ' + M.minimoDesconto + ' peças ou mais, o look inteiro sai com ' + L.descontoLook + '% off.';

  function slotMonte(pt, grande) {
    var it = escolha[pt.id], p = it && porId[it.id];
    /* o nome lido pelo leitor de tela começa pela ação e repete o texto visível */
    var b = el('button', { type: 'button', class: 'slot' + (grande ? ' slot-grande' : '') + (p ? ' cheio' : '') + (pt.id === parteAtiva ? ' ativo' : '') });
    b.appendChild(el('span', { class: 'sr', text: p ? 'Trocar ' + pt.nome + ': ' : 'Escolher ' }));
    var f = el('div', { class: 'foto' });
    if (p) foto(f, p.img, p.forma, ''); else { f.appendChild(ilustracao(pt.forma)); f.appendChild(el('span', { class: 'slot-mais', text: '+', 'aria-hidden': 'true' })); }
    b.appendChild(f);
    b.appendChild(el('span', { class: 'slot-nome', text: p ? p.nome : pt.nome }));
    b.appendChild(el('span', { class: 'slot-cor', text: p ? it.cor + ', ' + brl(p.preco) : pt.dica }));
    b.addEventListener('click', function () { parteAtiva = pt.id; desenhaMonte(); if (window.innerWidth < 900) $('#monteEscolha').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    var wrap = el('div', { class: 'slot-wrap' }, [b]);
    if (p) {
      var x = el('button', { type: 'button', class: 'slot-tirar', 'aria-label': 'Tirar ' + p.nome + ' do look', text: '×' });
      x.addEventListener('click', function () { delete escolha[pt.id]; parteAtiva = pt.id; salvaMonte(); });
      wrap.appendChild(x);
    }
    return wrap;
  }
  function salvaMonte() { gravar('ac_monte', escolha); desenhaMonte(); }
  function desenhaMonte() {
    var grande = $('#monteGrande'), grade = $('#monteGrade');
    grande.textContent = ''; grade.textContent = '';
    grande.appendChild(slotMonte(partes[0], true));
    partes.slice(1).forEach(function (pt) { grade.appendChild(slotMonte(pt, false)); });

    var pt = partes.filter(function (x) { return x.id === parteAtiva; })[0];
    $('#monteParteNome').textContent = pt.nome;
    $('#monteParteDica').textContent = '(' + pt.dica.toLowerCase() + ')';
    var abas = $('#monteAbas'); abas.textContent = '';
    partes.forEach(function (x) {
      var t = el('button', { type: 'button', role: 'tab', class: 'chip' + (escolha[x.id] ? ' feito' : ''), 'aria-selected': x.id === parteAtiva ? 'true' : 'false', text: x.nome });
      t.addEventListener('click', function () { parteAtiva = x.id; desenhaMonte(); });
      abas.appendChild(t);
    });
    var op = $('#monteOpcoes'); op.textContent = '';
    PRODUTOS.filter(function (p) { return pt.categorias.indexOf(p.categoria) > -1; }).forEach(function (p) {
      var sel = escolha[pt.id] && escolha[pt.id].id === p.id;
      var b = el('button', { type: 'button', class: 'opcao-look' + (sel ? ' sel' : ''), 'aria-pressed': sel ? 'true' : 'false' }, [
        foto(el('div', { class: 'foto' }), p.img, p.forma, p.nome),
        el('span', { class: 'ol-nome', text: p.nome }),
        el('span', { class: 'ol-preco', text: brl(p.preco) })
      ]);
      b.addEventListener('click', function () {
        if (sel) { delete escolha[pt.id]; } else {
          escolha[pt.id] = { id: p.id, cor: p.cores[0][0] };
          var prox = partes.filter(function (x) { return !escolha[x.id]; })[0];
          if (prox) parteAtiva = prox.id;
          toast(p.nome + ' no seu look');
        }
        salvaMonte();
      });
      op.appendChild(b);
    });

    var ids = partes.map(function (x) { return escolha[x.id]; }).filter(Boolean);
    var soma = ids.reduce(function (s, it) { return s + porId[it.id].preco; }, 0);
    var ganha = ids.length >= M.minimoDesconto;
    $('#monteDe').textContent = ganha ? brl(soma) : '';
    $('#montePor').textContent = ids.length ? brl(ganha ? soma * (1 - L.descontoLook / 100) : soma) : '';
    $('#monteNota').textContent = !ids.length ? 'Com ' + M.minimoDesconto + ' peças ou mais, o look sai com ' + L.descontoLook + '% off' : ganha ? L.descontoLook + '% off no look com ' + ids.length + ' peças' : 'Falta' + (M.minimoDesconto - ids.length > 1 ? 'm ' : ' ') + (M.minimoDesconto - ids.length) + ' peça' + (M.minimoDesconto - ids.length > 1 ? 's' : '') + ' para ganhar ' + L.descontoLook + '% off';
    $('#monteAdd').disabled = !ids.length;
    $('#monteLimpar').hidden = !ids.length;
    var msg = 'Olá! Montei este look no site, o que acham?\n\n' + ids.map(function (it) { var p = porId[it.id]; return '• ' + p.nome + ' (' + it.cor + ') ' + brl(p.preco); }).join('\n') + (ids.length ? '\n\nTotal: ' + brl(ganha ? soma * (1 - L.descontoLook / 100) : soma) : '');
    $('#monteWhats').href = linkWhats(msg);
  }
  $('#monteLimpar').addEventListener('click', function () { escolha = {}; parteAtiva = partes[0].id; salvaMonte(); });
  $('#monteAdd').addEventListener('click', function () {
    var itens = partes.map(function (x) { return escolha[x.id]; }).filter(Boolean);
    if (!itens.length) return;
    montado = itens.map(function (it) { return it.id; }); gravar('ac_montado', montado);
    iniciarFila(itens);
  });
  desenhaMonte();

  /* ---------- depoimentos: os de exemplo só aparecem no modo demonstração ---------- */
  (function () {
    var lista = (window.DEPOIMENTOS || []).filter(function (d) { return d && d.texto && (!d.exemplo || L.demonstracao); });
    if (!lista.length || !$('#depo')) return;
    $('#depoNota').hidden = !lista.some(function (d) { return d.exemplo; });
    lista.forEach(function (d) {
      var p = porId[d.peca];
      var fig = el('figure', { class: 'depo-item' }, [
        el('blockquote', null, [el('p', { text: d.texto })]),
        el('figcaption', null, [el('b', { text: d.nome }), d.cidade ? el('span', { text: d.cidade }) : null])
      ]);
      if (p) {
        var mini = foto(el('span', { class: 'foto depo-foto', 'data-enquadre': 'inteiro' }), p.img, p.forma, '');
        fig.appendChild(el('a', { class: 'depo-peca', href: '#peca/' + p.slug }, [mini, el('span', null, [el('small', { text: 'Comprou' }), el('span', { text: p.nome })])]));
      }
      $('#depoLista').appendChild(fig);
    });
    $('#depo').hidden = false;
  })();

  /* ---------- fotos dos momentos e do Instagram ---------- */
  $$('.mom-foto[data-produto]').forEach(function (f) {
    var p = porId[f.getAttribute('data-produto')];
    if (p) { f.setAttribute('data-enquadre', 'inteiro'); foto(f, p.img, p.forma, ''); }
  });
  ['ai-chemise', 'ai-vestido-azul', 'ai-camisa-laco', 'ai-macacao-vermelho', 'ai-calca-caramelo', 'ai-camisa-salvia'].forEach(function (id) {
    var p = porId[id]; if (!p || !$('#instaGrade')) return;
    var a = el('a', { class: 'foto', href: urlInsta, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Ver no Instagram', 'data-enquadre': 'inteiro' });
    foto(a, p.img, p.forma, '');
    $('#instaGrade').appendChild(a);
  });

  /* ---------- painéis (gavetas e modais) ---------- */
  var aberto = null, focoAntes = null;
  function abrir(id) {
    if (aberto) fecharPainel(true);
    aberto = $('#' + id); focoAntes = document.activeElement;
    aberto.hidden = false; $('#veu').hidden = false;
    document.body.classList.add('travado');
    var f = aberto.querySelector('input,button:not([data-fechar]),[href]'), painel = aberto;
    setTimeout(function () { if (!painel.hidden) (f || painel).focus({ preventScroll: true }); }, 60);
  }
  function fecharPainel(trocando) {
    if (!aberto) return;
    aberto.hidden = true; aberto = null;
    if (!trocando) {
      $('#veu').hidden = true; document.body.classList.remove('travado');
      if (focoAntes && focoAntes.focus) focoAntes.focus({ preventScroll: true });
    }
  }
  $('#veu').addEventListener('click', function () { fecharPainel(); fecharMenu(); });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-fechar]')) fecharPainel(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { fecharPainel(); fecharMenu(); }
    if (e.key === 'Tab' && aberto) { /* mantém o foco dentro do painel */
      var fs = $$('button:not([disabled]),[href],input,[tabindex="0"]', aberto).filter(function (n) { return n.offsetParent !== null; });
      if (!fs.length) return;
      var pri = fs[0], ult = fs[fs.length - 1];
      if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
      else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
    }
  });

  /* menu mobile */
  function fecharMenu() {
    var m = $('#menu'); if (!m.classList.contains('aberto')) return;
    m.classList.remove('aberto'); $('#abrirMenu').setAttribute('aria-expanded', 'false');
    if (!aberto) { $('#veu').hidden = true; document.body.classList.remove('travado'); }
  }
  $('#abrirMenu').addEventListener('click', function () {
    $('#menu').classList.add('aberto'); this.setAttribute('aria-expanded', 'true');
    $('#veu').hidden = false; document.body.classList.add('travado');
  });
  $('#fecharMenu').addEventListener('click', fecharMenu);

  /* ---------- modal de produto ---------- */
  var mp = { id: null, cor: null, tam: null, qtd: 1, fila: null };
  function abrirProduto(id, opc) {
    var p = porId[id]; if (!p) return;
    var corPedida = opc && opc.cor && p.cores.some(function (c) { return c[0] === opc.cor; }) ? opc.cor : p.cores[0][0];
    mp = { id: id, cor: corPedida, tam: p.tamanhos.length === 1 ? p.tamanhos[0] : null, qtd: 1, fila: (opc && opc.fila) || null };
    var box = $('#mpFoto'); box.textContent = ''; box.classList.remove('tem-foto');
    foto(box, p.img, p.forma, p.nome);
    $('#mpCat').textContent = nomeCat(p.categoria);
    $('#mpNome').textContent = p.nome;
    blocoPreco($('#mpPreco'), p);
    escolhas(p, mp, $('#mpCores'), $('#mpCorNome'), $('#mpTam'), $('#mpErro'));
    $('#mpQtd').textContent = '1'; $('#mpErro').textContent = '';
    $('#mpAdd').textContent = mp.fila ? (mp.fila.length ? 'Adicionar e ir para a próxima peça' : 'Adicionar e ver a sacola') : 'Adicionar à sacola';
    $('#mpWhats').href = linkWhats('Olá! Tenho uma dúvida sobre a peça "' + p.nome + '" que vi no site.');
    $('#mpWhats').target = '_blank'; $('#mpWhats').rel = 'noopener noreferrer';
    $('#mpPagina').href = '#peca/' + p.slug;
    abrir('modalProduto');
    mede('ver', [{ p: p, qtd: 1 }]);
  }
  /* preço, PIX e parcelas de uma peça */
  function blocoPreco(pb, p) {
    var pc = parcelas(p.preco); pb.textContent = '';
    pb.appendChild(el('div', { class: 'precos' }, [p.precoDe ? el('span', { class: 'de', text: brl(p.precoDe) }) : null, el('span', { class: 'por', text: brl(p.preco) })]));
    pb.appendChild(el('span', { class: 'pix', text: brl(precoPix(p.preco)) + ' no PIX (' + L.descontoPix + '% off)' }));
    pb.appendChild(el('span', { class: 'parc', text: 'ou ' + pc.n + 'x de ' + brl(pc.valor) + ' sem juros' }));
  }
  /* bolinhas de cor e botões de tamanho; a escolha fica em est (cor, tam) */
  function escolhas(p, est, cs, corNome, ts, erro) {
    cs.textContent = ''; ts.textContent = '';
    p.cores.forEach(function (c) {
      var b = el('button', { type: 'button', role: 'radio', 'aria-checked': c[0] === est.cor ? 'true' : 'false', 'aria-label': c[0], style: 'background:' + c[1] });
      b.addEventListener('click', function () { est.cor = c[0]; corNome.textContent = c[0]; $$('button', cs).forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); });
      cs.appendChild(b);
    });
    corNome.textContent = est.cor;
    p.tamanhos.forEach(function (t) {
      var b = el('button', { type: 'button', role: 'radio', 'aria-checked': t === est.tam ? 'true' : 'false', text: t });
      b.addEventListener('click', function () { est.tam = t; erro.textContent = ''; $$('button', ts).forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); });
      ts.appendChild(b);
    });
  }

  /* ---------- página da peça (#peca/<nome-da-peca>) ---------- */
  var DICAS = {
    vestidos: 'Vestido que resolve o look sozinho: com papete ou sandália durante o dia, com bota e casaco quando esfria.',
    conjuntos: 'Fica bonito com blusa lisa e calçado neutro no dia a dia, e com salto e bolsa estruturada à noite.',
    casacos: 'Vai por cima de vestido ou de alfaiataria e deixa qualquer look mais arrumado.',
    blusas: 'Combina com calça de alfaiataria, jeans ou saia, do trabalho ao fim de semana.',
    calcados: 'Fecha o look com vestido, com calça e com saia.',
    bolsas: 'Acompanha o dia inteiro e combina com looks claros e escuros.'
  };
  var COMBINA = { vestidos: ['calcados', 'bolsas', 'casacos'], conjuntos: ['blusas', 'calcados', 'bolsas'], casacos: ['vestidos', 'conjuntos', 'calcados'], blusas: ['conjuntos', 'calcados', 'bolsas'], calcados: ['vestidos', 'conjuntos', 'bolsas'], bolsas: ['vestidos', 'conjuntos', 'calcados'] };
  /* peças com foto de estúdio (as da vitrine) aparecem primeiro nas sugestões */
  var naVitrine = {};
  VIT.forEach(function (v) { v.ids.forEach(function (id) { naVitrine[id] = 1; }); });
  function sugestoes(cats, fora, quantas, giro) {
    var listas = cats.map(function (c) {
      var l = PRODUTOS.filter(function (x) { return x.categoria === c && fora.indexOf(x.id) < 0; });
      var boas = l.filter(function (x) { return naVitrine[x.id]; }), resto = l.filter(function (x) { return !naVitrine[x.id]; });
      boas = boas.slice(giro % (boas.length || 1)).concat(boas.slice(0, giro % (boas.length || 1)));
      return boas.concat(resto);
    });
    var out = [];
    for (var r = 0; out.length < quantas && r < 12; r++) listas.forEach(function (l) { if (l[r] && out.length < quantas && out.indexOf(l[r]) < 0) out.push(l[r]); });
    return out;
  }
  var pg = { id: null, cor: null, tam: null, qtd: 1 };
  function desenhaPeca(p) {
    pg = { id: p.id, cor: p.cores[0][0], tam: p.tamanhos.length === 1 ? p.tamanhos[0] : null, qtd: 1 };
    var giro = PRODUTOS.indexOf(p);
    var box = $('#pgFoto'); box.textContent = ''; box.classList.remove('tem-foto');
    foto(box, p.img, p.forma, p.nome);
    if (p.selo && p.selo !== 'Coleção Assinatura') box.appendChild(el('span', { class: 'card-selo', text: p.selo }));
    if (p.precoDe) box.appendChild(el('span', { class: 'card-selo off', text: '-' + Math.round((1 - p.preco / p.precoDe) * 100) + '%' }));
    $('#pgMigCat').textContent = nomeCat(p.categoria); $('#pgMigCat').href = '#loja/' + p.categoria;
    $('#pgMigNome').textContent = p.nome;
    $('#pgNome').textContent = p.nome;
    blocoPreco($('#pgPreco'), p);
    escolhas(p, pg, $('#pgCores'), $('#pgCorNome'), $('#pgTam'), $('#pgErro'));
    $('#pgQtd').textContent = '1'; $('#pgErro').textContent = '';
    $('#pgWhats').href = linkWhats('Olá! Tenho uma dúvida sobre a peça "' + p.nome + '" que vi no site.');
    $('#pgWhats').target = '_blank'; $('#pgWhats').rel = 'noopener noreferrer';
    $('#pgDesc').textContent = p.descricao || DICAS[p.categoria] || '';
    var pc = parcelas(p.preco), ficha = $('#pgFicha'); ficha.textContent = '';
    [['Cor', p.cores.map(function (c) { return c[0]; }).join(', ')],
     ['Tamanhos', p.tamanhos.join(', ')],
     ['Pagamento', brl(precoPix(p.preco)) + ' no PIX ou ' + pc.n + 'x de ' + brl(pc.valor) + ' sem juros'],
     ['Frete', p.preco >= L.freteGratisAcima ? 'Grátis para todo o Brasil' : 'Grátis nas compras acima de ' + brl(L.freteGratisAcima)]
    ].forEach(function (x) { ficha.appendChild(el('dt', { text: x[0] })); ficha.appendChild(el('dd', { text: x[1] })); });
    $('#pgMontar').hidden = !partes.some(function (x) { return x.categorias.indexOf(p.categoria) > -1; });
    var cats = p.categoria === 'conjuntos' && p.forma !== 'calca' ? ['calcados', 'bolsas', 'casacos'] : COMBINA[p.categoria] || [];
    var gl = $('#pgLook'); gl.textContent = '';
    sugestoes(cats, [p.id], 4, giro).forEach(function (x) { gl.appendChild(cardProduto(x)); });
    var gm = $('#pgParecidas'); gm.textContent = '';
    sugestoes([p.categoria], [p.id], 4, giro).forEach(function (x) { gm.appendChild(cardProduto(x)); });
    gm.parentNode.hidden = !gm.children.length;
    atualizaFavs();
    /* dados da peça para o Google (preço, foto, disponibilidade) */
    tiraDadosPeca();
    try {
      var ld = el('script', { type: 'application/ld+json', id: 'pgLd' });
      ld.textContent = JSON.stringify({
        '@context': 'https://schema.org', '@type': 'Product', name: p.nome,
        image: new URL(p.img, location.href).href, category: nomeCat(p.categoria),
        brand: { '@type': 'Brand', name: L.nome },
        offers: { '@type': 'Offer', url: new URL('#peca/' + p.slug, location.href).href, priceCurrency: 'BRL', price: p.preco.toFixed(2), availability: 'https://schema.org/InStock' }
      });
      document.head.appendChild(ld);
    } catch (x) { /* página aberta sem endereço próprio (visualizador) */ }
    mede('ver', [{ p: p, qtd: 1 }]);
  }
  function tiraDadosPeca() { var ld = $('#pgLd'); if (ld) ld.remove(); }
  $('#pgMenos').addEventListener('click', function () { pg.qtd = Math.max(1, pg.qtd - 1); $('#pgQtd').textContent = pg.qtd; });
  $('#pgMais').addEventListener('click', function () { pg.qtd = Math.min(10, pg.qtd + 1); $('#pgQtd').textContent = pg.qtd; });
  $('#pgAdd').addEventListener('click', function () {
    if (!pg.tam) {
      $('#pgErro').textContent = 'Escolha o tamanho para continuar.';
      $('#pgTam').scrollIntoView({ block: 'center', behavior: semMovimento.matches ? 'instant' : 'smooth' });
      return;
    }
    adicionar(pg.id, pg.cor, pg.tam, pg.qtd);
    abrirSacola();
  });
  $('#pgFav').addEventListener('click', function () { if (pg.id) alternaFav(pg.id); });
  $('#pgCompartilhar').addEventListener('click', function () {
    var p = porId[pg.id]; if (!p) return;
    var url = location.href.split('#')[0] + '#peca/' + p.slug;
    if (navigator.share && /^https?:/.test(url)) { navigator.share({ title: p.nome, text: p.nome + ' na ' + L.nome, url: url }).catch(function () {}); return; }
    if (navigator.clipboard && /^https?:/.test(url)) navigator.clipboard.writeText(url).then(function () { toast('Link da peça copiado'); }, function () { toast(url); });
    else toast('No site publicado, este botão copia o link da peça para mandar no WhatsApp e nos stories');
  });
  /* "Montar um look com esta peça": a peça entra no Monte seu look e a página desce até ele */
  $('#pgMontar').addEventListener('click', function () {
    var p = porId[pg.id]; if (!p) return;
    var pt = partes.filter(function (x) { return x.categorias.indexOf(p.categoria) > -1; })[0]; if (!pt) return;
    escolha[pt.id] = { id: p.id, cor: pg.cor };
    var prox = partes.filter(function (x) { return !escolha[x.id]; })[0];
    parteAtiva = prox ? prox.id : pt.id;
    salvaMonte();
    toast(p.nome + ' no seu look');
  });
  $('#mpMenos').addEventListener('click', function () { mp.qtd = Math.max(1, mp.qtd - 1); $('#mpQtd').textContent = mp.qtd; });
  $('#mpMais').addEventListener('click', function () { mp.qtd = Math.min(10, mp.qtd + 1); $('#mpQtd').textContent = mp.qtd; });
  $('#mpAdd').addEventListener('click', function () {
    if (!mp.tam) { $('#mpErro').textContent = 'Escolha o tamanho para continuar.'; return; }
    adicionar(mp.id, mp.cor, mp.tam, mp.qtd);
    if (mp.fila) {
      if (mp.fila.length) { abrirProduto(mp.fila[0].id, { fila: mp.fila.slice(1), cor: mp.fila[0].cor }); return; }
      toast('Look completo na sacola');
    }
    abrirSacola();
  });

  /* ---------- sacola ---------- */
  function valida(item) {
    var p = item && porId[item.id];
    if (!p) return null;
    var cor = p.cores.some(function (c) { return c[0] === item.cor; }) ? item.cor : p.cores[0][0];
    if (p.tamanhos.indexOf(item.tam) < 0) return null;
    var q = Math.max(1, Math.min(10, parseInt(item.qtd, 10) || 1));
    return { id: p.id, cor: cor, tam: item.tam, qtd: q };
  }
  var sacola = (ler('ac_sacola', []) || []).map(valida).filter(Boolean);
  var montado = (ler('ac_montado', []) || []).filter(function (id) { return porId[id]; });
  var cupom = ler('ac_cupom', null);
  if (cupom !== L.cupomBoasVindas.codigo) cupom = null;

  function adicionar(id, cor, tam, qtd) {
    var ex = sacola.filter(function (i) { return i.id === id && i.cor === cor && i.tam === tam; })[0];
    if (ex) ex.qtd = Math.min(10, ex.qtd + qtd); else sacola.push({ id: id, cor: cor, tam: tam, qtd: qtd });
    salvaSacola();
    mede('sacola', [{ p: porId[id], qtd: qtd }]);
  }
  function salvaSacola() { gravar('ac_sacola', sacola); desenhaSacola(); }

  function totais(pagamento) {
    var sub = sacola.reduce(function (s, i) { return s + porId[i.id].preco * i.qtd; }, 0);
    /* desconto do look: vale para o look da vitrine e para o look montado pela cliente,
       quando todas as peças dele estão na sacola (cada peça conta uma vez) */
    var naSacola = function (id) { return sacola.some(function (i) { return i.id === id; }); };
    var comDesconto = {};
    [lookPecas, montado].forEach(function (grupo) {
      var minimo = grupo === montado ? window.MONTE.minimoDesconto : 2;
      if (grupo.length >= minimo && grupo.every(naSacola)) grupo.forEach(function (id) { comDesconto[id] = true; });
    });
    var dLook = Object.keys(comDesconto).reduce(function (s, id) { return s + porId[id].preco; }, 0) * L.descontoLook / 100;
    var dCupom = cupom ? (sub - dLook) * L.cupomBoasVindas.desconto / 100 : 0;
    var parcial = sub - dLook - dCupom;
    var dPix = pagamento === 'PIX' ? parcial * L.descontoPix / 100 : 0;
    var freteGratis = sub - dLook - dCupom >= L.freteGratisAcima;
    return { sub: sub, dLook: dLook, dCupom: dCupom, dPix: dPix, total: parcial - dPix, parcial: parcial, freteGratis: freteGratis };
  }
  function linhasResumo(dl, t, comPix) {
    dl.textContent = '';
    function linha(a, b, cls) { dl.appendChild(el('dt', { class: cls || '', text: a })); dl.appendChild(el('dd', { class: cls || '', text: b })); }
    linha('Subtotal', brl(t.sub));
    if (t.dLook) linha('Desconto do look (' + L.descontoLook + '%)', '- ' + brl(t.dLook), 'desc');
    if (t.dCupom) linha('Cupom ' + cupom, '- ' + brl(t.dCupom), 'desc');
    if (comPix && t.dPix) linha('Desconto PIX (' + L.descontoPix + '%)', '- ' + brl(t.dPix), 'desc');
    linha('Frete', t.freteGratis ? 'Grátis' : 'Calculado no atendimento', t.freteGratis ? 'desc' : '');
    linha('Total', brl(comPix ? t.total : t.parcial), 'total');
    if (!comPix) {
      var pc = parcelas(t.parcial);
      dl.appendChild(el('dd', { class: 'nota', text: brl(precoPix(t.parcial)) + ' no PIX ou ' + pc.n + 'x de ' + brl(pc.valor) }));
    }
  }

  function desenhaSacola() {
    var qtd = sacola.reduce(function (s, i) { return s + i.qtd; }, 0);
    var b = $('#qtdSacola'); b.textContent = qtd; b.hidden = !qtd;
    $('#abrirSacola').setAttribute('aria-label', qtd ? 'Sacola de compras, ' + qtd + (qtd > 1 ? ' peças' : ' peça') : 'Sacola de compras');
    var lista = $('#sacolaItens'); lista.textContent = '';
    $('#sacolaPe').hidden = !sacola.length;
    var t = totais();
    var fb = $('#freteBarra'); fb.hidden = !sacola.length;
    var falta = L.freteGratisAcima - (t.sub - t.dLook - t.dCupom);
    fb.querySelector('p').textContent = '';
    if (falta > 0) { fb.querySelector('p').append('Faltam ', el('b', { text: brl(falta) }), ' para o frete grátis'); }
    else fb.querySelector('p').append(el('b', { text: 'Parabéns! Você ganhou frete grátis.' }));
    fb.querySelector('i').style.width = Math.min(100, (1 - Math.max(0, falta) / L.freteGratisAcima) * 100) + '%';

    if (!sacola.length) {
      var v = el('div', { class: 'sacola-vazia' });
      v.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
      v.appendChild(el('p', { text: 'Sua sacola está vazia' }));
      var bt = el('a', { class: 'btn', href: '#loja/novidades', text: 'Ver novidades' });
      bt.addEventListener('click', function () { fecharPainel(); });
      v.appendChild(bt);
      lista.appendChild(v);
      return;
    }
    sacola.forEach(function (i, idx) {
      var p = porId[i.id];
      var menos = el('button', { type: 'button', 'aria-label': 'Diminuir', text: '−' });
      var mais = el('button', { type: 'button', 'aria-label': 'Aumentar', text: '+' });
      menos.addEventListener('click', function () { if (i.qtd > 1) { i.qtd--; salvaSacola(); } });
      mais.addEventListener('click', function () { if (i.qtd < 10) { i.qtd++; salvaSacola(); } });
      var rem = el('button', { class: 'item-rem', text: 'Remover' });
      rem.addEventListener('click', function () { sacola.splice(idx, 1); salvaSacola(); });
      lista.appendChild(el('div', { class: 'item' }, [
        foto(el('div', { class: 'foto' }), p.img, p.forma, p.nome),
        el('div', null, [
          el('p', { class: 'item-nome', text: p.nome }),
          el('p', { class: 'item-var', text: i.cor + ', tamanho ' + i.tam }),
          el('div', { class: 'item-linha' }, [el('div', { class: 'qtd' }, [menos, el('output', { text: String(i.qtd) }), mais]), el('b', { text: brl(p.preco * i.qtd) })]),
          rem
        ])
      ]));
    });
    linhasResumo($('#resumo'), t, false);
    var cm = $('#cupomMsg');
    if (cupom) { cm.className = 'cupom-msg ok'; cm.textContent = 'Cupom ' + cupom + ' aplicado.'; }
  }
  function abrirSacola() { desenhaSacola(); abrir('sacola'); }
  $('#abrirSacola').addEventListener('click', abrirSacola);
  $('#voltarSacola').addEventListener('click', abrirSacola);

  aoEnviar($('#cupomForm'), function (e) {
    e.preventDefault();
    var c = $('#cupomCampo').value.trim().toUpperCase(), m = $('#cupomMsg');
    if (c === L.cupomBoasVindas.codigo) { cupom = c; gravar('ac_cupom', c); m.className = 'cupom-msg ok'; m.textContent = 'Cupom aplicado: ' + L.cupomBoasVindas.desconto + '% off.'; desenhaSacola(); }
    else { m.className = 'cupom-msg erro'; m.textContent = 'Cupom inválido ou expirado.'; }
  });

  /* ---------- favoritos (lista rápida via busca) ---------- */
  $('#abrirFavoritos').addEventListener('click', function () {
    if (!favs.length) { toast('Toque no coração das peças para salvar seus favoritos'); return; }
    abrir('busca'); $('#buscaCampo').value = ''; mostraBusca(favs.map(function (id) { return porId[id]; }), 'Seus favoritos');
  });

  /* ---------- busca ---------- */
  function normal(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  var SUGESTAO = 'Tente "vestido", "calça", "tricô" ou "bolsa".';
  function mostraBusca(lista, titulo, vazio) {
    var r = $('#buscaRes'); r.textContent = '';
    if (titulo) r.appendChild(el('p', { text: titulo }));
    if (!lista.length) { r.appendChild(el('p', { text: vazio || 'Nenhuma peça encontrada. ' + SUGESTAO })); return; }
    lista.forEach(function (p) { r.appendChild(cardProduto(p)); });
    atualizaFavs();
  }
  /* a busca usa o mesmo índice do atendimento: entende "vestido vermelho", "calça preta até 300", "algo para festa" */
  var buscaInteligente = null;
  $('#abrirBusca').addEventListener('click', function () { abrir('busca'); mostraBusca(PRODUTOS.slice(0, 4), 'Mais buscados'); });
  $('#buscaCampo').addEventListener('input', function () {
    var bruto = this.value.trim(), q = normal(bruto);
    if (q.length < 2) { mostraBusca(PRODUTOS.slice(0, 4), 'Mais buscados'); return; }
    var achou = buscaInteligente ? buscaInteligente(q.replace(/[!?.,;:()"]+/g, ' ')) : null;
    /* palavra digitada que nenhuma peça tem ("roxo"), escrita como a cliente digitou */
    var falta = achou && achou.semPeca && achou.semPeca.length ? bruto.split(/[\s,.;!?]+/).filter(function (w) { return achou.semPeca.indexOf(normal(w)) > -1; })[0] : null;
    if (achou && achou.pecas.length) {
      mostraBusca(achou.pecas.slice(0, 20), achou.ausente ? achou.ausente + ' a loja não tem agora. Veja outras opções:' : falta ? 'Nenhuma peça com "' + falta + '". Veja as mais parecidas:' : achou.parcial ? 'Não achamos tudo o que você escreveu. Veja as mais parecidas:' : null);
      return;
    }
    var lista = PRODUTOS.filter(function (p) { return normal(p.nome + ' ' + nomeCat(p.categoria)).indexOf(q) > -1; });
    mostraBusca(lista, null, achou && achou.ausente ? achou.ausente + ' a loja não tem no momento. ' + SUGESTAO : 'Nenhuma peça com "' + bruto + '". ' + SUGESTAO);
  });

  /* ---------- checkout ---------- */
  var fc = $('#formCheckout');
  var dadosSalvos = ler('ac_cliente', {});
  ['nome', 'fone', 'cep', 'numero', 'rua', 'comp', 'bairro', 'cidade'].forEach(function (k) { if (typeof dadosSalvos[k] === 'string') fc.elements[k].value = dadosSalvos[k].slice(0, 120); });
  function pagEscolhido() { return fc.elements.pag.value; }
  function desenhaResumoCheckout() { linhasResumo($('#resumoCheckout'), totais(pagEscolhido()), pagEscolhido() === 'PIX'); }
  $('#irCheckout').addEventListener('click', function () {
    if (!sacola.length) return;
    abrir('checkout'); desenhaResumoCheckout();
    mede('checkout', sacola.map(function (i) { return { p: porId[i.id], qtd: i.qtd }; }));
  });
  $$('input[name=pag]', fc).forEach(function (r) { r.addEventListener('change', desenhaResumoCheckout); });

  fc.elements.fone.addEventListener('input', function () {
    var d = this.value.replace(/\D/g, '').slice(0, 11);
    this.value = d.length > 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4) : d.length > 2 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d;
  });
  fc.elements.cep.addEventListener('input', function () {
    var d = this.value.replace(/\D/g, '').slice(0, 8);
    this.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
    if (d.length === 8) buscaCep(d);
  });
  function buscaCep(cep) {
    var msg = $('#cepMsg'); msg.textContent = 'Buscando endereço…';
    fetch('https://viacep.com.br/ws/' + cep + '/json/', { referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || d.erro) { msg.textContent = 'CEP não encontrado. Preencha o endereço manualmente.'; return; }
        if (d.logradouro) fc.elements.rua.value = String(d.logradouro).slice(0, 120);
        if (d.bairro) fc.elements.bairro.value = String(d.bairro).slice(0, 60);
        fc.elements.cidade.value = (String(d.localidade || '') + '/' + String(d.uf || '')).slice(0, 60);
        msg.textContent = ''; fc.elements.numero.focus();
      })
      .catch(function () { msg.textContent = 'Não foi possível buscar o CEP agora. Preencha manualmente.'; });
  }

  aoEnviar(fc, function (e) {
    e.preventDefault();
    var err = $('#erroCheckout'); err.textContent = '';
    var obrig = ['nome', 'fone', 'cep', 'numero', 'rua', 'bairro', 'cidade'], ok = true;
    obrig.forEach(function (k) {
      var inp = fc.elements[k], v = inp.value.trim();
      var bom = v.length > 1 && (k !== 'fone' || v.replace(/\D/g, '').length >= 10) && (k !== 'cep' || v.replace(/\D/g, '').length === 8);
      inp.classList.toggle('invalido', !bom); if (!bom) ok = false;
    });
    if (!ok) { err.textContent = 'Confira os campos destacados.'; return; }
    if (!fc.elements.aceite.checked) { err.textContent = 'Para continuar, aceite a Política de Privacidade.'; return; }
    if (!sacola.length) { err.textContent = 'Sua sacola está vazia.'; return; }

    var d = {}; ['nome', 'fone', 'cep', 'numero', 'rua', 'comp', 'bairro', 'cidade'].forEach(function (k) { d[k] = fc.elements[k].value.trim().replace(/[\r\n]+/g, ' '); });
    gravar('ac_cliente', d);
    var pag = pagEscolhido(), t = totais(pag);
    var codigo = 'AC' + Date.now().toString(36).toUpperCase().slice(-6);
    var linhas = [
      '*Novo pedido ' + codigo + '*', '',
      sacola.map(function (i) { var p = porId[i.id]; return '• ' + i.qtd + 'x ' + p.nome + ' (' + i.cor + ', ' + i.tam + ') ' + brl(p.preco * i.qtd); }).join('\n'), '',
      'Subtotal: ' + brl(t.sub)
    ];
    if (t.dLook) linhas.push('Desconto do look: -' + brl(t.dLook));
    if (t.dCupom) linhas.push('Cupom ' + cupom + ': -' + brl(t.dCupom));
    if (t.dPix) linhas.push('Desconto PIX: -' + brl(t.dPix));
    linhas.push('Frete: ' + (t.freteGratis ? 'Grátis' : 'a calcular'));
    linhas.push('*Total: ' + brl(pag === 'PIX' ? t.total : t.parcial) + '*');
    linhas.push('Pagamento: ' + pag, '', '*Entrega*', d.nome + ' · ' + d.fone, d.rua + ', ' + d.numero + (d.comp ? ' - ' + d.comp : ''), d.bairro + ' · ' + d.cidade + ' · CEP ' + d.cep);
    mede('pedido', sacola.map(function (i) { return { p: porId[i.id], qtd: i.qtd }; }), pag === 'PIX' ? t.total : t.parcial, codigo);
    var abriu = abreWhats(linkWhats(linhas.join('\n')), linhas.join('\n'), 'Pedido ' + codigo + ' pronto',
      'No site publicado, o pedido abre no WhatsApp da ' + L.nome + ' já escrito, assim. A loja confirma e manda a chave PIX ou o link de pagamento.');
    if (abriu) toast(semWhats ? 'Pedido ' + codigo + ' pronto. No WhatsApp, escolha a conversa e envie.' : 'Pedido ' + codigo + ' enviado! Finalize o pagamento no WhatsApp.');
  });

  /* Abre o WhatsApp numa aba nova. Se o navegador não deixar abrir (a prévia dentro de outro
     site, sem permissão para janelas), a mensagem aparece numa janela do jeito que chegaria */
  function abreWhats(url, msg, titulo, sub) {
    var w = null;
    try { w = window.open(url, '_blank'); } catch (x) { w = null; }
    if (w) { try { w.opener = null; } catch (x) { /* outra origem */ } return true; }
    mostraWhats(msg, titulo, sub);
    return false;
  }
  function mostraWhats(msg, titulo, sub) {
    $('#tZap').textContent = titulo || 'É esta mensagem que chega no WhatsApp da loja';
    $('#zapSub').textContent = sub || 'No site publicado, este botão abre o WhatsApp da ' + L.nome + ' com a mensagem já escrita. A cliente só aperta enviar.';
    var b = $('#zapBalao'); b.textContent = '';
    String(msg).split('\n').forEach(function (linha, i) {
      if (i) b.appendChild(el('br'));
      linha.split('*').forEach(function (parte, k) { if (parte) b.appendChild(k % 2 ? el('b', { text: parte }) : document.createTextNode(parte)); });
    });
    b.appendChild(el('span', { class: 'zap-hora', text: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) }));
    abrir('modalWhats');
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="https://wa.me/"]'); if (!a) return;
    mede('contato');
    e.preventDefault();
    var txt = ''; try { txt = new URL(a.href).searchParams.get('text') || ''; } catch (x) { /* link sem texto */ }
    abreWhats(a.href, txt);
  });

  /* links de WhatsApp gerais */
  $$('.link-whats[data-whats]').forEach(function (a) {
    a.href = linkWhats(a.getAttribute('data-whats')); a.target = '_blank'; a.rel = 'noopener noreferrer';
  });

  /* ---------- newsletter ---------- */
  aoEnviar($('#newsForm'), function (e) {
    e.preventDefault();
    var v = $('#newsEmail').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { $('#newsEmail').classList.add('invalido'); $('#newsEmail').focus(); return; }
    /* Para guardar os e-mails, ligue aqui a ferramenta de e-mail marketing da loja (ex.: Klaviyo, RD Station). */
    this.hidden = true;
    var ok = $('#newsOk'); ok.hidden = false; ok.textContent = 'Pronto! Use o cupom ';
    ok.appendChild(el('code', { text: L.cupomBoasVindas.codigo })); ok.append(' na sacola.');
  });

  /* ---------- páginas de informação ----------
     As regras da loja ficam escritas uma vez só, aqui: as páginas de informação, o chat e a IA do
     atendimento (n8n) leem destes mesmos textos. */
  var MEDIDAS = [ /* tamanho, busto, cintura, quadril (cm, de-até) */
    ['PP', [80, 84], [62, 66], [88, 92]], ['P', [85, 89], [67, 71], [93, 97]], ['M', [90, 95], [72, 77], [98, 103]],
    ['G', [96, 101], [78, 83], [104, 109]], ['GG', [102, 108], [84, 90], [110, 116]]
  ];
  var REGRA = {
    postagem: 'Pedidos com pagamento aprovado até 14h são postados no mesmo dia útil. Envio por Correios ou transportadora, com código de rastreio pelo WhatsApp.',
    frete: 'Frete grátis para compras acima de ' + brl(L.freteGratisAcima) + '.',
    trocaPrazo: 'Você tem até 7 dias corridos após o recebimento para trocar ou devolver (art. 49 do Código de Defesa do Consumidor).',
    trocaGratis: 'A primeira troca de cada pedido é por nossa conta. A peça deve estar sem uso, com etiqueta.',
    trocaComo: 'Chame no WhatsApp com o código do pedido e enviamos as instruções de postagem.',
    pagamento: 'PIX com ' + L.descontoPix + '% de desconto, cartão de crédito em até ' + L.parcelasSemJuros + 'x sem juros (parcela mínima de ' + brl(L.parcelaMinima) + ') e boleto.',
    pagSeguro: 'Nenhum dado de cartão é digitado neste site. O pagamento é feito por link seguro do processador de pagamentos ou por PIX, enviado pelo nosso atendimento.'
  };
  var INFO = {
    medidas: ['Tabela de medidas', [['p', 'Medidas do corpo em centímetros. Na dúvida entre dois tamanhos, chame no WhatsApp que ajudamos você.'],
      ['table', [['Tam.', 'Busto', 'Cintura', 'Quadril']].concat(MEDIDAS.map(function (m) { return [m[0], m[1].join('-'), m[2].join('-'), m[3].join('-')]; }))]]],
    trocas: ['Trocas e devoluções', [['p', REGRA.trocaPrazo], ['h3', 'Primeira troca grátis'], ['p', REGRA.trocaGratis], ['h3', 'Como solicitar'], ['p', REGRA.trocaComo]]],
    entrega: ['Prazos de entrega', [['p', REGRA.postagem], ['p', REGRA.frete]]],
    pagamento: ['Formas de pagamento', [['p', REGRA.pagamento], ['h3', 'Segurança'], ['p', REGRA.pagSeguro]]],
    sobre: ['Sobre a marca', [['p', L.nome + ' nasceu da vontade de vestir mulheres reais com elegância, conforto e personalidade. Cada peça é escolhida a dedo, pensando em caimento, tecido e versatilidade.']]],
    privacidade: ['Política de privacidade', [['p', 'Tratamos seus dados conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).'], ['h3', 'O que coletamos'], ['p', 'Nome, telefone e endereço informados no pedido, usados só para entregar sua compra e falar com você sobre ela.'], ['h3', 'Onde fica'], ['p', 'Sua sacola e seus dados de entrega ficam salvos apenas no seu próprio navegador, para agilizar a próxima compra. Você pode apagá-los limpando os dados do site.'], ['h3', 'Seus direitos'], ['p', 'Você pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento ' + (dadoReal(L.email) ? 'pelo e-mail ' + L.email : 'pelo WhatsApp da loja') + '.']].concat(temMedicao ? [['h3', 'Cookies de medição'], ['p', 'Com a sua permissão no aviso de cookies, usamos o Pixel da Meta e o Google Analytics para contar as visitas e mostrar nossas ofertas no Instagram e no Google. Sem a permissão, eles não são carregados.']] : []).concat(urlIA ? [['h3', 'Atendimento automático'], ['p', 'As perguntas escritas no atendimento do site vão para o sistema de atendimento da loja e para um serviço de inteligência artificial, só para gerar a resposta. Não escreva ali dados de cartão, senhas ou documentos.']] : [])],
    termos: ['Termos de uso', [['p', 'Preços e condições podem mudar sem aviso e valem os do momento do pedido. As imagens são ilustrativas; cores podem variar conforme a tela. Pedidos são confirmados após a aprovação do pagamento.']]]
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-abrir]'); if (!a) return;
    e.preventDefault();
    var info = INFO[a.getAttribute('data-abrir')]; if (!info) return;
    var c = $('#infoCorpo'); c.textContent = '';
    c.appendChild(el('h2', { id: 'infoTitulo', text: info[0] }));
    info[1].forEach(function (b) {
      if (b[0] === 'table') {
        var tb = el('table'); b[1].forEach(function (r, i) { tb.appendChild(el('tr', null, r.map(function (x) { return el(i ? 'td' : 'th', { text: x }); }))); });
        c.appendChild(tb);
      } else c.appendChild(el(b[0], { text: b[1] }));
    });
    abrir('modalInfo');
  });

  /* =========================================================================
     ATENDIMENTO (chat)
     Responde na hora com os dados do próprio site: tamanhos, frete, trocas, pagamento,
     descontos e as peças do catálogo. Para fechar a compra, ou quando não sabe a resposta,
     passa a conversa para o WhatsApp da loja com o resumo já escrito.
     Com o endereço do n8n em loja.js (chatbot), as perguntas vão para a IA da loja; se a
     IA não responder, o chat volta a responder sozinho.
     ========================================================================= */
  (function () {
    var chat = $('#chat'); if (!chat) return;
    var msgs = $('#chatMsgs'), campo = $('#chatCampo'), botao = $('#chatAbrir');
    var historico = [], interesse = [], ultimaPeca = null, esperando = null, ocupado = false;
    function marcaInteresse(p) { if (!p) return; var i = interesse.indexOf(p.id); if (i > -1) interesse.splice(i, 1); interesse.push(p.id); }
    var tamanhoAchado = null, perguntasIA = 0;
    var sessao = 'site-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    function celular() { return window.matchMedia('(max-width: 720px)').matches; }
    function pecaAtual() { return !$('#peca').hidden && pg.id ? porId[pg.id] : null; }
    function pecaContexto() { return pecaAtual() || (ultimaPeca && porId[ultimaPeca]) || null; }
    function lista(a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a.join(''); }
    function ehRoupa(p) { return p && p.categoria !== 'calcados' && p.categoria !== 'bolsas'; }

    /* ---------- desenho das mensagens ---------- */
    function rolaFim() { msgs.scrollTop = msgs.scrollHeight; }
    function negrito(alvo, s) {
      String(s).split('**').forEach(function (parte, k) { if (parte) alvo.appendChild(k % 2 ? el('b', { text: parte }) : document.createTextNode(parte)); });
    }
    /* texto da IA: só negrito e links (do próprio site ou https); nada entra como HTML */
    var RE_LINK = /\[([^\]\n]{1,90})\]\(((?:https:\/\/|#)[^\s)]+)\)|(https:\/\/[^\s<>()]*[^\s<>().,;:!?])|(#peca\/[a-z0-9-]+)/g;
    function textoComLinks(alvo, linha) {
      var ult = 0, m; RE_LINK.lastIndex = 0;
      while ((m = RE_LINK.exec(linha))) {
        negrito(alvo, linha.slice(ult, m.index));
        var href = m[2] || m[3] || m[4], txt = m[1];
        if (!txt) { var x = m[4] && porSlug[m[4].slice(6)]; txt = x ? x.nome : href; }
        alvo.appendChild(href.charAt(0) === '#' ? el('a', { href: href, text: txt }) : el('a', { href: href, text: txt, target: '_blank', rel: 'noopener noreferrer' }));
        ult = RE_LINK.lastIndex;
      }
      negrito(alvo, linha.slice(ult));
    }
    function paragrafos(alvo, texto, comLinks) {
      String(texto).split(/\n{2,}/).forEach(function (bloco) {
        var p = el('p');
        bloco.split('\n').forEach(function (linha, i) {
          if (i) p.appendChild(el('br'));
          linha = linha.replace(/^\s*[-*]\s+/, '• ');
          if (comLinks) textoComLinks(p, linha); else negrito(p, linha);
        });
        alvo.appendChild(p);
      });
    }
    function miniPecas(pecas) {
      var w = el('div', { class: 'chat-pecas' });
      pecas.forEach(function (p) {
        var pc = parcelas(p.preco);
        var preco = el('span', { class: 'chat-peca-preco' }, [p.precoDe ? el('s', { text: brl(p.precoDe) }) : null, brl(p.preco)]);
        w.appendChild(el('a', { class: 'chat-peca', href: '#peca/' + p.slug }, [
          foto(el('span', { class: 'foto chat-foto', 'data-enquadre': 'inteiro' }), p.img, p.forma, ''),
          el('span', { class: 'chat-peca-info' }, [el('b', { text: p.nome }), preco, el('small', { text: pc.n + 'x de ' + brl(pc.valor) + ' ou ' + brl(precoPix(p.preco)) + ' no PIX' })])
        ]));
      });
      if (pecas.length === 1) ultimaPeca = pecas[0].id;
      return w;
    }
    var SVG_WHATS = $('.chat-whats svg').outerHTML; /* o mesmo ícone do rodapé do chat */
    function botaoWhats() {
      var a = el('a', { class: 'btn btn-bloco chat-btn-whats chat-whats-link', href: '#', target: '_blank', rel: 'noopener noreferrer' });
      a.innerHTML = SVG_WHATS; /* ícone fixo do próprio site */
      a.appendChild(document.createTextNode('Continuar no WhatsApp'));
      return a;
    }
    function chips(textos) {
      var w = el('div', { class: 'chat-chips', role: 'group', 'aria-label': 'Sugestões de pergunta' });
      textos.forEach(function (s) {
        var b = el('button', { type: 'button', class: 'chat-chip', text: s });
        b.addEventListener('click', function () { envia(s); });
        w.appendChild(b);
      });
      return w;
    }
    function balaoCliente(texto) {
      msgs.appendChild(el('div', { class: 'chat-msg chat-cliente' }, [el('p', { text: texto })]));
      rolaFim();
    }
    /* r: { partes: [texto], pecas: [peça], acoes: [{ texto, ir | info }], whats, chips, ia } */
    function balaoLoja(r) {
      var b = el('div', { class: 'chat-msg chat-loja' });
      r.partes.forEach(function (t) { paragrafos(b, t, r.ia); });
      if (r.pecas && r.pecas.length) b.appendChild(miniPecas(r.pecas));
      if (r.acoes && r.acoes.length) {
        var ac = el('div', { class: 'chat-acoes' });
        r.acoes.forEach(function (a) {
          if (a.tam) {
            var bt = el('button', { type: 'button', class: 'chat-acao chat-acao-cheia', text: a.texto });
            bt.addEventListener('click', function () { marcaTamanho(a.tam); });
            ac.appendChild(bt);
          } else ac.appendChild(a.info ? el('button', { type: 'button', class: 'chat-acao', 'data-abrir': a.info, text: a.texto }) : el('a', { class: 'chat-acao', href: '#' + a.ir, text: a.texto }));
        });
        b.appendChild(ac);
      }
      if (r.whats) b.appendChild(botaoWhats());
      msgs.appendChild(b);
      if (r.chips && r.chips.length) msgs.appendChild(chips(r.chips));
      historico.push({ quem: 'loja', texto: r.partes.join(' ') });
      rolaFim();
    }
    /* marca o tamanho na página da peça aberta, para a cliente só adicionar à sacola */
    function marcaTamanho(tam) {
      var b = $$('#pgTam button').filter(function (x) { return x.textContent.trim() === tam; })[0];
      if (!b || !pecaAtual()) return;
      b.click();
      toast('Tamanho ' + tam + ' marcado. É só adicionar à sacola.');
      if (celular()) { fechaChat(true); $('#pgTam').scrollIntoView({ block: 'center', behavior: semMovimento.matches ? 'instant' : 'smooth' }); }
    }
    function digitando() {
      var d = el('div', { class: 'chat-msg chat-loja chat-digitando', 'aria-hidden': 'true' }, [el('i'), el('i'), el('i')]);
      msgs.appendChild(d); rolaFim(); return d;
    }

    /* ---------- o resumo que vai para o WhatsApp ---------- */
    function resumoWhats() {
      var p = pecaAtual();
      var perguntas = historico.filter(function (h) { return h.quem === 'cliente'; }).map(function (h) { return h.texto; }).slice(-4);
      if (!perguntas.length) return p ? 'Olá! Vim pelo site e tenho uma dúvida sobre a peça "' + p.nome + '".' : 'Olá! Vim pelo site e gostaria de ajuda para escolher uma peça.';
      var ids = interesse.slice().reverse();
      if (p) ids = [p.id].concat(ids.filter(function (id) { return id !== p.id; }));
      var linhas = ['Olá! Vim pelo site e conversei com a assistente virtual.', '', '*O que eu perguntei:*'];
      perguntas.forEach(function (q) { linhas.push('• ' + q.slice(0, 160)); });
      if (ids.length) {
        linhas.push('', ids.length > 1 ? '*Peças que me interessaram:*' : '*Peça que me interessou:*');
        ids.slice(0, 4).forEach(function (id) { linhas.push('• ' + porId[id].nome + ' (' + brl(porId[id].preco) + ')'); });
      }
      if (tamanhoAchado) linhas.push('', 'Meu tamanho pela tabela de medidas: *' + tamanhoAchado + '*');
      linhas.push('', 'Pode me ajudar?');
      return linhas.join('\n');
    }
    /* o link é montado na hora do clique, com a conversa até ali */
    chat.addEventListener('click', function (e) {
      var w = e.target.closest('.chat-whats, .chat-whats-link');
      if (w) w.href = linkWhats(resumoWhats());
      var cp = e.target.closest('.chat-peca');
      if (cp) marcaInteresse(porSlug[cp.getAttribute('href').slice(6)]);
      var a = e.target.closest('a[href^="#"], [data-abrir]');
      if (a && !a.hasAttribute('data-abrir') && celular()) fechaChat(true); /* no celular o chat cobre a página */
    });

    /* ---------- tamanho pelas medidas ---------- */
    var NOMES_MED = ['busto', 'cintura', 'quadril'];
    function leMedidas(t) {
      var v = [null, null, null], achou = false;
      NOMES_MED.forEach(function (n, k) {
        var m = t.match(new RegExp(n + '\\D{0,12}?(\\d{2,3}(?:[.,]\\d)?)'));
        if (m) { v[k] = parseFloat(m[1].replace(',', '.')); achou = true; }
      });
      if (!achou && esperando === 'medidas') {
        var nums = (t.match(/\b\d{2,3}(?:[.,]\d)?\b/g) || []).map(function (x) { return parseFloat(x.replace(',', '.')); });
        if (nums.length >= 2 && nums.length <= 3) { v = [nums[0], nums[1], nums[2] || null]; achou = true; }
      }
      if (!achou) return null;
      var faixa = [[55, 160], [40, 150], [60, 170]];
      v = v.map(function (x, k) { return x && x >= faixa[k][0] && x <= faixa[k][1] ? x : null; });
      return v.some(Boolean) ? v : null;
    }
    function tamanhoDe(k, v) {
      var i = 0; while (i < MEDIDAS.length - 1 && v > MEDIDAS[i][k + 1][1]) i++;
      return { i: i, acima: v > MEDIDAS[MEDIDAS.length - 1][k + 1][1], abaixo: v < MEDIDAS[0][k + 1][0] };
    }
    function respTamanho(r, v, p) {
      var res = [];
      v.forEach(function (x, k) { if (x) res.push({ k: k, v: x, t: tamanhoDe(k, x) }); });
      var ditas = res.map(function (x) { return NOMES_MED[x.k] + ' ' + String(x.v).replace('.', ','); });
      var maior = Math.max.apply(null, res.map(function (x) { return x.t.i; }));
      var iguais = res.every(function (x) { return x.t.i === res[0].t.i; });
      /* para a peça aberta, vale a medida que manda nela */
      var vale = maior;
      if (p && ehRoupa(p)) {
        var conta = p.categoria === 'blusas' || p.categoria === 'casacos' ? [0] : p.forma === 'calca' ? [1, 2] : [0, 1, 2];
        var daPeca = res.filter(function (x) { return conta.indexOf(x.k) > -1; });
        if (daPeca.length) vale = Math.max.apply(null, daPeca.map(function (x) { return x.t.i; }));
      }
      var tam = MEDIDAS[vale][0];
      if (res.some(function (x) { return x.t.acima; })) {
        r.partes.push('Com ' + lista(ditas) + ', suas medidas passam um pouco da nossa tabela, que vai até o GG (busto 108, cintura 90 e quadril 116). Vale chamar a equipe no WhatsApp: algumas peças têm modelagem mais ampla e elas te dizem quais.');
        r.whats = true; esperando = null; return;
      }
      tamanhoAchado = tam;
      if (iguais) r.partes.push('Com ' + lista(ditas) + ', o seu tamanho aqui é o **' + tam + '**.');
      else r.partes.push('Suas medidas caem em tamanhos diferentes: ' + lista(res.map(function (x) { return NOMES_MED[x.k] + ' ' + MEDIDAS[x.t.i][0]; })) + '. Em blusas e vestidos vale o do busto; em calças, o do quadril. Na dúvida, o maior é o mais seguro: **' + MEDIDAS[maior][0] + '**.');
      if (res.some(function (x) { return x.t.abaixo; })) r.partes.push('Como alguma medida fica abaixo do PP, ele pode ficar um pouco folgado.');
      if (p && ehRoupa(p)) {
        if (p.tamanhos.indexOf(tam) > -1) {
          if (p === pecaAtual()) { if (!iguais) r.partes.push('Para a peça **' + p.nome + '**, eu iria de **' + tam + '**.'); r.acoes.push({ texto: 'Marcar o ' + tam + ' na peça', tam: tam }); }
          else r.partes.push((iguais ? '' : 'Para a peça **' + p.nome + '**, eu iria de **' + tam + '**. ') + 'É só escolher o ' + tam + ' na página da peça.');
        }
        else r.partes.push('A peça **' + p.nome + '** vem em ' + lista(p.tamanhos) + ', então o seu tamanho não está nela. A equipe pode indicar uma parecida no WhatsApp.');
      }
      var falta = NOMES_MED.filter(function (n, k) { return !v[k]; });
      if (falta.length) { r.partes.push('Se puder, me passa também ' + lista(falta) + ' para eu confirmar.'); esperando = 'medidas'; }
      else esperando = null;
    }
    var NUMERACAO = { 34: 'PP', 36: 'PP', 38: 'P', 40: 'M', 42: 'G', 44: 'GG', 46: 'GG' };

    /* ---------- busca de peças pela conversa ---------- */
    var PARADAS = {};
    ('a o as os um uma uns umas de do da dos das para pra pro com sem e ou que qual quais quanto quantos quanta tem tens teria ter voce voces vc vcs eu me mim meu minha minhas meus quero queria gostaria preciso procuro procurando busco algum alguma alguns algumas mais menos muito muita bem bom boa ola oi por favor pfv pf mostra mostrar mostre ver vi tipo coisa coisas peca pecas roupa roupas modelo modelos site loja aqui ai la isso esse essa esses essas este esta estes estas tambem ja so sobre como onde quando no na nos nas em num numa ate tudo nada vai vou ficar fica seria sera estou to ta usar uso cor cores opcao opcoes indica indicar recomenda sugestao sugere algo').split(' ').forEach(function (w) { PARADAS[w] = 1; });
    var SINONIMO = { sapato: 'calcados', sapatos: 'calcados', calcado: 'calcados', sandalia: 'papete', sandalias: 'papete', rasteira: 'papete', rasteirinha: 'papete', vestidinho: 'vestido', blusinha: 'blusa', camiseta: 'blusa', casaquinho: 'casaco', cardigan: 'cardiga', bolsinha: 'bolsa', clutch: 'bolsa', branca: 'branco', nude: 'bege' };
    var AUSENTES = { saia: 'Saia', saias: 'Saia', short: 'Short', shorts: 'Short', bermuda: 'Bermuda', jeans: 'Jeans', biquini: 'Biquíni', maio: 'Maiô', body: 'Body', regata: 'Regata', tenis: 'Tênis', moletom: 'Moletom', blazer: 'Blazer', legging: 'Legging', pijama: 'Pijama', lingerie: 'Lingerie', cinto: 'Cinto', oculos: 'Óculos', brinco: 'Brinco', brincos: 'Brinco', colar: 'Colar', chapeu: 'Chapéu', sapatilha: 'Sapatilha', scarpin: 'Scarpin', salto: 'Salto', mocassim: 'Mocassim', tamanco: 'Tamanco' };
    var OCASIAO = {
      festa: ['a-festa', 'Para festa'], casamento: ['a-festa', 'Para casamento'], formatura: ['a-festa', 'Para formatura'], batizado: ['a-festa', 'Para batizado'],
      aniversario: ['a-festa', 'Para aniversário'], evento: ['a-festa', 'Para evento'], jantar: ['a-festa', 'Para jantar'], madrinha: ['a-festa', 'Para madrinha'],
      convidada: ['a-festa', 'Para convidada'], balada: ['a-festa', 'Para a balada'], noite: ['a-festa', 'Para a noite'],
      trabalho: ['a-alfaiataria', 'Para o trabalho'], trabalhar: ['a-alfaiataria', 'Para trabalhar'], escritorio: ['a-alfaiataria', 'Para o escritório'], reuniao: ['a-alfaiataria', 'Para reunião'],
      entrevista: ['a-alfaiataria', 'Para entrevista'], social: ['a-alfaiataria', 'Social'], alfaiataria: ['a-alfaiataria', 'De alfaiataria'],
      frio: ['frio', 'Para o frio'], inverno: ['frio', 'Para o inverno'], serra: ['frio', 'Para a serra'],
      verao: ['verao', 'Para o verão'], praia: ['verao', 'Para a praia'], calor: ['verao', 'Para o calor'],
      floral: ['a-florais', 'Nos florais e estampados'], florido: ['a-florais', 'Nos florais'], estampado: ['a-florais', 'Nos estampados'], estampa: ['a-florais', 'Nos estampados']
    };
    function idsOcasiao(k) {
      if (k === 'frio') return PRODUTOS.filter(function (p) { return p.categoria === 'casacos' || /trico|sueter|cardiga/.test(normal(p.nome)); }).map(function (p) { return p.id; });
      if (k === 'verao') return ['farm-floral', 'longo-amarelo', 'macacao-lima', 'vestido-offwhite', 'vestido-rosa', 'ai-vestido-azul', 'conjunto-laranja', 'sandalia'];
      return selecao(k).lista.map(function (p) { return p.id; });
    }
    var LINK_OCASIAO = { frio: 'loja/casacos', verao: 'loja/a-florais' };
    var FAMILIA = { salvia: 'verde', menta: 'verde', lima: 'verde', oliva: 'verde', caramelo: 'marrom', chocolate: 'marrom', cafe: 'marrom', onca: 'marrom animal', bege: 'nude', creme: 'branco claro', off: 'branco claro', royal: 'azul', floral: 'florido estampado', estampa: 'estampado' };
    var SEM_CORTE = { calca: 1, bota: 1, saia: 1, blusa: 1, bolsa: 1, papete: 1, lima: 1, rosa: 1, menta: 1, cafe: 1, onca: 1, gola: 1, pelo: 1 };
    var palavras = {}, palavrasNome = {};
    PRODUTOS.forEach(function (p) {
      palavrasNome[p.id] = normal(p.nome).split(/[^a-z0-9]+/).filter(Boolean);
      var s = normal([p.nome, nomeCat(p.categoria), p.cores.map(function (c) { return c[0]; }).join(' '), p.selo || ''].join(' '));
      Object.keys(FAMILIA).forEach(function (f) { if (s.indexOf(f) > -1) s += ' ' + FAMILIA[f]; });
      palavras[p.id] = s.split(/[^a-z0-9]+/).filter(Boolean);
    });
    function raiz(w) {
      if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
      if (/oe$/.test(w)) w = w.slice(0, -2) + 'ao'; /* macacoes */
      if (!SEM_CORTE[w] && w.length > 4 && /[ao]$/.test(w)) w = w.slice(0, -1);
      return w;
    }
    function bate(p, r, soNome) {
      return (soNome ? palavrasNome : palavras)[p.id].some(function (w) { return SEM_CORTE[r] ? w === r || w === r + 's' : w.indexOf(r) === 0; });
    }
    function buscaPecas(t) {
      var limpo = t.replace(/\b(bom dia|boa tarde|boa noite)\b/g, ' ');
      var mp = limpo.match(/\b(?:ate|abaixo de|menos de|no maximo|maximo de|por ate)\s*(?:r\s*\$?\s*)?(\d{2,4})\b/);
      var teto = mp ? +mp[1] : null;
      var barato = /\b(barat\w*|em conta|menor preco|economic\w*)\b/.test(limpo);
      var tam = (limpo.match(/\b(?:tamanho|tam|no|na|numero)\s+(pp|p|m|g|gg|3[4-9])\b/) || [])[1];
      var ocas = null, termos = [], ausente = null, semPeca = [], origem = {};
      limpo.split(/[^a-z0-9]+/).forEach(function (w) {
        if (!w) return;
        if (OCASIAO[w]) { ocas = ocas || OCASIAO[w]; return; }
        if (AUSENTES[w]) { ausente = ausente || AUSENTES[w]; return; }
        if (w.length < 3 || PARADAS[w] || /^\d+$/.test(w)) return;
        var r = raiz(SINONIMO[w] || w); origem[r] = w; termos.push(r);
      });
      /* só contam as palavras que existem em alguma peça ("frete", "troca" não); as outras vão em semPeca */
      termos = termos.filter(function (r, i) {
        if (termos.indexOf(r) !== i) return false;
        if (PRODUTOS.some(function (p) { return bate(p, r); })) return true;
        semPeca.push(origem[r]); return false;
      });
      if (!termos.length && !ocas && !teto && !barato) return ausente ? { ausente: ausente, semPeca: semPeca, pecas: [] } : null;
      function acha(base) {
        var pontos = base.map(function (p, i) { return { p: p, n: termos.filter(function (r) { return bate(p, r); }).length, nn: termos.filter(function (r) { return bate(p, r, true); }).length, i: i }; });
        if (!termos.length) return pontos;
        var todas = pontos.filter(function (x) { return x.n === termos.length; });
        return todas.length ? todas : pontos.filter(function (x) { return x.n > 0; });
      }
      var achadas = acha(ocas ? idsOcasiao(ocas[0]).map(function (id) { return porId[id]; }).filter(Boolean) : PRODUTOS.slice());
      if (ocas && termos.length && !achadas.length) { ocas = null; achadas = acha(PRODUTOS.slice()); }
      if (teto) achadas = achadas.filter(function (x) { return x.p.preco <= teto; });
      if (tam) achadas = achadas.filter(function (x) { return x.p.tamanhos.indexOf(tam.toUpperCase()) > -1; });
      achadas.sort(function (a, b) {
        return (b.n - a.n) || (b.nn - a.nn) || (barato || teto ? a.p.preco - b.p.preco : 0) || ((naVitrine[b.p.id] ? 1 : 0) - (naVitrine[a.p.id] ? 1 : 0)) || (a.i - b.i);
      });
      var parcial = termos.length > 0 && achadas.length > 0 && achadas[0].n < termos.length;
      var pecas = achadas.map(function (x) { return x.p; });
      var cats = pecas.map(function (p) { return p.categoria; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
      var link = ocas ? (LINK_OCASIAO[ocas[0]] || 'loja/' + ocas[0]) : cats.length === 1 ? 'loja/' + cats[0] : null;
      return {
        pecas: pecas, teto: teto, tam: tam && tam.toUpperCase(), ocas: ocas, ausente: ausente, barato: barato, link: link, parcial: parcial, semPeca: semPeca,
        exato: !!link && link.indexOf('loja/') === 0 && selecao(link.slice(5)).lista.length === pecas.length /* o link mostra as mesmas peças */
      };
    }

    buscaInteligente = buscaPecas; /* a lupa do topo usa a mesma busca */

    /* ---------- o que a cliente quis dizer ---------- */
    var R = {
      humano: /\b(atendente|humano|human[ao]|pessoa|vendedor[a]?|consultora?|falar com (alguem|voces?|a loja|a equipe|uma pessoa)|whats(app)?|zap|wpp|ligar|telefone|contato)\b/,
      obrigado: /\b(obrigad[ao]s?|valeu|brigad[ao]|agradeco|grata|grato)\b/,
      ola: /^(oi+e?|ola+|bom dia|boa tarde|boa noite|e ai|eai|hey|opa|tudo bem)\b/,
      tamanho: /\b(tamanho|tamanhos|medida|medidas|tabela|vestir|veste|visto|serve|servir|cabe|caber|numeracao|manequim|caimento|modelagem|apertad[ao]|larg[ao]|folgad[ao]|justo|justa)\b/,
      frete: /\b(frete|entrega|entregam|entregar|envio|enviam|enviar|prazo|chega|chegar|demora|correios?|rastreio|rastrear|postagem|postam|transportadora|sedex|pac|cep)\b/,
      troca: /\b(troca|trocas|trocar|devolucao|devolucoes|devolver|devolvo|nao serviu|arrependi|defeito|reembolso|estorno)\b/,
      pagamento: /\b(pagamento|pagar|pago|pix|cartao|credito|debito|parcela\w*|parcelar|parcelado|boleto|vezes|juros|\d{1,2}x)\b/,
      desconto: /\b(cupom|cupons|desconto|descontos|promocao|promocoes|oferta|ofertas|sale|liquidacao)\b/,
      presente: /\b(presente|embalagem|embrulho|embrulhar)\b/,
      loja: /\b(endereco|loja fisica|onde fica|onde voces ficam|onde e a loja|retirar|retirada|retiro|horario|aberto|aberta|funciona|funcionamento|visitar|showroom)\b/,
      combina: /\b(combina|combinar|combinaria|combinam|look|usar com|vai bem com|montar|monte)\b/,
      preco: /\b(quanto custa|quanto e|quanto sai|quanto fica|preco|valor)\b/,
      temTam: /\b(?:tem|teria|ha|disponivel|chegou|estoque|sobrou|vem)\b[^?]*\b(pp|p|m|g|gg|3[4-9])\b|\b(?:tamanho|no|na)\s+(pp|p|m|g|gg)\b/,
      corpo: /\b\d{2,3}\s?(kg|quilos?)\b|\bpeso\b|\baltura\b|\b1[,.]\d{2}\b/,
      calcado: /\b(calco|calcado|calcados|pe|pes|sapato|bota|botas|papete|sandalia)\b/
    };
    var CHIPS_INICIO = ['Qual é o meu tamanho?', 'Vestidos para festa', 'Frete e prazo de entrega', 'Trocas e devoluções', 'Formas de pagamento'];
    var CHIPS_PECA = ['Qual tamanho escolho?', 'O que combina com ela?', 'Frete e prazo de entrega', 'Formas de pagamento'];

    function subtotalSacola() { return sacola.reduce(function (s, i) { return s + (porId[i.id] ? porId[i.id].preco * i.qtd : 0); }, 0); }

    function responde(bruto) {
      var t0 = normal(bruto), t = t0.replace(/[!?.,;:()"]+/g, ' ').replace(/\s+/g, ' ').trim();
      var r = { partes: [], pecas: [], acoes: [], whats: false, chips: null }, p = pecaContexto(), info = 0;
      var tamanhoFeito = false, med = leMedidas(t0);
      if (med) { respTamanho(r, med, p); tamanhoFeito = true; }
      else if (R.corpo.test(t0) && (R.tamanho.test(t) || esperando === 'medidas')) {
        r.partes.push('Peso e altura enganam um pouco, porque cada corpo é de um jeito. O que acerta o tamanho são as medidas de busto, cintura e quadril. Com uma fita métrica, me passa as três que eu te digo.');
        r.acoes.push({ texto: 'Ver a tabela de medidas', info: 'medidas' }); esperando = 'medidas'; tamanhoFeito = true;
      } else {
        var num = t.match(/\b(?:visto|uso|veste|manequim|numero|calco)\s*(3[3-9]|4[0-8])\b/);
        if (num && R.calcado.test(t)) {
          var n = +num[1];
          r.partes.push(n >= 34 && n <= 39 ? 'Os calçados vão do 34 ao 39, então tem o ' + n + '. Se a forma de algum modelo for pequena ou grande, a equipe te avisa no WhatsApp.' : 'Os calçados vão do 34 ao 39, então o ' + n + ' não tem agora. A equipe pode te avisar no WhatsApp se chegar.');
          tamanhoFeito = true;
        } else if (num && NUMERACAO[+num[1]]) {
          tamanhoAchado = NUMERACAO[+num[1]];
          r.partes.push('Quem veste ' + num[1] + ' costuma usar **' + tamanhoAchado + '** aqui. Para acertar de vez, me passa busto, cintura e quadril.');
          esperando = 'medidas'; tamanhoFeito = true;
        }
      }
      if (!tamanhoFeito && esperando === 'medidas') esperando = null;

      var busca = tamanhoFeito ? null : buscaPecas(t);
      if (busca && busca.pecas && busca.pecas.length) {
        var qtas = busca.pecas.length;
        var intro = busca.teto ? 'Até ' + brl(busca.teto) + ', separei estas:' : busca.ocas ? busca.ocas[1] + ', separei estas:' : busca.barato ? 'Do menor preço para cima, separei estas:' : qtas === 1 ? 'Achei esta:' : 'Separei estas:';
        if (qtas === 1 && busca.teto) intro = 'Até ' + brl(busca.teto) + ', achei esta:';
        if (busca.ausente) intro = busca.ausente + ' a gente não tem no site agora. Separei ' + (qtas === 1 ? 'esta outra opção:' : 'outras opções:');
        r.partes.push(intro + (busca.tam ? ' (' + (qtas === 1 ? 'vem' : 'todas vêm') + ' no ' + busca.tam + ')' : ''));
        r.pecas = busca.pecas.slice(0, 4);
        if (qtas > 4 && busca.link) r.acoes.push({ texto: busca.exato ? 'Ver as ' + qtas + ' opções' : 'Ver mais opções', ir: busca.link });
      } else if (busca && busca.ausente) {
        r.partes.push(busca.ausente + ' a gente não tem no site agora. Se quiser, a equipe te avisa no WhatsApp quando chegar.');
        r.whats = true;
      } else if (busca && busca.pecas) {
        r.partes.push(busca.teto ? 'Até ' + brl(busca.teto) + ' não achei essa peça. Se quiser, me pergunte de novo sem o limite de preço.' : 'Não achei essa peça no tamanho ' + (busca.tam || 'pedido') + '. A equipe pode ver outras opções no WhatsApp.');
        r.whats = !busca.teto;
      }
      var achouPecas = r.pecas.length > 0;

      if (!tamanhoFeito && !achouPecas && R.temTam.test(t)) {
        var m = t.match(R.temTam), pedido = (m[1] || m[2] || '').toUpperCase();
        if (p && pedido) {
          if (p.tamanhos.indexOf(pedido) > -1) {
            r.partes.push('Tem sim: a peça **' + p.nome + '** vem em ' + lista(p.tamanhos) + '.' + (p === pecaAtual() ? '' : ' É só escolher o ' + pedido + ' na página da peça.'));
            if (p === pecaAtual()) r.acoes.push({ texto: 'Marcar o ' + pedido + ' na peça', tam: pedido });
          }
          else { r.partes.push('A peça **' + p.nome + '** vem em ' + lista(p.tamanhos) + ', sem o ' + pedido + '.'); r.chips = [nomeCat(p.categoria) + ' no tamanho ' + pedido]; }
        } else r.partes.push('De qual peça? Me diz o nome, ou abra a página da peça e me pergunte de lá, que eu confiro os tamanhos.');
        info++;
      } else if (!tamanhoFeito && R.tamanho.test(t)) {
        if (p && p.categoria === 'calcados') r.partes.push('Os calçados vão do 34 ao 39, na numeração de sempre. Se você fica entre dois números, a equipe te ajuda a escolher no WhatsApp.');
        else if (p && p.categoria === 'bolsas') r.partes.push('A bolsa tem tamanho único.');
        else {
          r.partes.push('Me passa suas medidas de busto, cintura e quadril, em centímetros, que eu te digo o tamanho. Por exemplo: busto 92, cintura 74, quadril 100.' + (p ? ' A peça **' + p.nome + '** vem em ' + lista(p.tamanhos) + '.' : ''));
          r.acoes.push({ texto: 'Ver a tabela de medidas', info: 'medidas' }); esperando = 'medidas';
        }
        info++;
      }
      if (R.frete.test(t)) {
        var sub = subtotalSacola(), falta = '';
        if (sub > 0) falta = sub >= L.freteGratisAcima ? ' Com o que está na sua sacola, o frete já sai grátis.' : ' Com o que está na sua sacola, faltam ' + brl(L.freteGratisAcima - sub) + ' para o frete grátis.';
        else if (p) falta = p.preco >= L.freteGratisAcima ? ' A peça **' + p.nome + '** já sai com frete grátis.' : ' Com a peça **' + p.nome + '**, faltam ' + brl(L.freteGratisAcima - p.preco) + ' para o frete grátis.';
        r.partes.push('Frete grátis nas compras acima de ' + brl(L.freteGratisAcima) + '. Abaixo disso, a loja calcula o frete pelo seu CEP e confirma no WhatsApp junto com o pedido.' + falta);
        r.partes.push(REGRA.postagem); info++;
      }
      if (R.troca.test(t)) {
        r.partes.push(REGRA.trocaPrazo.replace(' (art. 49 do Código de Defesa do Consumidor)', '') + ' ' + REGRA.trocaGratis + ' Para pedir, é só chamar no WhatsApp com o código do pedido.');
        r.acoes.push({ texto: 'Ver a política de trocas', info: 'trocas' }); info++;
      }
      if (R.pagamento.test(t)) {
        var pc = p && parcelas(p.preco);
        r.partes.push('Você pode pagar no PIX, com ' + L.descontoPix + '% de desconto, no cartão de crédito em até ' + L.parcelasSemJuros + 'x sem juros (parcela mínima de ' + brl(L.parcelaMinima) + ') ou no boleto. Nenhum dado de cartão é digitado no site: a loja manda o link de pagamento seguro ou a chave PIX pelo WhatsApp.' + (p ? ' Na peça **' + p.nome + '**: ' + brl(precoPix(p.preco)) + ' no PIX ou ' + pc.n + 'x de ' + brl(pc.valor) + '.' : ''));
        info++;
      }
      if (R.desconto.test(t) && info < 3) {
        r.partes.push('Na primeira compra, o cupom **' + L.cupomBoasVindas.codigo + '** dá ' + L.cupomBoasVindas.desconto + '% off: é só colocar na sacola. No PIX, o desconto é de ' + L.descontoPix + '%. E montando um look com ' + M.minimoDesconto + ' peças ou mais, ele sai com ' + L.descontoLook + '% off.');
        if (PRODUTOS.some(function (x) { return x.precoDe; })) r.acoes.push({ texto: 'Ver peças em promoção', ir: 'loja/sale' });
        r.acoes.push({ texto: 'Montar meu look', ir: 'monte' }); info++;
      }
      if (R.presente.test(t) && info < 3) { r.partes.push('A embalagem de presente não tem custo. É só avisar no WhatsApp quando fechar o pedido.'); info++; }
      if (R.loja.test(t) && info < 3) {
        if (dadoReal(L.endereco)) r.partes.push('A loja fica em ' + L.endereco + '.' + (L.horario ? ' Atendemos ' + L.horario + '.' : ''));
        else { r.partes.push('O endereço e o horário de atendimento a equipe te passa pelo WhatsApp.'); r.whats = true; }
        info++;
      }
      if (R.combina.test(t) && !achouPecas && info < 3) {
        if (p) {
          var cats = p.categoria === 'conjuntos' && p.forma !== 'calca' ? ['calcados', 'bolsas', 'casacos'] : COMBINA[p.categoria] || [];
          r.partes.push('Com a peça **' + p.nome + '**, estas combinam:');
          r.pecas = sugestoes(cats, [p.id], 3, PRODUTOS.indexOf(p));
        } else r.partes.push('No **Monte seu look** você veste as peças juntas na tela, e com ' + M.minimoDesconto + ' peças ou mais o look sai com ' + L.descontoLook + '% off.');
        r.acoes.push({ texto: 'Montar o look na tela', ir: 'monte' }); info++;
      }
      if (R.preco.test(t) && !achouPecas && p && !info) {
        var pp = parcelas(p.preco);
        r.partes.push('A peça **' + p.nome + '** custa ' + brl(p.preco) + (p.precoDe ? ' (antes ' + brl(p.precoDe) + ')' : '') + ': ' + brl(precoPix(p.preco)) + ' no PIX ou ' + pp.n + 'x de ' + brl(pp.valor) + ' sem juros.');
        info++;
      }
      if (R.humano.test(t)) {
        r.partes.push('Claro! O botão abaixo abre o WhatsApp da loja com o resumo da nossa conversa, para você não precisar repetir nada.');
        r.whats = true;
      }
      if (!r.partes.length) {
        if (R.obrigado.test(t)) r.partes.push('Imagina! Se aparecer outra dúvida, é só chamar. E para fechar a compra, a equipe te atende no WhatsApp.');
        else if (R.ola.test(t)) { r.partes.push('Oi! Como posso te ajudar? Posso achar uma peça, dizer o seu tamanho ou explicar frete, trocas e pagamento.'); r.chips = pecaAtual() ? CHIPS_PECA : CHIPS_INICIO; }
        else {
          r.partes.push('Essa eu prefiro deixar com a equipe da loja, para não te passar nada errado. No WhatsApp vai o resumo da conversa junto.');
          r.whats = true; r.chips = pecaAtual() ? CHIPS_PECA.slice(0, 3) : CHIPS_INICIO.slice(0, 3);
        }
      }
      return r;
    }

    /* ---------- IA da loja no n8n (opcional) ---------- */
    var lojaIA = [
      'Loja: ' + L.nome + '. Instagram @' + L.instagram + '.',
      REGRA.frete + ' Abaixo disso, o frete é calculado pelo CEP e confirmado no WhatsApp.', REGRA.postagem,
      REGRA.trocaPrazo, REGRA.trocaGratis, REGRA.trocaComo, REGRA.pagamento, REGRA.pagSeguro,
      'Cupom de primeira compra: ' + L.cupomBoasVindas.codigo + ' (' + L.cupomBoasVindas.desconto + '% off). Look com ' + M.minimoDesconto + ' peças ou mais: ' + L.descontoLook + '% off.',
      'Embalagem de presente sem custo.',
      dadoReal(L.endereco) ? 'Endereço: ' + L.endereco + (L.horario ? '. Horário: ' + L.horario : '') : 'Endereço e horário: passar pelo WhatsApp.',
      'Tabela de medidas (cm), tamanho: busto / cintura / quadril: ' + MEDIDAS.map(function (m) { return m[0] + ' ' + m[1].join('-') + ' / ' + m[2].join('-') + ' / ' + m[3].join('-'); }).join('; ') + '. Calçados do 34 ao 39.'
    ].join('\n');
    var catalogoIA = PRODUTOS.map(function (p) {
      return [p.nome, nomeCat(p.categoria), (p.precoDe ? 'de ' + brl(p.precoDe) + ' por ' : '') + brl(p.preco), 'cor ' + p.cores.map(function (c) { return c[0]; }).join(', '), 'tamanhos ' + p.tamanhos.join(' '), '#peca/' + p.slug].join(' | ');
    }).join('\n');
    function perguntaIA(texto) {
      var ctl = window.AbortController ? new AbortController() : null;
      var limite = setTimeout(function () { if (ctl) ctl.abort(); }, 25000);
      var p = pecaAtual();
      return fetch(urlIA, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl ? ctl.signal : undefined,
        body: JSON.stringify({ action: 'sendMessage', sessionId: sessao, chatInput: texto, metadata: { loja: lojaIA, catalogo: catalogoIA, pagina: p ? 'Página da peça ' + p.nome + ' (#peca/' + p.slug + ')' : 'Página: ' + (hAtual || 'inicial') } })
      }).then(function (resp) {
        if (!resp.ok) throw new Error('IA ' + resp.status);
        return resp.json();
      }).then(function (d) {
        clearTimeout(limite);
        if (Array.isArray(d)) d = d[0];
        var s = d && (d.output || d.text);
        if (typeof s !== 'string' || !s.trim()) throw new Error('IA sem resposta');
        return s.trim().slice(0, 2000);
      }, function (e) { clearTimeout(limite); throw e; });
    }
    function respostaDaIA(texto) {
      var ids = [], m, re = /#peca\/([a-z0-9-]+)/g;
      while ((m = re.exec(texto))) { var x = porSlug[m[1]]; if (x && ids.indexOf(x) < 0) ids.push(x); }
      return { partes: [texto], pecas: ids.slice(0, 4), acoes: [], ia: true };
    }

    /* ---------- conversa ---------- */
    function envia(texto) {
      texto = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, 300);
      if (!texto || ocupado) return;
      $$('.chat-chips', msgs).forEach(function (n) { n.remove(); });
      balaoCliente(texto);
      historico.push({ quem: 'cliente', texto: texto });
      marcaInteresse(pecaAtual());
      campo.value = '';
      ocupado = true;
      var dig = digitando(), local = responde(texto);
      function mostra(r) { dig.remove(); balaoLoja(r); ocupado = false; }
      if (urlIA && perguntasIA < 40) {
        perguntasIA++;
        perguntaIA(texto).then(function (s) { mostra(respostaDaIA(s)); }, function () { mostra(local); });
      } else setTimeout(function () { mostra(local); }, semMovimento.matches ? 0 : 520);
    }
    aoEnviar($('#chatForm'), function (e) { e.preventDefault(); envia(campo.value); });

    function boasVindas() {
      var p = pecaAtual();
      balaoLoja({
        partes: [p ? 'Oi! Sou a assistente virtual da ' + L.nome + '. Sobre a peça **' + p.nome + '**, posso te ajudar com o tamanho, o frete ou com o que combina com ela.'
                   : 'Oi! Sou a assistente virtual da ' + L.nome + '. Te ajudo a achar a peça certa, descobrir o seu tamanho e entender frete, trocas e pagamento. Pode perguntar do seu jeito.'],
        chips: p ? CHIPS_PECA : CHIPS_INICIO
      });
    }

    /* ---------- abrir e fechar ---------- */
    var abriuAlguma = false;
    function abreChat() {
      escondeConvite();
      chat.hidden = false; abriuAlguma = true;
      botao.setAttribute('aria-expanded', 'true'); botao.setAttribute('aria-label', 'Fechar o atendimento');
      document.body.classList.add('chat-on');
      if (!msgs.children.length) boasVindas();
      rolaFim();
      setTimeout(function () { if (celular()) chat.focus({ preventScroll: true }); else campo.focus({ preventScroll: true }); }, 60);
    }
    function fechaChat(semFoco) {
      if (chat.hidden) return;
      chat.hidden = true;
      botao.setAttribute('aria-expanded', 'false'); botao.setAttribute('aria-label', 'Tire sua dúvida no atendimento');
      document.body.classList.remove('chat-on');
      if (!semFoco) botao.focus({ preventScroll: true });
    }
    botao.addEventListener('click', function () { if (chat.hidden) abreChat(); else fechaChat(); });
    $('#chatFechar').addEventListener('click', function () { fechaChat(); });
    /* Esc fecha o chat (se não houver outra janela por cima); no celular, o Tab fica dentro dele */
    document.addEventListener('keydown', function (e) {
      if (chat.hidden || aberto) return;
      if (e.key === 'Escape') { fechaChat(); return; }
      if (e.key === 'Tab' && celular()) {
        var fs = $$('button:not([disabled]),[href],input', chat).filter(function (n) { return n.offsetParent !== null; });
        if (!fs.length) return;
        if (e.shiftKey && (document.activeElement === fs[0] || document.activeElement === chat)) { e.preventDefault(); fs[fs.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === fs[fs.length - 1]) { e.preventDefault(); fs[0].focus(); }
      }
    }, true);

    /* convite: uma vez por visita, depois de um tempo na página, se a cliente ainda não abriu o chat */
    var convite = $('#chatConvite'), timerConvite;
    function escondeConvite() { convite.hidden = true; clearTimeout(timerConvite); }
    $('#chatConviteAbrir').addEventListener('click', abreChat);
    $('#chatConviteX').addEventListener('click', escondeConvite);
    var jaConvidou = false;
    try { jaConvidou = sessionStorage.getItem('ac_convite') === '1'; } catch (x) { /* modo privado */ }
    if (!jaConvidou) {
      var tentativas = 0;
      var tenta = function () {
        if (abriuAlguma) return;
        if (aberto || !$('#cookies').hidden || $('#menu').classList.contains('aberto')) { if (++tentativas < 8) timerConvite = setTimeout(tenta, 8000); return; }
        $('#chatConviteAbrir').textContent = pecaAtual() ? 'Ficou na dúvida do tamanho? Eu te ajudo.' : 'Posso te ajudar a escolher uma peça?';
        convite.hidden = false;
        try { sessionStorage.setItem('ac_convite', '1'); } catch (x) { /* modo privado */ }
        timerConvite = setTimeout(escondeConvite, 14000);
      };
      timerConvite = setTimeout(tenta, 20000);
    }
  })();

  /* ---------- cookies ---------- */
  var consentimento = ler('ac_cookies', false); /* true (antigo) | 'essenciais' | 'todos' */
  if (temMedicao) {
    $('#cookiesTxt').textContent = 'Usamos cookies para guardar sua sacola e, se você permitir, para contar as visitas e mostrar nossas ofertas no Instagram e no Google.';
    $('#aceitarTodos').hidden = false; $('#aceitarCookies').textContent = 'Só os essenciais';
  }
  if (consentimento === 'todos') ligaMedicao();
  /* com o aviso na tela, o botão do atendimento sai do caminho no celular (classe no body) */
  function avisoCookies(mostra) { $('#cookies').hidden = !mostra; document.body.classList.toggle('cookies-on', mostra); }
  if (!consentimento || (temMedicao && consentimento === true)) avisoCookies(true);
  $('#aceitarTodos').addEventListener('click', function () { gravar('ac_cookies', 'todos'); avisoCookies(false); ligaMedicao(); });
  $('#aceitarCookies').addEventListener('click', function () { gravar('ac_cookies', temMedicao ? 'essenciais' : true); avisoCookies(false); });

  /* ---------- efeitos de rolagem ---------- */
  var topo = $('#topo');
  window.addEventListener('scroll', function () { topo.classList.toggle('rolou', window.scrollY > 10); }, { passive: true });
  /* a capa sobe por trás da faixa e do topo: a altura deles vai para a variável --sobre */
  function medeSobre() {
    var f = $('.faixa');
    document.documentElement.style.setProperty('--sobre', ((f ? f.offsetHeight : 0) + topo.offsetHeight) + 'px');
    document.documentElement.style.setProperty('--topo', topo.offsetHeight + 'px');
  }
  medeSobre();
  window.addEventListener('resize', medeSobre);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medeSobre);
  /* navegação entre a página inicial e o catálogo */
  window.addEventListener('hashchange', rota);
  rota();
  $$('#menu a').forEach(function (a) { a.addEventListener('click', fecharMenu); });

  desenhaSacola();
  atualizaFavs();
})();
