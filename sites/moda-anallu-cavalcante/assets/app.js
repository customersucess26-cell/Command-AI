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
  function linkWhats(msg) { return 'https://wa.me/' + String(L.whatsapp).replace(/\D/g, '') + '?text=' + encodeURIComponent(msg); }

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
  $('#rodapeEmail').appendChild(document.createTextNode(L.email)); $('#rodapeEmail').href = 'mailto:' + L.email;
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
    box.addEventListener('click', function () { abrirProduto(p.id); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter') abrirProduto(p.id); });

    var pc = parcelas(p.preco);
    var nome = el('h3', { class: 'card-nome', text: p.nome });
    nome.addEventListener('click', function () { abrirProduto(p.id); });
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
  /* destino: vem do clique num link interno; sem ele, a rota sai do endereço (#...) */
  function rota(e, destino) {
    var doClique = typeof destino === 'string';
    var h = doClique ? destino : decodeURIComponent(location.hash.replace(/^#/, ''));
    var naLoja = h === 'loja' || h.indexOf('loja/') === 0;
    var estavaNaLoja = !$('#catalogo').hidden;
    fecharMenu();
    if (naLoja) {
      $('#inicio').hidden = true; $('#catalogo').hidden = false; document.body.classList.remove('inicio-on');
      desenhaCatalogo(h.slice(5) || 'todos');
      document.title = selAtual.titulo + ' | ' + L.nome;
      window.scrollTo({ top: 0, behavior: 'instant' });
      $('#tCatalogo').focus({ preventScroll: true });
    } else {
      $('#inicio').hidden = false; $('#catalogo').hidden = true; document.body.classList.add('inicio-on');
      document.title = tituloPagina;
      $$('#menu a[aria-current]').forEach(function (c) { c.removeAttribute('aria-current'); });
      if (!estavaNaLoja && !doClique) return;
      var jeito = estavaNaLoja || semMovimento.matches ? 'instant' : 'smooth';
      var alvo = h && document.getElementById(h);
      if (alvo) alvo.scrollIntoView({ behavior: jeito }); else window.scrollTo({ top: 0, behavior: jeito });
      if (alvo && alvo.hasAttribute('tabindex')) alvo.focus({ preventScroll: true });
    }
  }
  var semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Links internos (#loja/vestidos, #monte, # do logo) tratados aqui, sem depender do endereço:
     assim o menu funciona também quando o site é aberto dentro de outra página ou de um visualizador */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-abrir') || a.hasAttribute('data-whats') || a.target) return;
    e.preventDefault();
    var h = decodeURIComponent(a.getAttribute('href').slice(1));
    try {
      if (decodeURIComponent(location.hash.slice(1)) !== h) history.pushState(null, '', h ? '#' + h : location.pathname + location.search);
    } catch (x) { /* visualizador que não deixa mudar o endereço: a página troca do mesmo jeito */ }
    rota(null, h);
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

  /* ---------- depoimentos ---------- */
  if ($('#depoimentos')) window.DEPOIMENTOS.forEach(function (d) {
    var verif = el('span', { class: 'verif' }); verif.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12l4 4 10-10"/></svg>';
    verif.appendChild(document.createTextNode('Compra verificada'));
    $('#depoimentos').appendChild(el('article', { class: 'dep' }, [
      el('span', { class: 'estrelas', 'aria-label': '5 estrelas', text: '★★★★★' }),
      el('p', { text: '“' + d.texto + '”' }),
      el('footer', null, [el('span', { class: 'inicial', text: d.nome.charAt(0) }), el('div', null, [el('b', { text: d.nome }), el('span', { text: d.cidade })])]),
      verif
    ]));
  });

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
    var pc = parcelas(p.preco), pb = $('#mpPreco'); pb.textContent = '';
    pb.appendChild(el('div', { class: 'precos' }, [p.precoDe ? el('span', { class: 'de', text: brl(p.precoDe) }) : null, el('span', { class: 'por', text: brl(p.preco) })]));
    pb.appendChild(el('span', { class: 'pix', text: brl(precoPix(p.preco)) + ' no PIX (' + L.descontoPix + '% off)' }));
    pb.appendChild(el('span', { class: 'parc', text: 'ou ' + pc.n + 'x de ' + brl(pc.valor) + ' sem juros' }));

    var cs = $('#mpCores'); cs.textContent = '';
    p.cores.forEach(function (c) {
      var b = el('button', { role: 'radio', 'aria-checked': c[0] === mp.cor ? 'true' : 'false', 'aria-label': c[0], style: 'background:' + c[1] });
      b.addEventListener('click', function () { mp.cor = c[0]; $('#mpCorNome').textContent = c[0]; $$('button', cs).forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); });
      cs.appendChild(b);
    });
    $('#mpCorNome').textContent = mp.cor;
    var ts = $('#mpTam'); ts.textContent = '';
    p.tamanhos.forEach(function (t) {
      var b = el('button', { role: 'radio', 'aria-checked': t === mp.tam ? 'true' : 'false', text: t });
      b.addEventListener('click', function () { mp.tam = t; $('#mpErro').textContent = ''; $$('button', ts).forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); });
      ts.appendChild(b);
    });
    $('#mpQtd').textContent = '1'; $('#mpErro').textContent = '';
    $('#mpAdd').textContent = mp.fila ? (mp.fila.length ? 'Adicionar e ir para a próxima peça' : 'Adicionar e ver a sacola') : 'Adicionar à sacola';
    $('#mpWhats').href = linkWhats('Olá! Tenho uma dúvida sobre a peça "' + p.nome + '" que vi no site.');
    $('#mpWhats').target = '_blank'; $('#mpWhats').rel = 'noopener noreferrer';
    abrir('modalProduto');
  }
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

  $('#cupomForm').addEventListener('submit', function (e) {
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
  $('#irCheckout').addEventListener('click', function () { if (!sacola.length) return; abrir('checkout'); desenhaResumoCheckout(); });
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

  fc.addEventListener('submit', function (e) {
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
    window.open(linkWhats(linhas.join('\n')), '_blank', 'noopener');
    toast('Pedido ' + codigo + ' enviado! Finalize o pagamento no WhatsApp.');
  });

  /* links de WhatsApp gerais */
  $$('.link-whats[data-whats]').forEach(function (a) {
    a.href = linkWhats(a.getAttribute('data-whats')); a.target = '_blank'; a.rel = 'noopener noreferrer';
  });

  /* ---------- newsletter ---------- */
  $('#newsForm').addEventListener('submit', function (e) {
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
    privacidade: ['Política de privacidade', [['p', 'Tratamos seus dados conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).'], ['h3', 'O que coletamos'], ['p', 'Nome, telefone e endereço informados no pedido, usados só para entregar sua compra e falar com você sobre ela.'], ['h3', 'Onde fica'], ['p', 'Sua sacola e seus dados de entrega ficam salvos apenas no seu próprio navegador, para agilizar a próxima compra. Você pode apagá-los limpando os dados do site.'], ['h3', 'Seus direitos'], ['p', 'Você pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento pelo e-mail ' + L.email + '.']]],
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
  if (!ler('ac_cookies', false)) $('#cookies').hidden = false;
  $('#aceitarCookies').addEventListener('click', function () { gravar('ac_cookies', true); $('#cookies').hidden = true; });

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
