// Modo Jornada: escolher o inicial, capturar nos lugares do mapa, vencer os treinadores em ordem e evoluir.
import { DIFICULDADES } from "./rival.js";
import { LUGARES, TREINADORES } from "./treinadores.js";
import { INICIAIS, encontros, membro, prepararRival, subirNivel, tamanhoNaJornada, timeDoTreinador } from "./times.js";
import { criarPokemon } from "./motor.js";
import { animar, arte, cor, desenho, grito, nome, parado, salvar, salvo, selo } from "./comum.js";
import { cenario } from "./cenarios.js";
import { Efeitos, espera } from "./efeitos.js";
import { som } from "./sons.js";

let tela, dados, ajuda;
const poke = (id) => dados.pokemon[id - 1];
const nivelDa = (etapa) => TREINADORES[Math.min(etapa, 12)].time.at(-1)[1];
const SELO = `<svg class="selo" viewBox="0 0 100 100" aria-hidden="true"><path d="M2 46a48 48 0 0 1 96 0H70a20 20 0 0 0-40 0zM2 54a48 48 0 0 0 96 0H70a20 20 0 0 1-40 0z"/></svg>`;
/** O lugar da parada atual, se ainda não houve captura nele. */
const lugarDe = (j) => (j.visitado === j.etapa ? null : LUGARES[j.etapa]);

export function abrirJornada(alvo, base, funcoes) {
  tela = alvo; dados = base; ajuda = funcoes;
  const j = salvo.jornada;
  if (!j) return comecar();
  if (j.etapa >= TREINADORES.length) return campeao();
  mapa();
}

/* Começo */
function comecar() {
  let escolhido = INICIAIS[Math.floor(Math.random() * INICIAIS.length)], dificuldade = "normal";
  tela.innerHTML = `<section class="inicio"><div class="inicial-foto">${SELO}<img alt=""></div>
    <div class="inicial-dados"><h2>Escolha seu inicial</h2><strong aria-live="polite"></strong>
      <div class="iniciais">${INICIAIS.map((id) => `<button data-id="${id}" aria-label="${poke(id).nome}"><img src="${desenho(id)}" alt=""></button>`).join("")}</div>
      <div class="escolha" role="radiogroup" aria-label="Dificuldade">${Object.entries(DIFICULDADES).map(([k, d]) => `<label><input type="radio" name="dif" value="${k}" ${k === dificuldade ? "checked" : ""}><span>${d.nome}</span></label>`).join("")}</div>
      <button class="botao" id="partir">Começar</button></div></section>`;
  const foto = tela.querySelector(".inicial-foto img"), titulo = tela.querySelector(".inicial-dados strong");
  const pintar = () => {
    const p = poke(escolhido);
    ajuda.pintar(cor(p.tipos[0]));
    foto.src = arte(escolhido);
    titulo.textContent = p.nome;
    tela.querySelectorAll(".iniciais button").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.id) === escolhido));
    animar(foto, [{ transform: "translateX(70px) scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2,.9,.3,1)" });
    animar(titulo, [{ transform: "translateY(24px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.9,.3,1)" });
  };
  pintar();
  tela.querySelector(".iniciais").onclick = (e) => {
    const b = e.target.closest("button"); if (!b || Number(b.dataset.id) === escolhido) return;
    escolhido = Number(b.dataset.id);
    pintar();
    if (salvo.som) grito(escolhido, 0.2);
  };
  tela.querySelectorAll("[name=dif]").forEach((r) => (r.onchange = () => (dificuldade = r.value)));
  tela.querySelector("#partir").onclick = () => {
    salvo.jornada = { etapa: 0, dificuldade, time: [membro(dados, escolhido, nivelDa(0))], derrotas: 0 };
    salvar();
    scrollTo(0, 0);
    mapa();
  };
}

/* Captura */
function explorar(lugar) {
  const j = salvo.jornada, nivel = nivelDa(j.etapa);
  // Ficam guardados: sair e voltar não sorteia outros.
  j.oferta ??= encontros(dados, j.time, nivel, { tipos: lugar.tipos });
  salvar();
  tela.innerHTML = `<section class="selva"><div class="cena-selva">${cenario(lugar.cena)}<div class="soltos">${j.oferta.map((id, i) => `<button data-id="${id}" style="--i:${i}" aria-label="${poke(id).nome}"><img src="${arte(id)}" alt=""></button>`).join("")}</div></div><div class="painel-selva" aria-live="polite"></div></section>`;
  scrollTo(0, 0);
  const cena = tela.querySelector(".cena-selva"), painel = tela.querySelector(".painel-selva"), soltos = tela.querySelector(".soltos"), fx = new Efeitos(cena);
  painel.innerHTML = `<div><h2>${lugar.nome}</h2><p>Três Pokémon selvagens. Toque em um para ver os golpes.</p></div><button class="botao leve" data-mapa>Voltar ao mapa</button>`;
  soltos.onclick = (e) => {
    const b = e.target.closest("[data-id]"); if (!b) return;
    const id = Number(b.dataset.id), p = poke(id);
    soltos.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    if (salvo.som) grito(id, 0.2);
    painel.innerHTML = `<div><h2>${nome(p.nome)} <small>nível ${nivel}</small></h2><div class="tipos">${p.tipos.map((t) => selo(t)).join("")}</div><p>${membro(dados, id, nivel).golpes.map((g) => dados.golpes[g].nome).join(", ")}</p></div><div class="acoes"><button class="botao" data-lancar="${id}">Lançar Pokébola</button><button class="botao leve" data-mapa>Voltar ao mapa</button></div>`;
  };
  painel.onclick = (e) => {
    const alvo = e.target.closest("button"); if (!alvo) return;
    if ("mapa" in alvo.dataset) mapa();
    else if (alvo.dataset.lancar) lancar(Number(alvo.dataset.lancar));
  };

  async function lancar(id) {
    const b = soltos.querySelector(`[data-id="${id}"]`), img = b.firstChild, aqui = tela.firstElementChild;
    soltos.onclick = null;
    painel.innerHTML = `<div><h2>Você lançou uma Pokébola</h2></div>`;
    const alvo = fx.ponto(b, 0.55), chao = fx.ponto(b, 0.9), bola = new Image();
    bola.src = "bola.svg"; bola.alt = ""; bola.className = "bola-voa";
    cena.append(bola);
    const em = (x, y, giro = 0, escala = 1) => `translate(${x}px,${y}px) rotate(${giro}deg) scale(${escala})`;
    const deX = cena.clientWidth / 2, deY = cena.clientHeight;
    await animar(bola, [{ transform: em(deX, deY, 0, 1.9) }, { transform: em((deX + alvo.x) / 2, Math.min(alvo.y, deY) * 0.45, 420, 1.4), offset: 0.55, easing: "ease-in" }, { transform: em(alvo.x, alvo.y, 720) }], { duration: 650, fill: "forwards" });
    if (!aqui.isConnected) return;
    som("bola");
    fx.explodir(alvo, 30, 300, { cor: "#ff8a96", luz: true });
    await animar(img, [{ transform: "none", filter: "brightness(1)" }, { transform: "scale(.9)", filter: "brightness(6)", offset: 0.4 }, { transform: "scale(0)", filter: "brightness(8)" }], { duration: 380, fill: "forwards" });
    img.style.visibility = "hidden";
    await animar(bola, [{ transform: em(alvo.x, alvo.y) }, { transform: em(chao.x, chao.y) }], { duration: 300, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    for (let i = 0; i < 3 && aqui.isConnected; i++) {
      som("toque");
      await animar(bola, [0, -24, 20, 0].map((g) => ({ transform: em(chao.x, chao.y, g) })), { duration: 420, fill: "forwards" });
      if (!parado()) await espera(180);
    }
    if (!aqui.isConnected) return;
    som("perfeito");
    fx.anel(chao, "#ffe45c", 150);
    fx.explodir(chao, 30, 320, { cor: "#ffe45c", forma: "estrela", luz: true });
    capturado(id);
  }

  function capturado(id) {
    const p = poke(id), cheio = j.time.length >= 6;
    const guardar = (vaga) => { j.time[vaga] = membro(dados, id, nivel); concluir(); };
    const concluir = () => { j.visitado = j.etapa; delete j.oferta; salvar(); };
    if (!cheio) {
      guardar(j.time.length);
      painel.innerHTML = `<div><h2>${nome(p.nome)} foi capturado</h2><p>Seu time agora tem ${j.time.length} Pokémon.</p></div><button class="botao" data-mapa>Continuar</button>`;
      painel.querySelector("button").focus();
      return;
    }
    painel.innerHTML = `<div><h2>${nome(p.nome)} foi capturado</h2><p>O time já tem seis. Escolha quem sai para ele entrar.</p></div><div class="faixa-time">${j.time.map((m, i) => `<button data-sai="${i}"><img src="${desenho(m.id)}" alt=""><span>${nome(poke(m.id).nome)}</span></button>`).join("")}<button data-sai="novo"><img src="${desenho(id)}" alt=""><span>Soltar ${nome(p.nome)}</span></button></div>`;
    painel.onclick = (e) => {
      const b = e.target.closest("[data-sai]"); if (!b) return;
      if (b.dataset.sai === "novo") concluir(); else guardar(Number(b.dataset.sai));
      mapa();
    };
  }
}

/* Mapa */
// Girar o celular muda quantas paradas cabem por linha.
matchMedia("(max-width: 760px)").addEventListener("change", () => tela?.querySelector(".trajeto") && mapa());

function mapa(direto = false) {
  const j = salvo.jornada, t = TREINADORES[j.etapa], nivel = nivelDa(j.etapa);
  const lugar = direto ? null : lugarDe(j), pendente = direto && lugarDe(j);
  ajuda.pintar(cor(lugar ? lugar.cena : t.tipo));
  const colunas = matchMedia("(max-width: 760px)").matches === false ? 7 : 4, linhas = Math.ceil(TREINADORES.length / colunas);
  const posicao = (i) => { const l = Math.floor(i / colunas), c = i % colunas; return [((l % 2 ? colunas - 1 - c : c) + 0.5) / colunas * 100, ((l + 0.5) / linhas) * 100 + (c % 2 ? 5 : -5)]; };
  const trilha = (ate) => TREINADORES.slice(0, ate + 1).map((_, i) => posicao(i).join()).join(" ");
  const rivais = timeDoTreinador(dados, t, { dificuldade: j.dificuldade, jornada: true, tamanho: tamanhoNaJornada(t, j.etapa, j.dificuldade) });
  const topo = lugar
    ? `<section class="parada lugar" style="--t:${cor(lugar.cena)}">${cenario(lugar.cena)}<div class="recado"><p>Antes de ${t.nome}</p><h2>${lugar.nome}</h2><p>Aqui você pode capturar um Pokémon.</p><div class="acoes"><button class="botao" id="explorar">Procurar Pokémon</button><button class="botao leve" id="pular">Ir para ${t.nome}</button></div></div></section>`
    : `<section class="parada" style="--t:${cor(t.tipo)}">${cenario(t.tipo)}<img class="chefe" src="${arte(t.time.at(-1)[0])}" alt=""><div class="recado"><p>${j.etapa < 8 ? `Ginásio ${j.etapa + 1} de 8` : j.etapa < 12 ? `Elite dos Quatro, luta ${j.etapa - 7} de 4` : "Final da Liga"}</p><h2>${t.nome}</h2><p>${rivais.length} Pokémon, até o nível ${Math.max(...rivais.map((r) => r[1]))}.</p><div class="acoes"><button class="botao" id="lutar">Batalhar</button>${pendente ? `<button class="botao leve" id="voltar">Voltar para ${pendente.nome}</button>` : ""}</div></div></section>`;
  tela.innerHTML = `${topo}
    <section class="equipe"><h2>Seu time <small>nível ${nivel}</small></h2><div class="faixa-time grande">${j.time.map((m, i) => `<button data-i="${i}" title="${i ? "Colocar para entrar primeiro" : "Entra primeiro"}" style="--t:${cor(poke(m.id).tipos[0])}"><img src="${arte(m.id)}" alt=""><span>${nome(poke(m.id).nome)}</span></button>`).join("")}</div><p class="ajuda">O primeiro da esquerda começa a batalha. Toque em outro para colocá-lo no lugar.</p></section>
    <section class="rota"><h2>Treinadores</h2><div class="trajeto" style="--l:${linhas}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${trilha(12)}"/><polyline class="feito" points="${trilha(j.etapa)}"/></svg>${TREINADORES.map((x, i) => { const [l, a] = posicao(i); return `<div class="ponto-rota ${i < j.etapa ? "vencido" : i === j.etapa ? "agora" : "futuro"}" style="left:${l}%;top:${a}%;--t:${cor(x.tipo)}"><i><img src="${desenho(x.time.at(-1)[0])}" alt=""></i><span>${x.nome}</span></div>`; }).join("")}</div></section>
    <div class="acoes centro"><p class="ajuda" style="margin:0">Dificuldade: ${DIFICULDADES[j.dificuldade].nome}. ${j.derrotas ? `${j.derrotas} ${j.derrotas > 1 ? "derrotas" : "derrota"}.` : "Nenhuma derrota."}</p><button class="link" id="recomecar">Começar outra jornada</button></div>`;
  const ao = (id, fazer) => { const b = tela.querySelector(id); if (b) b.onclick = fazer; };
  ao("#lutar", () => lutarAgora(t, rivais, nivel));
  ao("#explorar", () => explorar(lugar));
  ao("#pular", () => mapa(true));
  ao("#voltar", () => mapa());
  tela.querySelector(".faixa-time").onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b || b.dataset.i === "0") return; j.time.unshift(...j.time.splice(Number(b.dataset.i), 1)); salvar(); som("toque"); mapa(direto); };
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
      delete j.oferta;
      if (j.etapa < TREINADORES.length) {
        const { time, evoluiu } = subirNivel(dados, j.time, nivelDa(j.etapa));
        j.time = time;
        j.evoluiu = evoluiu;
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
