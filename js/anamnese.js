/* Body Scan — formulário de anamnese compartilhado.
   Usado na tela do profissional (app.js) e na página que o aluno abre no celular (aluno.html).
   Respostas ficam planas: parq1..parq7 ("Sim"/"Não"), dor_<região> (1 a 10) e os campos do catálogo ANAMNESE. */
(function () {
  "use strict";
  const S = window.Store;
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function campo(q, r) {
    const id = "q_" + q.k, v = r[q.k] ?? "";
    if (q.tipo === "texto") return `<div class="field full"><label for="${id}">${q.t}</label><textarea id="${id}" name="${q.k}" maxlength="1000" placeholder="${esc(q.hint || "")}" rows="2" style="min-height:64px">${esc(v)}</textarea></div>`;
    if (q.tipo === "num") return `<div class="field"><label for="${id}">${q.t}</label><div class="unit-input"><input type="number" inputmode="decimal" step="0.5" min="0" max="${q.k === "sono" ? 16 : 7}" id="${id}" name="${q.k}" value="${esc(v)}"><span>${q.unit}</span></div></div>`;
    const ops = q.tipo === "sn" ? ["Sim", "Não"] : q.op;
    return `<div class="field"><span class="label" id="l${id}">${q.t}</span><div class="seg" role="radiogroup" aria-labelledby="l${id}">${ops.map((o) => `<label><input type="radio" name="${q.k}" value="${o}" ${v === o ? "checked" : ""}><span>${o}</span></label>`).join("")}</div></div>`;
  }

  function parq(r) {
    return `<ol class="parq">${S.PARQ.map((t, i) => {
      const k = "parq" + (i + 1), v = r[k] || "";
      return `<li><span class="parq-q" id="l_${k}">${t}</span><div class="seg" role="radiogroup" aria-labelledby="l_${k}">${["Não", "Sim"].map((o) => `<label><input type="radio" name="${k}" value="${o}" ${v === o ? "checked" : ""}><span>${o}</span></label>`).join("")}</div></li>`;
    }).join("")}</ol>
    <div class="alert parq-alerta" hidden role="status"><div><strong>Resposta positiva no PAR-Q.</strong> Antes de treinos intensos, peça avaliação e liberação do médico. O treino leve e supervisionado pode seguir conforme orientação.</div></div>`;
  }

  function dores(r) {
    return `<div class="dor-grid">${S.REGIOES.map(([k, t]) => {
      const v = +(r["dor_" + k] || 0);
      return `<div class="dor ${v ? "on" : ""}" data-reg="${k}">
        <label class="dor-chk"><input type="checkbox" ${v ? "checked" : ""} aria-controls="dor_${k}"><span>${t}</span></label>
        <div class="dor-int" ${v ? "" : "hidden"}><label for="dor_${k}" class="small">Intensidade</label>
          <input type="range" min="1" max="10" step="1" id="dor_${k}" name="dor_${k}" value="${v || 3}" ${v ? "" : "disabled"} aria-valuetext="${v || 3} de 10"><output for="dor_${k}">${v || 3}</output></div></div>`;
    }).join("")}</div>`;
  }

  const SAUDE = ["doencas", "medicamentos", "cirurgias", "liberacao", "fuma", "alcool"];
  const ROTINA = ["sono", "atividade", "frequencia", "alimentacao", "observacoes"];

  /* opts.aluno = true na versão do celular: textos em segunda pessoa e consentimento obrigatório. */
  function html(r, opts) {
    r = r || {}; opts = opts || {};
    const qs = (lista) => S.ANAMNESE.filter((q) => lista.includes(q.k)).map((q) => campo(q, r)).join("");
    return `
      <section class="form-section"><header><h2>PAR-Q · prontidão para atividade física</h2><p>${opts.aluno ? "Responda com sinceridade. Uma resposta “Sim” não impede o treino, só indica que vale conversar com o médico antes." : "Sete perguntas padrão. Qualquer “Sim” vira alerta vermelho na ficha até haver liberação médica."}</p></header>${parq(r)}</section>
      <section class="form-section"><header><h2>Dores</h2><p>${opts.aluno ? "Marque onde sente dor hoje e indique a intensidade, de 1 (leve) a 10 (insuportável)." : "Marque as regiões e a intensidade (1 a 10). Dor 7 ou mais vira alerta vermelho."}</p></header>
        ${dores(r)}
        <div class="fields" style="margin-top:14px">${campo(S.ANAMNESE.find((q) => q.k === "dores"), r)}</div></section>
      <section class="form-section"><header><h2>Saúde</h2></header><div class="fields">${qs(SAUDE)}</div></section>
      <section class="form-section"><header><h2>Rotina</h2></header><div class="fields">${qs(ROTINA)}</div></section>`;
  }

  function bind(form) {
    const alerta = form.querySelector(".parq-alerta");
    const parqCheck = () => { if (alerta) alerta.hidden = !form.querySelector('.parq input[value="Sim"]:checked'); };
    form.addEventListener("change", (e) => { if (e.target.closest(".parq")) parqCheck(); });
    parqCheck();
    form.querySelectorAll(".dor").forEach((box) => {
      const chk = box.querySelector('input[type="checkbox"]'), rng = box.querySelector('input[type="range"]'), out = box.querySelector("output"), int = box.querySelector(".dor-int");
      chk.addEventListener("change", () => { box.classList.toggle("on", chk.checked); int.hidden = !chk.checked; rng.disabled = !chk.checked; if (chk.checked) rng.focus(); });
      rng.addEventListener("input", () => { out.textContent = rng.value; rng.setAttribute("aria-valuetext", rng.value + " de 10"); });
    });
  }

  /* Junta as respostas preenchidas. Campos desativados (regiões sem dor) não entram. */
  function coletar(form) {
    const resp = {};
    for (const [k, v] of new FormData(form)) if (v !== "" && !k.startsWith("c_")) resp[k] = String(v).slice(0, 1000);
    return resp;
  }
  /* Perguntas do PAR-Q sem resposta (para avisar antes de enviar). */
  const faltando = (resp) => S.PARQ.map((_, i) => i + 1).filter((i) => !resp["parq" + i]);

  window.FormAnamnese = { html, bind, coletar, faltando };
})();
