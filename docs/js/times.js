// Montagem de times: o que o rival leva para a luta, quem combina com o seu time e quem vai bem contra um treinador.
import { criarPokemon, eficacia } from "./motor.js";
import { DIFICULDADES } from "./rival.js";

const LENDARIOS = new Set([144, 145, 146, 150, 151]);
const ATRIBUTOS = ["hp", "ataque", "defesa", "ataqueEsp", "defesaEsp", "velocidade"];
const limitar = (n) => Math.max(1, Math.min(100, Math.round(n)));
export const soma = (p) => ATRIBUTOS.reduce((s, a) => s + p.base[a], 0);
export const golpesPossiveis = (p) => [...new Set([...p.nivel.map((x) => x[1]), ...p.outros])];
/** Nos níveis baixos ninguém solta um Hyper Beam. */
export const poderMaximo = (nivel) => 48 + nivel * 1.7;

/** Até quatro golpes fortes, um por tipo, com preferência para os do tipo do Pokémon. */
export function golpesSugeridos(dados, p, nivel = 100) {
  const nota = (g) => {
    const ataque = g.classe === "physical" ? p.base.ataque : p.base.ataqueEsp;
    const media = g.efeito.vezes ? (g.efeito.vezes[0] + g.efeito.vezes[1]) / 2 : 1;
    // Quem se machuca ou perde força ao atacar vale um pouco menos.
    const custo = g.efeito.dreno < 0 || (g.efeito.atributos?.alvo === "proprio" && g.efeito.atributos.mudancas.some(([, q]) => q < 0)) ? 0.8 : 1;
    return g.poder * media * custo * ((g.precisao ?? 100) / 100) * ataque * (p.tipos.includes(g.tipo) ? 1.5 : 1);
  };
  const todos = golpesPossiveis(p), cabem = todos.filter((id) => dados.golpes[id].poder <= poderMaximo(nivel));
  const lista = (cabem.length ? cabem : todos).sort((a, b) => nota(dados.golpes[b]) - nota(dados.golpes[a]));
  const escolhidos = [], tipos = new Set();
  for (const id of lista) if (escolhidos.length < 4 && dados.golpes[id].poder && !tipos.has(dados.golpes[id].tipo)) { escolhidos.push(id); tipos.add(dados.golpes[id].tipo); }
  for (const id of lista) if (escolhidos.length < 4 && !escolhidos.includes(id)) escolhidos.push(id);
  return escolhidos;
}

const antes = (dados, id) => dados.evolucoes.find(([, b]) => b === id)?.[0];
const depois = (dados, id) => dados.evolucoes.filter(([a]) => a === id).map(([, b]) => b);

/** Em que forma o Pokémon estaria naquele nível. Quem evolui duas vezes muda no 18 e no 34; quem evolui uma, no 26. */
export function formaNoNivel(dados, id, nivel, sorte = Math.random) {
  for (;;) {
    const opcoes = depois(dados, id);
    if (!opcoes.length) return id;
    const segunda = antes(dados, id) !== undefined, longa = opcoes.some((o) => depois(dados, o).length);
    if (nivel < (segunda ? 34 : longa ? 18 : 26)) return id;
    id = opcoes[Math.floor(sorte() * opcoes.length)];
  }
}

/**
 * O time do treinador na dificuldade escolhida, como [número, nível]. O principal fica por último.
 * Na batalha livre você entra com quem quiser, então ele também vem com as formas finais. Na jornada, os dois lados seguem o nível.
 */
export function timeDoTreinador(dados, t, { dificuldade, tamanho = t.time.length, jornada = false }) {
  const regra = DIFICULDADES[dificuldade], nivel = t.time.at(-1)[1];
  let time = t.time.map(([id, nv]) => [regra.completa && !jornada ? formaNoNivel(dados, id, 100, () => 0) : id, nv]);
  if (regra.completa) {
    // Sem repetidos: no lugar deles entram reforços do mesmo tipo e depois os mais fortes que sobrarem. O campeão não tem tipo preferido.
    time = time.filter(([id], k) => time.findLastIndex(([x]) => x === id) === k);
    const presentes = new Set(time.map(([id]) => id)), pares = new Set(), cabe = (p) => formaNoNivel(dados, p.id, jornada ? nivel : 100, () => 0) === p.id && (!jornada || nivel >= 18 || antes(dados, p.id) === undefined);
    const livres = dados.pokemon.filter((p) => !presentes.has(p.id) && !LENDARIOS.has(p.id) && soma(p) <= (jornada ? 330 + nivel * 5 : 560) && cabe(p)).sort((a, b) => soma(b) - soma(a));
    const doTipo = livres.filter((p) => t.id !== "blue" && p.tipos.includes(t.tipo)), resto = livres.filter((p) => !doTipo.includes(p));
    for (const p of [...doTipo, ...resto]) {
      const par = p.tipos.join();
      if (time.length < tamanho && !pares.has(par)) { pares.add(par); time.unshift([p.id, nivel - 1]); }
    }
  }
  return time.slice(-tamanho).map(([id, nv]) => [id, limitar((regra.completa ? Math.max(nv, nivel - 2) : nv) * (jornada ? 1 + (regra.nivel - 1) * 0.3 : regra.nivel))]);
}

export function prepararRival(dados, lista, dificuldade, jornada = false) {
  const regra = DIFICULDADES[dificuldade];
  return lista.map(([id, nivel]) => criarPokemon(dados, { id, nivel, iv: jornada && dificuldade === "normal" ? 15 : regra.iv, golpes: regra.golpes ? golpesSugeridos(dados, dados.pokemon[id - 1], jornada ? nivel : 100) : undefined }));
}

/** Na jornada o rival cresce junto com o seu time. */
export const tamanhoNaJornada = (t, etapa, dificuldade) => (dificuldade === "facil" ? t.time.length : Math.min(6, Math.max(dificuldade === "normal" ? etapa + 1 : etapa + 2, 2)));

/* Sugestões */
const tiposDe = (dados) => Object.keys(dados.tipos).filter((t) => dados.pokemon.some((p) => p.tipos.includes(t)));
const ataca = (dados, golpes, tipos) => Math.max(0, ...golpes.filter((g) => dados.golpes[g].poder).map((g) => eficacia(dados.tipos, dados.golpes[g].tipo, tipos)));

/** O que falta no time: tipos que ninguém bate forte e tipos que machucam gente demais. */
export function analisar(dados, time) {
  const tipos = tiposDe(dados);
  const bate = new Set(tipos.filter((t) => time.some((m) => ataca(dados, m.golpes, [t]) > 1)));
  const sofre = tipos.filter((t) => {
    const saldo = time.reduce((s, m) => { const v = eficacia(dados.tipos, t, dados.pokemon[m.id - 1].tipos); return s + (v > 1 ? 1 : v < 1 ? -1 : 0); }, 0);
    return saldo >= 2;
  });
  return { faltam: tipos.filter((t) => !bate.has(t)), sofre };
}

/** Quem mais ajuda o time, com o motivo. Se houver rivais, o que conta é o confronto com eles. */
export function sugerir(dados, time, { rivais = null, quantos = 6 } = {}) {
  const { faltam, sofre } = analisar(dados, time), dentro = new Set(time.map((m) => m.id)), usados = new Set(time.map((m) => dados.pokemon[m.id - 1].tipos[0]));
  const notas = dados.pokemon.filter((p) => !dentro.has(p.id) && !LENDARIOS.has(p.id) && !depois(dados, p.id).length).map((p) => {
    const golpes = golpesSugeridos(dados, p);
    const cobre = faltam.filter((t) => ataca(dados, golpes, [t]) > 1), segura = sofre.filter((t) => eficacia(dados.tipos, t, p.tipos) < 1);
    const vence = (rivais ?? []).filter(([id]) => {
      const r = dados.pokemon[id - 1];
      return ataca(dados, golpes, r.tipos) > 1 && Math.max(...r.tipos.map((t) => eficacia(dados.tipos, t, p.tipos))) <= 1;
    }).map(([id]) => id);
    const nota = soma(p) / 45 + (rivais ? vence.length * 3 : 0) + cobre.length * (rivais ? 0.3 : 1) + segura.length * 1.6 - sofre.filter((t) => eficacia(dados.tipos, t, p.tipos) > 1).length * 1.5 - (usados.has(p.tipos[0]) ? 2.5 : 0);
    return { id: p.id, golpes, nota, cobre, segura, vence };
  });
  // Um de cada tipo principal primeiro, para a lista não virar seis Pokémon de água.
  const vistos = new Set(), ordem = notas.sort((a, b) => b.nota - a.nota), tipo = (x) => dados.pokemon[x.id - 1].tipos[0];
  const variados = ordem.filter((x) => !vistos.has(tipo(x)) && vistos.add(tipo(x)));
  return [...variados, ...ordem.filter((x) => !variados.includes(x))].slice(0, quantos);
}

/** Completa até seis, sempre entre os três que mais ajudam, para não sair igual toda vez. */
export function completar(dados, time, { rivais = null, sorte = Math.random } = {}) {
  const novo = time.map((m) => ({ ...m }));
  while (novo.length < 6) { const boas = sugerir(dados, novo, { rivais, quantos: 3 }), { id, golpes } = boas[Math.floor(sorte() * boas.length)]; novo.push({ id, golpes }); }
  return novo;
}

/* Jornada */
export const INICIAIS = [1, 4, 7, 25];
export const membro = (dados, id, nivel) => ({ id, golpes: golpesSugeridos(dados, dados.pokemon[id - 1], nivel) });

/** Quem aparece em um lugar: Pokémon que existiriam naquele nível, que o time ainda não tem, de preferência dos tipos de lá. */
export function encontros(dados, time, nivel, { tipos = [], quantos = 3, sorte = Math.random } = {}) {
  const linha = (id) => { while (antes(dados, id) !== undefined) id = antes(dados, id); return id; };
  const tenho = new Set(time.map((m) => linha(m.id))), teto = 300 + nivel * 6;
  const lista = dados.pokemon.filter((p) => !tenho.has(linha(p.id)) && !LENDARIOS.has(p.id) && soma(p) >= teto - 150 && soma(p) <= teto && formaNoNivel(dados, p.id, nivel, () => 0) === p.id && (antes(dados, p.id) === undefined || nivel >= 18))
    .map((p) => ({ p, local: p.tipos.some((t) => tipos.includes(t)), ordem: sorte() })).sort((a, b) => b.local - a.local || a.ordem - b.ordem);
  const saida = [];
  // Primeiro sem repetir o tipo principal; se faltar gente, repete.
  for (const repete of [false, true]) for (const { p, local } of lista) {
    if (saida.length >= quantos || saida.some((x) => linha(x.id) === linha(p.id))) continue;
    if (repete || (local || !tipos.length) && !saida.some((x) => x.tipos[0] === p.tipos[0])) saida.push(p);
  }
  return saida.map((p) => p.id);
}

/** Sobe o time para o nível da próxima parada. Devolve o time novo e quem evoluiu, como [de, para]. */
export function subirNivel(dados, time, nivel, sorte = Math.random) {
  const evoluiu = [];
  const novo = time.map((m) => { const id = formaNoNivel(dados, m.id, nivel, sorte); if (id !== m.id) evoluiu.push([m.id, id]); return membro(dados, id, nivel); });
  return { time: novo, evoluiu };
}
