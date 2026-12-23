export const TIPOS = {
  normal: ["Normal", "#6d6f5a"], fire: ["Fogo", "#c4471c"], water: ["Água", "#2f6fc4"], electric: ["Elétrico", "#8f6c00"], grass: ["Planta", "#3a7d2c"],
  ice: ["Gelo", "#2a7f8c"], fighting: ["Lutador", "#a32a24"], poison: ["Veneno", "#8a3c94"], ground: ["Terra", "#8f6524"], flying: ["Voador", "#5f6bb8"],
  psychic: ["Psíquico", "#c2356a"], bug: ["Inseto", "#66761a"], rock: ["Pedra", "#7a682d"], ghost: ["Fantasma", "#5f4a86"], dragon: ["Dragão", "#5a36c9"],
  dark: ["Sombrio", "#57453a"], steel: ["Aço", "#5c6480"], fairy: ["Fada", "#a8507e"],
};
export const ATRIBUTOS = [["hp", "HP"], ["ataque", "Ataque"], ["defesa", "Defesa"], ["ataqueEsp", "Ataque esp."], ["defesaEsp", "Defesa esp."], ["velocidade", "Velocidade"]];

const SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
export const sprite = (id) => `${SPRITES}${id}.png`;
export const animado = (id, costas = false) => `${SPRITES}versions/generation-v/black-white/animated/${costas ? "back/" : ""}${id}.gif`;
export const selo = (tipo, extra = "") => `<span class="tipo" style="--t:${TIPOS[tipo][1]}">${TIPOS[tipo][0]}${extra && `<b>${extra}</b>`}</span>`;

const PADRAO = { time: [], vitorias: {}, opcoes: { dificuldade: "normal", formato: "6", niveis: "igual", nivel: 50, pocoes: "2", dicas: true } };
export const salvo = (() => {
  try { const lido = JSON.parse(localStorage.getItem("pokedex")) ?? {}; return { ...PADRAO, ...lido, opcoes: { ...PADRAO.opcoes, ...lido.opcoes } }; }
  catch { return structuredClone(PADRAO); }
})();
export function salvar() {
  try { localStorage.setItem("pokedex", JSON.stringify(salvo)); } catch { /* navegador sem armazenamento: vale só para esta visita */ }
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
