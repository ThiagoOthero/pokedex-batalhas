// Como o treinador adversário decide. O que muda com a dificuldade é a chance de jogar bem e o que ele enxerga.
import { calcularDano, eficacia } from "./motor.js";

export const DIFICULDADES = {
  facil: { nome: "Fácil", descricao: "Níveis 15% menores e golpes quase ao acaso", nivel: 0.85, iv: 10, acerto: 0.25 },
  normal: { nome: "Normal", descricao: "Times originais, costuma usar o golpe mais forte", nivel: 1, iv: 20, acerto: 0.7 },
  dificil: { nome: "Difícil", descricao: "Níveis 10% maiores, troca, usa estados e poções", nivel: 1.1, iv: 31, acerto: 1, tatico: true, pocoes: 2 },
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
  if (sorte() > regra.acerto) return { tipo: "golpe", indice: usaveis[Math.floor(sorte() * usaveis.length)].indice };
  const nota = regra.tatico ? valorTatico : valor;
  return { tipo: "golpe", indice: usaveis.reduce((a, b) => (nota(tabela, quem, alvo, b.g) > nota(tabela, quem, alvo, a.g) ? b : a)).indice };
}
