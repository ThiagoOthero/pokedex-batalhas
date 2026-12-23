export const TIPOS = {
  normal: ["Normal", "#c3c5b4"], fire: ["Fogo", "#ff8551"], water: ["Água", "#62a8ff"], electric: ["Elétrico", "#ffd23e"], grass: ["Planta", "#6fd67a"],
  ice: ["Gelo", "#86e4e8"], fighting: ["Lutador", "#ff6f76"], poison: ["Veneno", "#cb84f2"], ground: ["Terra", "#e6b071"], flying: ["Voador", "#a5b5ff"],
  psychic: ["Psíquico", "#ff7fae"], bug: ["Inseto", "#bcd94a"], rock: ["Pedra", "#d2ba76"], ghost: ["Fantasma", "#a794ff"], dragon: ["Dragão", "#8f8bff"],
  dark: ["Sombrio", "#a898ad"], steel: ["Aço", "#a3c0d3"], fairy: ["Fada", "#ffa8e4"],
};
export const ATRIBUTOS = [["hp", "HP"], ["ataque", "Ataque"], ["defesa", "Defesa"], ["ataqueEsp", "Ataque esp."], ["defesaEsp", "Defesa esp."], ["velocidade", "Velocidade"]];
export const cor = (tipo) => TIPOS[tipo][1];

const OUTROS = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/";
export const desenho = (id) => `${OUTROS}dream-world/${id}.svg`;
export const arte = (id, brilhante = false) => `${OUTROS}official-artwork/${brilhante ? "shiny/" : ""}${id}.png`;
export const selo = (tipo, extra = "") => `<span class="tipo" style="--t:${cor(tipo)}">${TIPOS[tipo][0]}${extra && `<b>${extra}</b>`}</span>`;
/** Os símbolos de sexo dos Nidoran não existem nas fontes do site. */
export const nome = (texto) => texto.replace(/[♀♂]/, (s) => `<span class="sexo">${s}</span>`);

const traco = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICONES = {
  som: traco('<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'),
  mudo: traco('<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>'),
  brilho: traco('<path d="M12 3.5 14 10l6.5 2L14 14l-2 6.5L10 14l-6.5-2L10 10z"/>'),
  sorte: traco('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 15.5h.01M15.5 8.5h.01M8.5 15.5h.01M12 12h.01"/>'),
  escudo: traco('<path d="M12 3.5 5 6v6c0 4.5 3 7.3 7 8.5 4-1.2 7-4 7-8.5V6z"/>'),
  troca: traco('<path d="M4 8.5h14l-3.5-3.5M20 15.5H6l3.5 3.5"/>'),
  pocao: traco('<path d="M10 3.5h4M10.5 3.5v5L6 16.5a2.7 2.7 0 0 0 2.4 4h7.2a2.7 2.7 0 0 0 2.4-4l-4.5-8v-5M8 14h8"/>'),
  antes: traco('<path d="m14.5 6-6 6 6 6"/>'),
  depois: traco('<path d="m9.5 6 6 6-6 6"/>'),
};

const calmo = matchMedia("(prefers-reduced-motion:reduce)");
/** Animação que respeita quem pediu menos movimento no sistema. Resolve quando termina. */
export function animar(el, quadros, opcoes) {
  if (!el || calmo.matches) return Promise.resolve();
  return el.animate(quadros, opcoes).finished.catch(() => {});
}
export const parado = () => calmo.matches;

const PADRAO = { time: [], vitorias: {}, som: true, rapido: false, opcoes: { dificuldade: "normal", formato: "6", niveis: "igual", nivel: 50, pocoes: "2", dicas: true, tempo: true } };
export const salvo = (() => {
  try { const lido = JSON.parse(localStorage.getItem("pokedex")) ?? {}; return { ...PADRAO, ...lido, opcoes: { ...PADRAO.opcoes, ...lido.opcoes } }; }
  catch { return structuredClone(PADRAO); }
})();
export function salvar() {
  try { localStorage.setItem("pokedex", JSON.stringify(salvo)); } catch { /* navegador sem armazenamento: vale só para esta visita */ }
}

let tocando;
export function grito(id, volume = 0.35) {
  tocando?.pause();
  tocando = new Audio(`https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`);
  tocando.volume = volume;
  tocando.play().catch(() => {});
}

export const golpesPossiveis = (p) => [...new Set([...p.nivel.map((x) => x[1]), ...p.outros])];

/** Até quatro golpes fortes, um por tipo, com preferência para os do tipo do Pokémon. */
export function golpesSugeridos(dados, p) {
  const nota = (g) => {
    const ataque = g.classe === "physical" ? p.base.ataque : p.base.ataqueEsp;
    const media = g.efeito.vezes ? (g.efeito.vezes[0] + g.efeito.vezes[1]) / 2 : 1;
    return g.poder * media * ((g.precisao ?? 100) / 100) * ataque * (p.tipos.includes(g.tipo) ? 1.5 : 1);
  };
  const lista = golpesPossiveis(p).sort((a, b) => nota(dados.golpes[b]) - nota(dados.golpes[a]));
  const escolhidos = [], tipos = new Set();
  for (const id of lista) if (escolhidos.length < 4 && dados.golpes[id].poder && !tipos.has(dados.golpes[id].tipo)) { escolhidos.push(id); tipos.add(dados.golpes[id].tipo); }
  for (const id of lista) if (escolhidos.length < 4 && !escolhidos.includes(id)) escolhidos.push(id);
  return escolhidos;
}
