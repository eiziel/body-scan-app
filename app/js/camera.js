/* Body Scan — câmera guiada com disparo automático (frente, lado e costas).
   A cada fração de segundo o quadro é analisado (PhotoScan.detectar): a pessoa precisa caber
   inteira, ocupar boa parte da altura, estar centralizada, com os braços afastados (frente e costas),
   o celular reto (quando há sensor) e parada. Com tudo certo, conta 3, 2, 1 e fotografa.
   Funciona só em conexão segura (https ou localhost): é regra do navegador para a câmera ao vivo. */
(function () {
  "use strict";
  const ROT = { frente: "Frente", lado: "Lado", costas: "Costas" };
  const FALA = {
    frente: "Fique de frente para a câmera, braços um pouco afastados do corpo.",
    lado: "Agora vire de lado, com o lado direito para a câmera, braços ao longo do corpo.",
    costas: "Agora fique de costas para a câmera, braços um pouco afastados."
  };
  const bloqueada = () => !!(document.featurePolicy && document.featurePolicy.allowsFeature && !document.featurePolicy.allowsFeature("camera"));
  const disponivel = () => !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && !bloqueada();

  function abrir(opts) {
    const poses = opts.poses || ["frente", "lado", "costas"];
    const fotos = Object.assign({}, opts.iniciais || {});
    const st = { i: Math.max(0, poses.findIndex((p) => !fotos[p])), auto: true, som: true, frente: "environment", stream: null, hist: [], okDesde: 0, conta: null, armadoEm: 0, larguraFrente: null, nivel: null, vivo: true, lock: null };
    if (st.i < 0 || st.i >= poses.length) st.i = 0;
    const el = document.createElement("div");
    el.className = "cam"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Câmera guiada");
    el.innerHTML = `
      <video playsinline muted autoplay></video>
      <canvas class="cam-guia" aria-hidden="true"></canvas>
      <div class="cam-flash" aria-hidden="true"></div>
      <div class="cam-top">
        <ol class="cam-poses">${poses.map((p) => `<li data-p="${p}"><i></i>${ROT[p]}</li>`).join("")}</ol>
        <button type="button" class="cam-x" data-a="fechar" aria-label="Fechar câmera">×</button>
      </div>
      <div class="cam-msg" role="status" aria-live="assertive"><b>Abrindo a câmera…</b><small></small></div>
      <div class="cam-count" aria-hidden="true"></div>
      <div class="cam-nivel" hidden aria-hidden="true"><i></i></div>
      <div class="cam-bar">
        <button type="button" class="cam-tg on" data-a="auto" aria-pressed="true"><b>Auto</b><small>disparo</small></button>
        <button type="button" class="cam-shot" data-a="foto" aria-label="Tirar foto agora"><span></span></button>
        <button type="button" class="cam-tg" data-a="virar" aria-label="Trocar câmera frontal ou traseira"><b>⟲</b><small>câmera</small></button>
        <button type="button" class="cam-tg on" data-a="som" aria-pressed="true"><b>Som</b><small>voz</small></button>
      </div>
      <div class="cam-review" hidden>
        <h2>Confira as fotos</h2>
        <div class="cam-thumbs"></div>
        <div class="cam-review-bar"><button type="button" class="btn" data-a="voltar">Continuar na câmera</button><button type="button" class="btn btn-primary" data-a="usar">Usar estas fotos</button></div>
      </div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add("cam-aberta");
    const $ = (s) => el.querySelector(s);
    const video = $("video"), guia = $(".cam-guia"), msg = $(".cam-msg");
    const peq = document.createElement("canvas");
    const pose = () => poses[st.i];

    /* ---------- Som e voz ---------- */
    let ac = null;
    const bip = (f = 880, d = 0.12) => { if (!st.som) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.3, ac.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d + 0.02); } catch (e) {} };
    let ultimaFala = "";
    const falar = (t, forcar) => {
      if (!st.som || !window.speechSynthesis || (!forcar && t === ultimaFala)) return; ultimaFala = t;
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "pt-BR"; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) {}
    };
    let msgAtual = "", falaEm = 0;
    const aviso = (t, dica, voz) => {
      if (t !== msgAtual) { msg.innerHTML = `<b>${t}</b><small>${dica || ""}</small>`; msgAtual = t; }
      if (voz && Date.now() - falaEm > 3500) { falar(voz); falaEm = Date.now(); }
    };

    /* ---------- Câmera ---------- */
    async function ligar() {
      parar();
      try {
        st.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: st.frente, width: { ideal: 1920 }, height: { ideal: 1920 } } });
        video.srcObject = st.stream; video.classList.toggle("espelho", st.frente === "user");
        await video.play().catch(() => {});
        aviso("Posicione o celular", "Em pé, na altura do umbigo, a uns 2,5 m. Fundo liso ajuda.");
        armar();
      } catch (e) {
        aviso("Não foi possível abrir a câmera", (e && e.name === "NotAllowedError" ? "Permita o uso da câmera nas configurações do navegador e tente de novo." : "Confira se outro aplicativo está usando a câmera.") + " Ou feche e toque em cada quadro (Frente, Lado, Costas) para tirar a foto com a câmera normal do celular.");
      }
    }
    function parar() { if (st.stream) st.stream.getTracks().forEach((t) => t.stop()); st.stream = null; }
    function armar() {
      st.hist = []; st.okDesde = 0; cancelaConta(); st.armadoEm = Date.now() + (fotos[poses[Math.max(0, st.i - 1)]] && st.i > 0 ? 3500 : 1200);
      el.querySelectorAll(".cam-poses li").forEach((li) => { li.classList.toggle("feito", !!fotos[li.dataset.p]); li.classList.toggle("ativo", li.dataset.p === pose()); });
      falar(FALA[pose()], true); falaEm = Date.now();
    }

    /* Sensor de inclinação: celular em pé e reto (beta ≈ 90°, gamma ≈ 0°). */
    const onOri = (e) => { if (e.beta === null) return; st.nivel = { b: e.beta, g: e.gamma, t: Date.now() }; };
    window.addEventListener("deviceorientation", onOri);
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") DeviceOrientationEvent.requestPermission().catch(() => {});

    /* ---------- Desenho da guia ---------- */
    function areaVideo() {
      const W = el.clientWidth, H = el.clientHeight, vw = video.videoWidth || 9, vh = video.videoHeight || 16;
      const k = Math.min(W / vw, H / vh); const w = vw * k, h = vh * k;
      return { x: (W - w) / 2, y: (H - h) / 2, w, h };
    }
    function desenhar(d, ok) {
      const dpr = window.devicePixelRatio || 1, W = el.clientWidth, H = el.clientHeight;
      if (guia.width !== W * dpr) { guia.width = W * dpr; guia.height = H * dpr; }
      const g = guia.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const r = areaVideo(), X = (f) => r.x + (st.frente === "user" ? 1 - f : f) * r.w, Y = (f) => r.y + f * r.h;
      // Faixas alvo: cabeça e pés com folga, corpo entre 55% e 95% da altura
      g.fillStyle = "rgba(198,255,61,.07)"; g.fillRect(r.x, Y(0.03), r.w, Y(0.2) - Y(0.03)); g.fillRect(r.x, Y(0.8), r.w, Y(0.98) - Y(0.8));
      g.setLineDash([6, 6]); g.lineWidth = 1.5; g.strokeStyle = "rgba(198,255,61,.35)";
      // Silhueta de referência
      const cx = r.x + r.w / 2, top = Y(0.12), alt = Y(0.9) - top, la = pose() === "lado";
      g.beginPath(); g.ellipse(cx, top + alt * 0.06, alt * 0.045, alt * 0.06, 0, 0, Math.PI * 2); g.stroke();
      const om = alt * (la ? 0.07 : 0.12), qu = alt * (la ? 0.08 : 0.1), pe = alt * (la ? 0.05 : 0.08);
      g.beginPath(); g.moveTo(cx - om, top + alt * 0.17); g.lineTo(cx + om, top + alt * 0.17); g.lineTo(cx + qu, top + alt * 0.5); g.lineTo(cx + pe, top + alt); g.lineTo(cx - pe, top + alt); g.lineTo(cx - qu, top + alt * 0.5); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(cx, r.y); g.lineTo(cx, r.y + r.h); g.strokeStyle = "rgba(34,211,238,.35)"; g.stroke();
      g.setLineDash([]);
      if (d && d.ok) {
        g.strokeStyle = ok ? "#34d399" : "#ffb547"; g.lineWidth = 3;
        const x0 = Math.min(X(d.x0), X(d.x1)), x1 = Math.max(X(d.x0), X(d.x1));
        const c = 18; [[x0, Y(d.top), 1, 1], [x1, Y(d.top), -1, 1], [x0, Y(d.bot), 1, -1], [x1, Y(d.bot), -1, -1]].forEach(([x, y, sx, sy]) => { g.beginPath(); g.moveTo(x + sx * c, y); g.lineTo(x, y); g.lineTo(x, y + sy * c); g.stroke(); });
      }
    }

    /* ---------- Análise e disparo ---------- */
    function cancelaConta() { if (st.conta) { clearInterval(st.conta.iv); st.conta = null; $(".cam-count").textContent = ""; el.classList.remove("contando"); } }
    function contar() {
      let n = 3; $(".cam-count").textContent = n; el.classList.add("contando"); bip(660);
      st.conta = { iv: setInterval(() => { n--; if (n > 0) { $(".cam-count").textContent = n; bip(660); } else { cancelaConta(); capturar(); } }, 1000) };
    }
    function avaliar(d) {
      if (!d.ok) return ["Procurando a pessoa", "Corpo inteiro no quadro, em frente a um fundo liso.", "Fique em frente à câmera, com o corpo inteiro aparecendo."];
      const h = d.bot - d.top;
      if (d.borda || d.top < 0.02 || d.bot > 0.985 || h > 0.95) return ["Afaste-se um pouco", "Cabeça e pés precisam aparecer com folga.", "Dê um passo para trás."];
      if (h < 0.55) return ["Chegue mais perto", "O corpo deve ocupar mais da metade da altura da tela.", "Dê um passo para a frente."];
      if (Math.abs(d.cx - 0.5) > 0.07) { const esq = d.cx < 0.5; return [esq ? "Um passo para a sua esquerda" : "Um passo para a sua direita", "Fique no centro, sobre a linha azul.", esq ? "Dê um passo para a sua esquerda." : "Dê um passo para a sua direita."]; }
      if (pose() !== "lado" && !d.bracos) return ["Afaste um pouco os braços", "Deixe um espaço entre os braços e o tronco.", "Afaste um pouco os braços do corpo."];
      const larg = (d.x1 - d.x0) / h;
      if (pose() === "lado" && st.larguraFrente && larg > st.larguraFrente * 0.85) return ["Vire de lado", "Lado direito para a câmera.", FALA.lado];
      const nv = st.nivel && Date.now() - st.nivel.t < 1500 ? st.nivel : null;
      if (nv && (Math.abs(nv.b - 90) > 8 || Math.abs(nv.g) > 6)) return ["Deixe o celular reto", "Em pé, sem inclinar para a frente, para trás ou para os lados.", null];
      return null;
    }
    function quadro() {
      if (!st.vivo) return;
      if (!video.videoWidth || el.classList.contains("revisao")) { desenhar(null); return; }
      const k = 300 / video.videoHeight; peq.width = Math.round(video.videoWidth * k); peq.height = 300;
      peq.getContext("2d", { willReadFrequently: true }).drawImage(video, 0, 0, peq.width, peq.height);
      let d; try { d = window.PhotoScan.detectar(peq, pose() === "lado"); } catch (e) { d = { ok: false }; }
      const nv = st.nivel && Date.now() - st.nivel.t < 1500 ? st.nivel : null;
      const nb = $(".cam-nivel"); nb.hidden = !nv; if (nv) { nb.firstElementChild.style.transform = `translate(${Math.max(-40, Math.min(40, nv.g * 4))}px, ${Math.max(-40, Math.min(40, (nv.b - 90) * 4))}px)`; nb.classList.toggle("ok", Math.abs(nv.b - 90) <= 8 && Math.abs(nv.g) <= 6); }
      const prob = avaliar(d);
      st.hist.push(d.ok ? [d.top, d.bot, d.cx] : null); if (st.hist.length > 5) st.hist.shift();
      const parado = st.hist.length >= 4 && st.hist.every((x) => x) && ["0", "1", "2"].every((j) => { const v = st.hist.map((x) => x[j]); return Math.max(...v) - Math.min(...v) < 0.025; });
      desenhar(d, !prob && parado);
      if (!st.auto) { if (!st.conta) aviso(prob ? prob[0] : "Pronto para a foto", prob ? prob[1] : "Disparo automático desligado: toque no botão branco."); return; }
      if (Date.now() < st.armadoEm) { aviso(ROT[pose()], FALA[pose()]); return; }
      if (prob) { cancelaConta(); st.okDesde = 0; aviso(prob[0], prob[1], prob[2]); return; }
      if (!parado) { cancelaConta(); st.okDesde = 0; aviso("Fique parado", "Só um instante…", "Fique parado."); return; }
      if (!st.okDesde) st.okDesde = Date.now();
      if (!st.conta && Date.now() - st.okDesde > 500) { aviso("Perfeito, não se mexa", ""); falar("Não se mexa."); contar(); }
      if (!st.larguraFrente && pose() === "frente" && d.ok) st.ultimaLargura = (d.x1 - d.x0) / (d.bot - d.top);
    }
    function capturar() {
      if (!video.videoWidth) return;
      const k = Math.min(1, 1000 / Math.max(video.videoWidth, video.videoHeight));
      const c = document.createElement("canvas"); c.width = Math.round(video.videoWidth * k); c.height = Math.round(video.videoHeight * k);
      const g = c.getContext("2d"); g.drawImage(video, 0, 0, c.width, c.height);
      const p = pose(); fotos[p] = c.toDataURL("image/jpeg", 0.85);
      if (p === "frente" && st.ultimaLargura) st.larguraFrente = st.ultimaLargura;
      el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 300); bip(1320, 0.18);
      if (navigator.vibrate) navigator.vibrate(120);
      const prox = poses.findIndex((q, j) => j > st.i && !fotos[q]), resta = poses.findIndex((q) => !fotos[q]);
      if (prox >= 0 || resta >= 0) { st.i = prox >= 0 ? prox : resta; armar(); }
      else { falar("Pronto. Confira as fotos.", true); revisar(); }
    }
    function revisar() {
      cancelaConta(); el.classList.add("revisao"); $(".cam-review").hidden = false;
      $(".cam-thumbs").innerHTML = poses.map((p) => `<figure>${fotos[p] ? `<img src="${fotos[p]}" alt="Foto de ${p}">` : `<div class="cam-vazio">Sem foto</div>`}<figcaption>${ROT[p]}<button type="button" class="btn btn-sm" data-a="refazer" data-p="${p}">Refazer</button></figcaption></figure>`).join("");
      $('[data-a="usar"]').disabled = !poses.some((p) => fotos[p]);
    }
    function fechar(salvar) {
      st.vivo = false; clearInterval(iv); cancelaConta(); parar();
      window.removeEventListener("deviceorientation", onOri); document.removeEventListener("visibilitychange", onVis); document.removeEventListener("keydown", onKey);
      try { speechSynthesis.cancel(); } catch (e) {}
      if (st.lock) st.lock.release().catch(() => {});
      document.documentElement.classList.remove("cam-aberta");
      if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
      el.remove();
      if (opts.onFechar) opts.onFechar();
      if (salvar && opts.onFim) opts.onFim(fotos);
      if (opts.voltarFoco) opts.voltarFoco.focus();
    }

    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      const a = b.dataset.a;
      if (a === "fechar") { if (Object.keys(fotos).some((p) => fotos[p] && !(opts.iniciais || {})[p]) && !el.classList.contains("revisao")) revisar(); else fechar(false); }
      if (a === "foto") { cancelaConta(); capturar(); }
      if (a === "auto") { st.auto = !st.auto; b.classList.toggle("on", st.auto); b.setAttribute("aria-pressed", st.auto); cancelaConta(); st.okDesde = 0; }
      if (a === "som") { st.som = !st.som; b.classList.toggle("on", st.som); b.setAttribute("aria-pressed", st.som); if (!st.som) try { speechSynthesis.cancel(); } catch (x) {} }
      if (a === "virar") { st.frente = st.frente === "environment" ? "user" : "environment"; ligar(); }
      if (a === "refazer") { fotos[b.dataset.p] = null; st.i = poses.indexOf(b.dataset.p); el.classList.remove("revisao"); $(".cam-review").hidden = true; armar(); }
      if (a === "voltar") { el.classList.remove("revisao"); $(".cam-review").hidden = true; if (poses.every((p) => fotos[p])) { st.i = 0; } armar(); }
      if (a === "usar") fechar(true);
    });
    const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); fechar(false); } if (e.key === " " && e.target === document.body) { e.preventDefault(); capturar(); } };
    document.addEventListener("keydown", onKey);
    const onVis = () => { if (document.hidden) { cancelaConta(); parar(); } else if (st.vivo && !st.stream) ligar(); };
    document.addEventListener("visibilitychange", onVis);
    if (navigator.wakeLock) navigator.wakeLock.request("screen").then((l) => (st.lock = l)).catch(() => {});
    if (el.requestFullscreen && matchMedia("(max-width: 900px)").matches) el.requestFullscreen().catch(() => {});
    const iv = setInterval(quadro, 200);
    $(".cam-x").focus();
    ligar();
    return { fechar: () => fechar(false), _st: st, _capturar: capturar };
  }

  window.CameraGuiada = { abrir, disponivel };
})();
