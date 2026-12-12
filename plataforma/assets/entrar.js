/* Bistrô Connect · cadastro, entrada, criação da loja e aceite de convite.
   A sessão fica no sessionStorage (igual ao painel), então ao abrir /painel/ na mesma aba já está logado.
   Tudo que vem do usuário ou do banco vai para a tela com textContent. */
(function () {
  "use strict";
  var BC = window.BC || {};
  var $ = function (id) { return document.getElementById(id); };
  var PASSOS = ["semConexao", "carregando", "passoConta", "passoConfirmar", "passoNovaSenha", "passoTemLoja", "passoLoja", "passoPronto", "passoConvite"];
  var base = String(BC.site || location.origin).replace(/\/+$/, "");
  var params = new URLSearchParams(location.search);
  var convite = (params.get("convite") || (location.hash.match(/convite=([a-f0-9]{32,64})/) || [])[1] || "").trim();
  if (convite && !/^[a-f0-9]{32,64}$/.test(convite)) convite = "";
  var recuperando = false, db = null;
  /* entrada com a marca da loja: entrar.html?loja=slug mostra a capa e a logo da loja (o resto da tela não muda) */
  var lojaMarca = (params.get("loja") || "").trim().toLowerCase();
  if (!/^[a-z0-9-]{3,40}$/.test(lojaMarca)) lojaMarca = "";
  /* entrada padrão das lojas: o cartão do painel por cima da foto do site (o mesmo de /painel/?loja=slug) */
  if (lojaMarca && !convite && !/type=recovery|access_token/.test(location.hash)) { location.replace("/painel/?loja=" + encodeURIComponent(lojaMarca)); return; }
  /* já pinta a tela no visual escuro da loja antes da resposta do banco (evita piscar o creme) */
  if (lojaMarca) document.body.classList.add("entrada-loja");
  var painelUrl = "/painel/" + (lojaMarca ? "?loja=" + encodeURIComponent(lojaMarca) : "");
  if (lojaMarca) Array.prototype.forEach.call(document.querySelectorAll('a[href="/painel/"]'), function (a) { a.setAttribute("href", painelUrl); });
  function marcaDaLoja() {
    if (!lojaMarca || !BC.supabaseUrl || !BC.supabaseKey) { document.body.classList.remove("entrada-loja"); return; }
    var https = function (u) { u = typeof u === "string" ? u.trim() : ""; return /^https:\/\/[^\s"'()<>\\]+$/.test(u) || /^\/[^\/\s"'()<>\\][^\s"'()<>\\]*$/.test(u) ? u : ""; };
    fetch(BC.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/lojas?select=store_name,logo_url,capa_url,cor,extra&slug=eq." + encodeURIComponent(lojaMarca) + "&limit=1", {
      headers: { apikey: BC.supabaseKey, Authorization: "Bearer " + BC.supabaseKey }, cache: "no-store"
    }).then(function (r) { return r.ok ? r.json() : []; }).then(function (r) {
      var l = r && r[0]; if (!l) { document.body.classList.remove("entrada-loja"); return; }
      var lado = document.querySelector(".lado"), foto = document.querySelector(".lado-foto"), nome = String(l.store_name || "").slice(0, 60);
      lado.classList.add("com-loja"); document.body.classList.add("entrada-loja");
      /* lojas com extra.painelMarca: a entrada no mesmo visual do site da loja (Cormorant, Jost, dourado champanhe) */
      if ((l.extra || {}).painelMarca) {
        document.body.classList.add("entrada-luxo");
        var fl = document.createElement("link"); fl.rel = "stylesheet";
        fl.href = "https://fonts.googleapis.com/css2?family=Cormorant:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Jost:wght@300;400;500;600&display=swap";
        document.head.appendChild(fl);
      }
      if (/^#[0-9a-fA-F]{6}$/.test(l.cor || "")) { lado.style.setProperty("--cor-loja", l.cor); document.body.style.setProperty("--cor-loja", l.cor); }
      /* extra.capaEntrada: foto própria da entrada, mostrada inteira (sem corte e sem desfoque) no alto do lado esquerdo */
      var inteira = https((l.extra || {}).capaEntrada), capa = inteira || https(l.capa_url);
      if (capa) foto.style.backgroundImage = "url(\"" + capa + "\")";
      if (inteira) {
        lado.classList.add("foto-inteira");
        var im = new Image();
        im.onload = function () {
          var r = im.naturalWidth / im.naturalHeight;
          var ajusta = function () {
            /* celular: largura toda; computador: no máximo 60% da altura da tela, para o texto caber embaixo */
            var w = lado.clientWidth; if (window.innerWidth > 900) w = Math.min(w, window.innerHeight * 0.6 * r);
            lado.style.setProperty("--foto-w", Math.round(w) + "px"); lado.style.setProperty("--foto-h", Math.round(w / r) + "px");
          };
          foto.style.backgroundImage = "linear-gradient(90deg,var(--fundo-foto,#0e0b09) 0,transparent 9%,transparent 91%,var(--fundo-foto,#0e0b09) 100%),linear-gradient(180deg,rgba(14,11,9,.4) 0,transparent 18%,transparent 58%,var(--fundo-foto,#0e0b09) 100%),url(\"" + inteira + "\")";
          ajusta(); window.addEventListener("resize", ajusta);
        };
        im.src = inteira;
      }
      var logo = https(l.logo_url);
      if (logo) {
        var img = document.createElement("img"); img.className = "logo-da-loja"; img.src = logo; img.alt = nome;
        var bloco = lado.querySelector("h1").parentNode; bloco.insertBefore(img, bloco.firstChild);
      }
      var h1 = lado.querySelector("h1"); h1.textContent = "";
      h1.appendChild(document.createTextNode("Painel ")); var em = document.createElement("em"); em.textContent = nome ? "da " + nome : "da loja"; h1.appendChild(em);
      lado.querySelector("h1 + p").textContent = "Área restrita da equipe. Entre com seu e-mail e senha para cuidar do cardápio e dos pedidos.";
      if (nome) document.title = "Entrar · " + nome;
    }).catch(function () {});
  }

  var ETAPA = { passoConta: 1, passoConfirmar: 1, passoNovaSenha: 1, passoTemLoja: 2, passoLoja: 2, passoPronto: 3 };
  function etapas(id) {
    var e = ETAPA[id], ol = $("etapas"); ol.hidden = !e; if (!e) return;
    ol.style.setProperty("--prog", String((e - 1) / 2));
    Array.prototype.forEach.call(ol.children, function (li) {
      var n = +li.getAttribute("data-e");
      li.className = n < e || e === 3 ? "feito" : n === e ? "atual" : "";
      if (n === e) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
  }
  function mostra(id) { etapas(id); PASSOS.forEach(function (p) { $(p).hidden = p !== id; }); var h = $(id).querySelector("h2"); if (h) { h.setAttribute("tabindex", "-1"); try { h.focus({ preventScroll: true }); } catch (e) {} } window.scrollTo(0, 0); }
  function erro(el, txt) { el.textContent = txt || ""; el.hidden = !txt; }
  /* campo com erro ou certo: mensagem embaixo do próprio campo, ✓ verde quando está certo */
  function campoDe(inp) { return inp.closest(".campo"); }
  function marca(inp, msgErro, foco) {
    var c = campoDe(inp), e = $(inp.id + "Erro");
    if (e) e.textContent = msgErro || "";
    inp.setAttribute("aria-invalid", msgErro ? "true" : "false");
    c.classList.toggle("valido", !msgErro && !!inp.value);
    if (msgErro && foco) { c.classList.remove("treme"); void c.offsetWidth; c.classList.add("treme"); inp.focus(); }
    return !msgErro;
  }
  var emailOk = function (v) { return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v); };
  var REGRAS = {
    cNome: function (v) { return v.trim().length < 2 ? "Informe seu nome." : ""; },
    cEmail: function (v) { return !emailOk(v.trim()) ? "Informe um e-mail válido, como nome@exemplo.com." : ""; },
    cSenha: function (v) { return v.length < 10 ? "A senha precisa de pelo menos 10 caracteres." : ""; },
    eEmail: function (v) { return !emailOk(v.trim()) ? "Informe o e-mail do cadastro." : ""; },
    eSenha: function (v) { return !v ? "Informe a senha." : ""; },
    nSenha: function (v) { return v.length < 10 ? "A senha precisa de pelo menos 10 caracteres." : ""; },
    lNome: function (v) { return v.trim().length < 2 ? "Informe o nome da loja." : ""; },
    lZap: function (v) { var d = v.replace(/\D/g, ""); return d.length < 10 || d.length > 11 ? "Informe o WhatsApp com DDD, como (42) 99999-9999." : ""; }
  };
  Object.keys(REGRAS).forEach(function (id) {
    var inp = $(id), mexeu = false;
    inp.addEventListener("blur", function () { if (inp.value) { mexeu = true; marca(inp, REGRAS[id](inp.value)); } });
    inp.addEventListener("input", function () {
      if (mexeu) marca(inp, REGRAS[id](inp.value));
      else campoDe(inp).classList.toggle("valido", !!inp.value && !REGRAS[id](inp.value));
    });
  });
  function confere(ids) {
    var ok = true;
    ids.forEach(function (id) { var m = REGRAS[id]($(id).value); if (!marca($(id), m, ok && !!m)) ok = false; });
    return ok;
  }
  /* olho: mostrar ou esconder a senha */
  document.querySelectorAll(".f-olho").forEach(function (b) {
    b.addEventListener("click", function () {
      var inp = b.parentNode.querySelector("input"), ver = inp.type === "password";
      inp.type = ver ? "text" : "password";
      b.setAttribute("aria-pressed", String(ver)); b.setAttribute("aria-label", ver ? "Esconder senha" : "Mostrar senha");
      inp.focus();
    });
  });

  function ocupado(btn, sim, txt) { if (sim) { btn.dataset.txt = btn.textContent; btn.textContent = txt || "Aguarde…"; btn.disabled = true; } else { btn.textContent = btn.dataset.txt || btn.textContent; btn.disabled = false; } }

  function amigavel(e) {
    var m = String((e && (e.message || e.error_description || e.msg)) || e || "");
    if (/invalid login credentials/i.test(m)) return "E-mail ou senha incorretos.";
    if (/email not confirmed/i.test(m)) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
    if (/already registered|already been registered|user already exists/i.test(m)) return "Já existe uma conta com este e-mail. Use a aba “Já tenho conta”.";
    if (/password.*(at least|should|weak|short)|weak password/i.test(m)) return "Senha fraca. Use pelo menos 10 caracteres, misturando letras, números e símbolos.";
    if (/rate limit|too many|security purposes|over_email_send_rate/i.test(m)) return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
    if (/invalid.*email|unable to validate email/i.test(m)) return "E-mail inválido.";
    if (/signups? not allowed|signup.*disabled/i.test(m)) return "Os cadastros estão fechados no momento. Fale com o suporte.";
    if (/failed to fetch|network|load failed/i.test(m)) return "Sem conexão. Confira a internet e tente de novo.";
    if (/jwt|token.*expired|not authenticated/i.test(m)) return "Sua sessão expirou. Entre de novo.";
    if (/[a-zà-ú]{4}/i.test(m) && m.length < 160 && !/[{}<>]/.test(m)) return m;
    return "Não foi possível concluir agora. Tente de novo.";
  }

  if (!BC.supabaseUrl || !BC.supabaseKey || !window.supabase) { mostra("semConexao"); return; }
  db = window.supabase.createClient(BC.supabaseUrl.replace(/\/+$/, ""), BC.supabaseKey,
    { auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

  /* ---------- abas criar / entrar ---------- */
  function aba(criar) {
    $("abaCriar").setAttribute("aria-selected", String(criar));
    $("abaEntrar").setAttribute("aria-selected", String(!criar));
    $("abaCriar").parentNode.classList.toggle("direita", !criar);
    $("formCriar").hidden = !criar; $("formEntrar").hidden = criar;
    $("tituloConta").textContent = criar ? "Crie sua conta" : "Entre na sua conta";
    $("dicaConta").textContent = convite ? "Entre ou crie a conta com o e-mail que recebeu o convite." : criar ? "É com ela que você entra no painel da loja." : "Use o e-mail e a senha do cadastro.";
    erro($("msgConta"), "");
  }
  $("abaCriar").addEventListener("click", function () { aba(true); });
  $("abaEntrar").addEventListener("click", function () { aba(false); });

  /* força da senha */
  $("cSenha").addEventListener("input", function () {
    var s = this.value, p = 0;
    if (s.length >= 10) p++; if (s.length >= 14) p++;
    if (/[a-z]/.test(s) && /[A-Z]/.test(s)) p++; if (/\d/.test(s)) p++; if (/[^A-Za-z0-9]/.test(s)) p++;
    var b = $("forcaBarra"), cores = ["#B3261E", "#B3261E", "#E2852B", "#F2B544", "#2F7A55", "#2F7A55"];
    var nomes = ["Fraca.", "Fraca.", "Média.", "Boa.", "Forte.", "Muito forte."];
    b.style.width = s ? Math.max(8, p * 20) + "%" : "0"; b.style.background = cores[p];
    var dica = $("cSenhaDica"), forte = $("forcaNome");
    forte.textContent = s ? nomes[p] : ""; forte.style.color = cores[p];
    dica.lastChild.textContent = s.length && s.length < 10 ? "Faltam " + (10 - s.length) + " caracteres." : p >= 4 ? "Ótima senha." : "Pelo menos 10 caracteres. Misture letras, números e símbolos.";
  });

  $("formCriar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var nome = $("cNome").value.trim(), email = $("cEmail").value.trim().toLowerCase(), senha = $("cSenha").value, btn = $("btnCriar");
    if (!confere(["cNome", "cEmail", "cSenha"])) return erro($("msgConta"), "");
    if (!$("cAceite").checked) return erro($("msgConta"), "Para continuar, aceite os Termos de uso e a Política de privacidade.");
    erro($("msgConta"), ""); ocupado(btn, true, "Criando conta…");
    var volta = base + "/entrar.html" + (convite ? "?convite=" + convite : "");
    var origem = window.BCOrigem ? window.BCOrigem.dados() : {};
    db.auth.signUp({ email: email, password: senha, options: { data: { name: nome, origem: origem }, emailRedirectTo: volta } })
      .then(function (r) {
        if (r.error) throw r.error;
        if (r.data && r.data.user && Array.isArray(r.data.user.identities) && r.data.user.identities.length === 0)
          throw new Error("User already registered");
        if (window.BCMedir) window.BCMedir("cadastro");
        if (r.data && r.data.session) return continuar();
        $("emailEnviado").textContent = email; mostra("passoConfirmar");
      })
      .catch(function (e) { erro($("msgConta"), amigavel(e)); })
      .then(function () { ocupado(btn, false); });
  });

  $("formEntrar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var email = $("eEmail").value.trim().toLowerCase(), senha = $("eSenha").value, btn = $("btnEntrar");
    if (!confere(["eEmail", "eSenha"])) return erro($("msgConta"), "");
    erro($("msgConta"), ""); ocupado(btn, true, "Entrando…");
    db.auth.signInWithPassword({ email: email, password: senha })
      .then(function (r) { if (r.error) throw r.error; return continuar(); })
      .catch(function (e) { erro($("msgConta"), amigavel(e)); })
      .then(function () { ocupado(btn, false); });
  });

  $("btnEsqueci").addEventListener("click", function () {
    var email = $("eEmail").value.trim().toLowerCase(), msg = $("msgConta");
    if (!emailOk(email)) { marca($("eEmail"), "Digite seu e-mail aqui e toque de novo em “Esqueci a senha”.", true); return; }
    db.auth.resetPasswordForEmail(email, { redirectTo: base + "/entrar.html" }).then(function (r) {
      if (r.error) throw r.error;
      msg.className = "msg ok"; erro(msg, "Se existir uma conta com este e-mail, enviamos um link para criar uma nova senha.");
    }).catch(function (e) { msg.className = "msg erro"; erro(msg, amigavel(e)); });
  });
  $("btnVoltarConta").addEventListener("click", function () { mostra("passoConta"); aba(true); });

  $("formNovaSenha").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var s = $("nSenha").value;
    if (!confere(["nSenha"])) return;
    db.auth.updateUser({ password: s }).then(function (r) {
      if (r.error) throw r.error; recuperando = false; return continuar();
    }).catch(function (e) { erro($("msgSenha"), amigavel(e)); });
  });

  /* ---------- depois de logado ---------- */
  function continuar() {
    if (convite) return aceitarConvite();
    return db.rpc("minhas_lojas").then(function (r) {
      if (r.error) throw r.error;
      var lojas = r.data || [];
      /* veio pela entrada da loja (?loja=slug) e a conta tem essa loja: vai direto para o painel dela */
      if (lojaMarca && lojas.some(function (l) { return l.slug === lojaMarca; })) { location.href = painelUrl; return; }
      if (lojas.length) {
        var ul = $("listaLojas"); ul.textContent = "";
        lojas.forEach(function (l, i) {
          var li = document.createElement("li"), b = document.createElement("b"), sp = document.createElement("span");
          b.textContent = String(i + 1); sp.textContent = l.store_name + " · " + ({ dono: "dono", gerente: "gerente", atendente: "atendente", cozinha: "cozinha" }[l.papel] || l.papel);
          li.appendChild(b); li.appendChild(sp); ul.appendChild(li);
        });
        mostra("passoTemLoja");
      } else abrirLoja();
    }).catch(function (e) { mostra("passoConta"); aba(false); erro($("msgConta"), amigavel(e)); });
  }

  function aceitarConvite() {
    mostra("passoConvite");
    return db.rpc("aceitar_convite", { p_token: convite }).then(function (r) {
      if (r.error) throw r.error;
      convite = "";
      try { history.replaceState(null, "", "/entrar.html"); } catch (e) {}
      location.href = painelUrl;
    }).catch(function (e) {
      $("passoConvite").querySelector("h2").textContent = "Não deu para aceitar o convite";
      erro($("msgConvite"), amigavel(e));
      $("btnConvitePainel").hidden = false;
    });
  }

  /* ---------- criar loja ---------- */
  var TIPOS = [
    ["padaria", "Padaria", '<path d="M4 15c0-5 3.6-9 8-9s8 4 8 9v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M9 9l1.5 4M15 9l-1.5 4M12 8v5"/>'],
    ["cafeteria", "Cafeteria", '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"/>'],
    ["hamburgueria", "Hamburgueria", '<path d="M4 11a8 8 0 0 1 16 0z"/><path d="M3 14h18"/><path d="M4 17h16a0 0 0 0 1 0 0 3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/>'],
    ["pizzaria", "Pizzaria", '<path d="M12 21L3 6a14 14 0 0 1 18 0z"/><circle cx="10" cy="10" r="1.2"/><circle cx="14" cy="13" r="1.2"/><circle cx="12" cy="16.5" r="1"/>'],
    ["restaurante", "Restaurante", '<path d="M6 3v8a2 2 0 0 0 2 2v8M10 3v8a2 2 0 0 1-2 2M8 3v6"/><path d="M17 21V3c-2 1-3 4-3 8h3"/>'],
    ["doceria", "Doceria", '<path d="M5 12h14l-1.5 9h-11z"/><path d="M7 12a5 5 0 0 1 10 0"/><circle cx="12" cy="5" r="1.5"/>'],
    ["outro", "Outro", '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 12h6M12 9v6"/>']
  ];
  var caixa = $("tipos");
  TIPOS.forEach(function (t, i) {
    var lab = document.createElement("label"); lab.className = "tipo";
    var inp = document.createElement("input"); inp.type = "radio"; inp.name = "modelo"; inp.value = t[0]; if (i === 0) inp.required = true;
    var sp = document.createElement("span");
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("fill", "none"); svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8"); svg.setAttribute("stroke-linecap", "round"); svg.setAttribute("stroke-linejoin", "round"); svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = t[2]; /* ícones fixos deste arquivo, sem dado do usuário */
    sp.appendChild(svg); sp.appendChild(document.createTextNode(t[1]));
    lab.appendChild(inp); lab.appendChild(sp); caixa.appendChild(lab);
  });

  function paraSlug(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/&/g, " e ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").replace(/-{2,}/g, "-").slice(0, 40).replace(/-+$/, "");
  }
  var slugMexido = false, timerSlug = null, ultimoSlug = "";
  function slugValido(s) { return /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(s); }
  function disp(txt, cls) {
    var d = $("slugDisp"); d.textContent = txt; d.className = "disp" + (cls ? " " + cls : "");
    var inp = $("lSlug"); campoDe(inp).classList.toggle("valido", cls === "ok"); inp.setAttribute("aria-invalid", cls === "nao" ? "true" : "false");
  }
  function confereSlug() {
    var s = $("lSlug").value;
    clearTimeout(timerSlug);
    if (!s) return disp("Use letras minúsculas, números e hífen.");
    if (!slugValido(s)) return disp("De 3 a 40 caracteres: letras minúsculas, números e hífen (sem hífen no começo ou no fim).", "nao");
    disp("Conferindo…");
    timerSlug = setTimeout(function () {
      ultimoSlug = s;
      fetch(BC.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/lojas?select=slug&slug=eq." + encodeURIComponent(s), {
        headers: { apikey: BC.supabaseKey, Authorization: "Bearer " + BC.supabaseKey }
      }).then(function (r) { return r.ok ? r.json() : []; }).then(function (l) {
        if (s !== $("lSlug").value) return;
        if (Array.isArray(l) && l.length) disp("Esse endereço já está em uso. Tente outro.", "nao");
        else disp("Endereço livre: " + base.replace(/^https?:\/\//, "") + "/l/" + s, "ok");
      }).catch(function () { disp("Não deu para conferir agora. Confirmamos ao criar a loja."); });
    }, 450);
  }
  $("lNome").addEventListener("input", function () { if (!slugMexido) { $("lSlug").value = paraSlug(this.value); confereSlug(); } });
  $("lSlug").addEventListener("input", function () {
    slugMexido = true;
    var pos = this.value; var limpo = pos.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-").slice(0, 40);
    if (limpo !== this.value) this.value = limpo;
    confereSlug();
  });

  $("lZap").addEventListener("input", function () {
    var d = this.value.replace(/\D/g, "");
    if (d.length > 11 && d.indexOf("55") === 0) d = d.slice(2);
    d = d.slice(0, 11);
    var f = d;
    if (d.length > 2) f = "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length > 7) f = "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4);
    this.value = f;
  });

  function abrirLoja() { $("btnLoja").disabled = false; mostra("passoLoja"); }
  $("btnOutraLoja").addEventListener("click", abrirLoja);

  $("formLoja").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var nome = $("lNome").value.trim(), slug = $("lSlug").value.trim(), msg = $("msgLoja"), btn = $("btnLoja");
    var modelo = (document.querySelector('input[name="modelo"]:checked') || {}).value || "";
    var fone = $("lZap").value.replace(/\D/g, "");
    if (!confere(["lNome"])) return erro(msg, "");
    if (!slugValido(slug)) { disp("Confira o endereço: de 3 a 40 caracteres, letras minúsculas, números e hífen.", "nao"); $("lSlug").focus(); return erro(msg, ""); }
    if (!modelo) return erro(msg, "Escolha o tipo do seu negócio.");
    if (!confere(["lZap"])) return erro(msg, "");
    erro(msg, ""); ocupado(btn, true, "Criando a loja…");
    db.rpc("criar_loja", { p_nome: nome, p_slug: slug, p_modelo: modelo, p_whatsapp: fone, p_origem: window.BCOrigem ? window.BCOrigem.dados() : {} }).then(function (r) {
      if (r.error) {
        if (r.error.hint === "SLUG") { disp("Esse endereço já está em uso. Tente outro.", "nao"); $("lSlug").focus(); }
        throw r.error;
      }
      var url = base + "/l/" + (r.data && r.data.slug || slug);
      $("nomeCriada").textContent = nome;
      $("linkLoja").textContent = url;
      mostra("passoPronto");
      if (window.BCMedir) window.BCMedir("loja_criada", { tipo: modelo });
      setTimeout(function () { if (window.BCEfeitos) window.BCEfeitos.confete($("passoPronto").querySelector(".selo-ok")); }, 450);
    }).catch(function (e) { erro(msg, amigavel(e)); })
      .then(function () { ocupado(btn, false); });
  });

  $("btnCopiar").addEventListener("click", function () {
    var t = $("linkLoja").textContent, b = this;
    var ok = function () { b.textContent = "Copiado!"; setTimeout(function () { b.textContent = "Copiar"; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { window.prompt("Copie o link:", t); });
    else window.prompt("Copie o link:", t);
  });

  /* ---------- início ---------- */
  db.auth.onAuthStateChange(function (evento) {
    if (evento === "PASSWORD_RECOVERY") { recuperando = true; mostra("passoNovaSenha"); }
  });
  db.auth.getSession().then(function (r) {
    if (recuperando) return;
    if (r.data && r.data.session) return continuar();
    mostra("passoConta");
    aba(!convite && !lojaMarca);
  }).catch(function () { mostra("passoConta"); aba(!convite && !lojaMarca); });
  marcaDaLoja();
})();
