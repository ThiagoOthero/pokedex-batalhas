// Como o treinador adversário decide. O que muda com a dificuldade é a chance de jogar bem e o que ele enxerga.
import { calcularDano, eficacia } from "./motor.js";

export const DIFICULDADES = {
  facil: { nome: "Fácil", descricao: "Time original do treinador. O próximo golpe dele aparece na tela.", nivel: 1, iv: 15, acerto: 0.6, tempo: 1, total: 0.5, defesa: 0, golpes: true },
  normal: { nome: "Normal", descricao: "Time do tamanho do seu e golpes mais fortes. Aparece só se ele vai atacar, defender ou se curar.", nivel: 1.05, iv: 31, acerto: 0.85, tempo: 1.05, total: 0.9, defesa: 0.3, completa: true, golpes: true, pocoes: 1 },
  dificil: { nome: "Difícil", descricao: "Nível 10% maior. Ele troca de Pokémon, usa 2 poções e não mostra a próxima ação.", nivel: 1.1, iv: 31, acerto: 1, tempo: 1.1, total: 1, defesa: 0.5, completa: true, golpes: true, tatico: true, pocoes: 2 },
  mestre: { nome: "Mestre", descricao: "Nível 16% maior, 3 poções e defesa mais frequente. Não mostra a próxima ação.", nivel: 1.16, iv: 31, acerto: 1, tempo: 1.2, total: 1, defesa: 0.75, completa: true, golpes: true, tatico: true, pocoes: 3 },
};

/** Fração da vida do alvo que o golpe tira em média, já contando a chance de errar. */
function valor(tabela, quem, alvo, golpe) {
  const vezes = golpe.efeito.vezes ? (golpe.efeito.vezes[0] + golpe.efeito.vezes[1]) / 2 : 1;
  const dano = calcularDano(tabela, quem, alvo, golpe, { sorteio: 0.92 }) * vezes;
  return (Math.min(dano, alvo.hp) / alvo.hpMax) * ((golpe.precisao ?? 100) / 100);
}

function valorTatico(tabela, quem, alvo, golpe) {
  if (golpe.poder) return valor(tabela, quem, alvo, golpe) + (golpe.prioridade > 0 && valor(tabela, quem, alvo, golpe) * alvo.hpMax >= alvo.hp ? 0.5 : 0);
  const { estado, atributos, cura, transformar } = golpe.efeito;
  if (transformar) return 1;
  if (cura) return quem.hp / quem.hpMax < 0.45 ? 0.6 : 0;
  if (estado) {
    const jaTem = estado[0] === "confusion" ? alvo.confuso : alvo.estado;
    const imune = golpe.tipo === "electric" && !eficacia(tabela, "electric", alvo.tipos) || estado[0] === "poison" && alvo.tipos.includes("poison");
    return jaTem || imune || alvo.hp / alvo.hpMax < 0.4 ? 0 : 0.45 * ((golpe.precisao ?? 100) / 100);
  }
  if (atributos?.alvo === "proprio") {
    const jaSubiu = atributos.mudancas.some(([nome]) => quem.estagios[nome] >= 2);
    return !jaSubiu && quem.hp / quem.hpMax > 0.75 ? 0.4 : 0;
  }
  return 0.05;
}

function melhorAtaque(tabela, quem, alvo) {
  return Math.max(0, ...quem.golpes.filter((g) => g.ppAtual > 0).map((g) => valor(tabela, quem, alvo, g)));
}

/** Quanto vale colocar p contra o alvo: o que ele tira menos o que ele toma. */
function confronto(tabela, p, alvo) {
  return melhorAtaque(tabela, p, alvo) - melhorAtaque(tabela, alvo, p);
}

export function escolherSubstituto(batalha, dificuldade) {
  const reservas = batalha.reservas(1);
  if (!DIFICULDADES[dificuldade].tatico) return reservas[0];
  const time = batalha.lados[1].time, alvo = batalha.ativo(0);
  return reservas.reduce((a, b) => (confronto(batalha.tabela, time[b], alvo) > confronto(batalha.tabela, time[a], alvo) ? b : a));
}

export function decidir(batalha, dificuldade) {
  const regra = DIFICULDADES[dificuldade];
  const { tabela, sorte } = batalha;
  const quem = batalha.ativo(1), alvo = batalha.ativo(0);
  const usaveis = quem.golpes.map((g, indice) => ({ g, indice })).filter(({ g }) => g.ppAtual > 0);
  if (!usaveis.length) return { tipo: "golpe", indice: 0 };

  const golpear = (indice) => {
    const total = batalha.lados[1].energia >= 100 && valor(tabela, quem, alvo, quem.golpes[indice]) > 0.15 && sorte() < regra.total;
    return { tipo: "golpe", indice, tempo: regra.tempo, ...(total && { total }) };
  };
  // Com a energia do jogador cheia, vem golpe total por aí.
  if (batalha.lados[0].energia >= 100 && batalha.podeDefender(1) && sorte() < regra.defesa) return { tipo: "defender" };

  if (regra.tatico) {
    if (quem.hp / quem.hpMax < 0.3 && batalha.lados[1].pocoes > 0 && melhorAtaque(tabela, quem, alvo) * alvo.hpMax < alvo.hp) return { tipo: "pocao" };
    // Só troca se o confronto está ruim, há opção bem melhor e não trocou no turno passado.
    const reservas = batalha.reservas(1);
    if (reservas.length && batalha.turno - (batalha.ultimaTroca ?? -9) > 3 && melhorAtaque(tabela, quem, alvo) < 0.2) {
      const opcao = escolherSubstituto(batalha, dificuldade);
      if (confronto(tabela, batalha.lados[1].time[opcao], alvo) > confronto(tabela, quem, alvo) + 0.4) {
        batalha.ultimaTroca = batalha.turno;
        return { tipo: "troca", indice: opcao };
      }
    }
  }
  if (sorte() > regra.acerto) return golpear(usaveis[Math.floor(sorte() * usaveis.length)].indice);
  const nota = regra.tatico ? valorTatico : valor;
  return golpear(usaveis.reduce((a, b) => (nota(tabela, quem, alvo, b.g) > nota(tabela, quem, alvo, a.g) ? b : a)).indice);
}

/** O que o jogador consegue ler do próximo passo do rival. No difícil, nada. */
export function intencao(batalha, acao, dificuldade) {
  if (DIFICULDADES[dificuldade].tatico) return null;
  if (acao.tipo === "defender") return { texto: "Vai se defender" };
  if (acao.tipo === "troca") return { texto: "Vai trocar" };
  if (acao.tipo === "pocao") return { texto: "Vai usar poção" };
  const g = batalha.ativo(1).golpes[acao.indice];
  if (!(g?.ppAtual > 0)) return { texto: "Vai atacar" };
  if (dificuldade === "facil") return { texto: acao.total ? `${g.nome} com força total` : g.nome, tipo: g.tipo, perigo: acao.total };
  return acao.total ? { texto: "Vem golpe total!", perigo: true } : { texto: g.poder ? "Vai atacar" : "Vai usar golpe de estado" };
}
