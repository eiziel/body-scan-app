/* Body Scan — scan por fotos.
   Estima perímetros a partir de duas fotos (frente e lado; costas opcional).
   Método: separa a silhueta do fundo liso, usa a altura do aluno como régua
   (altura em cm / altura da silhueta em pixels), mede a largura (frente) e a
   profundidade (lado) em cada nível do corpo e calcula o perímetro de uma elipse.
   Tudo roda no navegador, sem enviar fotos para lugar nenhum. */
(function () {
  "use strict";

  /* Níveis do corpo como fração da altura, medidos do topo da cabeça (0) aos pés (1). */
  const SITES = [
    { k: "pescoco", nome: "Pescoço", tipo: "tronco", busca: [0.135, 0.19], modo: "min" },
    { k: "ombros", nome: "Ombros", tipo: "tronco", busca: [0.17, 0.235], modo: "max" },
    { k: "torax", nome: "Tórax", tipo: "tronco", f: 0.285 },
    { k: "cintura", nome: "Cintura", tipo: "tronco", busca: [0.33, 0.44], modo: "min" },
    { k: "abdomen", nome: "Abdômen", tipo: "tronco", f: 0.42 },
    { k: "quadril", nome: "Quadril", tipo: "tronco", busca: [0.45, 0.55], modo: "max" },
    { k: "coxa", nome: "Coxa", tipo: "perna", f: 0.575 },
    { k: "panturrilha", nome: "Panturrilha", tipo: "perna", busca: [0.74, 0.85], modo: "max" },
    { k: "braco", nome: "Braço", tipo: "braco", busca: [0.27, 0.36], modo: "max" },
    { k: "antebraco", nome: "Antebraço", tipo: "braco", busca: [0.38, 0.48], modo: "max" }
  ];

  const elipse = (w, d) => { const a = w / 2, b = d / 2; return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); };

  function loadImg(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }

  /* ---------- Segmentação ---------- */
  function kmeans(samples, k, iter) {
    const c = []; for (let i = 0; i < k; i++) c.push(samples[Math.floor((i + 0.5) * samples.length / k)].slice());
    for (let it = 0; it < iter; it++) {
      const s = c.map(() => [0, 0, 0, 0]);
      for (const p of samples) {
        let bi = 0, bd = 1e9;
        for (let j = 0; j < k; j++) { const d = (p[0] - c[j][0]) ** 2 + (p[1] - c[j][1]) ** 2 + (p[2] - c[j][2]) ** 2; if (d < bd) { bd = d; bi = j; } }
        s[bi][0] += p[0]; s[bi][1] += p[1]; s[bi][2] += p[2]; s[bi][3]++;
      }
      s.forEach((v, j) => { if (v[3]) c[j] = [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; });
    }
    return c;
  }

  function otsu(dist, n) {
    const bins = 256, max = 300, h = new Float64Array(bins);
    for (let i = 0; i < n; i++) h[Math.min(bins - 1, Math.floor(dist[i] / max * bins))]++;
    let sum = 0; for (let i = 0; i < bins; i++) sum += i * h[i];
    let sB = 0, wB = 0, best = 0, th = 30;
    for (let i = 0; i < bins; i++) {
      wB += h[i]; if (!wB) continue; const wF = n - wB; if (!wF) break;
      sB += i * h[i]; const mB = sB / wB, mF = (sum - sB) / wF; const v = wB * wF * (mB - mF) ** 2;
      if (v > best) { best = v; th = i; }
    }
    return Math.max(18, (th + 0.5) * max / bins);
  }

  function morph(m, w, h, r, dilate) {
    const out = new Uint8Array(m.length), tmp = new Uint8Array(m.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = dilate ? 0 : 1;
      for (let dx = -r; dx <= r; dx++) { const xx = x + dx; const p = xx < 0 || xx >= w ? 0 : m[y * w + xx]; if (dilate ? p : !p) { v = dilate ? 1 : 0; break; } }
      tmp[y * w + x] = v;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = dilate ? 0 : 1;
      for (let dy = -r; dy <= r; dy++) { const yy = y + dy; const p = yy < 0 || yy >= h ? 0 : tmp[yy * w + x]; if (dilate ? p : !p) { v = dilate ? 1 : 0; break; } }
      out[y * w + x] = v;
    }
    return out;
  }

  function largest(m, w, h) {
    const lab = new Int32Array(m.length), stack = new Int32Array(m.length);
    let best = 0, bestId = 0, id = 0;
    for (let i = 0; i < m.length; i++) {
      if (!m[i] || lab[i]) continue;
      id++; let sp = 0, size = 0; stack[sp++] = i; lab[i] = id;
      while (sp) {
        const p = stack[--sp]; size++; const x = p % w, y = (p - x) / w;
        if (x > 0 && m[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack[sp++] = p - 1; }
        if (x < w - 1 && m[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack[sp++] = p + 1; }
        if (y > 0 && m[p - w] && !lab[p - w]) { lab[p - w] = id; stack[sp++] = p - w; }
        if (y < h - 1 && m[p + w] && !lab[p + w]) { lab[p + w] = id; stack[sp++] = p + w; }
      }
      if (size > best) { best = size; bestId = id; }
    }
    const out = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) out[i] = lab[i] === bestId ? 1 : 0;
    // Preenche buracos: tudo o que o fundo não alcança a partir da borda vira corpo
    const reach = new Uint8Array(m.length); let sp = 0;
    const push = (p) => { if (!out[p] && !reach[p]) { reach[p] = 1; stack[sp++] = p; } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (sp) { const p = stack[--sp]; const x = p % w, y = (p - x) / w; if (x > 0) push(p - 1); if (x < w - 1) push(p + 1); if (y > 0) push(p - w); if (y < h - 1) push(p + w); }
    for (let i = 0; i < m.length; i++) if (!reach[i]) out[i] = 1;
    return { mask: out, area: best };
  }

  function prepare(img, maxH) {
    const k = Math.min(1, maxH / img.height);
    const w = Math.round(img.width * k), h = Math.round(img.height * k);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    // Amostras da borda (fundo): faixas laterais, topo e base
    const samples = [], bw = Math.max(3, Math.round(w * 0.04)), bh = Math.max(3, Math.round(h * 0.03));
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      if (x < bw || x >= w - bw || y < bh || y >= h - bh) { const i = (y * w + x) * 4; samples.push([px[i], px[i + 1], px[i + 2]]); }
    }
    // Agrupa as cores da borda e descarta grupos pequenos (mão ou pé encostando na borda não vira "fundo")
    const all = kmeans(samples, 5, 8); const cnt = all.map(() => 0);
    for (const p of samples) { let bi = 0, bd = 1e9; all.forEach((c0, j) => { const d = (p[0] - c0[0]) ** 2 + (p[1] - c0[1]) ** 2 + (p[2] - c0[2]) ** 2; if (d < bd) { bd = d; bi = j; } }); cnt[bi]++; }
    const centers = all.filter((c0, j) => cnt[j] >= samples.length * 0.06);
    const dist = new Float32Array(w * h);
    for (let i = 0, j = 0; j < w * h; i += 4, j++) {
      let bd = 1e9; for (const c0 of centers) { const d = (px[i] - c0[0]) ** 2 + (px[i + 1] - c0[1]) ** 2 + (px[i + 2] - c0[2]) ** 2; if (d < bd) bd = d; }
      dist[j] = Math.sqrt(bd);
    }
    return { w, h, canvas: c, dist, auto: otsu(dist, w * h) };
  }

  function segment(view, sens) {
    const { w, h, dist } = view; const T = view.auto * sens;
    let m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = dist[i] > T ? 1 : 0;
    m = morph(morph(m, w, h, 1, false), w, h, 1, true); // abertura: remove ruído
    m = morph(morph(m, w, h, 2, true), w, h, 2, false); // fechamento: une bordas
    const { mask, area } = largest(m, w, h);
    view.mask = mask; view.area = area;
    let top = -1, bot = -1;
    for (let y = 0; y < h && top < 0; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { top = y; break; }
    for (let y = h - 1; y >= 0 && bot < 0; y--) for (let x = 0; x < w; x++) if (mask[y * w + x]) { bot = y; break; }
    view.top = top; view.bot = bot; view.H = bot - top;
    // centro do tronco
    let sx = 0, n = 0;
    for (let y = Math.round(top + 0.25 * view.H); y < top + 0.45 * view.H; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { sx += x; n++; }
    view.cx = n ? sx / n : w / 2;
    view.fSep = null;
    if (!view.lado) {
      const sep = (f) => { const rs = runs(view, f), c = central(rs, view.cx); return c && rs.some((r) => r[1] < c[0] - 1) && rs.some((r) => r[0] > c[1] + 1); };
      for (let f = 0.2; f < 0.5; f += 0.004) { let ok = true; for (let g = f; g < f + 0.025; g += 0.004) if (!sep(g)) { ok = false; break; } if (ok) { view.fSep = f; break; } }
    }
    return view;
  }

  function runs(view, f) {
    const y = Math.round(view.top + f * view.H); const { w, mask } = view; const out = [];
    if (y < 0 || y >= view.h) return out;
    let s = -1;
    for (let x = 0; x <= w; x++) { const v = x < w && mask[y * w + x]; if (v && s < 0) s = x; if (!v && s >= 0) { if (x - s > 1) out.push([s, x - 1]); s = -1; } }
    return out;
  }
  function central(rs, cx) {
    let best = null, bd = 1e9;
    for (const r of rs) { const d = cx >= r[0] && cx <= r[1] ? 0 : Math.min(Math.abs(cx - r[0]), Math.abs(cx - r[1])); if (d < bd) { bd = d; best = r; } }
    return best;
  }

  /* Mede um local numa vista. Devolve larguras em cm e os segmentos para desenhar. */
  function medirVista(view, site, f, altura, espelho) {
    const s = altura / view.H; const rs = runs(view, f); const c = central(rs, view.cx);
    if (!c) return null;
    if (site.tipo === "tronco") {
      if (!view.lado && view.fSep && f < view.fSep && site.k !== "ombros" && site.k !== "pescoco") {
        // Braços ainda colados ao tronco nesse nível: prolonga as bordas do tronco medidas logo abaixo da axila
        const pts = []; for (let g = view.fSep; g < view.fSep + 0.06; g += 0.004) { const cc = central(runs(view, g), view.cx); if (cc) pts.push([g, cc[0], cc[1]]); }
        if (pts.length > 4) {
          const fit = (idx) => { const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[idx], 0) / n; let num = 0, den = 0; pts.forEach((p) => { num += (p[0] - mx) * (p[idx] - my); den += (p[0] - mx) ** 2; }); const b = den ? num / den : 0; return my + b * (f - mx); };
          let x0 = Math.max(c[0], Math.round(fit(1))), x1 = Math.min(c[1], Math.round(fit(2)));
          if (x1 > x0) return { w: (x1 - x0 + 1) * s, segs: [[x0, x1]], extrapolado: true };
        }
      }
      return { w: (c[1] - c[0] + 1) * s, segs: [c] };
    }
    if (site.tipo === "perna") {
      if (view.lado) return { w: (c[1] - c[0] + 1) * s, segs: [c] };
      let L = null, R = null, juntas = false;
      for (const r of rs) {
        if (r[1] <= view.cx && (!L || r[1] > L[1])) L = r;
        if (r[0] >= view.cx && (!R || r[0] < R[0])) R = r;
        if (r[0] < view.cx && r[1] > view.cx) { L = [r[0], Math.round(view.cx)]; R = [Math.round(view.cx), r[1]]; juntas = true; }
      }
      const D = espelho ? R : L, E = espelho ? L : R;
      return { D: D ? (D[1] - D[0] + 1) * s : null, E: E ? (E[1] - E[0] + 1) * s : null, segs: [L, R].filter(Boolean), juntas };
    }
    // braço: segmentos fora do tronco
    const torso = c;
    const fora = rs.filter((r) => r[1] < torso[0] - 1 || r[0] > torso[1] + 1);
    let L = null, R = null;
    for (const r of fora) { if (r[1] < view.cx && (!L || r[1] > L[1])) L = r; if (r[0] > view.cx && (!R || r[0] < R[0])) R = r; }
    // Braço inclinado: o corte horizontal sai mais largo que o braço. Corrige pelo ângulo do eixo do braço.
    const df = 0.03, rs2 = runs(view, f + df), fora2 = rs2.filter((r) => r[1] < torso[0] - 1 || r[0] > torso[1] + 1);
    const larg = (r, ladoEsq) => {
      if (!r) return null; let w = r[1] - r[0] + 1;
      const r2 = fora2.filter((q) => ladoEsq ? q[1] < view.cx : q[0] > view.cx).sort((p, q) => Math.abs((p[0] + p[1]) / 2 - (r[0] + r[1]) / 2) - Math.abs((q[0] + q[1]) / 2 - (r[0] + r[1]) / 2))[0];
      if (r2) { const ang = Math.atan(Math.abs((r2[0] + r2[1]) / 2 - (r[0] + r[1]) / 2) / (df * view.H)); if (ang < 1.1) w *= Math.cos(ang); }
      return w * s;
    };
    const wl = larg(L, true), wr = larg(R, false);
    return { D: espelho ? wr : wl, E: espelho ? wl : wr, segs: [L, R].filter(Boolean), colado: !L || !R };
  }

  function escolherNivel(site, frente, altura) {
    if (site.f) return site.f;
    if (site.k === "ombros") {
      // Ombro: o "joelho" do contorno entre a base do pescoço e a axila (ponto mais distante da reta que liga os dois)
      const f0 = escolherNivel(SITES[0], frente, altura), f1 = (frente.fSep || 0.31) - 0.012;
      const fs = [];
      for (const lado of [0, 1]) {
        const pts = []; for (let f = f0; f <= f1; f += 0.003) { const c = central(runs(frente, f), frente.cx); if (c) pts.push([c[lado], f * frente.H, f]); }
        if (pts.length < 5) continue;
        const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1]; const L = Math.hypot(bx - ax, by - ay) || 1;
        let bd = -1, bf2 = null; for (const [x, y, f] of pts) { const d = Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L; if (d > bd) { bd = d; bf2 = f; } }
        if (bf2 !== null) fs.push(bf2);
      }
      if (fs.length) return fs.reduce((a, b) => a + b, 0) / fs.length;
    }
    if (site.tipo === "braco" && frente.fSep) site = Object.assign({}, site, { busca: [Math.max(site.busca[0], frente.fSep + 0.006), Math.max(site.busca[1], frente.fSep + 0.04)] });
    let best = null, bf = (site.busca[0] + site.busca[1]) / 2;
    for (let f = site.busca[0]; f <= site.busca[1]; f += 0.004) {
      const m = medirVista(frente, site, f, altura, false); if (!m) continue;
      const v = site.tipo === "tronco" ? m.w : (m.D || 0) + (m.E || 0);
      if (!v) continue;
      if (best === null || (site.modo === "min" ? v < best : v > best)) { best = v; bf = f; }
    }
    return bf;
  }

  /* Calcula todos os perímetros a partir dos níveis atuais. */
  function calcular(st) {
    const { frente, lado, costas, altura } = st; const out = {};
    for (const site of SITES) {
      const f = st.niveis[site.k];
      const fr = medirVista(frente, site, f, altura, false);
      const bk = costas ? medirVista(costas, site, f, altura, true) : null;
      const sd = lado ? medirVista(lado, site, f, altura, false) : null;
      if (site.tipo === "tronco") {
        if (!fr) continue;
        const w = bk ? (fr.w + bk.w) / 2 : fr.w; const d = sd ? sd.w : w * 0.7;
        out[site.k] = { v: elipse(w, d), w, d };
      } else if (site.tipo === "perna") {
        const d = sd ? sd.w : null;
        for (const lado2 of ["D", "E"]) {
          let w = fr && fr[lado2]; if (bk && bk[lado2]) w = w ? (w + bk[lado2]) / 2 : bk[lado2];
          if (!w) continue;
          const dd = d && d < w * 1.6 && d > w * 0.6 ? d : w * 1.05;
          out[site.k + lado2] = { v: elipse(w, dd), w, d: dd, aviso: fr && fr.juntas ? "pernas encostadas" : "" };
        }
      } else {
        for (const lado2 of ["D", "E"]) {
          let w = fr && fr[lado2]; if (bk && bk[lado2]) w = w ? (w + bk[lado2]) / 2 : bk[lado2];
          if (!w) continue;
          out[site.k + lado2] = { v: Math.PI * w * 0.98, w };
        }
      }
    }
    for (const k in out) out[k].v = Math.round(out[k].v * 10) / 10;
    return out;
  }

  function qualidade(st) {
    const av = []; let nivel = "Boa";
    const v = (view, nome) => {
      if (!view) return;
      let lado2 = false; for (let y = 0; y < view.h; y++) if (view.mask[y * view.w] || view.mask[y * view.w + view.w - 1]) { lado2 = true; break; }
      if (lado2) { av.push(`Foto de ${nome}: mão ou braço encosta na lateral da imagem. Afaste a câmera ou aproxime os braços.`); if (nivel === "Boa") nivel = "Aceitável"; }
      if (view.top <= 2 || view.bot >= view.h - 3) { av.push(`Foto de ${nome}: o corpo encosta na borda da imagem. Afaste a câmera e enquadre da cabeça aos pés.`); nivel = "Refazer"; }
      if (view.H < view.h * 0.55) { av.push(`Foto de ${nome}: o corpo ocupa pouco da imagem. Aproxime a câmera para o corpo ocupar cerca de 80% da altura.`); if (nivel === "Boa") nivel = "Aceitável"; }
      const bboxW = (() => { let a = view.w, b = 0; for (let y = view.top; y <= view.bot; y += 3) for (let x = 0; x < view.w; x++) if (view.mask[y * view.w + x]) { if (x < a) a = x; if (x > b) b = x; } return b - a; })();
      const fill = view.area / Math.max(1, bboxW * view.H);
      if (fill > 0.75 || view.area > view.w * view.h * 0.6) { av.push(`Foto de ${nome}: o fundo foi confundido com o corpo. Use parede lisa de cor diferente da roupa, ou ajuste a sensibilidade.`); nivel = "Refazer"; }
    };
    v(st.frente, "frente"); v(st.lado, "lado"); v(st.costas, "costas");
    if (!st.frente.fSep) { av.push("Os braços estão encostados no tronco na foto de frente, então braço e antebraço não foram medidos e o tórax pode sair maior. Afaste os braços uns 30° do corpo."); if (nivel === "Boa") nivel = "Aceitável"; }
    const perna = medirVista(st.frente, SITES[6], st.niveis.coxa, st.altura, false);
    if (perna && perna.juntas) { av.push("As coxas estão encostadas na foto de frente. A divisão entre perna direita e esquerda foi feita pelo centro do corpo."); if (nivel === "Boa") nivel = "Aceitável"; }
    if (!st.lado) { av.push("Sem foto de lado: a profundidade do tronco foi estimada (70% da largura). Os perímetros do tronco ficam bem menos precisos."); nivel = "Refazer"; }
    return { nivel, avisos: av };
  }

  async function analisar(fotos, altura, sens) {
    const out = { altura, sens: sens || 1 };
    for (const pose of ["frente", "lado", "costas"]) {
      if (!fotos[pose]) continue;
      const img = await loadImg(fotos[pose]);
      const v = prepare(img, 720); v.img = img; v.pose = pose; v.lado = pose === "lado";
      out[pose] = segment(v, out.sens);
    }
    out.niveis = {}; for (const s of SITES) out.niveis[s.k] = escolherNivel(s, out.frente, altura);
    out.medidas = calcular(out); out.qual = qualidade(out);
    return out;
  }
  function resegmentar(st, sens) {
    st.sens = sens; for (const p of ["frente", "lado", "costas"]) if (st[p]) segment(st[p], sens);
    for (const s of SITES) st.niveis[s.k] = escolherNivel(s, st.frente, st.altura);
    st.medidas = calcular(st); st.qual = qualidade(st);
  }

  /* ---------- Desenho ---------- */
  function desenhar(cv, view, st, ativo) {
    const ctx = cv.getContext("2d");
    const W = cv.width = view.w, H = cv.height = view.h;
    ctx.drawImage(view.canvas, 0, 0);
    if (!view._tint || view._tintSens !== st.sens) {
      const t = ctx.createImageData(W, H);
      for (let i = 0; i < view.mask.length; i++) if (view.mask[i]) { t.data[i * 4] = 34; t.data[i * 4 + 1] = 211; t.data[i * 4 + 2] = 238; t.data[i * 4 + 3] = 70; }
      const c2 = document.createElement("canvas"); c2.width = W; c2.height = H; c2.getContext("2d").putImageData(t, 0, 0);
      view._tint = c2; view._tintSens = st.sens;
    }
    ctx.fillStyle = "rgba(5,8,11,0.35)"; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(view._tint, 0, 0);
    ctx.font = `${Math.max(10, Math.round(H / 60))}px JetBrains Mono, monospace`;
    // topo e pés
    ctx.strokeStyle = "rgba(198,255,61,.7)"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    [view.top, view.bot].forEach((y) => { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); });
    ctx.setLineDash([]);
    for (const site of SITES) {
      if (view.lado && site.tipo === "braco") continue;
      const f = st.niveis[site.k]; const y = Math.round(view.top + f * view.H) + 0.5;
      const m = medirVista(view, site, f, st.altura, view.pose === "costas");
      const on = ativo === site.k;
      ctx.strokeStyle = on ? "#ffb547" : "rgba(34,211,238,.95)"; ctx.lineWidth = on ? 2.5 : 1.6;
      ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.globalAlpha = 1;
      if (m) for (const sg of m.segs) { ctx.beginPath(); ctx.moveTo(sg[0], y); ctx.lineTo(sg[1], y); ctx.stroke(); ctx.fillStyle = ctx.strokeStyle; ctx.fillRect(sg[0] - 1.5, y - 4, 3, 8); ctx.fillRect(sg[1] - 1.5, y - 4, 3, 8); }
      if (view.pose === "frente") { ctx.fillStyle = on ? "#ffb547" : "rgba(242,244,245,.9)"; ctx.fillText(site.nome, 6, y - 4); }
    }
  }

  /* Enquadramento rápido de uma foto (para comparar antes e depois):
     topo da cabeça, pés e centro do tronco como frações da imagem. */
  const cacheEnq = new Map();
  async function enquadrar(src, lado) {
    const chave = src.length > 200 ? src.slice(0, 60) + src.length + src.slice(-60) : src;
    if (cacheEnq.has(chave)) return cacheEnq.get(chave);
    const img = await loadImg(src);
    const v = prepare(img, 420); v.lado = !!lado;
    segment(v, 1);
    const ok = v.top >= 0 && v.H > v.h * 0.35 && v.area > v.w * v.h * 0.03;
    // silhueta como imagem (branco = corpo), na mesma proporção da foto
    const mc = document.createElement("canvas"); mc.width = v.w; mc.height = v.h;
    const mx = mc.getContext("2d"), id = mx.createImageData(v.w, v.h);
    for (let i = 0; i < v.mask.length; i++) if (v.mask[i]) { id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = 255; }
    mx.putImageData(id, 0, 0);
    const r = { img, ok, top: v.top / v.h, bot: v.bot / v.h, cx: v.cx / v.w, mascara: mc, mask: v.mask, mw: v.w, mh: v.h };
    cacheEnq.set(chave, r);
    return r;
  }


  /* Detecção rápida para a câmera ao vivo: recebe um quadro (canvas ou vídeo já desenhado)
     e devolve onde está a pessoa, em frações do quadro. */
  function detectar(src, lado) {
    const v = prepare(src, 150); v.lado = !!lado; segment(v, 1);
    const ok = v.top >= 0 && v.area > v.w * v.h * 0.025;
    let x0 = v.w, x1 = 0;
    if (ok) for (let y = v.top; y <= v.bot; y++) for (let x = 0; x < v.w; x++) if (v.mask[y * v.w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
    return ok ? { ok, top: v.top / v.h, bot: (v.bot + 1) / v.h, cx: v.cx / v.w, x0: x0 / v.w, x1: (x1 + 1) / v.w, bracos: v.fSep !== null, borda: x0 <= 1 || x1 >= v.w - 2 } : { ok: false };
  }

  window.PhotoScan = { SITES, analisar, resegmentar, calcular, desenhar, medirVista, enquadrar, detectar };
})();
