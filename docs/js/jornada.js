// Modo Jornada: escolher o parceiro, vencer os treinadores em ordem, capturar e evoluir.
import { DIFICULDADES } from "./rival.js";
import { TREINADORES } from "./treinadores.js";
import { INICIAIS, encontros, membro, prepararRival, subirNivel, tamanhoNaJornada, timeDoTreinador } from "./times.js";
import { criarPokemon, eficacia } from "./motor.js";
import { animar, arte, cor, desenho, grito, nome, parado, salvar, salvo, selo } from "./comum.js";
import { cenario } from "./cenarios.js";
import { som } from "./sons.js";

let tela, dados, ajuda;
const poke = (id) => dados.pokemon[id - 1];
const nivelDa = (etapa) => TREINADORES[Math.min(etapa, 12)].time.at(-1)[1];
/** Contra quais treinadores o inicial leva vantagem ou desvantagem, pelo tipo. */
function confrontos(p) {
  const nomes = (teste) => new Intl.ListFormat("pt-BR").format(TREINADORES.filter(teste).map((t) => t.nome));
  const bom = nomes((t) => eficacia(dados.tipos, p.tipos[0], [t.tipo]) > 1), ruim = nomes((t) => eficacia(dados.tipos, t.tipo, p.tipos) > 1);
  return [bom && `Vantagem contra ${bom}.`, ruim && `Desvantagem contra ${ruim}.`].filter(Boolean).join(" ");
}

export function abrirJornada(alvo, base, funcoes) {
  tela = alvo; dados = base; ajuda = funcoes;
  const j = salvo.jornada;
  if (!j) return comecar();
  if (j.oferta) return captura();
  if (j.etapa >= TREINADORES.length) return campeao();
  mapa();
}

/* Começo */
function comecar() {
  let escolhido = INICIAIS[Math.floor(Math.random() * 3)];
  const passo = { dificuldade: "normal" };
  tela.innerHTML = `<section class="inicio"><div class="fundo-inicio"></div><div class="convite"><h2>Escolha o Pokémon inicial</h2><p>São 13 batalhas em ordem, de Brock a Blue. A cada vitória você captura um Pokémon e o time sobe de nível.</p></div>
    <div class="iniciais">${INICIAIS.map((id) => `<button data-id="${id}" style="--t:${cor(poke(id).tipos[0])}"><img src="${arte(id)}" alt=""><strong>${poke(id).nome}</strong></button>`).join("")}</div>
    <div class="partida"><p class="fala-inicial"></p><div class="escolha">${Object.entries(DIFICULDADES).map(([k, d]) => `<label><input type="radio" name="dif" value="${k}" ${k === "normal" ? "checked" : ""}><span>${d.nome}</span></label>`).join("")}</div><button class="botao" id="partir"></button></div></section>`;
  const pintar = () => {
    const p = poke(escolhido);
    ajuda.pintar(cor(p.tipos[0]));
    tela.querySelector(".fundo-inicio").innerHTML = cenario({ 1: "grass", 4: "fire", 7: "water", 25: "electric" }[escolhido]);
    tela.querySelectorAll(".iniciais button").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.id) === escolhido));
    tela.querySelector(".fala-inicial").textContent = confrontos(p);
    tela.querySelector("#partir").textContent = `Começar com ${p.nome}`;
  };
  pintar();
  tela.querySelector(".iniciais").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    escolhido = Number(b.dataset.id);
    pintar();
    if (salvo.som) grito(escolhido, 0.2);
    animar(b.firstChild, [{ translate: "0 0" }, { translate: "0 -26px" }, { translate: "0 0" }], { duration: 420, easing: "ease-out" });
  };
  tela.querySelectorAll("[name=dif]").forEach((r) => (r.onchange = () => (passo.dificuldade = r.value)));
  tela.querySelector("#partir").onclick = () => {
    const time = [membro(dados, escolhido, nivelDa(0))];
    salvo.jornada = { etapa: 0, dificuldade: passo.dificuldade, time, derrotas: 0, oferta: encontros(dados, time, nivelDa(0)) };
    salvar();
    captura();
  };
}

/* Captura */
function captura() {
  const j = salvo.jornada, cheio = j.time.length >= 6, nivel = nivelDa(j.etapa);
  tela.innerHTML = `<section class="captura"><h2>${j.etapa ? "Capture um Pokémon" : "Escolha o segundo Pokémon"}</h2><p class="ajuda">${cheio ? "O time está cheio. Escolha um deles e depois quem sai." : "Você pode ficar com um dos três."}</p>
    <div class="ofertas">${j.oferta.map((id, i) => { const p = poke(id); return `<button data-id="${id}" class="oferta" style="--a:${cor(p.tipos[0])};--b:${cor(p.tipos[1] ?? p.tipos[0])};--i:${i}"><img src="${arte(id)}" alt=""><strong>${nome(p.nome)}</strong><span class="tipos">${p.tipos.map((t) => selo(t)).join("")}</span><span class="aprende">${membro(dados, id, nivel).golpes.map((g) => dados.golpes[g].nome).join(", ")}</span></button>`; }).join("")}</div>
    ${j.etapa ? `<div class="acoes centro"><button class="botao leve" id="ninguem">Não capturar nenhum</button></div>` : ""}<div class="faixa-time">${j.time.map((m) => `<img src="${desenho(m.id)}" alt="${poke(m.id).nome}">`).join("")}</div></section>`;
  const fechar = () => { delete j.oferta; salvar(); mapa(); };
  const entrar = async (id, sai) => {
    const novo = membro(dados, id, nivel);
    if (sai === undefined) j.time.push(novo); else j.time[sai] = novo;
    delete j.oferta;
    salvar();
    som("bola");
    if (salvo.som) grito(id, 0.2);
    const b = tela.querySelector(`.oferta[data-id="${id}"]`);
    if (b) await animar(b, [{ transform: "scale(1)" }, { transform: "scale(1.08)", offset: 0.3 }, { transform: "scale(.1) rotate(200deg)", opacity: 0 }], { duration: 620, easing: "ease-in", fill: "forwards" });
    if (b?.isConnected) mapa();
  };
  tela.querySelector("#ninguem")?.addEventListener("click", fechar);
  tela.querySelector(".ofertas").onclick = (e) => {
    const b = e.target.closest("[data-id]"); if (!b) return;
    const id = Number(b.dataset.id);
    if (!cheio) { tela.querySelector(".ofertas").onclick = null; return void entrar(id); }
    tela.querySelector(".captura h2").textContent = `Quem sai para ${poke(id).nome} entrar?`;
    const faixa = tela.querySelector(".faixa-time");
    faixa.classList.add("escolhendo");
    faixa.innerHTML = j.time.map((m, i) => `<button data-sai="${i}"><img src="${desenho(m.id)}" alt=""><span>${nome(poke(m.id).nome)}</span></button>`).join("");
    faixa.onclick = (ev) => { const s = ev.target.closest("[data-sai]"); if (s) { faixa.onclick = null; entrar(id, Number(s.dataset.sai)); } };
    faixa.scrollIntoView({ block: "center", behavior: parado() ? "auto" : "smooth" });
  };
}

/* Mapa */
// Girar o celular muda quantas paradas cabem por linha.
matchMedia("(max-width: 760px)").addEventListener("change", () => tela?.querySelector(".trajeto") && mapa());

function mapa() {
  const j = salvo.jornada, t = TREINADORES[j.etapa], nivel = nivelDa(j.etapa);
  ajuda.pintar(cor(t.tipo));
  const colunas = matchMedia("(max-width: 760px)").matches === false ? 7 : 4, linhas = Math.ceil(TREINADORES.length / colunas);
  const lugar = (i) => { const l = Math.floor(i / colunas), c = i % colunas; return [((l % 2 ? colunas - 1 - c : c) + 0.5) / colunas * 100, ((l + 0.5) / linhas) * 100 + (c % 2 ? 5 : -5)]; };
  const trilha = (ate) => TREINADORES.slice(0, ate + 1).map((_, i) => lugar(i).join()).join(" ");
  const rivais = timeDoTreinador(dados, t, { dificuldade: j.dificuldade, jornada: true, tamanho: tamanhoNaJornada(t, j.etapa, j.dificuldade) });
  tela.innerHTML = `<section class="parada" style="--t:${cor(t.tipo)}">${cenario(t.tipo)}<img class="chefe" src="${arte(t.time.at(-1)[0])}" alt="">
    <div class="recado"><p>${j.etapa < 8 ? `Ginásio ${j.etapa + 1} de 8` : j.etapa < 12 ? `Elite dos Quatro, luta ${j.etapa - 7} de 4` : "Final da Liga"}</p><h2>${t.nome}</h2><p>${t.local}. ${rivais.length} Pokémon, até o nível ${Math.max(...rivais.map((r) => r[1]))}.</p><div class="acoes"><button class="botao" id="lutar">Batalhar</button></div></div></section>
    <section class="equipe"><h2>Seu time <small>nível ${nivel}</small></h2><div class="faixa-time grande">${j.time.map((m, i) => `<button data-i="${i}" title="${i ? "Colocar para entrar primeiro" : "Entra primeiro"}" style="--t:${cor(poke(m.id).tipos[0])}"><img src="${arte(m.id)}" alt=""><span>${nome(poke(m.id).nome)}</span></button>`).join("")}</div><p class="ajuda">O primeiro da esquerda começa a batalha. Toque em outro para colocá-lo no lugar.</p></section>
    <section class="rota"><h2>Treinadores</h2><div class="trajeto" style="--l:${linhas}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${trilha(12)}"/><polyline class="feito" points="${trilha(j.etapa)}"/></svg>${TREINADORES.map((x, i) => { const [l, a] = lugar(i); return `<div class="ponto-rota ${i < j.etapa ? "vencido" : i === j.etapa ? "agora" : "futuro"}" style="left:${l}%;top:${a}%;--t:${cor(x.tipo)}"><i><img src="${desenho(x.time.at(-1)[0])}" alt=""></i><span>${x.nome}</span></div>`; }).join("")}</div></section>
    <div class="acoes centro"><p class="ajuda" style="margin:0">Dificuldade: ${DIFICULDADES[j.dificuldade].nome}. ${j.derrotas ? `${j.derrotas} ${j.derrotas > 1 ? "derrotas" : "derrota"}.` : "Nenhuma derrota."}</p><button class="link" id="recomecar">Começar outra jornada</button></div>`;
  tela.querySelector("#lutar").onclick = () => lutarAgora(t, rivais, nivel);
  tela.querySelector(".faixa-time").onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b || b.dataset.i === "0") return; j.time.unshift(...j.time.splice(Number(b.dataset.i), 1)); salvar(); som("toque"); mapa(); };
  tela.querySelector("#recomecar").onclick = (e) => {
    if (!e.target.dataset.certeza) { e.target.dataset.certeza = 1; e.target.textContent = "Apagar esta jornada e recomeçar?"; return; }
    salvo.jornada = null; salvar(); scrollTo(0, 0); comecar();
  };
}

function lutarAgora(t, rivais, nivel) {
  const j = salvo.jornada;
  ajuda.lutar(tela, dados, {
    t, dificuldade: j.dificuldade, pocoes: 2,
    meu: () => j.time.map((m) => criarPokemon(dados, { ...m, nivel })),
    dele: () => prepararRival(dados, rivais, j.dificuldade, true),
    voltar: () => abrirJornada(tela, dados, ajuda),
    aoPerder: () => { j.derrotas++; salvar(); },
    aoVencer: () => {
      j.etapa++;
      if (j.etapa < TREINADORES.length) {
        const { time, evoluiu } = subirNivel(dados, j.time, nivelDa(j.etapa));
        j.time = time;
        j.evoluiu = evoluiu;
        j.oferta = encontros(dados, time, nivelDa(j.etapa), { doRival: rivais.map((r) => r[0]) });
      }
      salvar();
    },
    seguir: evolucoes,
  });
}

/* Evolução */
async function evolucoes() {
  const j = salvo.jornada, fila = j.evoluiu ?? [];
  delete j.evoluiu;
  salvar();
  for (const [de, para] of fila) {
    ajuda.pintar(cor(poke(para).tipos[0]));
    tela.innerHTML = `<section class="evolucao" style="--t:${cor(poke(para).tipos[0])}"><div class="raios"></div><div class="formas"><img src="${arte(de)}" alt=""><img src="${arte(para)}" alt=""></div><h2>${nome(poke(de).nome)} está evoluindo!</h2><button class="botao" hidden>Continuar</button></section>`;
    scrollTo(0, 0);
    const [antes, agora] = tela.querySelectorAll(".formas img"), aqui = tela.firstElementChild, botao = tela.querySelector("button");
    agora.style.opacity = 0;
    som("evoluir");
    const pisca = Array.from({ length: 11 }, (_, i) => ({ opacity: i % 2 ? 0 : 1, filter: "brightness(0) invert(1)" }));
    await Promise.all([animar(antes, [{ opacity: 1, filter: "none" }, ...pisca, { opacity: 0, filter: "brightness(0) invert(1)" }], { duration: 2200, easing: "ease-in", fill: "forwards" }), animar(agora, [{ opacity: 0 }, ...pisca.map((q) => ({ ...q, opacity: 1 - q.opacity })), { opacity: 1, filter: "brightness(0) invert(1)" }], { duration: 2200, easing: "ease-in" })]);
    if (!aqui.isConnected) return;
    antes.style.opacity = 0; agora.style.opacity = 1;
    animar(agora, [{ filter: "brightness(6)", scale: 0.9 }, { filter: "brightness(1)", scale: 1 }], { duration: 600, easing: "ease-out" });
    if (salvo.som) grito(para, 0.25);
    tela.querySelector("h2").innerHTML = `${nome(poke(de).nome)} virou ${nome(poke(para).nome)}!`;
    botao.hidden = false; botao.focus();
    await new Promise((ok) => (botao.onclick = ok));
  }
  scrollTo(0, 0);
  abrirJornada(tela, dados, ajuda);
}

function campeao() {
  const j = salvo.jornada;
  ajuda.pintar("#ffd23e");
  tela.innerHTML = `<section class="evolucao hall" style="--t:#ffd23e"><div class="raios"></div><h2>Jornada concluída</h2><p>${j.derrotas ? `Foram ${j.derrotas} ${j.derrotas > 1 ? "derrotas" : "derrota"} ` : "Nenhuma derrota"}, na dificuldade ${DIFICULDADES[j.dificuldade].nome.toLowerCase()}.</p><div class="podio">${j.time.map((m, i) => `<img style="--i:${i}" src="${arte(m.id)}" alt="${poke(m.id).nome}">`).join("")}</div><div class="acoes centro"><button class="botao" id="outra">Começar outra jornada</button><button class="botao leve" id="levar">Usar este time nas batalhas</button></div></section>`;
  tela.querySelector("#outra").onclick = () => { salvo.jornada = null; salvar(); comecar(); };
  tela.querySelector("#levar").onclick = () => { ajuda.trocarTime(j.time.map((m) => ({ ...m }))); location.hash = "time"; };
}
