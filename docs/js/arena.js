// Escolha do treinador e tela da batalha.
import { Batalha, NOMES_ESTADOS, criarPokemon, eficacia } from "./motor.js";
import { DIFICULDADES, decidir, escolherSubstituto } from "./rival.js";
import { TREINADORES } from "./treinadores.js";
import { TIPOS, animado, salvar, salvo, sprite } from "./comum.js";

let tela, dados, sortear, escolhido = "brock", partida = 0;
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const op = salvo.opcoes;

/** Interrompe a animação de uma batalha em andamento quando a pessoa muda de seção. */
export function sairDaArena() { partida++; }

export function abrirArena(alvo, base, sorteador) {
  tela = alvo; dados = base; sortear = sorteador;
  if (!salvo.time.length) {
    tela.innerHTML = `<h2>Batalha</h2><p>Você precisa de pelo menos um Pokémon para lutar.</p><div class="acoes"><button class="botao" id="sortear">Sortear um time</button><a href="#pokedex">Escolher na Pokédex</a></div>`;
    tela.querySelector("#sortear").onclick = () => { salvo.time = sortear(); salvar(); abrirArena(tela, dados, sortear); };
    return;
  }
  tela.innerHTML = `<div class="arena"><section><h2>Contra quem?</h2><div class="treinadores">${TREINADORES.map((t) => linha(t)).join("")}${linha({ id: "sorteio", nome: "Treinador sorteado", local: "Time surpresa no nível que você escolher", time: [[132, 0]] })}</div></section><form class="opcoes"></form></div>`;
  tela.querySelector(".treinadores").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    escolhido = b.dataset.t;
    tela.querySelectorAll(".treinadores button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    opcoes();
    if (innerWidth <= 940) tela.querySelector(".opcoes").scrollIntoView({ block: "start" });
  };
  opcoes();
}

function linha(t) {
  const niveis = t.time.map((x) => x[1]), vencidas = salvo.vitorias[t.id] ?? [];
  const faixa = t.id === "sorteio" ? "" : `, nível ${Math.min(...niveis)} a ${Math.max(...niveis)}`;
  return `<button data-t="${t.id}" aria-pressed="${t.id === escolhido}"><img src="${sprite(t.time.at(-1)[0])}" alt="" width="64" height="64"><div><strong>${t.nome}</strong><span>${t.local}${faixa}</span></div><span class="vencido">${vencidas.length ? `Vencido no ${vencidas.map((d) => DIFICULDADES[d].nome.toLowerCase()).join(", ")}` : ""}</span></button>`;
}

function opcoes() {
  const t = TREINADORES.find((x) => x.id === escolhido);
  const grupo = (campo, titulo, lista, ajuda = "") => `<fieldset><legend>${titulo}</legend><div class="escolha">${lista.map(([v, n]) => `<label><input type="radio" name="${campo}" value="${v}" ${String(op[campo]) === v ? "checked" : ""}><span>${n}</span></label>`).join("")}</div>${ajuda && `<p class="ajuda">${ajuda}</p>`}</fieldset>`;
  const livre = op.niveis === "livre" || !t;
  const caixa = tela.querySelector(".opcoes");
  const nivel = nivelDoTime();
  caixa.innerHTML = `<div><h3>${t ? t.nome : "Treinador sorteado"}</h3>${t ? `<div class="fila">${rivais(t).map(([id, nv]) => `<img src="${sprite(id)}" alt="${dados.pokemon[id - 1].nome}" title="${dados.pokemon[id - 1].nome}, nível ${nv}">`).join("")}</div>` : `<p class="ajuda">Os Pokémon só aparecem na batalha.</p>`}</div>
  ${grupo("dificuldade", "Dificuldade", Object.entries(DIFICULDADES).map(([k, d]) => [k, d.nome]), DIFICULDADES[op.dificuldade].descricao)}
  ${grupo("formato", "Formato", [["6", "Time completo"], ["3", "3 contra 3"], ["1", "1 contra 1"]])}
  ${t ? grupo("niveis", "Nível do meu time", [["igual", "Igual ao rival"], ["acima", "5 acima"], ["abaixo", "5 abaixo"], ["livre", "Escolher"]]) : ""}
  ${livre ? `<label>Nível <output>${op.nivel}</output><input type="range" id="nivel" min="5" max="100" value="${op.nivel}" style="width:100%"></label>` : `<p class="ajuda" style="margin:-10px 0 0">Seu time luta no nível ${nivel}.</p>`}
  ${grupo("pocoes", "Poções", [["0", "Nenhuma"], ["2", "2"], ["5", "5"]])}
  <label><input type="checkbox" id="dicas" ${op.dicas ? "checked" : ""}> Mostrar se o golpe é eficaz</label>
  <button class="botao">Começar a batalha</button>`;
  caixa.onchange = (e) => {
    if (e.target.id === "nivel") return;
    if (e.target.id === "dicas") op.dicas = e.target.checked;
    else op[e.target.name] = e.target.value;
    salvar();
    const foco = e.target.type === "radio" && `input[name="${e.target.name}"]:checked`;
    if (foco) { opcoes(); caixa.querySelector(foco).focus(); }
  };
  if (livre) caixa.querySelector("#nivel").oninput = (e) => { op.nivel = Number(e.target.value); caixa.querySelector("output").textContent = op.nivel; salvar(); };
  caixa.onsubmit = (e) => { e.preventDefault(); lutar(); };
}

const limitar = (n) => Math.max(1, Math.min(100, Math.round(n)));
/** Time do treinador já no formato e na dificuldade escolhidos. O principal sempre fica. */
function rivais(t) {
  return t.time.slice(-Number(op.formato)).map(([id, nv]) => [id, limitar(nv * DIFICULDADES[op.dificuldade].nivel)]);
}
function nivelDoTime() {
  const t = TREINADORES.find((x) => x.id === escolhido);
  if (!t || op.niveis === "livre") return op.nivel;
  // Conta pelo nível original: se acompanhasse a dificuldade, ela não faria diferença.
  return limitar(t.time.at(-1)[1] + { igual: 0, acima: 5, abaixo: -5 }[op.niveis]);
}

/* Batalha */
function lutar() {
  const esta = ++partida;
  const t = TREINADORES.find((x) => x.id === escolhido) ?? { id: "sorteio", nome: "Treinador" };
  const regra = DIFICULDADES[op.dificuldade], nivel = nivelDoTime();
  const meu = salvo.time.slice(0, Number(op.formato)).map((m) => criarPokemon(dados, { ...m, nivel }));
  const dele = t.time ? rivais(t).map(([id, nv]) => criarPokemon(dados, { id, nivel: nv, iv: regra.iv }))
    : sortear(meu.length).map((m) => criarPokemon(dados, { ...m, nivel: limitar(nivel * regra.nivel), iv: regra.iv }));
  const b = new Batalha(dados, [{ nome: "Você", time: meu, pocoes: Number(op.pocoes) }, { nome: t.nome, time: dele, pocoes: regra.pocoes }]);

  tela.innerHTML = `<section class="combate" aria-label="Batalha contra ${t.nome}"><div class="cena"><div class="base r"></div><div class="base j"></div><div class="bicho r"></div><div class="bicho j"></div><div class="placa r"></div><div class="placa j"></div></div><div class="fala" aria-live="polite"></div><div class="comandos"></div></section>`;
  const $ = (s) => tela.querySelector(s);
  const sufixo = ["j", "r"];
  const vivo = () => esta === partida;

  function mostrarBicho(lado, id = b.ativo(lado).id) {
    const caixa = $(`.bicho.${sufixo[lado]}`);
    caixa.className = `bicho ${sufixo[lado]}`;
    caixa.innerHTML = `<img src="${animado(id, lado === 0)}" alt="${b.ativo(lado).nome}">`;
  }
  function mostrarPlaca(lado, visto) {
    const p = b.lados[lado].time[visto.indice], parte = visto.hp / p.hpMax;
    const caixa = $(`.placa.${sufixo[lado]}`);
    if (caixa.dataset.quem !== `${visto.indice}`) {
      caixa.dataset.quem = visto.indice;
      caixa.innerHTML = `<div class="linha"><span>${p.nome}</span><span>Nv. ${p.nivel}</span></div><div class="vida"><i></i></div><div class="pe"><span class="hp"></span><span class="estado"></span><span class="bolas" aria-label="Pokémon que ainda lutam"></span></div>`;
    }
    const vida = caixa.querySelector(".vida i");
    vida.style.width = `${parte * 100}%`;
    vida.className = parte > 0.5 ? "" : parte > 0.2 ? "meio" : "baixo";
    caixa.querySelector(".hp").textContent = lado === 0 ? `${visto.hp}/${p.hpMax}` : "";
    const estado = visto.estado ? NOMES_ESTADOS[visto.estado] : "";
    caixa.querySelector(".estado").textContent = estado;
    caixa.querySelector(".bolas").innerHTML = visto.bolas.map((v) => (v ? "●" : "<s>●</s>")).join("");
  }
  // O motor já resolveu o turno inteiro; a tela guarda o que a pessoa viu até agora.
  const visto = [0, 1].map((lado) => ({ indice: 0, hp: b.ativo(lado).hp, estado: null, bolas: b.lados[lado].time.map(() => true) }));

  async function narrar(eventos) {
    for (const e of eventos) {
      if (!vivo()) return;
      const caixa = e.lado !== undefined && $(`.bicho.${sufixo[e.lado]}`);
      if (e.tipo === "texto") { $(".fala").textContent = e.mensagem; await espera(950); }
      if (e.tipo === "golpe") { caixa.classList.add("ataca"); await espera(320); if (vivo()) caixa.classList.remove("ataca"); }
      if (e.tipo === "hp") {
        visto[e.lado].hp = e.hp; mostrarPlaca(e.lado, visto[e.lado]);
        if (e.dano) { caixa.classList.add("apanha"); await espera(420); if (vivo()) caixa.classList.remove("apanha"); }
        await espera(180);
      }
      if (e.tipo === "estado") { visto[e.lado].estado = e.estado; mostrarPlaca(e.lado, visto[e.lado]); }
      if (e.tipo === "transformar") mostrarBicho(e.lado, e.id);
      if (e.tipo === "desmaio") { visto[e.lado].bolas[visto[e.lado].indice] = false; mostrarPlaca(e.lado, visto[e.lado]); caixa.classList.add("cai"); await espera(480); }
      if (e.tipo === "troca") {
        const p = b.lados[e.lado].time[e.indice];
        Object.assign(visto[e.lado], { indice: e.indice, hp: e.hp, estado: e.estado });
        mostrarBicho(e.lado, p.original?.id ?? p.id); mostrarPlaca(e.lado, visto[e.lado]);
      }
    }
  }

  function menu() {
    const eu = b.ativo(0), rival = b.ativo(1), semPP = !eu.golpes.some((g) => g.ppAtual > 0);
    $(".fala").textContent = `O que ${eu.nome} vai fazer?`;
    const dica = (g) => {
      if (!op.dicas || !g.poder) return "";
      const v = eficacia(dados.tipos, g.tipo, rival.tipos);
      return v === 0 ? "Não afeta" : v > 1 ? "Super eficaz" : v < 1 ? "Pouco eficaz" : "";
    };
    $(".comandos").innerHTML = `<div class="golpes4">${semPP ? `<button class="golpe" data-g="0" style="--t:${TIPOS.normal[1]}"><strong>Struggle</strong></button>` : eu.golpes.map((g, i) => `<button class="golpe" data-g="${i}" style="--t:${TIPOS[g.tipo][1]}" ${g.ppAtual ? "" : "disabled"}><span><strong>${g.nome}</strong><small>${TIPOS[g.tipo][0]}${g.poder ? `, poder ${g.poder}` : ""}</small></span><small style="text-align:right">${g.ppAtual}/${g.pp}<br>${dica(g)}</small></button>`).join("")}</div>
      <div class="acoes"><button class="botao claro" data-a="trocar" ${b.reservas(0).length ? "" : "disabled"}>Trocar Pokémon</button><button class="botao claro" data-a="pocao" ${b.lados[0].pocoes && eu.hp < eu.hpMax ? "" : "disabled"}>Usar poção (${b.lados[0].pocoes})</button><button class="botao claro" data-a="sair">Desistir</button></div>`;
    $(".comandos").onclick = (e) => {
      const g = e.target.closest("[data-g]"), a = e.target.closest("[data-a]")?.dataset.a;
      if (g) turno({ tipo: "golpe", indice: Number(g.dataset.g) });
      else if (a === "pocao") turno({ tipo: "pocao" });
      else if (a === "trocar") escolherReserva(true).then((i) => (i === null ? menu() : turno({ tipo: "troca", indice: i })));
      else if (a === "sair") { sairDaArena(); abrirArena(tela, dados, sortear); }
    };
  }

  function escolherReserva(podeVoltar) {
    $(".fala").textContent = "Quem entra?";
    const livres = b.reservas(0);
    $(".comandos").innerHTML = `<div class="reservas">${b.lados[0].time.map((p, i) => `<button data-r="${i}" ${livres.includes(i) ? "" : "disabled"}><img src="${sprite(p.original?.id ?? p.id)}" alt=""><span><strong>${p.nome}</strong><br>${p.hp}/${p.hpMax}</span></button>`).join("")}</div>${podeVoltar ? `<div class="acoes"><button class="botao claro" data-r="">Voltar</button></div>` : ""}`;
    return new Promise((ok) => { $(".comandos").onclick = (e) => { const r = e.target.closest("[data-r]"); if (r) ok(r.dataset.r === "" ? null : Number(r.dataset.r)); }; });
  }

  async function turno(acao) {
    $(".comandos").onclick = null;
    $(".comandos").innerHTML = "";
    await narrar(b.jogar(acao, decidir(b, op.dificuldade)));
    if (!vivo()) return;
    if (b.vencedor !== null) return fim();
    if (b.ativo(1).hp <= 0) await narrar(b.substituir(1, escolherSubstituto(b, op.dificuldade)));
    if (vivo() && b.ativo(0).hp <= 0) {
      const i = await escolherReserva(false);
      $(".comandos").onclick = null;
      $(".comandos").innerHTML = "";
      await narrar(b.substituir(0, i));
    }
    if (vivo()) menu();
  }

  function fim() {
    const ganhou = b.vencedor === 0;
    if (ganhou && t.time) {
      const antes = salvo.vitorias[t.id] ?? [];
      if (!antes.includes(op.dificuldade)) { salvo.vitorias[t.id] = [...antes, op.dificuldade]; salvar(); }
    }
    const i = TREINADORES.indexOf(t), proximo = ganhou && i >= 0 ? TREINADORES[i + 1] : null;
    $(".fala").textContent = ganhou ? `Você venceu ${t.nome}!` : `${t.nome} venceu a batalha.`;
    $(".comandos").innerHTML = `<div class="fim"><div>${ganhou ? `Venceu em ${b.turno} turnos no ${DIFICULDADES[op.dificuldade].nome.toLowerCase()}, com ${b.lados[0].time.filter((p) => p.hp > 0).length} de ${meu.length} de pé.` : "Tente trocar um golpe, a ordem do time ou o nível."}</div><div class="acoes">${proximo ? `<button class="botao" data-f="proximo">Enfrentar ${proximo.nome}</button>` : ""}<button class="botao ${proximo ? "claro" : ""}" data-f="de-novo">Lutar de novo</button><button class="botao claro" data-f="lista">Escolher outro treinador</button></div></div>`;
    $(".comandos").onclick = (e) => {
      const f = e.target.closest("[data-f]")?.dataset.f;
      if (!f) return;
      if (f === "de-novo") return lutar();
      if (f === "proximo") escolhido = proximo.id;
      abrirArena(tela, dados, sortear);
    };
  }

  for (const lado of [1, 0]) { mostrarBicho(lado); mostrarPlaca(lado, visto[lado]); }
  tela.querySelector(".combate").scrollIntoView({ block: "start" });
  narrar([{ tipo: "texto", mensagem: `${t.nome} quer batalhar!` }, { tipo: "texto", mensagem: `${t.nome} mandou ${b.ativo(1).nome}!` }, { tipo: "texto", mensagem: `Vai, ${b.ativo(0).nome}!` }]).then(() => vivo() && menu());
}
