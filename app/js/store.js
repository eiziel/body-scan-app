/* Body Scan — armazenamento e regras de cálculo.
   Dois modos:
   - Servidor local (aberto pelo iniciar.bat): dados em disco, fotos em arquivo, sincronização entre aparelhos.
   - Só navegador (index.html aberto direto): JSON em localStorage, fotos em IndexedDB.
   - Nuvem (Supabase, quando js/nuvem-config.js está preenchido): login por e-mail e senha,
     dados de cada personal numa linha própria do banco e fotos num armazenamento privado.
   Cada medida guarda valor + método (origem), conforme o "Projeto Scanner". */
(function () {
  "use strict";
  const KEY = "bodyscan.db.v1";

  const uid = (p) => p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const today = () => new Date().toISOString().slice(0, 10);

  const empty = () => ({
    versao: 1,
    profissional: { nome: "", registro: "", email: "", permissao: "administrador" },
    alunos: [], anamneses: [], avaliacoes: [], relatorios: [], sessoes: [], auditoria: [], excluidos: []
  });

  let db;
  function load() {
    try { db = JSON.parse(localStorage.getItem(KEY)) || empty(); } catch (e) { db = empty(); }
    for (const k of Object.keys(empty())) if (!(k in db)) db[k] = empty()[k];
    return db;
  }
  /* ---------- Modo servidor ---------- */
  const SRV = { ativo: false, rev: 0, enviando: false, sujo: false, timer: null, cliente: uid("cli"), onRemote: null, onStatus: null, status: "ok" };
  async function req(metodo, url, corpo, tipo) {
    const r = await fetch(url, { method: metodo, credentials: "same-origin", headers: Object.assign({ "X-Cliente": SRV.cliente }, corpo !== undefined ? { "Content-Type": tipo || "application/json" } : {}), body: corpo === undefined ? undefined : (typeof corpo === "string" ? corpo : JSON.stringify(corpo)) });
    if (r.status === 401 && !/\/api\/(login|pin)$/.test(url)) { location.reload(); throw new Error("Sessão expirada"); }
    const t = r.headers.get("content-type") || "";
    const data = t.includes("json") ? await r.json() : await r.text();
    if (!r.ok) throw new Error((data && data.erro) || "Erro " + r.status);
    return data;
  }
  function status(s) { SRV.status = s; if (SRV.onStatus) SRV.onStatus(s); }
  function normaliza(d) { for (const k of Object.keys(empty())) if (!(k in d)) d[k] = empty()[k]; return d; }
  async function enviar() {
    if (SRV.enviando) { SRV.sujo = true; return; }
    SRV.enviando = true; SRV.sujo = false; status("salvando");
    try {
      const r = await req("PUT", "/api/workspace", db);
      SRV.rev = r.rev;
      if (!SRV.sujo) { db = normaliza(r); }
      status("ok");
    } catch (e) { console.error(e); status("erro"); setTimeout(() => { SRV.sujo = true; finaliza(); }, 4000); }
    SRV.enviando = false; finaliza();
  }
  function finaliza() { if (SRV.sujo && !SRV.enviando) enviar(); }
  async function puxar() {
    const r = await req("GET", "/api/workspace");
    if (SRV.enviando || SRV.timer) return false; // há alteração local a caminho: o servidor devolve a versão mesclada
    db = normaliza(r); SRV.rev = r.rev; return true;
  }
  function escutar() {
    const es = new EventSource("/api/events");
    es.addEventListener("workspace", async (e) => {
      const d = JSON.parse(e.data);
      if (d.rev > SRV.rev && d.origem !== SRV.cliente) { if (await puxar() && SRV.onRemote) SRV.onRemote(); }
      status("ok");
    });
    es.onerror = () => status("offline");
  }

  /* ---------- Modo nuvem (Supabase) ---------- */
  const NUV = { visao: "meu", proprio: null, donos: [], onSoLeitura: null, ativo: false, cli: null, user: null, perfil: null, rev: 0, enviando: false, sujo: false, timer: null, recuperar: false, erroLink: "" };
  const COLECOES = ["alunos", "anamneses", "avaliacoes", "relatorios", "sessoes", "auditoria"];
  const carimbo = (r) => r.atualizadoEm || r.criadoEm || r.ts || "";
  /* Junta duas versões registro por registro (mesma regra do servidor local): vence a alteração mais nova
     e exclusões não "ressuscitam". */
  function mesclar(base, novo) {
    const out = Object.assign(empty(), base);
    const exc = new Map();
    for (const e of [...(base.excluidos || []), ...(novo.excluidos || [])]) exc.set(e.col + ":" + e.id, e);
    out.excluidos = [...exc.values()].slice(-5000);
    for (const col of COLECOES) {
      const m = new Map();
      for (const r of base[col] || []) if (r && r.id) m.set(r.id, r);
      for (const r of novo[col] || []) { if (!r || !r.id) continue; const at = m.get(r.id); if (!at || carimbo(r) >= carimbo(at)) m.set(r.id, r); }
      for (const id of m.keys()) if (exc.has(col + ":" + id)) m.delete(id);
      out[col] = [...m.values()];
    }
    out.auditoria.sort((a, b) => (b.ts || "").localeCompare(a.ts || "")); out.auditoria = out.auditoria.slice(0, 5000);
    if (novo.profissional && (novo.profissional.atualizadoEm || "") >= ((base.profissional || {}).atualizadoEm || "")) out.profissional = novo.profissional;
    return out;
  }
  const ERROS_NUVEM = [
    [/invalid login credentials/i, "E-mail ou senha incorretos."],
    [/email not confirmed/i, "Confirme o e-mail pelo link que enviamos antes de entrar."],
    [/database error saving new user|cadastro não autorizado/i, "Este link de convite não vale mais. Peça um link novo ao administrador."],
    [/user already registered/i, "Este e-mail já tem conta. Use Entrar ou Esqueci a senha."],
    [/password should be at least|weak password|password is too weak/i, "A senha precisa ter pelo menos 8 caracteres, com letras e números."],
    [/rate limit|too many/i, "Muitas tentativas seguidas. Espere alguns minutos e tente de novo."],
    [/same.*password|different from the old/i, "A nova senha precisa ser diferente da anterior."],
    [/failed to fetch|network/i, "Sem conexão com a internet."],
    [/duplicate key|already exists/i, "Este e-mail já está na lista."],
    [/row-level security|permission denied|somente a conta master/i, "Você não tem permissão para isso."]
  ];
  function erroNuvem(e) {
    const m = (e && (e.message || e.error_description || e.msg)) || String(e || "Erro");
    for (const [re, t] of ERROS_NUVEM) if (re.test(m)) return new Error(t);
    return new Error(m);
  }
  const ok = ({ data, error }) => { if (error) throw erroNuvem(error); return data; };
  // Só liga a nuvem em endereço https (GitHub Pages): aberto pelo arquivo ou pelo iniciar.bat, o sistema segue como antes.
  const nuvemConfig = () => { const c = window.BODYSCAN_NUVEM; return location.protocol === "https:" && c && c.url && c.chave && window.supabase && window.supabase.createClient ? c : null; };
  const voltarPara = () => location.origin + location.pathname;

  async function iniciarNuvem(c) {
    // Links de e-mail (confirmar cadastro, trocar senha) voltam com o token no endereço depois do "#".
    const h = location.hash;
    NUV.recuperar = /type=recovery/.test(h);
    // Link de convite: ?convite=<código>. Só por ele dá para criar conta.
    NUV.convite = new URLSearchParams(location.search).get("convite") || "";
    const me = /error_description=([^&]+)/.exec(h); NUV.erroLink = me ? decodeURIComponent(me[1].replace(/\+/g, " ")) : "";
    NUV.cli = window.supabase.createClient(c.url, c.chave, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit", storageKey: "bodyscan.nuvem.sessao" } });
    NUV.ativo = true;
    NUV.cli.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") NUV.recuperar = true; if (ev === "SIGNED_OUT" && NUV.user) location.reload(); });
    const { data } = await NUV.cli.auth.getSession();
    if (/access_token=|error_description=|error=/.test(h)) history.replaceState(null, "", location.pathname + "#/painel");
    const sessao = data && data.session;
    if (NUV.convite) return { modo: "nuvem", precisa: "convite" };
    if (!sessao) return { modo: "nuvem", precisa: "login", erro: NUV.erroLink ? "O link expirou ou já foi usado. Peça outro." : "" };
    NUV.user = sessao.user;
    if (NUV.recuperar) return { modo: "nuvem", precisa: "nova-senha" };
    NUV.perfil = ok(await NUV.cli.from("perfis").select("*").eq("id", NUV.user.id).maybeSingle());
    if (!NUV.perfil || !NUV.perfil.ativo) return { modo: "nuvem", precisa: "bloqueado" };
    let ws = ok(await NUV.cli.from("workspaces").select("dados,rev").eq("dono", NUV.user.id).maybeSingle());
    if (!ws) {
      const base = empty(); base.profissional.nome = NUV.perfil.nome || ""; base.profissional.email = NUV.perfil.email;
      base.profissional.permissao = NUV.perfil.papel === "master" ? "administrador" : "profissional";
      ws = ok(await NUV.cli.from("workspaces").insert({ dono: NUV.user.id, dados: base, rev: 1 }).select("dados,rev").single());
    }
    db = normaliza(ws.dados || empty()); NUV.rev = ws.rev || 0;
    // Outro aparelho pode ter salvo: confere ao voltar para a tela e a cada 30 s.
    const conferir = () => { if (!document.hidden) puxarNuvem(); };
    document.addEventListener("visibilitychange", conferir);
    setInterval(conferir, 30000);
    return { modo: "nuvem", precisa: null };
  }
  async function puxarNuvem() {
    if (NUV.enviando || NUV.timer || NUV.visao !== "meu") return;
    try {
      const r = ok(await NUV.cli.from("workspaces").select("dados,rev").eq("dono", NUV.user.id).maybeSingle());
      if (r && r.rev > NUV.rev && !NUV.enviando && !NUV.timer) { db = normaliza(r.dados); NUV.rev = r.rev; if (SRV.onRemote) SRV.onRemote(); }
      status("ok");
    } catch (e) { status("offline"); }
  }
  async function enviarNuvem() {
    if (NUV.enviando) { NUV.sujo = true; return; }
    NUV.enviando = true; NUV.sujo = false; status("salvando");
    try {
      for (let tent = 0; tent < 3; tent++) {
        const agora = new Date().toISOString();
        const r = ok(await NUV.cli.from("workspaces").update({ dados: db, rev: NUV.rev + 1, atualizado_em: agora }).eq("dono", NUV.user.id).eq("rev", NUV.rev).select("rev"));
        if (r && r.length) { NUV.rev = r[0].rev; break; }
        // Outro aparelho salvou antes: junta as duas versões e tenta de novo.
        const remoto = ok(await NUV.cli.from("workspaces").select("dados,rev").eq("dono", NUV.user.id).single());
        db = normaliza(mesclar(normaliza(remoto.dados), db)); NUV.rev = remoto.rev;
        if (SRV.onRemote) SRV.onRemote();
      }
      status("ok");
    } catch (e) { console.error(e); status("erro"); setTimeout(() => { NUV.sujo = true; finalizaNuvem(); }, 5000); }
    NUV.enviando = false; finalizaNuvem();
  }
  function finalizaNuvem() { if (NUV.sujo && !NUV.enviando) enviarNuvem(); }

  const Nuvem = {
    entrar: async (email, senha) => { ok(await NUV.cli.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha })); },
    // Quem abriu o link: e-mail e nome do convite (vazio se o link estiver errado ou vencido).
    lerConvite: async () => {
      if (!NUV.convite) return null;
      const r = ok(await NUV.cli.rpc("ver_convite", { codigo: NUV.convite }));
      return (r && r[0]) || null;
    },
    cadastrar: async (email, senha) => {
      const { data: s } = await NUV.cli.auth.getSession();
      if (s && s.session) { try { await NUV.cli.auth.signOut({ scope: "local" }); } catch (e) {} }
      const d = ok(await NUV.cli.auth.signUp({ email: email.trim().toLowerCase(), password: senha, options: { emailRedirectTo: voltarPara(), data: { convite: NUV.convite } } }));
      NUV.convite = ""; history.replaceState(null, "", location.pathname + "#/painel");
      return { precisaConfirmar: !(d && d.session) };
    },
    // O link vai para a página de apresentação: a raiz do site quando o app está em /app/, senão a pasta site/.
    linkConvite: (token) => { const dir = location.pathname.replace(/[^/]*$/, ""); return location.origin + (/\/app\/$/.test(dir) ? dir.slice(0, -4) : dir + "site/") + "?convite=" + encodeURIComponent(token); },
    esqueci: async (email) => { ok(await NUV.cli.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: voltarPara() })); },
    novaSenha: async (senha) => { ok(await NUV.cli.auth.updateUser({ password: senha })); NUV.recuperar = false; },
    sair: async () => { NUV.user = null; try { await NUV.cli.auth.signOut(); } catch (e) {} location.reload(); },
    // Área da conta master
    equipe: async () => {
      const [perfis, convites] = await Promise.all([
        NUV.cli.from("perfis").select("*").order("criado_em").then(ok),
        NUV.cli.from("convites").select("*").order("criado_em").then(ok)
      ]);
      return { perfis, convites };
    },
    convidar: async (email, nome, telefone) => {
      const r = await NUV.cli.from("convites").insert({ email: email.trim().toLowerCase(), nome: (nome || "").trim() || null, telefone: telefone || null, criado_por: NUV.user.id }).select("*").single();
      if (r.error && /telefone|token|expira_em/i.test(r.error.message || "")) throw new Error("Falta atualizar o banco: rode de novo o arquivo supabase.sql no SQL Editor do Supabase.");
      const c = ok(r); if (!c || !c.token) throw new Error("Falta atualizar o banco: rode de novo o arquivo supabase.sql no SQL Editor do Supabase.");
      return c;
    },
    renovarConvite: async (email) => {
      const r = ok(await NUV.cli.rpc("renovar_convite", { e: email }));
      if (!r || !r[0]) throw new Error("Convite não encontrado. Atualize a página.");
      return r[0];
    },
    editarConvite: async (emailAntigo, d) => {
      const r = await NUV.cli.from("convites").update({ email: d.email.trim().toLowerCase(), nome: (d.nome || "").trim() || null, telefone: d.telefone || null }).eq("email", emailAntigo).select("email");
      ok(r); if (!r.data || !r.data.length) throw new Error("Não foi possível salvar. Atualize a página e tente de novo.");
    },
    editarPerfil: async (id, d) => {
      const r = await NUV.cli.from("perfis").update({ nome: (d.nome || "").trim() || null, telefone: d.telefone || null }).eq("id", id).select("id");
      ok(r); if (!r.data || !r.data.length) throw new Error("Não foi possível salvar. Atualize a página e tente de novo.");
    },
    removerConvite: async (email) => { ok(await NUV.cli.from("convites").delete().eq("email", email)); },
    definirAtivo: async (id, ativo) => { ok(await NUV.cli.from("perfis").update({ ativo }).eq("id", id)); },
    renomear: async (nome) => { ok(await NUV.cli.from("perfis").update({ nome }).eq("id", NUV.user.id)); NUV.perfil.nome = nome; },
    get ativo() { return NUV.ativo; }, get perfil() { return NUV.perfil; }, get email() { return NUV.user && NUV.user.email; },
    get master() { return !!(NUV.perfil && NUV.perfil.papel === "master"); },
    get visao() { return NUV.visao; }, set onSoLeitura(f) { NUV.onSoLeitura = f; },
    // Visão da master: "meu" (os próprios alunos, editável), "todos" ou o id de um profissional (só leitura).
    mudarVisao: async (v) => {
      if (!NUV.proprio) NUV.proprio = db;
      if (v === "meu") { db = NUV.proprio; NUV.visao = "meu"; NUV.proprio = null; puxarNuvem(); return; }
      if (NUV.timer || NUV.enviando) { clearTimeout(NUV.timer); NUV.timer = null; await enviarNuvem(); }
      const [wss, perfis] = await Promise.all([NUV.cli.from("workspaces").select("dono,dados").then(ok), NUV.cli.from("perfis").select("id,nome,email").then(ok)]);
      const nomeDe = new Map(perfis.map((p) => [p.id, p.id === NUV.user.id ? (p.nome || "Você") + " (você)" : p.nome || p.email]));
      NUV.donos = wss.map((w) => w.dono);
      const junto = empty(); junto.profissional = Object.assign({}, (NUV.proprio || db).profissional);
      for (const w of wss) {
        if (v !== "todos" && w.dono !== v) continue;
        const d = normaliza(w.dados || empty()), prof = nomeDe.get(w.dono) || "Profissional";
        for (const col of COLECOES) for (const r of d[col] || []) junto[col].push(col === "alunos" ? Object.assign({}, r, { _dono: w.dono, _prof: prof }) : r);
      }
      junto.auditoria.sort((a, b) => (b.ts || "").localeCompare(a.ts || ""));
      db = junto; NUV.visao = v;
    },
    profissionais: async () => ok(await NUV.cli.from("perfis").select("id,nome,email,papel,ativo").order("criado_em")),
    // Painel dos personais (master): os dados de cada profissional separados, só para leitura.
    carteiras: async () => {
      if (NUV.visao === "meu" && (NUV.timer || NUV.enviando)) { clearTimeout(NUV.timer); NUV.timer = null; await enviarNuvem(); }
      const [wss, perfis] = await Promise.all([NUV.cli.from("workspaces").select("dono,dados,atualizado_em").then(ok), NUV.cli.from("perfis").select("id,nome,email,papel,ativo,telefone,criado_em").order("criado_em").then(ok)]);
      const porDono = new Map(wss.map((w) => [w.dono, w]));
      return perfis.map((p) => { const w = porDono.get(p.id); return Object.assign({}, p, { voce: p.id === NUV.user.id, atualizadoEm: w ? w.atualizado_em : null, db: normaliza(w && w.dados ? JSON.parse(JSON.stringify(w.dados)) : empty()) }); });
    }
  };

  /* Decide o modo e prepara os dados. Devolve { modo, precisa: null | "criar-pin" | "pin" } */
  async function init() {
    if (location.protocol.startsWith("http")) {
      try {
        const h = await fetch("/api/health", { credentials: "same-origin" }).then((r) => r.json());
        if (h && h.app === "Body Scan") {
          SRV.ativo = true;
          if (!h.pin) return { modo: "servidor", precisa: "criar-pin" };
          if (!h.autenticado) return { modo: "servidor", precisa: "pin" };
          const r = await req("GET", "/api/workspace"); db = normaliza(r); SRV.rev = r.rev; escutar();
          return { modo: "servidor", precisa: null };
        }
      } catch (e) { /* sem servidor: segue no modo navegador */ }
    }
    const nc = nuvemConfig();
    if (nc) return iniciarNuvem(nc);
    load();
    return { modo: "navegador", precisa: null };
  }
  async function entrar(pin, criar) { await req("POST", criar ? "/api/pin" : "/api/login", { pin }); }
  async function trocarPin(atual, novo) { await req("PUT", "/api/pin", { atual, novo }); }
  async function sair() { await req("POST", "/api/logout", {}); }
  async function info() { return SRV.ativo ? req("GET", "/api/info") : null; }

  function save() {
    if (NUV.ativo && NUV.visao !== "meu") { if (NUV.onSoLeitura) NUV.onSoLeitura(); return; }
    if (NUV.ativo) { if (!NUV.user) return; clearTimeout(NUV.timer); status("salvando"); NUV.timer = setTimeout(() => { NUV.timer = null; enviarNuvem(); }, 600); return; }
    if (SRV.ativo) { clearTimeout(SRV.timer); status("salvando"); SRV.timer = setTimeout(() => { SRV.timer = null; enviar(); }, 250); return; }
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { alertQuota(); }
  }
  window.addEventListener("beforeunload", (e) => { if ((SRV.ativo && (SRV.timer || SRV.enviando)) || (NUV.ativo && (NUV.timer || NUV.enviando))) { e.preventDefault(); e.returnValue = ""; } });
  function alertQuota() { console.warn("Armazenamento cheio. Exporte um backup e remova dados antigos."); }

  function audit(acao, entidade, id, detalhe) {
    db.auditoria.unshift({ id: uid("log"), ts: new Date().toISOString(), usuario: db.profissional.nome || "Profissional", acao, entidade, ref: id || null, detalhe: detalhe || "" });
    if (db.auditoria.length > 2000) db.auditoria.length = 2000;
  }

  /* ---------- Catálogos ---------- */
  const OBJETIVOS = {
    emagrecimento: "Emagrecimento",
    hipertrofia: "Hipertrofia",
    condicionamento: "Condicionamento",
    saude: "Saúde e qualidade de vida",
    performance: "Performance esportiva",
    reabilitacao: "Retorno pós-lesão"
  };

  const PERIMETROS = [
    ["pescoco", "Pescoço"], ["ombros", "Ombros"], ["torax", "Tórax"],
    ["cintura", "Cintura"], ["abdomen", "Abdômen"], ["quadril", "Quadril"],
    ["bracoD", "Braço dir."], ["bracoE", "Braço esq."],
    ["antebracoD", "Antebraço dir."], ["antebracoE", "Antebraço esq."],
    ["coxaD", "Coxa dir."], ["coxaE", "Coxa esq."],
    ["panturrilhaD", "Panturrilha dir."], ["panturrilhaE", "Panturrilha esq."]
  ];
  const METODOS = ["Fita métrica", "Scanner 3D", "Estimativa por foto", "Informado pelo aluno"];

  const DOBRAS = [
    ["peitoral", "Peitoral"], ["axilar", "Axilar média"], ["triceps", "Tríceps"],
    ["subescapular", "Subescapular"], ["abdominal", "Abdominal"], ["suprailiaca", "Suprailíaca"], ["coxa", "Coxa"]
  ];

  const BIO = [
    ["gordura", "Gordura corporal", "%"], ["massaMagra", "Massa magra", "kg"],
    ["massaMuscular", "Massa muscular", "kg"], ["agua", "Água corporal", "%"],
    ["visceral", "Gordura visceral", "nível"], ["tmb", "Taxa metabólica basal", "kcal"],
    ["massaOssea", "Massa óssea", "kg"], ["idadeMetabolica", "Idade metabólica", "anos"]
  ];

  const POSTURAL = [
    ["cabecaAnteriorizada", "Cabeça anteriorizada"], ["ombrosProtusos", "Ombros protusos"],
    ["ombroDesnivel", "Desnível de ombros"], ["hipercifose", "Hipercifose torácica"],
    ["hiperlordose", "Hiperlordose lombar"], ["escoliose", "Indício de escoliose"],
    ["pelveDesnivel", "Desnível pélvico"], ["valgoJoelho", "Joelho valgo"],
    ["varoJoelho", "Joelho varo"], ["recurvato", "Joelho em hiperextensão"], ["peChato", "Pé plano"]
  ];
  const GRAUS = { 1: "Leve", 2: "Moderado", 3: "Acentuado" };

  /* Exercícios corretivos por desvio. Ponto de partida para o profissional ajustar, não prescrição fechada.
     tipo: mob = mobilidade, along = alongamento, forca = fortalecimento/controle */
  const CORRETIVOS = {
    cabecaAnteriorizada: { foco: "Reposicionar a cabeça sobre os ombros", ex: [["Retração cervical (queixo para trás)", "3 × 10, segurando 5 s", "forca"], ["Flexores profundos do pescoço, deitado", "3 × 8, segurando 10 s", "forca"], ["Alongamento de peitoral menor na porta", "3 × 30 s", "along"]] },
    ombrosProtusos: { foco: "Abrir o peito e fortalecer as costas altas", ex: [["Face pull com elástico ou polia", "3 × 15", "forca"], ["Remada baixa com pausa de 2 s", "3 × 12", "forca"], ["Y-T-W no banco inclinado", "2 × 8 de cada letra", "forca"], ["Alongamento de peitoral na porta", "3 × 30 s", "along"]] },
    ombroDesnivel: { foco: "Equilibrar a altura dos ombros", ex: [["Encolhimento unilateral do lado mais baixo", "3 × 12", "forca"], ["Caminhada do fazendeiro unilateral", "3 × 30 m", "forca"], ["Alongamento do trapézio superior do lado mais alto", "3 × 30 s", "along"]] },
    hipercifose: { foco: "Ganhar extensão torácica", ex: [["Extensão torácica no rolo", "2 × 10", "mob"], ["Livro aberto (rotação torácica deitado)", "2 × 8 de cada lado", "mob"], ["Remada com pausa na contração", "3 × 12", "forca"], ["Prancha com retração das escápulas", "3 × 30 s", "forca"]] },
    hiperlordose: { foco: "Controlar a pelve e soltar os flexores do quadril", ex: [["Ponte de glúteo", "3 × 12", "forca"], ["Dead bug", "3 × 10 de cada lado", "forca"], ["Retroversão pélvica deitado", "2 × 15", "mob"], ["Alongamento de flexores do quadril em afundo", "3 × 30 s de cada lado", "along"]] },
    escoliose: { foco: "Estabilidade do tronco; confirmar com médico ou fisioterapeuta", ex: [["Prancha lateral", "3 × 20 a 30 s de cada lado", "forca"], ["Perdigueiro (bird dog)", "3 × 10 de cada lado", "forca"], ["Alongamento lateral do tronco", "2 × 30 s de cada lado", "along"]] },
    pelveDesnivel: { foco: "Equilibrar a estabilidade lateral do quadril", ex: [["Elevação pélvica unilateral (hip hike) no degrau", "3 × 12 do lado mais baixo", "forca"], ["Abdução de quadril deitado de lado", "3 × 15", "forca"], ["Prancha lateral", "3 × 30 s de cada lado", "forca"], ["Alongamento do quadrado lombar", "2 × 30 s", "along"]] },
    valgoJoelho: { foco: "Fortalecer glúteo médio e controlar o joelho", ex: [["Caminhada lateral com miniband", "3 × 12 passos para cada lado", "forca"], ["Ostra (clamshell) com elástico", "3 × 15", "forca"], ["Agachamento com miniband nos joelhos", "3 × 10", "forca"], ["Descida controlada do step", "3 × 8 de cada perna", "forca"]] },
    varoJoelho: { foco: "Equilibrar adutores e abdutores", ex: [["Adução de quadril com bola entre os joelhos", "3 × 15", "forca"], ["Agachamento sumô controlado", "3 × 10", "forca"], ["Alongamento de TFL e banda iliotibial", "2 × 30 s de cada lado", "along"]] },
    recurvato: { foco: "Controle do joelho em extensão", ex: [["Mesa flexora", "3 × 12", "forca"], ["Agachamento parcial com pausa sem travar o joelho", "3 × 10", "forca"], ["Equilíbrio unipodal com joelho levemente flexionado", "3 × 30 s de cada perna", "forca"]] },
    peChato: { foco: "Ativar o arco do pé", ex: [["Pé curto (short foot)", "3 × 10, segurando 5 s", "forca"], ["Elevação de panturrilha com bola entre os calcanhares", "3 × 12", "forca"], ["Puxar a toalha com os dedos", "2 × 1 min", "forca"]] },
    assimetria: { foco: "Reduzir a diferença entre os lados", ex: [["Exercícios unilaterais começando pelo lado menor", "mesmas séries dos dois lados", "forca"], ["Uma série extra só no lado menor", "por 4 a 6 semanas", "forca"]] }
  };
  const TIPOS_EX = { mob: "Mobilidade", along: "Alongamento", forca: "Fortalecimento" };

  /* Simetria entre os lados: diferença em cm e em % do maior lado. */
  const PARES = [["braco", "Braço"], ["antebraco", "Antebraço"], ["coxa", "Coxa"], ["panturrilha", "Panturrilha"]];
  function simetria(av) {
    const itens = PARES.map(([k, t]) => {
      const d = pv(av, k + "D"), e = pv(av, k + "E");
      if (!d || !e) return null;
      const dif = +(d - e).toFixed(1), pct = +(Math.abs(d - e) / Math.max(d, e) * 100).toFixed(1);
      return { k, t, d, e, dif, pct, nivel: pct < 3 ? "good" : pct <= 5 ? "warn" : "bad" };
    }).filter(Boolean);
    const indice = itens.length ? +(100 - itens.reduce((s, x) => s + x.pct, 0) / itens.length).toFixed(1) : null;
    return { itens, indice };
  }

  /* Plano corretivo da avaliação: desvios marcados + assimetrias acima de 5%. */
  function planoCorretivo(av) {
    if (!av) return [];
    const post = av.postural || {}, grau = post.grau || {};
    const out = POSTURAL.filter(([k]) => post[k] && CORRETIVOS[k]).map(([k, t]) => ({ k, t, grau: +grau[k] || 0, ...CORRETIVOS[k] }));
    const sim = simetria(av).itens.filter((x) => x.nivel === "bad");
    if (sim.length) out.push({ k: "assimetria", t: "Assimetria de " + sim.map((x) => `${x.t.toLowerCase()} (${x.dif > 0 ? "direito" : "esquerdo"} ${x.pct.toString().replace(".", ",")}% maior)`).join(", "), grau: 0, ...CORRETIVOS.assimetria });
    return out.sort((a, b) => b.grau - a.grau);
  }

  const ANAMNESE = [
    { k: "doencas", t: "Doenças diagnosticadas", hint: "Hipertensão, diabetes, cardiopatias…", tipo: "texto" },
    { k: "medicamentos", t: "Medicamentos em uso", tipo: "texto" },
    { k: "cirurgias", t: "Cirurgias e lesões anteriores", tipo: "texto" },
    { k: "dores", t: "Dores ou limitações atuais", hint: "Local, intensidade e quando aparece", tipo: "texto" },
    { k: "liberacao", t: "Possui liberação médica para atividade física?", tipo: "sn" },
    { k: "fuma", t: "Fuma?", tipo: "sn" },
    { k: "alcool", t: "Consumo de álcool", tipo: "op", op: ["Não bebe", "Ocasional", "Semanal", "Frequente"] },
    { k: "sono", t: "Horas de sono por noite", tipo: "num", unit: "h" },
    { k: "atividade", t: "Nível de atividade atual", tipo: "op", op: ["Sedentário", "Leve", "Moderado", "Intenso"] },
    { k: "frequencia", t: "Dias disponíveis para treinar", tipo: "num", unit: "dias" },
    { k: "alimentacao", t: "Rotina alimentar", hint: "Refeições por dia, restrições, acompanhamento nutricional", tipo: "texto" },
    { k: "observacoes", t: "Observações", tipo: "texto" }
  ];

  /* PAR-Q (Questionário de Prontidão para Atividade Física). Qualquer "Sim" pede liberação médica. */
  const PARQ = [
    "Algum médico já disse que você tem problema de coração e que só deve fazer atividade física com supervisão de profissionais de saúde?",
    "Você sente dor no peito quando faz atividade física?",
    "No último mês, você sentiu dor no peito ao praticar atividade física?",
    "Você perde o equilíbrio por causa de tontura ou já perdeu a consciência?",
    "Você tem algum problema nos ossos ou articulações que pode piorar com atividade física?",
    "Você toma hoje algum remédio para pressão alta ou para o coração?",
    "Você sabe de algum outro motivo para não fazer atividade física?"
  ];
  /* Mapa de dor: região -> intensidade 0 a 10, guardada em respostas["dor_" + região]. */
  const REGIOES = [
    ["cervical", "Pescoço / cervical"], ["ombroD", "Ombro direito"], ["ombroE", "Ombro esquerdo"],
    ["cotovelo", "Cotovelo"], ["punho", "Punho / mão"], ["toracica", "Costas (meio)"],
    ["lombar", "Lombar"], ["quadril", "Quadril"], ["joelhoD", "Joelho direito"],
    ["joelhoE", "Joelho esquerdo"], ["tornozelo", "Tornozelo / pé"]
  ];
  const parqPositivas = (r) => PARQ.map((_, i) => i + 1).filter((i) => r && r["parq" + i] === "Sim");
  const doresDe = (r) => REGIOES.map(([k, t]) => ({ k, t, v: n((r || {})["dor_" + k]) })).filter((x) => x.v !== null && x.v > 0);

  /* Protocolos de dobras (Jackson e Pollock). Pollock 3 usa dobras diferentes por sexo. */
  const PROTOCOLOS = {
    pollock3: { nome: "Pollock 3 dobras", dobras: (sexo) => sexo === "F" ? ["triceps", "suprailiaca", "coxa"] : ["peitoral", "abdominal", "coxa"] },
    pollock7: { nome: "Pollock 7 dobras", dobras: () => DOBRAS.map(([k]) => k) }
  };

  /* ---------- Cálculos ---------- */
  const idade = (nasc, ref) => {
    if (!nasc) return null;
    const a = new Date(nasc), b = ref ? new Date(ref) : new Date();
    let y = b.getFullYear() - a.getFullYear();
    if (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate())) y--;
    return y;
  };
  const n = (v) => (v === "" || v === null || v === undefined || isNaN(+v)) ? null : +v;
  const pv = (av, k) => av && av.perimetros && av.perimetros[k] ? n(av.perimetros[k].v) : null;

  /* Densidade corporal por Jackson e Pollock (3 ou 7 dobras) e % de gordura por Siri. */
  function gorduraDobras(av, aluno) {
    const d = av.dobras && av.dobras.valores; if (!d) return null;
    const prot = PROTOCOLOS[(av.dobras && av.dobras.protocolo)] ? av.dobras.protocolo : "pollock7";
    const vals = PROTOCOLOS[prot].dobras(aluno.sexo).map((k) => n(d[k]));
    if (vals.some((v) => v === null || v <= 0)) return null;
    const s = vals.reduce((a, b) => a + b, 0);
    const age = idade(aluno.nasc, av.data) || 30;
    const F = aluno.sexo === "F";
    const dc = prot === "pollock3"
      ? (F ? 1.0994921 - 0.0009929 * s + 0.0000023 * s * s - 0.0001392 * age : 1.10938 - 0.0008267 * s + 0.0000016 * s * s - 0.0002574 * age)
      : (F ? 1.097 - 0.00046971 * s + 0.00000056 * s * s - 0.00012828 * age : 1.112 - 0.00043499 * s + 0.00000055 * s * s - 0.00028826 * age);
    const g = (495 / dc) - 450;
    if (!(g > 1 && g < 70)) return null;
    return { v: +g.toFixed(1), soma: +s.toFixed(1), prot, nome: PROTOCOLOS[prot].nome };
  }
  const pollock7 = (av, aluno) => { const g = gorduraDobras({ data: av.data, dobras: { protocolo: "pollock7", valores: av.dobras && av.dobras.valores } }, aluno); return g ? g.v : null; };

  /* Fórmula da Marinha dos EUA (Hodgdon e Beckett): % de gordura a partir de pescoço, cintura/abdômen, quadril e altura. */
  function navy(sexo, alt, pesc, cint, abd, quad) {
    if (!alt || !pesc) return null;
    const L = Math.log10; let g;
    if (sexo === "F") { const c = cint || abd; if (!c || !quad || c + quad - pesc <= 0) return null; g = 495 / (1.29579 - 0.35004 * L(c + quad - pesc) + 0.22100 * L(alt)) - 450; }
    else { const c = abd || cint; if (!c || c - pesc <= 0) return null; g = 495 / (1.0324 - 0.19077 * L(c - pesc) + 0.15456 * L(alt)) - 450; }
    return g > 2 && g < 65 ? +g.toFixed(1) : null;
  }

  /* Métricas derivadas de uma avaliação: cada uma com valor e origem. */
  function metricas(av, aluno) {
    const m = {};
    const peso = n(av.peso), alt = n(av.altura);
    if (peso) m.peso = { v: peso, o: "Balança" };
    if (peso && alt) m.imc = { v: +(peso / Math.pow(alt / 100, 2)).toFixed(1), o: "Calculado" };
    const cin = pv(av, "cintura"), qua = pv(av, "quadril");
    if (cin && qua) m.rcq = { v: +(cin / qua).toFixed(2), o: "Calculado" };
    if (cin && alt) m.rce = { v: +(cin / alt).toFixed(2), o: "Calculado" };
    const bio = av.bio || {};
    const gBio = n(bio.gordura), gDob = gorduraDobras(av, aluno);
    if (gBio !== null) m.gordura = { v: gBio, o: "Bioimpedância · " + (bio.aparelho || "manual") };
    else if (gDob !== null) m.gordura = { v: gDob.v, o: "Dobras · " + gDob.nome };
    else {
      const gNavy = navy(aluno.sexo, alt, pv(av, "pescoco"), pv(av, "cintura"), pv(av, "abdomen"), pv(av, "quadril"));
      if (gNavy !== null) m.gordura = { v: gNavy, o: "Estimativa pelas medidas · Marinha EUA" };
    }
    if (m.gordura && peso) {
      m.massaGorda = { v: +(peso * m.gordura.v / 100).toFixed(1), o: "Calculado" };
      m.massaMagra = n(bio.massaMagra) !== null ? { v: n(bio.massaMagra), o: "Bioimpedância" } : { v: +(peso - m.massaGorda.v).toFixed(1), o: "Calculado" };
    }
    for (const [k] of BIO) if (k !== "gordura" && k !== "massaMagra" && n(bio[k]) !== null) m[k] = { v: n(bio[k]), o: "Bioimpedância" };
    for (const [k] of PERIMETROS) { const v = pv(av, k); if (v !== null) m[k] = { v, o: av.perimetros[k].metodo || "Fita métrica" }; }
    return m;
  }

  /* Direção desejada por objetivo: "down" melhora quando cai, "up" quando sobe, "neutral" só informa. */
  function direcao(metric, objetivo) {
    const always = { gordura: "down", massaGorda: "down", visceral: "down", cintura: "down", abdomen: "down", rcq: "down", rce: "down", massaMagra: "up", massaMuscular: "up", agua: "up", idadeMetabolica: "down" };
    if (always[metric]) return always[metric];
    const muscular = ["ombros", "torax", "bracoD", "bracoE", "antebracoD", "antebracoE", "coxaD", "coxaE", "panturrilhaD", "panturrilhaE", "tmb"];
    if (objetivo === "emagrecimento") {
      if (metric === "peso" || metric === "imc" || metric === "quadril") return "down";
    }
    if (objetivo === "hipertrofia") {
      if (muscular.includes(metric) || metric === "peso") return "up";
    }
    return "neutral";
  }

  function classe(metric, objetivo, delta) {
    if (delta === null || Math.abs(delta) < 1e-9) return "flat";
    const d = direcao(metric, objetivo);
    if (d === "neutral") return "neutral";
    return (d === "down" ? delta < 0 : delta > 0) ? "good" : "bad";
  }

  const ROTULOS = Object.assign(
    { peso: ["Peso", "kg"], imc: ["IMC", "kg/m²"], rcq: ["Relação cintura/quadril", ""], rce: ["Relação cintura/altura", ""], massaGorda: ["Massa gorda", "kg"] },
    Object.fromEntries(BIO.map(([k, t, u]) => [k, [t, u]])),
    Object.fromEntries(PERIMETROS.map(([k, t]) => [k, [t, "cm"]]))
  );
  const GRUPOS = [
    ["Composição corporal", ["peso", "imc", "gordura", "massaGorda", "massaMagra", "massaMuscular", "agua", "visceral", "tmb", "idadeMetabolica", "massaOssea"]],
    ["Índices de risco", ["rcq", "rce"]],
    ["Perimetria", PERIMETROS.map(([k]) => k)]
  ];

  function classificaIMC(v) {
    if (v == null) return "";
    if (v < 18.5) return "Abaixo do peso"; if (v < 25) return "Normal"; if (v < 30) return "Sobrepeso";
    if (v < 35) return "Obesidade I"; if (v < 40) return "Obesidade II"; return "Obesidade III";
  }
  function classificaGordura(v, sexo) {
    if (v == null) return "";
    const t = sexo === "F" ? [21, 25, 32] : [14, 18, 25];
    if (v < t[0]) return "Faixa atlética"; if (v < t[1]) return "Faixa boa"; if (v < t[2]) return "Faixa média"; return "Faixa elevada";
  }

  /* Faixas de referência para a leitura da bioimpedância (zonas da barra na tela). */
  function faixasBio(k, sexo, idadeAnos) {
    const F = sexo === "F";
    if (k === "gordura") { const t = F ? [21, 25, 32] : [14, 18, 25]; return { min: F ? 10 : 5, max: F ? 45 : 38, zonas: [[t[0], "good", "Atlética"], [t[1], "good", "Boa"], [t[2], "warn", "Média"], [Infinity, "bad", "Elevada"]] }; }
    if (k === "imc") return { min: 15, max: 42, zonas: [[18.5, "warn", "Abaixo"], [25, "good", "Normal"], [30, "warn", "Sobrepeso"], [Infinity, "bad", "Obesidade"]] };
    if (k === "visceral") return { min: 1, max: 20, zonas: [[10, "good", "Normal"], [15, "warn", "Alto"], [Infinity, "bad", "Muito alto"]] };
    if (k === "agua") { const t = F ? [45, 60] : [50, 65]; return { min: 35, max: 75, zonas: [[t[0], "warn", "Baixa"], [t[1], "good", "Adequada"], [Infinity, "neutral", "Alta"]] }; }
    if (k === "idadeMetabolica" && idadeAnos) return { min: Math.max(10, idadeAnos - 20), max: idadeAnos + 20, zonas: [[idadeAnos + 0.5, "good", "Igual ou abaixo da idade"], [Infinity, "warn", "Acima da idade"]] };
    return null;
  }
  function zonaDe(v, fx) { if (v === null || !fx) return null; return fx.zonas.find(([ate]) => v < ate) || fx.zonas[fx.zonas.length - 1]; }

  /* ---------- Conferência dos valores digitados ----------
     erro  = valor impossível (provável erro de digitação): impede concluir a avaliação.
     aviso = valor incomum ou mudança grande desde a avaliação anterior: só pede conferência. */
  const LIM_PER = { pescoco: [25, 55], ombros: [75, 150], torax: [65, 145], cintura: [50, 150], abdomen: [55, 160], quadril: [70, 160], braco: [17, 55], antebraco: [15, 42], coxa: [33, 85], panturrilha: [24, 55] };
  const LIM_BIO = { gordura: [4, 55, 2, 75], massaMagra: [20, 110, 10, 150], massaMuscular: [10, 70, 5, 100], agua: [35, 75, 20, 85], visceral: [1, 25, 1, 59], tmb: [800, 3500, 500, 5000], massaOssea: [1, 6, 0.5, 9], idadeMetabolica: [12, 90, 8, 110] };
  function validar(av, aluno, anterior) {
    const out = {};
    const chk = (path, v, soft, hard, unit, nome) => {
      if (v === null) return;
      const u = unit ? " " + unit : "";
      if (v < hard[0] || v > hard[1]) out[path] = { nivel: "erro", m: `${nome}: ${String(v).replace(".", ",")}${u} está fora do possível. Confira a digitação.` };
      else if (v < soft[0] || v > soft[1]) out[path] = { nivel: "aviso", m: `${nome}: ${String(v).replace(".", ",")}${u} é incomum. Confira.` };
    };
    const largo = (a, b) => [a * 0.6, b * 1.5];
    chk("peso", n(av.peso), [35, 180], [20, 300], "kg", "Peso");
    chk("altura", n(av.altura), [140, 210], [100, 230], "cm", "Altura");
    for (const [k, t] of PERIMETROS) {
      const lim = LIM_PER[k.replace(/[DE]$/, "")]; const v = pv(av, k);
      if (lim) chk(`perimetros.${k}.v`, v, lim, largo(lim[0], lim[1]), "cm", t);
    }
    for (const [k, t] of DOBRAS) chk(`dobras.valores.${k}`, n(((av.dobras || {}).valores || {})[k]), [3, 50], [1, 80], "mm", "Dobra " + t.toLowerCase());
    const bio = av.bio || {};
    for (const [k, t, u] of BIO) { const L = LIM_BIO[k]; if (L) chk(`bio.${k}`, n(bio[k]), [L[0], L[1]], [L[2], L[3]], u, t); }
    const peso = n(av.peso);
    for (const k of ["massaMagra", "massaMuscular"]) if (peso && n(bio[k]) !== null && n(bio[k]) >= peso) out[`bio.${k}`] = { nivel: "erro", m: `${k === "massaMagra" ? "Massa magra" : "Massa muscular"} não pode ser maior que o peso (${String(peso).replace(".", ",")} kg).` };
    // lados muito diferentes costumam ser erro de digitação
    for (const [a, b] of [["bracoD", "bracoE"], ["antebracoD", "antebracoE"], ["coxaD", "coxaE"], ["panturrilhaD", "panturrilhaE"]]) {
      const x = pv(av, a), y = pv(av, b);
      if (x && y && Math.abs(x - y) / Math.max(x, y) > 0.15 && !out[`perimetros.${b}.v`]) out[`perimetros.${b}.v`] = { nivel: "aviso", m: `Diferença de ${Math.abs(x - y).toFixed(1).replace(".", ",")} cm entre os lados. Confira se não é erro de digitação.` };
    }
    // mudança grande desde a avaliação anterior
    if (anterior) {
      const dias = Math.max(1, (new Date(av.data) - new Date(anterior.data)) / 864e5);
      const lim = dias <= 60 ? 0.08 : 0.15;
      const comp = (path, v, w, nome, u, minAbs) => {
        if (v === null || w === null || out[path]) return;
        const d = v - w;
        if (Math.abs(d) / w > lim && Math.abs(d) >= minAbs) out[path] = { nivel: "aviso", m: `${nome} ${d > 0 ? "subiu" : "caiu"} ${Math.abs(d).toFixed(1).replace(".", ",")} ${u} desde ${anterior.data.split("-").reverse().join("/")}. Confira.` };
      };
      comp("peso", peso, n(anterior.peso), "Peso", "kg", 2);
      comp("altura", n(av.altura), n(anterior.altura), "Altura", "cm", 2);
      for (const [k, t] of PERIMETROS) comp(`perimetros.${k}.v`, pv(av, k), pv(anterior, k), t, "cm", 2);
    }
    return out;
  }

  /* Alertas: assimetria (>1,5 cm ou >5%), RCQ de risco, restrições na anamnese. */
  function alertas(aluno, av, anamnese) {
    const out = [];
    if (av) {
      for (const [a, b, nome] of [["bracoD", "bracoE", "braços"], ["coxaD", "coxaE", "coxas"], ["panturrilhaD", "panturrilhaE", "panturrilhas"], ["antebracoD", "antebracoE", "antebraços"]]) {
        const x = pv(av, a), y = pv(av, b);
        if (x && y) { const d = Math.abs(x - y); if (d >= 1.5 || d / Math.max(x, y) > 0.05) out.push({ t: "warn", m: `Assimetria de ${d.toFixed(1)} cm entre ${nome} (${x > y ? "direito maior" : "esquerdo maior"}).` }); }
      }
      const m = metricas(av, aluno);
      const lim = aluno.sexo === "F" ? 0.85 : 0.95;
      if (m.rcq && m.rcq.v >= lim) out.push({ t: "bad", m: `Relação cintura/quadril ${m.rcq.v.toFixed(2)} acima da referência (${lim}).` });
      if (m.rce && m.rce.v >= 0.5) out.push({ t: "warn", m: `Relação cintura/altura ${m.rce.v.toFixed(2)} indica risco cardiometabólico.` });
      const post = av.postural || {};
      const desv = POSTURAL.filter(([k]) => post[k]).map(([k, t]) => t.toLowerCase() + (post.grau && GRAUS[post.grau[k]] ? ` (${GRAUS[post.grau[k]].toLowerCase()})` : ""));
      if (desv.length) out.push({ t: "warn", m: `Desvios posturais: ${desv.join(", ")}.` });
      const r = av.analise && av.analise.restricoes;
      if (r) out.push({ t: "bad", m: `Restrição registrada: ${r}` });
    }
    if (anamnese) {
      const a = anamnese.respostas || {};
      const pq = parqPositivas(a);
      if (pq.length) out.push({ t: "bad", m: `PAR-Q com ${pq.length === 1 ? "resposta positiva" : pq.length + " respostas positivas"} (pergunta ${pq.join(", ")}): pedir liberação médica antes de esforço intenso.` });
      if (a.liberacao === "Não") out.push({ t: "bad", m: "Sem liberação médica para atividade física." });
      const dr = doresDe(a);
      const fortes = dr.filter((x) => x.v >= 7), leves = dr.filter((x) => x.v < 7);
      if (fortes.length) out.push({ t: "bad", m: `Dor forte relatada: ${fortes.map((x) => `${x.t.toLowerCase()} (${x.v}/10)`).join(", ")}.` });
      if (leves.length) out.push({ t: "warn", m: `Dor relatada: ${leves.map((x) => `${x.t.toLowerCase()} (${x.v}/10)`).join(", ")}.` });
      if (a.dores) out.push({ t: "warn", m: `Dor ou limitação descrita: ${a.dores}` });
    }
    return out;
  }

  /* ---------- Consultas ---------- */
  const Q = {
    aluno: (id) => db.alunos.find((a) => a.id === id),
    avaliacao: (id) => db.avaliacoes.find((a) => a.id === id),
    avaliacoesDe: (alunoId) => db.avaliacoes.filter((a) => a.alunoId === alunoId).sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm)),
    anamneseDe: (alunoId) => db.anamneses.filter((a) => a.alunoId === alunoId).sort((a, b) => b.data.localeCompare(a.data))[0] || null,
    anamnesesDe: (alunoId) => db.anamneses.filter((a) => a.alunoId === alunoId).sort((a, b) => b.data.localeCompare(a.data)),
    sessoesDe: (alunoId) => db.sessoes.filter((x) => x.alunoId === alunoId).sort((a, b) => a.data.localeCompare(b.data) || (a.inicio || "").localeCompare(b.inicio || "")),
    relatoriosDe: (avId) => db.relatorios.filter((r) => r.avaliacaoId === avId).sort((a, b) => b.versao - a.versao)
  };

  /* ---------- Sessão ao vivo ----------
     Séries: carga (kg), repetições, PSE (0 a 10) e feita. Tonelagem = soma de carga × reps das séries feitas.
     Carga interna da sessão (Foster): PSE da sessão (CR-10) × duração em minutos. */
  const EXERCICIOS = {
    "Inferiores": ["Agachamento livre", "Agachamento goblet", "Leg press 45°", "Afundo", "Búlgaro", "Levantamento terra", "Stiff", "Cadeira extensora", "Mesa flexora", "Elevação pélvica", "Panturrilha em pé"],
    "Empurrar": ["Supino reto", "Supino inclinado halteres", "Desenvolvimento", "Flexão de braço", "Paralelas", "Tríceps corda", "Elevação lateral"],
    "Puxar": ["Puxada frontal", "Remada curvada", "Remada baixa", "Barra fixa", "Face pull", "Rosca direta", "Rosca martelo"],
    "Core e condicionamento": ["Prancha", "Prancha lateral", "Dead bug", "Pallof press", "Bicicleta ergométrica", "Esteira", "Remo ergômetro", "Corda naval"]
  };
  const PSE = ["Repouso", "Muito, muito leve", "Leve", "Moderado", "Um pouco pesado", "Pesado", "Pesado", "Muito pesado", "Muito pesado", "Muito, muito pesado", "Máximo"];
  /* Zonas de frequência cardíaca. FC máx. estimada por Tanaka (208 − 0,7 × idade).
     Com FC de repouso, usa reserva (Karvonen); sem ela, % da FC máx. */
  function zonasFC(aluno, fcRep) {
    const id = idade(aluno.nasc); if (!id) return null;
    const max = Math.round(208 - 0.7 * id), rep = n(fcRep);
    const f = (p) => Math.round(rep ? rep + (max - rep) * p : max * p);
    const Z = [["Z1", "Recuperação", .5, .6], ["Z2", "Aeróbio leve", .6, .7], ["Z3", "Aeróbio", .7, .8], ["Z4", "Limiar", .8, .9], ["Z5", "Máximo", .9, 1]];
    return { max, rep, metodo: rep ? "Karvonen (reserva)" : "% da FC máxima", zonas: Z.map(([z, nome, a, b]) => ({ z, nome, min: f(a), max: f(b) })) };
  }
  const zonaFC = (bpm, zf) => !zf || !bpm ? null : (zf.zonas.find((z) => bpm < z.max) || zf.zonas[4]);
  function resumoSessao(s) {
    let ton = 0, series = 0, reps = 0, pses = [];
    for (const ex of s.exercicios || []) for (const se of ex.series || []) {
      if (!se.feita) continue; series++;
      const r = n(se.reps) || 0, c = n(se.carga) || 0; reps += r; ton += r * c;
      if (n(se.pse) !== null) pses.push(n(se.pse));
    }
    const min = Math.round((s.duracaoSeg || 0) / 60);
    const pse = n(s.pse);
    return { tonelagem: Math.round(ton), series, reps, minutos: min, pseSeries: pses.length ? +(pses.reduce((a, b) => a + b, 0) / pses.length).toFixed(1) : null, carga: pse !== null ? Math.round(pse * min) : null };
  }
  /* Carga semanal e razão aguda:crônica (últimos 7 dias ÷ média semanal dos últimos 28). */
  function cargaTreino(alunoId, hoje) {
    hoje = hoje || today();
    const ss = Q.sessoesDe(alunoId).map((s) => ({ s, d: diasEntre(s.data, hoje), r: resumoSessao(s) })).filter((x) => x.d >= 0);
    const soma = (ini, fim) => ss.filter((x) => x.d >= ini && x.d < fim).reduce((t, x) => t + (x.r.carga || 0), 0);
    const semanas = Array.from({ length: 8 }, (_, i) => ({ ini: somaDias(hoje, -7 * (i + 1) + 1), carga: soma(7 * i, 7 * (i + 1)), sessoes: ss.filter((x) => x.d >= 7 * i && x.d < 7 * (i + 1)).length, ton: ss.filter((x) => x.d >= 7 * i && x.d < 7 * (i + 1)).reduce((t, x) => t + x.r.tonelagem, 0) })).reverse();
    const aguda = soma(0, 7), cronica = soma(0, 28) / 4;
    const acwr = cronica > 0 && ss.some((x) => x.d >= 21) ? +(aguda / cronica).toFixed(2) : null;
    return { semanas, aguda, cronica: Math.round(cronica), acwr, nivel: acwr === null ? null : acwr > 1.5 ? "bad" : acwr > 1.3 || acwr < 0.8 ? "warn" : "good", total28: ss.filter((x) => x.d < 28).length };
  }

  /* ---------- Análise de evolução ----------
     Junta avaliações e sessões: ritmo de mudança por mês, o que aconteceu entre cada par de avaliações
     (quantos treinos, carga média) e uma tendência linear da gordura até a próxima reavaliação. */
  const fmtBR = (v, d = 1) => (+v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  function analise(aluno, ate) {
    let avs = Q.avaliacoesDe(aluno.id).filter((a) => a.status === "concluida");
    if (ate) avs = avs.filter((a) => a.data <= ate);
    if (!avs.length) return null;
    const ms = avs.map((a) => metricas(a, aluno)), ult = avs[avs.length - 1], pri = avs[0];
    const val = (m, k) => (m[k] ? m[k].v : null);
    const ses = Q.sessoesDe(aluno.id);
    const KS = ["peso", "gordura", "massaGorda", "massaMagra", "massaMuscular", "cintura", "abdomen", "quadril"];
    // Entre avaliações
    const trechos = avs.slice(1).map((av, i) => {
      const de = avs[i].data, dias = diasEntre(de, av.data);
      const ss = ses.filter((s) => s.data > de && s.data <= av.data), r = ss.map(resumoSessao);
      const d = Object.fromEntries(KS.map((k) => { const a = val(ms[i], k), b = val(ms[i + 1], k); return [k, a !== null && b !== null ? +(b - a).toFixed(1) : null]; }));
      return { de, ate: av.data, dias, sessoes: ss.length, porSemana: dias ? +(ss.length / (dias / 7)).toFixed(1) : 0, cargaSem: dias && ss.length ? Math.round(r.reduce((t, x) => t + (x.carga || 0), 0) / (dias / 7)) : null, ton: r.reduce((t, x) => t + x.tonelagem, 0), d };
    });
    // Ritmo por 30 dias, da primeira à última
    const total = diasEntre(pri.data, ult.data);
    const ritmo = Object.fromEntries(KS.map((k) => { const a = val(ms[0], k), b = val(ms[ms.length - 1], k); return [k, a !== null && b !== null ? { total: +(b - a).toFixed(1), mes: total ? +((b - a) / total * 30).toFixed(2) : null, de: a, ate: b } : null]; }));
    // Tendência da gordura: regressão linear nos últimos 4 pontos
    const pts = avs.map((a, i) => [diasEntre(pri.data, a.data), val(ms[i], "gordura")]).filter((p) => p[1] !== null).slice(-4);
    let projecao = null;
    if (pts.length >= 3) {
      const nn = pts.length, sx = pts.reduce((t, p) => t + p[0], 0), sy = pts.reduce((t, p) => t + p[1], 0), sxx = pts.reduce((t, p) => t + p[0] * p[0], 0), sxy = pts.reduce((t, p) => t + p[0] * p[1], 0);
      const b = (nn * sxy - sx * sy) / (nn * sxx - sx * sx), a0 = (sy - b * sx) / nn;
      const alvo = somaDias(ult.data, REAVALIAR_DIAS), dx = diasEntre(pri.data, alvo);
      projecao = { data: alvo, v: +(a0 + b * dx).toFixed(1), porMes: +(b * 30).toFixed(2), pontos: pts.length };
    }
    // Resumo em linguagem simples
    const frases = [];
    const r = ritmo, obj = aluno.objetivo;
    if (avs.length < 2) frases.push(`Primeira avaliação registrada em ${pri.data.split("-").reverse().join("/")}. A evolução aparece a partir da próxima.`);
    else {
      const meses = Math.max(1, Math.round(total / 30));
      if (r.peso) frases.push(`Em ${meses} ${meses === 1 ? "mês" : "meses"}, o peso ${r.peso.total < 0 ? "caiu" : r.peso.total > 0 ? "subiu" : "ficou estável em"} ${r.peso.total ? fmtBR(Math.abs(r.peso.total)) + " kg" : fmtBR(r.peso.ate) + " kg"}.`);
      if (r.massaGorda && r.massaMagra) {
        const g = r.massaGorda.total, mm = r.massaMagra.total;
        if (g < 0 && mm > 0.3) frases.push(`Recomposição corporal: ${fmtBR(mm)} kg a mais de massa magra e ${fmtBR(Math.abs(g))} kg a menos de gordura.`);
        else if (g < 0 && mm >= -0.3) frases.push(`A perda veio de gordura (${fmtBR(Math.abs(g))} kg a menos) e a massa magra foi preservada.`);
        else if (g < 0 && mm < -0.3) frases.push(`Saíram ${fmtBR(Math.abs(g))} kg de gordura, mas também ${fmtBR(Math.abs(mm))} kg de massa magra: vale reforçar proteína e treino de força.`);
        else if (g > 0 && mm > 0) frases.push(`Ganhou ${fmtBR(mm)} kg de massa magra e ${fmtBR(g)} kg de gordura.`);
        else if (g > 0) frases.push(`A gordura subiu ${fmtBR(g)} kg no período.`);
      }
      if (r.cintura && Math.abs(r.cintura.total) >= 0.5) frases.push(`A cintura ${r.cintura.total < 0 ? "diminuiu" : "aumentou"} ${fmtBR(Math.abs(r.cintura.total))} cm.`);
      const t = trechos[trechos.length - 1];
      if (t && t.sessoes) frases.push(`Desde a avaliação anterior foram ${t.sessoes} treinos registrados (${fmtBR(t.porSemana)} por semana).`);
      if (projecao && r.gordura) frases.push(`Mantido o ritmo atual, a gordura deve ficar perto de ${fmtBR(projecao.v)}% na próxima reavaliação.`);
    }
    return { avs, ms, trechos, ritmo, projecao, frases, objetivo: obj };
  }

  /* ---------- Triagem do Centro de Comando ----------
     Pontua cada aluno com o que o sistema já registra (nada inventado):
     saúde (PAR-Q, dor, liberação, restrição), prazos (anamnese e reavaliação)
     e evolução (piora desde a avaliação anterior, assimetria, desvio acentuado). */
  const REAVALIAR_DIAS = 45, ANAMNESE_DIAS = 180;
  const diasEntre = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const somaDias = (d, k) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + k); return x.toISOString().slice(0, 10); };
  function triagem(aluno, hoje) {
    hoje = hoje || today();
    const avs = Q.avaliacoesDe(aluno.id).filter((a) => a.status !== "rascunho");
    const ult = avs[avs.length - 1] || null, ant = avs[avs.length - 2] || null;
    const anam = Q.anamneseDe(aluno.id), r = (anam && anam.respostas) || {};
    const mot = []; const add = (grupo, nivel, pts, m) => mot.push({ grupo, nivel, pts, m });
    // Saúde
    const pq = parqPositivas(r);
    if (pq.length && r.liberacao !== "Sim") add("saude", "bad", 30, "PAR-Q positivo sem liberação médica");
    else if (pq.length) add("saude", "warn", 8, "PAR-Q positivo (liberado)");
    else if (r.liberacao === "Não") add("saude", "bad", 25, "Sem liberação médica");
    const dr = doresDe(r), forte = dr.filter((x) => x.v >= 7);
    if (forte.length) add("saude", "bad", 30, "Dor forte: " + forte.map((x) => x.t.toLowerCase() + " " + x.v + "/10").join(", "));
    else if (dr.length) add("saude", "warn", 8, "Dor " + dr.map((x) => x.t.toLowerCase() + " " + x.v + "/10").join(", "));
    if (ult && ult.analise && ult.analise.restricoes) add("saude", "bad", 15, "Restrição registrada");
    // Prazos
    const dias = ult ? diasEntre(ult.data, hoje) : null;
    const proxima = ult ? somaDias(ult.data, REAVALIAR_DIAS) : null;
    if (!ult) add("prazo", "bad", 35, "Nunca avaliado");
    else if (dias > REAVALIAR_DIAS) add("prazo", dias > REAVALIAR_DIAS * 2 ? "bad" : "warn", 15 + Math.min(20, Math.round((dias - REAVALIAR_DIAS) / 3)), `Reavaliação vencida há ${dias - REAVALIAR_DIAS} dias`);
    if (!anam) add("prazo", "bad", 25, "Sem anamnese");
    else if (diasEntre(anam.data, hoje) > ANAMNESE_DIAS) add("prazo", "warn", 10, "Anamnese com mais de 6 meses");
    // Evolução
    let tendencia = null;
    if (ult && ant) {
      const mu = metricas(ult, aluno), ma = metricas(ant, aluno);
      const chave = aluno.objetivo === "hipertrofia" ? "massaMuscular" : "gordura";
      const delta = mu[chave] && ma[chave] ? mu[chave].v - ma[chave].v : (mu.cintura && ma.cintura ? mu.cintura.v - ma.cintura.v : null);
      const k = mu[chave] && ma[chave] ? chave : "cintura";
      tendencia = delta === null ? null : { k, delta: +delta.toFixed(1), classe: classe(k, aluno.objetivo, delta) };
      if (tendencia && tendencia.classe === "bad" && Math.abs(delta) >= 0.5) add("evolucao", "warn", 15, `${ROTULOS[k] ? ROTULOS[k][0] : k} piorou desde a última avaliação`);
    }
    if (ult) {
      const m = metricas(ult, aluno), lim = aluno.sexo === "F" ? 0.85 : 0.95;
      if (m.rcq && m.rcq.v >= lim) add("evolucao", "warn", 10, "Cintura/quadril acima da referência");
      const sim = simetria(ult).itens.filter((x) => x.nivel === "bad");
      if (sim.length) add("evolucao", "warn", 10, "Assimetria acima de 5% (" + sim.map((x) => x.t.toLowerCase()).join(", ") + ")");
      const g = (ult.postural && ult.postural.grau) || {};
      const ac = POSTURAL.filter(([k]) => ult.postural && ult.postural[k] && +g[k] === 3);
      if (ac.length) add("evolucao", "warn", 10, "Desvio acentuado: " + ac.map(([, t]) => t.toLowerCase()).join(", "));
    }
    const ct = cargaTreino(aluno.id, hoje);
    if (ct.acwr !== null && ct.acwr > 1.5) add("evolucao", "warn", 12, `Carga da semana ${String(ct.acwr).replace(".", ",")}× a média do mês`);
    const score = Math.min(100, mot.reduce((s, x) => s + x.pts, 0));
    const nivel = mot.some((x) => x.nivel === "bad") || score >= 40 ? "bad" : score >= 10 ? "warn" : "good";
    // Próxima ação sugerida, na ordem em que o profissional resolveria
    const acao = !anam ? { t: "Enviar anamnese", h: "#/aluno/" + aluno.id + "/anamnese" }
      : mot.some((x) => x.grupo === "saude" && x.nivel === "bad") ? { t: "Rever saúde", h: "#/aluno/" + aluno.id + "/saude" }
      : (!ult || dias > REAVALIAR_DIAS) ? { t: "Reavaliar", h: "#/aluno/" + aluno.id + "/avaliar" }
      : mot.some((x) => x.grupo === "evolucao") ? { t: "Ver postura", h: "#/aluno/" + aluno.id + "/postura" }
      : { t: "Abrir ficha", h: "#/aluno/" + aluno.id };
    const checklist = [
      ["Consentimento LGPD", !!(aluno.consentimentos && aluno.consentimentos.lgpd)],
      ["Anamnese em dia", !!anam && diasEntre(anam.data, hoje) <= ANAMNESE_DIAS],
      ["PAR-Q liberado", !!anam && (!pq.length || r.liberacao === "Sim")],
      ["Avaliação em dia", !!ult && dias <= REAVALIAR_DIAS],
      ["Postura avaliada", !!(ult && ult.postural && (POSTURAL.some(([k]) => ult.postural[k]) || ult.postural.medidas))],
      ["Fotos registradas", !!(ult && ult.fotos && Object.keys(ult.fotos).length)]
    ];
    return { aluno, ult, anam, avs: avs.length, dias, proxima, score, nivel, motivos: mot.sort((a, b) => b.pts - a.pts), acao, tendencia, dores: dr, checklist };
  }

  /* ---------- Escrita ---------- */
  function upsert(col, obj, entidade, rotulo) {
    const list = db[col];
    const i = obj.id ? list.findIndex((x) => x.id === obj.id) : -1;
    const now = new Date().toISOString();
    if (i >= 0) { obj.atualizadoEm = now; list[i] = obj; audit("Alteração", entidade, obj.id, rotulo); }
    else { obj.id = obj.id || uid(col.slice(0, 3)); obj.criadoEm = now; list.push(obj); audit("Criação", entidade, obj.id, rotulo); }
    save();
    return obj;
  }
  function excluir(col, id) { db.excluidos.push({ col, id, ts: new Date().toISOString() }); }
  function remove(col, id, entidade, rotulo) {
    db[col] = db[col].filter((x) => x.id !== id); excluir(col, id);
    audit("Exclusão", entidade, id, rotulo); save();
  }
  function removeAluno(id) {
    const a = Q.aluno(id);
    const avs = db.avaliacoes.filter((x) => x.alunoId === id);
    avs.forEach((av) => Object.values(av.fotos || {}).forEach((pid) => pid && PhotosProxy.del(pid)));
    for (const col of ["avaliacoes", "anamneses", "relatorios", "sessoes"]) { db[col].filter((x) => x.alunoId === id).forEach((x) => excluir(col, x.id)); db[col] = db[col].filter((x) => x.alunoId !== id); }
    remove("alunos", id, "Aluno", a ? a.nome : "");
  }

  /* ---------- Fotos em IndexedDB ---------- */
  const Photos = (function () {
    let dbp;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise((res, rej) => {
        const r = indexedDB.open("bodyscan-fotos", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("fotos");
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
      return dbp;
    }
    async function tx(mode, fn) {
      const d = await open();
      return new Promise((res, rej) => { const t = d.transaction("fotos", mode); const s = t.objectStore("fotos"); const r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); });
    }
    const cache = new Map();
    return {
      put: async (dataUrl) => { const id = uid("foto"); await tx("readwrite", (s) => s.put(dataUrl, id)); cache.set(id, dataUrl); return id; },
      get: async (id) => { if (!id) return null; if (cache.has(id)) return cache.get(id); const v = await tx("readonly", (s) => s.get(id)); if (v) cache.set(id, v); return v || null; },
      del: async (id) => { cache.delete(id); return tx("readwrite", (s) => s.delete(id)); },
      all: async () => { const d = await open(); return new Promise((res) => { const out = {}; const t = d.transaction("fotos"); const c = t.objectStore("fotos").openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); }; }); },
      putRaw: async (id, v) => tx("readwrite", (s) => s.put(v, id)),
      limpar: async () => { cache.clear(); return tx("readwrite", (s) => s.clear()); }
    };
  })();

  const PhotosLocal = Photos;
  const PhotosNuvem = (function () {
    const cache = new Map();
    const caminho = (id, dono) => (dono || NUV.user.id) + "/" + id + ".jpg";
    const paraBlob = async (dataUrl) => (await fetch(dataUrl)).blob();
    const paraDataUrl = (blob) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); });
    const st = () => NUV.cli.storage.from("fotos");
    return {
      put: async (dataUrl) => { const id = uid("foto"); await PhotosNuvem.putRaw(id, dataUrl); return id; },
      putRaw: async (id, dataUrl) => { const b = await paraBlob(dataUrl); ok(await st().upload(caminho(id), b, { contentType: b.type || "image/jpeg", upsert: true })); cache.set(id, dataUrl); },
      get: async (id) => {
        if (!id) return null; if (cache.has(id)) return cache.get(id);
        // Na visão geral da master a foto pode estar na pasta de outro profissional.
        const donos = NUV.visao === "meu" ? [NUV.user.id] : [NUV.user.id, ...NUV.donos.filter((d) => d !== NUV.user.id)];
        for (const dono of donos) { const { data, error } = await st().download(caminho(id, dono)); if (!error && data) { const v = await paraDataUrl(data); cache.set(id, v); return v; } }
        return null;
      },
      del: async (id) => { cache.delete(id); await st().remove([caminho(id)]); },
      all: async () => { const lista = ok(await st().list(NUV.user.id, { limit: 1000 })); const out = {}; for (const f of lista || []) { const id = f.name.replace(/\.jpg$/, ""); const v = await PhotosNuvem.get(id); if (v) out[id] = v; } return out; },
      limpar: async () => { const lista = ok(await st().list(NUV.user.id, { limit: 1000 })); if (lista && lista.length) await st().remove(lista.map((f) => NUV.user.id + "/" + f.name)); cache.clear(); }
    };
  })();
  const fotosModo = () => (NUV.ativo ? PhotosNuvem : PhotosLocal);
  const PhotosAPI = {
    put: async (dataUrl) => (await req("POST", "/api/fotos", dataUrl, "text/plain")).id,
    get: async (id) => id ? "/api/fotos/" + encodeURIComponent(id) : null,
    del: async (id) => req("DELETE", "/api/fotos/" + encodeURIComponent(id)).catch(() => {})
  };
  const PhotosProxy = { put: (v) => (SRV.ativo ? PhotosAPI : fotosModo()).put(v), get: (v) => (SRV.ativo ? PhotosAPI : fotosModo()).get(v), del: (v) => (SRV.ativo ? PhotosAPI : fotosModo()).del(v), all: () => fotosModo().all(), putRaw: (a, b) => fotosModo().putRaw(a, b) };

  /* Reduz a foto para ~1000 px no maior lado antes de salvar. */
  function compress(file, max = 1000) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = rej; img.src = fr.result;
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }

  /* ---------- Backup ---------- */
  async function exportar() {
    if (SRV.ativo) return req("GET", "/api/backup").then((d) => typeof d === "string" ? d : JSON.stringify(d));
    const fotos = await fotosModo().all();
    return JSON.stringify({ app: "Body Scan", exportadoEm: new Date().toISOString(), db, fotos });
  }
  async function importar(text) {
    const data = JSON.parse(text);
    if (!data.db || !Array.isArray(data.db.alunos)) throw new Error("Arquivo não reconhecido");
    if (SRV.ativo) { const r = await req("POST", "/api/restore", text); db = normaliza(r); SRV.rev = r.rev; audit("Importação", "Backup", null, `${db.alunos.length} alunos`); save(); return; }
    db = data.db; for (const k of Object.keys(empty())) if (!(k in db)) db[k] = empty()[k];
    for (const [id, v] of Object.entries(data.fotos || {})) await fotosModo().putRaw(id, v);
    audit("Importação", "Backup", null, `${db.alunos.length} alunos`); save();
  }

  /* ---------- Dados de demonstração ---------- */
  function demo() {
    const P = (v, metodo = "Fita métrica") => ({ v, metodo });
    const mk = (alunoId, data, peso, per, bio, extra = {}) => Object.assign({
      id: uid("ava"), alunoId, data, criadoEm: data + "T10:00:00Z", responsavel: db.profissional.nome || "Profissional",
      peso, altura: extra.altura, perimetros: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, P(v)])),
      dobras: { protocolo: "pollock7", valores: {} },
      bio: Object.assign({ aparelho: "Lançamento manual", horario: "07:30", jejum: true, origem: "manual" }, bio),
      postural: extra.postural || {}, fotos: {}, captura3d: { metodo: "Nenhum", aparelho: "", qualidade: "" },
      analise: { restricoes: extra.restricoes || "", observacoes: extra.obs || "", metas: extra.metas || "" }, status: "concluida"
    }, {});

    if (!db.profissional.nome) db.profissional = { nome: "Junão Personal", registro: "CREF 000000-G/SP", email: "contato@exemplo.com", permissao: "administrador" };
    const a1 = { id: uid("alu"), nome: "Mariana Costa", nasc: "1992-04-18", sexo: "F", telefone: "", email: "mariana@exemplo.com", objetivo: "emagrecimento", objetivosTexto: "Reduzir medida da cintura e melhorar disposição.", consentimentos: { lgpd: true, imagem: true, compartilhamento: false, data: "2026-06-02" }, modalidade: "Presencial", status: "ativo", criadoEm: "2026-06-02T10:00:00Z" };
    const a2 = { id: uid("alu"), nome: "Rafael Nunes", nasc: "1988-11-03", sexo: "M", telefone: "", email: "rafael@exemplo.com", objetivo: "hipertrofia", objetivosTexto: "Ganhar massa muscular nos membros superiores.", consentimentos: { lgpd: true, imagem: true, compartilhamento: true, data: "2026-07-10" }, modalidade: "Online", status: "ativo", criadoEm: "2026-07-10T10:00:00Z" };
    const a3 = { id: uid("alu"), nome: "Beatriz Lima", nasc: "1979-02-27", sexo: "F", telefone: "", email: "beatriz@exemplo.com", objetivo: "saude", objetivosTexto: "Aliviar dor lombar e manter rotina de treino.", consentimentos: { lgpd: true, imagem: false, compartilhamento: false, data: "2026-09-15" }, modalidade: "Presencial", status: "ativo", criadoEm: "2026-09-15T10:00:00Z" };
    db.alunos.push(a1, a2, a3);

    const m = [
      ["2026-06-02", 78.4, { pescoco: 34, ombros: 104, torax: 96, cintura: 84, abdomen: 92, quadril: 108, bracoD: 31.5, bracoE: 30.8, antebracoD: 25, antebracoE: 24.6, coxaD: 62, coxaE: 61, panturrilhaD: 38.5, panturrilhaE: 38 }, { gordura: 34.2, massaMagra: 51.6, massaMuscular: 27.9, agua: 47.1, visceral: 8, tmb: 1468, idadeMetabolica: 39, massaOssea: 2.5 }],
      ["2026-08-04", 75.1, { pescoco: 33.5, ombros: 103, torax: 94.5, cintura: 80.5, abdomen: 88, quadril: 105.5, bracoD: 31, bracoE: 30.6, antebracoD: 24.8, antebracoE: 24.5, coxaD: 60.5, coxaE: 59.8, panturrilhaD: 38.2, panturrilhaE: 37.9 }, { gordura: 31.6, massaMagra: 51.4, massaMuscular: 28.1, agua: 48.6, visceral: 7, tmb: 1471, idadeMetabolica: 36, massaOssea: 2.5 }],
      ["2026-10-06", 72.6, { pescoco: 33, ombros: 102.5, torax: 93, cintura: 77, abdomen: 84.5, quadril: 103, bracoD: 30.6, bracoE: 30.4, antebracoD: 24.6, antebracoE: 24.4, coxaD: 59, coxaE: 58.6, panturrilhaD: 38, panturrilhaE: 37.8 }, { gordura: 29.1, massaMagra: 51.5, massaMuscular: 28.6, agua: 50.2, visceral: 6, tmb: 1480, idadeMetabolica: 33, massaOssea: 2.5 }],
      ["2026-11-24", 71.2, { pescoco: 32.8, ombros: 102, torax: 92.5, cintura: 75.2, abdomen: 82, quadril: 101.5, bracoD: 30.5, bracoE: 30.3, antebracoD: 24.5, antebracoE: 24.4, coxaD: 58.4, coxaE: 58.1, panturrilhaD: 37.9, panturrilhaE: 37.8 }, { gordura: 27.6, massaMagra: 51.5, massaMuscular: 29.0, agua: 51.0, visceral: 5, tmb: 1486, idadeMetabolica: 31, massaOssea: 2.5 }]
    ];
    m.forEach(([d, p, per, bio], i) => db.avaliacoes.push(mk(a1.id, d, p, per, bio, { altura: 166, postural: i < 2 ? { ombrosProtusos: true } : {}, obs: i === 3 ? "Cintura caiu 8,8 cm desde junho. Manter déficit moderado e progressão de carga nos membros inferiores." : "", metas: "Cintura abaixo de 74 cm e gordura abaixo de 26% até fevereiro." })));

    const r = [
      ["2026-07-10", 79.0, { pescoco: 39, ombros: 118, torax: 101, cintura: 86, abdomen: 88, quadril: 98, bracoD: 34.5, bracoE: 33.2, antebracoD: 29, antebracoE: 28.4, coxaD: 57, coxaE: 56.5, panturrilhaD: 37.5, panturrilhaE: 37.4 }, { gordura: 19.8, massaMagra: 63.4, massaMuscular: 35.6, agua: 57.2, visceral: 7, tmb: 1742, idadeMetabolica: 37, massaOssea: 3.2 }],
      ["2026-09-08", 80.6, { pescoco: 39.5, ombros: 120.5, torax: 103, cintura: 85.5, abdomen: 87.5, quadril: 98.5, bracoD: 35.6, bracoE: 34.6, antebracoD: 29.5, antebracoE: 29.1, coxaD: 58.2, coxaE: 57.9, panturrilhaD: 37.8, panturrilhaE: 37.7 }, { gordura: 18.9, massaMagra: 65.4, massaMuscular: 36.9, agua: 58.0, visceral: 6, tmb: 1781, idadeMetabolica: 35, massaOssea: 3.2 }],
      ["2026-11-17", 81.9, { pescoco: 40, ombros: 122, torax: 105, cintura: 85, abdomen: 87, quadril: 99, bracoD: 36.6, bracoE: 36.0, antebracoD: 30, antebracoE: 29.8, coxaD: 59.4, coxaE: 59.1, panturrilhaD: 38.1, panturrilhaE: 38 }, { gordura: 18.1, massaMagra: 67.1, massaMuscular: 38.0, agua: 58.6, visceral: 6, tmb: 1812, idadeMetabolica: 33, massaOssea: 3.3 }]
    ];
    r.forEach(([d, p, per, bio], i) => db.avaliacoes.push(mk(a2.id, d, p, per, bio, { altura: 180, obs: i === 2 ? "Diferença entre braços caiu de 1,3 cm para 0,6 cm com o trabalho unilateral." : "" })));

    db.avaliacoes.push(mk(a3.id, "2026-09-15", 64.8, { pescoco: 32, ombros: 98, torax: 90, cintura: 78, abdomen: 86, quadril: 100, bracoD: 28, bracoE: 27.6, antebracoD: 23, antebracoE: 22.8, coxaD: 55, coxaE: 54.6, panturrilhaD: 35, panturrilhaE: 34.8 }, { gordura: 30.5, massaMagra: 45.0, massaMuscular: 24.1, agua: 49.0, visceral: 7, tmb: 1290, idadeMetabolica: 50, massaOssea: 2.3 }, { altura: 162, postural: { hiperlordose: true, cabecaAnteriorizada: true }, restricoes: "Evitar flexão lombar com carga até reavaliação do fisioterapeuta." }));

    const pqNao = () => Object.fromEntries(PARQ.map((_, i) => ["parq" + (i + 1), "Não"]));
    db.anamneses.push(
      { id: uid("ana"), alunoId: a1.id, data: "2026-06-02", respostas: Object.assign(pqNao(), { liberacao: "Sim", fuma: "Não", alcool: "Ocasional", sono: 7, atividade: "Leve", frequencia: 4, alimentacao: "4 refeições, acompanha com nutricionista" }), origem: "profissional", criadoEm: "2026-06-02T10:00:00Z" },
      { id: uid("ana"), alunoId: a2.id, data: "2026-07-10", respostas: Object.assign(pqNao(), { liberacao: "Sim", fuma: "Não", alcool: "Semanal", sono: 6, atividade: "Moderado", frequencia: 5, dor_ombroD: 3 }), origem: "profissional", criadoEm: "2026-07-10T10:00:00Z" },
      { id: uid("ana"), alunoId: a3.id, data: "2026-09-15", respostas: Object.assign(pqNao(), { parq5: "Sim", liberacao: "Sim", fuma: "Não", alcool: "Não bebe", sono: 6, atividade: "Sedentário", frequencia: 3, dor_lombar: 6, dores: "Lombar, piora ao ficar muito tempo sentada", cirurgias: "Nenhuma" }), origem: "aluno", consentimento: { lgpd: true, em: "2026-09-14T21:10:00Z" }, criadoEm: "2026-09-15T10:00:00Z" }
    );
    // Mais três perfis para o Centro de Comando ter o que triar
    const a4 = { id: uid("alu"), nome: "Carlos Mendes", nasc: "1975-08-09", sexo: "M", telefone: "", email: "", objetivo: "emagrecimento", objetivosTexto: "Baixar a pressão e perder a barriga.", consentimentos: { lgpd: true, imagem: true, compartilhamento: false, data: "2026-08-20" }, modalidade: "Presencial", status: "ativo", criadoEm: "2026-08-20T10:00:00Z" };
    const a5 = { id: uid("alu"), nome: "Juliana Rocha", nasc: "1998-01-22", sexo: "F", telefone: "", email: "", objetivo: "condicionamento", objetivosTexto: "Voltar a correr sem dor no joelho.", consentimentos: { lgpd: true, imagem: true, compartilhamento: false, data: "2026-11-28" }, modalidade: "Presencial", status: "ativo", criadoEm: "2026-11-28T10:00:00Z" };
    const a6 = { id: uid("alu"), nome: "Pedro Alves", nasc: "2001-05-14", sexo: "M", telefone: "", email: "", objetivo: "hipertrofia", objetivosTexto: "Ganhar massa e corrigir a diferença entre as pernas.", consentimentos: { lgpd: true, imagem: true, compartilhamento: false, data: "2026-04-10" }, modalidade: "Online", status: "ativo", criadoEm: "2026-04-10T10:00:00Z" };
    db.alunos.push(a4, a5, a6);
    db.avaliacoes.push(
      mk(a4.id, "2026-08-20", 96.2, { pescoco: 42, ombros: 118, torax: 108, cintura: 104, abdomen: 108, quadril: 107, bracoD: 34, bracoE: 33.6, antebracoD: 29, antebracoE: 28.8, coxaD: 60, coxaE: 59.6, panturrilhaD: 39, panturrilhaE: 38.8 }, { gordura: 29.4, massaMagra: 67.9, massaMuscular: 36.1, agua: 50.3, visceral: 13, tmb: 1905, idadeMetabolica: 58, massaOssea: 3.3 }, { altura: 176 }),
      mk(a4.id, "2026-10-12", 97.0, { pescoco: 42, ombros: 118, torax: 108.5, cintura: 105, abdomen: 109, quadril: 107.5, bracoD: 34, bracoE: 33.7, antebracoD: 29, antebracoE: 28.8, coxaD: 60.2, coxaE: 59.8, panturrilhaD: 39, panturrilhaE: 38.8 }, { gordura: 30.3, massaMagra: 67.6, massaMuscular: 35.9, agua: 49.8, visceral: 14, tmb: 1898, idadeMetabolica: 59, massaOssea: 3.3 }, { altura: 176, obs: "Semana de viagens, treinos irregulares." }),
      mk(a6.id, "2026-11-03", 72.4, { pescoco: 37, ombros: 112, torax: 96, cintura: 76, abdomen: 79, quadril: 94, bracoD: 32.5, bracoE: 32.1, antebracoD: 27.5, antebracoE: 27.2, coxaD: 58.5, coxaE: 54.6, panturrilhaD: 36.5, panturrilhaE: 35.9 }, { gordura: 13.2, massaMagra: 62.8, massaMuscular: 35.2, agua: 60.1, visceral: 3, tmb: 1745, idadeMetabolica: 21, massaOssea: 3.1 }, { altura: 178, postural: { escoliose: true, pelveDesnivel: true, grau: { escoliose: 3, pelveDesnivel: 2 } } })
    );
    db.anamneses.push(
      { id: uid("ana"), alunoId: a4.id, data: "2026-08-20", respostas: Object.assign(pqNao(), { parq4: "Sim", liberacao: "Não", fuma: "Sim", alcool: "Frequente", sono: 5, atividade: "Sedentário", frequencia: 3, doencas: "Hipertensão", medicamentos: "Losartana 50 mg" }), origem: "profissional", criadoEm: "2026-08-20T10:00:00Z" },
      { id: uid("ana"), alunoId: a5.id, data: "2026-11-30", respostas: Object.assign(pqNao(), { parq5: "Sim", liberacao: "Sim", fuma: "Não", alcool: "Ocasional", sono: 7, atividade: "Moderado", frequencia: 4, dor_joelhoD: 7, dor_tornozelo: 3, dores: "Joelho direito dói ao descer escada" }), origem: "aluno", consentimento: { lgpd: true, em: "2026-11-30T20:40:00Z" }, criadoEm: "2026-11-30T20:40:00Z" },
      { id: uid("ana"), alunoId: a6.id, data: "2026-04-10", respostas: Object.assign(pqNao(), { liberacao: "Sim", fuma: "Não", alcool: "Semanal", sono: 7, atividade: "Intenso", frequencia: 5, dor_lombar: 4 }), origem: "profissional", criadoEm: "2026-04-10T10:00:00Z" }
    );
    // Sessões de treino recentes (datas relativas a hoje, para a carga semanal fazer sentido)
    const sess = (alunoId, diasAtras, min, pse, exs) => {
      const data = somaDias(today(), -diasAtras);
      db.sessoes.push({ id: uid("ses"), alunoId, data, inicio: data + "T07:00:00Z", duracaoSeg: min * 60, pse, status: "concluida", origem: "demo", criadoEm: data + "T08:00:00Z",
        exercicios: exs.map(([nome, carga, reps, nS, pseS]) => ({ id: uid("ex"), nome, series: Array.from({ length: nS }, () => ({ carga, reps, pse: pseS, feita: true })) })) });
    };
    const treinoA = (k) => [["Agachamento goblet", 16 + k, 12, 3, 7], ["Remada baixa", 35 + k * 2, 12, 3, 6], ["Elevação pélvica", 40 + k * 4, 12, 3, 7], ["Prancha", 0, 1, 3, 6]];
    const treinoB = (k) => [["Supino reto", 70 + k * 2.5, 8, 4, 8], ["Puxada frontal", 65 + k * 2.5, 10, 4, 8], ["Desenvolvimento", 22 + k, 10, 3, 8], ["Rosca direta", 30 + k, 10, 3, 8]];
    [26, 23, 19, 16, 12, 9, 5, 2].forEach((d, i) => sess(a1.id, d, 50, i % 3 === 2 ? 7 : 6, treinoA(Math.floor(i / 2))));
    [27, 20, 13].forEach((d, i) => sess(a2.id, d, 60, 6, treinoB(i)));
    [6, 5, 4, 3, 2, 1].forEach((d, i) => sess(a2.id, d, 75, 8, treinoB(3 + (i > 2 ? 1 : 0))));
    [10, 3].forEach((d) => sess(a3.id, d, 40, 4, [["Dead bug", 0, 10, 3, 4], ["Elevação pélvica", 20, 12, 3, 5], ["Pallof press", 10, 12, 3, 5]]));
    audit("Criação", "Demonstração", null, "6 alunos de exemplo");
    save();
  }

  window.Store = {
    get db() { return db; }, save, audit, uid, today, upsert, remove, removeAluno, Q, Photos: PhotosProxy, compress,
    exportar, importar, demo,
    reset: async () => { if (SRV.ativo) { const r = await req("POST", "/api/workspace/reset", {}); db = normaliza(r); SRV.rev = r.rev; return; } const prof = db.profissional; db = empty(); if (NUV.ativo) db.profissional = prof; save(); try { await fotosModo().limpar(); } catch (e) {} try { Object.keys(localStorage).filter((k) => k.startsWith("bodyscan.sessao.")).forEach((k) => localStorage.removeItem(k)); } catch (e) {} },
    init, entrar, trocarPin, sair, info, get servidor() { return SRV.ativo; }, Nuvem, get nuvem() { return NUV.ativo; }, get statusSync() { return SRV.status; },
    set onRemote(f) { SRV.onRemote = f; }, set onStatus(f) { SRV.onStatus = f; },
    OBJETIVOS, PERIMETROS, METODOS, DOBRAS, BIO, POSTURAL, GRAUS, CORRETIVOS, TIPOS_EX, ANAMNESE, PARQ, REGIOES, PROTOCOLOS, ROTULOS, GRUPOS,
    idade, metricas, navy, direcao, classe, alertas, classificaIMC, classificaGordura, pollock7, gorduraDobras, n,
    simetria, planoCorretivo, validar, faixasBio, zonaDe, parqPositivas, doresDe, triagem, REAVALIAR_DIAS, diasEntre, somaDias, EXERCICIOS, PSE, zonasFC, zonaFC, resumoSessao, cargaTreino, analise,
    convite: (alunoId) => req("POST", "/api/convites", { alunoId })
  };
})();
