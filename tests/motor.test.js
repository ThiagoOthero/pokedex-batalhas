import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Batalha, atributosNoNivel, calcularDano, criarPokemon, eficacia, golpesPorNivel, velocidadeAtual } from "../docs/js/motor.js";
import { DIFICULDADES, decidir, escolherSubstituto, intencao } from "../docs/js/rival.js";
import { TREINADORES } from "../docs/js/treinadores.js";

const dados = JSON.parse(readFileSync(new URL("../docs/dados.json", import.meta.url)));
const golpe = (nome) => Number(Object.keys(dados.golpes).find((id) => dados.golpes[id].nome === nome));
const poke = (id, nivel, ...nomes) => criarPokemon(dados, { id, nivel, golpes: nomes.map(golpe) });
const duelo = (a, b, sorte = () => 0.5) => new Batalha(dados, [{ nome: "Eu", time: [a].flat() }, { nome: "Rival", time: [b].flat() }], sorte);
const usar = (indice = 0) => ({ tipo: "golpe", indice });
function semente(n) { return () => ((n = (n * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); }

test("eficácia multiplica os dois tipos do alvo", () => {
  assert.equal(eficacia(dados.tipos, "electric", ["water", "flying"]), 4);
  assert.equal(eficacia(dados.tipos, "electric", ["ground", "rock"]), 0);
  assert.equal(eficacia(dados.tipos, "fire", ["water"]), 0.5);
});

test("atributos no nível 100 seguem a fórmula dos jogos", () => {
  // Pikachu com IV 31, sem EV e natureza neutra.
  assert.deepEqual(atributosNoNivel(dados.pokemon[24].base, 100), { hp: 211, ataque: 146, defesa: 116, ataqueEsp: 136, defesaEsp: 136, velocidade: 216 });
});

test("dano confere com a conta feita à mão", () => {
  const a = poke(25, 50, "Thunderbolt"), b = poke(9, 50, "Surf");
  // Ataque esp. 70, defesa esp. 125: 22*90*70/125 = 1108; /50 = 22; +2 = 24; x1,5 do mesmo tipo x2 de eficácia = 72.
  assert.deepEqual([a.atributos.ataqueEsp, b.atributos.defesaEsp], [70, 125]);
  assert.equal(calcularDano(dados.tipos, a, b, a.golpes[0]), 72);
});

test("queimadura corta o golpe físico pela metade e não mexe no especial", () => {
  const a = poke(6, 50, "Slash", "Flamethrower"), b = poke(143, 50, "Tackle");
  const antes = a.golpes.map((g) => calcularDano(dados.tipos, a, b, g));
  a.estado = "burn";
  const depois = a.golpes.map((g) => calcularDano(dados.tipos, a, b, g));
  assert.ok(Math.abs(depois[0] - antes[0] / 2) <= 1);
  assert.equal(depois[1], antes[1]);
});

test("o mais rápido ataca antes, a prioridade passa na frente e a paralisia atrasa", () => {
  const primeiro = (a, b) => duelo(a, b).jogar(usar(), usar()).find((e) => e.tipo === "texto").mensagem;
  assert.match(primeiro(poke(101, 50, "Tackle"), poke(143, 50, "Tackle")), /^Electrode/);
  assert.match(primeiro(poke(101, 50, "Tackle"), poke(25, 50, "Quick Attack")), /^Pikachu/);
  const p = poke(101, 50, "Tackle"), livre = velocidadeAtual(p);
  p.estado = "paralysis";
  assert.equal(velocidadeAtual(p), livre / 2);
});

test("golpe elétrico não paralisa Pokémon de terra e fogo não queima fogo", () => {
  const b = duelo(poke(25, 50, "Thunder Wave"), poke(50, 50, "Scratch"));
  b.jogar(usar(), usar());
  assert.equal(b.ativo(1).estado, null);
  const c = duelo(poke(110, 50, "Will-O-Wisp"), poke(6, 50, "Slash"), () => 0.01);
  c.jogar(usar(), usar());
  assert.equal(c.ativo(1).estado, null);
});

test("quem desmaia não ataca, e sem reservas a batalha acaba", () => {
  const b = duelo(poke(150, 100, "Psychic"), poke(109, 5, "Tackle"));
  const eventos = b.jogar(usar(), usar());
  assert.equal(b.vencedor, 0);
  assert.equal(b.ativo(0).hp, b.ativo(0).hpMax);
  assert.ok(eventos.some((e) => e.tipo === "desmaio" && e.lado === 1));
});

test("trocar zera os estágios e o rival acerta quem entrou", () => {
  const b = duelo([poke(143, 50, "Body Slam"), poke(9, 50, "Surf")], poke(25, 50, "Thunderbolt"));
  b.ativo(0).estagios.ataque = 2;
  b.jogar({ tipo: "troca", indice: 1 }, usar());
  assert.equal(b.lados[0].time[0].estagios.ataque, 0);
  assert.equal(b.lados[0].time[0].hp, b.lados[0].time[0].hpMax);
  assert.ok(b.ativo(0).hp < b.ativo(0).hpMax);
});

test("Ditto copia o rival e volta ao normal quando sai", () => {
  const b = duelo([poke(132, 50, "Transform"), poke(9, 50, "Surf")], poke(6, 50, "Flamethrower"));
  b.jogar(usar(), usar());
  assert.deepEqual(b.ativo(0).tipos, ["fire", "flying"]);
  b.jogar({ tipo: "troca", indice: 1 }, usar());
  assert.deepEqual(b.lados[0].time[0].tipos, ["normal"]);
});

test("sem PP o Pokémon se debate", () => {
  const b = duelo(poke(143, 50, "Tackle"), poke(9, 50, "Surf"));
  b.ativo(0).golpes[0].ppAtual = 0;
  assert.ok(b.jogar(usar(), usar()).some((e) => /Struggle/.test(e.mensagem)));
});

test("defender corta o dano, dá energia e não vale duas vezes seguidas", () => {
  const luta = () => duelo(poke(143, 50, "Body Slam"), poke(143, 50, "Body Slam"));
  const aberto = luta(), fechado = luta();
  aberto.jogar(usar(), usar());
  fechado.jogar({ tipo: "defender" }, usar());
  const tomou = (b) => b.ativo(0).hpMax - b.ativo(0).hp;
  assert.ok(tomou(fechado) < tomou(aberto) * 0.45);
  assert.ok(fechado.lados[0].energia > 22);
  assert.throws(() => fechado.jogar({ tipo: "defender" }, usar()));
  assert.equal(fechado.turno, 1);
  fechado.jogar(usar(), usar());
  fechado.jogar({ tipo: "defender" }, usar());
});

test("golpe total só sai com a energia cheia, não erra e zera a barra", () => {
  // Fire Blast acerta 85%, e com esse sorteio erraria.
  const luta = (energia) => { const b = duelo(poke(6, 50, "Fire Blast"), poke(143, 50, "Body Slam"), () => 0.9); b.lados[0].energia = energia; b.jogar({ ...usar(), total: true }, usar()); return b; };
  assert.equal(luta(99).ativo(1).hp, luta(99).ativo(1).hpMax);
  const b = luta(100);
  assert.ok(b.ativo(1).hp < b.ativo(1).hpMax);
  assert.ok(b.lados[0].energia < 60);
});

test("acertar o tempo aumenta o dano", () => {
  const dano = (tempo) => { const b = duelo(poke(9, 50, "Surf"), poke(143, 50, "Body Slam")); b.jogar({ ...usar(), tempo }, usar()); return b.ativo(1).hpMax - b.ativo(1).hp; };
  assert.ok(Math.abs(dano(1.2) - dano(1) * 1.2) <= 1);
});

test("o rival mostra o golpe no fácil, só o plano no normal e nada no difícil", () => {
  const b = duelo(poke(9, 50, "Surf"), poke(26, 50, "Thunderbolt")), ler = (d) => intencao(b, usar(), d)?.texto;
  assert.deepEqual(["facil", "normal", "dificil", "mestre"].map(ler), ["Thunderbolt", "Vai atacar", undefined, undefined]);
});

test("no difícil o rival escolhe o golpe super eficaz", () => {
  const b = duelo(poke(9, 50, "Surf"), poke(26, 50, "Quick Attack", "Thunderbolt", "Tail Whip"), () => 0.5);
  assert.equal(decidir(b, "dificil").indice, 1);
});

test("todos os Pokémon têm golpe em qualquer nível", () => {
  for (const p of dados.pokemon) assert.ok(golpesPorNivel(p, 5).length > 0, p.nome);
});

test("toda batalha termina, e no difícil o rival ganha mais", () => {
  const vitorias = {};
  for (const dificuldade of Object.keys(DIFICULDADES)) {
    vitorias[dificuldade] = 0;
    const sorte = semente(7);
    for (let n = 0; n < 390; n++) {
      const t = TREINADORES[n % TREINADORES.length], regra = DIFICULDADES[dificuldade];
      const nivel = t.time.at(-1)[1];
      const rival = t.time.map(([id, nv]) => criarPokemon(dados, { id, nivel: Math.min(100, Math.round(nv * regra.nivel)), iv: regra.iv }));
      const meu = t.time.map(() => criarPokemon(dados, { id: 1 + Math.floor(sorte() * 151), nivel }));
      const b = new Batalha(dados, [{ nome: "Eu", time: meu }, { nome: t.nome, time: rival, pocoes: regra.pocoes }], sorte);
      while (b.vencedor === null) {
        assert.ok(b.turno < 1000, `${t.nome} não termina`);
        const g = b.ativo(0).golpes, melhor = g.map((x, i) => [x.ppAtual > 0 ? calcularDano(b.tabela, b.ativo(0), b.ativo(1), x) : -1, i]).sort((x, y) => y[0] - x[0]);
        // O jogador simulado usa a energia assim que enche e se defende quando a do rival está cheia.
        const acao = b.lados[1].energia >= 100 && b.podeDefender(0) ? { tipo: "defender" } : { ...usar(melhor[0]?.[1] ?? 0), total: b.lados[0].energia >= 100, tempo: 1.1 };
        b.jogar(acao, decidir(b, dificuldade));
        if (b.vencedor === null) for (const lado of [0, 1]) if (b.ativo(lado).hp <= 0) b.substituir(lado, lado ? escolherSubstituto(b, dificuldade) : b.reservas(0)[0]);
        for (const l of b.lados) for (const p of l.time) assert.ok(p.hp >= 0 && p.hp <= p.hpMax);
      }
      vitorias[dificuldade] += b.vencedor;
    }
  }
  console.log("vitórias do rival em 390:", vitorias);
  assert.ok(vitorias.facil < vitorias.normal && vitorias.normal < vitorias.dificil);
});

test("você abre a batalha e ninguém começa mais de dois turnos seguidos", () => {
  // Snorlax é bem mais lento que Electrode: só pela velocidade, nunca começaria.
  const time = (id) => [{ ...criarPokemon(dados, { id, nivel: 50 }), hp: 99999, hpMax: 99999 }];
  const b = new Batalha(dados, [{ nome: "A", time: time(143), pocoes: 0 }, { nome: "B", time: time(101), pocoes: 0 }], () => 0.5);
  const vezes = [];
  for (let i = 0; i < 7; i++) { vezes.push(b.primeiro()); b.jogar({ tipo: "defender" }, { tipo: "golpe", indice: 0 }); b.lados[0].defendeu = -9; }
  assert.deepEqual(vezes, [0, 1, 1, 0, 1, 1, 0]);
});
