/* Body Scan — análise postural nas fotos.
   O profissional confere pontos anatômicos sobre a foto (o sistema sugere a posição inicial pela silhueta),
   e o sistema calcula inclinações e distâncias usando a altura do aluno como régua.
   Pontos ficam guardados como fração da imagem (0 a 1), então valem em qualquer tamanho de tela. */
(function () {
  "use strict";

  const PONTOS = {
    frente: [["cabeca", "Centro da cabeça"], ["ombroD", "Ombro D"], ["ombroE", "Ombro E"], ["quadrilD", "Crista ilíaca D"], ["quadrilE", "Crista ilíaca E"], ["joelhoD", "Joelho D"], ["joelhoE", "Joelho E"], ["tornD", "Tornozelo D"], ["tornE", "Tornozelo E"]],
    lado: [["orelha", "Orelha (trago)"], ["ombro", "Ombro (acrômio)"], ["quadril", "Quadril (trocânter)"], ["joelho", "Joelho"], ["tornozelo", "Tornozelo (maléolo)"]]
  };
  PONTOS.costas = PONTOS.frente;
  const AJUDA = {
    frente: "Ombros no acrômio (ponta do ombro), crista ilíaca no alto do osso do quadril, joelho no centro da patela, tornozelo no maléolo.",
    costas: "Mesmos pontos vistos de costas. Nesta foto, o lado direito do aluno fica à direita da imagem.",
    lado: "Linha de prumo sai do tornozelo. Marque trago da orelha, acrômio, trocânter maior do fêmur e lateral do joelho."
  };

  /* ---------- Posição inicial pela silhueta ---------- */
  function runsAt(enq, f) {
    const y = Math.round((enq.top + f * (enq.bot - enq.top)) * enq.mh), w = enq.mw, out = [];
    if (y < 0 || y >= enq.mh) return out;
    let x0 = -1;
    for (let x = 0; x <= w; x++) {
      const on = x < w && enq.mask[y * w + x];
      if (on && x0 < 0) x0 = x; else if (!on && x0 >= 0) { if (x - x0 > 2) out.push([x0 / w, (x - 1) / w]); x0 = -1; }
    }
    return out;
  }
  const yAt = (enq, f) => enq.top + f * (enq.bot - enq.top);
  function iniciais(enq, pose) {
    const cx = enq.cx, P = {};
    const central = (f) => { const rs = runsAt(enq, f); return rs.find((r) => r[0] <= cx && r[1] >= cx) || rs.sort((a, b) => Math.abs((a[0] + a[1]) / 2 - cx) - Math.abs((b[0] + b[1]) / 2 - cx))[0] || [cx - 0.05, cx + 0.05]; };
    const pernas = (f) => { const rs = runsAt(enq, f).filter((r) => r[1] - r[0] < 0.25); const l = rs.filter((r) => (r[0] + r[1]) / 2 < cx).pop(), r = rs.find((r) => (r[0] + r[1]) / 2 >= cx); return [l ? (l[0] + l[1]) / 2 : cx - 0.04, r ? (r[0] + r[1]) / 2 : cx + 0.04]; };
    if (pose === "lado") {
      const c = (f) => { const r = central(f); return (r[0] + r[1]) / 2; };
      P.orelha = [c(0.07), yAt(enq, 0.07)]; P.ombro = [c(0.2), yAt(enq, 0.2)]; P.quadril = [c(0.5), yAt(enq, 0.5)];
      P.joelho = [c(0.72), yAt(enq, 0.72)]; P.tornozelo = [c(0.955), yAt(enq, 0.955)];
      return P;
    }
    const t = central(0.2), h = central(0.47), k = pernas(0.72), a = pernas(0.955);
    // na foto de frente o lado direito do aluno fica à esquerda da imagem; de costas, à direita
    const inv = pose === "costas";
    const LR = (l, r) => inv ? [r, l] : [l, r];
    const [oD, oE] = LR(t[0] + 0.01, t[1] - 0.01), [qD, qE] = LR(h[0] + 0.01, h[1] - 0.01), [jD, jE] = LR(k[0], k[1]), [tD, tE] = LR(a[0], a[1]);
    P.cabeca = [central(0.06).reduce((x, y) => (x + y) / 2), yAt(enq, 0.06)];
    P.ombroD = [oD, yAt(enq, 0.2)]; P.ombroE = [oE, yAt(enq, 0.2)];
    P.quadrilD = [qD, yAt(enq, 0.47)]; P.quadrilE = [qE, yAt(enq, 0.47)];
    P.joelhoD = [jD, yAt(enq, 0.72)]; P.joelhoE = [jE, yAt(enq, 0.72)];
    P.tornD = [tD, yAt(enq, 0.955)]; P.tornE = [tE, yAt(enq, 0.955)];
    return P;
  }

  /* ---------- Medidas ----------
     img: { w, h } em pixels; escala: cm por pixel (altura / altura do corpo na foto). */
  const grau = (v, lim) => v >= lim[2] ? 3 : v >= lim[1] ? 2 : v >= lim[0] ? 1 : 0;
  function medir(pose, P, img, escala, virado) {
    const px = (p) => [p[0] * img.w, p[1] * img.h];
    const out = { linhas: [], sugestoes: [] };
    const add = (k, t, v, u, g, desc, sug) => { out.linhas.push({ k, t, v, u, g, desc }); if (sug && g) out.sugestoes.push({ k: sug, grau: g }); };
    if (pose === "lado") {
      const fwd = virado === "esquerda" ? -1 : 1;
      const [ax] = px(P.tornozelo);
      const adiante = (p) => (px(p)[0] - ax) * fwd * escala; // cm à frente da linha de prumo
      const cab = (px(P.orelha)[0] - px(P.ombro)[0]) * fwd * escala;
      add("cabeca", "Cabeça à frente do ombro", +cab.toFixed(1), "cm", grau(cab, [4, 7, 10]), "Distância horizontal do trago até o acrômio.", "cabecaAnteriorizada");
      const omb = adiante(P.ombro);
      add("ombro", "Ombro em relação ao prumo", +omb.toFixed(1), "cm", grau(omb, [4, 7, 10]), "Positivo: à frente da linha de prumo.", "ombrosProtusos");
      const qua = adiante(P.quadril);
      add("quadril", "Quadril em relação ao prumo", +qua.toFixed(1), "cm", 0, "Positivo: quadril projetado para a frente.");
      // joelho atrás da linha quadril–tornozelo = hiperextensão
      const [hx, hy] = px(P.quadril), [kx, ky] = px(P.joelho), [tx, ty] = px(P.tornozelo);
      const xLinha = hx + (tx - hx) * ((ky - hy) / ((ty - hy) || 1));
      const atras = (xLinha - kx) * fwd * escala;
      add("joelho", "Joelho atrás da linha quadril–tornozelo", +atras.toFixed(1), "cm", grau(atras, [1.5, 3, 5]), "Positivo sugere joelho em hiperextensão.", "recurvato");
      return out;
    }
    const inc = (a, b) => { const [x1, y1] = px(a), [x2, y2] = px(b); return { deg: Math.atan2(Math.abs(y1 - y2), Math.abs(x1 - x2)) * 180 / Math.PI, cm: Math.abs(y1 - y2) * escala, baixoD: y1 > y2 }; };
    const o = inc(P.ombroD, P.ombroE);
    add("ombros", `Inclinação dos ombros${o.cm >= 0.5 ? ` · ${o.baixoD ? "direito" : "esquerdo"} mais baixo` : ""}`, +o.deg.toFixed(1), "°", grau(o.deg, [1.5, 3, 5]), `${o.cm.toFixed(1).replace(".", ",")} cm de diferença de altura.`, "ombroDesnivel");
    const q = inc(P.quadrilD, P.quadrilE);
    add("pelve", `Inclinação da pelve${q.cm >= 0.5 ? ` · ${q.baixoD ? "direita" : "esquerda"} mais baixa` : ""}`, +q.deg.toFixed(1), "°", grau(q.deg, [1.5, 3, 5]), `${q.cm.toFixed(1).replace(".", ",")} cm de diferença de altura.`, "pelveDesnivel");
    const meio = (px(P.tornD)[0] + px(P.tornE)[0]) / 2;
    const lat = Math.abs(px(P.cabeca)[0] - meio) * escala;
    add("lateral", "Desvio lateral da cabeça", +lat.toFixed(1), "cm", grau(lat, [2, 4, 6]), "Distância do centro da cabeça até o meio dos tornozelos.", "escoliose");
    const dj = Math.abs(px(P.joelhoD)[0] - px(P.joelhoE)[0]), dt = Math.abs(px(P.tornD)[0] - px(P.tornE)[0]);
    const razao = dt ? dj / dt : 1;
    const valgo = razao < 1 ? grau((1 - razao) * 100, [15, 30, 45]) : 0, varo = razao > 1 ? grau((razao - 1) * 100, [25, 50, 80]) : 0;
    add("joelhos", "Distância joelhos / tornozelos", +razao.toFixed(2), "×", Math.max(valgo, varo), razao < 1 ? "Joelhos mais próximos que os tornozelos." : "Joelhos mais afastados que os tornozelos.", valgo ? "valgoJoelho" : varo ? "varoJoelho" : null);
    return out;
  }

  /* ---------- Ferramenta interativa ---------- */
  function montar(box, opts) {
    // opts: { src, pose, altura, marcas (salvas), onChange(marcas, medidas) }
    const PS = window.PhotoScan;
    const st = { pose: opts.pose, P: null, enq: null, virado: (opts.marcas && opts.marcas.virado) || "direita", arr: null, sel: null };
    box.innerHTML = `<div class="pt-wrap"><div class="pt-stage"><canvas class="pt-cv" tabindex="0" aria-label="Foto com pontos posturais. Arraste os pontos; com o teclado, Tab escolhe o ponto e as setas movem."></canvas></div>
      <div class="pt-side"><p class="hint pt-ajuda">${AJUDA[st.pose]}</p>
        ${st.pose === "lado" ? `<div class="seg seg-sm pt-virado" role="radiogroup" aria-label="Para onde o aluno está virado"><label><input type="radio" name="pt-virado" value="esquerda"><span>Virado ◀</span></label><label><input type="radio" name="pt-virado" value="direita"><span>Virado ▶</span></label></div>` : ""}
        <div class="pt-res" role="status" aria-live="polite"></div>
        <div class="btn-row"><button type="button" class="btn btn-sm btn-ghost pt-reset">Repor pontos</button></div></div></div>`;
    const cv = box.querySelector(".pt-cv"), ctx = cv.getContext("2d"), res = box.querySelector(".pt-res");
    if (opts.leitura) { box.querySelectorAll(".pt-reset, .pt-virado, .pt-ajuda").forEach((n) => n.remove()); cv.removeAttribute("tabindex"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Foto com os pontos posturais marcados"); }
    let img, W = 0, Hc = 0, k = 1, ox = 0, oy = 0;
    const lista = PONTOS[st.pose];
    const escala = () => { const h = (st.enq.bot - st.enq.top) * img.height; return h > 0 ? (+opts.altura || 170) / h : 0.2; };
    function calcular() {
      const m = medir(st.pose, st.P, { w: img.width, h: img.height }, escala(), st.virado);
      res.innerHTML = `<table class="pt-tab"><tbody>${m.linhas.map((l) => `<tr><td>${l.t}<div class="hint">${l.desc}</div></td><td class="num mono">${String(l.v).replace(".", ",")}${l.u === "°" ? "°" : " " + l.u}</td><td>${l.g ? `<span class="tag ${l.g === 3 ? "bad" : "warn"}">${["", "Leve", "Moderado", "Acentuado"][l.g]}</span>` : `<span class="tag good">Ok</span>`}</td></tr>`).join("")}</tbody></table>`;
      if (opts.onChange) opts.onChange({ pts: st.P, virado: st.virado }, m);
      return m;
    }
    function desenhar() {
      const maxW = cv.parentElement.clientWidth || 360, maxH = Math.min(620, Math.max(420, window.innerHeight * 0.7));
      k = Math.min(maxW / img.width, maxH / img.height); W = Math.round(img.width * k); Hc = Math.round(img.height * k);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = W * dpr; cv.height = Hc * dpr; cv.style.width = W + "px"; cv.style.height = Hc + "px"; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.drawImage(img, 0, 0, W, Hc);
      ctx.fillStyle = "rgba(5,8,11,.25)"; ctx.fillRect(0, 0, W, Hc);
      const p = (key) => [st.P[key][0] * W, st.P[key][1] * Hc];
      ctx.lineWidth = 1.5;
      // linha de prumo
      ctx.setLineDash([6, 5]); ctx.strokeStyle = "rgba(198,255,61,.85)";
      const xp = st.pose === "lado" ? p("tornozelo")[0] : (p("tornD")[0] + p("tornE")[0]) / 2;
      ctx.beginPath(); ctx.moveTo(xp, 0); ctx.lineTo(xp, Hc); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(34,211,238,.95)";
      const seg = (a, b) => { const [x1, y1] = p(a), [x2, y2] = p(b); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      const hor = (a) => { const [, y] = p(a); ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.restore(); };
      if (st.pose === "lado") { seg("orelha", "ombro"); seg("ombro", "quadril"); seg("quadril", "joelho"); seg("joelho", "tornozelo"); }
      else { hor("ombroD"); hor("quadrilD"); seg("ombroD", "ombroE"); seg("quadrilD", "quadrilE"); seg("joelhoD", "tornD"); seg("joelhoE", "tornE"); seg("quadrilD", "joelhoD"); seg("quadrilE", "joelhoE"); }
      ctx.font = "500 11px 'JetBrains Mono', monospace";
      for (const [key, nome] of lista) {
        const [x, y] = p(key), on = st.sel === key;
        ctx.beginPath(); ctx.arc(x, y, on ? 8 : 6, 0, Math.PI * 2); ctx.fillStyle = on ? "#c6ff3d" : "#22d3ee"; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = "#05080b"; ctx.stroke(); ctx.lineWidth = 1.5;
        if (on || W > 380) { const t = nome.replace(/ \(.*\)/, ""), tw = ctx.measureText(t).width; const lx = x + 12 + tw > W ? x - 12 - tw - 8 : x + 12; ctx.fillStyle = "rgba(5,8,11,.75)"; ctx.fillRect(lx - 4, y - 9, tw + 8, 18); ctx.fillStyle = on ? "#c6ff3d" : "#e6f7fb"; ctx.fillText(t, lx, y + 4); }
      }
    }
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    if (!opts.leitura) {
    cv.addEventListener("pointerdown", (e) => {
      const [x, y] = pos(e); let best = null, bd = 1e9;
      for (const [key] of lista) { const d = Math.hypot((st.P[key][0] - x) * W, (st.P[key][1] - y) * Hc); if (d < bd) { bd = d; best = key; } }
      if (bd < 28) { st.arr = best; st.sel = best; cv.setPointerCapture(e.pointerId); e.preventDefault(); desenhar(); }
    });
    cv.addEventListener("pointermove", (e) => { if (!st.arr) return; const [x, y] = pos(e); st.P[st.arr] = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))]; desenhar(); });
    const solta = () => { if (st.arr) { st.arr = null; calcular(); } };
    cv.addEventListener("pointerup", solta); cv.addEventListener("pointercancel", solta);
    cv.addEventListener("keydown", (e) => {
      const ks = lista.map(([key]) => key);
      if (e.key === "Tab" && !e.shiftKey && st.sel !== ks[ks.length - 1]) { e.preventDefault(); st.sel = ks[(ks.indexOf(st.sel) + 1) % ks.length]; desenhar(); return; }
      if (e.key === "Tab" && e.shiftKey && st.sel && st.sel !== ks[0]) { e.preventDefault(); st.sel = ks[ks.indexOf(st.sel) - 1]; desenhar(); return; }
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d && st.sel) { e.preventDefault(); const p0 = st.P[st.sel], f = e.shiftKey ? 5 : 1; st.P[st.sel] = [p0[0] + d[0] * f / W, p0[1] + d[1] * f / Hc]; desenhar(); calcular(); }
    });
    cv.addEventListener("focus", () => { if (!st.sel) { st.sel = lista[0][0]; desenhar(); } });
    box.querySelectorAll('input[name="pt-virado"]').forEach((r) => { r.checked = r.value === st.virado; r.addEventListener("change", () => { st.virado = r.value; calcular(); }); });
    box.querySelector(".pt-reset").addEventListener("click", () => { st.P = iniciais(st.enq, st.pose); desenhar(); calcular(); });
    }
    const ro = new ResizeObserver(() => { if (img) desenhar(); }); ro.observe(box);
    (async () => {
      st.enq = await PS.enquadrar(opts.src, st.pose === "lado"); img = st.enq.img;
      const salvo = opts.marcas && opts.marcas.pts;
      st.P = salvo && lista.every(([key]) => salvo[key]) ? JSON.parse(JSON.stringify(salvo)) : iniciais(st.enq, st.pose);
      desenhar(); calcular();
    })().catch(() => { res.innerHTML = `<p class="field-error">Não foi possível abrir a foto.</p>`; });
    return { destroy() { ro.disconnect(); } };
  }

  window.Postura = { PONTOS, iniciais, medir, montar };
})();
