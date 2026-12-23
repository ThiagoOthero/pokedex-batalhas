import { eficacia } from "./motor.js";
import { ATRIBUTOS, ICONES, TIPOS, animar, arte, cor, desenho, grito, nome, salvar, salvo, selo } from "./comum.js";
import { abrirArena, lutar, sairDaArena } from "./arena.js";
import { abrirJornada } from "./jornada.js";
import { som } from "./sons.js";
import { analisar, completar, golpesPossiveis, golpesSugeridos, sugerir } from "./times.js";

const tela = document.querySelector("#tela");
const dados = await fetch("dados.json").then((r) => r.json()).catch(() => null);
const filtro = { busca: "", tipo: "", ordem: "id" };
let aberto = salvo.ultimo ?? 1 + Math.floor(Math.random() * 151), brilhante = false, giro = 0, pagina = "jornada";
const poke = (id) => dados.pokemon[id - 1];
const doTime = (id) => salvo.time.some((m) => m.id === id);
const total = (p) => ATRIBUTOS.reduce((s, [a]) => s + p.base[a], 0);
const tiposUsados = () => Object.keys(TIPOS).filter((t) => dados.pokemon.some((p) => p.tipos.includes(t)));
const duasCores = (p) => `--a:${cor(p.tipos[0])};--b:${cor(p.tipos[1] ?? p.tipos[0])}`;
const pintar = (c) => document.documentElement.style.setProperty("--cor", c);
const numero = (n) => String(n).padStart(3, "0");

function alternarNoTime(id) {
  if (doTime(id)) salvo.time = salvo.time.filter((m) => m.id !== id);
  else if (salvo.time.length < 6) salvo.time.push({ id, golpes: golpesSugeridos(dados, poke(id)) });
  guardar();
}
/** Tira do time e guarda o de antes, para um clique errado ter volta. */
function tirarDoTime(id) { salvo.anterior = [...salvo.time]; alternarNoTime(id); }
function guardar() {
  salvar();
  document.querySelector("#conta").textContent = salvo.time.length ? `${salvo.time.length}/6` : "";
}
const chips = (atual) => `<div class="chips" role="group" aria-label="Filtrar por tipo">${tiposUsados().map((t) => `<button data-t="${t}" style="--t:${cor(t)}" aria-pressed="${t === atual}">${TIPOS[t][0]}</button>`).join("")}</div>`;

/* Pokédex */
function pokedex() {
  tela.innerHTML = `<div class="dex"><article class="palco" aria-live="polite"></article><section>
    <div class="barra-busca"><input id="busca" type="search" aria-label="Buscar por nome ou número" placeholder="Buscar por nome ou número"><select id="ordem" class="campo" aria-label="Ordenar"><option value="id">Por número</option><option value="total">Soma dos atributos</option>${ATRIBUTOS.map(([a, n]) => `<option value="${a}">Maior ${n.toLowerCase().replace("hp", "HP")}</option>`).join("")}</select></div>
    ${chips(filtro.tipo)}<div class="grade"></div></section></div>`;
  tela.querySelector("#busca").value = filtro.busca;
  tela.querySelector("#ordem").value = filtro.ordem;
  for (const campo of ["busca", "ordem"]) tela.querySelector(`#${campo}`).oninput = (e) => { filtro[campo] = e.target.value; grade(); };
  tela.querySelector(".chips").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    filtro.tipo = filtro.tipo === b.dataset.t ? "" : b.dataset.t;
    tela.querySelectorAll(".chips button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.t === filtro.tipo));
    grade();
  };
  grade();
  palco();
}

function visiveis() {
  const busca = filtro.busca.trim().toLowerCase();
  const lista = dados.pokemon.filter((p) => (!filtro.tipo || p.tipos.includes(filtro.tipo)) && (!busca || p.nome.toLowerCase().includes(busca) || String(p.id) === busca.replace(/^0+/, "")));
  const valor = (p) => (filtro.ordem === "total" ? total(p) : p.base[filtro.ordem]);
  return filtro.ordem === "id" ? lista : lista.sort((a, b) => valor(b) - valor(a));
}

function grade() {
  const caixa = tela.querySelector(".grade");
  const rotulo = (p) => (filtro.ordem === "id" ? numero(p.id) : filtro.ordem === "total" ? total(p) : p.base[filtro.ordem]);
  caixa.innerHTML = visiveis().map((p, i) => `<button class="carta${doTime(p.id) ? " notime" : ""}" data-id="${p.id}" aria-pressed="${p.id === aberto}" style="--t:${cor(p.tipos[0])};--i:${Math.min(i, 24)}"><small>${rotulo(p)}</small><div class="fig"><img src="${desenho(p.id)}" alt="" loading="lazy" decoding="async" onload="this.classList.add('pronta')"></div>${nome(p.nome)}</button>`).join("") || `<p class="vazio">Nenhum Pokémon com esse filtro.</p>`;
  caixa.onclick = (e) => { const b = e.target.closest("button"); if (b) abrir(Number(b.dataset.id), true); };
}

function abrir(id, rolar = false) {
  aberto = salvo.ultimo = id;
  salvar();
  if (pagina !== "pokedex") { location.hash = "pokedex"; return; }
  tela.querySelectorAll(".carta").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id == id));
  palco();
  if (rolar && innerWidth <= 1000) tela.querySelector(".palco").scrollIntoView({ block: "start", behavior: "smooth" });
}

function vizinho(passo) {
  const lista = visiveis(), onde = lista.findIndex((p) => p.id === aberto);
  if (!lista.length) return;
  abrir(lista[onde < 0 ? 0 : (onde + passo + lista.length) % lista.length].id);
  if (innerWidth > 1000) tela.querySelector(".carta[aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
}

function familia(id) {
  const membros = new Set([id]);
  for (let antes = 0; antes !== membros.size;) { antes = membros.size; for (const [a, b] of dados.evolucoes) if (membros.has(a) || membros.has(b)) { membros.add(a); membros.add(b); } }
  const fase = (n) => { const de = dados.evolucoes.find(([, b]) => b === n); return de ? fase(de[0]) + 1 : 0; };
  return [...membros].sort((a, b) => fase(a) - fase(b) || a - b);
}

function radar(p) {
  const eixos = [["hp", "HP"], ["ataque", "Ataque"], ["defesa", "Defesa"], ["velocidade", "Velocid."], ["defesaEsp", "Def. esp."], ["ataqueEsp", "Atq. esp."]];
  const ponto = (i, r) => { const g = (Math.PI / 3) * i - Math.PI / 2; return [110 + Math.cos(g) * r, 100 + Math.sin(g) * r]; };
  const forma = (raio) => eixos.map(([a], i) => ponto(i, raio(a)).map((n) => n.toFixed(1)).join()).join(" ");
  return `<svg class="radar" viewBox="0 0 220 204" role="img" aria-label="${ATRIBUTOS.map(([a, n]) => `${n} ${p.base[a]}`).join(", ")}">
    ${[22, 44, 66].map((r) => `<polygon class="teia" points="${forma(() => r)}"/>`).join("")}
    <polygon class="area" points="${forma((a) => 6 + 60 * Math.min(1, p.base[a] / 150))}"/>
    ${eixos.map(([a, n], i) => { const [x, y] = ponto(i, 86); return `<text x="${x}" y="${y - 2}">${n}<tspan x="${x}" dy="14">${p.base[a]}</tspan></text>`; }).join("")}</svg>`;
}

function palco() {
  const p = poke(aberto);
  const recebe = Object.keys(TIPOS).map((t) => [t, eficacia(dados.tipos, t, p.tipos)]);
  const lista = (teste) => recebe.filter(([, v]) => teste(v)).sort((a, b) => b[1] - a[1]).map(([t, v]) => selo(t, `${String(v).replace("0.25", "¼").replace("0.5", "½")}x`)).join("");
  const membros = familia(p.id), dentro = doTime(p.id), cheio = salvo.time.length >= 6;
  const caixa = tela.querySelector(".palco");
  pintar(cor(p.tipos[0]));
  caixa.style.cssText = duasCores(p);
  const antes = caixa.querySelector(".retrato .selo")?.style.transform;
  caixa.innerHTML = `<div class="cantos"><button class="redondo" id="ouvir" title="Ouvir ${p.nome}">${ICONES.som}</button><button class="redondo" id="shiny" aria-pressed="${brilhante}" title="Ver a versão brilhante">${ICONES.brilho}</button><button class="redondo" id="sorte" title="Mostrar um Pokémon qualquer">${ICONES.sorte}</button></div>
    <button class="redondo vira ant" title="Anterior">${ICONES.antes}</button><button class="redondo vira prox" title="Próximo">${ICONES.depois}</button>
    <div class="retrato"><svg class="selo" viewBox="0 0 100 100" aria-hidden="true" style="transform:${antes ?? "rotate(0deg)"}"><path d="M2 46a48 48 0 0 1 96 0H70a20 20 0 0 0-40 0zM2 54a48 48 0 0 0 96 0H70a20 20 0 0 1-40 0z"/><circle cx="50" cy="50" r="12"/></svg><span class="numero" aria-hidden="true">${numero(p.id)}</span><img class="arte" src="${arte(p.id, brilhante)}" alt="${p.nome}${brilhante ? " brilhante" : ""}"></div>
    <div class="miolo"><div class="identidade"><div><h2>${nome(p.nome)}</h2><p class="medidas">${p.altura.toLocaleString("pt-BR")} m, ${p.peso.toLocaleString("pt-BR")} kg</p><p class="medidas" title="HP, ataque, defesa, ataque especial, defesa especial e velocidade somados">Soma dos atributos: <strong>${total(p)}</strong></p></div><span class="tipos">${p.tipos.map((t) => selo(t)).join("")}</span></div>
    <div class="corpo">${radar(p)}<div class="defesas"><div><h3>Fraquezas</h3><div class="tipos">${lista((v) => v > 1)}</div></div><div><h3>Resistências</h3><div class="tipos">${lista((v) => v > 0 && v < 1) || "Nenhuma"}</div></div>${lista((v) => v === 0) && `<div><h3>Imunidades</h3><div class="tipos">${lista((v) => v === 0)}</div></div>`}</div></div>
    <div class="pe"><div class="familia" aria-label="Evoluções">${membros.map((m) => `<button data-id="${m}" title="${poke(m).nome}" ${m === p.id ? "aria-current=true" : ""}><img src="${desenho(m)}" alt="${poke(m).nome}"></button>`).join("")}</div>
    <button class="botao ${dentro ? "leve" : ""}" id="alternar" ${!dentro && cheio ? "disabled" : ""}>${dentro ? "Tirar do time" : cheio ? "Time completo" : "Pôr no time"}</button></div>
    </div>`;
  const img = caixa.querySelector(".arte"), bola = caixa.querySelector(".retrato .selo");
  giro += 180;
  requestAnimationFrame(() => (bola.style.transform = `rotate(${giro}deg)`));
  img.style.opacity = 0;
  const chegou = () => { img.style.opacity = 1; animar(img, [{ transform: "translateY(40px) scale(.55)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.3,1.6,.5,1)" }); };
  img.complete ? chegou() : (img.onload = chegou);
  caixa.querySelector("#ouvir").onclick = () => { grito(p.id); animar(img, [{ scale: 1 }, { scale: 1.12 }, { scale: 0.97 }, { scale: 1 }], { duration: 480 }); };
  caixa.querySelector("#shiny").onclick = () => { brilhante = !brilhante; palco(); };
  caixa.querySelector("#sorte").onclick = () => abrir(1 + Math.floor(Math.random() * 151));
  caixa.querySelector(".ant").onclick = () => vizinho(-1);
  caixa.querySelector(".prox").onclick = () => vizinho(1);
  caixa.querySelector(".familia").onclick = (e) => { const b = e.target.closest("button"); if (b) abrir(Number(b.dataset.id)); };
  caixa.querySelector("#alternar").onclick = () => { alternarNoTime(p.id); palco(); tela.querySelector(`.carta[data-id="${p.id}"]`)?.classList.toggle("notime", doTime(p.id)); };
  const retrato = caixa.querySelector(".retrato");
  retrato.onpointermove = (e) => { const r = retrato.getBoundingClientRect(); img.style.transform = `translate(${((e.clientX - r.left) / r.width - 0.5) * 22}px,${((e.clientY - r.top) / r.height - 0.5) * 14}px)`; };
  retrato.onpointerleave = () => (img.style.transform = "");
}

/* Meu time */
export function sortearTime(quantos = 6) {
  // Um de cada tipo principal, só entre os que já evoluíram tudo, para sair um time equilibrado.
  const finais = dados.pokemon.filter((p) => !dados.evolucoes.some(([a]) => a === p.id) && total(p) >= 450 && total(p) < 600).sort(() => Math.random() - 0.5);
  const tipos = new Set(), time = [];
  for (const p of finais) if (time.length < quantos && !tipos.has(p.tipos[0])) { tipos.add(p.tipos[0]); time.push({ id: p.id, golpes: golpesSugeridos(dados, p) }); }
  return time;
}

const cartaSugestao = (x, i) => {
  const p = poke(x.id), nomes = (l) => l.slice(0, 3).map((t) => TIPOS[t][0]).join(", ");
  const motivo = x.cobre.length ? `Efetivo contra ${nomes(x.cobre)}` : x.segura.length ? `Resistente a ${nomes(x.segura)}` : `Soma dos atributos: ${total(p)}`;
  return `<button class="sugestao" data-entra="${x.id}" style="--t:${cor(p.tipos[0])};--i:${i}"><img src="${desenho(x.id)}" alt=""><span><strong>${nome(p.nome)}</strong><small>${motivo}</small></span></button>`;
};

function time() {
  const vazio = !salvo.time.length, cheio = salvo.time.length >= 6;
  if (!vazio) pintar(cor(poke(salvo.time[0].id).tipos[0]));
  const { faltam, sofre } = analisar(dados, salvo.time);
  tela.innerHTML = `<div class="cabeca"><h2>Meu time</h2><div class="acoes">${salvo.anterior ? `<button class="botao leve" id="desfazer">Voltar ao time anterior</button>` : ""}<button class="botao leve" id="montar">${vazio || cheio ? "Montar automaticamente" : "Completar automaticamente"}</button><button class="botao" id="lutar" ${vazio ? "disabled" : ""}>Ir para a batalha</button></div></div>
  <div class="time">${Array.from({ length: 6 }, (_, n) => {
    const m = salvo.time[n];
    if (!m) return `<button class="vaga livre" data-vazia style="--i:${n}"><img src="bola.svg" alt="">Escolher um Pokémon</button>`;
    const p = poke(m.id);
    return `<article class="vaga" style="${duasCores(p)};--i:${n}"><button class="tirar" data-tirar="${p.id}" title="Tirar ${p.nome} do time" aria-label="Tirar ${p.nome} do time"><img src="${arte(p.id)}" alt=""><i>${ICONES.fechar}</i></button><div><h2>${nome(p.nome)}</h2><div class="tipos">${p.tipos.map((t) => selo(t)).join("")}</div><div class="acoes">${n ? `<button data-primeiro="${n}">Começar com ele</button>` : "Entra primeiro"}</div></div>
      <div class="golpes">${m.golpes.map((g, i) => `<button data-vaga="${n}" data-i="${i}" title="Trocar este golpe"><i class="ponto" style="--t:${cor(dados.golpes[g].tipo)}"></i>${dados.golpes[g].nome}</button>`).join("")}</div></article>`;
  }).join("")}</div>
  ${cheio ? "" : `<section class="sugestoes"><h2>${vazio ? "Sugestões" : "Sugestões para o seu time"}</h2><div>${sugerir(dados, salvo.time).map(cartaSugestao).join("")}</div></section>`}
  ${vazio ? "" : `<section class="diagnostico"><h2>Fraquezas do time</h2><p>${faltam.length ? `Nenhum golpe efetivo contra ${faltam.map((t) => selo(t)).join(" ")}` : "O time tem golpes efetivos contra todos os tipos."}</p><p>${sofre.length ? `Fraquezas em comum: ${sofre.map((t) => selo(t)).join(" ")}` : "Nenhuma fraqueza em comum."}</p></section>${cobertura()}`}<dialog></dialog>`;
  tela.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.tirar) { tirarDoTime(Number(b.dataset.tirar)); time(); }
    else if (b.dataset.entra) { alternarNoTime(Number(b.dataset.entra)); som("bola"); time(); }
    else if ("vazia" in b.dataset) escolherPokemon();
    else if (b.dataset.primeiro) { salvo.time.unshift(...salvo.time.splice(Number(b.dataset.primeiro), 1)); guardar(); time(); }
    else if (b.dataset.vaga) escolherGolpe(Number(b.dataset.vaga), Number(b.dataset.i));
  };
  tela.querySelector("#montar").onclick = (e) => { e.stopPropagation(); trocarTime(completar(dados, cheio ? [] : salvo.time)); som("bola"); time(); };
  if (salvo.anterior) tela.querySelector("#desfazer").onclick = (e) => { e.stopPropagation(); [salvo.time, salvo.anterior] = [salvo.anterior, salvo.time]; guardar(); time(); };
  tela.querySelector("#lutar").onclick = () => (location.hash = "batalha");
}

/** Busca sem sair da tela do time. Sem nada escrito, mostra quem mais ajuda. */
function escolherPokemon() {
  const janela = tela.querySelector("dialog");
  janela.innerHTML = `<header><h2>Quem entra?</h2><button class="botao leve" data-fechar>Fechar</button></header><div class="procura"><input type="search" aria-label="Buscar por nome ou tipo" placeholder="Nome ou tipo, como fogo"></div><div class="achados"></div>`;
  const simples = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const listar = (texto) => {
    const b = simples(texto.trim());
    const lista = b ? dados.pokemon.filter((p) => !doTime(p.id) && (simples(p.nome).includes(b) || p.tipos.some((t) => simples(TIPOS[t][0]).startsWith(b)))).sort((x, y) => total(y) - total(x)) : null;
    janela.querySelector(".achados").innerHTML = lista ? lista.map((p, i) => `<button class="sugestao" data-entra="${p.id}" style="--t:${cor(p.tipos[0])};--i:${Math.min(i, 12)}"><img src="${desenho(p.id)}" alt="" loading="lazy"><span><strong>${nome(p.nome)}</strong><small>${p.tipos.map((t) => TIPOS[t][0]).join(" e ")}, soma ${total(p)}</small></span></button>`).join("") || `<p class="vazio">Ninguém com esse nome ou tipo.</p>` : sugerir(dados, salvo.time, { quantos: 12 }).map(cartaSugestao).join("");
  };
  janela.querySelector("input").oninput = (e) => listar(e.target.value);
  listar("");
  janela.onclick = (e) => {
    const p = e.target.closest("[data-entra]");
    if (p) { alternarNoTime(Number(p.dataset.entra)); som("bola"); janela.close(); time(); }
    else if (e.target === janela || e.target.closest("[data-fechar]")) janela.close();
    e.stopPropagation();
  };
  janela.showModal();
}

function escolherGolpe(vaga, i) {
  const m = salvo.time[vaga], p = poke(m.id), janela = tela.querySelector("dialog");
  const lista = golpesPossiveis(p).map((id) => [id, dados.golpes[id]]).sort((a, b) => b[1].poder - a[1].poder || a[1].nome.localeCompare(b[1].nome));
  janela.innerHTML = `<header><h2>Golpes de ${nome(p.nome)}</h2><button class="botao leve" data-fechar>Fechar</button></header><div class="lista-golpes">${lista.map(([id, g]) => `<button data-golpe="${id}" ${id === m.golpes[i] ? "aria-current=true" : m.golpes.includes(id) ? "disabled" : ""}><strong>${g.nome}</strong>${selo(g.tipo)}<small>${g.poder ? `Poder ${g.poder}` : "Estado"}</small><small class="prec">${g.precisao ? `Acerta ${g.precisao}%` : ""}</small></button>`).join("")}</div>`;
  janela.onclick = (e) => {
    const g = e.target.closest("[data-golpe]");
    if (g) { m.golpes[i] = Number(g.dataset.golpe); guardar(); janela.close(); time(); }
    else if (e.target === janela || e.target.closest("[data-fechar]")) janela.close();
    e.stopPropagation();
  };
  janela.showModal();
}

function cobertura() {
  const membros = salvo.time.map((m) => ({ p: poke(m.id), golpes: m.golpes.map((g) => dados.golpes[g]) }));
  const bichos = (lista) => `<div class="bichos">${lista.map((m) => `<img src="${desenho(m.p.id)}" alt="${m.p.nome}" title="${m.p.nome}">`).join("") || `<span class="rot">ninguém</span>`}</div>`;
  return `<h2 style="margin:44px 0 0">Efetividade por tipo</h2><p class="ajuda">À esquerda, quem tem golpe efetivo contra o tipo. À direita, quem tem fraqueza a ele.</p><div class="contra">${tiposUsados().map((t) => `<div>${selo(t)}${bichos(membros.filter((m) => m.golpes.some((g) => g.poder && eficacia(dados.tipos, g.tipo, [t]) > 1)))}${bichos(membros.filter((m) => eficacia(dados.tipos, t, m.p.tipos) > 1))}</div>`).join("")}</div>`;
}

/* Números */
const visao = { atributo: "total", tipo: "", x: "velocidade", y: "ataque" };
function painel() {
  const lista = [["total", "Soma dos atributos"], ...ATRIBUTOS], nomeDe = Object.fromEntries(lista);
  const valor = (p, a) => (a === "total" ? total(p) : p.base[a]);
  const minusculo = (a) => nomeDe[a].toLowerCase().replace("hp", "HP");
  const grupo = dados.pokemon.filter((p) => !visao.tipo || p.tipos.includes(visao.tipo));
  const medias = tiposUsados().map((t) => { const g = dados.pokemon.filter((p) => p.tipos.includes(t)); return { t, n: g.length, m: g.reduce((s, p) => s + valor(p, visao.atributo), 0) / g.length }; }).sort((a, b) => b.m - a.m);
  const topo = [...grupo].sort((a, b) => valor(b, visao.atributo) - valor(a, visao.atributo)).slice(0, 10);
  if (visao.tipo) pintar(cor(visao.tipo));
  const L = 1240, A = 600, m = { e: 54, d: 34, c: 34, b: 48 };
  const max = (a) => Math.ceil((Math.max(...dados.pokemon.map((p) => p.base[a])) + 8) / 20) * 20;
  const px = (v) => m.e + (v / max(visao.x)) * (L - m.e - m.d), py = (v) => A - m.b - (v / max(visao.y)) * (A - m.b - m.c);
  const marcas = (a) => Array.from({ length: Math.floor(max(a) / 40) + 1 }, (_, i) => i * 40);
  const eixo = (id) => `<select id="${id}" class="campo">${ATRIBUTOS.map(([a, n]) => `<option value="${a}" ${a === visao[id] ? "selected" : ""}>${n}</option>`).join("")}</select>`;
  tela.innerHTML = `<div class="cabeca" style="margin-bottom:14px"><h2>Atributos por tipo</h2><div class="escolha">${lista.map(([a, n]) => `<label><input type="radio" name="atributo" value="${a}" ${a === visao.atributo ? "checked" : ""}><span>${n}</span></label>`).join("")}</div></div>${chips(visao.tipo)}
  <div class="painel"><section><h2>Média ${visao.atributo === "total" ? "da soma dos atributos" : `de ${minusculo(visao.atributo)}`} por tipo</h2><div class="barras">${medias.map((x, i) => `<button data-t="${x.t}" title="${x.n} Pokémon" class="${visao.tipo && visao.tipo !== x.t ? "apagada" : ""}" style="--t:${cor(x.t)};--i:${i}"><span>${TIPOS[x.t][0]}</span><span class="trilho"><i style="width:${(x.m / medias[0].m) * 100}%"></i></span><b>${Math.round(x.m)}</b></button>`).join("")}</div></section>
  <section><h2>${visao.tipo ? `Os maiores do tipo ${TIPOS[visao.tipo][0].toLowerCase()}` : "Os dez maiores"}</h2><div class="barras topdez">${topo.map((p, i) => `<button data-p="${p.id}" style="--t:${cor(p.tipos[0])};--i:${i}"><img src="${desenho(p.id)}" alt=""><span>${nome(p.nome)}</span><span class="trilho"><i style="width:${(valor(p, visao.atributo) / valor(topo[0], visao.atributo)) * 100}%"></i></span><b>${valor(p, visao.atributo)}</b></button>`).join("")}</div></section>
  <section class="largo"><h2>Comparação dos 151</h2><div class="eixos"><label>Para a direita ${eixo("x")}</label><label>Para cima ${eixo("y")}</label></div>
  <div class="mapa"><svg viewBox="0 0 ${L} ${A}" role="img" aria-label="${nomeDe[visao.x]} e ${nomeDe[visao.y]} dos 151 Pokémon">
  ${marcas(visao.y).map((v) => `<line x1="${m.e}" x2="${L - m.d}" y1="${py(v)}" y2="${py(v)}"/><text x="${m.e - 12}" y="${py(v) + 4}" text-anchor="end">${v}</text>`).join("")}${marcas(visao.x).map((v) => `<text x="${px(v)}" y="${A - 26}" text-anchor="middle">${v}</text>`).join("")}
  <text x="${L - m.d}" y="${A - 8}" text-anchor="end">${nomeDe[visao.x]}</text><text x="${m.e}" y="${m.c - 14}">${nomeDe[visao.y]}</text>
  ${[...dados.pokemon].sort((a, b) => total(b) - total(a)).map((p) => `<image data-p="${p.id}" class="${visao.tipo && !p.tipos.includes(visao.tipo) ? "apagado" : ""}" href="${desenho(p.id)}" x="${px(p.base[visao.x]) - 21}" y="${py(p.base[visao.y]) - 21}" width="42" height="42"/>`).join("")}</svg></div></section></div>`;
  tela.onchange = (e) => { if (e.target.name === "atributo") visao.atributo = e.target.value; else if (e.target.id in visao) visao[e.target.id] = e.target.value; const y = scrollY, foco = e.target.id ? `#${e.target.id}` : "input:checked"; painel(); scrollTo(0, y); tela.querySelector(foco).focus({ preventScroll: true }); };
  tela.onclick = (e) => { const p = e.target.closest("[data-p]"), t = e.target.closest("[data-t]"); if (p) abrir(Number(p.dataset.p)); else if (t) { visao.tipo = visao.tipo === t.dataset.t ? "" : t.dataset.t; const y = scrollY; painel(); scrollTo(0, y); } };
  const mapa = tela.querySelector(".mapa");
  mapa.onpointermove = (e) => {
    mapa.querySelector(".dica")?.remove();
    const alvo = e.target.closest("image"); if (!alvo) return;
    const p = poke(alvo.dataset.p), caixa = mapa.getBoundingClientRect(), dica = document.createElement("div");
    dica.className = "dica"; dica.innerHTML = `<strong>${nome(p.nome)}</strong> ${minusculo(visao.x)} ${p.base[visao.x]}, ${minusculo(visao.y)} ${p.base[visao.y]}`;
    dica.style.left = `${Math.min(caixa.width - 160, Math.max(160, e.clientX - caixa.left))}px`; dica.style.top = `${Math.max(64, e.clientY - caixa.top)}px`; mapa.append(dica);
  };
  mapa.onpointerleave = () => mapa.querySelector(".dica")?.remove();
}

/* Navegação */
/** Troca o time inteiro e guarda o de antes, para dar para voltar atrás. */
function trocarTime(novo) { if (salvo.time.length) salvo.anterior = salvo.time; salvo.time = novo; guardar(); }
const paginas = { jornada: () => abrirJornada(tela, dados, { pintar, lutar, trocarTime }), pokedex, time, painel, batalha: () => abrirArena(tela, dados, { sortear: sortearTime, pintar, guardar, tirar: tirarDoTime, montarContra: (rivais) => trocarTime(completar(dados, [], { rivais })) }) };
function navegar() {
  pagina = Object.hasOwn(paginas, location.hash.slice(1)) ? location.hash.slice(1) : "jornada";
  sairDaArena();
  tela.onclick = tela.onchange = null;
  document.querySelectorAll("nav a").forEach((a) => (a.hash === `#${pagina}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  paginas[pagina]();
  scrollTo(0, 0);
}
function botaoSom() {
  const b = document.querySelector("#som");
  b.innerHTML = salvo.som ? ICONES.som : ICONES.mudo;
  b.setAttribute("aria-pressed", salvo.som);
  b.setAttribute("aria-label", salvo.som ? "Desligar o som das batalhas" : "Ligar o som das batalhas");
}
document.querySelector("#som").onclick = () => { salvo.som = !salvo.som; salvar(); botaoSom(); };
addEventListener("keydown", (e) => {
  if (pagina !== "pokedex" || e.target.matches("input,select")) return;
  if (e.key === "ArrowRight") vizinho(1);
  else if (e.key === "ArrowLeft") vizinho(-1);
});
if (!dados) tela.innerHTML = `<p class="vazio">Não deu para carregar os dados. Recarregue a página.</p>`;
else { botaoSom(); guardar(); addEventListener("hashchange", navegar); navegar(); }
