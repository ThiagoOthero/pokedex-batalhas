// Regras da batalha. Não conhece a tela: recebe as ações dos dois lados e devolve a lista do que aconteceu.

export const NOMES_ATRIBUTOS = { hp: "HP", ataque: "Ataque", defesa: "Defesa", ataqueEsp: "Ataque esp.", defesaEsp: "Defesa esp.", velocidade: "Velocidade", precisao: "Precisão", evasao: "Evasão" };
export const NOMES_ESTADOS = { paralysis: "paralisado", sleep: "dormindo", freeze: "congelado", burn: "queimado", poison: "envenenado" };
const IMUNES = { burn: ["fire"], paralysis: ["electric"], freeze: ["ice"], poison: ["poison", "steel"] };
const ESTAGIOS = { ataque: 0, defesa: 0, ataqueEsp: 0, defesaEsp: 0, velocidade: 0, precisao: 0, evasao: 0 };
const DEBATER = { nome: "Struggle", tipo: null, classe: "physical", poder: 50, precisao: null, pp: 1, prioridade: 0, efeito: { dreno: -25 } };
export const CURA_POCAO = 0.5;
export const FORCA_TOTAL = 1.6;

export function eficacia(tabela, tipoGolpe, tiposAlvo) {
  if (!tipoGolpe) return 1;
  return tiposAlvo.reduce((total, tipo) => total * (tabela[tipoGolpe][tipo] ?? 1), 1);
}

export function atributosNoNivel(base, nivel, iv = 31) {
  const valor = (nome) => Math.floor(((2 * base[nome] + iv) * nivel) / 100);
  const saida = { hp: valor("hp") + nivel + 10 };
  for (const nome of ["ataque", "defesa", "ataqueEsp", "defesaEsp", "velocidade"]) saida[nome] = valor(nome) + 5;
  return saida;
}

/** Os últimos golpes que o Pokémon aprende até aquele nível. Quem ainda não aprendeu nada usa os de máquina. */
export function golpesPorNivel(especie, nivel) {
  const vistos = [];
  for (const [quando, id] of especie.nivel) if (quando <= nivel && !vistos.includes(id)) vistos.push(id);
  if (vistos.length) return vistos.slice(-4);
  return especie.outros.length ? especie.outros.slice(0, 4) : [especie.nivel[0][1]];
}

export function criarPokemon(dados, { id, nivel, golpes, iv = 31 }) {
  const especie = dados.pokemon[id - 1];
  const atributos = atributosNoNivel(especie.base, nivel, iv);
  const escolhidos = golpes?.length ? golpes : golpesPorNivel(especie, nivel);
  return {
    id, nome: especie.nome, nivel, tipos: especie.tipos, atributos, hp: atributos.hp, hpMax: atributos.hp,
    golpes: escolhidos.map((g) => ({ id: g, ...dados.golpes[g], ppAtual: dados.golpes[g].pp })),
    estado: null, sono: 0, confuso: 0, estagios: { ...ESTAGIOS }, recuou: false, original: null,
  };
}

export function velocidadeAtual(p) {
  return p.atributos.velocidade * fatorEstagio(p.estagios.velocidade) * (p.estado === "paralysis" ? 0.5 : 1);
}

function fatorEstagio(n, base = 2) {
  return n >= 0 ? (base + n) / base : base / (base - n);
}

/** Dano de um golpe. Com sorteio = 1 e critico = false dá o dano máximo comum. */
export function calcularDano(tabela, atacante, alvo, golpe, { critico = false, sorteio = 1 } = {}) {
  const efeito = eficacia(tabela, golpe.tipo, alvo.tipos);
  if (!golpe.poder || !efeito) return 0;
  const [a, d] = golpe.classe === "physical" ? ["ataque", "defesa"] : ["ataqueEsp", "defesaEsp"];
  // O golpe crítico ignora o que atrapalha quem ataca.
  const estagioA = critico ? Math.max(0, atacante.estagios[a]) : atacante.estagios[a];
  const estagioD = critico ? Math.min(0, alvo.estagios[d]) : alvo.estagios[d];
  const ataque = atacante.atributos[a] * fatorEstagio(estagioA);
  const defesa = alvo.atributos[d] * fatorEstagio(estagioD);
  let dano = Math.floor(Math.floor((Math.floor((2 * atacante.nivel) / 5 + 2) * golpe.poder * ataque) / defesa) / 50) + 2;
  if (critico) dano *= 1.5;
  if (atacante.tipos.includes(golpe.tipo)) dano *= 1.5;
  if (atacante.estado === "burn" && golpe.classe === "physical") dano *= 0.5;
  return Math.max(1, Math.floor(dano * sorteio * efeito));
}

export class Batalha {
  /** lados: [{ nome, time }, { nome, time }], o primeiro é o jogador. */
  constructor(dados, lados, sorte = Math.random) {
    this.tabela = dados.tipos;
    this.sorte = sorte;
    this.lados = lados.map((lado) => ({ ...lado, ativo: 0, pocoes: lado.pocoes ?? 0, energia: 0, defendeu: -1 }));
    this.vencedor = null;
    this.turno = 0;
    this.ultimoPrimeiro = null;
    this.seguidas = 0;
    this.eventos = [];
  }

  ativo(lado) { return this.lados[lado].time[this.lados[lado].ativo]; }
  reservas(lado) { return this.lados[lado].time.map((p, i) => i).filter((i) => i !== this.lados[lado].ativo && this.lados[lado].time[i].hp > 0); }
  chance(porcento) { return this.sorte() * 100 < porcento; }
  emitir(tipo, dados = {}) { this.eventos.push({ tipo, ...dados }); }
  texto(mensagem) { this.emitir("texto", { mensagem }); }
  colher() { const eventos = this.eventos; this.eventos = []; return eventos; }

  /** Ninguém defende dois turnos seguidos. */
  podeDefender(lado) { return this.lados[lado].defendeu !== this.turno; }

  carregar(lado, quanto) {
    const l = this.lados[lado];
    l.energia = Math.min(100, Math.round(l.energia + quanto));
    this.emitir("energia", { lado, energia: l.energia });
  }

  /**
   * Ações: { tipo: "golpe", indice, total, tempo }, { tipo: "troca", indice }, { tipo: "pocao" } ou { tipo: "defender" }.
   * total gasta a energia cheia; tempo é o bônus de quem acertou o momento do golpe (1 a 1,2).
   */
  jogar(acaoJogador, acaoRival) {
    if (this.vencedor !== null) return [];
    if ([acaoJogador, acaoRival].some((a, lado) => a.tipo === "defender" && !this.podeDefender(lado))) throw new Error("Não dá para defender duas vezes seguidas");
    const vez = this.primeiro();
    this.seguidas = vez === this.ultimoPrimeiro ? this.seguidas + 1 : 1;
    this.ultimoPrimeiro = vez;
    this.turno++;
    const acoes = [acaoJogador, acaoRival].map((acao, lado) => ({ ...acao, lado }));
    for (const acao of acoes) acao.golpe = acao.tipo === "golpe" ? this.golpeEscolhido(acao) : null;
    acoes.sort((x, y) => this.ordem(y) - this.ordem(x) || (x.lado === vez ? -1 : 1));

    for (const acao of acoes) {
      if (this.vencedor !== null) break;
      if (acao.tipo === "troca") this.trocar(acao.lado, acao.indice);
      else if (acao.tipo === "pocao") this.usarPocao(acao.lado);
      else if (acao.tipo === "defender") this.defender(acao.lado);
      else if (this.ativo(acao.lado).hp > 0 && this.ativo(1 - acao.lado).hp > 0) this.usarGolpe(acao.lado, acao.golpe, acao);
    }
    if (this.vencedor === null) this.fimDoTurno();
    return this.colher();
  }

  /**
   * Quem ataca primeiro no próximo turno. O lado 0 abre a batalha; depois vale a velocidade,
   * mas ninguém começa mais de dois turnos seguidos. Golpes com prioridade continuam passando na frente.
   */
  primeiro() {
    if (this.turno === 0) return 0;
    const outro = 1 - this.ultimoPrimeiro, [eu, rival] = [0, 1].map((lado) => velocidadeAtual(this.ativo(lado)));
    if (this.seguidas >= 2 || eu === rival) return outro;
    return eu > rival ? 0 : 1;
  }

  ordem(acao) { return acao.tipo === "golpe" ? acao.golpe.prioridade : acao.tipo === "defender" ? 9 : 10; }

  defender(lado) {
    this.lados[lado].defendeu = this.turno;
    if (!this.consegueAgir(lado)) return;
    this.ativo(lado).defendendo = true;
    this.emitir("defesa", { lado });
    this.texto(`${this.ativo(lado).nome} se protegeu!`);
  }

  golpeEscolhido({ lado, indice }) {
    const golpes = this.ativo(lado).golpes;
    if (!golpes.some((g) => g.ppAtual > 0)) return DEBATER;
    if (!(golpes[indice]?.ppAtual > 0)) throw new Error("Golpe sem PP ou inexistente");
    return golpes[indice];
  }

  trocar(lado, indice) {
    if (!this.reservas(lado).includes(indice)) throw new Error("Troca inválida");
    const sai = this.ativo(lado);
    sai.estagios = { ...ESTAGIOS };
    sai.confuso = 0;
    if (sai.original) { Object.assign(sai, sai.original, { original: null }); }
    if (sai.hp > 0) this.texto(`${sai.nome}, volte!`);
    this.lados[lado].ativo = indice;
    const entra = this.ativo(lado);
    this.emitir("troca", { lado, indice, hp: entra.hp, estado: entra.estado });
    this.texto(lado === 0 ? `Vai, ${entra.nome}!` : `${this.lados[lado].nome} enviou ${entra.nome}!`);
  }

  usarPocao(lado) {
    const alvo = this.ativo(lado);
    if (this.lados[lado].pocoes < 1) throw new Error("Sem poções");
    this.lados[lado].pocoes--;
    this.texto(`${this.lados[lado].nome} usou uma poção em ${alvo.nome}.`);
    this.curar(lado, Math.floor(alvo.hpMax * CURA_POCAO));
  }

  curar(lado, quanto) {
    const p = this.ativo(lado);
    const antes = p.hp;
    p.hp = Math.min(p.hpMax, p.hp + quanto);
    this.emitir("hp", { lado, hp: p.hp });
    return p.hp - antes;
  }

  ferir(lado, quanto, detalhe = {}) {
    const p = this.ativo(lado);
    const real = Math.min(p.hp, quanto);
    p.hp -= real;
    this.emitir("hp", { lado, hp: p.hp, dano: real, ...detalhe });
    return real;
  }

  conferirDesmaio(lado) {
    const p = this.ativo(lado);
    if (p.hp > 0 || p.caiu) return;
    p.caiu = true;
    this.emitir("desmaio", { lado });
    this.texto(`${p.nome} desmaiou!`);
    if (this.vencedor === null && !this.reservas(lado).length) this.vencedor = 1 - lado;
  }

  consegueAgir(lado) {
    const p = this.ativo(lado);
    if (p.recuou) { this.texto(`${p.nome} hesitou e não atacou!`); return false; }
    if (p.estado === "sleep") {
      if (p.sono-- > 0) { this.texto(`${p.nome} está dormindo.`); return false; }
      this.limparEstado(lado, "acordou");
    }
    if (p.estado === "freeze") {
      if (!this.chance(20)) { this.texto(`${p.nome} está congelado.`); return false; }
      this.limparEstado(lado, "descongelou");
    }
    if (p.estado === "paralysis" && this.chance(25)) { this.texto(`${p.nome} está paralisado e não consegue se mover!`); return false; }
    if (p.confuso > 0) {
      if (--p.confuso === 0) this.texto(`${p.nome} não está mais confuso.`);
      else {
        this.texto(`${p.nome} está confuso.`);
        if (this.chance(33)) {
          this.texto("Ele se atingiu na confusão!");
          this.ferir(lado, calcularDano(this.tabela, p, p, { tipo: null, classe: "physical", poder: 40 }));
          this.conferirDesmaio(lado);
          return false;
        }
      }
    }
    return true;
  }

  limparEstado(lado, verbo) {
    const p = this.ativo(lado);
    p.estado = null;
    this.emitir("estado", { lado, estado: null });
    this.texto(`${p.nome} ${verbo}!`);
  }

  usarGolpe(lado, golpe, { total = false, tempo = 1 } = {}) {
    const quem = this.ativo(lado), alvo = this.ativo(1 - lado);
    if (!this.consegueAgir(lado)) return;
    if (golpe !== DEBATER) golpe.ppAtual--;
    total = total && golpe.poder > 0 && this.lados[lado].energia >= 100;
    if (total) { this.carregar(lado, -100); this.emitir("total", { lado, nome: golpe.nome, golpe: golpe.tipo }); }
    this.texto(`${quem.nome} usou ${golpe.nome}!`);

    const noRival = golpe.poder > 0 || golpe.efeito.atributos?.alvo === "rival" || golpe.efeito.estado;
    if (noRival && golpe.precisao && !total) {
      const chance = golpe.precisao * fatorEstagio(Math.max(-6, Math.min(6, quem.estagios.precisao - alvo.estagios.evasao)), 3);
      if (!this.chance(chance)) { this.texto("Mas errou!"); return; }
    }
    this.emitir("golpe", { lado, golpe: golpe.tipo, classe: golpe.classe, nome: golpe.nome, noRival: Boolean(noRival), total });
    if (golpe.poder > 0) this.atacar(lado, golpe, total, tempo);
    else if (noRival && alvo.defendendo) this.texto(`${alvo.nome} estava protegido.`);
    else this.golpeDeEstado(lado, golpe);
  }

  atacar(lado, golpe, forcaTotal, tempo) {
    const quem = this.ativo(lado), alvo = this.ativo(1 - lado);
    const efeito = eficacia(this.tabela, golpe.tipo, alvo.tipos);
    if (!efeito) { this.texto(`Não afeta ${alvo.nome}.`); return; }
    const [min, max] = golpe.efeito.vezes ?? [1, 1];
    const vezes = min + Math.floor(this.sorte() * (max - min + 1));
    const protegido = alvo.defendendo, fator = (forcaTotal ? FORCA_TOTAL : 1) * tempo * (protegido ? (forcaTotal ? 0.7 : 0.4) : 1);
    let total = 0, batidas = 0;
    while (batidas < vezes && alvo.hp > 0) {
      const critico = this.chance([4.17, 12.5, 50, 100][Math.min(3, golpe.efeito.critico ?? 0)]);
      total += this.ferir(1 - lado, Math.max(1, Math.floor(fator * calcularDano(this.tabela, quem, alvo, golpe, { critico, sorteio: 0.85 + this.sorte() * 0.15 }))), { critico, efeito, tipoGolpe: golpe.tipo, total: forcaTotal, tempo, protegido: Boolean(protegido) });
      batidas++;
      if (critico) this.texto("Golpe crítico!");
    }
    if (vezes > 1) this.texto(`Acertou ${batidas} ${batidas > 1 ? "vezes" : "vez"}.`);
    if (efeito > 1) this.texto("É super eficaz!");
    if (efeito < 1) this.texto("Não foi muito eficaz.");
    if (!forcaTotal) this.carregar(lado, (total / alvo.hpMax) * 45 + (efeito > 1 ? 12 : 0));
    this.carregar(1 - lado, (total / alvo.hpMax) * 35 + (protegido ? 22 : 0));
    this.conferirDesmaio(1 - lado);
    if (golpe.efeito.dreno) {
      const quanto = Math.max(1, Math.floor((total * Math.abs(golpe.efeito.dreno)) / 100));
      if (golpe.efeito.dreno > 0) { if (this.curar(lado, quanto)) this.texto(`${quem.nome} recuperou HP!`); }
      else { this.ferir(lado, quanto); this.texto(`${quem.nome} sofreu dano de recuo!`); this.conferirDesmaio(lado); }
    }
    if (alvo.hp > 0 && !protegido && golpe.efeito.recuo && this.chance(golpe.efeito.recuo)) alvo.recuou = true;
    if (!protegido || golpe.efeito.atributos?.alvo === "proprio") this.efeitosExtras(lado, golpe, false);
  }

  golpeDeEstado(lado, golpe) {
    const quem = this.ativo(lado);
    if (golpe.efeito.transformar) return this.transformar(lado);
    // Entre os golpes que só causam estado, os elétricos não pegam em quem é imune ao tipo.
    if (golpe.efeito.estado && golpe.tipo === "electric" && !eficacia(this.tabela, "electric", this.ativo(1 - lado).tipos)) {
      return this.texto(`Não afeta ${this.ativo(1 - lado).nome}.`);
    }
    if (golpe.efeito.cura) {
      const ganho = this.curar(lado, Math.floor((quem.hpMax * golpe.efeito.cura) / 100));
      this.texto(ganho ? `${quem.nome} recuperou HP!` : "Mas não teve efeito.");
    }
    this.efeitosExtras(lado, golpe, true);
  }

  efeitosExtras(lado, golpe, avisar) {
    const { estado, atributos } = golpe.efeito;
    if (estado && this.ativo(1 - lado).hp > 0 && this.chance(estado[1])) this.aplicarEstado(1 - lado, estado[0], avisar);
    if (!atributos) return;
    const alvo = atributos.alvo === "proprio" ? lado : 1 - lado;
    if (this.ativo(alvo).hp > 0 && this.chance(atributos.chance)) for (const [nome, quanto] of atributos.mudancas) this.mudarEstagio(alvo, nome, quanto, avisar);
  }

  aplicarEstado(lado, estado, avisar) {
    const p = this.ativo(lado);
    if (estado === "confusion") {
      if (p.confuso) { if (avisar) this.texto(`${p.nome} já está confuso.`); return; }
      p.confuso = 2 + Math.floor(this.sorte() * 4);
      this.texto(`${p.nome} ficou confuso!`);
      return;
    }
    if (p.estado || IMUNES[estado]?.some((t) => p.tipos.includes(t))) { if (avisar) this.texto("Mas não teve efeito."); return; }
    p.estado = estado;
    if (estado === "sleep") p.sono = 1 + Math.floor(this.sorte() * 3);
    this.emitir("estado", { lado, estado });
    this.texto(`${p.nome} ficou ${NOMES_ESTADOS[estado]}!`);
  }

  mudarEstagio(lado, nome, quanto, avisar) {
    const p = this.ativo(lado), antes = p.estagios[nome];
    p.estagios[nome] = Math.max(-6, Math.min(6, antes + quanto));
    if (p.estagios[nome] === antes) { if (avisar) this.texto(`${NOMES_ATRIBUTOS[nome]} de ${p.nome} não pode ${quanto > 0 ? "subir" : "cair"} mais.`); return; }
    this.texto(`${NOMES_ATRIBUTOS[nome]} de ${p.nome} ${quanto > 0 ? "subiu" : "caiu"}${Math.abs(quanto) > 1 ? " muito" : ""}!`);
  }

  transformar(lado) {
    const p = this.ativo(lado), alvo = this.ativo(1 - lado);
    p.original ??= { id: p.id, tipos: p.tipos, atributos: p.atributos, golpes: p.golpes };
    p.id = alvo.id;
    p.tipos = alvo.tipos;
    p.atributos = { ...alvo.atributos, hp: p.atributos.hp };
    p.estagios = { ...alvo.estagios };
    p.golpes = alvo.golpes.map((g) => ({ ...g, ppAtual: 5 }));
    this.emitir("transformar", { lado, id: alvo.id });
    this.texto(`${p.nome} se transformou em ${alvo.nome}!`);
  }

  fimDoTurno() {
    for (const lado of [0, 1]) {
      const p = this.ativo(lado);
      p.recuou = p.defendendo = false;
      if (p.hp <= 0 || !["burn", "poison"].includes(p.estado) || this.vencedor !== null) continue;
      this.ferir(lado, Math.max(1, Math.floor(p.hpMax / (p.estado === "burn" ? 16 : 8))));
      this.texto(p.estado === "burn" ? `${p.nome} perdeu HP pela queimadura.` : `${p.nome} perdeu HP pelo veneno.`);
      this.conferirDesmaio(lado);
    }
  }

  /** Coloca outro Pokémon no lugar de quem desmaiou. */
  substituir(lado, indice) {
    this.trocar(lado, indice);
    return this.colher();
  }
}
