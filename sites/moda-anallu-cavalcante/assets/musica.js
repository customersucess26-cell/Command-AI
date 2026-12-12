/* =========================================================================
   Rádio Anallu — "Navegue ouvindo boa música".
   1) Se window.RADIO (loja.js) tiver faixas .mp3 licenciadas, toca a lista
      em ordem aleatória, com transição suave e botão de próxima.
   2) Sem faixas, toca uma bossa nova instrumental suave criada no próprio
      navegador (sem direito autoral e sem arquivo para baixar).
   Só toca quando a cliente liga (os navegadores bloqueiam som automático).
   ========================================================================= */
(function () {
  'use strict';
  var btn = document.getElementById('musicaBtn');
  if (!btn || !(window.AudioContext || window.webkitAudioContext)) {
    var m = document.getElementById('musica'); if (m) m.hidden = true; return;
  }
  var FAIXAS = (window.RADIO || []).filter(function (f) { return f && f.arquivo; });
  var rotulo = document.getElementById('radioFaixa'), prox = document.getElementById('radioProx');
  var PADRAO = rotulo ? rotulo.textContent : '';
  var dica = document.getElementById('musicaDica');
  var ctx = null, mestre = null, tocando = false, timer = null;
  var BPM = 112, SEMI = 60 / BPM / 4; /* duração de uma semicolcheia */
  var passo = 0, proxTempo = 0, compasso = 0;

  /* Progressão (um acorde por compasso), em notas MIDI: baixo + acorde */
  var ACORDES = [
    { b: 50, n: [61, 64, 66, 69] },  /* Dmaj9 */
    { b: 47, n: [57, 62, 66, 69] },  /* Bm9 */
    { b: 52, n: [59, 62, 66, 67] },  /* Em9 */
    { b: 45, n: [55, 59, 61, 66] },  /* A13 */
    { b: 54, n: [57, 61, 64, 66] },  /* F#m7 */
    { b: 47, n: [57, 60, 63, 68] },  /* B7(b9) */
    { b: 52, n: [59, 62, 66, 67] },  /* Em9 */
    { b: 45, n: [55, 59, 62, 64] }   /* A7sus */
  ];
  /* Batida de violão da bossa (semicolcheias dentro de 2 compassos) */
  var BATIDA = [0, 3, 6, 10, 16, 19, 22, 26];
  var BAIXO = [0, 8, 14];

  var cordas = {};
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* Violão de nylon pelo método Karplus-Strong (pré-calculado por nota) */
  function corda(midi) {
    if (cordas[midi]) return cordas[midi];
    var sr = ctx.sampleRate, dur = 2.2, n = Math.floor(sr * dur);
    var buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    var p = Math.round(sr / hz(midi)), lin = new Float32Array(p), i;
    for (i = 0; i < p; i++) lin[i] = (Math.random() * 2 - 1) * 0.5;
    var prev = 0;
    for (i = 0; i < p; i++) { prev = prev * 0.6 + lin[i] * 0.4; lin[i] = prev; } /* ataque macio */
    var k = 0, perda = 0.4985;
    for (i = 0; i < n; i++) {
      var a = lin[k], b = lin[(k + 1) % p];
      var v = (a + b) * perda; lin[k] = v; d[i] = a; k = (k + 1) % p;
    }
    cordas[midi] = buf; return buf;
  }

  function reverb() {
    var sr = ctx.sampleRate, n = Math.floor(sr * 2.6), ir = ctx.createBuffer(2, n, sr);
    for (var c = 0; c < 2; c++) {
      var d = ir.getChannelData(c);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
    }
    var cv = ctx.createConvolver(); cv.buffer = ir; return cv;
  }

  var saidaSeca, saidaMolhada;
  function prepara() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    mestre = ctx.createGain(); mestre.gain.value = 0;
    var tom = ctx.createBiquadFilter(); tom.type = 'lowpass'; tom.frequency.value = 3800;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    tom.connect(comp); comp.connect(mestre); mestre.connect(ctx.destination);
    saidaSeca = ctx.createGain(); saidaSeca.gain.value = 0.9; saidaSeca.connect(tom);
    var rv = reverb(); saidaMolhada = ctx.createGain(); saidaMolhada.gain.value = 0.38;
    saidaMolhada.connect(rv); rv.connect(tom);
  }
  function envia(no, molhado) { no.connect(saidaSeca); if (molhado) no.connect(saidaMolhada); }

  function toca(midi, t, vol, pan) {
    var s = ctx.createBufferSource(); s.buffer = corda(midi);
    var g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + 1.1, 0.25);
    var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    s.connect(g);
    if (p) { p.pan.value = pan || 0; g.connect(p); envia(p, true); } else envia(g, true);
    s.start(t); s.stop(t + 2.2);
  }
  function baixo(midi, t) {
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = hz(midi - 12);
    f.type = 'lowpass'; f.frequency.value = 420;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.34, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + SEMI * 5);
    o.connect(f); f.connect(g); envia(g, false); o.start(t); o.stop(t + SEMI * 6);
  }
  function piano(midi, t, dur) {
    var g = ctx.createGain(), trem = ctx.createOscillator(), tg = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.085, t + 0.02); g.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.4);
    trem.frequency.value = 4.2; tg.gain.value = 0.02; trem.connect(tg); tg.connect(g.gain);
    [1, 2, 3].forEach(function (h, i) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz(midi) * h;
      var og = ctx.createGain(); og.gain.value = [1, 0.22, 0.06][i]; o.connect(og); og.connect(g);
      o.start(t); o.stop(t + dur + 1.5);
    });
    var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = 0.25; g.connect(p); envia(p, true); } else envia(g, true);
    trem.start(t); trem.stop(t + dur + 1.5);
  }
  var ruido = null;
  function chocalho(t, forte) {
    if (!ruido) {
      var n = Math.floor(ctx.sampleRate * 0.08); ruido = ctx.createBuffer(1, n, ctx.sampleRate);
      var d = ruido.getChannelData(0); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    }
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; f.type = 'highpass'; f.frequency.value = 6500; g.gain.value = forte ? 0.028 : 0.014;
    s.connect(f); f.connect(g);
    var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = -0.35; g.connect(p); envia(p, false); } else envia(g, false);
    s.start(t);
  }

  function agenda(t, i) {
    var pos = i % 32, ac = ACORDES[Math.floor(i / 16) % ACORDES.length];
    var leve = (pos % 2 === 1) ? SEMI * 0.12 : 0; /* um pouquinho de balanço */
    t += leve;
    if (BAIXO.indexOf(pos % 16) > -1) baixo(pos % 16 === 8 ? ac.b + 7 : ac.b, t);
    if (BATIDA.indexOf(pos) > -1) {
      ac.n.forEach(function (n, k) { toca(n, t + k * 0.018, k ? 0.1 : 0.12, -0.2 + k * 0.12); });
    }
    if (pos % 2 === 0) chocalho(t, pos % 8 === 0);
    /* melodia lenta e cantada no piano: uma nota longa a cada meio compasso */
    var MEL = [74, 73, 71, 69, 71, 74, 76, 74, 73, 71, 69, 66, 67, 69, 71, 69];
    if (pos % 8 === 2) {
      var idx = Math.floor(i / 8) % MEL.length;
      if (idx % 4 !== 3) piano(MEL[idx], t, SEMI * 7);
    }
  }
  function relogio() {
    while (proxTempo < ctx.currentTime + 0.15) { agenda(proxTempo, passo); proxTempo += SEMI; passo++; }
  }

  /* ---------- lista de faixas licenciadas ---------- */
  var audio = null, ordem = [], atual = -1;
  function embaralha() { ordem = FAIXAS.map(function (_, i) { return i; }); for (var i = ordem.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = ordem[i]; ordem[i] = ordem[j]; ordem[j] = x; } }
  function fade(alvo, ms, fim) {
    var ini = audio.volume, t0 = Date.now();
    (function passo() { var k = Math.min(1, (Date.now() - t0) / ms); audio.volume = ini + (alvo - ini) * k; if (k < 1) requestAnimationFrame(passo); else if (fim) fim(); })();
  }
  function tocaFaixa(n) {
    if (!ordem.length) embaralha();
    atual = (n + ordem.length) % ordem.length;
    var f = FAIXAS[ordem[atual]];
    audio.src = f.arquivo; audio.volume = 0; audio.play().catch(function () {});
    fade(0.55, 1500);
    if (rotulo) rotulo.textContent = f.titulo ? (f.titulo + (f.artista ? ' · ' + f.artista : '')) : PADRAO;
  }
  function ligaLista() {
    if (!audio) {
      audio = new Audio(); audio.preload = 'none';
      audio.addEventListener('ended', function () { tocaFaixa(atual + 1); });
    }
    if (atual < 0) tocaFaixa(0); else { audio.play().catch(function () {}); fade(0.55, 1200); }
  }
  if (prox) prox.addEventListener('click', function () { if (FAIXAS.length && tocando) fade(0, 500, function () { tocaFaixa(atual + 1); }); });

  function liga() {
    tocando = true; marca(true);
    if (FAIXAS.length) { ligaLista(); return; }
    if (rotulo) rotulo.textContent = 'Bossa nova instrumental';
    if (!ctx) prepara();
    if (ctx.state === 'suspended') ctx.resume();
    proxTempo = ctx.currentTime + 0.08;
    mestre.gain.cancelScheduledValues(ctx.currentTime);
    mestre.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
    clearInterval(timer); timer = setInterval(relogio, 40);
  }
  function marca(on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.classList.toggle('ligada', on);
    btn.setAttribute('aria-label', on ? 'Desligar a Rádio Anallu' : 'Ligar a Rádio Anallu');
    if (prox) prox.hidden = !(on && FAIXAS.length > 1);
    if (!on && rotulo) rotulo.textContent = PADRAO;
    try { localStorage.setItem('ac_musica', on ? '1' : '0'); } catch (e) {}
  }
  function desliga() {
    tocando = false; marca(false);
    if (audio) fade(0, 600, function () { if (!tocando) audio.pause(); });
    if (ctx) mestre.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
    setTimeout(function () { if (!tocando) clearInterval(timer); }, 1500);
  }
  btn.addEventListener('click', function () { if (dica) dica.hidden = true; tocando ? desliga() : liga(); });
  document.addEventListener('visibilitychange', function () {
    if (!tocando) return;
    if (audio && FAIXAS.length) { if (document.hidden) audio.pause(); else audio.play().catch(function () {}); }
    else if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); }
  });

  var pref = null; try { pref = localStorage.getItem('ac_musica'); } catch (e) {}
  if (pref === '1') {
    /* ela já tinha ligado antes: volta a tocar no primeiro toque na página */
    var volta = function () { document.removeEventListener('pointerdown', volta); if (!tocando) liga(); };
    document.addEventListener('pointerdown', volta);
  } else if (pref === null && dica) {
    /* espera o aviso de cookies sair da frente antes de sugerir a música */
    var tentaDica = function (n) {
      var ck = document.getElementById('cookies');
      if (ck && !ck.hidden && n < 15) { setTimeout(function () { tentaDica(n + 1); }, 2000); return; }
      if (!tocando) { dica.hidden = false; setTimeout(function () { dica.hidden = true; }, 7000); }
    };
    setTimeout(function () { tentaDica(0); }, 3500);
  }
})();
