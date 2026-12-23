import { eficacia } from "./motor.js";
import { ATRIBUTOS, TIPOS, animado, golpesPossiveis, golpesSugeridos, salvar, salvo, selo, sprite } from "./comum.js";
import { abrirArena, sairDaArena } from "./arena.js";

const tela = document.querySelector("#tela");
const dados = await fetch("dados.json").then((r) => r.json()).catch(() => null);
const filtro = { busca: "", tipo: "", ordem: "id" };
let aberto = 25;
const doTime = (id) => salvo.time.some((m) => m.id === id);
const total = (p) => ATRIBUTOS.reduce((s, [nome]) => s + p.base[nome], 0);
const opcoesTipo = (atual) => Object.entries(TIPOS).filter(([t]) => dados.pokemon.some((p) => p.tipos.includes(t))).map(([t, [nome]]) => `<option value="${t}" ${t === atual ? "selected" : ""}>${nome}</option>`).join("");

function alternarNoTime(id) {
  if (doTime(id)) salvo.time = salvo.time.filter((m) => m.id !== id);
  else if (salvo.time.length < 6) salvo.time.push({ id, golpes: golpesSugeridos(dados, dados.pokemon[id - 1]) });
  salvar();
}

/* Pokédex */
function pokedex() {
  tela.innerHTML = `<div class="filtros">
    <label>Buscar<input id="busca" type="search" placeholder="Nome ou número" value="${filtro.busca.replace(/"/g, "&quot;")}"></label>
    <label>Tipo<select id="tipo"><option value="">Todos</option>${opcoesTipo(filtro.tipo)}</select></label>
    <label>Ordenar por<select id="ordem"><option value="id">Número</option><option value="total">Total</option>${ATRIBUTOS.map(([a, n]) => `<option value="${a}">${n}</option>`).join("")}</select></label>
  </div><div class="dex"><div class="grade"></div><article class="ficha" aria-live="polite"></article></div>`;
  tela.querySelector("#ordem").value = filtro.ordem;
  for (const campo of ["busca", "tipo", "ordem"]) tela.querySelector(`#${campo}`).oninput = (e) => { filtro[campo] = e.target.value; grade(); };
  grade();
  ficha();
}

function grade() {
  const busca = filtro.busca.trim().toLowerCase();
  const lista = dados.pokemon.filter((p) => (!filtro.tipo || p.tipos.includes(filtro.tipo)) && (!busca || p.nome.toLowerCase().includes(busca) || String(p.id) === busca.replace(/^0+/, "")));
  const valor = (p) => (filtro.ordem === "total" ? total(p) : p.base[filtro.ordem]);
  if (filtro.ordem !== "id") lista.sort((a, b) => valor(b) - valor(a));
  const caixa = tela.querySelector(".grade");
  caixa.innerHTML = lista.map((p) => `<button data-id="${p.id}" aria-pressed="${p.id === aberto}" class="${doTime(p.id) ? "notime" : ""}"><small>${filtro.ordem === "id" ? p.id : valor(p)}</small><img src="${sprite(p.id)}" alt="" width="80" height="80" loading="lazy">${p.nome}</button>`).join("") || `<p class="vazio">Nenhum Pokémon com esse filtro.</p>`;
  caixa.onclick = (e) => { const b = e.target.closest("button"); if (b) abrir(Number(b.dataset.id)); };
}

function abrir(id) {
  aberto = id;
  if (!tela.querySelector(".ficha")) { location.hash = "pokedex"; return; }
  tela.querySelectorAll(".grade button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id == id));
  ficha();
  if (innerWidth <= 940) tela.querySelector(".ficha").scrollIntoView({ block: "start" });
}

function familia(id) {
  const membros = new Set([id]);
  for (let antes = 0; antes !== membros.size;) { antes = membros.size; for (const [a, b] of dados.evolucoes) if (membros.has(a) || membros.has(b)) { membros.add(a); membros.add(b); } }
  const fase = (n) => { const de = dados.evolucoes.find(([, b]) => b === n); return de ? fase(de[0]) + 1 : 0; };
  return [...membros].sort((a, b) => fase(a) - fase(b) || a - b);
}

function ficha() {
  const p = dados.pokemon[aberto - 1];
  const recebe = Object.keys(TIPOS).map((t) => [t, eficacia(dados.tipos, t, p.tipos)]);
  const lista = (teste) => recebe.filter(([, v]) => teste(v)).sort((a, b) => b[1] - a[1]).map(([t, v]) => selo(t, `${String(v).replace("0.25", "¼").replace("0.5", "½")}x`)).join("");
  const membros = familia(p.id), dentro = doTime(p.id), cheio = salvo.time.length >= 6;
  const caixa = tela.querySelector(".ficha");
  caixa.innerHTML = `<div class="visor"><img src="${animado(p.id)}" alt="${p.nome}"></div><div class="corpo">
    <div class="linha"><h2>${p.nome}</h2><span class="tipos">${p.tipos.map((t) => selo(t)).join("")}</span></div>
    <div>Nº ${p.id}, ${p.altura.toLocaleString("pt-BR")} m, ${p.peso.toLocaleString("pt-BR")} kg</div>
    <dl class="atributos">${ATRIBUTOS.map(([a, n]) => `<dt>${n}</dt><dd>${p.base[a]}</dd><dd class="barra"><i style="width:${(p.base[a] / 250) * 100}%"></i></dd>`).join("")}<dt>Total</dt><dd>${total(p)}</dd><dd></dd></dl>
    <div><h3>Fraco contra</h3><div class="tipos">${lista((v) => v > 1)}</div></div>
    <div><h3>Resiste a</h3><div class="tipos">${lista((v) => v < 1) || "Nenhum tipo"}</div></div>
    ${membros.length > 1 ? `<div><h3>Evoluções</h3><div class="familia">${membros.map((m) => `<button data-id="${m}" title="${dados.pokemon[m - 1].nome}"><img src="${sprite(m)}" alt="${dados.pokemon[m - 1].nome}"></button>`).join("")}</div></div>` : ""}
    <button class="botao ${dentro ? "claro" : ""}" id="alternar" ${!dentro && cheio ? "disabled" : ""}>${dentro ? "Tirar do time" : cheio ? "Seu time já tem seis" : "Colocar no time"}</button></div>`;
  caixa.querySelector(".familia")?.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) abrir(Number(b.dataset.id)); });
  caixa.querySelector("#alternar").onclick = () => { alternarNoTime(p.id); ficha(); tela.querySelector(`.grade [data-id="${p.id}"]`)?.classList.toggle("notime", doTime(p.id)); };
}

/* Time */
export function sortearTime(quantos = 6) {
  // Um de cada tipo principal, só entre os que já evoluíram tudo, para sair um time equilibrado.
  const finais = dados.pokemon.filter((p) => !dados.evolucoes.some(([a]) => a === p.id) && total(p) >= 450 && total(p) < 600).sort(() => Math.random() - 0.5);
  const tipos = new Set(), time = [];
  for (const p of finais) if (time.length < quantos && !tipos.has(p.tipos[0])) { tipos.add(p.tipos[0]); time.push({ id: p.id, golpes: golpesSugeridos(dados, p) }); }
  return time;
}

function time() {
  tela.innerHTML = `<h2>Meu time</h2><div class="time">${salvo.time.map((m, n) => {
    const p = dados.pokemon[m.id - 1];
    const lista = golpesPossiveis(p).map((id) => [id, dados.golpes[id]]).sort((a, b) => a[1].nome.localeCompare(b[1].nome));
    return `<article class="vaga"><img src="${sprite(p.id)}" alt="" width="88" height="88"><div><div class="cab"><h3>${p.nome}</h3><button class="tirar" data-tirar="${p.id}">Tirar</button></div><div class="tipos">${p.tipos.map((t) => selo(t)).join("")}</div></div>
      <div class="golpes">${[0, 1, 2, 3].slice(0, lista.length).map((i) => `<select data-vaga="${n}" data-i="${i}" aria-label="Golpe ${i + 1} de ${p.nome}">${lista.map(([id, g]) => `<option value="${id}" ${m.golpes[i] === id ? "selected" : ""} ${m.golpes.includes(id) && m.golpes[i] !== id ? "disabled" : ""}>${g.nome} (${TIPOS[g.tipo][0]}${g.poder ? `, ${g.poder}` : ""})</option>`).join("")}</select>`).join("")}</div></article>`;
  }).join("") || `<p class="vazio">Seu time está vazio. Escolha até seis na Pokédex ou sorteie um.</p>`}</div>
  <div class="acoes"><button class="botao" id="lutar" ${salvo.time.length ? "" : "disabled"}>Escolher treinador</button><button class="botao claro" id="sortear">Sortear um time</button><a href="#pokedex">Abrir a Pokédex</a></div>
  ${salvo.time.length ? cobertura() : ""}`;
  tela.onchange = (e) => { const s = e.target.closest("[data-vaga]"); if (!s) return; salvo.time[s.dataset.vaga].golpes[s.dataset.i] = Number(s.value); salvar(); time(); };
  tela.querySelectorAll("[data-tirar]").forEach((b) => (b.onclick = () => { alternarNoTime(Number(b.dataset.tirar)); time(); }));
  tela.querySelector("#sortear").onclick = () => { salvo.time = sortearTime(); salvar(); time(); };
  tela.querySelector("#lutar").onclick = () => (location.hash = "batalha");
}

function cobertura() {
  const membros = salvo.time.map((m) => ({ p: dados.pokemon[m.id - 1], golpes: m.golpes.map((g) => dados.golpes[g]) }));
  const nomes = (lista) => lista.map((m) => m.p.nome).join(", ") || "ninguém";
  const linhas = Object.keys(TIPOS).filter((t) => dados.pokemon.some((p) => p.tipos.includes(t))).map((t) => ({
    t, bate: membros.filter((m) => m.golpes.some((g) => g.poder && eficacia(dados.tipos, g.tipo, [t]) > 1)),
    sofre: membros.filter((m) => eficacia(dados.tipos, t, m.p.tipos) > 1),
  }));
  return `<h3 style="margin:36px 0 8px">Como o time se sai contra cada tipo</h3><div class="rolar"><table class="cobertura"><thead><tr><th>Tipo</th><th>Quem bate forte</th><th>Quem sofre</th></tr></thead><tbody>${linhas.map((l) => `<tr><td>${selo(l.t)}</td><td>${nomes(l.bate)}</td><td>${nomes(l.sofre)}</td></tr>`).join("")}</tbody></table></div>`;
}

/* Painel */
const visao = { atributo: "ataque", tipo: "", x: "velocidade", y: "ataque" };
function painel() {
  const nomeDe = Object.fromEntries([...ATRIBUTOS, ["total", "Total"]]);
  const valor = (p, a) => (a === "total" ? total(p) : p.base[a]);
  const escolher = (id, atual, lista) => `<select id="${id}">${lista.map(([a, n]) => `<option value="${a}" ${a === atual ? "selected" : ""}>${n}</option>`).join("")}</select>`;
  const grupo = dados.pokemon.filter((p) => !visao.tipo || p.tipos.includes(visao.tipo));
  const medias = Object.keys(TIPOS).map((t) => { const g = dados.pokemon.filter((p) => p.tipos.includes(t)); return { t, n: g.length, m: g.reduce((s, p) => s + valor(p, visao.atributo), 0) / g.length }; }).filter((x) => x.n).sort((a, b) => b.m - a.m);
  const topo = [...grupo].sort((a, b) => valor(b, visao.atributo) - valor(a, visao.atributo)).slice(0, 10);
  const barra = (v, maior) => `<span class="v"><i style="width:${(v / maior) * 80}%"></i>${Math.round(v)}</span>`;
  const L = 1100, A = 520, m = { e: 46, d: 20, c: 16, b: 40 };
  const max = (a) => Math.ceil(Math.max(...dados.pokemon.map((p) => p.base[a])) / 20) * 20;
  const px = (v) => m.e + (v / max(visao.x)) * (L - m.e - m.d), py = (v) => A - m.b - (v / max(visao.y)) * (A - m.b - m.c);
  const marcas = (a) => Array.from({ length: Math.floor(max(a) / 40) + 1 }, (_, i) => i * 40);
  tela.innerHTML = `<div class="filtros"><label>Atributo${escolher("atributo", visao.atributo, [...ATRIBUTOS, ["total", "Total"]])}</label><label>Tipo<select id="ptipo"><option value="">Todos</option>${opcoesTipo(visao.tipo)}</select></label></div>
  <div class="painel"><section><h3>${nomeDe[visao.atributo]} médio por tipo</h3><div class="barras">${medias.map((x) => `<button data-t="${x.t}" title="${x.n} Pokémon">${TIPOS[x.t][0]}</button>${barra(x.m, medias[0].m)}`).join("")}</div></section>
  <section><h3>Maiores em ${nomeDe[visao.atributo].toLowerCase()}${visao.tipo ? `, tipo ${TIPOS[visao.tipo][0].toLowerCase()}` : ""}</h3><div class="barras">${topo.map((p) => `<button data-p="${p.id}">${p.nome}</button>${barra(valor(p, visao.atributo), valor(topo[0], visao.atributo))}`).join("")}</div></section>
  <section class="largo"><h3>Cada Pokémon em dois atributos</h3><div class="filtros" style="margin:10px 0 0"><label>Na horizontal${escolher("x", visao.x, ATRIBUTOS)}</label><label>Na vertical${escolher("y", visao.y, ATRIBUTOS)}</label></div>
  <div class="mapa"><svg viewBox="0 0 ${L} ${A}" role="img" aria-label="${nomeDe[visao.x]} e ${nomeDe[visao.y]} dos 151 Pokémon">
  ${marcas(visao.y).map((v) => `<line x1="${m.e}" x2="${L - m.d}" y1="${py(v)}" y2="${py(v)}"/><text x="${m.e - 8}" y="${py(v) + 4}" text-anchor="end">${v}</text>`).join("")}${marcas(visao.x).map((v) => `<text x="${px(v)}" y="${A - 20}" text-anchor="middle">${v}</text>`).join("")}
  <text x="${L - m.d}" y="${A - 4}" text-anchor="end">${nomeDe[visao.x]}</text><text x="${m.e + 4}" y="${m.c - 3}">${nomeDe[visao.y]}</text>
  ${dados.pokemon.map((p) => `<image data-p="${p.id}" class="${visao.tipo && !p.tipos.includes(visao.tipo) ? "apagado" : ""}" href="${sprite(p.id)}" x="${px(p.base[visao.x]) - 24}" y="${py(p.base[visao.y]) - 24}" width="48" height="48"/>`).join("")}</svg></div></section></div>`;
  const ligar = (id, campo) => (tela.querySelector(`#${id}`).onchange = (e) => { visao[campo] = e.target.value; painel(); });
  ligar("atributo", "atributo"); ligar("ptipo", "tipo"); ligar("x", "x"); ligar("y", "y");
  tela.onclick = (e) => { const p = e.target.closest("[data-p]"), t = e.target.closest("[data-t]"); if (p) { aberto = Number(p.dataset.p); location.hash = "pokedex"; } if (t) { visao.tipo = visao.tipo === t.dataset.t ? "" : t.dataset.t; painel(); } };
  const mapa = tela.querySelector(".mapa");
  mapa.onpointermove = (e) => {
    mapa.querySelector(".dica")?.remove();
    const alvo = e.target.closest("image"); if (!alvo) return;
    const p = dados.pokemon[alvo.dataset.p - 1], caixa = mapa.getBoundingClientRect(), dica = document.createElement("div");
    dica.className = "dica"; dica.textContent = `${p.nome}: ${nomeDe[visao.x].toLowerCase()} ${p.base[visao.x]}, ${nomeDe[visao.y].toLowerCase()} ${p.base[visao.y]}`;
    dica.style.left = `${Math.min(caixa.width - 130, Math.max(130, e.clientX - caixa.left))}px`; dica.style.top = `${Math.max(46, e.clientY - caixa.top)}px`; mapa.append(dica);
  };
  mapa.onpointerleave = () => mapa.querySelector(".dica")?.remove();
}

/* Navegação */
const paginas = { pokedex, time, painel, batalha: () => abrirArena(tela, dados, sortearTime) };
function navegar() {
  const nome = paginas[location.hash.slice(1)] ? location.hash.slice(1) : "pokedex";
  sairDaArena();
  tela.onclick = tela.onchange = null;
  document.querySelectorAll("nav a").forEach((a) => (a.hash === `#${nome}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  paginas[nome]();
  scrollTo(0, 0);
}
if (!dados) tela.innerHTML = `<p class="vazio">Não deu para carregar os dados. Recarregue a página.</p>`;
else { addEventListener("hashchange", navegar); navegar(); }
