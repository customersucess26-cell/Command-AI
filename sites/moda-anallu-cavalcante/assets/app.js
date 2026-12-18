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
  function linkWhats(msg) { return 'https://wa.me/' + String(L.whatsapp).replace(/\D/g, '') + '?text=' + encodeURIComponent(msg); }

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
  function cardProduto(p) {
    var box = el('div', { class: 'foto card-foto', role: 'button', tabindex: '0', 'aria-label': 'Ver ' + p.nome });
    foto(box, p.img, p.forma, p.nome);
    if (p.selo && p.selo !== 'Coleção Assinatura') box.appendChild(el('span', { class: 'card-selo', text: p.selo }));
    if (p.precoDe) box.appendChild(el('span', { class: 'card-selo off', text: '-' + Math.round((1 - p.preco / p.precoDe) * 100) + '%' }));
    var fav = el('button', { class: 'fav', 'data-id': p.id, 'aria-label': 'Favoritar ' + p.nome, 'aria-pressed': 'false' });
    fav.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
    fav.addEventListener('click', function (e) { e.stopPropagation(); alternaFav(p.id); });
    box.appendChild(fav);
    box.addEventListener('click', function () { irPara('peca/' + p.slug); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter') irPara('peca/' + p.slug); });

    var pc = parcelas(p.preco);
    var nome = el('h3', { class: 'card-nome' }, [el('a', { href: '#peca/' + p.slug, text: p.nome })]);
    var info = el('div', { class: 'card-info' }, [
      nome,
      el('div', { class: 'precos' }, [p.precoDe ? el('span', { class: 'de', text: brl(p.precoDe) }) : null, el('span', { class: 'por', text: brl(p.preco) })]),
      el('span', { class: 'parc', text: pc.n + 'x de ' + brl(pc.valor) + ' sem juros' }),
      el('div', { class: 'bolinhas', 'aria-label': 'Cores: ' + p.cores.map(function (c) { return c[0]; }).join(', ') },
        p.cores.map(function (c) { return el('i', { style: 'background:' + c[1], title: c[0] }); }))
    ]);
    var comprar = el('button', { type: 'button', class: 'card-btn', text: 'Comprar', 'aria-label': 'Comprar ' + p.nome });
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
    var b = el('button', { type: 'button', class: 'slot' + (grande ? ' slot-grande' : '') + (p ? ' cheio' : '') + (pt.id === parteAtiva ? ' ativo' : ''), 'aria-label': p ? 'Trocar ' + pt.nome + ': ' + p.nome : 'Escolher ' + pt.nome });
    var f = el('div', { class: 'foto' });
    if (p) foto(f, p.img, p.forma, p.nome); else { f.appendChild(ilustracao(pt.forma)); f.appendChild(el('span', { class: 'slot-mais', text: '+' })); }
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
    var f = aberto.querySelector('input,button:not([data-fechar]),[href]');
    setTimeout(function () { (f || aberto).focus({ preventScroll: true }); }, 60);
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
  function mostraBusca(lista, titulo) {
    var r = $('#buscaRes'); r.textContent = '';
    if (titulo) r.appendChild(el('p', { text: titulo }));
    if (!lista.length) { r.appendChild(el('p', { text: 'Nenhuma peça encontrada. Tente "vestido", "blazer" ou "saia".' })); return; }
    lista.forEach(function (p) { r.appendChild(cardProduto(p)); });
    atualizaFavs();
  }
  $('#abrirBusca').addEventListener('click', function () { abrir('busca'); mostraBusca(PRODUTOS.slice(0, 4), 'Mais buscados'); });
  $('#buscaCampo').addEventListener('input', function () {
    var q = normal(this.value.trim());
    if (q.length < 2) { mostraBusca(PRODUTOS.slice(0, 4), 'Mais buscados'); return; }
    mostraBusca(PRODUTOS.filter(function (p) { return normal(p.nome + ' ' + nomeCat(p.categoria)).indexOf(q) > -1; }));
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
    if (semWhats) {
      mostraWhats(linhas.join('\n'), 'Pedido ' + codigo + ' pronto',
        'No site publicado, o pedido abre no WhatsApp da ' + L.nome + ' já escrito, assim. A loja confirma e manda a chave PIX ou o link de pagamento.');
      return;
    }
    window.open(linkWhats(linhas.join('\n')), '_blank', 'noopener');
    toast('Pedido ' + codigo + ' enviado! Finalize o pagamento no WhatsApp.');
  });

  /* Sem o número da loja (modo demonstração), a mensagem aparece numa janela do jeito que
     chegaria no WhatsApp: serve para apresentar o site antes de publicar */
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
    if (!semWhats) return;
    e.preventDefault();
    var txt = ''; try { txt = new URL(a.href).searchParams.get('text') || ''; } catch (x) { /* link sem texto */ }
    mostraWhats(txt);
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

  /* ---------- páginas de informação ---------- */
  var INFO = {
    medidas: ['Tabela de medidas', [['p', 'Medidas do corpo em centímetros. Na dúvida entre dois tamanhos, chame no WhatsApp que ajudamos você.'],
      ['table', [['Tam.', 'Busto', 'Cintura', 'Quadril'], ['PP', '80-84', '62-66', '88-92'], ['P', '85-89', '67-71', '93-97'], ['M', '90-95', '72-77', '98-103'], ['G', '96-101', '78-83', '104-109'], ['GG', '102-108', '84-90', '110-116']]]]],
    trocas: ['Trocas e devoluções', [['p', 'Você tem até 7 dias corridos após o recebimento para trocar ou devolver (art. 49 do Código de Defesa do Consumidor).'], ['h3', 'Primeira troca grátis'], ['p', 'A primeira troca de cada pedido é por nossa conta. A peça deve estar sem uso, com etiqueta.'], ['h3', 'Como solicitar'], ['p', 'Chame no WhatsApp com o código do pedido e enviamos as instruções de postagem.']]],
    entrega: ['Prazos de entrega', [['p', 'Pedidos com pagamento aprovado até 14h são postados no mesmo dia útil. Envio por Correios ou transportadora, com código de rastreio pelo WhatsApp.'], ['p', 'Frete grátis para compras acima de ' + brl(L.freteGratisAcima) + '.']]],
    pagamento: ['Formas de pagamento', [['p', 'PIX com ' + L.descontoPix + '% de desconto, cartão de crédito em até ' + L.parcelasSemJuros + 'x sem juros (parcela mínima de ' + brl(L.parcelaMinima) + ') e boleto.'], ['h3', 'Segurança'], ['p', 'Nenhum dado de cartão é digitado neste site. O pagamento é feito por link seguro do processador de pagamentos ou por PIX, enviado pelo nosso atendimento.']]],
    sobre: ['Sobre a marca', [['p', L.nome + ' nasceu da vontade de vestir mulheres reais com elegância, conforto e personalidade. Cada peça é escolhida a dedo, pensando em caimento, tecido e versatilidade.']]],
    privacidade: ['Política de privacidade', [['p', 'Tratamos seus dados conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).'], ['h3', 'O que coletamos'], ['p', 'Nome, telefone e endereço informados no pedido, usados só para entregar sua compra e falar com você sobre ela.'], ['h3', 'Onde fica'], ['p', 'Sua sacola e seus dados de entrega ficam salvos apenas no seu próprio navegador, para agilizar a próxima compra. Você pode apagá-los limpando os dados do site.'], ['h3', 'Seus direitos'], ['p', 'Você pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento ' + (dadoReal(L.email) ? 'pelo e-mail ' + L.email : 'pelo WhatsApp da loja') + '.']].concat(temMedicao ? [['h3', 'Cookies de medição'], ['p', 'Com a sua permissão no aviso de cookies, usamos o Pixel da Meta e o Google Analytics para contar as visitas e mostrar nossas ofertas no Instagram e no Google. Sem a permissão, eles não são carregados.']] : [])],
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

  /* ---------- cookies ---------- */
  var consentimento = ler('ac_cookies', false); /* true (antigo) | 'essenciais' | 'todos' */
  if (temMedicao) {
    $('#cookiesTxt').textContent = 'Usamos cookies para guardar sua sacola e, se você permitir, para contar as visitas e mostrar nossas ofertas no Instagram e no Google.';
    $('#aceitarTodos').hidden = false; $('#aceitarCookies').textContent = 'Só os essenciais';
  }
  if (consentimento === 'todos') ligaMedicao();
  if (!consentimento || (temMedicao && consentimento === true)) $('#cookies').hidden = false;
  $('#aceitarTodos').addEventListener('click', function () { gravar('ac_cookies', 'todos'); $('#cookies').hidden = true; ligaMedicao(); });
  $('#aceitarCookies').addEventListener('click', function () { gravar('ac_cookies', temMedicao ? 'essenciais' : true); $('#cookies').hidden = true; });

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
