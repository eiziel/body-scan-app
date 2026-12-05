/* Body Scan — gráficos SVG simples, sem biblioteca.
   Linha com área suave, pontos rotulados diretamente (sem legenda separada). */
(function () {
  "use strict";
  const fmtDate = (d) => { const [y, m, dd] = d.split("-"); return `${dd}/${m}`; };
  const fmt = (v, dec) => v.toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });

  function line(points, opt) {
    const o = Object.assign({ w: 640, h: 240, color: "#22d3ee", unit: "", dec: 1, id: "g" + Math.random().toString(36).slice(2, 7) }, opt || {});
    const pts = points.filter((p) => p.v !== null && p.v !== undefined);
    if (pts.length === 0) return `<p class="muted small">Sem dados para este indicador.</p>`;
    const pad = { l: 56, r: 28, t: 28, b: 30 };
    const W = o.w - pad.l - pad.r, H = o.h - pad.t - pad.b;
    let min = Math.min(...pts.map((p) => p.v)), max = Math.max(...pts.map((p) => p.v));
    if (min === max) { min -= 1; max += 1; }
    const span = max - min; min -= span * 0.25; max += span * 0.35;
    const x = (i) => pad.l + (pts.length === 1 ? W / 2 : (i / (pts.length - 1)) * W);
    const y = (v) => pad.t + (1 - (v - min) / (max - min)) * H;
    const ticks = 4; let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const v = min + (i / ticks) * (max - min), yy = y(v);
      grid += `<line class="gridline" x1="${pad.l}" x2="${o.w - pad.r}" y1="${yy}" y2="${yy}"/><text x="${pad.l - 8}" y="${yy + 4}" text-anchor="end">${fmt(v, v > 100 ? 0 : o.dec)}</text>`;
    }
    const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
    const area = `${d} L${x(pts.length - 1)},${pad.t + H} L${x(0)},${pad.t + H} Z`;
    const dots = pts.map((p, i) => `<circle class="pt" cx="${x(i)}" cy="${y(p.v)}" r="${i === pts.length - 1 ? 5.5 : 4}" fill="${o.color}"><title>${fmtDate(p.d)}: ${fmt(p.v, o.dec)} ${o.unit}</title></circle>`).join("");
    const labels = pts.map((p, i) => `<text class="lbl" x="${x(i)}" y="${y(p.v) - 12}" text-anchor="middle">${fmt(p.v, o.dec)}</text>`).join("");
    const xl = pts.map((p, i) => `<text x="${x(i)}" y="${o.h - 8}" text-anchor="middle">${fmtDate(p.d)}</text>`).join("");
    return `<svg class="chart" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${o.label || "Evolução"}">
      <defs><linearGradient id="${o.id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${o.color}" stop-opacity=".28"/><stop offset="1" stop-color="${o.color}" stop-opacity="0"/></linearGradient></defs>
      ${grid}<path d="${area}" fill="url(#${o.id})"/><path class="line" d="${d}" stroke="${o.color}"/>${dots}${labels}${xl}</svg>`;
  }

  function spark(values, color) {
    const v = values.filter((x) => x !== null && x !== undefined);
    if (v.length < 2) return "";
    const w = 160, h = 40, min = Math.min(...v), max = Math.max(...v), s = max - min || 1;
    const d = v.map((p, i) => `${i ? "L" : "M"}${(i / (v.length - 1)) * w},${h - 4 - ((p - min) / s) * (h - 8)}`).join(" ");
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${color || "#22d3ee"}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  }

  /* Barra horizontal com faixa de referência (ex.: % de gordura) */
  function gauge(v, min, max, cuts, color) {
    const pct = Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));
    return `<div class="bar"><i style="width:${pct}%;${color ? "background:" + color : ""}"></i></div><div class="range">${cuts.map((c) => `<span>${c}</span>`).join("")}</div>`;
  }

  /* Medidor por zonas (ex.: % de gordura com faixas atlética, boa, média, elevada).
     fx = { min, max, zonas: [[limiteSuperior, "good|warn|bad|neutral", "Rótulo"], ...] } */
  function zonas(v, fx, dec) {
    const span = fx.max - fx.min, pos = (x) => Math.max(0, Math.min(100, ((x - fx.min) / span) * 100));
    let ini = fx.min; const segs = [], cortes = [];
    for (const [ate, cls, rot] of fx.zonas) {
      const fim = Math.min(ate, fx.max); if (fim <= ini) continue;
      segs.push(`<span class="z-${cls}" style="width:${pos(fim) - pos(ini)}%" title="${rot}"></span>`);
      if (ate < fx.max) cortes.push(`<span style="left:${pos(ate)}%">${fmt(ate, ate % 1 ? 1 : 0)}</span>`);
      ini = fim;
    }
    return `<div class="meter" aria-hidden="true"><div class="meter-track">${segs.join("")}</div>${v === null || v === undefined ? "" : `<i class="meter-pin" style="left:${pos(v)}%"></i>`}</div><div class="meter-scale" aria-hidden="true">${cortes.join("")}</div>`;
  }


  /* Composição corporal por avaliação: barra empilhada massa magra + massa gorda (kg), % de gordura no topo. */
  function composicao(items, opt) {
    const o = Object.assign({ w: 560, h: 230, magra: "#22d3ee", gorda: "#ffb547", label: "Composição corporal" }, opt || {});
    if (!items.length) return "";
    const pad = { l: 8, r: 8, t: 34, b: 30 }, H = o.h - pad.t - pad.b, bw = (o.w - pad.l - pad.r) / items.length;
    const max = Math.max(...items.map((x) => x.magra + x.gorda)) * 1.04;
    const y = (v) => pad.t + H - (v / max) * H;
    const b = Math.min(56, bw * 0.5);
    const bars = items.map((x, i) => {
      const cx = pad.l + i * bw + bw / 2, x0 = cx - b / 2, ym = y(x.magra), yt = y(x.magra + x.gorda);
      return `<rect x="${x0}" y="${ym}" width="${b}" height="${pad.t + H - ym}" fill="${o.magra}" rx="3"/>
        <rect x="${x0}" y="${yt}" width="${b}" height="${ym - yt - 1.5}" fill="${o.gorda}" rx="3"/>
        <text class="lbl" x="${cx}" y="${yt - 16}" text-anchor="middle">${fmt(x.pct, 1)}%</text>
        <text x="${cx}" y="${yt - 4}" text-anchor="middle" font-size="10">${fmt(x.magra + x.gorda, 1)} kg</text>
        ${ym - yt > 14 ? `<text x="${cx}" y="${(ym + yt) / 2 + 4}" text-anchor="middle" class="in">${fmt(x.gorda, 1)}</text>` : ""}
        <text x="${cx}" y="${(ym + pad.t + H) / 2 + 4}" text-anchor="middle" class="in">${fmt(x.magra, 1)}</text>
        <text x="${cx}" y="${o.h - 8}" text-anchor="middle">${fmtDate(x.d)}</text>`;
    }).join("");
    return `<svg class="chart comp" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${o.label}: ${items.map((x) => `${fmtDate(x.d)} magra ${fmt(x.magra, 1)} kg, gorda ${fmt(x.gorda, 1)} kg`).join("; ")}">${bars}</svg>`;
  }

  /* Barras divergentes a partir do zero (variação por região). items: [{t, v, cls}] com cls good|bad|neutral. */
  function divergente(items, opt) {
    const o = Object.assign({ w: 560, row: 26, unit: "cm", cores: { good: "#34d399", bad: "#ff5f5f", neutral: "#22d3ee", flat: "#7d8791" } }, opt || {});
    if (!items.length) return "";
    const lw = 130, rw = 56, W = o.w - lw - rw, mid = lw + W / 2, max = Math.max(0.5, ...items.map((x) => Math.abs(x.v)));
    const h = items.length * o.row + 8;
    const rows = items.map((x, i) => {
      const yy = 4 + i * o.row, len = Math.abs(x.v) / max * (W / 2 - 4), x0 = x.v < 0 ? mid - len : mid;
      return `<text x="${lw - 10}" y="${yy + o.row / 2 + 4}" text-anchor="end">${x.t}</text>
        <rect x="${x0}" y="${yy + 5}" width="${Math.max(1.5, len)}" height="${o.row - 10}" rx="3" fill="${o.cores[x.cls] || o.cores.flat}"/>
        <text class="lbl" x="${o.w - 4}" y="${yy + o.row / 2 + 4}" text-anchor="end">${x.v > 0 ? "+" : x.v < 0 ? "−" : ""}${fmt(Math.abs(x.v), 1)}</text>`;
    }).join("");
    return `<svg class="chart div" viewBox="0 0 ${o.w} ${h}" role="img" aria-label="${o.label || "Variação"}: ${items.map((x) => `${x.t} ${fmt(x.v, 1)} ${o.unit}`).join("; ")}"><line class="gridline" x1="${mid}" x2="${mid}" y1="0" y2="${h}"/>${rows}</svg>`;
  }

  /* Linha com tendência projetada (tracejada) até uma data futura. */
  function projetada(points, proj, opt) {
    const o = Object.assign({ w: 560, h: 220, color: "#22d3ee", proj: "#c6ff3d", dec: 1, unit: "" }, opt || {});
    const pts = points.filter((p) => p.v !== null && p.v !== undefined);
    if (!pts.length) return "";
    const all = proj ? pts.concat([proj]) : pts, t0 = new Date(all[0].d).getTime(), t1 = new Date(all[all.length - 1].d).getTime() || t0 + 1;
    const pad = { l: 44, r: 30, t: 26, b: 28 }, W = o.w - pad.l - pad.r, H = o.h - pad.t - pad.b;
    let min = Math.min(...all.map((p) => p.v)), max = Math.max(...all.map((p) => p.v)); if (min === max) { min -= 1; max += 1; }
    const sp = max - min; min -= sp * 0.2; max += sp * 0.3;
    const x = (d) => pad.l + ((new Date(d).getTime() - t0) / ((t1 - t0) || 1)) * W, y = (v) => pad.t + (1 - (v - min) / (max - min)) * H;
    let grid = ""; for (let i = 0; i <= 3; i++) { const v = min + (i / 3) * (max - min); grid += `<line class="gridline" x1="${pad.l}" x2="${o.w - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v, o.dec)}</text>`; }
    const d = pts.map((p, i) => `${i ? "L" : "M"}${x(p.d).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
    const last = pts[pts.length - 1];
    const pr = proj ? `<path d="M${x(last.d)},${y(last.v)} L${x(proj.d)},${y(proj.v)}" stroke="${o.proj}" stroke-width="2" stroke-dasharray="5 5" fill="none"/>
      <circle cx="${x(proj.d)}" cy="${y(proj.v)}" r="5" fill="none" stroke="${o.proj}" stroke-width="2"/>
      <text class="lbl" x="${x(proj.d)}" y="${proj.v < last.v ? y(proj.v) + 20 : y(proj.v) - 12}" text-anchor="end">${fmt(proj.v, o.dec)}${o.unit} tendência</text>
      <text x="${x(proj.d)}" y="${o.h - 8}" text-anchor="end">${fmtDate(proj.d)}</text>` : "";
    return `<svg class="chart" viewBox="0 0 ${o.w} ${o.h}" role="img" aria-label="${o.label || "Tendência"}">${grid}<path class="line" d="${d}" stroke="${o.color}"/>
      ${pts.map((p, i) => `<circle class="pt" cx="${x(p.d)}" cy="${y(p.v)}" r="4.5" fill="${o.color}"/><text class="lbl" x="${x(p.d)}" y="${y(p.v) - 11}" text-anchor="middle">${fmt(p.v, o.dec)}</text>${i < pts.length - 1 || !proj ? `<text x="${x(p.d)}" y="${o.h - 8}" text-anchor="middle">${fmtDate(p.d)}</text>` : `<text x="${x(p.d)}" y="${o.h - 8}" text-anchor="middle">${fmtDate(p.d)}</text>`}`).join("")}${pr}</svg>`;
  }

  window.Charts = { line, spark, gauge, zonas, composicao, divergente, projetada, fmt, fmtDate };
})();
