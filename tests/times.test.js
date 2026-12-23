import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LUGARES, TREINADORES } from "../docs/js/treinadores.js";
import { DIFICULDADES } from "../docs/js/rival.js";
import { INICIAIS, analisar, completar, encontros, formaNoNivel, golpesSugeridos, membro, prepararRival, subirNivel, sugerir, tamanhoNaJornada, timeDoTreinador } from "../docs/js/times.js";

const dados = JSON.parse(readFileSync(new URL("../docs/dados.json", import.meta.url)));
const primeiro = () => 0;

test("a evolução acompanha o nível", () => {
  assert.equal(formaNoNivel(dados, 4, 14, primeiro), 4);
  assert.equal(formaNoNivel(dados, 4, 21, primeiro), 5);
  assert.equal(formaNoNivel(dados, 4, 43, primeiro), 6);
  assert.equal(formaNoNivel(dados, 143, 5, primeiro), 143);
});

test("em nível baixo ninguém sugere golpe forte demais", () => {
  for (const p of dados.pokemon) {
    const golpes = golpesSugeridos(dados, p, 14);
    assert.ok(golpes.length >= 1 && golpes.length <= 4 && new Set(golpes).size === golpes.length, p.nome);
  }
  const blastoise = golpesSugeridos(dados, dados.pokemon[8], 14).map((g) => dados.golpes[g].poder);
  assert.ok(Math.max(...blastoise) <= 72);
});

test("o rival completa o time sem repetir, e o principal fica por último", () => {
  for (const t of TREINADORES) for (const dificuldade of ["normal", "dificil", "mestre"]) {
    const time = timeDoTreinador(dados, t, { dificuldade, tamanho: 6 });
    assert.equal(time.length, 6, t.nome);
    assert.equal(new Set(time.map(([id]) => id)).size, 6, t.nome);
    assert.equal(time.at(-1)[0], formaNoNivel(dados, t.time.at(-1)[0], 100, primeiro), t.nome);
    assert.equal(prepararRival(dados, time, dificuldade).length, 6);
  }
});

test("no fácil o time é o original", () => {
  const brock = TREINADORES[0];
  assert.deepEqual(timeDoTreinador(dados, brock, { dificuldade: "facil" }), brock.time);
});

test("na jornada os rivais têm a forma do nível deles", () => {
  const brock = timeDoTreinador(dados, TREINADORES[0], { dificuldade: "mestre", jornada: true, tamanho: 2 });
  for (const [id] of brock) assert.equal(formaNoNivel(dados, id, 14, primeiro), id);
  for (const d of Object.keys(DIFICULDADES)) assert.ok(tamanhoNaJornada(TREINADORES[12], 12, d) === 6);
});

test("completar respeita quem já estava e fecha em seis", () => {
  const time = completar(dados, [membro(dados, 25, 100)], { sorte: primeiro });
  assert.equal(time[0].id, 25);
  assert.equal(new Set(time.map((m) => m.id)).size, 6);
  assert.ok(analisar(dados, time).faltam.length <= 3);
});

test("a sugestão contra um treinador vence alguém do time dele", () => {
  const rivais = timeDoTreinador(dados, TREINADORES[0], { dificuldade: "normal", tamanho: 6 });
  assert.ok(sugerir(dados, [], { rivais })[0].vence.length >= 3);
});

test("a jornada inteira sempre tem quem capturar", () => {
  for (const inicial of INICIAIS) {
    let time = [membro(dados, inicial, 14)];
    for (const [etapa, { nome, tipos }] of LUGARES.entries()) {
      const t = TREINADORES[etapa], nivel = t.time.at(-1)[1];
      time = subirNivel(dados, time, nivel).time;
      const ofertas = encontros(dados, time, nivel, { tipos });
      assert.equal(ofertas.length, 3, `${nome}, inicial ${inicial}`);
      assert.ok(ofertas.some((id) => dados.pokemon[id - 1].tipos.some((x) => tipos.includes(x))), nome);
      assert.ok(ofertas.every((id) => !time.some((m) => m.id === id)));
      if (time.length < 6) time.push(membro(dados, ofertas[0], nivel));
    }
  }
});
