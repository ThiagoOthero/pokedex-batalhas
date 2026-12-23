// Escolha do treinador e tela da batalha.
import { Batalha, FORCA_TOTAL, NOMES_ESTADOS, criarPokemon, eficacia } from "./motor.js";
import { DIFICULDADES, decidir, escolherSubstituto, intencao } from "./rival.js";
import { TREINADORES } from "./treinadores.js";
import { ICONES, TIPOS, animar, arte, cor, desenho, grito, nome, parado, salvar, salvo } from "./comum.js";
import { cenario } from "./cenarios.js";
import { prepararRival, timeDoTreinador } from "./times.js";
import { som } from "./sons.js";
import { Efeitos, espera, ritmo } from "./efeitos.js";

let tela, dados, ajuda, escolhido = "brock", partida = 0;
const op = salvo.opcoes;
const SORTEIO = { id: "sorteio", nome: "Sorteado", local: "Time surpresa", tipo: "fairy" };
const atual = () => TREINADORES.find((x) => x.id === escolhido) ?? SORTEIO;
const atalhos = (e) => { if (/^[1-4]$/.test(e.key)) tela.querySelector(`.golpe[data-g="${e.key - 1}"]:not(:disabled)`)?.click(); };

/** Interrompe a batalha em andamento quando a pessoa muda de seção. */
export function sairDaArena() { partida++; removeEventListener("keydown", atalhos); document.body.classList.remove("lutando"); }

export function abrirArena(alvo, base, funcoes) {
  tela = alvo; dados = base; ajuda = funcoes;
  if (!salvo.time.length) {
    tela.innerHTML = `<div class="cabeca"><div><h2>Você ainda não tem um time</h2><p class="ajuda">Escolha pelo menos um Pokémon para lutar.</p></div><div class="acoes"><button class="botao" id="sortear">Sortear um time</button><a class="botao leve" href="#pokedex">Escolher na Pokédex</a></div></div>`;
    tela.querySelector("#sortear").onclick = () => { salvo.time = ajuda.sortear(); ajuda.guardar(); lista(); };
    return;
  }
  lista();
}

function lista() {
  tela.innerHTML = `<div class="arena"><section><h2 style="margin-top:10px">Treinadores</h2><div class="treinadores">${[...TREINADORES, SORTEIO].map(cartaz).join("")}</div></section><form class="opcoes"></form></div>`;
  tela.querySelector(".treinadores").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    escolhido = b.dataset.t;
    tela.querySelectorAll(".cartaz").forEach((x) => x.setAttribute("aria-pressed", x === b));
    opcoes();
    if (innerWidth <= 1000) tela.querySelector(".opcoes").scrollIntoView({ block: "start", behavior: "smooth" });
  };
  opcoes();
}

function cartaz(t, i) {
  const niveis = t.time?.map((x) => x[1]), vencidas = salvo.vitorias[t.id] ?? [];
  const medalhas = Object.entries(DIFICULDADES).map(([k, d]) => `<i class="${vencidas.includes(k) ? "venceu" : ""}" title="${d.nome}: ${vencidas.includes(k) ? "vencido" : "ainda não"}"></i>`).join("");
  return `<button class="cartaz" data-t="${t.id}" aria-pressed="${t.id === escolhido}" style="--t:${cor(t.tipo)};--i:${i}">${t.time ? `<img src="${arte(t.time.at(-1)[0])}" alt="">` : `<span class="misterio">${[94, 25, 143, 130].map((id) => `<img src="${desenho(id)}" alt="">`).join("")}</span>`}<strong>${t.nome}</strong><span>${t.local}${niveis ? `<br>Nível ${Math.min(...niveis)} a ${Math.max(...niveis)}` : ""}</span>${t.time ? `<span class="medalhas">${medalhas}</span>` : ""}</button>`;
}

function opcoes() {
  const t = atual(), livre = op.niveis === "livre" || !t.time;
  ajuda.pintar(cor(t.tipo));
  const grupo = (campo, titulo, itens, texto = "") => `<fieldset><legend>${titulo}</legend><div class="escolha">${itens.map(([v, n]) => `<label><input type="radio" name="${campo}" value="${v}" ${String(op[campo]) === v ? "checked" : ""}><span>${n}</span></label>`).join("")}</div>${texto && `<p class="ajuda">${texto}</p>`}</fieldset>`;
  const caixa = tela.querySelector(".opcoes");
  caixa.innerHTML = `<div><h2>${t.time ? `Contra ${t.nome}` : "Treinador sorteado"}</h2>${t.time ? `<div class="fila">${rivais(t).map(([id, nv]) => `<img src="${desenho(id)}" alt="${dados.pokemon[id - 1].nome}" title="${dados.pokemon[id - 1].nome}, nível ${nv}">`).join("")}</div>` : `<p class="ajuda">O time só aparece quando a batalha começa.</p>`}</div>
  <div class="meus"><strong>Seu time</strong><div class="fila">${salvo.time.map((m, i) => { const n = dados.pokemon[m.id - 1].nome; return `<button type="button" class="tirar ${i < Number(op.formato) ? "" : "fora"}" data-tirar="${m.id}" title="Tirar ${n} do time" aria-label="Tirar ${n} do time"><img src="${desenho(m.id)}" alt=""><i>${ICONES.fechar}</i></button>`; }).join("")}</div></div>
  <div class="iniciar"><button class="botao">Batalhar</button>${t.time ? `<button type="button" class="botao leve" id="contra">Montar um time contra ${t.nome}</button>` : ""}</div>
  ${grupo("dificuldade", "Dificuldade", Object.entries(DIFICULDADES).map(([k, d]) => [k, d.nome]), DIFICULDADES[op.dificuldade].descricao)}
  ${grupo("formato", "Formato", [["6", "Completo"], ["3", "3 contra 3"], ["1", "1 contra 1"]])}
  ${t.time ? grupo("niveis", "Nível do meu time", [["igual", "Igual"], ["acima", "+5"], ["abaixo", "\u22125"], ["livre", "Escolher"]], livre ? "" : `Seu time luta no nível ${nivelDoTime()}.`) : ""}
  ${livre ? `<label><strong>Nível</strong><output>${op.nivel}</output><input type="range" id="nivel" min="5" max="100" value="${op.nivel}"></label>` : ""}
  ${grupo("pocoes", "Poções", [["0", "Nenhuma"], ["2", "2"], ["5", "5"]])}
  <label class="troca"><input type="checkbox" id="dicas" ${op.dicas ? "checked" : ""}> Mostrar se o golpe é eficaz</label>
  <label class="troca"><input type="checkbox" id="tempo" ${op.tempo ? "checked" : ""}> Bônus por acertar o tempo</label>`;
  caixa.onchange = (e) => {
    if (e.target.id === "nivel") return;
    if (e.target.type === "checkbox") op[e.target.id] = e.target.checked;
    else op[e.target.name] = e.target.value;
    salvar();
    if (e.target.type === "radio") { const foco = `input[name="${e.target.name}"]:checked`; opcoes(); caixa.querySelector(foco).focus(); }
  };
  caixa.querySelector(".meus").onclick = (e) => {
    const b = e.target.closest("[data-tirar]"); if (!b) return;
    ajuda.tirar(Number(b.dataset.tirar));
    if (salvo.time.length) opcoes(); else abrirArena(tela, dados, ajuda);
  };
  if (t.time) caixa.querySelector("#contra").onclick = () => { ajuda.montarContra(timeDoTreinador(dados, t, { dificuldade: op.dificuldade, tamanho: 6 })); som("bola"); opcoes(); };
  if (livre) caixa.querySelector("#nivel").oninput = (e) => { op.nivel = Number(e.target.value); caixa.querySelector("output").textContent = op.nivel; salvar(); };
  caixa.onsubmit = (e) => { e.preventDefault(); lutarLivre(); };
}

const limitar = (n) => Math.max(1, Math.min(100, Math.round(n)));
/** Time do treinador já no formato e na dificuldade escolhidos. O principal sempre fica. */
function rivais(t) {
  const cabem = Number(op.formato), completa = DIFICULDADES[op.dificuldade].completa;
  return timeDoTreinador(dados, t, { dificuldade: op.dificuldade, tamanho: completa ? Math.min(cabem, Math.max(salvo.time.length, 1)) : Math.min(cabem, t.time.length) });
}
function nivelDoTime() {
  const t = atual();
  if (!t.time || op.niveis === "livre") return op.nivel;
  // Conta pelo nível original: se acompanhasse a dificuldade, ela não faria diferença.
  return limitar(t.time.at(-1)[1] + { igual: 0, acima: 5, abaixo: -5 }[op.niveis]);
}

function lutarLivre() {
  const t = atual(), dificuldade = op.dificuldade, regra = DIFICULDADES[dificuldade], nivel = nivelDoTime(), escalados = salvo.time.slice(0, Number(op.formato));
  lutar(tela, dados, {
    t, dificuldade, pocoes: Number(op.pocoes),
    meu: () => escalados.map((m) => criarPokemon(dados, { ...m, nivel })),
    dele: () => (t.time ? prepararRival(dados, rivais(t), dificuldade) : ajuda.sortear(escalados.length).map((m) => criarPokemon(dados, { ...m, nivel: limitar(nivel * regra.nivel), iv: regra.iv }))),
    voltar: lista,
    outro: (id) => { escolhido = id; lista(); },
  });
}

/* Batalha */
const ESTADO_COR = { paralysis: "#ffd23e", sleep: "#a794ff", freeze: "#86e4e8", burn: "#ff8551", poison: "#cb84f2" };
const TEMPO = { perfeito: 1.2, bom: 1.1, normal: 1 };
const MOLA = "cubic-bezier(.3,1.5,.5,1)";

/** Uma batalha inteira. Quem chama diz quem luta e o que acontece depois: a arena livre e a jornada usam a mesma tela. */
export function lutar(alvo, origem, luta) {
  tela = alvo; dados = origem;
  sairDaArena();
  const esta = partida;
  document.body.classList.add("lutando");
  const { t, dificuldade: dif } = luta, regra = DIFICULDADES[dif];
  const meu = luta.meu(), dele = luta.dele();
  const rivalNome = t.time ? t.nome : "Treinador";
  const b = new Batalha(dados, [{ nome: "Você", time: meu, pocoes: luta.pocoes }, { nome: rivalNome, time: dele, pocoes: regra.pocoes }]);
  const especie = (p) => dados.pokemon[(p.original?.id ?? p.id) - 1];
  const placar = { maior: 0, golpe: "", perfeitos: 0 };

  tela.innerHTML = `<section class="combate" style="--t:${cor(t.tipo)}" aria-label="Batalha contra ${rivalNome}"><div class="cena"><div class="mundo">${cenario(t.tipo)}<div class="base r"></div><div class="base j"></div><div class="bicho r"></div><div class="bicho j"></div></div><div class="sombra"></div><div class="placa r" hidden></div><div class="placa j" hidden></div><div class="balao" hidden></div></div><div class="fala" aria-live="polite"></div><div class="comandos" inert></div></section>`;
  const $ = (s) => tela.querySelector(s);
  const cena = $(".cena"), mundo = $(".mundo"), fala = $(".fala"), comandos = $(".comandos"), balao = $(".balao");
  const lado = (n) => (n ? "r" : "j");
  const bicho = (n) => $(`.bicho.${lado(n)}`), placa = (n) => $(`.placa.${lado(n)}`), base = (n) => $(`.base.${lado(n)}`);
  const vivo = () => esta === partida;
  const fx = new Efeitos(cena);
  addEventListener("keydown", atalhos);

  // O motor resolve o turno inteiro de uma vez; a tela guarda o que a pessoa viu até agora.
  const visto = [0, 1].map((n) => ({ indice: 0, hp: b.ativo(n).hp, estado: null, energia: 0, bolas: b.lados[n].time.map(() => true) }));
  let planoRival = null, forcaTotal = false;

  const camera = (n, zoom = 1.16) => { mundo.style.transformOrigin = n ? "76% 45%" : "26% 68%"; mundo.style.transform = `scale(${zoom})`; };
  const soltarCamera = () => (mundo.style.transform = "");

  function figura(n, id) {
    const p = dados.pokemon[id - 1], img = new Image();
    img.alt = p.nome;
    // Os menores continuam visíveis e os gigantes cabem na cena, mas dá para sentir a diferença de tamanho.
    img.style.height = `${Math.round(Math.max(56, Math.min(100, 50 + 34 * Math.sqrt(p.altura))))}%`;
    img.classList.toggle("voa", p.tipos.includes("flying") || p.tipos.includes("ghost"));
    const pronto = new Promise((ok) => { img.onload = img.onerror = ok; });
    img.src = arte(id);
    bicho(n).replaceChildren(img);
    return pronto;
  }

  function mostrarPlaca(n) {
    const v = visto[n], p = b.lados[n].time[v.indice], parte = (v.hp / p.hpMax) * 100, caixa = placa(n);
    if (caixa.dataset.quem !== String(v.indice)) {
      caixa.dataset.quem = v.indice;
      caixa.innerHTML = `<div class="linha"><strong>${nome(p.nome)}</strong><span>Nv. ${p.nivel}</span></div><div class="vida"><i class="rastro"></i><i class="atual"></i></div><div class="energia" role="img"><i></i></div><div class="rodape"><span class="hp"></span><span class="estado"></span><span class="bolas" role="img"></span></div>`;
    }
    caixa.hidden = false;
    caixa.querySelector(".rastro").style.width = `${parte}%`;
    const barra = caixa.querySelector(".atual");
    barra.style.width = `${parte}%`;
    barra.className = `atual ${parte > 50 ? "" : parte > 20 ? "meio" : "baixo"}`;
    const energia = caixa.querySelector(".energia");
    energia.classList.toggle("cheia", v.energia >= 100);
    energia.setAttribute("aria-label", `Energia ${v.energia}%`);
    energia.firstChild.style.width = `${v.energia}%`;
    if (n === 0) caixa.querySelector(".hp").textContent = `${v.hp} / ${p.hpMax}`;
    const etiqueta = caixa.querySelector(".estado");
    etiqueta.textContent = NOMES_ESTADOS[v.estado] ?? "";
    etiqueta.style.background = ESTADO_COR[v.estado] ?? "";
    const bolas = caixa.querySelector(".bolas");
    bolas.innerHTML = v.bolas.map((ok) => `<i class="${ok ? "" : "fora"}"></i>`).join("");
    bolas.setAttribute("aria-label", `${v.bolas.filter(Boolean).length} de pé`);
  }

  function cartaz(texto, tinta = "#fff", extra = "") {
    const c = document.createElement("div");
    c.className = `chamada ${extra}`;
    c.style.setProperty("--c", tinta);
    c.innerHTML = `<span>${texto}</span>`;
    cena.append(c);
    animar(c.firstChild, [{ transform: "translateX(-60vw) skewX(-20deg)" }, { transform: "translateX(0) skewX(0)", offset: 0.2 }, { transform: "translateX(14px)", offset: 0.8 }, { transform: "translateX(60vw) skewX(-20deg)" }], { duration: ritmo(1150), easing: "ease-in-out" });
    setTimeout(() => c.remove(), ritmo(1150));
  }

  /** Abertura: os dois lados se encaram antes de a cortina abrir. */
  async function abertura() {
    const eu = meu[0], ele = dele.at(-1), v = document.createElement("div");
    v.className = "versus junto";
    v.innerHTML = `<div class="banda j" style="--c:${cor(especie(eu).tipos[0])}"><img src="${arte(eu.id)}" alt=""><strong>Você</strong></div><div class="banda r" style="--c:${cor(t.tipo)}"><img src="${t.time ? arte(ele.id) : "bola.svg"}" alt=""><strong>${rivalNome}</strong></div><b>VS</b>`;
    cena.append(v);
    const [j, r, vs] = v.children;
    animar(j, [{ transform: "translateX(-100%)" }, { transform: "none" }], { duration: ritmo(420), easing: "cubic-bezier(.2,.9,.2,1)" });
    animar(r, [{ transform: "translateX(100%)" }, { transform: "none" }], { duration: ritmo(420), easing: "cubic-bezier(.2,.9,.2,1)" });
    for (const [el, s] of [[j, -1], [r, 1]]) animar(el.firstChild, [{ transform: `translateX(${s * 120}px)` }, { transform: `translateX(${-s * 14}px)` }], { duration: ritmo(1800), easing: "cubic-bezier(.1,.8,.3,1)" });
    animar(vs, [{ transform: "translate(-50%,-50%) scale(5)", opacity: 0 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 1 }], { duration: ritmo(320), delay: ritmo(380), fill: "backwards", easing: "ease-in" }).then(() => vivo() && fx.tremer(9));
    await Promise.race([espera(1900), new Promise((ok) => (v.onclick = ok))]);
    vs.remove();
    v.classList.remove("junto");
    await Promise.all([animar(j, [{ transform: "none" }, { transform: "translateX(-105%)" }], { duration: ritmo(380), easing: "ease-in", fill: "forwards" }), animar(r, [{ transform: "none" }, { transform: "translateX(105%)" }], { duration: ritmo(380), easing: "ease-in", fill: "forwards" })]);
    v.remove();
  }

  async function entrar(n) {
    const p = b.lados[n].time[visto[n].indice], e = especie(p);
    placa(n).hidden = true;
    bicho(n).replaceChildren();
    const carregada = figura(n, e.id), img = bicho(n).firstChild;
    img.style.visibility = "hidden";
    await Promise.all([fx.lancar(base(n), n === 0, e.tipos[0]), Promise.race([carregada, new Promise((ok) => setTimeout(ok, 1500))])]);
    if (!vivo()) return;
    img.style.visibility = "";
    if (salvo.som) grito(e.id, 0.18);
    mostrarPlaca(n);
    animar(placa(n), [{ transform: `translateX(${n ? -80 : 80}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: ritmo(380), easing: MOLA });
    som("bola");
    await animar(bicho(n), [{ transform: "translateY(-46%) scale(.15)", filter: "brightness(9)" }, { transform: "translateY(-30%) scale(1.05)", filter: "brightness(6)", offset: 0.45, easing: "ease-in" }, { transform: "scale(1.12,.84)", filter: "brightness(1.6)", offset: 0.75 }, { transform: "none", filter: "brightness(1)" }], { duration: ritmo(620) });
    if (vivo()) { fx.poeira(base(n)); fx.tremer(3); }
  }

  async function narrar(eventos) {
    for (const e of eventos) {
      if (!vivo()) return;
      const n = e.lado, v = visto[n];
      if (e.tipo === "texto") {
        // O que já aparece em cima do Pokémon não precisa segurar o turno.
        const visual = /super eficaz|muito eficaz|crítico|se protegeu/.test(e.mensagem);
        if (!visual) { fala.innerHTML = nome(e.mensagem); await espera(/ usou /.test(e.mensagem) ? 380 : 760); }
      }
      if (e.tipo === "energia") { v.energia = e.energia; mostrarPlaca(n); }
      if (e.tipo === "total") {
        cena.classList.add("escura");
        camera(n, 1.3);
        cartaz(e.nome, cor(e.golpe ?? "normal"), "enorme");
        if (salvo.som) grito(especie(b.lados[n].time[v.indice]).id, 0.22);
        animar(bicho(n), Array.from({ length: 13 }, (_, i) => ({ translate: `${i % 2 ? 4 : -4}px 0`, filter: `brightness(${1 + i * 0.09})` })), { duration: ritmo(850) });
        som("carga");
        await fx.carregar(bicho(n), e.golpe ?? "normal");
        soltarCamera();
        cena.classList.remove("escura");
        fx.clarao("#fff", 0.9);
      }
      if (e.tipo === "defesa") { som("escudo"); fx.escudo(bicho(n)); animar(bicho(n), [{ transform: "none" }, { transform: "scale(1.06,.9)" }, { transform: "none" }], { duration: ritmo(400) }); fala.innerHTML = `${nome(b.lados[n].time[v.indice].nome)} se protegeu!`; await espera(420); }
      if (e.tipo === "golpe") {
        const s = n ? -1 : 1, alvo = bicho(1 - n), tipo = e.golpe ?? "normal";
        if (e.classe === "status") {
          if (e.noRival) { fx.tipoAura(bicho(n), tipo); await fx.viajar(bicho(n), alvo, tipo, false); fx.tipoAura(alvo, tipo, false); } else fx.tipoAura(bicho(n), tipo);
          await espera(380);
        } else if (e.classe === "physical") {
          const de = fx.ponto(bicho(n)), ate = fx.ponto(alvo), dx = (ate.x - de.x) * 0.72, dy = (ate.y - de.y) * 0.72;
          // Recua, dispara até o alvo e volta. A batida entra no momento do contato.
          animar(bicho(n), [{ transform: "none" }, { transform: `translate(${-34 * s}px,8px) scale(1.04,.94)`, offset: 0.3, easing: "cubic-bezier(.7,0,1,.6)" }, { transform: `translate(${dx}px,${dy}px) scale(${n ? 1.12 : 0.88})`, offset: 0.52 }, { transform: `translate(${dx * 0.9}px,${dy * 0.9}px) scale(${n ? 1.12 : 0.88})`, offset: 0.62 }, { transform: "none" }], { duration: ritmo(720), easing: "ease-out" });
          await espera(370);
        } else { animar(bicho(n), [{ transform: "none" }, { transform: `translate(${-16 * s}px,0) scale(1.06)`, offset: 0.3 }, { transform: `translate(${18 * s}px,0)`, offset: 0.45 }, { transform: "none" }], { duration: ritmo(520) }); await fx.viajar(bicho(n), alvo, tipo, e.total); }
      }
      if (e.tipo === "hp") {
        const subiu = e.hp > v.hp;
        v.hp = e.hp;
        mostrarPlaca(n);
        if (e.dano) {
          const tipo = e.tipoGolpe ?? "normal", direto = "efeito" in e, forte = e.efeito > 1 || e.critico || e.total;
          if (direto) {
            if (e.protegido) fx.escudo(bicho(n));
            som(forte ? "forte" : "batida");
            fx.bater(bicho(n), tipo, e.total ? 2 : forte ? 1.45 : e.protegido ? 0.6 : 1);
            if (forte) fx.clarao(cor(tipo), e.total ? 0.8 : 0.35);
            if (n === 1 && e.dano > placar.maior) Object.assign(placar, { maior: e.dano, golpe: ultimoGolpe });
            const avisos = [e.critico && "Crítico!", e.efeito > 1 && "Super eficaz!", e.efeito < 1 && "Pouco eficaz", e.protegido && "Defendeu", e.tempo === TEMPO.perfeito && "Tempo perfeito!"].filter(Boolean);
            fx.numero(bicho(n), e.dano, avisos, forte ? "#ffe45c" : "#fff", forte);
          } else { fx.numero(bicho(n), e.dano, [], ESTADO_COR[v.estado] ?? "#fff"); animar(bicho(n).firstChild, [{ filter: "brightness(1)" }, { filter: "brightness(3)" }, { filter: "brightness(1)" }], { duration: 260 }); fx.tremer(3); }
          await espera(forte ? 720 : 520);
        } else if (subiu) { som("cura"); fx.aura(bicho(n), ["#5fe08a", "#d6ffe0"]); await espera(600); }
      }
      if (e.tipo === "estado") { v.estado = e.estado; mostrarPlaca(n); if (e.estado) fx.aura(bicho(n), ESTADO_COR[e.estado], false); }
      if (e.tipo === "transformar") { fx.explodir(fx.ponto(bicho(n)), 40, 300, { cor: "#cb84f2", luz: true }); await figura(n, e.id); }
      if (e.tipo === "desmaio") {
        v.bolas[v.indice] = false;
        mostrarPlaca(n);
        const p = especie(b.lados[n].time[v.indice]);
        if (salvo.som) grito(p.id, 0.1);
        som("desmaio");
        camera(n, 1.12);
        await animar(bicho(n), [{ transform: "none", filter: "brightness(1)", opacity: 1 }, { transform: `rotate(${n ? 9 : -9}deg)`, filter: "brightness(.7)", opacity: 1, offset: 0.5 }, { transform: `translateY(38%) rotate(${n ? 16 : -16}deg)`, filter: "brightness(.5)", opacity: 0 }], { duration: ritmo(820), easing: "ease-in" });
        bicho(n).replaceChildren();
        fx.poeira(base(n));
        soltarCamera();
      }
      if (e.tipo === "troca") {
        if (bicho(n).firstChild) { fx.explodir(fx.ponto(bicho(n)), 26, 220, { cor: "#ff8a96", luz: true }); await animar(bicho(n), [{ transform: "none", filter: "brightness(1)" }, { transform: "scale(0)", filter: "brightness(8)" }], { duration: ritmo(280) }); }
        Object.assign(v, { indice: e.indice, hp: e.hp, estado: e.estado });
        if (v.bolas.length > 1 && v.bolas.filter(Boolean).length === 1) { cartaz(n ? `O último de ${rivalNome}` : "Seu último!", n ? cor(t.tipo) : "#fff"); await espera(850); }
        if (vivo()) await entrar(n);
      }
    }
  }

  let ultimoGolpe = "";
  function menu() {
    comandos.inert = false;
    forcaTotal = false;
    const eu = b.ativo(0), rival = b.ativo(1), semPP = !eu.golpes.some((g) => g.ppAtual > 0), cheia = b.lados[0].energia >= 100;
    // O rival decide antes, para a dica valer. Ele não sabe o que você vai escolher.
    planoRival = decidir(b, dif);
    const plano = intencao(b, planoRival, dif);
    balao.hidden = !plano;
    if (plano) {
      balao.className = `balao${plano.perigo ? " perigo" : ""}`;
      balao.innerHTML = `${plano.tipo ? `<i class="ponto" style="--t:${cor(plano.tipo)}"></i>` : ""}${plano.texto}`;
      animar(balao, [{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 300, easing: MOLA });
    }
    const vez = `Seu turno <small>${b.primeiro() === 0 ? "Você ataca primeiro" : `${nome(rival.nome)} ataca primeiro`}</small>`;
    fala.innerHTML = vez;
    const dica = (g) => {
      if (!op.dicas || !g.poder) return "";
      const v = eficacia(dados.tipos, g.tipo, rival.tipos);
      return v === 0 ? "Não afeta" : v > 1 ? "Super eficaz" : v < 1 ? "Pouco eficaz" : "";
    };
    comandos.innerHTML = `<div class="mesa"><div class="golpes4">${semPP ? `<button class="golpe" data-g="0" style="--t:${cor("normal")}"><strong>Struggle</strong></button>` : eu.golpes.map((g, i) => `<button class="golpe${dica(g) === "Super eficaz" ? " bom" : ""}" data-g="${i}" ${g.poder ? "" : "data-truque"} title="Tecla ${i + 1}" style="--t:${cor(g.tipo)};--i:${i}" ${g.ppAtual ? "" : "disabled"}><span><strong>${g.nome}</strong><small>${TIPOS[g.tipo][0]}${g.poder ? `, poder <span class="poder" data-p="${g.poder}">${g.poder}</span>` : ""}</small></span><span class="dir"><small>${g.ppAtual}/${g.pp}<span class="pp"> PP</span></small><em>${dica(g)}</em></span></button>`).join("")}</div>
      <div class="taticas"><button class="total" data-a="total" aria-pressed="false" ${cheia ? "" : "disabled"}><i style="width:${b.lados[0].energia}%"></i><strong>Golpe total</strong><small>${cheia ? "Força 60% maior e não erra" : `Energia em ${b.lados[0].energia}%`}</small></button>
      <button class="tatica" data-a="defender" ${b.podeDefender(0) ? "" : "disabled"}>${ICONES.escudo}<span>Defender</span></button><button class="tatica" data-a="trocar" ${b.reservas(0).length ? "" : "disabled"}>${ICONES.troca}<span>Trocar</span></button><button class="tatica" data-a="pocao" ${b.lados[0].pocoes && eu.hp < eu.hpMax ? "" : "disabled"}>${ICONES.pocao}<span>Poção (${b.lados[0].pocoes})</span></button></div></div>
      <div class="acoes miudas"><button data-a="sair">Desistir</button><label class="troca"><input type="checkbox" id="rapido" ${salvo.rapido ? "checked" : ""}> Acelerar</label></div>`;
    comandos.querySelector("#rapido").onchange = (e) => { salvo.rapido = e.target.checked; salvar(); };
    comandos.onclick = async (e) => {
      const g = e.target.closest("[data-g]"), a = e.target.closest("[data-a]")?.dataset.a;
      if (g) {
        const indice = Number(g.dataset.g), golpe = eu.golpes[indice], total = forcaTotal && golpe.poder > 0;
        comandos.onclick = null;
        const tempo = golpe.poder && op.tempo && !total ? await acertarTempo(cor(golpe.tipo)) : TEMPO.normal;
        if (!vivo()) return;
        ultimoGolpe = semPP ? "Struggle" : golpe.nome;
        if (tempo === TEMPO.perfeito) placar.perfeitos++;
        turno({ tipo: "golpe", indice, total, tempo });
      } else if (a === "total") {
        forcaTotal = !forcaTotal;
        comandos.classList.toggle("forca", forcaTotal);
        e.target.closest("button").setAttribute("aria-pressed", forcaTotal);
        comandos.querySelectorAll("[data-truque]").forEach((x) => (x.disabled = forcaTotal || !eu.golpes[x.dataset.g].ppAtual));
        comandos.querySelectorAll(".poder").forEach((x) => (x.textContent = Math.round(x.dataset.p * (forcaTotal ? FORCA_TOTAL : 1))));
        fala.innerHTML = forcaTotal ? "Escolha o golpe" : vez;
        if (forcaTotal) fx.tipoAura(bicho(0), eu.tipos[0]);
      } else if (a === "defender") turno({ tipo: "defender" });
      else if (a === "pocao") turno({ tipo: "pocao" });
      else if (a === "trocar") escolherReserva(true).then((i) => (i === null ? menu() : turno({ tipo: "troca", indice: i })));
      else if (a === "sair") { sairDaArena(); luta.voltar(); }
    };
  }

  /** Um anel fecha sobre o alvo. Tocar quando ele encosta na marca aumenta o dano; não tocar não atrapalha. */
  function acertarTempo(tinta) {
    if (parado()) return Promise.resolve(TEMPO.normal);
    comandos.inert = true;
    balao.hidden = true;
    fala.textContent = "Toque quando o anel encostar na marca!";
    const p = fx.ponto(bicho(1), 0.5), mira = document.createElement("div"), dura = salvo.rapido ? 720 : 950, de = 3.4, ate = 0.3;
    mira.className = "mira";
    mira.style.cssText = `left:${p.x}px;top:${p.y}px;--c:${tinta}`;
    mira.innerHTML = "<i></i><b></b>";
    cena.append(mira);
    camera(1, 1.06);
    const inicio = performance.now();
    animar(mira.lastChild, [{ transform: `scale(${de})` }, { transform: `scale(${ate})` }], { duration: dura, fill: "forwards" });
    return new Promise((ok) => {
      const palco = $(".combate");
      const terminar = (tocou) => {
        clearTimeout(limite);
        palco.removeEventListener("pointerdown", toque);
        removeEventListener("keydown", tecla, true);
        const longe = Math.abs(de + (ate - de) * Math.min(1, (performance.now() - inicio) / dura) - 1);
        const nota = !tocou || longe > 0.5 ? "normal" : longe > 0.2 ? "bom" : "perfeito";
        soltarCamera();
        mira.remove();
        if (nota !== "normal") {
          fx.anel(p, nota === "perfeito" ? "#ffe45c" : "#fff", nota === "perfeito" ? 170 : 110);
          if (nota === "perfeito") som("perfeito");
          if (nota === "perfeito") fx.explodir(p, 26, 340, { cor: "#ffe45c", forma: "estrela", luz: true });
        }
        fala.textContent = { perfeito: "Tempo perfeito! 20% mais dano", bom: "Bom tempo! 10% mais dano", normal: "" }[nota];
        ok(TEMPO[nota]);
      };
      const toque = (e) => { e.preventDefault(); terminar(true); };
      const tecla = (e) => { if ([" ", "Enter", "1", "2", "3", "4"].includes(e.key) && !e.repeat) { e.preventDefault(); e.stopPropagation(); terminar(true); } };
      const limite = setTimeout(() => terminar(false), dura);
      palco.addEventListener("pointerdown", toque);
      addEventListener("keydown", tecla, true);
    });
  }

  function escolherReserva(podeVoltar) {
    comandos.inert = false;
    comandos.classList.remove("forca");
    fala.textContent = "Quem entra?";
    const livres = b.reservas(0), rival = b.ativo(1);
    const leitura = (p) => {
      if (!op.dicas || rival.hp <= 0) return "";
      const bate = Math.max(...p.golpes.filter((g) => g.poder && g.ppAtual).map((g) => eficacia(dados.tipos, g.tipo, rival.tipos)), 0), sofre = Math.max(...rival.tipos.map((x) => eficacia(dados.tipos, x, p.tipos)));
      return [bate > 1 && "bate forte", sofre > 1 ? "sofre" : sofre < 1 && "resiste"].filter(Boolean).join(", ");
    };
    comandos.innerHTML = `<div class="reservas">${b.lados[0].time.map((p, i) => { const parte = (p.hp / p.hpMax) * 100, id = p.original?.id ?? p.id; return `<button data-r="${i}" style="--t:${cor(p.tipos[0])}" ${livres.includes(i) ? "" : "disabled"}><img src="${desenho(id)}" alt=""><span>${nome(p.nome)}<small>${i === b.lados[0].ativo ? "em campo" : p.hp <= 0 ? "desmaiou" : leitura(p)}</small><div class="vida"><i class="atual ${parte > 50 ? "" : parte > 20 ? "meio" : "baixo"}" style="width:${parte}%"></i></div></span></button>`; }).join("")}</div>${podeVoltar ? `<div class="acoes"><button class="botao leve" data-r="">Voltar</button></div>` : ""}`;
    return new Promise((ok) => { comandos.onclick = (e) => { const r = e.target.closest("[data-r]"); if (r) ok(r.dataset.r === "" ? null : Number(r.dataset.r)); }; });
  }

  function limpar() { comandos.onclick = null; comandos.inert = true; comandos.classList.remove("forca"); balao.hidden = true; }

  async function turno(acao) {
    limpar();
    await narrar(b.jogar(acao, planoRival));
    if (!vivo()) return;
    if (b.vencedor !== null) return fim();
    if (b.ativo(1).hp <= 0) await narrar(b.substituir(1, escolherSubstituto(b, dif)));
    if (vivo() && b.ativo(0).hp <= 0) {
      const i = await escolherReserva(false);
      limpar();
      await narrar(b.substituir(0, i));
    }
    if (vivo()) menu();
  }

  function fim() {
    comandos.inert = false;
    const ganhou = b.vencedor === 0, dificuldade = DIFICULDADES[dif].nome.toLowerCase();
    let nova = false;
    if (ganhou) luta.aoVencer?.(); else luta.aoPerder?.();
    if (ganhou && t.time) {
      const antes = salvo.vitorias[t.id] ?? [];
      nova = !antes.includes(dif);
      if (nova) { salvo.vitorias[t.id] = [...antes, dif]; salvar(); }
    }
    const i = TREINADORES.indexOf(t), proximo = ganhou && i >= 0 && luta.outro ? TREINADORES[i + 1] : null, time = ganhou ? meu : dele;
    placa(0).hidden = placa(1).hidden = true;
    bicho(0).replaceChildren(); bicho(1).replaceChildren();
    cena.classList.add("final");
    cena.insertAdjacentHTML("beforeend", `<div class="faixa"><strong>${ganhou ? "Vitória!" : "Derrota"}</strong><div class="podio">${time.map((p, k) => `<img class="${p.hp > 0 ? "" : "caido"}" style="--i:${k}" src="${arte(especie(p).id)}" alt="${especie(p).nome}">`).join("")}</div></div>`);
    if (ganhou) { som("vitoria"); fx.clarao("#fff", 0.9); fx.confete(); setTimeout(() => vivo() && fx.confete(), 1400); }
    fala.textContent = "";
    const dado = (valor, texto) => `<div><b>${valor}</b>${texto}</div>`;
    comandos.innerHTML = `<div class="fim"><h2>${ganhou ? `Você venceu ${rivalNome}` : `${rivalNome} venceu`}</h2>${nova ? `<p class="medalha"><img src="bola.svg" alt="" width="26" height="26"> Primeira vitória no ${dificuldade}</p>` : ""}<div class="resumo">${dado(b.turno, b.turno === 1 ? "turno" : "turnos")}${dado(`${meu.filter((p) => p.hp > 0).length}/${meu.length}`, "de pé")}${placar.maior ? dado(placar.maior, `maior dano, com ${placar.golpe}`) : ""}${op.tempo ? dado(placar.perfeitos, placar.perfeitos === 1 ? "tempo perfeito" : "tempos perfeitos") : ""}</div><div class="acoes">${proximo ? `<button class="botao" data-f="proximo">Enfrentar ${proximo.nome}</button>` : ""}${ganhou && luta.seguir ? `<button class="botao" data-f="seguir">Continuar</button>` : `<button class="botao ${proximo ? "leve" : ""}" data-f="de-novo">${ganhou ? "Lutar de novo" : "Tentar de novo"}</button><button class="botao leve" data-f="lista">${luta.outro ? "Outro treinador" : "Voltar ao mapa"}</button>`}</div></div>`;
    comandos.onclick = (e) => {
      const f = e.target.closest("[data-f]")?.dataset.f;
      if (!f) return;
      if (f === "de-novo") return lutar(alvo, origem, luta);
      sairDaArena();
      if (f === "seguir") luta.seguir();
      else if (f === "proximo") luta.outro(proximo.id);
      else luta.voltar();
    };
  }

  scrollTo({ top: 0 });
  (async () => {
    fala.textContent = `${rivalNome} quer batalhar!`;
    await abertura();
    if (!vivo()) return;
    fala.innerHTML = `${rivalNome} mandou ${nome(b.ativo(1).nome)}!`;
    await entrar(1);
    if (!vivo()) return;
    fala.innerHTML = `Vai, ${nome(b.ativo(0).nome)}!`;
    await entrar(0);
    await espera(250);
    if (vivo()) menu();
  })();
}
