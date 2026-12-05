/* Body Scan — interface (roteador por hash, telas e formulários). */
(function () {
  "use strict";
  const S = window.Store, C = window.Charts;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (v, d = 1) => (v === null || v === undefined || v === "") ? "—" : (+v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const dataBR = (d) => d ? d.split("-").reverse().join("/") : "—";
  const dataLonga = (d) => d ? new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }) : "—";
  const iniciais = (n) => (n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  const decs = (k) => ["rcq", "rce"].includes(k) ? 2 : ["tmb", "visceral", "idadeMetabolica"].includes(k) ? 0 : 1;

  /* ---------- Ícones (traço 1.75, 24px) ---------- */
  const P = {
    painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    alunos: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="7.5" r="1.8"/><path d="M12 10v6M9 12.5l3-1.5 3 1.5M10 20l2-4 2 4"/>',
    log: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    next: '<path d="m9 18 6-6-6-6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    body: '<circle cx="12" cy="4.5" r="2"/><path d="M12 7v7M8 9.5l4-1.5 4 1.5M9.5 22l2.5-8 2.5 8"/>',
    ruler: '<path d="M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0l-4.6-4.6a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4z"/><path d="m7.5 10.5 2 2M10.5 7.5l2 2M13.5 4.5l2 2M4.5 13.5l2 2"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    shrink: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
    equipe: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.4c2.3.2 4 1.8 4.5 4.6"/>',
    sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4"/><path d="M6 12h10"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path d="M12 12 19 5"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
  };
  const ic = (n, cls) => `<svg ${cls ? `class="${cls}"` : ""} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ""}</svg>`;

  function toast(msg) {
    const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
    t.innerHTML = ic("check") + esc(msg); document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  const deltaChip = (k, obj, delta, unit) => {
    if (delta === null || delta === undefined) return "";
    const c = S.classe(k, obj, delta);
    const s = delta > 0 ? "+" : delta < 0 ? "−" : "±";
    return `<span class="delta ${c}" title="Desde a avaliação anterior">${s}${fmt(Math.abs(delta), decs(k))}${unit ? " " + unit : ""}</span>`;
  };

  /* ---------- Shell ---------- */
  /* Ao sair da conta: no site publicado vai para a página de apresentação; no computador só recarrega */
  function aposSair() { if (/github\.io$/.test(location.hostname)) location.replace(new URL("../", location.href.split("#")[0]).href); else location.reload(); }
  function shell() {
    const prof = S.db.profissional;
    $("#app").innerHTML = `
      <a class="skip" href="#conteudo">Pular para o conteúdo</a>
      <div class="app">
        <aside class="side" id="side" aria-label="Menu principal">
          <a class="brand" href="#/painel" aria-label="Body Scan, ir para o painel">
            <span class="brand-mark">${ic("scan")}</span>
            <span><div class="brand-name">Body Scan</div><div class="brand-sub">Avaliação física</div></span>
          </a>
          <nav class="nav">
            <a href="#/painel" data-nav="painel">${ic("painel")}Painel</a>
            <a href="#/comando" data-nav="comando">${ic("radar")}Centro de Comando</a>
            <a href="#/alunos" data-nav="alunos">${ic("alunos")}Alunos</a>
            <a href="#/avaliar" data-nav="avaliar">${ic("scan")}Nova avaliação</a>
            <div class="nav-label">Sistema</div>
            ${S.nuvem && S.Nuvem.master ? `<a href="#/personais" data-nav="personais">${ic("radar")}Personais</a><a href="#/equipe" data-nav="equipe">${ic("equipe")}Equipe</a>` : ""}
            <a href="#/auditoria" data-nav="auditoria">${ic("log")}Auditoria</a>
            <a href="#/config" data-nav="config">${ic("config")}Configurações</a>
          </nav>
          ${S.nuvem && S.Nuvem.master ? `<div class="visao"><label for="visaoSel">Mostrar alunos de</label><select id="visaoSel"><option value="meu">Meus alunos</option><option value="todos">Todos os profissionais</option></select></div>` : ""}
          <div class="side-foot"><strong>${esc(prof.nome || "Profissional")}</strong>${esc(prof.registro || "Registro não informado")}
            <div class="sync" id="sync" role="status" aria-live="polite">${S.servidor ? '<span class="dot"></span><span>Salvo no computador</span>' : S.nuvem ? '<span class="dot"></span><span>Salvo na nuvem</span>' : '<span class="dot"></span><span>Só neste navegador</span>'}</div>${S.nuvem ? `<button type="button" class="btn btn-ghost btn-sm side-sair" id="sairNuvem">${ic("sair")}Sair</button>` : ""}</div>
        </aside>
        <div class="main">
          <div class="topbar">
            <a class="brand" href="#/painel" style="padding:0"><span class="brand-mark">${ic("scan")}</span><span class="brand-name">Body Scan</span></a>
            <button class="btn btn-ghost btn-sm" id="menuBtn" aria-expanded="false" aria-controls="side">${ic("menu")}Menu</button>
          </div>
          <main id="conteudo" class="page" tabindex="-1"></main>
        </div>
      </div>`;
    const vs = $("#visaoSel");
    if (vs) {
      const atual = S.Nuvem.visao;
      S.Nuvem.profissionais().then((ps) => {
        ps.filter((p) => p.papel !== "master").forEach((p) => { const o = document.createElement("option"); o.value = p.id; o.textContent = (p.nome || p.email) + (p.ativo ? "" : " (desativado)"); vs.appendChild(o); });
        vs.value = atual;
      }).catch(() => {});
      vs.value = atual;
      vs.addEventListener("change", async () => {
        vs.disabled = true;
        try { await S.Nuvem.mudarVisao(vs.value); } catch (err) { toast(err.message); }
        shell(); if (/^#\/(aluno|avaliacao|relatorio)\//.test(location.hash)) location.hash = "#/alunos"; else render();
      });
    }
    const sn = $("#sairNuvem"); if (sn) sn.addEventListener("click", async () => { sn.disabled = true; await S.Nuvem.sair(); aposSair(); });
    $("#menuBtn").addEventListener("click", (e) => {
      const open = $("#side").classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", open);
    });
  }

  let cleanup = [];
  function render() {
    cleanup.forEach((f) => { try { f(); } catch (e) {} }); cleanup = [];
    const hash = location.hash.replace(/^#\/?/, "") || "painel";
    const parts = hash.split("/");
    const main = $("#conteudo");
    $("#side").classList.remove("open"); $("#menuBtn").setAttribute("aria-expanded", "false");
    $$(".nav a").forEach((a) => a.removeAttribute("aria-current"));
    const navKey = { painel: "painel", comando: "comando", alunos: "alunos", aluno: "alunos", avaliar: "avaliar", avaliacao: "alunos", relatorio: "alunos", auditoria: "auditoria", config: "config", equipe: "equipe", personais: "personais" }[parts[0]];
    const na = $(`.nav a[data-nav="${navKey}"]`); if (na) na.setAttribute("aria-current", "page");

    let view;
    switch (parts[0]) {
      case "painel": view = Painel(); break;
      case "comando": view = Comando(); break;
      case "alunos": view = parts[1] === "novo" ? AlunoForm(null) : Alunos(); break;
      case "aluno": {
        const a = S.Q.aluno(parts[1]);
        if (!a) { view = NaoEncontrado(); break; }
        if (parts[2] === "editar") view = AlunoForm(a);
        else if (parts[2] === "anamnese") view = AnamneseForm(a);
        else if (parts[2] === "avaliar") view = Avaliacao(a, null);
        else if (parts[2] === "sessao") view = Sessao(a);
        else view = Ficha(a, parts[2] || "visao");
        break;
      }
      case "avaliar": view = EscolherAluno(); break;
      case "avaliacao": { const av = S.Q.avaliacao(parts[1]); view = av ? Avaliacao(S.Q.aluno(av.alunoId), av, +parts[3] || 0) : NaoEncontrado(); break; }
      case "relatorio": { const av = S.Q.avaliacao(parts[1]); view = av ? Relatorio(av) : NaoEncontrado(); break; }
      case "auditoria": view = Auditoria(); break;
      case "config": view = Config(); break;
      case "equipe": view = S.nuvem && S.Nuvem.master ? Equipe() : NaoEncontrado(); break;
      case "personais": view = S.nuvem && S.Nuvem.master ? Personais() : NaoEncontrado(); break;
      default: view = NaoEncontrado();
    }
    const soLeitura = S.nuvem && S.Nuvem.visao !== "meu" && parts[0] !== "equipe" && parts[0] !== "personais";
    main.innerHTML = `${soLeitura ? `<div class="visao-aviso" role="status">${ic("info")}<span><b>Visão geral, só leitura.</b> Você está vendo os alunos ${S.Nuvem.visao === "todos" ? "de todos os profissionais" : "de outro profissional"}. Para cadastrar ou editar, escolha <b>Meus alunos</b> no menu.</span></div>` : ""}<div class="view-enter">${view.html}</div>`;
    document.title = (view.title ? view.title + " · " : "") + "Body Scan";
    if (view.mount) view.mount(main);
    window.scrollTo(0, 0);
  }

  const profTag = (a) => (a && a._prof ? ` <span class="tag prof-tag" title="Profissional responsável">${esc(a._prof)}</span>` : "");
  const NaoEncontrado = () => ({ title: "Não encontrado", html: `<div class="card empty">${ic("info")}<h2>Registro não encontrado</h2><p>Ele pode ter sido excluído.</p><a class="btn" href="#/painel">Voltar ao painel</a></div>` });

  /* ---------- Painel ---------- */
  function Painel() {
    const db = S.db;
    if (!db.alunos.length) {
      return { title: "Painel", html: `
        <header class="page-head"><div><p class="eyebrow">Body Scan</p><h1>Avaliação física com histórico comparável</h1>
        <p class="lead">Cadastre o aluno, registre anamnese, medidas, bioimpedância e fotos, e acompanhe a evolução em tabelas coloridas e no modelo 3D.</p></div></header>
        <div class="grid g-2">
          <div class="card"><h2>Comece pelo primeiro aluno</h2><p class="muted">O cadastro já pede os consentimentos de uso de dados e imagem exigidos pela LGPD.</p><div class="btn-row" style="margin-top:18px"><a class="btn btn-primary" href="#/alunos/novo">${ic("plus")}Cadastrar aluno</a></div></div>
          <div class="card"><h2>Quer ver o sistema funcionando?</h2><p class="muted">Carregue seis alunos de exemplo com avaliações em datas diferentes. Você pode apagá-los depois em Configurações.</p><div class="btn-row" style="margin-top:18px"><button class="btn" id="demoBtn">Carregar dados de exemplo</button></div></div>
        </div>`,
        mount: () => $("#demoBtn").addEventListener("click", () => { S.demo(); shell(); render(); toast("Dados de exemplo carregados"); }) };
    }
    const now = new Date(); const mes = now.toISOString().slice(0, 7);
    const avsMes = db.avaliacoes.filter((a) => a.data.startsWith(mes)).length;
    const ativos = db.alunos.filter((a) => a.status !== "inativo").length;
    // Reavaliações: última avaliação há mais de 45 dias
    const linhas = db.alunos.map((a) => {
      const avs = S.Q.avaliacoesDe(a.id); const ult = avs[avs.length - 1];
      const dias = ult ? Math.floor((now - new Date(ult.data + "T12:00:00")) / 864e5) : null;
      return { a, avs, ult, dias };
    });
    const pendentes = linhas.filter((l) => l.dias === null || l.dias > 45).sort((x, y) => (y.dias ?? 9999) - (x.dias ?? 9999));
    const alertasTot = linhas.reduce((s, l) => s + S.alertas(l.a, l.ult, S.Q.anamneseDe(l.a.id)).filter((x) => x.t === "bad").length, 0);
    // média de variação de gordura (primeira -> última)
    const varG = linhas.map((l) => { if (l.avs.length < 2) return null; const f = S.metricas(l.avs[0], l.a).gordura, u = S.metricas(l.ult, l.a).gordura; return f && u ? u.v - f.v : null; }).filter((x) => x !== null);
    const mediaG = varG.length ? varG.reduce((s, x) => s + x, 0) / varG.length : null;
    const recentes = db.avaliacoes.slice().sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);

    return { title: "Painel", html: `
      <header class="page-head">
        <div><p class="eyebrow">${now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p><h1>Painel de avaliações</h1></div>
        <div class="btn-row"><a class="btn" href="#/comando">${ic("radar")}Centro de Comando</a><a class="btn btn-primary" href="#/avaliar">${ic("scan")}Nova avaliação</a></div>
      </header>
      <section class="grid g-4" aria-label="Indicadores">
        <div class="card kpi"><div class="kpi-label">Alunos ativos</div><div class="kpi-value">${ativos}</div><div class="kpi-foot">${db.alunos.length - ativos} inativos</div></div>
        <div class="card kpi"><div class="kpi-label">Avaliações no mês</div><div class="kpi-value">${avsMes}</div><div class="kpi-foot">${db.avaliacoes.length} no total</div></div>
        <div class="card kpi"><div class="kpi-label">Gordura média</div><div class="kpi-value">${mediaG === null ? "—" : (mediaG > 0 ? "+" : "−") + fmt(Math.abs(mediaG))}<small>p.p.</small></div><div class="kpi-foot">da 1ª à última avaliação</div></div>
        <div class="card kpi"><div class="kpi-label">Restrições ativas</div><div class="kpi-value" style="color:${alertasTot ? "var(--bad)" : "inherit"}">${alertasTot}</div><div class="kpi-foot">${pendentes.length} ${pendentes.length === 1 ? "reavaliação pendente" : "reavaliações pendentes"}</div></div>
      </section>
      <div class="grid g-main" style="margin-top:18px">
        <section class="card" aria-labelledby="rec-t">
          <div class="card-head"><div><h2 id="rec-t">Avaliações recentes</h2></div><a class="btn btn-ghost btn-sm" href="#/alunos">Ver alunos</a></div>
          <div class="table-wrap"><table>
            <thead><tr><th>Aluno</th><th>Data</th><th class="num">Peso</th><th class="num">Gordura</th><th class="num">Cintura</th></tr></thead>
            <tbody>${recentes.map((av) => {
              const a = S.Q.aluno(av.alunoId); if (!a) return "";
              const m = S.metricas(av, a);
              return `<tr class="row-link" data-href="#/relatorio/${av.id}"><td><a href="#/relatorio/${av.id}" class="person" style="text-decoration:none"><span class="avatar">${iniciais(a.nome)}</span><span><div class="person-name">${esc(a.nome)}</div><div class="person-sub">${esc(S.OBJETIVOS[a.objetivo] || "")}</div></span></a></td>
                <td class="mono">${dataBR(av.data)}</td><td class="num mono">${fmt(m.peso && m.peso.v)} kg</td><td class="num mono">${m.gordura ? fmt(m.gordura.v) + "%" : "—"}</td><td class="num mono">${m.cintura ? fmt(m.cintura.v) + " cm" : "—"}</td></tr>`;
            }).join("")}</tbody></table></div>
        </section>
        <section class="card" aria-labelledby="pend-t">
          <div class="card-head"><h2 id="pend-t">Reavaliações pendentes</h2><span class="tag">${pendentes.length}</span></div>
          ${pendentes.length ? `<div class="list">${pendentes.slice(0, 6).map((l) => `
            <a class="list-item" href="#/aluno/${l.a.id}"><span class="person"><span class="avatar">${iniciais(l.a.nome)}</span><span><div class="person-name">${esc(l.a.nome)}</div><div class="person-sub">${l.ult ? "Última em " + dataBR(l.ult.data) : "Sem avaliação"}</div></span></span>
            <span class="tag ${l.dias === null ? "bad" : "warn"}">${l.dias === null ? "Avaliar" : l.dias + " dias"}</span></a>`).join("")}</div>`
            : `<p class="muted">Todos os alunos foram avaliados nos últimos 45 dias.</p>`}
        </section>
      </div>`,
      mount: (root) => $$("tr[data-href]", root).forEach((tr) => tr.addEventListener("click", (e) => { if (!e.target.closest("a")) location.hash = tr.dataset.href; })) };
  }

  /* ---------- Centro de Comando ----------
     Uma tela com a carteira inteira: quem precisa de atenção primeiro (triagem do Store),
     prontidão geral, mapa de dores somado, agenda de reavaliações e ritmo de trabalho.
     Só usa o que o sistema registra; nada de dado biométrico simulado. */
  const CC = { nivel: "todos", regiao: null, periodo: 6 };
  const hojeLocal = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const NIVEL = { bad: ["Urgente", "bad"], warn: ["Atenção", "warn"], good: ["Em dia", "good"] };
  const primeiro = (n) => (n || "").split(/\s+/)[0];

  /* Pontos do mapa de dor. Vista de frente: o lado direito do aluno aparece à esquerda. */
  const MAPA = {
    frente: [["ombroD", 37, 56], ["ombroE", 83, 56], ["cotovelo", 27, 98], ["cotovelo", 93, 98], ["punho", 21, 136], ["punho", 99, 136], ["quadril", 60, 124], ["joelhoD", 50, 184], ["joelhoE", 70, 184], ["tornozelo", 49, 236], ["tornozelo", 71, 236]],
    costas: [["cervical", 60, 41], ["toracica", 60, 78], ["lombar", 60, 110], ["ombroE", 37, 56], ["ombroD", 83, 56]]
  };
  const corpoSVG = `<g class="dm-body" aria-hidden="true">
      <circle cx="60" cy="20" r="13"/><path d="M54 32h12v8H54z"/>
      <path d="M36 46c8-6 40-6 48 0l3 30-6 50H39l-6-50z"/>
      <path d="M33 50 L24 96 L19 136" /><path d="M87 50 L96 96 L101 136"/>
      <path d="M44 126 L49 184 L48 240"/><path d="M76 126 L71 184 L72 240"/></g>`;

  function anel(itens) {
    // Três anéis concêntricos; cada um é a fração da carteira que está bem naquele aspecto.
    const R = [86, 66, 46], w = 12, cor = ["var(--accent)", "var(--cyan)", "var(--good)"];
    const arcs = itens.map((it, i) => {
      const r = R[i], c = 2 * Math.PI * r, p = it.total ? it.ok / it.total : 0;
      return `<circle cx="100" cy="100" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="${w}"/>
        <circle class="cc-arc" cx="100" cy="100" r="${r}" fill="none" stroke="${cor[i]}" stroke-width="${w}" stroke-linecap="round"
          stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 100 100)" style="--c:${c.toFixed(1)}"/>`;
    }).join("");
    return { svg: arcs, cor };
  }

  function barrasAtividade(db, meses) {
    const hoje = new Date(); const lista = [];
    for (let i = meses - 1; i >= 0; i--) { const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1); lista.push(d.toISOString().slice(0, 7)); }
    const conta = (col, filtro) => lista.map((m) => col.filter((x) => x.data && x.data.startsWith(m) && (!filtro || filtro(x))).length);
    const av = conta(db.avaliacoes, (x) => x.status !== "rascunho"), an = conta(db.anamneses);
    const max = Math.max(1, ...av, ...an), W = 400, H = 180, pl = 4, pb = 24, pt = 18, bw = (W - pl * 2) / lista.length;
    const y = (v) => pt + (1 - v / max) * (H - pt - pb);
    const nomeMes = (m) => new Date(m + "-15").toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    const barras = lista.map((m, i) => {
      const x0 = pl + i * bw, b = Math.min(16, bw * 0.3), g = 3;
      const um = (v, x, cls) => `<rect class="${cls}" x="${x}" y="${y(v)}" width="${b}" height="${Math.max(0, H - pb - y(v))}" rx="3"/>${v ? `<text class="lbl" x="${x + b / 2}" y="${y(v) - 5}" text-anchor="middle">${v}</text>` : ""}`;
      const cx = x0 + bw / 2;
      return `${um(av[i], cx - b - g / 2, "b-av")}${um(an[i], cx + g / 2, "b-an")}<text x="${cx}" y="${H - 8}" text-anchor="middle">${nomeMes(m)}</text>`;
    }).join("");
    const tot = (a) => a.reduce((s, x) => s + x, 0);
    return { svg: `<svg class="chart cc-bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="Avaliações e anamneses por mês nos últimos ${meses} meses: ${tot(av)} avaliações e ${tot(an)} anamneses"><line class="gridline" x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}"/>${barras}</svg>`, av: tot(av), an: tot(an) };
  }

  function Comando() {
    const db = S.db;
    if (!db.alunos.length) return Painel();
    const hoje = hojeLocal();
    const ativos = db.alunos.filter((a) => a.status !== "inativo");
    const T = ativos.map((a) => S.triagem(a, hoje)).sort((x, y) => y.score - x.score || x.aluno.nome.localeCompare(y.aluno.nome));
    const cnt = { bad: 0, warn: 0, good: 0 }; T.forEach((t) => cnt[t.nivel]++);

    // Anéis de prontidão
    const emDia = T.filter((t) => t.ult && t.dias <= S.REAVALIAR_DIAS).length;
    const liberados = T.filter((t) => t.anam && !t.motivos.some((m) => m.grupo === "saude" && m.nivel === "bad")).length;
    const comTend = T.filter((t) => t.tendencia), evoluindo = comTend.filter((t) => t.tendencia.classe !== "bad").length;
    const aneis = [
      { t: "Reavaliação em dia", ok: emDia, total: T.length },
      { t: "Saúde liberada", ok: liberados, total: T.length },
      { t: "Evoluindo", ok: evoluindo, total: comTend.length }
    ];
    const A = anel(aneis);
    const pct = (o) => o.total ? Math.round(o.ok / o.total * 100) : 0;

    // KPIs
    const mes = hoje.slice(0, 7);
    const avMes = db.avaliacoes.filter((a) => a.data.startsWith(mes) && a.status !== "rascunho").length;
    const vencidas = T.filter((t) => !t.ult || t.dias > S.REAVALIAR_DIAS).length;
    const semAnam = T.filter((t) => !t.anam || S.diasEntre(t.anam.data, hoje) > 180).length;
    const comDor = T.filter((t) => t.dores.length).length;
    const sims = T.map((t) => t.ult && S.simetria(t.ult).indice).filter((x) => x !== null && x !== undefined && x !== false);
    const simMed = sims.length ? sims.reduce((s, x) => s + x, 0) / sims.length : null;
    const semana = S.somaDias(hoje, 7);
    const estaSemana = T.filter((t) => t.proxima && t.proxima >= hoje && t.proxima < semana).length;

    // Mapa de dor somado
    const dor = {}; S.REGIOES.forEach(([k, t]) => (dor[k] = { t, n: 0, max: 0, quem: [] }));
    T.forEach((t) => t.dores.forEach((d) => { const x = dor[d.k]; x.n++; x.max = Math.max(x.max, d.v); x.quem.push(primeiro(t.aluno.nome) + " " + d.v); }));
    const ponto = ([k, x, y]) => {
      const d = dor[k], on = d.n > 0, cls = !on ? "off" : d.max >= 7 ? "bad" : "warn", r = on ? 5 + d.n * 2.2 : 2.6, sel = CC.regiao === k;
      return `<g class="dm-pt ${cls} ${sel ? "sel" : ""}" ${on ? `tabindex="0" role="button" aria-pressed="${sel}" data-reg="${k}" aria-label="${d.t}: ${d.n} ${d.n === 1 ? "aluno" : "alunos"}, maior intensidade ${d.max} de 10"` : 'aria-hidden="true"'}>
        ${on && d.max >= 7 ? `<circle class="dm-pulse" cx="${x}" cy="${y}" r="${r}"/>` : ""}<circle cx="${x}" cy="${y}" r="${r}"/>${on ? `<title>${d.t}: ${d.quem.join(", ")}</title>` : ""}</g>`;
    };
    const vista = (v, rot) => `<figure class="dm-fig"><svg viewBox="0 0 120 252" class="dm-svg">${corpoSVG}${MAPA[v].map(ponto).join("")}</svg><figcaption>${rot}</figcaption></figure>`;
    const regioesDor = S.REGIOES.filter(([k]) => dor[k].n).sort((a, b) => dor[b[0]].max - dor[a[0]].max || dor[b[0]].n - dor[a[0]].n);

    // Agenda: vencidas + próximas 6 semanas (segunda a domingo)
    const seg = (() => { const d = new Date(hoje + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); })();
    const semanas = Array.from({ length: 6 }, (_, i) => ({ ini: S.somaDias(seg, i * 7), fim: S.somaDias(seg, i * 7 + 6), itens: [] }));
    const atrasadas = [], semAval = [];
    T.forEach((t) => {
      if (!t.ult) return semAval.push(t);
      if (t.proxima < hoje) return atrasadas.push(t);
      const s = semanas.find((w) => t.proxima >= w.ini && t.proxima <= w.fim); if (s) s.itens.push(t);
    });
    atrasadas.sort((a, b) => a.proxima.localeCompare(b.proxima));
    const chipAg = (t, cls) => `<a class="ag-chip ${cls || ""}" href="#/aluno/${t.aluno.id}/avaliar" title="Reavaliar ${esc(t.aluno.nome)}"><span class="avatar">${iniciais(t.aluno.nome)}</span><span><b>${esc(primeiro(t.aluno.nome))}</b><small class="mono">${t.proxima ? dataBR(t.proxima).slice(0, 5) : "nunca"}</small></span></a>`;
    const rotSem = (w, i) => i === 0 ? "Esta semana" : i === 1 ? "Próxima" : `${dataBR(w.ini).slice(0, 5)} a ${dataBR(w.fim).slice(0, 5)}`;

    const ativ = barrasAtividade(db, CC.periodo);

    const html = `
      <header class="page-head">
        <div><p class="eyebrow">${new Date(hoje + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p><h1>Centro de Comando</h1>
          <p class="lead">${cnt.bad ? `${cnt.bad} ${cnt.bad === 1 ? "aluno precisa" : "alunos precisam"} de ação hoje` : "Nenhum aluno em situação urgente"}${cnt.warn ? `, ${cnt.warn} em atenção` : ""}. A lista abaixo já vem na ordem de prioridade.</p></div>
        <div class="btn-row"><a class="btn" href="#/alunos/novo">${ic("plus")}Novo aluno</a><a class="btn btn-primary" href="#/avaliar">${ic("scan")}Nova avaliação</a></div>
      </header>

      <div class="grid cc-top">
        <section class="card cc-ring" aria-labelledby="pr-t">
          <div class="card-head"><div><h2 id="pr-t">Prontidão da carteira</h2><p class="muted small">${T.length} alunos ativos</p></div></div>
          <div class="cc-ring-body">
            <div class="cc-ring-fig"><svg viewBox="0 0 200 200" role="img" aria-label="${aneis.map((x) => `${x.t}: ${pct(x)}%`).join("; ")}">${A.svg}</svg>
              <div class="cc-ring-c"><b class="mono" style="color:${cnt.bad ? "var(--bad)" : "var(--good)"}">${cnt.bad}</b><span>${cnt.bad === 1 ? "urgente" : "urgentes"}</span></div></div>
            <ul class="cc-ring-leg">${aneis.map((x, i) => `<li><i style="background:${A.cor[i]}"></i><span>${x.t}<small>${x.total ? `${x.ok} de ${x.total}` : "precisa de 2 avaliações"}</small></span><b class="mono">${x.total ? pct(x) + "%" : "—"}</b></li>`).join("")}</ul>
          </div>
        </section>
        <section class="cc-kpis" aria-label="Indicadores">
          <div class="card kpi"><div class="kpi-label">Reavaliações vencidas</div><div class="kpi-value" style="color:${vencidas ? "var(--warn)" : "var(--good)"}">${vencidas}</div><div class="kpi-foot">${estaSemana} vencem nesta semana</div></div>
          <div class="card kpi"><div class="kpi-label">Avaliações no mês</div><div class="kpi-value">${avMes}</div><div class="kpi-foot">${db.avaliacoes.filter((a) => a.status !== "rascunho").length} no total</div></div>
          <div class="card kpi"><div class="kpi-label">Anamnese pendente</div><div class="kpi-value" style="color:${semAnam ? "var(--warn)" : "inherit"}">${semAnam}</div><div class="kpi-foot">sem ficha ou com mais de 6 meses</div></div>
          <div class="card kpi"><div class="kpi-label">Alunos com dor</div><div class="kpi-value" style="color:${regioesDor.some(([k]) => dor[k].max >= 7) ? "var(--bad)" : "inherit"}">${comDor}</div><div class="kpi-foot">${regioesDor.length ? "mais citada: " + dor[regioesDor[0][0]].t.toLowerCase() : "nenhuma relatada"}</div></div>
          <div class="card kpi"><div class="kpi-label">Simetria média</div><div class="kpi-value">${simMed === null ? "—" : fmt(simMed)}<small>%</small></div><div class="kpi-foot">entre lados direito e esquerdo</div></div>
          <div class="card kpi"><div class="kpi-label">Em dia</div><div class="kpi-value" style="color:var(--good)">${cnt.good}</div><div class="kpi-foot">sem pendências abertas</div></div>
        </section>
      </div>

      <div class="grid g-main" style="margin-top:18px">
        <section class="card" aria-labelledby="fila-t">
          <div class="card-head cc-fila-head"><div><h2 id="fila-t">Fila de prioridade</h2><p class="muted small">Ordenada pelo que pede ação primeiro: saúde, prazos e evolução.</p></div>
            <div class="seg" role="radiogroup" aria-label="Filtrar por situação">${[["todos", "Todos", T.length], ["bad", "Urgente", cnt.bad], ["warn", "Atenção", cnt.warn], ["good", "Em dia", cnt.good]].map(([k, t, n]) => `<label><input type="radio" name="ccNivel" value="${k}" ${CC.nivel === k ? "checked" : ""}><span>${t}<em class="cc-n">${n}</em></span></label>`).join("")}</div></div>
          <div id="ccRegiao" class="cc-filtro" ${CC.regiao ? "" : "hidden"}>${CC.regiao ? `${ic("pulse")}<span>Só quem relatou dor em <b>${esc(dor[CC.regiao].t.toLowerCase())}</b></span><button class="btn btn-sm btn-ghost" id="ccLimpa">Limpar</button>` : ""}</div>
          <ol class="cc-fila" id="ccFila">${T.map((t) => {
            const [rot, cls] = NIVEL[t.nivel];
            const vis = (CC.nivel === "todos" || CC.nivel === t.nivel) && (!CC.regiao || t.dores.some((d) => d.k === CC.regiao));
            const tops = t.motivos.slice(0, 2);
            return `<li class="cc-item ${cls}" ${vis ? "" : "hidden"}><details>
              <summary>
                <span class="avatar">${iniciais(t.aluno.nome)}</span>
                <span class="cc-who"><b>${esc(t.aluno.nome)}</b>${profTag(t.aluno)}<small>${esc(S.OBJETIVOS[t.aluno.objetivo] || "")} · ${t.ult ? "avaliado em " + dataBR(t.ult.data) : "sem avaliação"}</small>
                  <span class="cc-mots">${tops.map((m) => `<span class="tag ${m.nivel}">${esc(m.m)}</span>`).join("")}${t.motivos.length > 2 ? `<span class="tag">+${t.motivos.length - 2}</span>` : ""}${!t.motivos.length ? `<span class="tag good">${ic("check")}Tudo em dia</span>` : ""}</span></span>
                <span class="cc-score" title="Pontuação de prioridade"><span class="tag ${cls}">${rot}</span><span class="cc-bar"><i style="width:${Math.max(4, t.score)}%"></i></span></span>
              </summary>
              <div class="cc-det">
                <div><h3>Por que está aqui</h3>${t.motivos.length ? `<ul class="cc-mlist">${t.motivos.map((m) => `<li class="${m.nivel}"><span>${esc(m.m)}</span><span class="mono">+${m.pts}</span></li>`).join("")}</ul>` : `<p class="muted small">Nenhuma pendência. Próxima reavaliação em ${dataBR(t.proxima)}.</p>`}</div>
                <div><h3>Checklist</h3><ul class="cc-check">${t.checklist.map(([k, ok]) => `<li class="${ok ? "ok" : ""}">${ok ? ic("check") : '<span class="x" aria-hidden="true"></span>'}<span>${k}</span><span class="sr">${ok ? "feito" : "pendente"}</span></li>`).join("")}</ul></div>
                <div class="cc-links"><a class="btn btn-sm btn-ghost" href="#/aluno/${t.aluno.id}">Ficha</a><a class="btn btn-sm btn-ghost" href="#/aluno/${t.aluno.id}/saude">Saúde</a><a class="btn btn-sm btn-ghost" href="#/aluno/${t.aluno.id}/postura">Postura</a><a class="btn btn-sm btn-ghost" href="#/aluno/${t.aluno.id}/treinos">Treinos</a><a class="btn btn-sm btn-ghost" href="#/aluno/${t.aluno.id}/sessao">Iniciar sessão</a>${t.ult ? `<a class="btn btn-sm btn-ghost" href="#/relatorio/${t.ult.id}">Relatório</a>` : ""}</div>
              </div></details><a class="btn btn-sm cc-act ${t.nivel === "bad" ? "btn-primary" : ""}" href="${t.acao.h}">${esc(t.acao.t)}<span class="sr"> para ${esc(t.aluno.nome)}</span></a></li>`;
          }).join("")}</ol>
          <p class="muted small" id="ccVazio" hidden>Ninguém nessa situação.</p>
        </section>

        <div class="stack" style="gap:18px">
          <section class="card" aria-labelledby="dm-t">
            <div class="card-head"><div><h2 id="dm-t">Mapa de dores</h2><p class="muted small">Soma das anamneses atuais. Toque num ponto para filtrar a fila.</p></div></div>
            <div class="dm">${vista("frente", "Frente")}${vista("costas", "Costas")}</div>
            ${regioesDor.length ? `<ul class="dm-lista">${regioesDor.map(([k]) => { const d = dor[k]; return `<li><button type="button" class="dm-li ${CC.regiao === k ? "sel" : ""}" data-reg="${k}" aria-pressed="${CC.regiao === k}"><i class="${d.max >= 7 ? "bad" : "warn"}"></i><span>${d.t}</span><span class="muted small">${d.quem.join(" · ")}</span></button></li>`; }).join("")}</ul>` : `<p class="muted small">Nenhuma dor relatada nas anamneses.</p>`}
          </section>
          <section class="card" aria-labelledby="at-t">
            <div class="card-head cc-wrap"><div><h2 id="at-t">Ritmo de trabalho</h2><p class="muted small">${ativ.av} avaliações e ${ativ.an} anamneses no período</p></div>
              <div class="seg" role="radiogroup" aria-label="Período">${[3, 6, 12].map((m) => `<label><input type="radio" name="ccPer" value="${m}" ${CC.periodo === m ? "checked" : ""}><span>${m}M</span></label>`).join("")}</div></div>
            <div class="cc-leg"><span><i class="b-av"></i>Avaliações</span><span><i class="b-an"></i>Anamneses</span></div>
            ${ativ.svg}
          </section>
        </div>
      </div>

      <section class="card" style="margin-top:18px" aria-labelledby="ag-t">
        <div class="card-head"><div><h2 id="ag-t">Agenda de reavaliações</h2><p class="muted small">Cada aluno volta ${S.REAVALIAR_DIAS} dias depois da última avaliação. Toque no nome para começar.</p></div></div>
        <div class="agenda">
          <div class="ag-col atras"><h3>Atrasadas <span class="tag ${atrasadas.length + semAval.length ? "bad" : ""}">${atrasadas.length + semAval.length}</span></h3>
            <div class="ag-list">${semAval.map((t) => chipAg(t, "bad")).join("")}${atrasadas.map((t) => chipAg(t, "warn")).join("") || (semAval.length ? "" : '<p class="muted small">Nenhuma</p>')}</div></div>
          ${semanas.map((w, i) => `<div class="ag-col ${i === 0 ? "agora" : ""}"><h3>${rotSem(w, i)} ${w.itens.length ? `<span class="tag accent">${w.itens.length}</span>` : ""}</h3><div class="ag-list">${w.itens.map((t) => chipAg(t)).join("") || '<p class="muted small">Livre</p>'}</div></div>`).join("")}
        </div>
      </section>`;

    return { title: "Centro de Comando", html, mount: (root) => {
      const fila = $("#ccFila", root);
      const aplicar = () => {
        let vis = 0;
        $$(".cc-item", fila).forEach((li, i) => {
          const t = T[i]; const ok = (CC.nivel === "todos" || CC.nivel === t.nivel) && (!CC.regiao || t.dores.some((d) => d.k === CC.regiao));
          li.hidden = !ok; if (ok) vis++;
        });
        $("#ccVazio", root).hidden = vis > 0;
        const box = $("#ccRegiao", root);
        box.hidden = !CC.regiao;
        box.innerHTML = CC.regiao ? `${ic("pulse")}<span>Só quem relatou dor em <b>${esc(dor[CC.regiao].t.toLowerCase())}</b></span><button class="btn btn-sm btn-ghost" id="ccLimpa">Limpar</button>` : "";
        $$("[data-reg]", root).forEach((el) => { const s = el.dataset.reg === CC.regiao; el.classList.toggle("sel", s); el.setAttribute("aria-pressed", s); });
      };
      aplicar();
      root.addEventListener("change", (e) => {
        if (e.target.name === "ccNivel") { CC.nivel = e.target.value; aplicar(); }
        if (e.target.name === "ccPer") { CC.periodo = +e.target.value; render(); }
      });
      const escolhe = (k) => { CC.regiao = CC.regiao === k ? null : k; aplicar(); if (CC.regiao) fila.closest("section").scrollIntoView({ behavior: "smooth", block: "start" }); };
      root.addEventListener("click", (e) => {
        const r = e.target.closest("[data-reg]"); if (r) return escolhe(r.dataset.reg);
        if (e.target.closest("#ccLimpa")) { CC.regiao = null; aplicar(); }
      });
      root.addEventListener("keydown", (e) => { const r = e.target.closest && e.target.closest("g[data-reg]"); if (r && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); escolhe(r.dataset.reg); } });
    } };
  }

  /* ---------- Sessão ao vivo ----------
     Rascunho fica neste aparelho (localStorage) até salvar: recarregar a página não perde o treino.
     Ao salvar vira registro em db.sessoes e entra na carga semanal do aluno. */
  const RASC = "bodyscan.sessao.";
  const lerRasc = (id) => { try { return JSON.parse(localStorage.getItem(RASC + id)); } catch (e) { return null; } };
  const gravarRasc = (st) => { try { localStorage.setItem(RASC + st.alunoId, JSON.stringify(st)); } catch (e) {} };
  const apagarRasc = (id) => { try { localStorage.removeItem(RASC + id); } catch (e) {} };
  const relogio = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(s).padStart(2, "0"); };
  const numBR = (v) => v === null || v === undefined || v === "" ? "" : String(v).replace(".", ",");
  const lerNum = (v) => { const x = parseFloat(String(v).replace(",", ".")); return isNaN(x) ? null : x; };
  const novaSerie = (base) => ({ carga: base ? base.carga : null, reps: base ? base.reps : null, pse: null, feita: false });
  let audioCtx = null;
  function bip() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.22, 0.44].forEach((d) => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = d > 0.4 ? 1320 : 880; g.gain.setValueAtTime(0.0001, audioCtx.currentTime + d); g.gain.exponentialRampToValueAtTime(0.25, audioCtx.currentTime + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + d + 0.16); o.connect(g).connect(audioCtx.destination); o.start(audioCtx.currentTime + d); o.stop(audioCtx.currentTime + d + 0.18); });
    } catch (e) {}
    if (navigator.vibrate) navigator.vibrate([180, 80, 180]);
  }
  /* Última vez que o aluno fez o exercício: "3×12 · 40 kg (12/11)". */
  function ultimaVez(alunoId, nome) {
    const ss = S.Q.sessoesDe(alunoId);
    for (let i = ss.length - 1; i >= 0; i--) {
      const ex = (ss[i].exercicios || []).find((e) => e.nome.toLowerCase() === nome.toLowerCase());
      if (ex) { const f = ex.series.filter((x) => x.feita); if (!f.length) continue; const cmax = Math.max(...f.map((x) => +x.carga || 0)); return `${f.length}×${f[0].reps || "?"}${cmax ? " · " + numBR(cmax) + " kg" : ""} (${dataBR(ss[i].data).slice(0, 5)})`; }
    }
    return "";
  }

  function Sessao(a) {
    const hoje = hojeLocal();
    let st = lerRasc(a.id);
    const ultS = S.Q.sessoesDe(a.id).slice(-1)[0] || null;
    if (!st) st = { alunoId: a.id, data: hoje, iniciadoEm: null, rodando: false, desde: 0, acumulado: 0, exercicios: [], descanso: { fim: null, dur: 90 }, fc: [], fcRep: ultS && ultS.fcRep || null, pse: null, dor: "", obs: "" };
    const tri = S.triagem(a, hoje);
    const restr = tri.ult && tri.ult.analise && (tri.ult.analise.restricoes || "").replace(/[.\s]+$/, "");
    const saude = tri.motivos.filter((m) => m.grupo === "saude" && !(restr && m.m === "Restrição registrada"));
    const plano = S.planoCorretivo(tri.ult);
    const zf0 = S.zonasFC(a, st.fcRep);
    const nomesEx = [...new Set([...Object.values(S.EXERCICIOS).flat(), ...plano.flatMap((p) => p.ex.map((e) => e[0])), ...S.Q.sessoesDe(a.id).flatMap((s) => s.exercicios.map((e) => e.nome))])].sort((x, y) => x.localeCompare(y, "pt-BR"));
    const RCIRC = 2 * Math.PI * 52;

    const html = `
      <header class="page-head">
        <div class="person"><span class="avatar lg">${iniciais(a.nome)}</span><div><p class="eyebrow" style="margin:0 0 4px"><span class="live-dot" aria-hidden="true"></span>Sessão ao vivo</p><h1>${esc(a.nome)}</h1>
          <p class="muted small" style="margin:4px 0 0">${esc(S.OBJETIVOS[a.objetivo] || "")}${ultS ? " · último treino em " + dataBR(ultS.data) : " · primeira sessão registrada"}</p></div></div>
        <div class="btn-row"><button class="btn btn-ghost" id="lcCancel">${ic("trash")}Descartar</button><button class="btn btn-primary" id="lcFinal">${ic("check")}Finalizar treino</button></div>
      </header>
      ${saude.length || restr ? `<div class="alert lc-saude" role="note">${ic("alert")}<div><strong>Antes de começar:</strong> ${[...saude.map((m) => esc(m.m)), restr ? "Restrição: " + esc(restr) : ""].filter(Boolean).join(" · ")}.</div></div>` : ""}

      <section class="lc-console" aria-label="Painel da sessão">
        <div class="card lc-timer">
          <span class="lc-lbl">Tempo de treino</span>
          <b id="lcTempo" class="mono" role="timer" aria-live="off">00:00</b>
          <div class="btn-row"><button class="btn btn-primary" id="lcPlay">${ic("play")}<span>Iniciar</span></button></div>
        </div>
        <div class="card lc-rest">
          <div class="lc-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="lc-ring-bg"/><circle id="lcArc" cx="60" cy="60" r="52" class="lc-ring-fg" stroke-dasharray="${RCIRC.toFixed(1)}" stroke-dashoffset="${RCIRC.toFixed(1)}" transform="rotate(-90 60 60)"/></svg>
            <div class="lc-ring-c"><b id="lcDesc" class="mono" role="timer" aria-live="off">—</b><span id="lcDescLbl">descanso</span></div></div>
          <div class="lc-rest-ctl">
            <span class="lc-lbl">Descanso entre séries</span>
            <div class="seg" role="radiogroup" aria-label="Tempo de descanso">${[30, 60, 90, 120, 180].map((s) => `<label><input type="radio" name="lcDur" value="${s}" ${st.descanso.dur === s ? "checked" : ""}><span>${{ 30: "30 s", 60: "1 min", 90: "1:30", 120: "2 min", 180: "3 min" }[s]}</span></label>`).join("")}</div>
            <div class="btn-row"><button class="btn btn-sm" id="lcDescIni">Iniciar descanso</button><button class="btn btn-sm btn-ghost" id="lcMais">+15 s</button><button class="btn btn-sm btn-ghost" id="lcPula">Pular</button></div>
          </div>
        </div>
        <div class="card lc-stats" aria-live="polite">
          <div><span class="lc-lbl">Séries feitas</span><b id="lcSeries" class="mono">0</b></div>
          <div><span class="lc-lbl">Tonelagem</span><b class="mono"><span id="lcTon">0</span><small>kg</small></b></div>
          <div><span class="lc-lbl">PSE média</span><b id="lcPse" class="mono">—</b></div>
          <div><span class="lc-lbl">Repetições</span><b id="lcReps" class="mono">0</b></div>
        </div>
        <div class="card lc-fc">
          <div class="lc-fc-head"><span class="lc-lbl">Frequência cardíaca</span><span class="muted small" id="lcFcMet">${zf0 ? "FC máx. estimada " + zf0.max + " bpm" : "Informe a data de nascimento para calcular as zonas"}</span></div>
          <form id="lcFcForm" class="lc-fc-form" novalidate>
            <label class="lc-mini"><span>Agora</span><input id="lcBpm" class="lc-in mono" inputmode="numeric" placeholder="bpm" aria-label="Frequência cardíaca agora, em batimentos por minuto"></label>
            <label class="lc-mini"><span>Repouso</span><input id="lcRep" class="lc-in mono" inputmode="numeric" placeholder="bpm" value="${st.fcRep || ""}" aria-label="Frequência cardíaca de repouso"></label>
            <button class="btn btn-sm" type="submit">Registrar</button>
          </form>
          <div id="lcZona"></div>
          <p class="hint" style="margin:6px 0 0">Lançamento manual (relógio, cinta ou palpação). Nada é simulado.</p>
        </div>
      </section>

      <div class="lc-strip" id="lcStrip" aria-hidden="true"><span>${ic("pulse")}<b class="mono" id="lcStT">00:00</b></span><span class="lc-st-desc"><i></i><b class="mono" id="lcStD">—</b></span><span class="mono" id="lcStS">0 séries</span></div>

      <section aria-labelledby="ex-t" style="margin-top:18px">
        <div class="card-head"><h2 id="ex-t">Exercícios</h2><span class="muted small">Marque ✓ ao terminar a série: o descanso começa sozinho.</span></div>
        <div id="lcEx" class="lc-ex-list"></div>
        <div class="card lc-add">
          <form id="lcAddForm" class="lc-add-form" novalidate><input id="lcNovo" class="lc-in" list="lcNomes" placeholder="Nome do exercício" aria-label="Nome do exercício" maxlength="80"><datalist id="lcNomes">${nomesEx.map((x) => `<option value="${esc(x)}">`).join("")}</datalist><button class="btn btn-primary" type="submit">${ic("plus")}Adicionar</button></form>
          <div class="lc-quick">${ultS ? `<button type="button" class="btn btn-sm" id="lcRepetir">${ic("copy")}Repetir treino de ${dataBR(ultS.data).slice(0, 5)}</button>` : ""}${plano.length ? `<button type="button" class="btn btn-sm" id="lcPlano">${ic("body")}Incluir corretivos (${plano.reduce((t, p) => t + p.ex.length, 0)})</button>` : ""}</div>
        </div>
      </section>

      <section class="card lc-fim" id="lcFim" hidden aria-labelledby="fim-t">
        <div class="card-head"><div><h2 id="fim-t">Fechar a sessão</h2><p class="muted small">Pergunte ao aluno, cerca de 10 minutos após o fim: “quão intenso foi o treino como um todo?”</p></div></div>
        <div class="lc-res" id="lcRes"></div>
        <fieldset class="lc-pse"><legend>PSE da sessão (0 a 10)</legend>
          <div class="lc-pse-grid">${S.PSE.map((t, i) => `<label><input type="radio" name="lcPseS" value="${i}" ${+st.pse === i && st.pse !== null ? "checked" : ""}><span><b class="mono">${i}</b><small>${t}</small></span></label>`).join("")}</div></fieldset>
        <div class="fields" style="margin-top:14px">
          <div class="field"><label for="lcDor">Dor ou desconforto no treino</label><textarea id="lcDor" rows="2" maxlength="500" placeholder="Onde e em qual exercício">${esc(st.dor)}</textarea></div>
          <div class="field"><label for="lcObs">Observações</label><textarea id="lcObs" rows="2" maxlength="1000" placeholder="Ajustes para a próxima sessão">${esc(st.obs)}</textarea></div>
        </div>
        <div id="lcFimErr" class="field-error" role="alert"></div>
        <div class="form-actions"><button class="btn btn-ghost" id="lcVolta">${ic("back")}Voltar ao treino</button><button class="btn btn-primary" id="lcSalva">${ic("check")}Salvar sessão</button></div>
      </section>`;

    return { title: "Sessão · " + a.nome, html, mount: (root) => {
      const decorrido = () => st.acumulado + (st.rodando ? Date.now() - st.desde : 0);
      const salvarLocal = () => gravarRasc(st);
      const resumo = () => S.resumoSessao(Object.assign({}, st, { duracaoSeg: Math.round(decorrido() / 1000) }));

      function pintaEx() {
        const box = $("#lcEx", root);
        if (!st.exercicios.length) { box.innerHTML = `<div class="card empty lc-vazio">${ic("pulse")}<h2>Nenhum exercício ainda</h2><p>Adicione pelo nome abaixo${ultS ? ", repita o último treino" : ""}${plano.length ? " ou inclua os corretivos da avaliação" : ""}.</p></div>`; return; }
        box.innerHTML = st.exercicios.map((ex, i) => {
          const uv = ultimaVez(a.id, ex.nome), feitas = ex.series.filter((s) => s.feita).length;
          return `<article class="card lc-ex ${feitas && feitas === ex.series.length ? "ok" : ""}" data-ex="${i}">
            <header class="lc-ex-head"><span class="lc-ex-n mono">${String(i + 1).padStart(2, "0")}</span>
              <div class="lc-ex-t"><input class="lc-in lc-nome" data-f="nome" value="${esc(ex.nome)}" aria-label="Nome do exercício ${i + 1}" maxlength="80">${ex.nota ? `<small class="muted">${esc(ex.nota)}</small>` : ""}${uv ? `<small class="muted">Última vez: ${esc(uv)}</small>` : ""}</div>
              <span class="tag ${feitas === ex.series.length && feitas ? "good" : ""}">${feitas}/${ex.series.length}</span>
              <button class="btn btn-sm btn-ghost lc-icon" data-act="delEx" aria-label="Remover ${esc(ex.nome)}">${ic("trash")}</button></header>
            <table class="lc-tab"><thead><tr><th><abbr title="Série">#</abbr></th><th>Carga kg</th><th>Reps</th><th>PSE</th><th><span class="sr">Feita</span></th><th><span class="sr">Remover</span></th></tr></thead><tbody>
            ${ex.series.map((s, j) => `<tr class="${s.feita ? "done" : ""}" data-s="${j}"><td class="mono">${j + 1}</td>
              <td><input class="lc-in mono" data-f="carga" inputmode="decimal" value="${numBR(s.carga)}" aria-label="Carga da série ${j + 1}"></td>
              <td><input class="lc-in mono" data-f="reps" inputmode="numeric" value="${s.reps ?? ""}" aria-label="Repetições da série ${j + 1}"></td>
              <td><select class="lc-in mono" data-f="pse" aria-label="PSE da série ${j + 1}"><option value="">—</option>${Array.from({ length: 11 }, (_, k) => `<option ${+s.pse === k && s.pse !== null ? "selected" : ""}>${k}</option>`).join("")}</select></td>
              <td><button class="lc-ok" data-act="ok" aria-pressed="${!!s.feita}" aria-label="Série ${j + 1} feita">${ic("check")}</button></td>
              <td><button class="lc-x" data-act="delS" aria-label="Remover série ${j + 1}">×</button></td></tr>`).join("")}
            </tbody></table>
            <button class="btn btn-sm btn-ghost" data-act="addS">${ic("plus")}Série</button>
          </article>`;
        }).join("");
      }
      function pintaStats() {
        const r = resumo();
        $("#lcSeries", root).textContent = r.series; $("#lcTon", root).textContent = r.tonelagem.toLocaleString("pt-BR");
        $("#lcPse", root).textContent = r.pseSeries === null ? "—" : numBR(r.pseSeries); $("#lcReps", root).textContent = r.reps;
        $("#lcStS", root).textContent = r.series + (r.series === 1 ? " série" : " séries");
        if (!$("#lcFim", root).hidden) pintaRes();
      }
      function pintaRes() {
        const r = resumo(), pse = st.pse === null ? null : +st.pse, carga = pse === null ? null : Math.round(pse * r.minutos);
        $("#lcRes", root).innerHTML = [["Duração", relogio(decorrido())], ["Séries", r.series], ["Tonelagem", r.tonelagem.toLocaleString("pt-BR") + " kg"], ["Carga da sessão", carga === null ? "marque a PSE" : carga + " UA"]].map(([k, v]) => `<div><span class="lc-lbl">${k}</span><b class="mono">${v}</b></div>`).join("");
      }
      function pintaFC() {
        const zf = S.zonasFC(a, st.fcRep), box = $("#lcZona", root), ult = st.fc[st.fc.length - 1];
        $("#lcFcMet", root).textContent = zf ? `FC máx. estimada ${zf.max} bpm · ${zf.metodo}` : "Informe a data de nascimento para calcular as zonas";
        if (!zf) { box.innerHTML = ""; return; }
        const z = ult ? S.zonaFC(ult.bpm, zf) : null, lo = zf.zonas[0].min - 10, hi = zf.max + 5;
        const pos = (v) => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100));
        box.innerHTML = `<div class="lc-zona-now">${ult ? `<b class="mono">${ult.bpm}</b><span>bpm</span>${z ? `<span class="tag z${z.z.slice(1)}">${z.z} · ${z.nome}</span>` : ""}` : `<span class="muted small">Sem registro nesta sessão</span>`}${st.fc.length > 1 ? C.spark(st.fc.map((x) => x.bpm), "#22d3ee") : ""}</div>
          <div class="lc-zbar" aria-hidden="true">${zf.zonas.map((q, i) => `<span class="z${i + 1}" style="left:${pos(q.min)}%;width:${pos(q.max) - pos(q.min)}%"><em>${q.z}</em></span>`).join("")}${ult ? `<i style="left:${pos(ult.bpm)}%"></i>` : ""}</div>
          <div class="lc-zscale mono" aria-hidden="true">${zf.zonas.map((q) => `<span style="left:${pos(q.min)}%">${q.min}</span>`).join("")}</div>
          <p class="sr">${zf.zonas.map((q) => `${q.z} ${q.nome}: ${q.min} a ${q.max} bpm`).join("; ")}</p>`;
      }
      function pintaPlay() {
        const b = $("#lcPlay", root);
        b.innerHTML = st.rodando ? ic("pause") + "<span>Pausar</span>" : ic("play") + `<span>${st.iniciadoEm ? "Retomar" : "Iniciar"}</span>`;
        b.classList.toggle("btn-primary", !st.rodando);
        root.querySelector(".lc-timer").classList.toggle("on", st.rodando);
      }
      const iniciar = () => { if (st.rodando) return; if (!st.iniciadoEm) st.iniciadoEm = new Date().toISOString(); st.rodando = true; st.desde = Date.now(); pintaPlay(); salvarLocal(); };
      const pausar = () => { if (!st.rodando) return; st.acumulado += Date.now() - st.desde; st.rodando = false; pintaPlay(); salvarLocal(); };
      const descansar = (seg) => { st.descanso.fim = Date.now() + seg * 1000; st.descanso.total = seg; salvarLocal(); tick(); };

      function tick() {
        const t = relogio(decorrido());
        $("#lcTempo", root).textContent = t; $("#lcStT", root).textContent = t;
        const d = st.descanso, arc = $("#lcArc", root), strip = $("#lcStrip", root);
        if (d.fim) {
          const rest = d.fim - Date.now();
          if (rest <= 0) { d.fim = null; salvarLocal(); bip(); toast("Descanso terminou: próxima série"); root.querySelector(".lc-rest").classList.add("fim"); setTimeout(() => root.querySelector(".lc-rest") && root.querySelector(".lc-rest").classList.remove("fim"), 2400); }
          else {
            const txt = relogio(rest + 999);
            $("#lcDesc", root).textContent = txt; $("#lcStD", root).textContent = txt; $("#lcDescLbl", root).textContent = "descansando";
            arc.style.strokeDashoffset = (RCIRC * (1 - rest / ((d.total || d.dur) * 1000))).toFixed(1);
            root.querySelector(".lc-rest").classList.add("on"); strip.classList.add("desc"); return;
          }
        }
        $("#lcDesc", root).textContent = relogio(d.dur * 1000); $("#lcStD", root).textContent = "—"; $("#lcDescLbl", root).textContent = "pronto";
        arc.style.strokeDashoffset = RCIRC.toFixed(1); root.querySelector(".lc-rest").classList.remove("on"); strip.classList.remove("desc");
      }

      pintaEx(); pintaStats(); pintaFC(); pintaPlay(); tick();
      const iv = setInterval(tick, 250); cleanup.push(() => clearInterval(iv));
      // A barra fixa só aparece quando o painel principal sai da tela
      const io = new IntersectionObserver(([e]) => $("#lcStrip", root).classList.toggle("vis", !e.isIntersecting), { rootMargin: "-60px 0px 0px 0px" });
      io.observe($(".lc-console", root)); cleanup.push(() => io.disconnect());
      cleanup.push(() => { if (st.rodando || st.exercicios.length || st.iniciadoEm) salvarLocal(); });

      $("#lcPlay", root).addEventListener("click", () => st.rodando ? pausar() : iniciar());
      root.addEventListener("change", (e) => {
        if (e.target.name === "lcDur") { st.descanso.dur = +e.target.value; salvarLocal(); tick(); }
        if (e.target.name === "lcPseS") { st.pse = +e.target.value; salvarLocal(); pintaRes(); $("#lcFimErr", root).textContent = ""; }
      });
      $("#lcDescIni", root).addEventListener("click", () => { bipPrep(); descansar(st.descanso.dur); });
      $("#lcMais", root).addEventListener("click", () => { if (st.descanso.fim) { st.descanso.fim += 15000; st.descanso.total = (st.descanso.total || st.descanso.dur) + 15; salvarLocal(); tick(); } else descansar(15); });
      $("#lcPula", root).addEventListener("click", () => { st.descanso.fim = null; salvarLocal(); tick(); });
      const bipPrep = () => { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === "suspended") audioCtx.resume(); } catch (e) {} };

      // Edição da tabela: atualiza o estado sem redesenhar (não perde o foco)
      const ex = $("#lcEx", root);
      ex.addEventListener("input", (e) => {
        const card = e.target.closest("[data-ex]"); if (!card) return; const X = st.exercicios[+card.dataset.ex], f = e.target.dataset.f;
        if (f === "nome") X.nome = e.target.value.slice(0, 80);
        else { const S_ = X.series[+e.target.closest("tr").dataset.s]; S_[f] = f === "pse" ? (e.target.value === "" ? null : +e.target.value) : lerNum(e.target.value); if (f === "reps" && S_.reps !== null) S_.reps = Math.round(S_.reps); }
        salvarLocal(); pintaStats();
      });
      ex.addEventListener("change", (e) => { if (e.target.dataset.f === "pse") e.target.dispatchEvent(new Event("input", { bubbles: true })); });
      ex.addEventListener("click", (e) => {
        const b = e.target.closest("[data-act]"); if (!b) return;
        const card = b.closest("[data-ex]"), i = +card.dataset.ex, X = st.exercicios[i], tr = b.closest("tr"), j = tr ? +tr.dataset.s : -1;
        if (b.dataset.act === "ok") {
          const s = X.series[j]; s.feita = !s.feita;
          if (s.feita) { bipPrep(); iniciar(); descansar(st.descanso.dur); if (j === X.series.length - 1 && X.series.length < 8) { /* nada: o profissional adiciona se quiser */ } }
          tr.classList.toggle("done", s.feita); b.setAttribute("aria-pressed", s.feita);
          const feitas = X.series.filter((x) => x.feita).length, tag = card.querySelector(".tag");
          tag.textContent = feitas + "/" + X.series.length; tag.classList.toggle("good", feitas === X.series.length); card.classList.toggle("ok", feitas === X.series.length);
        }
        if (b.dataset.act === "addS") { X.series.push(novaSerie(X.series[X.series.length - 1])); pintaEx(); const r = $$(`[data-ex="${i}"] tr`, root).pop(); r && r.querySelector("input").focus(); }
        if (b.dataset.act === "delS") { X.series.splice(j, 1); if (!X.series.length) st.exercicios.splice(i, 1); pintaEx(); }
        if (b.dataset.act === "delEx") { st.exercicios.splice(i, 1); pintaEx(); }
        salvarLocal(); pintaStats();
      });
      const addEx = (nome, series, nota) => st.exercicios.push({ id: S.uid("ex"), nome, nota: nota || "", series: series || [novaSerie(), novaSerie(), novaSerie()] });
      $("#lcAddForm", root).addEventListener("submit", (e) => {
        e.preventDefault(); const inp = $("#lcNovo", root), nome = inp.value.trim();
        if (!nome) { inp.focus(); return; }
        // Traz a carga e as repetições da última vez como ponto de partida
        const prev = S.Q.sessoesDe(a.id).slice().reverse().flatMap((s) => s.exercicios).find((x) => x.nome.toLowerCase() === nome.toLowerCase());
        addEx(nome, prev ? prev.series.filter((s) => s.feita).map((s) => novaSerie(s)) : null);
        inp.value = ""; salvarLocal(); pintaEx(); pintaStats(); inp.focus();
      });
      const rp = $("#lcRepetir", root);
      if (rp) rp.addEventListener("click", () => { ultS.exercicios.forEach((x) => addEx(x.nome, x.series.map((s) => novaSerie(s)), x.nota)); salvarLocal(); pintaEx(); pintaStats(); rp.disabled = true; toast("Treino de " + dataBR(ultS.data) + " copiado"); });
      const pl = $("#lcPlano", root);
      if (pl) pl.addEventListener("click", () => { plano.forEach((p) => p.ex.forEach(([nome, dose]) => { if (!st.exercicios.some((x) => x.nome.toLowerCase() === nome.toLowerCase())) addEx(nome, [novaSerie(), novaSerie()], p.t + " · " + dose); })); salvarLocal(); pintaEx(); pintaStats(); pl.disabled = true; toast("Corretivos incluídos"); });

      $("#lcFcForm", root).addEventListener("submit", (e) => {
        e.preventDefault();
        const rep = lerNum($("#lcRep", root).value), bpm = lerNum($("#lcBpm", root).value);
        st.fcRep = rep && rep >= 30 && rep <= 120 ? Math.round(rep) : null;
        if ($("#lcBpm", root).value.trim()) {
          if (!bpm || bpm < 35 || bpm > 230) { toast("Frequência fora da faixa (35 a 230 bpm)"); $("#lcBpm", root).select(); return; }
          st.fc.push({ t: new Date().toISOString(), bpm: Math.round(bpm) }); $("#lcBpm", root).value = "";
        }
        salvarLocal(); pintaFC();
      });

      $("#lcCancel", root).addEventListener("click", () => {
        if ((st.iniciadoEm || st.exercicios.length) && !confirm("Descartar este treino? O que foi lançado será apagado.")) return;
        st = { alunoId: a.id, exercicios: [] }; apagarRasc(a.id); location.hash = "#/aluno/" + a.id + "/treinos";
      });
      const fim = $("#lcFim", root);
      $("#lcFinal", root).addEventListener("click", () => { pausar(); st.descanso.fim = null; fim.hidden = false; pintaRes(); fim.scrollIntoView({ behavior: "smooth", block: "start" }); salvarLocal(); });
      $("#lcVolta", root).addEventListener("click", () => { fim.hidden = true; window.scrollTo({ top: 0, behavior: "smooth" }); });
      $("#lcDor", root).addEventListener("input", (e) => { st.dor = e.target.value; salvarLocal(); });
      $("#lcObs", root).addEventListener("input", (e) => { st.obs = e.target.value; salvarLocal(); });
      $("#lcSalva", root).addEventListener("click", () => {
        const err = $("#lcFimErr", root), r = resumo();
        if (!r.series) { err.textContent = "Marque pelo menos uma série como feita."; return; }
        if (st.pse === null || st.pse === undefined) { err.textContent = "Marque a PSE da sessão."; $("input[name=lcPseS]", root).focus(); return; }
        if (decorrido() < 60000) { err.textContent = "O cronômetro marcou menos de 1 minuto. Inicie o tempo de treino ou confira."; return; }
        const limpos = st.exercicios.filter((x) => x.nome.trim()).map((x) => ({ id: x.id, nome: x.nome.trim(), nota: x.nota || "", series: x.series.map((s) => ({ carga: s.carga, reps: s.reps, pse: s.pse, feita: !!s.feita })) }));
        const salvo = S.upsert("sessoes", { alunoId: a.id, data: st.data || hojeLocal(), inicio: st.iniciadoEm, duracaoSeg: Math.round(decorrido() / 1000), exercicios: limpos, pse: +st.pse, dor: st.dor.trim(), obs: st.obs.trim(), fc: st.fc, fcRep: st.fcRep, responsavel: S.db.profissional.nome || "Profissional", status: "concluida" }, "Sessão", a.nome);
        const rr = S.resumoSessao(salvo);
        apagarRasc(a.id); st = { alunoId: a.id, exercicios: [] };
        toast(`Sessão salva: ${rr.tonelagem.toLocaleString("pt-BR")} kg e ${rr.carga} UA`);
        location.hash = "#/aluno/" + a.id + "/treinos";
      });
    } };
  }

  /* Aba Treinos da ficha: carga semanal, razão aguda:crônica e histórico de sessões. */
  function TreinosFicha(a, head) {
    const ss = S.Q.sessoesDe(a.id).slice().reverse(), ct = S.cargaTreino(a.id, hojeLocal()), rasc = lerRasc(a.id);
    const andamento = rasc && (rasc.iniciadoEm || (rasc.exercicios || []).length);
    if (!ss.length) return { title: a.nome, html: head + `<div class="card empty">${ic("pulse")}<h2>Nenhuma sessão registrada</h2><p>Na sessão ao vivo você marca séries, carga, repetições e PSE. A carga semanal aparece aqui.</p><a class="btn btn-primary" href="#/aluno/${a.id}/sessao">${ic("play")}${andamento ? "Continuar sessão" : "Iniciar sessão"}</a></div>` };
    const sem = ct.semanas, max = Math.max(1, ...sem.map((w) => w.carga));
    const W = 520, H = 200, pb = 26, pt = 20, bw = W / sem.length;
    const y = (v) => pt + (1 - v / max) * (H - pt - pb);
    const barras = sem.map((w, i) => { const b = bw * 0.5, x = i * bw + (bw - b) / 2, ult = i === sem.length - 1;
      return `<rect x="${x}" y="${y(w.carga)}" width="${b}" height="${Math.max(0, H - pb - y(w.carga))}" rx="4" class="${ult ? "b-now" : "b-av"}"/>${w.carga ? `<text class="lbl" x="${x + b / 2}" y="${y(w.carga) - 6}" text-anchor="middle">${w.carga}</text>` : ""}<text x="${x + b / 2}" y="${H - 8}" text-anchor="middle">${ult ? "esta" : dataBR(w.ini).slice(0, 5)}</text>`; }).join("");
    const crLine = ct.cronica ? `<line x1="0" x2="${W}" y1="${y(ct.cronica)}" y2="${y(ct.cronica)}" class="cr-line"/><text x="4" y="${y(ct.cronica) - 6}" text-anchor="start" class="cr-t">média do mês ${ct.cronica}</text>` : "";
    const semAtual = sem[sem.length - 1];
    const acwrTxt = ct.acwr === null ? "Precisa de 3 semanas de registro" : ct.acwr > 1.5 ? "Subiu rápido: risco maior de sobrecarga" : ct.acwr > 1.3 ? "Acima do ideal" : ct.acwr < 0.8 ? "Abaixo do habitual" : "Faixa segura (0,8 a 1,3)";
    return { title: a.nome, html: head + `
      ${andamento ? `<div class="alert" style="margin-bottom:18px">${ic("pulse")}<div>Há uma sessão em andamento neste aparelho. <a href="#/aluno/${a.id}/sessao">Continuar</a></div></div>` : ""}
      <section class="grid g-4" aria-label="Indicadores de treino">
        <div class="card kpi"><div class="kpi-label">Sessões em 28 dias</div><div class="kpi-value">${ct.total28}</div><div class="kpi-foot">${ss.length} no total</div></div>
        <div class="card kpi"><div class="kpi-label">Carga da semana</div><div class="kpi-value">${semAtual.carga}<small>UA</small></div><div class="kpi-foot">${semAtual.sessoes} ${semAtual.sessoes === 1 ? "sessão" : "sessões"} · PSE × minutos</div></div>
        <div class="card kpi"><div class="kpi-label">Aguda : crônica</div><div class="kpi-value" style="color:${ct.nivel ? `var(--${ct.nivel})` : "inherit"}">${ct.acwr === null ? "—" : numBR(ct.acwr)}</div><div class="kpi-foot">${acwrTxt}</div></div>
        <div class="card kpi"><div class="kpi-label">Tonelagem da semana</div><div class="kpi-value">${(semAtual.ton / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}<small>t</small></div><div class="kpi-foot">soma de carga × repetições</div></div>
      </section>
      <div class="grid g-main" style="margin-top:18px">
        <section class="card" aria-labelledby="cs-t"><div class="card-head"><div><h2 id="cs-t">Carga semanal</h2><p class="muted small">Unidades arbitrárias (PSE da sessão × minutos). Semanas de 7 dias até hoje.</p></div></div>
          <svg class="chart cc-bars tr-bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="Carga das últimas 8 semanas: ${sem.map((w) => w.carga).join(", ")}"><line class="gridline" x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}"/>${crLine}${barras}</svg></section>
        <section class="card" aria-labelledby="ls-t"><div class="card-head"><h2 id="ls-t">Última sessão</h2><span class="tag">${dataBR(ss[0].data)}</span></div>
          ${(() => { const r = S.resumoSessao(ss[0]); return `<div class="lc-res lc-res-2">${[["Duração", r.minutos + " min"], ["Séries", r.series], ["Tonelagem", r.tonelagem.toLocaleString("pt-BR") + " kg"], ["PSE da sessão", ss[0].pse + "<small> " + S.PSE[ss[0].pse].toLowerCase() + "</small>"]].map(([k, v]) => `<div><span class="lc-lbl">${k}</span><b class="mono">${v}</b></div>`).join("")}</div>${ss[0].dor ? `<div class="alert" style="margin-top:12px">${ic("alert")}<div>Dor no treino: ${esc(ss[0].dor)}</div></div>` : ""}${ss[0].obs ? `<p class="small muted" style="margin:12px 0 0">${esc(ss[0].obs)}</p>` : ""}`; })()}
        </section>
      </div>
      <section class="card" style="margin-top:18px" aria-labelledby="hs-t"><div class="card-head"><h2 id="hs-t">Histórico</h2><a class="btn btn-sm btn-primary" href="#/aluno/${a.id}/sessao">${ic("play")}${andamento ? "Continuar sessão" : "Nova sessão"}</a></div>
        <ol class="tr-list">${ss.map((s) => { const r = S.resumoSessao(s); return `<li><details><summary><span class="mono">${dataBR(s.data)}</span><span>${s.exercicios.length} exercícios · ${r.series} séries</span><span class="mono">${r.minutos} min</span><span class="mono">${r.tonelagem.toLocaleString("pt-BR")} kg</span><span class="tag ${s.pse >= 8 ? "bad" : s.pse >= 6 ? "warn" : ""}">PSE ${s.pse}</span><span class="mono tr-ua">${r.carga ?? "—"} UA</span></summary>
          <ul class="tr-ex">${s.exercicios.map((x) => { const f = x.series.filter((q) => q.feita); return `<li><b>${esc(x.nome)}</b><span class="muted small">${f.map((q) => `${q.carga ? numBR(q.carga) + "×" : ""}${q.reps ?? "?"}`).join(" · ") || "nenhuma série feita"}</span></li>`; }).join("")}</ul>
          ${s.dor ? `<p class="small" style="color:var(--warn);margin:8px 0 0">Dor: ${esc(s.dor)}</p>` : ""}</details></li>`; }).join("")}</ol>
      </section>` };
  }

  /* ---------- Análises de evolução (ficha e relatório usam as mesmas peças) ---------- */
  const CORES_APP = { magra: "#22d3ee", gorda: "#ffb547", linha: "#22d3ee", proj: "#c6ff3d", div: { good: "#34d399", bad: "#ff5f5f", neutral: "#22d3ee", flat: "#7d8791" } };
  const CORES_REL = { w: 380, magra: "#0e7490", gorda: "#d08a1c", linha: "#0e7490", proj: "#4d7c0f", div: { good: "#16a34a", bad: "#dc2626", neutral: "#0e7490", flat: "#9aa5b1" } };
  function graficoComp(an, cores) {
    const it = an.avs.map((av, i) => ({ d: av.data, m: an.ms[i] })).filter((x) => x.m.massaGorda && x.m.massaMagra && x.m.gordura).slice(-6)
      .map((x) => ({ d: x.d, magra: x.m.peso.v - x.m.massaGorda.v, gorda: x.m.massaGorda.v, pct: x.m.gordura.v }));
    return it.length ? C.composicao(it, { magra: cores.magra, gorda: cores.gorda, w: cores.w || 560 }) : "";
  }
  function graficoPer(a, an, cores) {
    const p = an.ms[0], u = an.ms[an.ms.length - 1];
    const it = S.PERIMETROS.filter(([k]) => p[k] && u[k]).map(([k, t]) => { const v = +(u[k].v - p[k].v).toFixed(1); const c = S.classe(k, a.objetivo, v); return { t, v, cls: c === "flat" ? "flat" : c }; });
    return it.length ? C.divergente(it, { cores: cores.div, label: "Variação dos perímetros em cm" }) : "";
  }
  function graficoTend(an, cores) {
    const pts = an.avs.map((av, i) => ({ d: av.data, v: an.ms[i].gordura ? an.ms[i].gordura.v : null }));
    return pts.filter((p) => p.v !== null).length >= 2 ? C.projetada(pts, an.projecao ? { d: an.projecao.data, v: an.projecao.v } : null, { color: cores.linha, proj: cores.proj, unit: "%", label: "Gordura corporal com tendência", w: cores.w || 560, h: cores.w ? 230 : 220 }) : "";
  }
  function tabelaTrechos(a, an) {
    if (!an.trechos.length) return "";
    const cel = (k, v, un) => v === null || v === undefined ? `<td class="num">—</td>` : `<td class="num cell ${S.classe(k, a.objetivo, v) === "flat" ? "" : S.classe(k, a.objetivo, v)}">${v > 0 ? "+" : v < 0 ? "−" : ""}${fmt(Math.abs(v))}${un}</td>`;
    return `<div class="table-wrap"><table class="cmp trechos"><thead><tr><th>Período</th><th class="num">Treinos</th><th class="num">Por semana</th><th class="num">Carga/sem.</th><th class="num">Peso</th><th class="num">Gordura</th><th class="num">Massa magra</th><th class="num">Cintura</th></tr></thead><tbody>
      ${an.trechos.slice().reverse().map((t) => `<tr><td class="mono tr-per">${dataBR(t.de).slice(0, 5)} → ${dataBR(t.ate).slice(0, 5)}<small class="muted">${t.dias} dias</small></td><td class="num mono">${t.sessoes || "—"}</td><td class="num mono">${t.sessoes ? fmt(t.porSemana) : "—"}</td><td class="num mono">${t.cargaSem ?? "—"}</td>${cel("peso", t.d.peso, " kg")}${cel("massaGorda", t.d.massaGorda, " kg")}${cel("massaMagra", t.d.massaMagra, " kg")}${cel("cintura", t.d.cintura, " cm")}</tr>`).join("")}</tbody></table></div>`;
  }

  function EvolucaoFicha(a, head) {
    const an = S.analise(a);
    if (!an) return { title: a.nome, html: head + `<div class="card empty">${ic("pulse")}<h2>Sem avaliações concluídas</h2><p>As análises aparecem depois da primeira avaliação.</p><a class="btn btn-primary" href="#/aluno/${a.id}/avaliar">Iniciar avaliação</a></div>` };
    const r = an.ritmo;
    const kp = [["peso", "Peso", "kg"], ["massaGorda", "Massa gorda", "kg"], ["massaMagra", "Massa magra", "kg"], ["cintura", "Cintura", "cm"]].filter(([k]) => r[k]);
    const n2 = an.avs.length > 1;
    return { title: a.nome, html: head + `
      <section class="card ev-resumo" aria-labelledby="evr-t"><div class="card-head"><div><h2 id="evr-t">Em resumo</h2><p class="muted small">${an.avs.length} ${an.avs.length === 1 ? "avaliação" : "avaliações"} · ${dataBR(an.avs[0].data)} a ${dataBR(an.avs[an.avs.length - 1].data)}</p></div>
        <button class="btn btn-sm" id="evCopia">${ic("copy")}Copiar resumo</button></div>
        <ul class="ev-frases">${an.frases.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>
      ${n2 ? `<section class="grid g-4" style="margin-top:18px" aria-label="Ritmo de mudança">${kp.map(([k, t, un]) => { const x = r[k], c = Math.abs(x.total) < 0.3 ? "flat" : S.classe(k, a.objetivo, x.total); return `<div class="card kpi"><div class="kpi-label">${t}</div><div class="kpi-value" style="color:${c === "good" ? "var(--good)" : c === "bad" ? "var(--bad)" : "inherit"}">${x.total > 0 ? "+" : x.total < 0 ? "−" : ""}${fmt(Math.abs(x.total))}<small>${un}</small></div><div class="kpi-foot">${x.mes === null ? "" : (x.mes > 0 ? "+" : x.mes < 0 ? "−" : "") + fmt(Math.abs(x.mes), 2) + " " + un + " por mês"} · ${fmt(x.de)} → ${fmt(x.ate)}</div></div>`; }).join("")}</section>` : ""}
      <div class="grid g-2" style="margin-top:18px">
        <section class="card" aria-labelledby="evc-t"><div class="card-head"><div><h2 id="evc-t">Composição corporal</h2><p class="muted small">Peso dividido em massa magra e gordura, em kg</p></div></div>
          <div class="cc-leg"><span><i style="background:${CORES_APP.magra}"></i>Massa magra</span><span><i style="background:${CORES_APP.gorda}"></i>Massa gorda</span></div>
          ${graficoComp(an, CORES_APP) || `<p class="muted small">Precisa de peso e gordura medidos.</p>`}</section>
        <section class="card" aria-labelledby="evt-t"><div class="card-head"><div><h2 id="evt-t">Gordura corporal e tendência</h2><p class="muted small">${an.projecao ? `Reta pelos últimos ${an.projecao.pontos} pontos: ${an.projecao.porMes > 0 ? "+" : "−"}${fmt(Math.abs(an.projecao.porMes), 2)} p.p. por mês. É uma tendência, não uma promessa.` : "A tendência aparece com 3 avaliações ou mais."}</p></div></div>
          ${graficoTend(an, CORES_APP) || `<p class="muted small">Precisa de duas avaliações com gordura.</p>`}</section>
      </div>
      ${n2 ? `<div class="stack" style="margin-top:18px">
        <section class="card" aria-labelledby="evp-t"><div class="card-head"><div><h2 id="evp-t">O que aconteceu entre as avaliações</h2><p class="muted small">Treinos registrados na Sessão ao vivo e as mudanças de cada período. Verde é a direção do objetivo.</p></div></div>${tabelaTrechos(a, an)}</section>
        <section class="card" aria-labelledby="evm-t"><div class="card-head"><div><h2 id="evm-t">Perímetros</h2><p class="muted small">Variação da primeira à última avaliação, em cm. Verde é a direção do objetivo; azul só informa.</p></div></div><div class="ev-div">${graficoPer(a, an, CORES_APP)}</div></section>
      </div>` : ""}`,
      mount: (root) => { const b = $("#evCopia", root); if (b) b.addEventListener("click", async () => { const t = `${a.nome}\n` + an.frases.join("\n"); try { await navigator.clipboard.writeText(t); toast("Resumo copiado"); } catch (e) { prompt("Copie o resumo:", t); } }); } };
  }

  /* ---------- Comparar por período (até 4 meses) ----------
     Escolhe a avaliação final e uma janela de 1 a 4 meses para trás; compara todas as
     avaliações concluídas dentro dela, da primeira à última. */
  const CMP_KPIS = [["peso", "Peso"], ["gordura", "Gordura corporal"], ["massaGorda", "Massa gorda"], ["massaMagra", "Massa magra"], ["cintura", "Cintura"], ["abdomen", "Abdômen"], ["quadril", "Quadril"], ["imc", "IMC"]];
  function menosMeses(iso, n) {
    const [y, m, d] = iso.split("-").map(Number);
    const alvo = new Date(Date.UTC(y, m - 1 - n, 1));
    const fim = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
    alvo.setUTCDate(Math.min(d, fim));
    return alvo.toISOString().slice(0, 10);
  }
  function comparacaoPeriodo(a, avs, ateId, meses) {
    const fim = avs.find((x) => x.id === ateId) || avs[avs.length - 1];
    const ini = menosMeses(fim.data, meses);
    const janela = avs.filter((x) => x.data >= ini && x.data <= fim.data);
    const antes = avs.filter((x) => x.data < ini).pop() || null;
    const ms = janela.map((x) => S.metricas(x, a));
    const m0 = ms[0], m1 = ms[ms.length - 1];
    const dias = janela.length > 1 ? diasEntre(janela[0].data, fim.data) : 0;
    const linhas = [], placar = { good: 0, bad: 0, neutral: 0, flat: 0 };
    for (const [, keys] of S.GRUPOS) for (const k of keys) {
      if (!(m0[k] && m1[k]) || janela.length < 2) continue;
      const d = +(m1[k].v - m0[k].v).toFixed(3);
      const c = Math.abs(d) < (k === "rcq" || k === "rce" ? 0.005 : 0.05) ? "flat" : S.classe(k, a.objetivo, d);
      placar[c]++; linhas.push({ k, de: m0[k].v, ate: m1[k].v, d, c, mes: dias >= 14 ? d / (dias / 30.44) : null });
    }
    return { fim, ini, janela, antes, ms, dias, linhas, placar, meses };
  }
  function frasesPeriodo(a, r) {
    const L = Object.fromEntries(r.linhas.map((x) => [x.k, x]));
    const verbo = (x, sobe, desce) => x.d > 0 ? sobe : desce;
    const f = [`Período de ${r.dias} dias (${dataBR(r.janela[0].data)} a ${dataBR(r.fim.data)}), com ${r.janela.length} avaliações.`];
    const p = (k, nome, un, dec = 1) => { const x = L[k]; if (!x || x.c === "flat") return; f.push(`${nome} ${verbo(x, "subiu", "caiu")} ${fmt(Math.abs(x.d), dec)} ${un} (${fmt(x.de, dec)} → ${fmt(x.ate, dec)})${x.mes !== null ? `, ritmo de ${fmt(Math.abs(x.mes), 2)} ${un} por mês` : ""}.`); };
    p("peso", "O peso", "kg"); p("gordura", "A gordura corporal", "pontos percentuais"); p("massaGorda", "A massa gorda", "kg"); p("massaMagra", "A massa magra", "kg"); p("cintura", "A cintura", "cm");
    const mg = L.massaGorda, mm = L.massaMagra;
    if (mg && mm && mg.d < -0.2 && mm.d >= -0.2) f.push("A perda veio de gordura e a massa magra foi preservada.");
    else if (mg && mm && mm.d > 0.2 && mg.d <= 0.2) f.push("Houve ganho de massa magra sem aumento de gordura.");
    const t = r.placar.good + r.placar.bad;
    if (t) f.push(`Na direção do objetivo (${S.OBJETIVOS[a.objetivo].toLowerCase()}), ${r.placar.good} de ${t} indicadores melhoraram e ${r.placar.bad} pioraram.`);
    return f;
  }
  function ComparaPeriodo(a, head) {
    const avs = S.Q.avaliacoesDe(a.id).filter((x) => x.status === "concluida");
    if (avs.length < 2) return { title: a.nome, html: head + `<div class="card empty">${ic("pulse")}<h2>${avs.length ? "Só uma avaliação até agora" : "Sem avaliações concluídas"}</h2><p>A comparação por período precisa de pelo menos duas avaliações.</p><a class="btn btn-primary" href="#/aluno/${a.id}/avaliar">${avs.length ? "Fazer a reavaliação" : "Iniciar avaliação"}</a></div>` };
    const pref = (() => { try { return JSON.parse(localStorage.getItem("bodyscan.cmp.meses")) || 4; } catch (e) { return 4; } })();
    const st = { ate: avs[avs.length - 1].id, meses: Math.min(4, Math.max(1, +pref || 4)), serie: "peso" };
    const corpo = (r) => {
      if (r.janela.length < 2) return `<div class="card empty">${ic("pulse")}<h2>Só ${r.janela.length} avaliação neste período</h2><p>Entre ${dataBR(r.ini)} e ${dataBR(r.fim.data)} há apenas a avaliação de ${dataBR(r.fim.data)}.${r.antes ? ` A anterior foi em ${dataBR(r.antes.data)}, ${fmt(diasEntre(r.antes.data, r.fim.data) / 30.44, 1)} meses antes. Aumente o período${r.meses < 4 ? "" : " ou escolha outra data final"}.` : ""}</p></div>`;
      const L = Object.fromEntries(r.linhas.map((x) => [x.k, x]));
      const kp = CMP_KPIS.filter(([k]) => L[k]).slice(0, 8);
      const series = SERIES.concat([["massaGorda", "Massa gorda", "#ff5f5f"], ["abdomen", "Abdômen", "#22d3ee"]]).filter(([k]) => r.ms.filter((m) => m[k]).length > 1);
      if (!series.some(([k]) => k === st.serie) && series.length) st.serie = series[0][0];
      const cor = (c) => c === "good" ? "var(--good)" : c === "bad" ? "var(--bad)" : "inherit";
      const sinal = (d) => d > 0 ? "+" : d < 0 ? "−" : "±";
      return `
        <section class="card ev-resumo" aria-labelledby="cpr-t"><div class="card-head"><div><h2 id="cpr-t">Em resumo</h2><p class="muted small">${r.janela.length} avaliações em ${r.dias} dias · ${dataBR(r.janela[0].data)} a ${dataBR(r.fim.data)}</p></div>
          <div class="btn-row"><span class="tag good"><span class="dot"></span>${r.placar.good} melhoraram</span><span class="tag bad"><span class="dot"></span>${r.placar.bad} pioraram</span>${r.placar.neutral ? `<span class="tag"><span class="dot"></span>${r.placar.neutral} neutros</span>` : ""}<button class="btn btn-sm" id="cpCopia">${ic("copy")}Copiar resumo</button></div></div>
          <ul class="ev-frases">${frasesPeriodo(a, r).map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>
        ${kp.length ? `<section class="grid g-4" style="margin-top:18px" aria-label="Primeira e última avaliação do período">${kp.map(([k, t]) => { const x = L[k], un = S.ROTULOS[k][1], dc = decs(k); return `<div class="card kpi"><div class="kpi-label">${t}</div><div class="kpi-value" style="color:${cor(x.c)}">${sinal(x.d)}${fmt(Math.abs(x.d), dc)}<small>${k === "gordura" ? "p.p." : un}</small></div><div class="kpi-foot">${fmt(x.de, dc)} → ${fmt(x.ate, dc)}${x.mes !== null && k !== "imc" ? ` · ${sinal(x.mes)}${fmt(Math.abs(x.mes), 2)}/mês` : ""}</div></div>`; }).join("")}</section>` : ""}
        ${series.length ? `<section class="card" style="margin-top:18px" aria-labelledby="cpg-t"><div class="card-head"><h2 id="cpg-t">Evolução no período</h2>
          <div class="seg chart-tabs" role="radiogroup" aria-label="Indicador do gráfico">${series.map(([k, t]) => `<label><input type="radio" name="cpserie" value="${k}" ${k === st.serie ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></div><div id="cpGraf"></div></section>` : ""}
        <section class="card" style="margin-top:18px" aria-labelledby="cpt-t"><div class="card-head"><div><h2 id="cpt-t">Avaliação por avaliação</h2><p class="muted small">Cada célula compara com a coluna anterior; a última coluna é a variação do período. Cores seguem o objetivo: ${esc(S.OBJETIVOS[a.objetivo]).toLowerCase()}.</p></div>
          <div class="legend"><span><i style="background:var(--good)"></i>Melhorou</span><span><i style="background:var(--bad)"></i>Piorou</span><span><i style="background:var(--ice)"></i>Neutro</span></div></div>
          ${tabelaComparativa(a, r.janela, { max: r.janela.length })}</section>`;
    };
    return { title: a.nome, html: head + `
      <section class="card cmp-ctrl" aria-labelledby="cpc-t"><div class="card-head" style="margin-bottom:0"><div><h2 id="cpc-t">Comparar evolução</h2><p class="muted small">Escolha a avaliação final e quantos meses voltar (até 4). Entram todas as avaliações concluídas desse período.</p></div>
        <div class="btn-row" style="align-items:flex-end">
          <div class="field" style="margin:0"><span class="label" id="l-cpm">Período</span><div class="seg seg-sm" role="radiogroup" aria-labelledby="l-cpm">${[1, 2, 3, 4].map((n) => `<label><input type="radio" name="cpmeses" value="${n}" ${n === st.meses ? "checked" : ""}><span>${n} ${n === 1 ? "mês" : "meses"}</span></label>`).join("")}</div></div>
          <div class="field" style="margin:0"><label for="cpAte">Até a avaliação de</label><select id="cpAte">${avs.slice().reverse().map((x, i) => `<option value="${x.id}">${dataBR(x.data)}${i ? "" : " · atual"}</option>`).join("")}</select></div>
        </div></div></section>
      <div id="cpCorpo" style="margin-top:18px"></div>`,
      mount: (root) => {
        const alvo = $("#cpCorpo", root);
        let r;
        const desenhaGraf = () => {
          const g = $("#cpGraf", root); if (!g) return;
          const s = SERIES.concat([["massaGorda", "Massa gorda", "#ff5f5f"], ["abdomen", "Abdômen", "#22d3ee"]]).find((x) => x[0] === st.serie);
          g.innerHTML = C.line(r.janela.map((av, i) => ({ d: av.data, v: (r.ms[i][st.serie] || {}).v ?? null })), { color: s[2], unit: S.ROTULOS[st.serie][1], dec: decs(st.serie), label: "Evolução de " + s[1] + " no período", w: Math.max(320, Math.min(1100, g.clientWidth || 900)), h: g.clientWidth < 600 ? 220 : 260 });
        };
        const render = () => {
          r = comparacaoPeriodo(a, avs, st.ate, st.meses);
          alvo.innerHTML = corpo(r);
          desenhaGraf();
          $$('input[name="cpserie"]', alvo).forEach((x) => x.addEventListener("change", () => { st.serie = x.value; desenhaGraf(); }));
          const b = $("#cpCopia", alvo);
          if (b) b.addEventListener("click", async () => { const t = `${a.nome} · evolução de ${dataBR(r.janela[0].data)} a ${dataBR(r.fim.data)}\n` + frasesPeriodo(a, r).join("\n"); try { await navigator.clipboard.writeText(t); toast("Resumo copiado"); } catch (e) { prompt("Copie o resumo:", t); } });
        };
        $$('input[name="cpmeses"]', root).forEach((x) => x.addEventListener("change", () => { st.meses = +x.value; try { localStorage.setItem("bodyscan.cmp.meses", st.meses); } catch (e) {} render(); }));
        $("#cpAte", root).addEventListener("change", (e) => { st.ate = e.target.value; render(); });
        render();
      } };
  }

  /* ---------- Alunos ---------- */
  function Alunos() {
    const rows = (q) => S.db.alunos.filter((a) => !q || a.nome.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.nome.localeCompare(b.nome)).map((a) => {
      const avs = S.Q.avaliacoesDe(a.id); const ult = avs[avs.length - 1]; const m = ult ? S.metricas(ult, a) : {};
      const pen = avs[avs.length - 2] ? S.metricas(avs[avs.length - 2], a) : null;
      const d = (k) => pen && m[k] && pen[k] ? deltaChip(k, a.objetivo, +(m[k].v - pen[k].v).toFixed(2)) : "";
      return `<tr class="row-link" data-href="#/aluno/${a.id}">
        <td><a class="person" href="#/aluno/${a.id}" style="text-decoration:none"><span class="avatar">${iniciais(a.nome)}</span><span><div class="person-name">${esc(a.nome)}${profTag(a)}</div><div class="person-sub">${S.idade(a.nasc) ?? "—"} anos · ${a.modalidade || "Presencial"}</div></span></a></td>
        <td><span class="tag accent">${esc(S.OBJETIVOS[a.objetivo] || "—")}</span></td>
        <td class="mono">${ult ? dataBR(ult.data) : "—"}</td>
        <td class="num mono">${m.peso ? fmt(m.peso.v) : "—"} ${d("peso")}</td>
        <td class="num mono">${m.gordura ? fmt(m.gordura.v) + "%" : "—"} ${d("gordura")}</td>
        <td class="num mono">${avs.length}</td></tr>`;
    }).join("");
    return { title: "Alunos", html: `
      <header class="page-head"><div><p class="eyebrow">Cadastro</p><h1>Alunos</h1><p class="lead">${S.db.alunos.length} alunos cadastrados. Variações coloridas comparam a última avaliação com a anterior, conforme o objetivo de cada aluno.</p></div>
      <div class="btn-row"><a class="btn btn-primary" href="#/alunos/novo">${ic("plus")}Novo aluno</a></div></header>
      <div class="card">
        <div class="card-head"><label class="search" for="busca"><span class="skip">Buscar aluno</span>${ic("search")}<input type="search" id="busca" placeholder="Buscar por nome" autocomplete="off"></label>
        <div class="legend"><span><i style="background:var(--good)"></i>Melhorou</span><span><i style="background:var(--bad)"></i>Piorou</span><span><i style="background:var(--ice)"></i>Variação neutra</span></div></div>
        ${S.db.alunos.length ? `<div class="table-wrap"><table><thead><tr><th>Aluno</th><th>Objetivo</th><th>Última avaliação</th><th class="num">Peso (kg)</th><th class="num">Gordura</th><th class="num">Avaliações</th></tr></thead><tbody id="tb">${rows("")}</tbody></table></div>`
          : `<div class="empty">${ic("alunos")}<h2>Nenhum aluno ainda</h2><p>Cadastre o primeiro aluno para começar.</p><a class="btn btn-primary" href="#/alunos/novo">${ic("plus")}Cadastrar aluno</a></div>`}
      </div>`,
      mount: (root) => {
        const bind = () => $$("tr[data-href]", root).forEach((tr) => tr.addEventListener("click", (e) => { if (!e.target.closest("a")) location.hash = tr.dataset.href; }));
        bind(); const b = $("#busca", root); if (b) b.addEventListener("input", () => { $("#tb").innerHTML = rows(b.value); bind(); });
      } };
  }

  /* ---------- Formulário de aluno ---------- */
  function AlunoForm(a) {
    const x = a || { sexo: "F", objetivo: "emagrecimento", modalidade: "Presencial", status: "ativo", consentimentos: {} };
    const c = x.consentimentos || {};
    return { title: a ? "Editar aluno" : "Novo aluno", html: `
      <header class="page-head"><div><p class="eyebrow">Etapa 1 · Cadastro</p><h1>${a ? "Editar cadastro" : "Novo aluno"}</h1><p class="lead">Identificação, objetivo e consentimentos. Sem os consentimentos de dados e de imagem, o sistema não salva fotos do aluno.</p></div></header>
      <form class="card" id="f" novalidate>
        <section class="form-section"><header><h2>Identificação</h2></header>
          <div class="fields">
            <div class="field span-2"><label for="nome">Nome completo</label><input type="text" id="nome" name="nome" required maxlength="120" value="${esc(x.nome)}" autocomplete="name" aria-describedby="e-nome"><span class="field-error" id="e-nome"></span></div>
            <div class="field"><label for="nasc">Data de nascimento</label><input type="date" id="nasc" name="nasc" required max="${S.today()}" value="${esc(x.nasc)}" aria-describedby="e-nasc"><span class="field-error" id="e-nasc"></span></div>
            <div class="field"><span class="label" id="l-sexo">Sexo biológico</span><div class="seg" role="radiogroup" aria-labelledby="l-sexo">
              <label><input type="radio" name="sexo" value="F" ${x.sexo === "F" ? "checked" : ""}><span>Feminino</span></label>
              <label><input type="radio" name="sexo" value="M" ${x.sexo === "M" ? "checked" : ""}><span>Masculino</span></label></div><span class="hint">Usado nas fórmulas de composição corporal.</span></div>
            <div class="field"><label for="email">E-mail</label><input type="email" id="email" name="email" value="${esc(x.email)}" autocomplete="email" aria-describedby="e-email"><span class="field-error" id="e-email"></span></div>
            <div class="field"><label for="telefone">Telefone</label><input type="tel" id="telefone" name="telefone" inputmode="tel" placeholder="(11) 98765-4321" value="${esc(x.telefone)}" autocomplete="tel" aria-describedby="e-tel"><span class="hint">Com DDD. Usado para enviar o link da anamnese pelo WhatsApp.</span><span class="field-error" id="e-tel"></span></div>
            <div class="field"><label for="modalidade">Atendimento</label><select id="modalidade" name="modalidade">${["Presencial", "Online", "Híbrido"].map((o) => `<option ${x.modalidade === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
            <div class="field"><label for="status">Situação</label><select id="status" name="status"><option value="ativo" ${x.status !== "inativo" ? "selected" : ""}>Ativo</option><option value="inativo" ${x.status === "inativo" ? "selected" : ""}>Inativo</option></select></div>
          </div></section>
        <section class="form-section"><header><h2>Objetivo</h2><p>Define quais variações aparecem em verde ou vermelho nas comparações.</p></header>
          <div class="fields wide">
            <div class="field"><label for="objetivo">Objetivo principal</label><select id="objetivo" name="objetivo">${Object.entries(S.OBJETIVOS).map(([k, v]) => `<option value="${k}" ${x.objetivo === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
            <div class="field span-2"><label for="objetivosTexto">Detalhes do objetivo</label><input type="text" id="objetivosTexto" name="objetivosTexto" value="${esc(x.objetivosTexto)}" placeholder="Ex.: reduzir cintura em 5 cm até março"></div>
          </div></section>
        <section class="form-section"><header><h2>Consentimentos</h2><p>Registrados com data. Dados de saúde e fotos corporais são dados sensíveis.</p></header>
          <div class="grid g-3">
            <label class="check"><input type="checkbox" name="c_lgpd" id="c_lgpd" ${c.lgpd ? "checked" : ""} aria-describedby="e-lgpd"><span>Tratamento de dados de saúde <b class="req-tag">obrigatório</b><small>Autoriza guardar anamnese, medidas e bioimpedância.</small></span></label>
            <label class="check"><input type="checkbox" name="c_imagem" ${c.imagem ? "checked" : ""}><span>Uso de imagem para avaliação<small>Permite salvar as fotos padronizadas.</small></span></label>
            <label class="check"><input type="checkbox" name="c_compartilhamento" ${c.compartilhamento ? "checked" : ""}><span>Divulgação de resultados<small>Antes e depois em redes sociais, sem identificar o rosto.</small></span></label>
          </div>
          <span class="field-error" id="e-lgpd" style="display:block;margin-top:8px"></span>
          ${c.data ? `<p class="hint" style="margin-top:10px">Consentimentos registrados em ${dataBR(c.data)}.</p>` : ""}
        </section>
        <div class="form-actions">
          ${a ? `<button type="button" class="btn btn-ghost btn-danger" id="del">${ic("trash")}Excluir aluno</button><span style="flex:1"></span>` : ""}
          <a class="btn btn-ghost" href="${a ? "#/aluno/" + a.id : "#/alunos"}">Cancelar</a>
          <button class="btn btn-primary" type="submit">${a ? "Salvar alterações" : "Cadastrar e fazer anamnese"}</button>
        </div>
      </form>`,
      mount: (root) => {
        const f = $("#f", root);
        f.addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(f);
          const nome = (fd.get("nome") || "").trim().replace(/\s+/g, " ");
          const nasc = fd.get("nasc"), id = nasc ? S.idade(nasc) : null;
          const email = (fd.get("email") || "").trim(), tel = (fd.get("telefone") || "").replace(/\D/g, "");
          const erros = {
            nome: !nome ? "Informe o nome do aluno." : nome.length < 3 ? "Nome muito curto." : "",
            nasc: !nasc ? "Informe a data de nascimento. A idade entra nas fórmulas de gordura." : nasc > S.today() ? "A data está no futuro." : id < 5 || id > 100 ? `Idade de ${id} anos. Confira a data.` : "",
            email: email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "E-mail incompleto. Ex.: nome@gmail.com" : "",
            tel: tel && (tel.length < 10 || tel.length > 13) ? "Telefone com DDD, ex.: (11) 98765-4321." : "",
            lgpd: !fd.get("c_lgpd") ? "Sem esse consentimento o sistema não pode guardar dados de saúde do aluno." : ""
          };
          const alvo = { nome: "nome", nasc: "nasc", email: "email", tel: "telefone", lgpd: "c_lgpd" };
          for (const [k, m] of Object.entries(erros)) { $("#e-" + k).textContent = m; $("#" + alvo[k]).setAttribute("aria-invalid", m ? "true" : "false"); }
          const primeiro = Object.keys(erros).find((k) => erros[k]);
          if (primeiro) { $("#" + alvo[primeiro]).focus(); return; }
          const obj = Object.assign({}, a || {}, {
            nome, nasc, sexo: fd.get("sexo"), email, telefone: fd.get("telefone").trim(),
            modalidade: fd.get("modalidade"), status: fd.get("status"), objetivo: fd.get("objetivo"), objetivosTexto: fd.get("objetivosTexto"),
            consentimentos: { lgpd: !!fd.get("c_lgpd"), imagem: !!fd.get("c_imagem"), compartilhamento: !!fd.get("c_compartilhamento"), data: c.data || S.today() }
          });
          const saved = S.upsert("alunos", obj, "Aluno", nome);
          toast(a ? "Cadastro atualizado" : "Aluno cadastrado");
          location.hash = a ? "#/aluno/" + saved.id : "#/aluno/" + saved.id + "/anamnese";
        });
        const tf = $("#telefone", root);
        tf.addEventListener("blur", () => {
          const d = tf.value.replace(/\D/g, "");
          if (d.length === 11) tf.value = `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
          else if (d.length === 10) tf.value = `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
        });
        const d = $("#del", root);
        if (d) d.addEventListener("click", () => {
          if (confirm(`Excluir ${a.nome} e todas as avaliações? Essa ação não pode ser desfeita.`)) { S.removeAluno(a.id); toast("Aluno excluído"); location.hash = "#/alunos"; }
        });
      } };
  }

  /* ---------- Anamnese ---------- */
  function AnamneseForm(a) {
    const prev = S.Q.anamneseDe(a.id); const r = (prev && prev.respostas) || {};
    return { title: "Anamnese", html: `
      <header class="page-head"><div><p class="eyebrow">Etapa 2 · Anamnese · ${esc(a.nome)}</p><h1>Histórico de saúde</h1><p class="lead">${prev ? "Respostas de " + dataBR(prev.data) + (prev.origem === "aluno" ? ", enviadas pelo aluno," : "") + " já preenchidas. Salvar cria uma nova versão datada; a anterior fica no histórico." : "PAR-Q, dores, histórico e rotina. Respostas positivas no PAR-Q e dores fortes viram alertas na ficha do aluno."}</p></div></header>
      <section class="card invite" aria-labelledby="inv-t">
        <div class="invite-head"><span class="invite-ic">${ic("send")}</span><div><h2 id="inv-t">O aluno pode responder no celular</h2>
          <p class="muted small">${S.servidor ? "Gere um link de uso único, válido por 3 dias. O celular do aluno precisa estar no mesmo Wi-Fi do computador onde o Body Scan está ligado." : "Disponível quando o sistema é aberto pelo iniciar.bat (servidor local)."}</p></div>
          ${S.servidor ? `<button type="button" class="btn" id="gerarLink">${ic("link")}Gerar link</button>` : ""}</div>
        <div id="linkOut" hidden></div>
      </section>
      <form class="card" id="f" novalidate>
        ${window.FormAnamnese.html(r)}
        <div id="fErro" class="field-error" role="alert" style="margin-top:12px"></div>
        <div class="form-actions"><a class="btn btn-ghost" href="#/aluno/${a.id}">Pular por enquanto</a><button class="btn btn-primary" type="submit">Salvar e iniciar avaliação</button></div>
      </form>`,
      mount: (root) => {
        const f = $("#f", root);
        window.FormAnamnese.bind(f);
        f.addEventListener("submit", (e) => {
          e.preventDefault();
          const resp = window.FormAnamnese.coletar(f);
          const falta = window.FormAnamnese.faltando(resp);
          if (falta.length) {
            $("#fErro", root).textContent = `Responda ${falta.length === 1 ? "a pergunta " + falta[0] : "as perguntas " + falta.join(", ")} do PAR-Q.`;
            const el = $(`input[name="parq${falta[0]}"]`, f); if (el) { el.closest("li").scrollIntoView({ block: "center" }); el.focus(); }
            return;
          }
          S.upsert("anamneses", { alunoId: a.id, data: S.today(), origem: "profissional", respostas: resp }, "Anamnese", a.nome);
          toast("Anamnese salva"); location.hash = "#/aluno/" + a.id + "/avaliar";
        });
        const g = $("#gerarLink", root);
        if (g) g.addEventListener("click", async () => {
          g.disabled = true;
          try {
            const [c, inf] = await Promise.all([S.convite(a.id), S.info()]);
            const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
            const base = local && inf && inf.enderecos && inf.enderecos[0] ? inf.enderecos[0] : location.origin;
            const url = `${base}/aluno.html#${c.token}`;
            const primeiro = (a.nome || "").split(" ")[0];
            const msg = `Oi, ${primeiro}! Antes da sua avaliação, responda este questionário de saúde (leva uns 5 minutos). Abra com o celular conectado ao Wi-Fi da academia: ${url}`;
            const tel = (a.telefone || "").replace(/\D/g, "");
            const wa = "https://wa.me/" + (tel ? (tel.length <= 11 ? "55" + tel : tel) : "") + "?text=" + encodeURIComponent(msg);
            const out = $("#linkOut", root); out.hidden = false;
            out.innerHTML = `<div class="link-box"><code class="addr" id="linkTxt">${esc(url)}</code>
              <div class="btn-row"><button type="button" class="btn btn-sm" id="copiar">Copiar link</button><a class="btn btn-sm" href="${esc(wa)}" target="_blank" rel="noopener">Enviar por WhatsApp</a></div></div>
              <p class="hint">Válido até ${new Date(c.expira).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}. Gerar outro link cancela este. Quando o aluno enviar, a anamnese aparece aqui sozinha.</p>`;
            $("#copiar", out).addEventListener("click", async () => { try { await navigator.clipboard.writeText(url); toast("Link copiado"); } catch (err) { const rg = document.createRange(); rg.selectNodeContents($("#linkTxt", out)); getSelection().removeAllRanges(); getSelection().addRange(rg); toast("Selecione e copie o link"); } });
          } catch (err) { toast(err.message || "Não foi possível gerar o link"); }
          g.disabled = false; g.innerHTML = ic("link") + "Gerar outro link";
        });
      } };
  }

  /* ---------- Escolher aluno para avaliar ---------- */
  function EscolherAluno() {
    return { title: "Nova avaliação", html: `
      <header class="page-head"><div><p class="eyebrow">Nova avaliação</p><h1>Quem será avaliado?</h1></div><a class="btn" href="#/alunos/novo">${ic("plus")}Novo aluno</a></header>
      <div class="grid g-3">${S.db.alunos.filter((a) => a.status !== "inativo").sort((a, b) => a.nome.localeCompare(b.nome)).map((a) => {
        const avs = S.Q.avaliacoesDe(a.id); const u = avs[avs.length - 1];
        return `<a class="card" href="#/aluno/${a.id}/avaliar"><div class="person"><span class="avatar lg">${iniciais(a.nome)}</span><span><div class="person-name">${esc(a.nome)}</div><div class="person-sub">${u ? "Última: " + dataBR(u.data) : "Primeira avaliação"} · ${avs.length} registros</div></span></div></a>`;
      }).join("") || `<div class="card empty" style="grid-column:1/-1"><h2>Nenhum aluno ativo</h2><a class="btn btn-primary" href="#/alunos/novo">Cadastrar aluno</a></div>`}</div>` };
  }

  /* ---------- Avaliação (assistente em etapas) ---------- */
  const PASSOS = ["Medidas", "Bioimpedância", "Fotos e scan", "Postura", "Análise"];
  let rascunho = null;

  function setPath(o, path, v) { const ks = path.split("."); let c = o; for (let i = 0; i < ks.length - 1; i++) c = c[ks[i]] = c[ks[i]] || {}; c[ks[ks.length - 1]] = v; }
  function getPath(o, path) { return path.split(".").reduce((c, k) => (c == null ? undefined : c[k]), o); }

  /* Condições que deixam a bioimpedância comparável entre avaliações. [chave, título, detalhe, só mulher] */
  const CONDICOES = [
    ["jejum", "Em jejum", "Mais de 4 horas sem comer"],
    ["semExercicio", "Sem treino nas últimas 12 h", "Exercício muda a água do corpo"],
    ["bexiga", "Bexiga vazia", "Urinou até 30 min antes"],
    ["semAlcool", "Sem álcool nas últimas 24 h", "Álcool desidrata"],
    ["ciclo", "Fora do período menstrual", "Retenção de líquido altera a leitura", true]
  ];
  const PASSO_DE = (path) => /^bio\./.test(path) ? 1 : 0;

  function Avaliacao(a, av, passo) {
    if (!rascunho || rascunho._alunoId !== a.id || rascunho._avId !== (av ? av.id : null)) {
      const anterior = S.Q.avaliacoesDe(a.id).slice(-1)[0];
      rascunho = av ? JSON.parse(JSON.stringify(av)) : {
        alunoId: a.id, data: S.today(), responsavel: S.db.profissional.nome || "", peso: "", altura: anterior ? anterior.altura : "",
        perimetros: {}, dobras: { protocolo: (anterior && anterior.dobras && anterior.dobras.protocolo) || "pollock3", valores: {} }, bio: { aparelho: "", horario: "", jejum: false, origem: "manual" },
        postural: {}, fotos: {}, captura3d: { metodo: "Nenhum", aparelho: "", qualidade: "" }, analise: { restricoes: "", observacoes: "", metas: "" }, status: "rascunho"
      };
      rascunho._alunoId = a.id; rascunho._avId = av ? av.id : null; rascunho._passo = passo || 0;
    }
    const R = rascunho; const step = R._passo;
    const anteriorAv = S.Q.avaliacoesDe(a.id).filter((x) => !av || x.id !== av.id).filter((x) => x.data <= R.data).slice(-1)[0];
    const ant = (path) => anteriorAv ? getPath(anteriorAv, path) : null;

    const num = (path, label, unit, opts = {}) => {
      const id = path.replace(/\./g, "_"); const v = getPath(R, path) ?? ""; const p = ant(path);
      return `<div class="field"><label for="${id}">${label}</label><div class="unit-input"><input type="number" inputmode="decimal" step="${opts.step || 0.1}" min="0" id="${id}" name="${path}" value="${esc(v)}" placeholder="${p != null && p !== "" ? "Anterior: " + fmt(p, opts.dec ?? 1) : ""}"><span>${unit}</span></div></div>`;
    };
    const medida = (k, label) => {
      const id = "per_" + k; const v = getPath(R, `perimetros.${k}.v`) ?? ""; const met = getPath(R, `perimetros.${k}.metodo`) || "Fita métrica"; const p = ant(`perimetros.${k}.v`);
      return `<div class="field"><label for="${id}">${label}</label><div class="measure"><div class="unit-input"><input type="number" inputmode="decimal" step="0.1" min="0" id="${id}" name="perimetros.${k}.v" value="${esc(v)}" placeholder="${p ? "Ant.: " + fmt(p) : ""}"><span>cm</span></div>
        <select name="perimetros.${k}.metodo" aria-label="Método de ${label}">${S.METODOS.map((m) => `<option ${m === met ? "selected" : ""}>${m}</option>`).join("")}</select></div></div>`;
    };
    const txt = (path, label, ph, area) => { const id = path.replace(/\./g, "_"); const v = getPath(R, path) ?? ""; return area ? `<div class="field full"><label for="${id}">${label}</label><textarea id="${id}" name="${path}" placeholder="${esc(ph || "")}">${esc(v)}</textarea></div>` : `<div class="field"><label for="${id}">${label}</label><input type="text" id="${id}" name="${path}" value="${esc(v)}" placeholder="${esc(ph || "")}"></div>`; };

    const prot = (R.dobras && S.PROTOCOLOS[R.dobras.protocolo]) ? R.dobras.protocolo : "pollock7";
    let body = "";
    if (step === 0) body = `
      <section class="form-section"><header><h2>Dados da avaliação</h2></header><div class="fields">
        <div class="field"><label for="data">Data</label><input type="date" id="data" name="data" value="${esc(R.data)}"></div>
        ${txt("responsavel", "Responsável", "Nome do avaliador")}
        ${num("peso", "Peso", "kg")}${num("altura", "Altura", "cm", { step: 0.5 })}
      </div></section>
      <section class="form-section"><header><h2>Perimetria</h2><p>Cada medida guarda o método usado. O valor da avaliação anterior aparece como referência no campo.</p></header>
        <div class="fields wide">${S.PERIMETROS.map(([k, l]) => medida(k, l)).join("")}</div></section>
      <section class="form-section"><header><h2>Dobras cutâneas <span class="muted small">(opcional)</span></h2><p>Jackson e Pollock. Usadas para o percentual de gordura quando não houver bioimpedância. Meça do lado direito, 3 vezes, e lance a mediana.</p></header>
        <div class="fields" style="margin-bottom:16px"><div class="field"><label for="prot">Protocolo</label><select id="prot" name="dobras.protocolo">${Object.entries(S.PROTOCOLOS).map(([k, p]) => `<option value="${k}" ${prot === k ? "selected" : ""}>${p.nome}</option>`).join("")}</select>
          <span class="hint" id="protHint">${prot === "pollock7" ? "Pollock 7: peitoral, axilar média, tríceps, subescapular, abdominal, suprailíaca e coxa." : a.sexo === "F" ? "Pollock 3 (mulher): tríceps, suprailíaca e coxa." : "Pollock 3 (homem): peitoral, abdominal e coxa."}</span></div></div>
        <div class="fields">${S.DOBRAS.map(([k, l]) => num(`dobras.valores.${k}`, l, "mm", { step: 0.5 }).replace('<div class="field">', `<div class="field" data-dobra="${k}" ${S.PROTOCOLOS[prot].dobras(a.sexo).includes(k) ? "" : "hidden"}>`)).join("")}</div>
        <div class="readout" id="dobraRes" role="status" aria-live="polite"></div></section>`;
    if (step === 1) body = `
      <div class="alert info" style="margin-bottom:22px">${ic("info")}<div><strong>Lançamento manual.</strong> Copie os valores do visor ou do app da balança. A integração automática fica para quando a marca e o modelo da balança estiverem definidos.</div></div>
      <section class="form-section"><header><h2>Condições da medição</h2><p>Horário e jejum alteram o resultado da bioimpedância; por isso ficam registrados.</p></header><div class="fields">
        ${txt("bio.aparelho", "Aparelho", "Marca e modelo da balança")}
        <div class="field"><label for="bio_horario">Horário</label><input type="time" id="bio_horario" name="bio.horario" value="${esc(R.bio.horario)}"></div>
      </div>
        <div class="posture cond" style="margin-top:16px">${CONDICOES.filter((c) => !c[3] || a.sexo === "F").map(([k, t, d]) => `<label class="check"><input type="checkbox" name="bio.${k}" ${R.bio[k] ? "checked" : ""}><span>${t}<small>${d}</small></span></label>`).join("")}</div>
        <div class="readout" id="condRes" role="status" aria-live="polite"></div></section>
      <section class="form-section"><header><h2>Resultados</h2></header><div class="grid g-bio">
        <div class="fields">${S.BIO.map(([k, l, u]) => num(`bio.${k}`, l, u, { step: ["tmb", "visceral", "idadeMetabolica"].includes(k) ? 1 : 0.1, dec: decs(k) })).join("")}</div>
        <aside class="leitura" aria-labelledby="leit-t"><h3 id="leit-t">Leitura</h3><div id="leitura"></div></aside>
      </div></section>`;
    if (step === 2) {
      const semImg = !(a.consentimentos && a.consentimentos.imagem);
      body = `
      ${semImg ? `<div class="alert" style="margin-bottom:22px">${ic("alert")}<div><strong>Sem consentimento de imagem.</strong> Marque o consentimento no cadastro do aluno para salvar fotos. <a href="#/aluno/${a.id}/editar">Editar cadastro</a></div></div>` : ""}
      <section class="form-section"><header><h2>Fotos padronizadas</h2><p>Roupa justa, fundo liso, câmera na altura do umbigo a cerca de 2,5 m, braços levemente afastados. As fotos são reduzidas e guardadas só neste navegador.</p></header>
        ${semImg ? "" : `<div class="cam-cta"><span class="cam-cta-ic" aria-hidden="true">${ic("camera")}</span><div><b>Câmera guiada com disparo automático</b><p class="muted small">Apoie o celular em pé (tripé ou suporte) na altura do umbigo, a uns 2,5 m. O sistema orienta o aluno por voz e tira frente, lado e costas sozinho.</p></div><button type="button" class="btn btn-primary" id="camBtn">${ic("camera")}Abrir câmera</button></div><div id="camAviso" class="cam-aviso" hidden role="status"></div>`}
        <div class="photos">${["frente", "lado", "costas"].map((pose) => `
          <label class="photo-slot" data-pose="${pose}"><span class="pose">${pose}</span>
            <span class="ph" data-ph>${ic("camera")}<br>Tirar ou enviar foto de ${pose}</span>
            <input type="file" accept="image/*" capture="environment" ${semImg ? "disabled" : ""} aria-label="Foto de ${pose}"></label>`).join("")}</div>
      </section>
      <section class="form-section" id="pscan"><header><h2>Scan por fotos</h2><p>Mede o corpo nas fotos de frente e de lado, usando a altura do aluno como régua. Confira as linhas na imagem e arraste qualquer uma que ficar fora do lugar antes de aplicar.</p></header>
        <div class="grid g-2 pscan-req">
          <ul class="req"><li><b>Altura exata</b> do aluno, medida no estadiômetro ou na parede. Um erro de 2 cm na altura muda todos os perímetros em cerca de 1%.</li><li><b>Roupa justa</b> (top e short de lycra), cabelo preso acima da nuca, sem tênis.</li><li><b>Fundo liso</b> com cor bem diferente da roupa e da pele, sem objetos atrás.</li></ul>
          <ul class="req"><li><b>Câmera parada</b> na altura do umbigo, a 2,5 a 3 m, celular na vertical, sem zoom e sem grande-angular.</li><li><b>Frente:</b> pés afastados na largura do quadril, braços abertos uns 30°, sem encostar no corpo. <b>Lado:</b> braços para a frente ou cruzados no peito.</li><li><b>Corpo inteiro</b> na foto, da cabeça aos pés, ocupando cerca de 80% da altura.</li></ul>
        </div>
        <div class="fields" style="margin-top:16px;align-items:end">
          <div class="field"><label for="altura_scan">Altura do aluno</label><div class="unit-input"><input type="number" step="0.5" min="100" max="230" id="altura_scan" name="altura" value="${esc(R.altura)}"><span>cm</span></div></div>
          <div class="field"><button type="button" class="btn btn-primary" id="runScan" ${semImg ? "disabled" : ""}>${ic("scan")}Medir pelas fotos</button></div>
        </div>
        <div id="scanMsg" role="status" class="hint" style="margin-top:8px"></div>
        <div id="scanOut"></div>
      </section>
      <section class="form-section"><header><h2>Captura 3D</h2><p>Se houver scanner (Visbody, Evolt ou similar), registre a origem. Sem scanner, o sistema gera o modelo 3D a partir das medidas.</p></header><div class="fields">
        <div class="field"><label for="c3m">Método</label><select id="c3m" name="captura3d.metodo">${["Nenhum", "Scanner 3D", "Scan por fotos", "Modelo pelas medidas"].map((o) => `<option ${R.captura3d.metodo === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
        ${txt("captura3d.aparelho", "Aparelho ou app", "Ex.: Visbody M30")}
        <div class="field"><label for="c3q">Qualidade da captura</label><select id="c3q" name="captura3d.qualidade">${["", "Boa", "Aceitável", "Refazer"].map((o) => `<option value="${o}" ${R.captura3d.qualidade === o ? "selected" : ""}>${o || "Não avaliada"}</option>`).join("")}</select></div>
      </div></section>`;
    }
    if (step === 3) {
      const posesFoto = POSES.filter(([p]) => R.fotos && R.fotos[p]);
      const grauR = R.postural.grau || {};
      body = `
      <section class="form-section"><header><h2>Postura nas fotos</h2><p>O sistema posiciona os pontos pela silhueta. Arraste cada ponto para o lugar certo; os ângulos e as distâncias usam a altura do aluno como régua.</p></header>
        ${posesFoto.length ? `<div class="pt-bar"><span class="seg seg-sm" role="radiogroup" aria-label="Foto">${posesFoto.map(([p, t], i) => `<label><input type="radio" name="ptpose" value="${p}" ${i ? "" : "checked"}><span>${t}</span></label>`).join("")}</span>
          <button type="button" class="btn btn-sm" id="ptAplicar" disabled>${ic("check")}<span>Marcar desvios sugeridos</span></button></div><div id="ptBox"></div>`
          : `<div class="alert info">${ic("info")}<div>Sem fotos nesta avaliação. Envie frente e lado na etapa <button type="button" class="linklike" data-go="2">Fotos e scan</button> para marcar a postura nas fotos, ou marque os desvios abaixo pela avaliação presencial.</div></div>`}
      </section>
      <section class="form-section"><header><h2>Desvios observados</h2><p>Marque e gradue. Cada desvio gera alerta na ficha e entra no plano de exercícios corretivos.</p></header>
        <div class="posture">${S.POSTURAL.map(([k, l]) => `<div class="check post-item ${R.postural[k] ? "on" : ""}"><label class="post-lbl"><input type="checkbox" name="postural.${k}" ${R.postural[k] ? "checked" : ""}><span>${l}</span></label>
          <select name="postural.grau.${k}" aria-label="Intensidade: ${l}" ${R.postural[k] ? "" : "hidden"}>${[1, 2, 3].map((g) => `<option value="${g}" ${(+grauR[k] || 1) === g ? "selected" : ""}>${S.GRAUS[g]}</option>`).join("")}</select></div>`).join("")}</div>
        <div class="fields" style="margin-top:16px">${txt("postural.obs", "Observações posturais", "Lado, testes realizados, o que confirmar presencialmente", true)}</div></section>`;
    }
    if (step === 4) body = `
      <section class="form-section"><header><h2>Análise profissional</h2><p>Revisão dos resultados e restrições para o treino. Restrições aparecem em vermelho na ficha e no painel.</p></header>
        <div class="fields">${txt("analise.restricoes", "Restrições para o treino", "Ex.: evitar impacto até liberação do ortopedista", true)}${txt("analise.observacoes", "Observações da avaliação", "O que mudou, o que preocupa, o que manter", true)}${txt("analise.metas", "Metas até a próxima avaliação", "Ex.: cintura abaixo de 74 cm", true)}</div></section>
      <div id="previa"></div>`;

    return { title: "Avaliação", html: `
      <header class="page-head"><div><p class="eyebrow">Etapa 3 · Avaliação corporal · ${esc(a.nome)}</p><h1>${av ? "Editar avaliação de " + dataBR(av.data) : "Nova avaliação"}</h1></div>
        <a class="btn btn-ghost" href="#/aluno/${a.id}" id="sair">Cancelar</a></header>
      <nav class="steps" aria-label="Etapas da avaliação">${PASSOS.map((p, i) => `<button type="button" class="step ${i === step ? "active" : i < step ? "done" : ""}" data-step="${i}" ${i === step ? 'aria-current="step"' : ""}><span class="step-bar"></span><span class="step-label"><b>0${i + 1}</b>${p}</span></button>`).join("")}</nav>
      <form class="card" id="f" novalidate>${body}
        <div class="form-actions">
          ${step > 0 ? `<button type="button" class="btn btn-ghost" data-go="${step - 1}">${ic("back")}Voltar</button>` : ""}
          <span style="flex:1"></span>
          ${step < PASSOS.length - 1 ? `<button type="button" class="btn btn-ghost" id="salvarRasc">Salvar e sair</button><button type="button" class="btn btn-primary" data-go="${step + 1}">Continuar para ${PASSOS[step + 1].toLowerCase()}${ic("next")}</button>`
            : `<button type="submit" class="btn btn-primary">${ic("check")}Concluir avaliação</button>`}
        </div></form>`,
      mount: (root) => {
        const f = $("#f", root);
        const collect = () => {
          $$("[name]", f).forEach((el) => {
            if (el.type === "file") return;
            if (el.type === "checkbox") setPath(R, el.name, el.checked);
            else setPath(R, el.name, el.value);
          });
        };
        const go = (i, foco) => {
          collect(); R._passo = i; render();
          if (foco) setTimeout(() => { const el = $(`[name="${foco}"]`); if (el) { el.scrollIntoView({ block: "center" }); el.focus(); } }, 30);
        };
        root.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b && root.contains(b)) go(+b.dataset.go, b.dataset.foco); });
        $$("[data-step]", root).forEach((b) => b.addEventListener("click", () => go(+b.dataset.step)));
        const persist = (status) => {
          collect();
          const obj = JSON.parse(JSON.stringify(R)); delete obj._alunoId; delete obj._avId; delete obj._passo;
          if (!obj.responsavel) obj.responsavel = S.db.profissional.nome || "";
          obj.status = status;
          const saved = S.upsert("avaliacoes", obj, "Avaliação", `${a.nome} · ${dataBR(obj.data)}`);
          rascunho = null; return saved;
        };
        const sr = $("#salvarRasc", root);
        if (sr) sr.addEventListener("click", () => { persist("rascunho"); toast("Rascunho salvo"); location.hash = "#/aluno/" + a.id + "/avaliacoes"; });
        f.addEventListener("submit", (e) => {
          e.preventDefault();
          collect();
          if (!S.n(R.peso) || !S.n(R.altura)) { R._passo = 0; render(); setTimeout(() => { const el = $("#peso"); el && el.focus(); toast("Informe peso e altura na etapa de medidas"); }, 50); return; }
          const err = Object.entries(S.validar(R, a, anteriorAv)).find(([, x]) => x.nivel === "erro");
          if (err) { toast("Corrija o valor marcado em vermelho"); go(PASSO_DE(err[0]), err[0]); return; }
          const saved = persist("concluida"); toast("Avaliação concluída"); location.hash = "#/relatorio/" + saved.id;
        });
        $("#sair", root).addEventListener("click", () => { rascunho = null; });

        // Fotos
        const mostrar = {};
        $$(".photo-slot", root).forEach(async (slot) => {
          const pose = slot.dataset.pose; const input = $("input", slot);
          const show = mostrar[pose] = (src) => { const ph = $("[data-ph]", slot); if (ph) ph.remove(); let img = $("img", slot); if (!img) { img = document.createElement("img"); img.alt = "Foto de " + pose; slot.insertBefore(img, input); } img.src = src; };
          if (R.fotos[pose]) { const src = await S.Photos.get(R.fotos[pose]); if (src) show(src); }
          input.addEventListener("change", async () => {
            const file = input.files[0]; if (!file) return;
            try { const data = await S.compress(file); const id = await S.Photos.put(data); R.fotos[pose] = id; show(data); S.audit("Upload de foto", "Captura", id, `${a.nome} · ${pose}`); S.save(); if (window.__camSeq) window.__camSeq(); }
            catch (err) { toast("Não foi possível ler a imagem"); }
          });
        });

        // Câmera guiada: frente, lado e costas com disparo automático
        const camBtn = $("#camBtn", root);
        // Onde o navegador bloqueia a câmera ao vivo (ex.: página publicada dentro de outro site), o botão vira
        // uma sequência guiada com a câmera normal do celular: frente, depois lado, depois costas.
        const camSeq = camBtn && window.isSecureContext && window.CameraGuiada && !window.CameraGuiada.disponivel();
        window.__camSeq = null;
        if (camSeq) {
          const POSES = ["frente", "lado", "costas"], NOME = { frente: "Frente", lado: "Lado", costas: "Costas" };
          const cta = camBtn.closest(".cam-cta");
          // Aqui o pedido direto da câmera ("capture") pode falhar sem aviso de permissão; sem ele o celular
          // mostra a escolha entre Câmera e Arquivos, que funciona também dentro de aplicativos.
          $$(".photo-slot input", root).forEach((i) => i.removeAttribute("capture"));
          $("b", cta).textContent = "Fotos em sequência pela câmera do celular";
          $("p", cta).textContent = "Nesta página a câmera automática não está disponível. Toque no botão e escolha Câmera: primeiro a foto de frente, depois lado e depois costas.";
          const prox = () => POSES.find((p) => !R.fotos[p]);
          const rotulo = () => { const p = prox(); camBtn.innerHTML = p ? `${ic("camera")}${p === "frente" ? "Tirar foto de frente" : "Próxima: " + NOME[p]}` : `${ic("check")}3 fotos prontas`; };
          window.__camSeq = () => { if (document.body.contains(camBtn)) rotulo(); };
          rotulo();
          camBtn.addEventListener("click", () => { const p = prox() || "frente"; const inp = $(`.photo-slot[data-pose="${p}"] input`, root); if (inp) inp.click(); });
        }
        if (camBtn && !camSeq) camBtn.addEventListener("click", async () => {
          const av = $("#camAviso", root);
          if (window.CameraGuiada && window.CameraGuiada.disponivel()) {
            av.hidden = true;
            window.CameraGuiada.abrir({ voltarFoco: camBtn, onFim: async (fotos) => {
              let n = 0;
              for (const pose of ["frente", "lado", "costas"]) {
                const data = fotos[pose]; if (!data) continue;
                const id = await S.Photos.put(data); R.fotos[pose] = id; if (mostrar[pose]) mostrar[pose](data); n++;
                S.audit("Foto pela câmera guiada", "Captura", id, `${a.nome} · ${pose}`);
              }
              if (n) { S.save(); toast(n === 1 ? "1 foto salva" : n + " fotos salvas"); }
            } });
            return;
          }
          // Sem conexão segura o navegador não libera a câmera ao vivo: explica e oferece o endereço https
          let link = "";
          if (S.servidor) { try { const inf = await S.info(); const seg = (inf.seguros || []).find((u) => u.includes(location.hostname)) || (inf.seguros || [])[0]; if (seg) link = seg + location.pathname + location.hash; } catch (e) {} }
          av.hidden = false;
          if (window.isSecureContext) {
            av.innerHTML = `${ic("info")}<div><strong>Nesta página o navegador não libera a câmera ao vivo.</strong> Toque em cada quadro abaixo (Frente, Lado, Costas): o celular abre a câmera e você mesmo tira a foto.
              <p class="small" style="margin:8px 0 0">A câmera automática funciona quando o sistema é aberto pelo <b>iniciar.bat</b>, no endereço https que aparece na janela.</p></div>`;
            av.scrollIntoView({ block: "nearest" }); return;
          }
          av.innerHTML = `${ic("info")}<div><strong>Neste endereço o navegador bloqueia a câmera ao vivo.</strong> É uma regra de segurança dos celulares: a câmera automática só funciona em conexão segura (https).
            ${link ? `<p style="margin:8px 0">Abra pelo endereço seguro deste computador. Na primeira vez aparece um aviso: toque em <b>Avançado</b> e depois em <b>Continuar</b>.</p><a class="btn btn-primary btn-sm" href="${esc(link)}">${ic("link")}Abrir endereço seguro</a>` : `<p style="margin:8px 0">Abra o sistema pelo <b>iniciar.bat</b> e use o endereço https que aparece na janela.</p>`}
            <p class="small" style="margin:8px 0 0">Sem isso, toque em cada quadro abaixo: o celular abre a câmera e você mesmo tira a foto.</p></div>`;
          av.scrollIntoView({ block: "nearest" });
        });

        if ($("#runScan", root)) mountScan(root, R, a);

        // Postura: grau aparece ao marcar o desvio
        $$(".post-item", root).forEach((it) => { const c = $("input", it), sl = $("select", it); c.addEventListener("change", () => { sl.hidden = !c.checked; it.classList.toggle("on", c.checked); }); });
        const ptBox = $("#ptBox", root);
        if (ptBox) {
          R.postural.marcas = R.postural.marcas || {}; R.postural.medidas = R.postural.medidas || {};
          const sug = {}; let tool = null;
          const btn = $("#ptAplicar", root);
          const atualizaBtn = () => { const n = new Set(Object.values(sug).flat().map((x) => x.k)).size; btn.disabled = !n; btn.querySelector("span").textContent = n ? `Marcar desvios sugeridos (${n})` : "Nenhum desvio sugerido"; };
          const abrir = async (pose) => {
            if (tool) tool.destroy();
            const src = await S.Photos.get(R.fotos[pose]);
            tool = window.Postura.montar(ptBox, { src, pose, altura: S.n(R.altura) || 170, marcas: R.postural.marcas[pose], onChange: (marcas, med) => {
              R.postural.marcas[pose] = marcas;
              R.postural.medidas[pose] = med.linhas.map(({ k, t, v, u, g }) => ({ k, t, v, u, g }));
              sug[pose] = med.sugestoes; atualizaBtn();
            } });
          };
          cleanup.push(() => tool && tool.destroy());
          $$('input[name="ptpose"]', root).forEach((r) => r.addEventListener("change", () => abrir(r.value)));
          abrir($('input[name="ptpose"]:checked', root).value);
          btn.addEventListener("click", () => {
            const lista = Object.values(sug).flat(); let n = 0;
            for (const { k, grau } of lista) {
              const c = $(`input[name="postural.${k}"]`, root), sl = $(`select[name="postural.grau.${k}"]`, root); if (!c) continue;
              if (!c.checked) { c.checked = true; n++; } sl.hidden = false; c.closest(".post-item").classList.add("on");
              if (+sl.value < grau) sl.value = grau;
            }
            collect(); toast(n ? `${n} ${n === 1 ? "desvio marcado" : "desvios marcados"}. Confira antes de concluir.` : "Os desvios sugeridos já estavam marcados");
          });
        }

        // Conferência campo a campo: vermelho = impossível, âmbar = incomum ou mudança grande
        const checar = () => {
          collect();
          const val = S.validar(R, a, anteriorAv);
          $$('input[type="number"][name]', f).forEach((el) => {
            const fld = el.closest(".field"); if (!fld) return;
            const x = val[el.name];
            fld.classList.toggle("is-err", !!x && x.nivel === "erro"); fld.classList.toggle("is-warn", !!x && x.nivel === "aviso");
            el.setAttribute("aria-invalid", x && x.nivel === "erro" ? "true" : "false");
            let msg = fld.querySelector(".field-msg");
            if (x) { if (!msg) { msg = document.createElement("span"); msg.className = "field-msg"; msg.id = "m_" + el.id; fld.appendChild(msg); el.setAttribute("aria-describedby", msg.id); } msg.textContent = x.m; }
            else if (msg) { msg.remove(); el.removeAttribute("aria-describedby"); }
          });
          leituras();
        };
        // Leituras ao vivo: gordura pelas dobras, condições da bioimpedância, faixas de referência
        const leituras = () => {
          const dr = $("#dobraRes", root);
          if (dr) {
            const p = R.dobras.protocolo, g = S.gorduraDobras({ data: R.data, dobras: R.dobras }, a);
            const faltam = S.PROTOCOLOS[p].dobras(a.sexo).filter((k) => !S.n(R.dobras.valores && R.dobras.valores[k])).length;
            dr.innerHTML = g ? `<span class="k">Gordura pelas dobras</span><b class="mono">${fmt(g.v)}%</b><span class="muted small">soma ${fmt(g.soma)} mm · ${S.classificaGordura(g.v, a.sexo)}${S.n(R.bio && R.bio.gordura) !== null ? " · a bioimpedância tem prioridade na ficha" : ""}</span>`
              : `<span class="muted small">${faltam ? `Faltam ${faltam} ${faltam === 1 ? "dobra" : "dobras"} do protocolo para calcular a gordura.` : ""}${!a.nasc ? " Sem data de nascimento, a fórmula usa 30 anos." : ""}</span>`;
          }
          const cr = $("#condRes", root);
          if (cr) {
            const lista = CONDICOES.filter((c) => !c[3] || a.sexo === "F"), ok = lista.filter(([k]) => R.bio[k]).length;
            const cls = ok === lista.length ? "good" : ok >= lista.length - 1 ? "warn" : "bad";
            cr.innerHTML = `<span class="tag ${cls}"><span class="dot"></span>${ok} de ${lista.length} condições</span><span class="muted small">${cls === "good" ? "Leitura comparável com as outras avaliações." : cls === "warn" ? "Compare com cautela: a variação pode ser da água, não da gordura." : "Leitura pouco confiável para comparar. Se der, remarque."}</span>`;
          }
          const lt = $("#leitura", root);
          if (lt) {
            const peso = S.n(R.peso), alt = S.n(R.altura), idade = S.idade(a.nasc, R.data);
            const itens = [["gordura", "Gordura", "%", S.n(R.bio.gordura)], ["imc", "IMC", "", peso && alt && peso >= 20 && peso <= 300 && alt >= 100 && alt <= 230 ? +(peso / Math.pow(alt / 100, 2)).toFixed(1) : null], ["visceral", "Gordura visceral", "", S.n(R.bio.visceral)], ["agua", "Água corporal", "%", S.n(R.bio.agua)], ["idadeMetabolica", "Idade metabólica", "anos", S.n(R.bio.idadeMetabolica)]];
            lt.innerHTML = itens.map(([k, t, u, v]) => {
              const fx = S.faixasBio(k, a.sexo, idade); if (!fx) return "";
              const z = S.zonaDe(v, fx);
              return `<div class="leit"><div class="leit-top"><span>${t}</span><b class="mono">${v === null ? "—" : fmt(v, decs(k)) + (u ? " " + u : "")}</b>${z ? `<span class="tag ${z[1] === "neutral" ? "accent" : z[1]}">${z[2]}</span>` : ""}</div>${C.zonas(v, fx)}</div>`;
            }).join("") + `<p class="hint">Faixas de referência gerais. Gordura: ${a.sexo === "F" ? "mulheres adultas" : "homens adultos"}; visceral: escala usada pela maioria das balanças.</p>`;
          }
        };
        f.addEventListener("change", checar);
        f.addEventListener("input", (e) => { if (e.target.closest("#dobraRes, [data-dobra]") || /^bio\./.test(e.target.name || "")) { collect(); leituras(); } });
        const ps = $("#prot", root);
        if (ps) ps.addEventListener("change", () => {
          const ks = S.PROTOCOLOS[ps.value].dobras(a.sexo);
          $$("[data-dobra]", root).forEach((el) => { el.hidden = !ks.includes(el.dataset.dobra); });
          $("#protHint", root).textContent = ps.value === "pollock7" ? "Pollock 7: peitoral, axilar média, tríceps, subescapular, abdominal, suprailíaca e coxa." : a.sexo === "F" ? "Pollock 3 (mulher): tríceps, suprailíaca e coxa." : "Pollock 3 (homem): peitoral, abdominal e coxa.";
        });
        checar();

        // Prévia na última etapa
        const pv = $("#previa", root);
        if (pv) {
          const tmp = Object.assign({}, R); const m = S.metricas(tmp, a); const al = S.alertas(a, tmp, S.Q.anamneseDe(a.id));
          const val = S.validar(R, a, anteriorAv), itens = Object.entries(val);
          const nErr = itens.filter(([, x]) => x.nivel === "erro").length;
          const conf = itens.length ? `<section class="form-section"><header><h2>Conferência dos dados</h2><p>${nErr ? `${nErr === 1 ? "Um valor impossível impede" : nErr + " valores impossíveis impedem"} concluir. Corrija antes de salvar.` : "Valores incomuns. Confira; se estiverem certos, pode concluir."}</p></header>
            <ul class="conf">${itens.map(([path, x]) => `<li class="${x.nivel}"><span class="tag ${x.nivel === "erro" ? "bad" : "warn"}">${x.nivel === "erro" ? "Corrigir" : "Conferir"}</span><span>${esc(x.m)}</span><button type="button" class="btn btn-sm btn-ghost" data-go="${PASSO_DE(path)}" data-foco="${esc(path)}">Ir ao campo</button></li>`).join("")}</ul></section>` : "";
          pv.innerHTML = conf + `<section class="form-section"><header><h2>Prévia dos resultados</h2></header>
            <div class="mlist">${["peso", "imc", "gordura", "massaMagra", "cintura", "rcq"].map((k) => m[k] ? `<div><div class="k">${S.ROTULOS[k][0]}</div><div class="v">${fmt(m[k].v, decs(k))}<small>${S.ROTULOS[k][1]}</small></div><div class="hint">${esc(m[k].o)}</div></div>` : "").join("")}</div>
            ${al.length ? `<div class="stack" style="margin-top:16px;gap:10px">${al.map((x) => `<div class="alert">${ic("alert")}<div>${esc(x.m)}</div></div>`).join("")}</div>` : ""}</section>`;
        }
      } };
  }

  /* ---------- Scan por fotos (tela de conferência) ---------- */
  function mountScan(root, R, a) {
    const PS = window.PhotoScan; const btn = $("#runScan", root), msg = $("#scanMsg", root), out = $("#scanOut", root);
    let st = null, ativo = null;
    const nomeMedida = (k) => (S.ROTULOS[k] || [k])[0];
    const ordem = ["pescoco", "ombros", "torax", "cintura", "abdomen", "quadril", "bracoD", "bracoE", "antebracoD", "antebracoE", "coxaD", "coxaE", "panturrilhaD", "panturrilhaE"];
    const siteDe = (k) => k.replace(/[DE]$/, "");

    function tabela() {
      const m = st.medidas;
      const navy = S.navy(a.sexo, +R.altura, m.pescoco && m.pescoco.v, m.cintura && m.cintura.v, m.abdomen && m.abdomen.v, m.quadril && m.quadril.v);
      return `<div class="table-wrap"><table><thead><tr><th>Medida</th><th class="num">Pelas fotos</th><th class="num">No formulário</th><th class="num"><span class="skip">Aplicar</span>Usar</th></tr></thead><tbody>
        ${ordem.map((k) => { const e = m[k]; const atual = R.perimetros[k] && R.perimetros[k].v;
          return `<tr data-site="${siteDe(k)}" class="${ativo === siteDe(k) ? "sel" : ""}"><td>${nomeMedida(k)}${e && e.aviso ? ` <span class="tag warn">${e.aviso}</span>` : ""}</td><td class="num mono">${e ? fmt(e.v) + " cm" : "—"}</td><td class="num mono muted">${atual ? fmt(atual) + " cm" : "—"}</td>
          <td class="num"><input type="checkbox" data-k="${k}" ${e ? (atual && R.perimetros[k].metodo !== "Estimativa por foto" ? "" : "checked") : "disabled"} aria-label="Usar ${nomeMedida(k)}"></td></tr>`; }).join("")}
      </tbody></table></div>
      ${navy !== null ? `<p class="small muted" style="margin:12px 0 0">Gordura estimada pelas medidas (fórmula da Marinha dos EUA): <strong class="mono" style="color:var(--ink)">${fmt(navy)}%</strong>. Usada só quando a avaliação não tiver bioimpedância nem dobras.</p>` : ""}`;
    }
    function desenharTudo() { for (const p of ["frente", "lado", "costas"]) { const cv = $(`canvas[data-view="${p}"]`, out); if (cv && st[p]) PS.desenhar(cv, st[p], st, ativo); } }
    function atualizar() { $("#scanTable", out).innerHTML = tabela(); desenharTudo(); bindTable(); }
    function bindTable() { $$("#scanTable tr[data-site]", out).forEach((tr) => { tr.addEventListener("mouseenter", () => { ativo = tr.dataset.site; desenharTudo(); }); }); }

    function montar() {
      const q = st.qual;
      out.innerHTML = `<div class="pscan">
        <div class="pscan-views">${["frente", "lado", "costas"].filter((p) => st[p]).map((p) => `<div class="pscan-view"><span class="pose">${p}</span><canvas data-view="${p}" aria-label="Foto de ${p} com a silhueta detectada e as linhas de medida. Arraste uma linha para ajustar o nível."></canvas></div>`).join("")}</div>
        <div class="pscan-panel">
          <div class="card-head" style="margin-bottom:10px"><h3>Resultado do scan</h3><span class="tag ${q.nivel === "Boa" ? "good" : q.nivel === "Aceitável" ? "warn" : "bad"}"><span class="dot"></span>Captura ${q.nivel.toLowerCase()}</span></div>
          ${q.avisos.length ? `<div class="stack" style="gap:8px;margin-bottom:14px">${q.avisos.map((x) => `<div class="alert">${ic("alert")}<div>${esc(x)}</div></div>`).join("")}</div>` : ""}
          <div class="field" style="margin-bottom:14px"><label for="sens">Sensibilidade do recorte</label><input type="range" id="sens" min="0.5" max="1.6" step="0.05" value="${st.sens}"><span class="hint">Se a área verde vazar para o fundo, aumente. Se cortar partes do corpo, diminua.</span></div>
          <div id="scanTable">${tabela()}</div>
          <div class="alert info" style="margin-top:14px">${ic("info")}<div>Precisão esperada com as fotos bem feitas: cerca de 2 a 4 cm nos perímetros do tronco e 1 a 2 cm nos membros. Serve para acompanhar a evolução com fotos sempre no mesmo padrão; não substitui a fita quando a decisão depende de 1 cm.</div></div>
          <div class="btn-row" style="margin-top:14px"><button type="button" class="btn btn-primary" id="applyScan">${ic("check")}Aplicar medidas marcadas</button></div>
        </div></div>`;
      desenharTudo(); bindTable();
      $("#sens", out).addEventListener("change", (e) => { msg.textContent = "Recalculando…"; setTimeout(() => { PS.resegmentar(st, +e.target.value); montar(); msg.textContent = ""; }, 20); });
      $$("canvas[data-view]", out).forEach((cv) => {
        const view = st[cv.dataset.view]; let drag = null;
        const yOf = (e) => { const r = cv.getBoundingClientRect(); return (e.clientY - r.top) * cv.height / r.height; };
        cv.addEventListener("pointerdown", (e) => {
          const y = yOf(e); const tol = 14 * cv.height / cv.getBoundingClientRect().height; let best = null, bd = tol;
          for (const s of PS.SITES) { if (view.lado && s.tipo === "braco") continue; const yy = view.top + st.niveis[s.k] * view.H; if (Math.abs(yy - y) < bd) { bd = Math.abs(yy - y); best = s.k; } }
          if (best) { drag = best; ativo = best; cv.setPointerCapture(e.pointerId); e.preventDefault(); desenharTudo(); }
        });
        cv.addEventListener("pointermove", (e) => {
          if (!drag) return; st.niveis[drag] = Math.max(0.05, Math.min(0.95, (yOf(e) - view.top) / view.H));
          st.medidas = PS.calcular(st); atualizar();
        });
        const end = () => { if (drag) { drag = null; } };
        cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
      });
      $("#applyScan", out).addEventListener("click", () => {
        let n = 0;
        $$("#scanTable input[data-k]:checked", out).forEach((c) => { const k = c.dataset.k; R.perimetros[k] = { v: st.medidas[k].v, metodo: "Estimativa por foto" }; n++; });
        R.captura3d = Object.assign({}, R.captura3d, { metodo: "Scan por fotos", aparelho: "Body Scan (fotos)", qualidade: st.qual.nivel,
          scan: { data: new Date().toISOString(), altura: +R.altura, sens: st.sens, niveis: st.niveis, medidas: Object.fromEntries(Object.entries(st.medidas).map(([k, v]) => [k, v.v])), avisos: st.qual.avisos } });
        const m1 = $('[name="captura3d.metodo"]', root), m2 = $('[name="captura3d.aparelho"]', root), m3 = $('[name="captura3d.qualidade"]', root);
        if (m1) m1.value = "Scan por fotos"; if (m2) m2.value = "Body Scan (fotos)"; if (m3) m3.value = st.qual.nivel;
        S.audit("Scan por fotos", "Captura 3D", null, `${a.nome} · ${n} medidas aplicadas · qualidade ${st.qual.nivel}`); S.save();
        $("#scanTable", out).innerHTML = tabela(); bindTable();
        toast(`${n} medidas aplicadas com o método "Estimativa por foto"`);
      });
    }

    btn.addEventListener("click", async () => {
      const alt = +$("#altura_scan", root).value; R.altura = $("#altura_scan", root).value;
      if (!alt || alt < 100 || alt > 230) { msg.textContent = "Informe a altura do aluno em centímetros (ex.: 168)."; $("#altura_scan", root).focus(); return; }
      if (!R.fotos.frente) { msg.textContent = "Envie pelo menos a foto de frente. Com a de lado, o tronco fica bem mais preciso."; return; }
      btn.disabled = true; msg.textContent = "Detectando a silhueta e medindo…";
      try {
        const fotos = {}; for (const p of ["frente", "lado", "costas"]) if (R.fotos[p]) fotos[p] = await S.Photos.get(R.fotos[p]);
        await new Promise((r) => setTimeout(r, 30));
        st = await PS.analisar(fotos, alt, 1); montar(); msg.textContent = "";
      } catch (err) { console.error(err); msg.textContent = "Não foi possível analisar as fotos. Confira se as imagens abrem normalmente."; }
      btn.disabled = false;
    });
  }

  /* ---------- Ficha do aluno ---------- */
  function tabelaComparativa(a, avs, opts = {}) {
    const cols = avs.slice(-(opts.max || 4));
    if (!cols.length) return `<p class="muted">Nenhuma avaliação concluída.</p>`;
    const ms = cols.map((av) => S.metricas(av, a));
    const primeira = ms[0], ultima = ms[ms.length - 1];
    let html = `<div class="table-wrap"><table class="cmp"><thead><tr><th>Indicador</th>${cols.map((c, i) => `<th class="num">${dataBR(c.data)}${i === cols.length - 1 ? " · atual" : ""}</th>`).join("")}${cols.length > 1 ? '<th class="num">Variação total</th>' : ""}</tr></thead><tbody>`;
    for (const [grupo, keys] of S.GRUPOS) {
      const ks = keys.filter((k) => ms.some((m) => m[k]));
      if (!ks.length) continue;
      html += `<tr class="group"><td colspan="${cols.length + 2}">${grupo}</td></tr>`;
      for (const k of ks) {
        const [rot, un] = S.ROTULOS[k];
        html += `<tr><td class="metric">${rot}${un ? ` <span class="muted small">${un}</span>` : ""}<small>${esc((ultima[k] || {}).o || "")}</small></td>`;
        ms.forEach((m, i) => {
          const v = m[k] ? m[k].v : null; const p = i > 0 && ms[i - 1][k] ? ms[i - 1][k].v : null;
          const cls = v !== null && p !== null ? S.classe(k, a.objetivo, v - p) : "";
          html += `<td class="cell ${cls === "flat" ? "" : cls} ${i === ms.length - 1 ? "latest" : ""}">${v === null ? "—" : fmt(v, decs(k))}</td>`;
        });
        if (cols.length > 1) {
          const d = primeira[k] && ultima[k] ? +(ultima[k].v - primeira[k].v).toFixed(3) : null;
          html += `<td class="cell">${d === null ? "—" : deltaChip(k, a.objetivo, d)}</td>`;
        }
        html += `</tr>`;
      }
    }
    return html + `</tbody></table></div>`;
  }

  const SERIES = [["peso", "Peso", "#c6ff3d"], ["gordura", "Gordura", "#ffb547"], ["massaMagra", "Massa magra", "#34d399"], ["cintura", "Cintura", "#22d3ee"], ["quadril", "Quadril", "#22d3ee"], ["bracoD", "Braço dir.", "#c6ff3d"]];

  function resumoAnamnese(anam) {
    const r = anam.respostas || {};
    const pq = S.parqPositivas(r), respondeu = S.PARQ.some((_, i) => r["parq" + (i + 1)]);
    const dr = S.doresDe(r);
    return `${anam.origem === "aluno" ? `<p class="hint" style="margin:0 0 14px">Respondida pelo aluno no celular${anam.consentimento ? ", com consentimento de dados de saúde registrado" : ""}.</p>` : ""}
      <div class="grid g-2" style="margin-bottom:18px">
        <div class="sub-card"><div class="k">PAR-Q</div>${!respondeu ? `<p class="muted small">Não respondido nesta versão.</p>` : pq.length ? `<p><span class="tag bad"><span class="dot"></span>${pq.length} ${pq.length === 1 ? "resposta positiva" : "respostas positivas"}</span></p><ol class="small muted parq-lista">${pq.map((i) => `<li value="${i}">${esc(S.PARQ[i - 1])}</li>`).join("")}</ol>` : `<p><span class="tag good"><span class="dot"></span>Todas as respostas “Não”</span></p>`}</div>
        <div class="sub-card"><div class="k">Mapa de dor</div>${dr.length ? `<ul class="dor-lista">${dr.sort((x, y) => y.v - x.v).map((x) => `<li><span>${esc(x.t)}</span><span class="dor-bar" aria-hidden="true"><i style="width:${x.v * 10}%" class="${x.v >= 7 ? "bad" : x.v >= 4 ? "warn" : "good"}"></i></span><b class="mono">${x.v}/10</b></li>`).join("")}</ul>` : `<p class="muted small">Nenhuma dor marcada.</p>`}</div>
      </div>
      <dl class="kv">${S.ANAMNESE.filter((q) => r[q.k]).map((q) => `<dt>${q.t}</dt><dd>${esc(q.tipo === "num" ? String(r[q.k]).replace(".", ",") : r[q.k])}${q.unit ? " " + q.unit : ""}</dd>`).join("")}</dl>`;
  }

  /* ---------- Comparação de fotos antes e depois ----------
     As duas fotos são alinhadas pela altura do corpo (cabeça aos pés) e pelo centro do tronco,
     então a distância da câmera e o zoom de cada dia não atrapalham a comparação. */
  const POSES = [["frente", "Frente"], ["lado", "Lado"], ["costas", "Costas"]];
  // Cores da diferença de silhueta conforme o objetivo do aluno
  const CORES_DIF = {
    emagrecimento: { saiu: ["#34d399", "Área que diminuiu (melhorou)"], entrou: ["#ff5f5f", "Área que aumentou"] },
    hipertrofia: { saiu: ["#ffb547", "Área que diminuiu"], entrou: ["#34d399", "Área que aumentou (melhorou)"] },
    padrao: { saiu: ["#ffb547", "Área que diminuiu"], entrou: ["#22d3ee", "Área que aumentou"] }
  };
  const GUIAS = [["Ombros", 0.2], ["Cintura", 0.385], ["Quadril", 0.5], ["Joelhos", 0.72]];
  function FotosComparar(a, head) {
    const comFoto = S.Q.avaliacoesDe(a.id).filter((x) => x.fotos && Object.values(x.fotos).some(Boolean));
    const poses = POSES.filter(([p]) => comFoto.some((x) => x.fotos[p]));
    if (comFoto.length < 1 || !poses.length) return { title: a.nome, html: head + `<div class="card empty">${ic("camera")}<h2>Sem fotos ainda</h2><p>As fotos entram na etapa “Fotos e scan” da avaliação. Com duas avaliações com fotos, esta aba mostra o antes e depois alinhado.</p>${a.consentimentos && a.consentimentos.imagem ? "" : `<p class="hint">O aluno ainda não autorizou o uso de imagem. <a href="#/aluno/${a.id}/editar">Editar cadastro</a></p>`}</div>` };
    const opt = (lista, sel) => lista.map((x) => `<option value="${x.id}" ${x.id === sel ? "selected" : ""}>${dataBR(x.data)}</option>`).join("");
    return { title: a.nome, html: head + `
      <section class="card fotos-card" aria-labelledby="fc-t">
        <div class="card-head"><div><h2 id="fc-t">Antes e depois</h2><p class="muted small">Fotos alinhadas pela altura do corpo e pelos pés, para a distância da câmera não enganar.</p></div></div>
        <div class="fotos-ctrl">
          <span class="seg seg-sm" role="radiogroup" aria-label="Pose">${poses.map(([p, t], i) => `<label><input type="radio" name="pose" value="${p}" ${i ? "" : "checked"}><span>${t}</span></label>`).join("")}</span>
          <label class="fotos-sel"><span>Antes</span><select id="fAntes"></select></label>
          <label class="fotos-sel"><span>Depois</span><select id="fDepois"></select></label>
          <span class="seg seg-sm" role="radiogroup" aria-label="Modo de comparação">${[["lado", "Lado a lado"], ["deslizar", "Deslizar"], ["sobrepor", "Sobrepor"], ["diferenca", "Diferença"]].map(([k, t], i) => `<label><input type="radio" name="fmodo" value="${k}" ${i ? "" : "checked"}><span>${t}</span></label>`).join("")}</span>
          <label class="check-inline"><input type="checkbox" id="fGuias" checked> Linhas de referência</label>
        </div>
        <div class="fotos-stage" id="fStage"><canvas id="fCanvas" role="img" aria-label="Comparação de fotos"></canvas><div class="fotos-msg" id="fMsg" role="status"></div></div>
        <div class="legend fotos-leg" id="fLeg" hidden></div>
        <div class="fotos-slider" id="fSlider" hidden><label for="fPos" class="small muted">Posição da divisória</label><input type="range" id="fPos" min="0" max="100" value="50"></div>
      </section>`,
      mount: (root) => {
        const cv = $("#fCanvas", root), ctx = cv.getContext("2d"), stage = $("#fStage", root);
        const st = { pose: poses[0][0], modo: "lado", pos: 0.5, guias: true, A: null, B: null };
        const lista = () => comFoto.filter((x) => x.fotos[st.pose]);
        function preencher() {
          const l = lista(); const fa = $("#fAntes", root), fd = $("#fDepois", root);
          fa.innerHTML = opt(l, l[0].id); fd.innerHTML = opt(l, l[l.length - 1].id);
        }
        async function carregar() {
          const msg = $("#fMsg", root); msg.textContent = "Preparando as fotos…";
          const get = async (avId) => { const av = comFoto.find((x) => x.id === avId); const src = await S.Photos.get(av.fotos[st.pose]); return src ? Object.assign(await window.PhotoScan.enquadrar(src, st.pose === "lado"), { data: av.data }) : null; };
          try { [st.A, st.B] = await Promise.all([get($("#fAntes", root).value), get($("#fDepois", root).value)]); msg.textContent = ""; }
          catch (e) { msg.textContent = "Não foi possível abrir as fotos."; st.A = st.B = null; }
          if (st.A && st.B && (!st.A.ok || !st.B.ok)) msg.textContent = "Não achei o corpo inteiro em uma das fotos; mostrando sem alinhar.";
          desenhar();
        }
        function desenhar() {
          const W = stage.clientWidth, Hc = Math.round(Math.min(640, Math.max(420, W * 0.75)));
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          cv.width = W * dpr; cv.height = Hc * dpr; cv.style.height = Hc + "px"; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = "#05080b"; ctx.fillRect(0, 0, W, Hc);
          if (!st.A || !st.B) return;
          const alto = Hc * 0.84, baseY = Hc * 0.93, topoY = baseY - alto;
          const caixa = (f, x0, w, centro) => {
            const cx0 = centro === undefined ? x0 + w / 2 : centro;
            const iw = f.img.width, ih = f.img.height;
            if (f.ok && st.A.ok && st.B.ok) { const k = alto / ((f.bot - f.top) * ih); return [cx0 - f.cx * iw * k, baseY - f.bot * ih * k, iw * k, ih * k]; }
            const k = Math.min(w / iw, Hc / ih); return [cx0 - iw * k / 2, (Hc - ih * k) / 2, iw * k, ih * k];
          };
          const pinta = (f, x0, w, alpha, centro, alvo, fonte) => {
            const c = alvo || ctx, [dx, dy, dw, dh] = caixa(f, x0, w, centro);
            c.save(); c.beginPath(); c.rect(x0, 0, w, Hc); c.clip(); c.globalAlpha = alpha; c.drawImage(fonte || f.img, dx, dy, dw, dh); c.restore();
          };
          const chip = (txt, x, y, al) => { ctx.font = "500 12px 'JetBrains Mono', monospace"; const tw = ctx.measureText(txt).width + 16; const xx = al === "r" ? x - tw : x; ctx.fillStyle = "rgba(7,9,12,.78)"; ctx.fillRect(xx, y, tw, 24); ctx.fillStyle = "#f2f4f5"; ctx.fillText(txt, xx + 8, y + 16); };
          if (st.modo === "lado") { pinta(st.A, 0, W / 2, 1); pinta(st.B, W / 2, W / 2, 1); ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(W / 2 - 0.5, 0, 1, Hc); }
          else if (st.modo === "deslizar") {
            pinta(st.A, 0, W, 1); const x = Math.round(st.pos * W); pinta(st.B, x, W - x, 1, W / 2);
            ctx.fillStyle = "#c6ff3d"; ctx.fillRect(x - 1, 0, 2, Hc); ctx.beginPath(); ctx.arc(x, Hc / 2, 14, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#0b0d06"; ctx.font = "700 13px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("‹ ›", x, Hc / 2 + 4); ctx.textAlign = "start";
          } else if (st.modo === "diferenca" && st.A.ok && st.B.ok) {
            pinta(st.B, 0, W, 0.35);
            const cor = CORES_DIF[a.objetivo] || CORES_DIF.padrao;
            const camada = (f1, f2, c) => {
              const o = document.createElement("canvas"); o.width = cv.width; o.height = cv.height; const x = o.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0);
              pinta(f1, 0, W, 1, undefined, x, f1.mascara);
              x.globalCompositeOperation = "source-in"; x.fillStyle = c; x.fillRect(0, 0, W, Hc);
              x.globalCompositeOperation = "destination-out"; pinta(f2, 0, W, 1, undefined, x, f2.mascara);
              ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.85; ctx.drawImage(o, 0, 0); ctx.restore();
            };
            camada(st.A, st.B, cor.saiu[0]); camada(st.B, st.A, cor.entrou[0]);
          } else { pinta(st.A, 0, W, 1); pinta(st.B, 0, W, 0.5); }
          const leg = $("#fLeg", root); leg.hidden = st.modo !== "diferenca";
          if (st.modo === "diferenca") { const cor = CORES_DIF[a.objetivo] || CORES_DIF.padrao; leg.innerHTML = `<span><i style="background:${cor.saiu[0]}"></i>${cor.saiu[1]}</span><span><i style="background:${cor.entrou[0]}"></i>${cor.entrou[1]}</span><span class="muted">O contorno muda com sombra, roupa larga ou postura diferente. Use como apoio visual, não como medida.</span>`; }
          if (st.guias && st.A.ok && st.B.ok) {
            ctx.setLineDash([6, 6]); ctx.lineWidth = 1; ctx.font = "500 11px 'JetBrains Mono', monospace";
            for (const [t, f] of GUIAS) { const y = Math.round(topoY + f * alto) + 0.5; ctx.strokeStyle = "rgba(34,211,238,.55)"; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.fillStyle = "rgba(34,211,238,.9)"; ctx.fillText(t.toUpperCase(), 10, y - 6); }
            ctx.setLineDash([]);
          }
          if (st.modo === "diferenca") chip(`${dataBR(st.A.data)} → ${dataBR(st.B.data)}`, 10, 10);
          else if (st.modo === "sobrepor") chip(`${dataBR(st.A.data)} + ${dataBR(st.B.data)} (50%)`, 10, 10);
          else { chip("ANTES · " + dataBR(st.A.data), 10, 10); chip("DEPOIS · " + dataBR(st.B.data), W - 10, 10, "r"); }
          cv.setAttribute("aria-label", `Fotos de ${st.pose}: ${dataBR(st.A.data)} comparada com ${dataBR(st.B.data)}`);
        }
        preencher(); carregar();
        $$('input[name="pose"]', root).forEach((r) => r.addEventListener("change", () => { st.pose = r.value; preencher(); carregar(); }));
        $$('input[name="fmodo"]', root).forEach((r) => r.addEventListener("change", () => { st.modo = r.value; $("#fSlider", root).hidden = r.value !== "deslizar"; desenhar(); }));
        $("#fAntes", root).addEventListener("change", carregar); $("#fDepois", root).addEventListener("change", carregar);
        $("#fGuias", root).addEventListener("change", (e) => { st.guias = e.target.checked; desenhar(); });
        $("#fPos", root).addEventListener("input", (e) => { st.pos = e.target.value / 100; desenhar(); });
        let arr = false;
        const mover = (e) => { const r = cv.getBoundingClientRect(); st.pos = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); $("#fPos", root).value = Math.round(st.pos * 100); desenhar(); };
        cv.addEventListener("pointerdown", (e) => { if (st.modo !== "deslizar") return; arr = true; cv.setPointerCapture(e.pointerId); mover(e); });
        cv.addEventListener("pointermove", (e) => { if (arr) mover(e); });
        cv.addEventListener("pointerup", () => (arr = false));
        const ro = new ResizeObserver(() => desenhar()); ro.observe(stage); cleanup.push(() => ro.disconnect());
      } };
  }

  /* ---------- Postura, simetria e plano corretivo ---------- */
  function planoTexto(a, av, plano) {
    const linhas = [`Plano corretivo · ${a.nome} · avaliação de ${dataBR(av.data)}`, ""];
    for (const p of plano) {
      linhas.push(`${p.t}${p.grau ? " (" + S.GRAUS[p.grau].toLowerCase() + ")" : ""}: ${p.foco}`);
      for (const [n, d] of p.ex) linhas.push(`  • ${n}: ${d}`);
      linhas.push("");
    }
    linhas.push("2 a 3 vezes por semana, no aquecimento ou no fim do treino. Pare se houver dor e avise o seu personal.");
    return linhas.join("\n");
  }
  function PosturaFicha(a, head, avs) {
    const ult = avs[avs.length - 1];
    if (!ult) return { title: a.nome, html: head + `<div class="card empty">${ic("body")}<h2>Nenhuma avaliação concluída</h2><p>A análise postural é feita na etapa “Postura” da avaliação.</p><a class="btn btn-primary" href="#/aluno/${a.id}/avaliar">Iniciar avaliação</a></div>` };
    const post = ult.postural || {}, grau = post.grau || {};
    const desv = S.POSTURAL.filter(([k]) => post[k]);
    const sim = S.simetria(ult), plano = S.planoCorretivo(ult);
    const serieSim = avs.map((x) => ({ d: x.data, v: S.simetria(x).indice }));
    const fotoPose = ["frente", "lado", "costas"].find((p) => post.marcas && post.marcas[p] && ult.fotos && ult.fotos[p]);
    const medidas = post.medidas || {};
    const maxPct = Math.max(6, ...sim.itens.map((x) => x.pct));
    return { title: a.nome, html: head + `
      <div class="grid g-2">
        <section class="card" aria-labelledby="pd-t"><div class="card-head"><div><h2 id="pd-t">Desvios posturais</h2><p class="muted small">Avaliação de ${dataBR(ult.data)}</p></div><a class="btn btn-sm btn-ghost" href="#/avaliacao/${ult.id}/editar/3">${ic("edit")}Editar</a></div>
          ${desv.length ? `<ul class="desv-lista">${desv.map(([k, t]) => `<li><span>${t}</span><span class="tag ${+grau[k] === 3 ? "bad" : +grau[k] === 2 ? "warn" : "accent"}">${S.GRAUS[+grau[k] || 1]}</span></li>`).join("")}</ul>` : `<p class="muted">Nenhum desvio marcado nesta avaliação.</p>`}
          ${post.obs ? `<p class="small muted" style="margin-top:12px">${esc(post.obs)}</p>` : ""}
          ${Object.keys(medidas).length ? `<h3 class="sub-h">Medidas nas fotos</h3>${Object.entries(medidas).map(([pose, ls]) => `<table class="pt-tab"><caption>${pose[0].toUpperCase() + pose.slice(1)}</caption><tbody>${ls.map((l) => `<tr><td>${esc(l.t)}</td><td class="num mono">${String(l.v).replace(".", ",")}${l.u === "°" ? "°" : " " + l.u}</td><td>${l.g ? `<span class="tag ${l.g === 3 ? "bad" : "warn"}">${S.GRAUS[l.g]}</span>` : `<span class="tag good">Ok</span>`}</td></tr>`).join("")}</tbody></table>`).join("")}` : ""}
        </section>
        <section class="card" aria-labelledby="sm-t"><div class="card-head"><div><h2 id="sm-t">Simetria entre os lados</h2><p class="muted small">Diferença em % do lado maior. Até 3% é normal; acima de 5% merece trabalho unilateral.</p></div>${sim.indice !== null ? `<div class="sim-idx"><b class="mono">${fmt(sim.indice)}</b><span>índice</span></div>` : ""}</div>
          ${sim.itens.length ? `<div class="sim-lista">${sim.itens.map((x) => `<div class="sim-row"><span class="sim-n">${x.t}</span>
            <span class="sim-bar" aria-hidden="true"><span class="sim-l">${x.dif > 0 ? `<i class="${x.nivel}" style="width:${x.pct / maxPct * 100}%"></i>` : ""}</span><span class="sim-r">${x.dif < 0 ? `<i class="${x.nivel}" style="width:${x.pct / maxPct * 100}%"></i>` : ""}</span></span>
            <span class="sim-v mono">${x.dif === 0 ? "igual" : `${x.dif > 0 ? "D" : "E"} +${fmt(Math.abs(x.dif))} cm`} · ${fmt(x.pct)}%</span></div>`).join("")}
            <div class="sim-eixo" aria-hidden="true"><span>◀ direito maior</span><span>esquerdo maior ▶</span></div></div>` : `<p class="muted">Faltam medidas dos dois lados (braço, antebraço, coxa, panturrilha).</p>`}
          ${serieSim.filter((x) => x.v !== null).length > 1 ? `<h3 class="sub-h">Evolução do índice</h3>${C.line(serieSim, { color: "#22d3ee", w: 520, h: 180, dec: 1, label: "Índice de simetria" })}` : ""}
        </section>
      </div>
      ${fotoPose ? `<section class="card" style="margin-top:18px" aria-labelledby="pf-t"><div class="card-head"><h2 id="pf-t">Marcações na foto</h2><span class="seg seg-sm" role="radiogroup" aria-label="Foto">${["frente", "lado", "costas"].filter((p) => post.marcas[p] && ult.fotos[p]).map((p, i) => `<label><input type="radio" name="pfpose" value="${p}" ${i ? "" : "checked"}><span>${p[0].toUpperCase() + p.slice(1)}</span></label>`).join("")}</span></div><div id="pfBox"></div></section>` : ""}
      <section class="card" style="margin-top:18px" aria-labelledby="pc-t"><div class="card-head"><div><h2 id="pc-t">Plano corretivo sugerido</h2><p class="muted small">Ponto de partida a partir dos desvios e das assimetrias. Ajuste à realidade do aluno${S.Q.anamneseDe(a.id) && S.alertas(a, null, S.Q.anamneseDe(a.id)).some((x) => x.t === "bad") ? "; há alertas de saúde na anamnese, confira antes" : ""}.</p></div>
        ${plano.length ? `<button class="btn btn-sm" id="copiarPlano">${ic("copy")}Copiar para enviar</button>` : ""}</div>
        ${plano.length ? `<div class="plano">${plano.map((p) => `<article class="plano-item"><header><h3>${esc(p.t)}</h3>${p.grau ? `<span class="tag ${p.grau === 3 ? "bad" : p.grau === 2 ? "warn" : "accent"}">${S.GRAUS[p.grau]}</span>` : ""}</header><p class="muted small">${esc(p.foco)}</p>
          <ul>${p.ex.map(([n, d, t]) => `<li><span class="ex-tipo ${t}">${S.TIPOS_EX[t]}</span><span class="ex-n">${esc(n)}</span><span class="ex-d mono">${esc(d)}</span></li>`).join("")}</ul></article>`).join("")}</div>`
          : `<p class="muted">Sem desvios marcados e sem assimetria acima de 5%: nenhum corretivo sugerido.</p>`}
      </section>`,
      mount: (root) => {
        const cp = $("#copiarPlano", root);
        if (cp) cp.addEventListener("click", async () => { const t = planoTexto(a, ult, plano); try { await navigator.clipboard.writeText(t); toast("Plano copiado"); } catch (e) { prompt("Copie o plano:", t); } });
        const box = $("#pfBox", root);
        if (box) {
          let tool = null;
          const abrir = async (pose) => { if (tool) tool.destroy(); const src = await S.Photos.get(ult.fotos[pose]); tool = window.Postura.montar(box, { src, pose, altura: ult.altura, marcas: post.marcas[pose], leitura: true }); };
          cleanup.push(() => tool && tool.destroy());
          $$('input[name="pfpose"]', root).forEach((r) => r.addEventListener("change", () => abrir(r.value)));
          abrir($('input[name="pfpose"]:checked', root).value);
        }
      } };
  }

  function Ficha(a, tab) {
    const avs = S.Q.avaliacoesDe(a.id).filter((x) => x.status === "concluida");
    const rasc = S.Q.avaliacoesDe(a.id).filter((x) => x.status !== "concluida");
    const ult = avs[avs.length - 1], pen = avs[avs.length - 2];
    const anam = S.Q.anamneseDe(a.id);
    const m = ult ? S.metricas(ult, a) : {}, mp = pen ? S.metricas(pen, a) : {};
    const al = S.alertas(a, ult, anam);
    const tabs = [["visao", "Visão geral"], ["evolucao", "Evolução"], ["comparar", "Comparar"], ["avaliacoes", "Avaliações"], ["fotos", "Fotos"], ["postura", "Postura"], ["treinos", "Treinos"], ["saude", "Anamnese"], ["cadastro", "Cadastro"]];
    const rascS = lerRasc(a.id), emSessao = rascS && (rascS.iniciadoEm || (rascS.exercicios || []).length);

    const head = `
      <header class="page-head">
        <div class="person"><span class="avatar lg">${iniciais(a.nome)}</span><div><p class="eyebrow" style="margin:0 0 4px">${a._prof ? esc(a._prof) + " · " : ""}${esc(S.OBJETIVOS[a.objetivo] || "")} · ${esc(a.modalidade || "Presencial")}</p><h1>${esc(a.nome)}</h1>
        <p class="muted small" style="margin:4px 0 0">${S.idade(a.nasc) ?? "—"} anos · ${a.sexo === "F" ? "Feminino" : "Masculino"} · ${avs.length} avaliações${ult ? " · última em " + dataBR(ult.data) : ""}</p></div></div>
        <div class="btn-row">${ult ? `<a class="btn" href="#/relatorio/${ult.id}">${ic("print")}Relatório</a>` : ""}<a class="btn" href="#/aluno/${a.id}/sessao">${ic("play")}${emSessao ? "Continuar sessão" : "Sessão ao vivo"}</a><a class="btn btn-primary" href="#/aluno/${a.id}/avaliar">${ic("scan")}Nova avaliação</a></div>
      </header>
      <nav class="tabs" aria-label="Seções da ficha">${tabs.map(([k, t]) => `<a href="#/aluno/${a.id}/${k}" ${k === tab ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;

    if (tab === "treinos") return TreinosFicha(a, head);
    if (tab === "evolucao") return EvolucaoFicha(a, head);
    if (tab === "comparar") return ComparaPeriodo(a, head);
    if (tab === "avaliacoes") return { title: a.nome, html: head + `
      <div class="card">${rasc.length ? `<div class="alert" style="margin-bottom:16px">${ic("alert")}<div>${rasc.length} avaliação em rascunho. ${rasc.map((r) => `<a href="#/avaliacao/${r.id}/editar">Continuar a de ${dataBR(r.data)}</a>`).join(" · ")}</div></div>` : ""}
      ${avs.length ? `<div class="table-wrap"><table><thead><tr><th>Data</th><th>Responsável</th><th>Fonte da gordura</th><th>Captura</th><th class="num">Peso</th><th class="num">Gordura</th><th></th></tr></thead><tbody>
      ${avs.slice().reverse().map((av) => { const mm = S.metricas(av, a); return `<tr><td class="mono">${dataBR(av.data)}</td><td>${esc(av.responsavel || "—")}</td><td class="small muted">${esc(mm.gordura ? mm.gordura.o : "—")}</td><td class="small muted">${esc(av.captura3d && av.captura3d.metodo || "—")}${Object.values(av.fotos || {}).filter(Boolean).length ? " · " + Object.values(av.fotos).filter(Boolean).length + " fotos" : ""}</td><td class="num mono">${fmt(mm.peso && mm.peso.v)}</td><td class="num mono">${mm.gordura ? fmt(mm.gordura.v) + "%" : "—"}</td>
        <td class="num"><div class="btn-row" style="justify-content:flex-end"><a class="btn btn-sm" href="#/relatorio/${av.id}">Relatório</a><a class="btn btn-sm btn-ghost" href="#/avaliacao/${av.id}/editar">${ic("edit")}Editar</a></div></td></tr>`; }).join("")}</tbody></table></div>`
      : `<div class="empty">${ic("ruler")}<h2>Sem avaliações concluídas</h2><a class="btn btn-primary" href="#/aluno/${a.id}/avaliar">Fazer a primeira avaliação</a></div>`}</div>` };

    if (tab === "fotos") return FotosComparar(a, head);
    if (tab === "postura") return PosturaFicha(a, head, avs);

    if (tab === "saude") {
      const hist = S.Q.anamnesesDe(a.id);
      return { title: a.nome, html: head + `<div class="card"><div class="card-head"><div><h2>Anamnese${anam ? " de " + dataBR(anam.data) : ""}</h2>${hist.length > 1 ? `<p class="muted small">${hist.length} versões registradas</p>` : ""}</div><a class="btn" href="#/aluno/${a.id}/anamnese">${ic("edit")}${anam ? "Atualizar" : "Preencher"}</a></div>
        ${anam ? resumoAnamnese(anam) : `<p class="muted">Anamnese ainda não preenchida.</p>`}</div>` };
    }

    if (tab === "cadastro") {
      const c = a.consentimentos || {};
      return { title: a.nome, html: head + `<div class="grid g-2"><div class="card"><div class="card-head"><h2>Dados pessoais</h2><a class="btn" href="#/aluno/${a.id}/editar">${ic("edit")}Editar</a></div>
        <dl class="kv"><dt>Nascimento</dt><dd>${dataBR(a.nasc)}</dd><dt>E-mail</dt><dd>${esc(a.email || "—")}</dd><dt>Telefone</dt><dd>${esc(a.telefone || "—")}</dd><dt>Atendimento</dt><dd>${esc(a.modalidade || "—")}</dd><dt>Objetivo</dt><dd>${esc(S.OBJETIVOS[a.objetivo])}${a.objetivosTexto ? " · " + esc(a.objetivosTexto) : ""}</dd><dt>Cadastro</dt><dd>${dataBR((a.criadoEm || "").slice(0, 10))}</dd></dl></div>
        <div class="card"><h2 style="margin-bottom:16px">Consentimentos</h2><div class="stack" style="gap:10px">${[["lgpd", "Tratamento de dados de saúde"], ["imagem", "Uso de imagem para avaliação"], ["compartilhamento", "Divulgação de resultados"]].map(([k, t]) => `<div class="list-item" style="padding:8px 0"><span>${t}</span><span class="tag ${c[k] ? "good" : "bad"}"><span class="dot"></span>${c[k] ? "Autorizado" : "Não autorizado"}</span></div>`).join("")}</div><p class="hint">Registrados em ${dataBR(c.data)}.</p></div></div>` };
    }

    // Visão geral
    const kpis = [["peso", "Peso"], ["gordura", "Gordura corporal"], ["massaMagra", "Massa magra"], ["cintura", "Cintura"], ["imc", "IMC"], ["rcq", "Cintura/quadril"]];
    const disponiveis = SERIES.filter(([k]) => avs.some((av) => S.metricas(av, a)[k]));
    return { title: a.nome, html: head + (ult ? `
      <div class="grid g-hero">
        <section class="scan" id="scan" aria-label="Estúdio 3D">
          <div class="scan-grid"></div>
          <div class="scan-hud"><span>Estúdio 3D · <b>${dataBR(ult.data)}</b><br>${fmt(ult.altura, 0)} cm · ${fmt(ult.peso)} kg</span>
            <span class="scan-top">
              <span class="seg seg-sm" role="radiogroup" aria-label="Aparência do modelo"><label><input type="radio" name="render" value="holo" checked><span>Holograma</span></label><label><input type="radio" name="render" value="solido"><span>Sólido</span></label></span>
              <button class="btn btn-sm btn-icon" id="full" aria-label="Tela cheia" title="Tela cheia">${ic("expand")}</button></span></div>
          <div class="scan-ctrl">
            <div class="scan-row">
              <span class="seg seg-sm" role="group" aria-label="Vista">${[["frente", "Frente"], ["tres", "3/4"], ["lado", "Lado"], ["costas", "Costas"]].map(([k, t]) => `<label><input type="radio" name="vista" value="${k}"><span>${t}</span></label>`).join("")}</span>
              <span class="seg seg-sm" role="radiogroup" aria-label="Enquadramento">${[["corpo", "Corpo"], ["tronco", "Tronco"], ["pernas", "Pernas"]].map(([k, t], i) => `<label><input type="radio" name="foco" value="${k}" ${i ? "" : "checked"}><span>${t}</span></label>`).join("")}</span>
            </div>
            <div class="scan-row">
              ${pen ? `<span class="seg seg-sm" role="radiogroup" aria-label="Comparação"><label><input type="radio" name="modo" value="atual" checked><span>Atual</span></label><label><input type="radio" name="modo" value="comparar"><span>vs ${dataBR(pen.data)}</span></label></span>` : "<span></span>"}
              <span class="btn-row"><button class="btn btn-sm" id="varrer">${ic("scan")}<span>Escanear</span></button><button class="btn btn-sm" id="spin" aria-pressed="true">${ic("pause")}<span>Pausar</span></button></span>
            </div>
          </div>
        </section>
        <div class="stack">
          <section class="card" aria-labelledby="ind-t"><div class="card-head"><h2 id="ind-t">Indicadores atuais</h2><span class="muted small">vs. ${pen ? dataBR(pen.data) : "—"}</span></div>
            <div class="mlist">${kpis.map(([k, t]) => `<div><div class="k">${t}</div><div class="v">${m[k] ? fmt(m[k].v, decs(k)) : "—"}<small>${S.ROTULOS[k][1]}</small>${m[k] && mp[k] ? deltaChip(k, a.objetivo, +(m[k].v - mp[k].v).toFixed(3)) : ""}</div>
              <div class="hint">${k === "imc" && m.imc ? S.classificaIMC(m.imc.v) : k === "gordura" && m.gordura ? S.classificaGordura(m.gordura.v, a.sexo) + " · " + esc(m.gordura.o) : m[k] ? esc(m[k].o) : ""}</div></div>`).join("")}</div>
          </section>
          <section class="card" aria-labelledby="al-t"><div class="card-head"><h2 id="al-t">Pontos de atenção</h2><span class="tag ${al.length ? "warn" : "good"}">${al.length || "Nenhum"}</span></div>
            ${al.length ? `<div class="stack" style="gap:10px">${al.map((x) => `<div class="alert" style="${x.t === "bad" ? "border-color:rgba(255,111,111,.3);background:var(--bad-soft)" : ""}">${ic("alert")}<div>${esc(x.m)}</div></div>`).join("")}</div>` : `<p class="muted">Sem assimetrias, desvios ou restrições registradas.</p>`}
          </section>
        </div>
      </div>
      ${avs.length > 1 ? `<section class="card" style="margin-top:18px" aria-labelledby="ev-t"><div class="card-head"><h2 id="ev-t">Evolução</h2>
        <div class="seg chart-tabs" role="radiogroup" aria-label="Indicador do gráfico">${disponiveis.map(([k, t], i) => `<label><input type="radio" name="serie" value="${k}" ${i === 0 ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></div>
        <div id="grafico"></div></section>` : ""}
      <section class="card" style="margin-top:18px" aria-labelledby="cmp-t"><div class="card-head"><div><h2 id="cmp-t">Comparativo das últimas avaliações</h2><p class="muted small">Cada célula compara com a coluna anterior. Cores seguem o objetivo: ${esc(S.OBJETIVOS[a.objetivo]).toLowerCase()}.</p></div>
        <div class="btn-row"><div class="legend"><span><i style="background:var(--good)"></i>Melhorou</span><span><i style="background:var(--bad)"></i>Piorou</span><span><i style="background:var(--ice)"></i>Neutro</span></div>${avs.length > 1 ? `<a class="btn btn-sm" href="#/aluno/${a.id}/comparar">Comparar por período</a>` : ""}</div></div>
        ${tabelaComparativa(a, avs)}</section>
      ${ult.analise && (ult.analise.observacoes || ult.analise.metas) ? `<div class="grid g-2" style="margin-top:18px">${ult.analise.observacoes ? `<section class="card"><h2 style="margin-bottom:10px">Observações do profissional</h2><p class="muted" style="margin:0">${esc(ult.analise.observacoes)}</p></section>` : ""}${ult.analise.metas ? `<section class="card"><h2 style="margin-bottom:10px">Metas</h2><p class="muted" style="margin:0">${esc(ult.analise.metas)}</p></section>` : ""}</div>` : ""}`
      : (al.length ? `<section class="card" style="margin-bottom:18px" aria-labelledby="al-t"><div class="card-head"><h2 id="al-t">Pontos de atenção da anamnese</h2><a class="btn btn-sm btn-ghost" href="#/aluno/${a.id}/saude">Ver anamnese</a></div><div class="stack" style="gap:10px">${al.map((x) => `<div class="alert" style="${x.t === "bad" ? "border-color:rgba(255,111,111,.3);background:var(--bad-soft)" : ""}">${ic("alert")}<div>${esc(x.m)}</div></div>`).join("")}</div></section>` : "") + `<div class="card empty">${ic("body")}<h2>Nenhuma avaliação concluída</h2><p>${anam ? "A anamnese já está registrada." : "Comece pela anamnese ou vá direto às medidas."}</p><div class="btn-row" style="justify-content:center">${anam ? "" : `<a class="btn" href="#/aluno/${a.id}/anamnese">Preencher anamnese</a>`}<a class="btn btn-primary" href="#/aluno/${a.id}/avaliar">Iniciar avaliação</a></div></div>`),
      mount: (root) => {
        if (!ult) return;
        const scan = $("#scan", root);
        if (window.THREE) {
          const viewer = window.Body3D.create(scan, { sexo: a.sexo, atual: ult, anterior: pen, objetivo: a.objetivo });
          cleanup.push(() => viewer.destroy());
          const sb = $("#spin", root);
          const spinUI = (on) => { sb.setAttribute("aria-pressed", on); sb.innerHTML = ic(on ? "pause" : "play") + `<span>${on ? "Pausar" : "Girar"}</span>`; };
          $$('input[name="modo"]', root).forEach((r) => r.addEventListener("change", () => viewer.setMode(r.value)));
          $$('input[name="render"]', root).forEach((r) => r.addEventListener("change", () => viewer.setRender(r.value)));
          $$('input[name="foco"]', root).forEach((r) => r.addEventListener("change", () => viewer.setFocus(r.value)));
          $$('input[name="vista"]', root).forEach((r) => r.addEventListener("change", () => { viewer.setView(r.value); spinUI(false); }));
          sb.addEventListener("click", () => { const on = viewer.toggle(); spinUI(on); if (on) $$('input[name="vista"]', root).forEach((x) => (x.checked = false)); });
          $("#varrer", root).addEventListener("click", () => viewer.scan());
          const fb = $("#full", root);
          fb.addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else if (scan.requestFullscreen) scan.requestFullscreen().catch(() => toast("Tela cheia não disponível neste navegador")); });
          const onFs = () => { const on = document.fullscreenElement === scan; fb.innerHTML = ic(on ? "shrink" : "expand"); fb.setAttribute("aria-label", on ? "Sair da tela cheia" : "Tela cheia"); };
          document.addEventListener("fullscreenchange", onFs); cleanup.push(() => document.removeEventListener("fullscreenchange", onFs));
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { spinUI(false); $("#varrer", root).hidden = true; }
        } else scan.insertAdjacentHTML("beforeend", `<div class="scan-fallback">Não foi possível carregar o visualizador 3D.</div>`);
        const g = $("#grafico", root);
        if (g) {
          const draw = (k) => { const s = SERIES.find((x) => x[0] === k); g.innerHTML = C.line(avs.map((av) => ({ d: av.data, v: (S.metricas(av, a)[k] || {}).v ?? null })), { color: s[2], unit: S.ROTULOS[k][1], dec: decs(k), label: "Evolução de " + s[1], w: Math.max(320, Math.min(1100, g.clientWidth || 900)), h: g.clientWidth < 600 ? 240 : 280 }); };
          draw(disponiveis[0][0]);
          $$('input[name="serie"]', root).forEach((r) => r.addEventListener("change", () => draw(r.value)));
        }
      } };
  }

  /* ---------- Relatório ---------- */
  /* Relatório para o aluno. O profissional escolhe as seções; a escolha fica salva neste aparelho. */
  const SECOES_REL = [["resumo", "Resumo"], ["composicao", "Composição e evolução"], ["comparativo", "Tabela comparativa"], ["perimetros", "Perímetros"], ["fotos", "Fotos"], ["postura", "Postura e corretivos"], ["treinos", "Treinos"], ["saude", "Pontos de atenção"], ["metas", "Análise e metas"]];
  const lerSecoes = () => { try { return JSON.parse(localStorage.getItem("bodyscan.rel.secoes")) || {}; } catch (e) { return {}; } };
  function textoWhats(a, av, an) {
    const m = an.ms[an.ms.length - 1];
    const linhas = [`*Avaliação física · ${dataBR(av.data)}*`, `${a.nome}`, ""];
    for (const [k, t, u] of [["peso", "Peso", "kg"], ["gordura", "Gordura", "%"], ["massaMagra", "Massa magra", "kg"], ["cintura", "Cintura", "cm"]]) if (m[k]) linhas.push(`• ${t}: ${fmt(m[k].v, 1)} ${u}${an.ritmo[k] && an.avs.length > 1 ? ` (${an.ritmo[k].total > 0 ? "+" : an.ritmo[k].total < 0 ? "−" : ""}${fmt(Math.abs(an.ritmo[k].total), 1)} desde ${dataBR(an.avs[0].data).slice(0, 5)})` : ""}`);
    linhas.push("", ...an.frases);
    if (av.analise && av.analise.metas) linhas.push("", "*Metas:* " + av.analise.metas);
    linhas.push("", `Próxima reavaliação: ${dataBR(S.somaDias(av.data, S.REAVALIAR_DIAS))}`);
    return linhas.join("\n");
  }
  function Relatorio(av) {
    const a = S.Q.aluno(av.alunoId);
    const avs = S.Q.avaliacoesDe(a.id).filter((x) => x.status === "concluida" && x.data <= av.data);
    const m = S.metricas(av, a); const anam = S.Q.anamneseDe(a.id);
    const al = S.alertas(a, av, anam);
    const versoes = S.Q.relatoriosDe(av.id);
    const temFotos = Object.values(av.fotos || {}).some(Boolean);
    const an = S.analise(a, av.data) || { avs: [av], ms: [m], trechos: [], ritmo: {}, frases: [], projecao: null };
    const sec = Object.assign(Object.fromEntries(SECOES_REL.map(([k]) => [k, true])), lerSecoes());
    const resumo = [["peso", "Peso"], ["gordura", "Gordura"], ["massaMagra", "Massa magra"], ["cintura", "Cintura"], ["imc", "IMC"], ["rcq", "Cintura/quadril"], ["massaMuscular", "Massa muscular"], ["visceral", "Gordura visceral"]].filter(([k]) => m[k]);
    const prim = an.ms[0];
    const fx = m.gordura ? S.faixasBio("gordura", a.sexo, S.idade(a.nasc, av.data)) : null;
    const post = av.postural || {}, desv = S.POSTURAL.filter(([k]) => post[k]);
    const sim = S.simetria(av), plano = S.planoCorretivo(av);
    const tr = an.trechos[an.trechos.length - 1];
    const sesPer = S.Q.sessoesDe(a.id).filter((s) => s.data <= av.data && (!tr || s.data > tr.de));
    const prox = S.somaDias(av.data, S.REAVALIAR_DIAS);
    const prof = S.db.profissional;
    const fone = (a.telefone || "").replace(/\D/g, "");
    const S_ = (k, html) => html ? `<section class="rel-sec" data-sec="${k}" ${sec[k] ? "" : "hidden"}>${html}</section>` : "";

    return { title: "Relatório " + a.nome, html: `
      <div class="page-head no-print"><div><p class="eyebrow">Relatório</p><h1>Relatório da avaliação</h1><p class="lead">Escolha o que entra, confira e imprima ou salve em PDF para entregar ao aluno.${versoes.length ? ` Versão ${versoes[0].versao} emitida em ${dataBR(versoes[0].data)}.` : ""}</p></div>
        <div class="btn-row"><a class="btn btn-ghost" href="#/aluno/${a.id}">${ic("back")}Ficha</a><a class="btn" href="#/avaliacao/${av.id}/editar">${ic("edit")}Editar</a><button class="btn" id="relCopia">${ic("copy")}Copiar resumo</button>${fone.length >= 10 ? `<a class="btn" id="relWa" target="_blank" rel="noopener" href="#">${ic("send")}WhatsApp</a>` : ""}<button class="btn btn-primary" id="print">${ic("print")}Imprimir ou PDF</button></div></div>
      <div class="card rel-opts no-print" role="group" aria-label="Seções do relatório"><span class="lc-lbl">Incluir</span>${SECOES_REL.map(([k, t]) => `<label class="check-chip"><input type="checkbox" data-sec="${k}" ${sec[k] ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>
      <article class="report">
        <div class="report-head"><div><p class="rel-brand"><span class="rel-mark"></span>Body Scan · avaliação física</p><h1>${esc(a.nome)}</h1><p class="small">${S.idade(a.nasc, av.data) ?? "—"} anos · ${a.sexo === "F" ? "Feminino" : "Masculino"} · Objetivo: ${esc(S.OBJETIVOS[a.objetivo])}</p></div>
          <div style="text-align:right"><strong>${dataLonga(av.data)}</strong><p class="small" style="margin:4px 0 0">${esc(av.responsavel || prof.nome)}<br>${esc(prof.registro || "")}</p><p class="small" style="margin:6px 0 0">${an.avs.length}ª avaliação</p></div></div>
        <div class="report-grid">${resumo.map(([k, t]) => { const d = an.avs.length > 1 && prim[k] ? +(m[k].v - prim[k].v).toFixed(2) : null, c = d === null ? "" : S.classe(k, a.objetivo, d); return `<div><div class="k">${t}</div><div class="v">${fmt(m[k].v, decs(k))} <span style="font-size:12px;color:#5a6672">${S.ROTULOS[k][1]}</span></div>${d !== null && Math.abs(d) > 1e-9 ? `<div class="rd ${c}">${d > 0 ? "+" : "−"}${fmt(Math.abs(d), decs(k))} desde ${dataBR(an.avs[0].data).slice(0, 5)}</div>` : ""}</div>`; }).join("")}</div>
        ${S_("resumo", an.frases.length ? `<h2>Em resumo</h2><ul class="rel-frases">${an.frases.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : "")}
        ${S_("composicao", `<h2>Composição corporal</h2>
          ${fx && m.gordura ? `<div class="rel-zona"><div><span class="k">Gordura ${fmt(m.gordura.v)}%</span> · <b>${(S.zonaDe(m.gordura.v, fx) || [])[2] || ""}</b></div>${C.zonas(m.gordura.v, fx)}</div>` : ""}
          <p class="small">Fonte da gordura corporal: ${esc(m.gordura ? m.gordura.o : "não medida")}.${av.bio && av.bio.horario ? ` Bioimpedância às ${esc(av.bio.horario)}${av.bio.jejum ? ", em jejum" : ""}.` : ""} IMC: ${m.imc ? S.classificaIMC(m.imc.v) : "—"}.</p>
          ${an.avs.length > 1 ? `<div class="grid g-2 rel-graf"><div><h3>Massa magra e gordura (kg)</h3>${graficoComp(an, CORES_REL)}</div><div><h3>Gordura corporal (%)${an.projecao ? " e tendência" : ""}</h3>${graficoTend(an, CORES_REL)}</div></div>` : ""}`)}
        ${S_("comparativo", `<h2>Comparativo</h2>${tabelaComparativa(a, avs)}`)}
        ${S_("perimetros", an.avs.length > 1 ? `<h2>Perímetros: o que mudou desde ${dataBR(an.avs[0].data)}</h2>${graficoPer(a, an, CORES_REL)}` : "")}
        ${S_("fotos", temFotos ? `<h2>Fotos</h2><div class="photos" id="fotos"></div>` : "")}
        ${S_("postura", desv.length || sim.itens.length || plano.length ? `<h2>Postura e simetria</h2>
          ${desv.length ? `<ul class="rel-desv">${desv.map(([k, t]) => `<li><b>${t}</b>${post.grau && S.GRAUS[post.grau[k]] ? ` <span class="rel-grau g${post.grau[k]}">${S.GRAUS[post.grau[k]]}</span>` : ""}</li>`).join("")}</ul>` : `<p class="small">Nenhum desvio postural marcado.</p>`}
          ${sim.indice !== null ? `<p class="small">Índice de simetria entre os lados: <b>${fmt(sim.indice)}%</b>${sim.itens.filter((x) => x.nivel === "bad").length ? " · diferença acima de 5% em " + sim.itens.filter((x) => x.nivel === "bad").map((x) => x.t.toLowerCase()).join(", ") : ""}.</p>` : ""}
          ${plano.length ? `<h3>Plano corretivo</h3><div class="rel-plano">${plano.map((p) => `<div><b>${esc(p.t)}</b><p class="small">${esc(p.foco)}</p><ul>${p.ex.map(([n, d]) => `<li>${esc(n)} <span class="small">· ${esc(d)}</span></li>`).join("")}</ul></div>`).join("")}</div>` : ""}` : "")}
        ${S_("treinos", sesPer.length ? `<h2>Treinos ${tr ? "desde a avaliação anterior" : "registrados"}</h2>
          <div class="report-grid rel-tr">${(() => { const rs = sesPer.map(S.resumoSessao), dias = tr ? tr.dias : Math.max(7, S.diasEntre(sesPer[0].data, av.data)); return [["Treinos", sesPer.length], ["Por semana", fmt(sesPer.length / (dias / 7))], ["Tonelagem total", (rs.reduce((t, x) => t + x.tonelagem, 0) / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " t"], ["PSE média", fmt(sesPer.reduce((t, s) => t + (+s.pse || 0), 0) / sesPer.length)]].map(([k, v]) => `<div><div class="k">${k}</div><div class="v">${v}</div></div>`).join(""); })()}</div>
          ${an.trechos.length > 1 ? `<h3>Treinos e resultados por período</h3>${tabelaTrechos(a, an)}` : ""}` : "")}
        ${S_("saude", al.length ? `<h2>Pontos de atenção</h2><ul>${al.map((x) => `<li>${esc(x.m)}</li>`).join("")}</ul>` : "")}
        ${S_("metas", `${av.analise && av.analise.observacoes ? `<h2>Análise do profissional</h2><p>${esc(av.analise.observacoes)}</p>` : ""}
          <h2>Próximos passos</h2>${av.analise && av.analise.metas ? `<p><b>Metas:</b> ${esc(av.analise.metas)}</p>` : ""}<p>Próxima reavaliação: <b>${dataLonga(prox)}</b>. Repita as mesmas condições: mesmo horário, em jejum, sem treino antes e com a bexiga vazia.</p>`)}
        <div class="rel-ass"><div><span></span>${esc(av.responsavel || prof.nome || "Profissional")}${prof.registro ? " · " + esc(prof.registro) : ""}</div><div><span></span>${esc(a.nome)}</div></div>
        <p class="small" style="margin-top:22px;border-top:1px solid #e3e8ec;padding-top:12px">Estimativas de composição corporal variam conforme hidratação, horário e equipamento. Compare sempre avaliações feitas nas mesmas condições. Tendências são projeções do ritmo atual, não garantias. Documento com dados de saúde: guarde com cuidado.</p>
      </article>`,
      mount: async (root) => {
        $$(".rel-opts input", root).forEach((c) => c.addEventListener("change", () => {
          const sc = lerSecoes(); sc[c.dataset.sec] = c.checked; try { localStorage.setItem("bodyscan.rel.secoes", JSON.stringify(sc)); } catch (e) {}
          const el = $(`.rel-sec[data-sec="${c.dataset.sec}"]`, root); if (el) el.hidden = !c.checked;
        }));
        $("#print", root).addEventListener("click", () => {
          const v = (versoes[0] ? versoes[0].versao : 0) + 1;
          S.upsert("relatorios", { alunoId: a.id, avaliacaoId: av.id, versao: v, data: S.today(), secoes: $$(".rel-opts input:checked", root).map((c) => c.dataset.sec), observacoes: (av.analise || {}).observacoes || "" }, "Relatório", `${a.nome} · v${v}`);
          window.print();
        });
        const txt = textoWhats(a, av, an);
        $("#relCopia", root).addEventListener("click", async () => { try { await navigator.clipboard.writeText(txt); toast("Resumo copiado"); } catch (e) { prompt("Copie o resumo:", txt); } });
        const wa = $("#relWa", root); if (wa) wa.href = "https://wa.me/" + (fone.length <= 11 ? "55" + fone : fone) + "?text=" + encodeURIComponent(txt);
        const box = $("#fotos", root);
        if (box) for (const pose of ["frente", "lado", "costas"]) { const id = av.fotos[pose]; if (!id) continue; const src = await S.Photos.get(id); if (src) box.insertAdjacentHTML("beforeend", `<img src="${src}" alt="Foto de ${pose}">`); }
      } };
  }

  /* ---------- Auditoria ---------- */
  function Auditoria() {
    const logs = S.db.auditoria.slice(0, 300);
    return { title: "Auditoria", html: `
      <header class="page-head"><div><p class="eyebrow">Sistema</p><h1>Auditoria</h1><p class="lead">Registro de criações, alterações, exclusões, fotos enviadas e importações. Últimos ${logs.length} eventos.</p></div></header>
      <div class="card">${logs.length ? `<div class="table-wrap"><table><thead><tr><th>Quando</th><th>Usuário</th><th>Ação</th><th>Entidade</th><th>Detalhe</th></tr></thead><tbody>
        ${logs.map((l) => `<tr><td class="mono small">${new Date(l.ts).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td><td>${esc(l.usuario)}</td><td><span class="tag ${l.acao === "Exclusão" ? "bad" : l.acao === "Criação" ? "good" : ""}">${esc(l.acao)}</span></td><td>${esc(l.entidade)}</td><td class="muted small">${esc(l.detalhe)}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="muted">Nenhum evento registrado.</p>`}</div>` };
  }

  /* ---------- Configurações ---------- */
  function Config() {
    const p = S.db.profissional;
    return { title: "Configurações", html: `
      <header class="page-head"><div><p class="eyebrow">Sistema</p><h1>Configurações</h1></div></header>
      <div class="grid g-2">
        <form class="card" id="fp"><h2 style="margin-bottom:16px">Profissional</h2><div class="fields wide">
          <div class="field"><label for="pn">Nome</label><input type="text" id="pn" name="nome" value="${esc(p.nome)}"></div>
          <div class="field"><label for="pr">Registro profissional</label><input type="text" id="pr" name="registro" value="${esc(p.registro)}" placeholder="CREF 000000-G/UF"></div>
          <div class="field"><label for="pe">E-mail</label><input type="email" id="pe" name="email" value="${esc(p.email)}"></div>
        </div><div class="btn-row" style="margin-top:18px"><button class="btn btn-primary" type="submit">Salvar dados</button></div></form>
        <div class="card"><h2 style="margin-bottom:8px">Backup</h2><p class="muted small">${S.nuvem ? "Os dados ficam na nuvem, protegidos pela sua senha, e aparecem em qualquer aparelho em que você entrar. Exporte um arquivo de vez em quando e guarde em local seguro: ele contém dados de saúde e fotos." : S.servidor ? "Os dados ficam na pasta <span class=\"mono\">dados</span> do sistema, com cópia automática diária em <span class=\"mono\">dados\\backups</span>. Exporte também um arquivo de vez em quando e guarde fora do computador: ele contém dados de saúde e fotos." : "Os dados ficam guardados só neste navegador. Exporte um arquivo com regularidade e guarde em local seguro: ele contém dados de saúde e fotos."}</p>
          <div class="btn-row" style="margin-top:16px"><button class="btn" id="exp">${ic("download")}Exportar backup</button><label class="btn" for="imp">${ic("upload")}Importar backup</label><input type="file" id="imp" accept="application/json" hidden></div>
          <hr class="sep"><h2 style="margin-bottom:8px">Dados</h2><p class="muted small">${S.db.alunos.length} alunos, ${S.db.avaliacoes.length} avaliações.</p>
          <div class="btn-row" style="margin-top:12px"><button class="btn" id="demo">Carregar exemplos</button><button class="btn btn-danger" id="reset">${ic("trash")}Apagar tudo</button></div></div>
        ${S.nuvem ? `<div class="card" style="grid-column:1/-1"><div class="card-head"><h2>Sua conta</h2><span class="tag ${S.Nuvem.master ? "accent" : ""}">${S.Nuvem.master ? "Master" : "Personal"}</span></div>
            <dl class="kv"><dt>E-mail</dt><dd>${esc(S.Nuvem.email || "")}</dd><dt>Dados</dt><dd>Salvos na nuvem, visíveis só para esta conta</dd></dl>
            <hr class="sep"><form id="fsenha"><h3 style="margin-bottom:12px">Trocar senha</h3><div class="fields"><div class="field"><label for="ns1">Nova senha</label><input type="password" id="ns1" autocomplete="new-password" minlength="8"></div><div class="field"><label for="ns2">Repita a nova senha</label><input type="password" id="ns2" autocomplete="new-password" minlength="8"></div></div>
            <div class="btn-row" style="margin-top:12px"><button class="btn" type="submit">Trocar senha</button><button class="btn btn-ghost" type="button" id="sairConta">${ic("sair")}Sair desta conta</button></div><p class="field-error" id="senhaErr" role="alert"></p></form></div>`
        : S.servidor ? '<div class="card" id="srv" style="grid-column:1/-1"><p class="muted">Lendo o servidor…</p></div>'
          : `<div class="card" style="grid-column:1/-1"><h2 style="margin-bottom:8px">Usar no celular e guardar em disco</h2><p class="muted small" style="margin:0">Você abriu o sistema direto pelo arquivo. Para guardar os dados na pasta do sistema e abrir no celular pelo Wi-Fi, feche esta janela e abra pelo <strong>iniciar.bat</strong>. Para levar os dados atuais, exporte um backup aqui e importe depois de abrir pelo iniciar.bat.</p></div>`}
      </div>`,
      mount: (root) => {
        $("#fp", root).addEventListener("submit", (e) => { e.preventDefault(); const fd = new FormData(e.target); Object.assign(S.db.profissional, { nome: fd.get("nome"), registro: fd.get("registro"), email: fd.get("email"), atualizadoEm: new Date().toISOString() }); S.audit("Alteração", "Profissional", null, fd.get("nome")); S.save(); shell(); render(); toast("Dados salvos"); });
        $("#exp", root).addEventListener("click", async () => {
          const blob = new Blob([await S.exportar()], { type: "application/json" });
          const u = URL.createObjectURL(blob); const l = document.createElement("a"); l.href = u; l.download = `body-scan-backup-${S.today()}.json`; l.click(); URL.revokeObjectURL(u);
          S.audit("Exportação", "Backup", null, ""); S.save();
        });
        $("#imp", root).addEventListener("change", async (e) => { const f = e.target.files[0]; if (!f) return; try { await S.importar(await f.text()); shell(); render(); toast("Backup importado"); } catch (err) { toast("Arquivo inválido"); } });
        $("#demo", root).addEventListener("click", () => { S.demo(); shell(); render(); toast("Exemplos carregados"); });
        $("#reset", root).addEventListener("click", async () => { if (confirm(S.servidor ? "Apagar todos os alunos, avaliações e registros? Uma cópia fica em dados\\backups." : S.nuvem ? "Apagar todos os alunos, avaliações, fotos e registros desta conta? Não dá para desfazer." : "Apagar todos os alunos, avaliações e registros deste navegador?")) { await S.reset(); shell(); render(); toast("Dados apagados"); } });
        const fs = $("#fsenha", root);
        if (fs) {
          fs.addEventListener("submit", async (e) => {
            e.preventDefault(); const a = $("#ns1").value, b = $("#ns2").value, er = $("#senhaErr");
            const prob = senhaFraca(a); if (prob) { er.textContent = prob; return; } if (a !== b) { er.textContent = "As duas senhas não são iguais."; return; }
            try { await S.Nuvem.novaSenha(a); e.target.reset(); er.textContent = ""; toast("Senha trocada"); } catch (err) { er.textContent = err.message; }
          });
          $("#sairConta", root).addEventListener("click", async () => { await S.Nuvem.sair(); aposSair(); });
        }
        const srv = $("#srv", root);
        if (srv && S.servidor) S.info().then((i) => {
          srv.innerHTML = `<div class="card-head"><h2>Servidor local</h2><span class="tag good"><span class="dot"></span>Ligado</span></div>
            <p class="muted small" style="margin-top:0">Para abrir no celular ou tablet, conecte no mesmo Wi-Fi e digite no navegador:</p>
            <div class="stack" style="gap:6px">${i.enderecos.length ? i.enderecos.map((u) => `<code class="addr">${esc(u)}</code>`).join("") : '<span class="muted small">Nenhuma rede Wi-Fi encontrada neste computador.</span>'}</div>
            ${(i.seguros || []).length ? `<p class="muted small" style="margin:14px 0 6px">Para a <b>câmera automática</b> no celular, use o endereço seguro. Na primeira vez o navegador avisa que o certificado é deste computador: toque em <b>Avançado</b> e em <b>Continuar</b>.</p><div class="stack" style="gap:6px">${i.seguros.map((u) => `<code class="addr">${esc(u)}</code>`).join("")}</div>` : ""}
            <dl class="kv" style="margin-top:16px"><dt>Aparelhos conectados</dt><dd>${i.aparelhos}</dd><dt>Pasta dos dados</dt><dd class="mono small">${esc(i.dados)}</dd><dt>Cópias diárias</dt><dd>${i.backups}</dd></dl>
            <hr class="sep"><form id="fpin"><h3 style="margin-bottom:12px">Trocar PIN</h3><div class="fields"><div class="field"><label for="pa">PIN atual</label><input type="password" inputmode="numeric" id="pa" autocomplete="current-password"></div><div class="field"><label for="pnv">Novo PIN</label><input type="password" inputmode="numeric" id="pnv" autocomplete="new-password" placeholder="4 a 8 números"></div></div>
            <div class="btn-row" style="margin-top:12px"><button class="btn" type="submit">Trocar PIN</button><button class="btn btn-ghost" type="button" id="sair">Sair deste aparelho</button></div><p class="field-error" id="pinErr" role="alert"></p></form>`;
          $("#fpin", srv).addEventListener("submit", async (e) => { e.preventDefault(); try { await S.trocarPin($("#pa").value, $("#pnv").value); S.audit("Alteração", "PIN", null, "PIN trocado"); S.save(); toast("PIN trocado. Os outros aparelhos vão pedir o novo PIN."); e.target.reset(); $("#pinErr").textContent = ""; } catch (err) { $("#pinErr").textContent = err.message; } });
          $("#sair", srv).addEventListener("click", async () => { await S.sair(); location.reload(); });
        }).catch(() => { srv.innerHTML = '<p class="muted">Não foi possível ler os dados do servidor.</p>'; });
      } };
  }

  /* ---------- Acesso na nuvem: entrar, primeiro acesso, esqueci a senha, nova senha ---------- */
  function senhaFraca(v) {
    if (!v || v.length < 8) return "Use pelo menos 8 caracteres.";
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Misture letras e números.";
    return "";
  }
  function telaNuvem(modo, aviso, conv) {
    // Link de convite: primeiro confere o código e descobre para quem é.
    if (modo === "convite" && conv === undefined) {
      $("#app").innerHTML = '<main class="gate"><div class="card gate-card gate-login"><p class="muted">Conferindo o convite…</p></div></main>';
      S.Nuvem.lerConvite().then((c) => telaNuvem("convite", aviso, c || null), () => telaNuvem("convite", aviso, null));
      return;
    }
    const valido = modo === "convite" && !!conv;
    const T = {
      login: { t: "Entrar", d: "Use o e-mail e a senha da sua conta. Novas contas são criadas só pelo link de convite que o administrador envia.", b: "Entrar" },
      convite: valido
        ? { t: "Criar sua conta", d: `Convite para ${conv.nome ? conv.nome.split(" ")[0] : "você"}. Crie a sua senha para entrar no Body Scan.`, b: "Criar conta" }
        : { t: "Convite inválido", d: "Este link de convite está errado, já foi usado ou venceu. Peça um link novo ao administrador.", b: "" },
      esqueci: { t: "Esqueci a senha", d: "Enviamos um link para o seu e-mail para criar uma senha nova.", b: "Enviar link" },
      "nova-senha": { t: "Crie a nova senha", d: "Escolha uma senha com pelo menos 8 caracteres, misturando letras e números.", b: "Salvar senha" },
      bloqueado: { t: "Acesso desativado", d: "Esta conta está desativada ou ainda não foi liberada. Fale com o administrador.", b: "" }
    }[modo];
    document.title = T.t + " · Body Scan";
    const email = ["login", "esqueci"].includes(modo) || valido;
    const senha = ["login", "nova-senha"].includes(modo) || valido;
    const dupla = modo === "nova-senha" || valido;
    $("#app").innerHTML = `<main class="gate"><form class="card gate-card gate-login" id="fn" novalidate>
      <span class="brand-mark" style="width:44px;height:44px">${ic("scan")}</span>
      <h1>${T.t}</h1><p class="muted">${T.d}</p>
      ${aviso ? `<p class="gate-aviso" role="status">${esc(aviso)}</p>` : ""}
      ${email ? `<div class="field"><label for="em">E-mail</label><input type="email" id="em" autocomplete="${valido ? "username" : "email"}" inputmode="email" required ${valido ? `value="${esc(conv.email)}" readonly aria-readonly="true"` : "autofocus"}>${valido ? '<small class="muted">O convite vale só para este e-mail.</small>' : ""}</div>` : ""}
      ${senha ? `<div class="field"><label for="se">${dupla ? "Senha nova" : "Senha"}</label><input type="password" id="se" autocomplete="${dupla ? "new-password" : "current-password"}" required ${email && !valido ? "" : "autofocus"}></div>` : ""}
      ${dupla ? '<div class="field"><label for="se2">Repita a senha</label><input type="password" id="se2" autocomplete="new-password" required></div>' : ""}
      <p class="field-error" id="nerr" role="alert"></p>
      ${T.b ? `<button class="btn btn-primary" type="submit">${T.b}</button>` : ""}
      <div class="gate-links">
        ${modo === "login" ? '<a href="#" data-ir="esqueci">Esqueci a senha</a>' : ""}
        ${modo === "esqueci" ? '<a href="#" data-ir="login">Voltar para entrar</a>' : ""}
        ${modo === "convite" ? '<a href="#" data-entrar>Já tenho conta: entrar</a>' : ""}
        ${modo === "bloqueado" ? '<a href="#" data-sair>Sair</a>' : ""}
      </div></form></main>`;
    $$("[data-ir]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); telaNuvem(a.dataset.ir); }));
    const en = $("[data-entrar]"); if (en) en.addEventListener("click", (e) => { e.preventDefault(); location.replace(location.pathname); });
    const sa = $("[data-sair]"); if (sa) sa.addEventListener("click", async (e) => { e.preventDefault(); await S.Nuvem.sair(); aposSair(); });
    $("#fn").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!T.b) return;
      const er = $("#nerr"), btn = $("#fn button[type=submit]"); er.textContent = "";
      const em = email ? $("#em").value.trim() : "", se = senha ? $("#se").value : "";
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { er.textContent = "Digite um e-mail válido."; return; }
      if (dupla) { const prob = senhaFraca(se); if (prob) { er.textContent = prob; return; } if (se !== $("#se2").value) { er.textContent = "As duas senhas não são iguais."; return; } }
      if (modo === "login" && !se) { er.textContent = "Digite a senha."; return; }
      btn.disabled = true;
      try {
        if (modo === "login") { await S.Nuvem.entrar(em, se); location.reload(); return; }
        if (valido) { const r = await S.Nuvem.cadastrar(em, se); if (!r.precisaConfirmar) { location.reload(); return; } telaNuvem("login", "Conta criada. Enviamos um link para " + em + ". Abra o e-mail, toque no link para confirmar e depois entre com a sua senha."); return; }
        if (modo === "esqueci") { await S.Nuvem.esqueci(em); telaNuvem("login", "Se este e-mail tiver conta, chega um link em alguns minutos. Confira também o spam."); return; }
        if (modo === "nova-senha") { await S.Nuvem.novaSenha(se); location.reload(); return; }
      } catch (err) { er.textContent = err.message; btn.disabled = false; }
    });
  }

  /* ---------- Equipe (só a conta master): liberar e desativar personais ---------- */
  // Telefone brasileiro só com números, com o 55 na frente (formato do wa.me).
  function foneWa(t) { let d = String(t || "").replace(/\D/g, ""); if (d.startsWith("0")) d = d.replace(/^0+/, ""); if (d.length === 10 || d.length === 11) d = "55" + d; return d.length >= 12 && d.length <= 13 ? d : ""; }
  function foneBR(t) { const d = foneWa(t).replace(/^55/, ""); return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : String(t || ""); }
  const venceu = (c) => !c.expira_em || new Date(c.expira_em) <= new Date();
  const validadeConvite = (c) => venceu(c) ? '<span class="tag bad">Link vencido</span>' : `<span class="tag">Link vale até ${new Date(c.expira_em).toLocaleDateString("pt-BR")}</span>`;
  function msgConvite(c) {
    return `Olá${c.nome ? ", " + c.nome.split(" ")[0] : ""}! Este é o seu convite para o Body Scan.\n\n1. Abra o link: ${S.Nuvem.linkConvite(c.token)}\n2. Toque em "Criar minha conta"\n3. Crie a sua senha (o e-mail ${c.email} já vem preenchido)\n4. Confirme pelo link que chega no seu e-mail (veja também o spam)\n\nO link é só seu, serve uma vez e vale até ${new Date(c.expira_em).toLocaleDateString("pt-BR")}. Depois é só entrar com e-mail e senha.`;
  }
  // Envio do convite: WhatsApp, e-mail e copiar link. Link vencido: só "Gerar link novo".
  const linksConvite = (c) => {
    if (!c.token || venceu(c)) return `<button type="button" class="btn btn-sm" data-renova="${esc(c.email)}">${ic("link")}Gerar link novo</button>`;
    const wa = foneWa(c.telefone), msg = msgConvite(c);
    return `${wa ? `<a class="btn btn-sm btn-wa" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ic("send")}WhatsApp</a>` : ""}<a class="btn btn-sm" href="mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent("Seu convite para o Body Scan")}&body=${encodeURIComponent(msg)}">${ic("send")}E-mail</a><button type="button" class="btn btn-sm btn-ghost" data-copia-link="${esc(S.Nuvem.linkConvite(c.token))}">${ic("copy")}Copiar link</button>`;
  };
  // Botões "Copiar link" e "Gerar link novo" dentro de um trecho da tela.
  function ligaConvites(box, depois) {
    $$("[data-copia-link]", box).forEach((b) => b.addEventListener("click", async () => { const t = b.dataset.copiaLink; try { await navigator.clipboard.writeText(t); toast("Link copiado"); } catch (e) { prompt("Copie o link do convite:", t); } }));
    $$("[data-renova]", box).forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Gerar um link novo? O link enviado antes para de funcionar.")) return;
      b.disabled = true;
      try { await S.Nuvem.renovarConvite(b.dataset.renova); S.audit("Novo link de convite", "Equipe", null, b.dataset.renova); S.save(); toast("Link novo gerado. Envie de novo."); } catch (err) { toast(err.message); }
      depois();
    }));
  }
  function Equipe() {
    return { title: "Equipe", html: `
      <header class="page-head"><div><p class="eyebrow">Conta master</p><h1>Equipe</h1><p class="lead">Cadastre o personal e envie o <b>link de convite</b>. Só quem recebe o link consegue criar conta: ele abre a página de apresentação, toca em <b>Criar minha conta</b>, cria a senha e passa a ver só os alunos dele. O link serve uma vez e vale 7 dias.</p></div></header>
      <div class="grid g-2">
        <form class="card" id="fconv" novalidate><h2 style="margin-bottom:16px">Convidar personal</h2><div class="fields wide">
          <div class="field"><label for="cn">Nome</label><input type="text" id="cn" autocomplete="off"></div>
          <div class="field"><label for="ce">E-mail</label><input type="email" id="ce" inputmode="email" autocomplete="off" required></div>
          <div class="field"><label for="ct">Telefone (WhatsApp)</label><input type="tel" id="ct" inputmode="tel" autocomplete="off" placeholder="(11) 98765-4321"></div></div>
          <p class="field-error" id="cerr" role="alert"></p>
          <div class="btn-row" style="margin-top:12px"><button class="btn btn-primary" type="submit">${ic("plus")}Gerar convite</button></div>
          <div id="convPronto" class="conv-pronto" hidden role="status"></div>
          <p class="muted small" style="margin:14px 0 0">Depois de gerar, os botões de WhatsApp e e-mail abrem a mensagem pronta com o link e o passo a passo. É só tocar em enviar.</p></form>
        <div class="card" id="eqConv"><h2 style="margin-bottom:8px">Aguardando primeiro acesso</h2><p class="muted">Carregando…</p></div>
        <div class="card" id="eqPerf" style="grid-column:1/-1"><h2 style="margin-bottom:8px">Contas</h2><p class="muted">Carregando…</p></div>
      </div>`,
      mount: (root) => {
        const carregar = async () => {
          let d; try { d = await S.Nuvem.equipe(); } catch (err) { $("#eqPerf", root).innerHTML = `<h2>Contas</h2><p class="field-error">${esc(err.message)}</p>`; return; }
          $("#eqConv", root).innerHTML = `<h2 style="margin-bottom:8px">Aguardando primeiro acesso</h2>${d.convites.length ? `<div class="list">${d.convites.map((c) => `<div class="list-item conv-item"><span><b>${esc(c.nome || c.email)}</b><br><span class="muted small">${esc(c.email)}${c.telefone ? " · " + esc(foneBR(c.telefone)) : ""}</span> ${c.token ? validadeConvite(c) : ""}</span><span class="btn-row conv-acoes">${linksConvite(c)}${c.token && !venceu(c) ? `<button type="button" class="btn btn-ghost btn-sm" data-renova="${esc(c.email)}">${ic("link")}Link novo</button>` : ""}<button type="button" class="btn btn-ghost btn-sm" data-ed-c="${esc(c.email)}">${ic("edit")}Editar</button><button type="button" class="btn btn-ghost btn-sm" data-rm="${esc(c.email)}">${ic("trash")}Cancelar</button></span></div>`).join("")}</div>` : '<p class="muted small" style="margin:0">Nenhum e-mail aguardando.</p>'}`;
          $("#eqPerf", root).innerHTML = `<h2 style="margin-bottom:8px">Contas</h2><div class="list">${d.perfis.map((p) => `<div class="list-item conv-item"><span><b>${esc(p.nome || p.email)}</b> <span class="tag ${p.papel === "master" ? "accent" : ""}">${p.papel === "master" ? "Master" : "Personal"}</span> ${p.ativo ? "" : '<span class="tag bad">Desativado</span>'}<br><span class="muted small">${esc(p.email)}${p.telefone ? " · " + esc(foneBR(p.telefone)) : ""}</span></span><span class="btn-row conv-acoes"><button type="button" class="btn btn-ghost btn-sm" data-ed-p="${esc(p.id)}">${ic("edit")}Editar</button>${p.papel === "master" ? "" : `<button type="button" class="btn ${p.ativo ? "btn-ghost" : ""} btn-sm" data-at="${esc(p.id)}" data-v="${p.ativo ? "0" : "1"}">${p.ativo ? "Desativar" : "Reativar"}</button>`}</span></div>`).join("")}</div>`;
          // Edição no próprio item: convite (nome, e-mail, telefone) ou conta (nome e telefone; o e-mail é o login)
          const editar = (item, reg, conta) => {
            item.innerHTML = `<form class="eq-edit" novalidate><div class="fields">
              <div class="field"><label>Nome</label><input type="text" name="nome" value="${esc(reg.nome || "")}"></div>
              <div class="field"><label>E-mail</label><input type="email" name="email" inputmode="email" value="${esc(reg.email)}" ${conta ? "disabled" : ""}>${conta ? '<small class="muted">O e-mail é o login. Para trocar, cancele esta conta e libere o e-mail novo.</small>' : ""}</div>
              <div class="field"><label>Telefone (WhatsApp)</label><input type="tel" name="telefone" inputmode="tel" value="${esc(reg.telefone ? foneBR(reg.telefone) : "")}" placeholder="(11) 98765-4321"></div></div>
              <p class="field-error" role="alert"></p>
              <div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Salvar</button><button class="btn btn-ghost btn-sm" type="button" data-volta>Cancelar</button></div></form>`;
            const f = $("form", item), er = $(".field-error", f);
            $("[data-volta]", f).addEventListener("click", carregar);
            $("input", f).focus();
            f.addEventListener("submit", async (e) => {
              e.preventDefault(); const fd = new FormData(f), tl = String(fd.get("telefone") || "").trim(), wa = foneWa(tl);
              if (tl && !wa) { er.textContent = "Telefone inválido. Use DDD e número."; return; }
              const em = conta ? reg.email : String(fd.get("email") || "").trim();
              if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { er.textContent = "Digite um e-mail válido."; return; }
              f.querySelector("[type=submit]").disabled = true;
              try {
                if (conta) await S.Nuvem.editarPerfil(reg.id, { nome: fd.get("nome"), telefone: wa });
                else await S.Nuvem.editarConvite(reg.email, { email: em, nome: fd.get("nome"), telefone: wa });
                S.audit("Alteração", "Equipe", null, em); S.save(); toast("Cadastro atualizado"); carregar();
              } catch (err) { er.textContent = err.message; f.querySelector("[type=submit]").disabled = false; }
            });
          };
          $$("[data-ed-c]", root).forEach((b) => b.addEventListener("click", () => editar(b.closest(".list-item"), d.convites.find((c) => c.email === b.dataset.edC), false)));
          $$("[data-ed-p]", root).forEach((b) => b.addEventListener("click", () => editar(b.closest(".list-item"), d.perfis.find((p) => p.id === b.dataset.edP), true)));
          ligaConvites($("#eqConv", root), carregar);
          $$("[data-rm]", root).forEach((b) => b.addEventListener("click", async () => { b.disabled = true; try { await S.Nuvem.removerConvite(b.dataset.rm); toast("Convite cancelado"); } catch (err) { toast(err.message); } carregar(); }));
          $$("[data-at]", root).forEach((b) => b.addEventListener("click", async () => {
            const ativar = b.dataset.v === "1";
            if (!ativar && !confirm("Desativar este personal? Ele não consegue mais entrar nem ver os alunos até você reativar.")) return;
            b.disabled = true; try { await S.Nuvem.definirAtivo(b.dataset.at, ativar); toast(ativar ? "Conta reativada" : "Conta desativada"); } catch (err) { toast(err.message); } carregar();
          }));
        };
        $("#fconv", root).addEventListener("submit", async (e) => {
          e.preventDefault(); const em = $("#ce").value.trim(), nm = $("#cn").value.trim(), tl = $("#ct").value.trim(), er = $("#cerr");
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { er.textContent = "Digite um e-mail válido."; return; }
          const wa = foneWa(tl); if (tl && !wa) { er.textContent = "Telefone inválido. Use DDD e número, por exemplo (11) 98765-4321."; return; }
          try {
            const c = await S.Nuvem.convidar(em, nm, wa); er.textContent = ""; e.target.reset();
            const pr = $("#convPronto", root);
            pr.hidden = false; pr.innerHTML = `<b>Convite criado para ${esc(nm || em)}.</b> Agora envie o link:<span class="btn-row" style="margin-top:10px">${linksConvite(c)}</span>`;
            ligaConvites(pr, carregar);
            S.audit("Convite", "Equipe", null, em); S.save(); carregar();
          } catch (err) { er.textContent = err.message; }
        });
        carregar();
      } };
  }

  /* ---------- Personais (só a conta master): o que cada profissional faz, mês a mês ---------- */
  const PP = { mes: "", prof: "todos", acao: "", dados: null, erro: "" };
  const mesesAte = (fim, n) => { const [y, m] = fim.split("-").map(Number), out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(y, m - 1 - i, 1); out.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0")); } return out; };
  const nomeMesCurto = (m) => new Date(m + "-15T12:00").toLocaleDateString("pt-BR", { month: "short" }).replace(".", "") + "/" + m.slice(2, 4);
  const nomeMesLongo = (m) => new Date(m + "-15T12:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const feita = (av) => av.status !== "rascunho";
  const mesLocal = (iso) => { if (!iso) return ""; if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso.slice(0, 7); const d = new Date(iso); return isNaN(d) ? "" : d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  const diasEntre = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5);
  const quandoBR = (iso) => iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

  // Números de um profissional num mês (avaliações contam quando não são rascunho, pela data da avaliação).
  function resumoProf(p, mes) {
    const d = p.db, hoje = hojeLocal();
    const ativos = d.alunos.filter((a) => a.status !== "inativo");
    const avs = d.avaliacoes.filter(feita);
    const ultimaDe = new Map(); for (const av of avs) if (!ultimaDe.has(av.alunoId) || av.data > ultimaDe.get(av.alunoId)) ultimaDe.set(av.alunoId, av.data);
    const atrasados = ativos.filter((a) => { const u = ultimaDe.get(a.id); return !u || diasEntre(u, hoje) > S.REAVALIAR_DIAS; }).length;
    const ultimaAcao = [d.auditoria[0] && d.auditoria[0].ts, p.atualizadoEm].filter(Boolean).sort().pop() || null;
    return {
      alunos: d.alunos.length, ativos: ativos.length, atrasados,
      novos: d.alunos.filter((a) => mesLocal(a.criadoEm) === mes).length,
      avMes: avs.filter((a) => (a.data || "").startsWith(mes)).length,
      avTotal: avs.length,
      anMes: d.anamneses.filter((a) => (a.data || "").startsWith(mes)).length,
      sesMes: d.sessoes.filter((s) => (s.data || "").startsWith(mes)).length,
      rascunhos: d.avaliacoes.filter((a) => !feita(a)).length,
      ultimaAcao, ultimaDe
    };
  }
  const nomeProf = (p) => (p.nome || p.email) + (p.voce ? " (você)" : "");

  function Personais() {
    if (!PP.mes) PP.mes = hojeLocal().slice(0, 7);
    return { title: "Personais", html: `
      <header class="page-head"><div><p class="eyebrow">Conta master</p><h1>Personais</h1><p class="lead">Tudo o que cada personal faz: alunos, avaliações por mês, anamneses, treinos e o registro de cada ação. Só leitura.</p></div>
        <div class="btn-row"><button type="button" class="btn" id="ppAtual">${ic("pulse")}Atualizar</button><button type="button" class="btn" id="ppCsv">${ic("download")}Baixar planilha</button></div></header>
      <div class="card pp-filtros" role="search" aria-label="Filtros">
        <div class="field"><label for="ppProf">Personal</label><select id="ppProf"><option value="todos">Todos os personais</option></select></div>
        <div class="field"><label for="ppMes">Mês</label><input type="month" id="ppMes" value="${esc(PP.mes)}" max="${hojeLocal().slice(0, 7)}"></div>
      </div>
      <div id="ppCorpo"><div class="card"><p class="muted" style="margin:0">Carregando os dados dos personais…</p></div></div>`,
      mount: (root) => {
        const corpo = $("#ppCorpo", root), selProf = $("#ppProf", root), selMes = $("#ppMes", root);
        const desenhar = () => {
          const lista = PP.dados || [];
          if (PP.prof !== "todos" && !lista.some((p) => p.id === PP.prof)) PP.prof = "todos";
          selProf.innerHTML = `<option value="todos">Todos os personais</option>` + lista.map((p) => `<option value="${esc(p.id)}">${esc(nomeProf(p))}${p.ativo ? "" : " (desativado)"}</option>`).join("");
          selProf.value = PP.prof;
          corpo.innerHTML = conteudo(lista);
          ligar();
        };
        const conteudo = (lista) => {
          const mes = PP.mes, um = PP.prof !== "todos", sel = um ? lista.filter((p) => p.id === PP.prof) : lista;
          const res = new Map(lista.map((p) => [p.id, resumoProf(p, mes)]));
          const soma = (k) => sel.reduce((s, p) => s + res.get(p.id)[k], 0);
          const meses = mesesAte(mes, 12);
          const anterior = mesesAte(mes, 2)[0];
          const avAnt = sel.reduce((s, p) => s + p.db.avaliacoes.filter((a) => feita(a) && (a.data || "").startsWith(anterior)).length, 0);
          const dif = soma("avMes") - avAnt;
          const kpis = `<div class="grid g-4 pp-kpis">
            <div class="card kpi"><div class="kpi-label">Avaliações em ${esc(nomeMesCurto(mes))}</div><div class="kpi-value">${soma("avMes")}</div><div class="kpi-foot">${dif === 0 ? "Igual ao mês anterior" : `${dif > 0 ? "+" : "−"}${Math.abs(dif)} em relação a ${esc(nomeMesCurto(anterior))}`}</div></div>
            <div class="card kpi"><div class="kpi-label">Alunos ativos</div><div class="kpi-value">${soma("ativos")}</div><div class="kpi-foot">${soma("novos") === 1 ? "1 aluno novo" : soma("novos") + " alunos novos"} no mês</div></div>
            <div class="card kpi"><div class="kpi-label">Reavaliação atrasada</div><div class="kpi-value">${soma("atrasados")}</div><div class="kpi-foot">Sem avaliação há mais de ${S.REAVALIAR_DIAS} dias</div></div>
            <div class="card kpi"><div class="kpi-label">Anamneses e treinos</div><div class="kpi-value">${soma("anMes")}<small>/ ${soma("sesMes")}</small></div><div class="kpi-foot">Anamneses / sessões no mês</div></div>
          </div>`;
          // Tabela por personal
          const linhas = sel.map((p) => { const r = res.get(p.id); return `<tr>
            <td><button type="button" class="link-btn" data-pp="${esc(p.id)}">${esc(nomeProf(p))}</button>${p.ativo ? "" : ' <span class="tag bad">Desativado</span>'}<br><span class="muted small">${esc(p.email)}</span></td>
            <td class="num">${r.ativos}<span class="muted small"> / ${r.alunos}</span></td>
            <td class="num"><b>${r.avMes}</b></td><td class="num">${r.anMes}</td><td class="num">${r.sesMes}</td><td class="num">${r.novos}</td>
            <td class="num">${r.atrasados ? `<span class="tag warn">${r.atrasados}</span>` : "0"}</td>
            <td class="mono small">${esc(quandoBR(r.ultimaAcao))}</td></tr>`; }).join("");
          const tabela = `<section class="card" aria-labelledby="pp-t1" style="margin-top:18px"><div class="card-head"><div><h2 id="pp-t1">Por personal em ${esc(nomeMesLongo(mes))}</h2><p class="muted small">Toque no nome para ver só os alunos e as ações daquele personal.</p></div></div>
            ${sel.length ? `<div class="table-wrap"><table class="pp-tab"><thead><tr><th>Personal</th><th class="num">Alunos ativos</th><th class="num">Avaliações</th><th class="num">Anamneses</th><th class="num">Sessões</th><th class="num">Alunos novos</th><th class="num">Reavaliação atrasada</th><th>Última ação</th></tr></thead><tbody>${linhas}</tbody>
            ${!um && sel.length > 1 ? `<tfoot><tr><th>Total</th><th class="num">${soma("ativos")}</th><th class="num">${soma("avMes")}</th><th class="num">${soma("anMes")}</th><th class="num">${soma("sesMes")}</th><th class="num">${soma("novos")}</th><th class="num">${soma("atrasados")}</th><th></th></tr></tfoot>` : ""}</table></div>` : '<p class="muted">Nenhum personal cadastrado. Libere o acesso em <a href="#/equipe">Equipe</a>.</p>'}</section>`;
          // Avaliações por mês (12 meses até o mês escolhido)
          const porMes = (p) => meses.map((m) => p.db.avaliacoes.filter((a) => feita(a) && (a.data || "").startsWith(m)).length);
          const mat = sel.map((p) => [p, porMes(p)]);
          const max = Math.max(1, ...mat.flatMap(([, v]) => v));
          const cel = (v, m) => `<td class="num pp-heat${m === mes ? " pp-sel" : ""}" style="--h:${(v / max).toFixed(2)}">${v || '<span class="muted">0</span>'}</td>`;
          const totMes = meses.map((_, i) => mat.reduce((s, [, v]) => s + v[i], 0));
          const matriz = `<section class="card" aria-labelledby="pp-t2" style="margin-top:18px"><div class="card-head"><div><h2 id="pp-t2">Avaliações por mês</h2><p class="muted small">Últimos 12 meses até ${esc(nomeMesLongo(mes))}. Quanto mais forte a cor, mais avaliações.</p></div></div>
            <div class="table-wrap"><table class="pp-mat"><thead><tr><th>Personal</th>${meses.map((m) => `<th class="num${m === mes ? " pp-sel" : ""}"><button type="button" class="link-btn" data-mes="${m}" aria-label="Ver ${esc(nomeMesLongo(m))}">${esc(nomeMesCurto(m))}</button></th>`).join("")}<th class="num">Total</th></tr></thead>
            <tbody>${mat.map(([p, v]) => `<tr><td>${esc(nomeProf(p))}</td>${v.map((x, i) => cel(x, meses[i])).join("")}<td class="num"><b>${v.reduce((s, x) => s + x, 0)}</b></td></tr>`).join("")}</tbody>
            ${mat.length > 1 ? `<tfoot><tr><th>Total</th>${totMes.map((x, i) => `<th class="num${meses[i] === mes ? " pp-sel" : ""}">${x}</th>`).join("")}<th class="num">${totMes.reduce((s, x) => s + x, 0)}</th></tr></tfoot>` : ""}</table></div></section>`;
          // Alunos
          const alunos = sel.flatMap((p) => p.db.alunos.map((a) => ({ p, a, r: res.get(p.id) }))).sort((x, y) => x.a.nome.localeCompare(y.a.nome, "pt-BR"));
          const hoje = hojeLocal();
          const alunosHtml = `<section class="card" aria-labelledby="pp-t3" style="margin-top:18px"><div class="card-head"><div><h2 id="pp-t3">Alunos ${um ? "de " + esc(nomeProf(sel[0])) : "de todos os personais"}</h2><p class="muted small">${alunos.length} alunos. Abrir a ficha mostra tudo do aluno, só para leitura.</p></div>
              <div class="field pp-busca"><label for="ppBusca" class="sr-only">Buscar aluno</label><input type="search" id="ppBusca" placeholder="Buscar aluno"></div></div>
            ${alunos.length ? `<div class="table-wrap"><table class="pp-alunos"><thead><tr><th>Aluno</th>${um ? "" : "<th>Personal</th>"}<th>Situação</th><th class="num">Avaliações</th><th class="num">No mês</th><th>Última avaliação</th><th>Reavaliação</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>
              ${alunos.map(({ p, a, r }) => {
                const avs = p.db.avaliacoes.filter((x) => feita(x) && x.alunoId === a.id), noMes = avs.filter((x) => (x.data || "").startsWith(mes)).length;
                const u = r.ultimaDe.get(a.id), dias = u ? diasEntre(u, hoje) : null, inativo = a.status === "inativo";
                const reav = inativo ? '<span class="muted">—</span>' : !u ? '<span class="tag bad">Nunca avaliado</span>' : dias > S.REAVALIAR_DIAS ? `<span class="tag warn">Atrasada ${dias - S.REAVALIAR_DIAS} d</span>` : `<span class="tag good">Em dia</span>`;
                return `<tr data-busca="${esc((a.nome + " " + nomeProf(p)).toLowerCase())}"><td><b>${esc(a.nome)}</b></td>${um ? "" : `<td class="small">${esc(nomeProf(p))}</td>`}<td>${inativo ? '<span class="tag">Inativo</span>' : '<span class="tag accent">Ativo</span>'}</td>
                  <td class="num">${avs.length}</td><td class="num">${noMes ? `<b>${noMes}</b>` : '<span class="muted">0</span>'}</td><td class="mono small">${u ? dataBR(u) : "—"}</td><td>${reav}</td>
                  <td><button type="button" class="btn btn-ghost btn-sm" data-abrir="${esc(p.id)}" data-aluno="${esc(a.id)}">Abrir ficha</button></td></tr>`;
              }).join("")}</tbody></table></div><p class="muted small pp-vazio" hidden>Nenhum aluno com esse nome.</p>` : '<p class="muted">Nenhum aluno cadastrado.</p>'}</section>`;
          // Avaliações feitas no mês
          const avsMes = sel.flatMap((p) => p.db.avaliacoes.filter((a) => feita(a) && (a.data || "").startsWith(mes)).map((av) => ({ p, av, al: p.db.alunos.find((x) => x.id === av.alunoId) }))).sort((x, y) => y.av.data.localeCompare(x.av.data));
          const avMesHtml = `<section class="card" aria-labelledby="pp-t4" style="margin-top:18px"><div class="card-head"><div><h2 id="pp-t4">Avaliações feitas em ${esc(nomeMesLongo(mes))}</h2><p class="muted small">${avsMes.length} avaliações${um ? "" : " de todos os personais"}.</p></div></div>
            ${avsMes.length ? `<div class="table-wrap"><table><thead><tr><th>Data</th><th>Aluno</th>${um ? "" : "<th>Personal</th>"}<th class="num">Peso</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>
              ${avsMes.map(({ p, av, al }) => `<tr><td class="mono small">${dataBR(av.data)}</td><td>${esc(al ? al.nome : "Aluno excluído")}</td>${um ? "" : `<td class="small">${esc(nomeProf(p))}</td>`}<td class="num mono">${S.n(av.peso) ? fmt(av.peso) + " kg" : "—"}</td>
                <td>${al ? `<button type="button" class="btn btn-ghost btn-sm" data-abrir="${esc(p.id)}" data-rel="${esc(av.id)}">Ver relatório</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : '<p class="muted" style="margin:0">Nenhuma avaliação neste mês.</p>'}</section>`;
          // Registro de ações
          const acoes = sel.flatMap((p) => p.db.auditoria.filter((l) => mesLocal(l.ts) === mes).map((l) => ({ p, l }))).sort((x, y) => (y.l.ts || "").localeCompare(x.l.ts || ""));
          const tipos = [...new Set(acoes.map((x) => x.l.acao))].sort();
          if (PP.acao && !tipos.includes(PP.acao)) PP.acao = "";
          const filtradas = acoes.filter((x) => !PP.acao || x.l.acao === PP.acao), mostrar = filtradas.slice(0, 300);
          const logHtml = `<section class="card" aria-labelledby="pp-t5" style="margin-top:18px"><div class="card-head"><div><h2 id="pp-t5">Tudo o que foi feito em ${esc(nomeMesLongo(mes))}</h2><p class="muted small">${filtradas.length} ações registradas${filtradas.length > mostrar.length ? `, mostrando as ${mostrar.length} mais recentes` : ""}: cadastros, alterações, exclusões, fotos, avaliações, treinos e relatórios.</p></div>
              ${tipos.length ? `<div class="field"><label for="ppAcao" class="sr-only">Tipo de ação</label><select id="ppAcao"><option value="">Todas as ações</option>${tipos.map((t) => `<option value="${esc(t)}" ${PP.acao === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div>` : ""}</div>
            ${mostrar.length ? `<div class="table-wrap"><table><thead><tr><th>Quando</th>${um ? "" : "<th>Personal</th>"}<th>Ação</th><th>O quê</th><th>Detalhe</th></tr></thead><tbody>
              ${mostrar.map(({ p, l }) => `<tr><td class="mono small">${esc(quandoBR(l.ts))}</td>${um ? "" : `<td class="small">${esc(nomeProf(p))}</td>`}<td><span class="tag ${l.acao === "Exclusão" ? "bad" : l.acao === "Criação" ? "good" : ""}">${esc(l.acao)}</span></td><td>${esc(l.entidade)}</td><td class="muted small">${esc(l.detalhe)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="muted" style="margin:0">Nenhuma ação registrada neste mês.</p>'}</section>`;
          return kpis + tabela + matriz + alunosHtml + avMesHtml + logHtml;
        };
        const ligar = () => {
          // No celular a tabela de meses abre já mostrando o mês escolhido (fica à direita).
          const mw = $(".pp-mat", corpo); if (mw) mw.parentElement.scrollLeft = mw.parentElement.scrollWidth;
          $$("[data-pp]", corpo).forEach((b) => b.addEventListener("click", () => { PP.prof = b.dataset.pp; desenhar(); $("#ppCorpo").scrollIntoView({ block: "start" }); }));
          $$("[data-mes]", corpo).forEach((b) => b.addEventListener("click", () => { PP.mes = b.dataset.mes; selMes.value = PP.mes; desenhar(); }));
          const ac = $("#ppAcao", corpo); if (ac) ac.addEventListener("change", () => { PP.acao = ac.value; desenhar(); $("#ppAcao").focus(); });
          const bu = $("#ppBusca", corpo);
          if (bu) bu.addEventListener("input", () => { const q = bu.value.trim().toLowerCase(); let n = 0; $$(".pp-alunos tbody tr", corpo).forEach((tr) => { const ok = !q || tr.dataset.busca.includes(q); tr.hidden = !ok; if (ok) n++; }); const v = $(".pp-vazio", corpo); if (v) v.hidden = n > 0; });
          $$("[data-abrir]", corpo).forEach((b) => b.addEventListener("click", async () => {
            b.disabled = true;
            try { await S.Nuvem.mudarVisao(b.dataset.abrir); } catch (err) { toast(err.message); b.disabled = false; return; }
            shell(); location.hash = b.dataset.rel ? "#/relatorio/" + b.dataset.rel : "#/aluno/" + b.dataset.aluno; render();
          }));
        };
        const carregar = async () => {
          try { PP.dados = await S.Nuvem.carteiras(); PP.erro = ""; } catch (err) { corpo.innerHTML = `<div class="card"><p class="field-error" style="margin:0">${esc(err.message)}</p></div>`; return; }
          desenhar();
        };
        selProf.addEventListener("change", () => { PP.prof = selProf.value; PP.acao = ""; desenhar(); });
        selMes.addEventListener("change", () => { if (/^\d{4}-\d{2}$/.test(selMes.value)) { PP.mes = selMes.value; desenhar(); } });
        $("#ppAtual", root).addEventListener("click", async (e) => { e.currentTarget.disabled = true; await carregar(); e.currentTarget.disabled = false; toast("Dados atualizados"); });
        $("#ppCsv", root).addEventListener("click", () => {
          if (!PP.dados) return;
          const lista = PP.prof === "todos" ? PP.dados : PP.dados.filter((p) => p.id === PP.prof), meses = mesesAte(PP.mes, 12);
          const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
          const linhas = [["Personal", "E-mail", "Alunos ativos", "Alunos total", "Alunos novos no mês", "Reavaliação atrasada", "Anamneses no mês", "Sessões no mês", ...meses.map((m) => "Avaliações " + m)].map(q).join(";")];
          for (const p of lista) { const r = resumoProf(p, PP.mes); linhas.push([nomeProf(p), p.email, r.ativos, r.alunos, r.novos, r.atrasados, r.anMes, r.sesMes, ...meses.map((m) => p.db.avaliacoes.filter((a) => feita(a) && (a.data || "").startsWith(m)).length)].map(q).join(";")); }
          const blob = new Blob(["﻿" + linhas.join("\r\n")], { type: "text/csv;charset=utf-8" });
          const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `personais-${PP.mes}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        });
        // Volta para os próprios dados (a tela lê tudo direto do banco).
        if (S.Nuvem.visao !== "meu") S.Nuvem.mudarVisao("meu").then(() => { const vs = $("#visaoSel"); if (vs) vs.value = "meu"; });
        if (PP.dados) desenhar();
        carregar();
      } };
  }

  /* ---------- Entrada com PIN (modo servidor) ---------- */
  function telaPin(criar) {
    document.title = "Entrar · Body Scan";
    $("#app").innerHTML = `<main class="gate"><form class="card gate-card" id="fg" novalidate>
      <span class="brand-mark" style="width:44px;height:44px">${ic("scan")}</span>
      <h1>${criar ? "Crie o PIN de acesso" : "Body Scan"}</h1>
      <p class="muted">${criar ? "Primeira vez neste servidor. O PIN protege os dados de saúde dos alunos e será pedido em cada aparelho." : "Digite o PIN para entrar."}</p>
      <div class="field"><label for="pin">${criar ? "Novo PIN (4 a 8 números)" : "PIN"}</label><input type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" id="pin" autocomplete="${criar ? "new-password" : "current-password"}" required autofocus></div>
      ${criar ? '<div class="field"><label for="pin2">Repita o PIN</label><input type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" id="pin2" autocomplete="new-password" required></div>' : ""}
      <p class="field-error" id="perr" role="alert"></p>
      <button class="btn btn-primary" type="submit">${criar ? "Criar PIN e entrar" : "Entrar"}</button></form></main>`;
    $("#fg").addEventListener("submit", async (e) => {
      e.preventDefault(); const pin = $("#pin").value.trim();
      if (!/^\d{4,8}$/.test(pin)) { $("#perr").textContent = "Use de 4 a 8 números."; return; }
      if (criar && pin !== $("#pin2").value.trim()) { $("#perr").textContent = "Os dois PINs não são iguais."; return; }
      try { await S.entrar(pin, criar); location.reload(); } catch (err) { $("#perr").textContent = err.message; $("#pin").select(); }
    });
  }

  /* Olho para mostrar ou esconder a senha em qualquer campo de senha (login, primeiro acesso, nova senha, PIN). */
  const OLHO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const OLHO_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.8 3.7M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';
  function olhosSenha(raiz) {
    $$('input[type="password"]:not([data-olho])', raiz || document).forEach((inp) => {
      inp.dataset.olho = "1";
      const w = document.createElement("span"); w.className = "senha-wrap";
      inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
      const b = document.createElement("button"); b.type = "button"; b.className = "senha-olho";
      b.setAttribute("aria-label", "Mostrar senha"); b.setAttribute("aria-pressed", "false"); b.innerHTML = OLHO;
      b.addEventListener("click", () => {
        const ver = inp.type === "password"; inp.type = ver ? "text" : "password";
        b.setAttribute("aria-pressed", String(ver)); b.setAttribute("aria-label", ver ? "Esconder senha" : "Mostrar senha");
        b.innerHTML = ver ? OLHO_X : OLHO; inp.focus();
      });
      w.appendChild(b);
    });
  }
  new MutationObserver(() => olhosSenha()).observe(document.documentElement, { childList: true, subtree: true });

  const emFormulario = () => /\/(avaliar|editar|anamnese|novo|sessao)$/.test(location.hash) || /^#\/avaliacao\//.test(location.hash);
  async function iniciar() {
    let st;
    try { st = await S.init(); } catch (e) { st = { precisa: null }; }
    if (st.modo === "nuvem" && st.precisa) return telaNuvem(st.precisa, st.erro);
    if (st.precisa) return telaPin(st.precisa === "criar-pin");
    // Conta master na nuvem começa pelo painel dos personais.
    if (S.nuvem && S.Nuvem.master && /^#?\/?(painel)?$/.test(location.hash)) history.replaceState(null, "", location.pathname + "#/personais");
    shell();
    window.addEventListener("hashchange", render);
    render();
    S.onRemote = () => {
      // Anamnese enviada pelo aluno enquanto a tela de anamnese dele está aberta: abre o resumo
      const ma = /^#\/aluno\/([^/]+)\/anamnese$/.exec(location.hash);
      const nova = ma && S.Q.anamneseDe(ma[1]);
      if (nova && nova.origem === "aluno" && Date.now() - new Date(nova.criadoEm).getTime() < 60000) { toast("O aluno enviou a anamnese"); location.hash = "#/aluno/" + ma[1] + "/saude"; return; }
      if (emFormulario()) toast("Dados atualizados em outro aparelho"); else { shell(); render(); }
    };
    if (S.nuvem) S.Nuvem.onSoLeitura = () => toast("Visão geral é só leitura. Escolha Meus alunos no menu para editar.");
    S.onStatus = (s) => { const el = $("#sync"); if (!el) return; el.dataset.s = s; el.children[1].textContent = { ok: S.nuvem ? "Salvo na nuvem" : "Salvo no computador", salvando: "Salvando…", erro: "Falha ao salvar, tentando de novo", offline: S.nuvem ? "Sem internet, tentando de novo" : "Sem conexão com o servidor" }[s] || s; };
  }
  iniciar();
})();
