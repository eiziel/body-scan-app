/* Body Scan — avatar 3D holográfico gerado a partir das medidas.
   Não é o corpo real escaneado: é um modelo paramétrico ajustado por altura e perímetros,
   para comparar volumes entre avaliações (sobreposição "antes e depois"). */
(function () {
  "use strict";
  const TAU = Math.PI * 2;

  const DEF_F = { altura: 165, pescoco: 33, ombros: 102, torax: 92, cintura: 76, abdomen: 84, quadril: 100, bracoD: 29, bracoE: 29, antebracoD: 24, antebracoE: 24, coxaD: 57, coxaE: 57, panturrilhaD: 36, panturrilhaE: 36 };
  const DEF_M = { altura: 177, pescoco: 38, ombros: 114, torax: 100, cintura: 84, abdomen: 88, quadril: 98, bracoD: 33, bracoE: 33, antebracoD: 28, antebracoE: 28, coxaD: 56, coxaE: 56, panturrilhaD: 37, panturrilhaE: 37 };

  function medidas(av, sexo) {
    const base = Object.assign({}, sexo === "F" ? DEF_F : DEF_M);
    if (!av) return base;
    if (+av.altura) base.altura = +av.altura;
    for (const k in av.perimetros || {}) { const v = +av.perimetros[k].v; if (v) base[k] = v; }
    return base;
  }

  const r = (c) => c / TAU / 100; // circunferência (cm) -> raio (m)

  function lathe(points, segs) {
    const curve = new THREE.CatmullRomCurve3(points.map(([rad, y]) => new THREE.Vector3(Math.max(rad, 0.001), y, 0)));
    const pts = curve.getPoints(48).map((p) => new THREE.Vector2(p.x, p.y));
    return new THREE.LatheGeometry(pts, segs || 56);
  }

  function buildBody(m, sexo) {
    const H = m.altura / 100;
    const g = new THREE.Group();
    const F = sexo === "F";
    const neck = r(m.pescoco), sh = r(m.ombros) * 0.86, ch = r(m.torax), wa = r(m.cintura), ab = r(m.abdomen), hi = r(m.quadril);

    // Tronco (elíptico: mais largo que profundo)
    const torso = lathe([
      [hi * 0.55, 0.468 * H], [hi * 0.92, 0.50 * H], [hi, 0.525 * H], [ab, 0.575 * H], [wa, 0.625 * H],
      [(wa + ch) / 2, 0.67 * H], [ch, 0.715 * H], [Math.max(ch, sh * 0.96), 0.77 * H], [sh, 0.80 * H],
      [neck * 1.9, 0.83 * H], [neck * 1.05, 0.848 * H], [neck, 0.875 * H], [neck * 0.6, 0.885 * H]
    ]);
    const tm = new THREE.Mesh(torso); tm.scale.set(1.22, 1, F ? 0.8 : 0.78); tm.userData.part = "tronco"; g.add(tm);

    // Cabeça
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.058 * H, 40, 28));
    head.scale.set(0.82, 1.06, 0.95); head.position.y = 0.932 * H; g.add(head);

    // Pernas
    const legX = hi * 1.22 * 0.47;
    for (const side of ["D", "E"]) {
      const th = r(m["coxa" + side]), ca = r(m["panturrilha" + side]);
      const leg = lathe([
        [th * 0.2, 0.012 * H], [ca * 0.42, 0.03 * H], [ca * 0.5, 0.06 * H], [ca * 0.78, 0.14 * H], [ca, 0.2 * H],
        [ca * 0.8, 0.26 * H], [th * 0.62, 0.29 * H], [th * 0.8, 0.36 * H], [th, 0.43 * H], [th * 1.02, 0.475 * H], [th * 0.7, 0.5 * H]
      ], 40);
      const lm = new THREE.Mesh(leg);
      lm.position.x = side === "D" ? -legX : legX;
      lm.scale.z = 0.92;
      g.add(lm);
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(ca * 0.42, 0.11 * H * 0.55, 8, 16));
      foot.rotation.x = Math.PI / 2; foot.position.set(lm.position.x, 0.018 * H, 0.04 * H); foot.scale.set(1, 1, 0.5);
      g.add(foot);
    }

    // Braços (levemente afastados do tronco)
    const shX = sh * 1.22 * 0.98;
    for (const side of ["D", "E"]) {
      const ar = r(m["braco" + side]), fa = r(m["antebraco" + side]);
      const L = 0.44 * H;
      const arm = lathe([
        [fa * 0.35, 0.0], [fa * 0.55, 0.06 * L], [fa * 0.62, 0.14 * L], [fa, 0.33 * L], [fa * 0.85, 0.44 * L],
        [ar * 0.72, 0.5 * L], [ar, 0.66 * L], [ar * 1.02, 0.8 * L], [ar * 0.95, 0.94 * L], [ar * 0.5, L]
      ], 32);
      const am = new THREE.Mesh(arm);
      const sgn = side === "D" ? -1 : 1;
      am.position.set(sgn * shX, 0.805 * H - L, 0);
      const pivot = new THREE.Group(); pivot.position.set(sgn * shX, 0.805 * H, 0);
      am.position.set(0, -L, 0); pivot.add(am); pivot.rotation.z = sgn * 0.13;
      const hand = new THREE.Mesh(new THREE.CapsuleGeometry(fa * 0.45, 0.07 * H, 6, 14));
      hand.position.set(0, -L - 0.045 * H, 0); hand.scale.z = 0.55; pivot.add(hand);
      g.add(pivot);
    }
    g.userData.H = H;
    // Pontos de medida na superfície do corpo: posição + direção para fora (decide se está de frente para a câmera)
    g.updateMatrixWorld(true);
    const zs = F ? 0.8 : 0.78, P = (x, y, z) => new THREE.Vector3(x, y, z);
    const anc = {
      pescoco: [P(0, 0.862 * H, neck * zs * 1.05), P(0, 0, 1)],
      ombros: [P(-shX * 0.92, 0.79 * H, sh * zs * 0.55), P(-1, 0, 0), -0.4],
      torax: [P(0, 0.715 * H, ch * zs * 1.0), P(0, 0, 1)],
      cintura: [P(0, 0.625 * H, wa * zs), P(0, 0, 1)],
      abdomen: [P(0, 0.575 * H, ab * zs), P(0, 0, 1)],
      quadril: [P(hi * 0.55, 0.525 * H, hi * zs * 0.85), P(0.45, 0, 0.9)]
    };
    const pivots = g.children.filter((c) => c.isGroup);
    for (const side of ["D", "E"]) {
      const piv = pivots[side === "D" ? 0 : 1], arm = piv.children[0], L = 0.44 * H, sgn = side === "D" ? -1 : 1;
      // membros: visíveis de frente e de costas; somem só quando ficam atrás do corpo na vista de lado
      anc["braco" + side] = [arm.localToWorld(P(0, 0.72 * L, r(m["braco" + side]) * 0.95)), P(sgn, 0, 0), -0.55];
      anc["antebraco" + side] = [arm.localToWorld(P(0, 0.3 * L, r(m["antebraco" + side]) * 0.95)), P(sgn, 0, 0), -0.55];
      anc["coxa" + side] = [P(sgn * legX, 0.43 * H, r(m["coxa" + side]) * 0.9), P(sgn, 0, 0), -0.4];
      anc["panturrilha" + side] = [P(sgn * legX + sgn * r(m["panturrilha" + side]) * 0.5, 0.2 * H, r(m["panturrilha" + side]) * 0.75), P(sgn, 0, 0), -0.4];
    }
    g.userData.anchors = anc;
    return g;
  }

  function holoMaterial(color, opacity) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uOpacity: { value: opacity }, uScan: { value: 0 } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
        void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vY = wp.y; vN = normalize(normalMatrix*normal);
        vec4 mv = viewMatrix * wp; vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uTime; uniform float uOpacity; uniform float uScan;
        varying vec3 vN; varying vec3 vV; varying float vY;
        void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
          float lines = 0.55 + 0.45 * step(0.5, fract(vY * 90.0));
          float band = smoothstep(0.06, 0.0, abs(vY - uScan)) * 1.4;
          float a = (0.08 + f * 0.95) * lines + band * 0.6;
          gl_FragColor = vec4(uColor * (0.6 + f + band), a * uOpacity); }`
    });
  }

  const NOMES = { pescoco: "Pescoço", ombros: "Ombros", torax: "Tórax", cintura: "Cintura", abdomen: "Abdômen", quadril: "Quadril", bracoD: "Braço D", bracoE: "Braço E", antebracoD: "Antebraço D", antebracoE: "Antebraço E", coxaD: "Coxa D", coxaE: "Coxa E", panturrilhaD: "Panturrilha D", panturrilhaE: "Panturrilha E" };
  const PAR = { bracoD: "bracoE", bracoE: "bracoD", antebracoD: "antebracoE", antebracoE: "antebracoD", coxaD: "coxaE", coxaE: "coxaD", panturrilhaD: "panturrilhaE", panturrilhaE: "panturrilhaD" };
  /* Ângulo do corpo em cada vista (a câmera fica parada; o corpo gira). */
  const VISTAS = { frente: 0, tres: -0.7, lado: -Math.PI / 2, costas: Math.PI };
  /* Enquadramentos: altura do alvo (fração da altura) e distância relativa. */
  const FOCOS = { corpo: [0.5, 1], tronco: [0.68, 0.55], pernas: [0.27, 0.6] };
  const num = (v, d) => (+v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const escH = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function create(container, opts) {
    const o = Object.assign({ sexo: "F", atual: null, anterior: null, labels: true, objetivo: null, onSelect: null }, opts || {});
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
    } catch (e) {
      container.insertAdjacentHTML("beforeend", `<div class="scan-fallback">Seu navegador não liberou o 3D (WebGL). As medidas continuam disponíveis nas tabelas.</div>`);
      const nada = () => {}; return { destroy: nada, setMode: nada, setView: nada, setFocus: nada, setRender: nada, scan: nada, select: nada, toggle() { return false; } };
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);

    const mAtual = medidas(o.atual, o.sexo);
    const bodyNow = buildBody(mAtual, o.sexo);
    const H = bodyNow.userData.H;
    const matHolo = holoMaterial(0x22d3ee, 1);
    const matSolid = new THREE.MeshStandardMaterial({ color: 0x5f7280, roughness: 0.62, metalness: 0.1 });
    bodyNow.traverse((c) => { if (c.isMesh) c.material = matHolo; });

    // Luzes (só afetam o modo sólido)
    scene.add(new THREE.HemisphereLight(0xd8ecff, 0x0b0d10, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 0.95); key.position.set(1.6, 3, 2.6); scene.add(key);
    const rim = new THREE.DirectionalLight(0x22d3ee, 1.1); rim.position.set(-2.2, 2, -2.4); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(0xc6ff3d, 0.35); rim2.position.set(2.4, 1.2, -2); scene.add(rim2);

    const root = new THREE.Group(); root.add(bodyNow); scene.add(root);

    let bodyPrev = null, matPrev = null, modo = "atual";
    if (o.anterior) {
      bodyPrev = buildBody(medidas(o.anterior, o.sexo), o.sexo);
      matPrev = new THREE.MeshBasicMaterial({ color: 0xffb547, wireframe: true, transparent: true, opacity: 0.08, depthWrite: false });
      bodyPrev.traverse((c) => { if (c.isMesh) c.material = matPrev; });
      bodyPrev.visible = false; root.add(bodyPrev);
    }

    // Plataforma
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    for (const [a, b, op] of [[0.34, 0.345, 0.5], [0.42, 0.423, 0.25], [0.24, 0.242, 0.2]]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(a, b, 96), ringMat.clone()); ring.material.opacity = op;
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; scene.add(ring);
    }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.34, 64), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.05 }));
    disc.rotation.x = -Math.PI / 2; scene.add(disc);
    // Pórtico do laser: anel que percorre o corpo + duas colunas
    const scanRing = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.305, 96), new THREE.MeshBasicMaterial({ color: 0xc6ff3d, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    scanRing.rotation.x = -Math.PI / 2; scene.add(scanRing);
    const colMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.16 });
    for (const x of [-0.46, 0.46]) { const col = new THREE.Mesh(new THREE.BoxGeometry(0.008, H * 1.08, 0.008), colMat); col.position.set(x, H * 0.54, -0.05); scene.add(col); }
    // Anel de seleção (aparece no ponto clicado)
    const selRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 8, 96), new THREE.MeshBasicMaterial({ color: 0xc6ff3d, transparent: true, opacity: 0.95 }));
    selRing.rotation.x = Math.PI / 2; selRing.visible = false; root.add(selRing);

    // ---------- Pontos e rótulos ----------
    const per = (av, k) => av && av.perimetros && av.perimetros[k] && +av.perimetros[k].v ? av.perimetros[k] : null;
    const anchors = bodyNow.userData.anchors;
    const layer = document.createElement("div"); layer.className = "scan-tags"; container.appendChild(layer);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "scan-lines"); svg.setAttribute("aria-hidden", "true"); layer.appendChild(svg);
    const info = document.createElement("div"); info.className = "scan-info"; info.hidden = true; info.setAttribute("role", "status"); info.setAttribute("aria-live", "polite"); container.appendChild(info);
    const pts = o.labels ? Object.keys(NOMES).filter((k) => anchors[k] && per(o.atual, k)).map((k) => {
      const p = per(o.atual, k), q = per(o.anterior, k);
      const dot = document.createElement("button"); dot.type = "button"; dot.className = "scan-dot"; dot.dataset.k = k;
      dot.setAttribute("aria-label", `${NOMES[k]}: ${num(p.v, 1)} centímetros. Ver detalhes`);
      const tag = document.createElement("button"); tag.type = "button"; tag.className = "scan-tag"; tag.dataset.k = k; tag.tabIndex = -1;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line"); svg.appendChild(line);
      layer.appendChild(dot); layer.appendChild(tag);
      return { k, p, q, dot, tag, line, sx: 0, sy: 0, vis: false, rev: false };
    }) : [];
    const delta = (pt) => pt.q ? +(pt.p.v - pt.q.v).toFixed(1) : null;
    const classe = (k, d) => (window.Store && d !== null) ? window.Store.classe(k, o.objetivo, d) : "neutral";
    function rotulos() {
      for (const pt of pts) {
        const d = delta(pt);
        pt.tag.innerHTML = `<em>${NOMES[pt.k]}</em>${num(pt.p.v, 1)}` + (modo === "comparar" && d !== null ? `<i class="d ${classe(pt.k, d)}">${d > 0 ? "+" : d < 0 ? "−" : "±"}${num(Math.abs(d), 1)}</i>` : "");
      }
    }
    rotulos();

    let sel = null;
    function select(k) {
      sel = k && sel !== k ? k : null;
      pts.forEach((pt) => { const on = pt.k === sel; pt.dot.classList.toggle("on", on); pt.tag.classList.toggle("on", on); pt.dot.setAttribute("aria-pressed", on); });
      if (!sel) { info.hidden = true; selRing.visible = false; if (o.onSelect) o.onSelect(null); return; }
      const pt = pts.find((x) => x.k === sel), [pos] = anchors[sel];
      const d = delta(pt), par = PAR[sel] && per(o.atual, PAR[sel]);
      const ladoTxt = par ? (() => { const df = +(pt.p.v - par.v).toFixed(1); return `<span>Outro lado <b>${num(par.v, 1)}</b> <i class="${Math.abs(df) >= 1.5 ? "warn" : "muted"}">${df === 0 ? "igual" : (df > 0 ? "+" : "−") + num(Math.abs(df), 1)}</i></span>`; })() : "";
      info.innerHTML = `<div class="hd"><b>${NOMES[sel]}</b><span class="big">${num(pt.p.v, 1)}<small>cm</small></span><button type="button" class="x" aria-label="Fechar detalhes">×</button></div>
        <div class="meta"><span>${escH(pt.p.metodo || "Fita métrica")}</span>${pt.q ? `<span>Anterior <b>${num(pt.q.v, 1)}</b> <i class="${classe(sel, d)}">${d > 0 ? "+" : d < 0 ? "−" : "±"}${num(Math.abs(d), 1)}</i></span>` : ""}${ladoTxt}</div>`;
      info.hidden = false; info.querySelector(".x").addEventListener("click", () => select(null));
      // anel de seleção: raio aproximado do perímetro no ponto
      const rad = pt.p.v / TAU / 100;
      const tronco = /^(torax|cintura|abdomen|quadril|ombros|pescoco)$/.test(sel);
      const nor = anchors[sel][1].clone().setY(0).normalize();
      const c = tronco ? new THREE.Vector3(0, pos.y, 0) : pos.clone().addScaledVector(nor, -rad * 0.95);
      selRing.position.copy(c);
      const el = tronco && sel !== "pescoco";
      selRing.geometry.dispose(); selRing.geometry = new THREE.TorusGeometry(rad * (el ? 1.16 : 1.25), 0.0065, 10, 96);
      selRing.scale.set(el ? 1.15 : 1, el ? 0.76 : 1, 1);
      selRing.visible = true;
      if (o.onSelect) o.onSelect(sel);
    }
    layer.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) select(b.dataset.k); });

    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let spinning = !reduce, angle = 0.35, alvoAng = null, drag = null, raf, t0 = performance.now(), visible = true;
    let foco = FOCOS.corpo.slice(), focoAlvo = FOCOS.corpo.slice(), zoom = 1;
    let varredura = reduce ? null : { ini: performance.now(), dur: 2600 }; // varredura de abertura revela os pontos
    if (!varredura) pts.forEach((pt) => (pt.rev = true));

    let W = 1, Hh = 1;
    function resize() {
      const w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      W = w; Hh = h;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.setAttribute("width", w); svg.setAttribute("height", h);
      container.classList.toggle("scan-estreito", w < 460);
    }
    const ro = new ResizeObserver(resize); ro.observe(container); resize();

    const v = new THREE.Vector3(), nW = new THREE.Vector3(), toCam = new THREE.Vector3();
    function posicionarRotulos() {
      const estreito = W < 460;
      const vis = [];
      for (const pt of pts) {
        const [pos, nor, lim] = anchors[pt.k];
        v.copy(pos).applyMatrix4(root.matrixWorld);
        nW.copy(nor).normalize().applyQuaternion(root.quaternion);
        toCam.copy(camera.position).sub(v).normalize();
        const frente = nW.dot(toCam) > (lim === undefined ? 0.12 : lim);
        v.project(camera);
        pt.sx = (v.x + 1) / 2 * W; pt.sy = (1 - v.y) / 2 * Hh;
        pt.vis = frente && pt.rev && pt.sy > 40 && pt.sy < Hh - 20 && pt.sx > 0 && pt.sx < W;
        pt.dot.style.transform = `translate(${pt.sx}px, ${pt.sy}px)`;
        pt.dot.classList.toggle("off", !pt.vis);
        pt.dot.tabIndex = pt.vis ? 0 : -1;
        if (pt.vis && (!estreito || pt.k === sel)) vis.push(pt);
        else { pt.tag.classList.add("off"); pt.line.setAttribute("visibility", "hidden"); }
      }
      // Duas colunas (esquerda e direita da tela), ordenadas pela altura e sem sobreposição
      // a coluna de rótulos respeita o cartão de detalhes (embaixo no computador, em cima no celular)
      let topo = 52, base = Hh - 110; const gap = 26, cx = W / 2;
      if (!info.hidden) { if (info.offsetTop > Hh / 2) base = Math.min(base, info.offsetTop - 18); else topo = Math.max(topo, info.offsetTop + info.offsetHeight + 16); }
      for (const lado of [-1, 1]) {
        const col = vis.filter((pt) => (pt.sx < cx) === (lado < 0)).sort((a, b) => a.sy - b.sy);
        let y = topo;
        const ys = col.map((pt) => { y = Math.max(pt.sy, y); const r = y; y += gap; return r; });
        const exced = Math.max(0, (ys.length ? ys[ys.length - 1] : 0) - base);
        for (let i = ys.length - 1; i >= 0; i--) { ys[i] -= exced; if (i < ys.length - 1 && ys[i] > ys[i + 1] - gap) ys[i] = ys[i + 1] - gap; }
        col.forEach((pt, i) => {
          const x = lado < 0 ? 14 : W - 14;
          pt.tag.classList.remove("off");
          pt.tag.style.transform = `translate(${lado < 0 ? x : x}px, ${ys[i]}px) translate(${lado < 0 ? "0" : "-100%"}, -50%)`;
          const tw = pt.tag.offsetWidth || 90;
          const lx = lado < 0 ? x + tw + 4 : x - tw - 4;
          pt.line.setAttribute("x1", lx); pt.line.setAttribute("y1", ys[i]); pt.line.setAttribute("x2", pt.sx); pt.line.setAttribute("y2", pt.sy);
          pt.line.setAttribute("visibility", Math.abs(lx - pt.sx) > 6 ? "visible" : "hidden");
          pt.line.setAttribute("class", pt.k === sel ? "on" : "");
        });
      }
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const t = (now - t0) / 1000;
      if (alvoAng !== null) {
        let d = alvoAng - angle; d = Math.atan2(Math.sin(d), Math.cos(d));
        angle += d * (reduce ? 1 : 0.12); if (Math.abs(d) < 0.002) { angle = alvoAng; alvoAng = null; }
      } else if (spinning && !drag) angle += 0.0045;
      root.rotation.y = angle;
      root.updateMatrixWorld();
      for (let i = 0; i < 2; i++) foco[i] += (focoAlvo[i] - foco[i]) * (reduce ? 1 : 0.12);
      const dist = H * 2.55 * foco[1] * zoom * (camera.aspect < 0.75 ? 1.3 : camera.aspect > 1.4 ? 0.9 : 1);
      camera.position.set(0, H * (foco[0] + 0.05 * foco[1]), dist); camera.lookAt(0, H * foco[0], 0);
      let scanY;
      if (varredura) {
        const k = Math.min(1, (now - varredura.ini) / varredura.dur);
        scanY = k * H * 1.02;
        for (const pt of pts) if (!pt.rev && anchors[pt.k][0].y <= scanY) pt.rev = true;
        if (k >= 1) varredura = null;
      } else scanY = reduce ? H * 0.62 : ((t * 0.18) % 1) * H * 1.02;
      matHolo.uniforms.uTime.value = t; matHolo.uniforms.uScan.value = scanY;
      scanRing.position.y = scanY; scanRing.scale.setScalar(0.85 + 0.25 * Math.sin((scanY / H) * Math.PI));
      scanRing.material.opacity = varredura ? 0.9 : 0.45;
      if (selRing.visible) selRing.material.opacity = 0.65 + 0.3 * Math.sin(t * 4);
      renderer.render(scene, camera);
      posicionarRotulos();
    }
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); io.observe(container);

    const cv = renderer.domElement; cv.style.cursor = "grab"; cv.style.touchAction = "pan-y";
    cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, a: angle }; alvoAng = null; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; });
    cv.addEventListener("pointermove", (e) => { if (drag) angle = drag.a + (e.clientX - drag.x) * 0.01; });
    const up = () => { drag = null; cv.style.cursor = "grab"; };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", (e) => { if (!e.ctrlKey && !document.fullscreenElement) return; e.preventDefault(); zoom = Math.max(0.45, Math.min(1.6, zoom * (e.deltaY > 0 ? 1.08 : 0.92))); }, { passive: false });
    cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", "Modelo 3D do corpo gerado a partir das medidas. Arraste para girar; use os pontos para ver cada medida.");

    return {
      setMode(m) {
        modo = m; rotulos();
        if (!bodyPrev) return;
        bodyPrev.visible = m === "comparar";
        matHolo.uniforms.uOpacity.value = m === "comparar" ? 0.85 : 1;
        if (sel) { const s0 = sel; sel = null; select(s0); }
      },
      setView(nome) { if (nome in VISTAS) { spinning = false; alvoAng = VISTAS[nome]; } return false; },
      setFocus(nome) { if (FOCOS[nome]) { focoAlvo = FOCOS[nome].slice(); zoom = 1; } },
      zoom(f) { zoom = Math.max(0.45, Math.min(1.6, zoom * f)); },
      setRender(r) { const mat = r === "solido" ? matSolid : matHolo; bodyNow.traverse((c) => { if (c.isMesh) c.material = mat; }); container.classList.toggle("scan-solido", r === "solido"); },
      scan() { if (reduce) return; pts.forEach((pt) => (pt.rev = false)); varredura = { ini: performance.now(), dur: 2600 }; },
      select,
      toggle() { spinning = !spinning; alvoAng = null; return spinning; },
      get girando() { return spinning; },
      destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); renderer.dispose(); scene.traverse((c) => { if (c.geometry) c.geometry.dispose(); }); container.querySelectorAll("canvas, .scan-tags, .scan-info").forEach((n) => n.remove()); }
    };
  }

  window.Body3D = { create, _build: buildBody, _medidas: medidas, temWebGL: () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } } };
})();
