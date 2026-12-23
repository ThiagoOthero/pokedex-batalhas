// Golpes e brilhos da batalha, desenhados num canvas por cima da cena. Cada tipo tem o seu jeito de viajar e de bater.
import { animar, parado, salvo } from "./comum.js";

const TAU = Math.PI * 2;
const entre = (a, b) => a + Math.random() * (b - a);
const um = (lista) => lista[Math.floor(Math.random() * lista.length)];
export const ritmo = (ms) => (salvo.rapido ? ms * 0.5 : ms);
export const espera = (ms) => new Promise((ok) => setTimeout(ok, ritmo(ms)));

const TINTAS = {
  normal: ["#ffffff", "#f3efd2", "#c3c5b4"], fire: ["#fff2a8", "#ff9a2e", "#ff3d1f"], water: ["#eafaff", "#5cc4ff", "#1f6fff"], electric: ["#ffffff", "#fff06a", "#ffc400"],
  grass: ["#eaff9c", "#6fe06a", "#1f9c4d"], ice: ["#ffffff", "#b5f7ff", "#5ecbe8"], fighting: ["#ffffff", "#ffb03a", "#ff4a4a"], poison: ["#f3c4ff", "#c45cf5", "#6f1fb0"],
  ground: ["#ffe2a8", "#d99a52", "#8a5230"], flying: ["#ffffff", "#c9d8ff", "#8fa8ff"], psychic: ["#ffffff", "#ff8fd0", "#d13cff"], bug: ["#faffb0", "#c0e83a", "#6fa01f"],
  rock: ["#f0dfb0", "#b89a5e", "#6e5638"], ghost: ["#d9c9ff", "#8a5cff", "#2c1470"], dragon: ["#c9f0ff", "#6f7bff", "#a13cff"], dark: ["#e0b8ff", "#6b3fa0", "#1c0f2e"],
  steel: ["#ffffff", "#c9dbe8", "#7f9cb3"], fairy: ["#ffffff", "#ffc0ec", "#ff6fc0"],
};

const FORMAS = {
  circulo: (c, t, p) => {
    if (p.luz) { const g = c.createRadialGradient(0, 0, 0, 0, 0, t * 1.5); g.addColorStop(0, c.fillStyle); g.addColorStop(0.45, c.fillStyle); g.addColorStop(1, "transparent"); c.fillStyle = g; t *= 1.5; }
    c.beginPath(); c.arc(0, 0, t, 0, TAU); c.fill(); },
  folha: (c, t) => { c.beginPath(); c.moveTo(-t * 1.5, 0); c.quadraticCurveTo(0, -t, t * 1.5, 0); c.quadraticCurveTo(0, t, -t * 1.5, 0); c.fill(); },
  caco: (c, t) => { c.beginPath(); c.moveTo(-t * 1.8, 0); c.lineTo(0, -t * 0.55); c.lineTo(t * 1.8, 0); c.lineTo(0, t * 0.55); c.fill(); },
  pedra: (c, t) => { c.beginPath(); [1, 0.75, 1.1, 0.8, 1.05, 0.7].forEach((r, i) => c.lineTo(Math.cos((i / 6) * TAU) * t * r, Math.sin((i / 6) * TAU) * t * r)); c.fill(); },
  estrela: (c, t) => { c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? t * 0.35 : t * 1.4; c.lineTo(Math.cos((i / 8) * TAU) * r, Math.sin((i / 8) * TAU) * r); } c.fill(); },
  anel: (c, t) => { c.lineWidth = Math.max(2, 13 - t * 0.05); c.beginPath(); c.arc(0, 0, t, 0, TAU); c.stroke(); },
  bolha: (c, t) => { c.lineWidth = 2; c.beginPath(); c.arc(0, 0, t, 0, TAU); c.stroke(); c.globalAlpha *= 0.35; c.fill(); },
  papel: (c, t) => c.fillRect(-t, -t * 0.5, t * 2, t),
};
const BRILHA = new Set(["fire", "electric", "psychic", "ghost", "dragon", "fairy", "ice", "water"]);

export class Efeitos {
  constructor(cena) {
    this.cena = cena;
    this.tela = document.createElement("canvas");
    this.tela.className = "fx";
    cena.append(this.tela);
    this.c = this.tela.getContext("2d");
    this.vivos = [];
    this.rodando = false;
  }

  ponto(el, alto = 0.5) {
    const a = this.cena.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height * alto, t: Math.max(60, Math.min(r.width, r.height)) };
  }

  soltar(p) {
    if (parado() || document.hidden) return;
    this.vivos.push({ vx: 0, vy: 0, g: 0, vida: 500, t: 6, fim: 0, rot: 0, vr: 0, espera: 0, forma: "circulo", cor: "#fff", idade: 0, ...p });
    if (!this.rodando) { this.rodando = true; this.antes = performance.now(); requestAnimationFrame((h) => this.quadro(h)); }
  }

  quadro(hora) {
    const dt = Math.min(120, hora - this.antes) * (salvo.rapido ? 2 : 1), { c, tela } = this;
    this.antes = hora;
    const { clientWidth: l, clientHeight: a } = tela, dpr = Math.min(2, devicePixelRatio || 1);
    if (tela.width !== Math.round(l * dpr) || tela.height !== Math.round(a * dpr)) { tela.width = Math.round(l * dpr); tela.height = Math.round(a * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, l, a);
    this.vivos = this.vivos.filter((p) => {
      // Quem nasce no meio do quadro anda só o que falta, e o jato sai contínuo mesmo em tela lenta.
      const anda = Math.min(dt, dt - p.espera);
      p.espera = Math.max(0, p.espera - dt);
      if (anda <= 0) return true;
      p.idade += anda;
      const k = p.idade / p.vida;
      if (k >= 1) return false;
      c.save();
      c.globalCompositeOperation = p.luz ? "lighter" : "source-over";
      c.globalAlpha = Math.min(1, (1 - k) * 2.2) * (p.alfa ?? 1);
      c.fillStyle = c.strokeStyle = Array.isArray(p.cor) ? p.cor[Math.min(p.cor.length - 1, Math.floor(k * p.cor.length))] : p.cor;
      if (p.desenho) p.desenho(c, k, p);
      else {
        const s = anda / 1000;
        p.vy += p.g * s; p.x += p.vx * s; p.y += p.vy * s; p.rot += p.vr * s;
        c.translate(p.x, p.y + (p.onda ? Math.sin(p.idade / 60 + p.onda) * 12 : 0));
        c.rotate(p.mira ? Math.atan2(p.vy, p.vx) : p.rot);
        FORMAS[p.forma](c, Math.max(0.1, p.t + (p.fim - p.t) * k), p);
      }
      c.restore();
      return true;
    });
    if (this.vivos.length && tela.isConnected) requestAnimationFrame((h) => this.quadro(h));
    else { this.rodando = false; c.clearRect(0, 0, l, a); }
  }

  explodir(p, n, forca, extra = {}) {
    for (let i = 0; i < n; i++) { const g = entre(0, TAU), v = entre(0.25, 1) * forca; this.soltar({ x: p.x, y: p.y, vx: Math.cos(g) * v, vy: Math.sin(g) * v, vida: entre(300, 700), t: entre(4, 12), ...extra, ...(extra.cores && { cor: um(extra.cores) }) }); }
  }
  anel(p, tinta, ate = 130, extra = {}) { this.soltar({ x: p.x, y: p.y, forma: "anel", t: 8, fim: ate, vida: 420, cor: tinta, luz: true, ...extra }); }
  raio(a, b, tinta, extra = {}) {
    const n = 9, dobra = Array.from({ length: n + 1 }, (_, i) => (i && i < n ? entre(-26, 26) : 0)), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    this.soltar({ vida: 170, luz: true, cor: tinta, ...extra, desenho: (c) => {
      for (const [l, alfa] of [[15, 0.3], [6, 0.9], [2.5, 1]]) {
        c.lineWidth = l; c.globalAlpha = alfa; if (l < 3) c.strokeStyle = "#fff";
        c.beginPath(); dobra.forEach((o, i) => c.lineTo(a.x + (dx * i) / n - (dy / d) * o, a.y + (dy * i) / n + (dx / d) * o)); c.stroke();
      }
    } });
  }
  corte(p, giro, tinta, espera = 0, r = 95) {
    this.soltar({ vida: 300, espera, luz: true, cor: tinta, desenho: (c, k) => {
      c.translate(p.x, p.y); c.rotate(giro);
      const ate = Math.min(1, k * 2.4), x = -r + 2 * r * ate, grosso = 13 * (1 - k);
      c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo((x - r) / 2, -grosso - 16, x, 0); c.quadraticCurveTo((x - r) / 2, grosso - 16, -r, 0); c.fill();
    } });
  }
  feixe(a, b, cores, largo = 26, vida = 520) {
    this.soltar({ vida, luz: true, desenho: (c, k) => {
      const ate = Math.min(1, k * 3.5), x = a.x + (b.x - a.x) * ate, y = a.y + (b.y - a.y) * ate, l = largo * (k > 0.7 ? (1 - k) / 0.3 : 1) * (0.85 + Math.sin(k * 60) * 0.15);
      c.lineCap = "round";
      [[2.1, 0.28, cores[2]], [1.2, 0.7, cores[1]], [0.5, 1, "#fff"]].forEach(([m, alfa, cor]) => { c.globalAlpha = alfa; c.strokeStyle = cor; c.lineWidth = Math.max(0.1, l * m); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(x, y); c.stroke(); });
    } });
  }

  /** Golpe especial: o que sai de quem ataca e viaja até o alvo. */
  async viajar(de, para, tipo, forte) {
    const a = this.ponto(de, 0.45), b = this.ponto(para, 0.5), cores = TINTAS[tipo] ?? TINTAS.normal, tempo = 430, n = forte ? 110 : 64;
    const tiro = (i, extra) => { const e = entre(-26, 26); this.soltar({ x: a.x, y: a.y + e * 0.4, vx: ((b.x - a.x) / tempo) * 1000, vy: ((b.y + e - a.y) / tempo) * 1000, vida: tempo, espera: i * (forte ? 5 : 6), cor: um(cores), luz: BRILHA.has(tipo), ...extra }); };
    this.explodir(a, 14, 120, { cores, luz: true, fim: 0 });
    if (tipo === "electric") { for (let i = 0; i < (forte ? 9 : 5); i++) { this.raio(a, b, um(cores), { espera: i * 75 }); if (forte) this.raio({ x: b.x + entre(-80, 80), y: -10 }, b, cores[1], { espera: i * 75 + 30 }); } }
    else if (tipo === "psychic") { for (let i = 0; i < (forte ? 11 : 7); i++) this.soltar({ x: a.x, y: a.y, vx: ((b.x - a.x) / 520) * 1000, vy: ((b.y - a.y) / 520) * 1000, vida: 520, espera: i * 55, forma: "anel", t: 12, fim: 62, cor: um(cores), luz: true }); }
    else if (["dragon", "normal", "ice", "fighting", "steel"].includes(tipo)) { this.feixe(a, b, cores, forte ? 46 : 26); for (let i = 0; i < n; i++) tiro(i, { forma: tipo === "ice" ? "caco" : "estrela", mira: tipo === "ice", t: entre(4, 10), onda: entre(0.1, TAU) }); }
    else if (["ghost", "dark"].includes(tipo)) {
      for (let i = 0; i < 26; i++) { const g = entre(0, TAU), r = entre(60, 110); this.soltar({ x: a.x + Math.cos(g) * r, y: a.y + Math.sin(g) * r, vx: -Math.cos(g) * r * 3, vy: -Math.sin(g) * r * 3, vida: 320, t: 6, cor: um(cores), luz: true }); }
      for (let i = 0; i < 30; i++) this.soltar({ x: a.x, y: a.y, vx: ((b.x - a.x) / 420) * 1000, vy: ((b.y - a.y) / 420) * 1000, vida: 420, espera: 240 + i * 5, t: (forte ? 46 : 30) - i * 0.8, fim: (forte ? 40 : 26) - i * 0.8, cor: i < 6 ? cores[2] : um(cores), alfa: 0.5, luz: i > 8 });
      await espera(230);
    } else {
      const jeito = {
        fire: { t: 9, fim: 32, cor: ["#fff2a8", "#ffb52e", "#ff6a1f", "#d1281f"], alfa: 0.75 }, water: { forma: "circulo", t: 13, fim: 8, alfa: 0.8 }, grass: { forma: "folha", t: 11, fim: 8, vr: 14, onda: 1 },
        poison: { forma: "bolha", t: 8, fim: 17, onda: 2 }, flying: { forma: "caco", mira: true, t: 12, onda: 1 }, bug: { t: 5, fim: 4, onda: 3 }, rock: { forma: "pedra", t: 14, fim: 10, vr: 9 },
        ground: { forma: "pedra", t: 10, fim: 6, vr: 9 }, fairy: { forma: "estrela", t: 11, vr: 5, onda: 2 },
      }[tipo];
      for (let i = 0; i < n; i++) tiro(i, { ...jeito, ...(jeito.onda && { onda: entre(0.1, TAU) }), rot: entre(0, TAU) });
    }
    await espera(tempo + 90);
  }

  /** A batida no alvo, para qualquer golpe. */
  bater(alvo, tipo, forca = 1) {
    const p = this.ponto(alvo, 0.55), cores = TINTAS[tipo] ?? TINTAS.normal, n = Math.round(26 * forca), chao = this.ponto(alvo, 0.98);
    this.soltar({ x: p.x, y: p.y, t: 60 * forca, fim: 100 * forca, vida: 150, cor: "#fff", luz: true, alfa: 0.75 });
    this.anel(p, cores[1], 130 * forca);
    if (forca > 1.2) this.anel(p, "#fff", 210 * forca, { espera: 70 });
    const e = { cores, luz: BRILHA.has(tipo) };
    if (tipo === "fire") for (let i = 0; i < n * 1.6; i++) this.soltar({ x: p.x + entre(-50, 50), y: chao.y - entre(0, 20), vx: entre(-30, 30), vy: entre(-320, -120), vida: entre(400, 850), espera: entre(0, 160), t: entre(12, 24), fim: 2, cor: ["#fff2a8", "#ffb52e", "#ff6a1f", "#a81f2a"], luz: true, alfa: 0.7 });
    else if (tipo === "water") { this.explodir(p, n * 2, 380, { ...e, g: 900, t: 8 }); this.anel(chao, cores[1], 140, { espera: 90 }); }
    else if (tipo === "electric") { for (let i = 0; i < 7 * forca; i++) { const g = entre(0, TAU); this.raio(p, { x: p.x + Math.cos(g) * 120, y: p.y + Math.sin(g) * 100 }, cores[1], { espera: i * 45 }); } }
    else if (tipo === "grass") this.explodir(p, n * 1.4, 320, { ...e, forma: "folha", vr: 12, g: 160, t: 10, fim: 6 });
    else if (tipo === "ice") { this.explodir(p, n * 1.2, 420, { ...e, forma: "caco", mira: true, t: 11 }); for (let i = 0; i < 6; i++) this.corte(p, (i / 6) * Math.PI, "#dffaff", i * 18, 80 * forca); }
    else if (tipo === "rock" || tipo === "ground") { for (let i = 0; i < n * 0.9; i++) this.soltar(tipo === "rock" ? { x: p.x + entre(-80, 80), y: -30, vy: entre(500, 800), g: 700, vida: 460, espera: entre(0, 180), forma: "pedra", t: entre(12, 26), fim: 12, vr: 7, cor: um(cores) } : { x: chao.x + entre(-90, 90), y: chao.y, vx: entre(-80, 80), vy: entre(-520, -220), g: 1100, vida: 760, forma: "pedra", t: entre(7, 19), fim: 6, vr: 9, cor: um(cores) }); }
    else if (["dark", "bug", "steel", "flying"].includes(tipo)) { [-0.7, -0.45, 0.8].forEach((g, i) => this.corte({ x: p.x, y: p.y + (i - 1) * 26 }, g, tipo === "dark" ? "#c58cff" : cores[1], i * 70, 105 * forca)); this.explodir(p, n, 330, { ...e, forma: tipo === "steel" ? "estrela" : "caco", mira: tipo !== "steel" }); }
    else if (tipo === "psychic" || tipo === "ghost") { for (let i = 0; i < 4; i++) this.anel(p, um(cores), 120 * forca, { espera: i * 80 }); this.explodir(p, n, 230, { ...e, t: 12 }); }
    else if (tipo === "poison") for (let i = 0; i < n * 1.2; i++) this.soltar({ x: p.x + entre(-60, 60), y: p.y + entre(-10, 60), vy: entre(-170, -50), vida: entre(450, 900), forma: "bolha", t: 4, fim: entre(10, 22), cor: um(cores) });
    else { this.explodir(p, n, 360, { ...e, forma: "estrela", vr: 6, t: 13 }); for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU; this.soltar({ x: p.x + Math.cos(g) * 40, y: p.y + Math.sin(g) * 40, vx: Math.cos(g) * 520, vy: Math.sin(g) * 520, vida: 240, forma: "caco", mira: true, t: 15, cor: cores[1], luz: true }); } }
    animar(alvo.firstElementChild, [{ filter: "brightness(1)" }, { filter: "brightness(5) saturate(0)" }, { filter: "brightness(1)" }, { filter: "brightness(3) saturate(0)" }, { filter: "brightness(1)" }], { duration: ritmo(320) });
    const lado = alvo.classList.contains("r") ? 1 : -1;
    animar(alvo, [{ translate: "0 0" }, { translate: `${24 * lado * forca}px ${-8 * forca}px` }, { translate: `${-6 * lado}px 0` }, { translate: "0 0" }], { duration: ritmo(360), easing: "ease-out" });
    this.tremer(6 * forca);
  }

  tremer(p) { animar(this.cena, [0, 1, -1, 0.7, -0.5, 0.2, 0].map((k, i) => ({ translate: `${k * p}px ${(i % 2 ? -k : k) * p * 0.7}px` })), { duration: ritmo(340) }); }
  clarao(tinta, forca = 0.8) { const d = document.createElement("i"); d.className = "clarao"; d.style.background = tinta; this.cena.append(d); animar(d, [{ opacity: forca }, { opacity: 0 }], { duration: ritmo(420), easing: "ease-out" }).then(() => d.remove()); }

  aura(alvo, cores, sobe = true) {
    const p = this.ponto(alvo, sobe ? 1 : 0);
    for (let i = 0; i < 34; i++) this.soltar({ x: p.x + entre(-80, 80), y: p.y, vy: entre(120, 330) * (sobe ? -1 : 1), vida: entre(450, 900), espera: entre(0, 220), t: entre(3, 8), forma: i % 3 ? "circulo" : "estrela", cor: um([cores].flat()), luz: true });
    this.anel(this.ponto(alvo, 0.95), [cores].flat()[0], 120);
  }
  tipoAura(alvo, tipo, sobe) { this.aura(alvo, TINTAS[tipo] ?? TINTAS.normal, sobe); }

  /** Energia sendo sugada para quem vai soltar o golpe total. */
  async carregar(alvo, tipo) {
    const p = this.ponto(alvo, 0.5), cores = TINTAS[tipo] ?? TINTAS.normal;
    for (let i = 0; i < 90; i++) { const g = entre(0, TAU), r = entre(140, 330), v = entre(320, 560); this.soltar({ x: p.x + Math.cos(g) * r, y: p.y + Math.sin(g) * r, vx: (-Math.cos(g) * r / v) * 1000, vy: (-Math.sin(g) * r / v) * 1000, vida: v, espera: entre(0, 420), forma: "caco", mira: true, t: entre(4, 10), fim: 2, cor: um(cores), luz: true }); }
    for (let i = 0; i < 4; i++) this.soltar({ x: p.x, y: p.y, forma: "anel", t: 170, fim: 10, vida: 380, espera: i * 170, cor: cores[1], luz: true });
    await espera(850);
    this.anel(p, "#fff", 260);
  }

  escudo(alvo) {
    const p = this.ponto(alvo, 0.5), r = p.t * 0.62;
    this.soltar({ vida: 760, luz: true, desenho: (c, k) => { c.translate(p.x, p.y); const s = Math.min(1, k * 6); c.scale(s, s); for (const [l, a] of [[14, 0.25], [4, 0.9]]) { c.lineWidth = l; c.globalAlpha = a * (1 - k); c.strokeStyle = "#8fe8ff"; c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(Math.cos((i / 6) * TAU + 0.52) * r, Math.sin((i / 6) * TAU + 0.52) * r); c.stroke(); } c.globalAlpha = 0.22 * (1 - k); c.fillStyle = "#8fe8ff"; c.fill(); } });
  }

  numero(alvo, valor, avisos, tinta, grande) {
    const p = this.ponto(alvo, 0.3), n = document.createElement("div"), t = "translate(-50%,-50%)";
    n.className = `numero-dano${grande ? " grande" : ""}`;
    const { clientWidth: l } = this.cena, folga = l < 600 ? 84 : 130;
    n.style.cssText = `left:${Math.max(folga, Math.min(l - folga, p.x + entre(-14, 14)))}px;top:${Math.max(76, p.y)}px;color:${tinta}`;
    n.innerHTML = valor + avisos.map((a) => `<small>${a}</small>`).join("");
    this.cena.append(n);
    animar(n, [{ transform: `${t} scale(2.4) rotate(-8deg)`, opacity: 0 }, { transform: `${t} scale(1) rotate(-4deg)`, opacity: 1, offset: 0.14 }, { transform: `${t} translateY(-10px) rotate(-4deg)`, opacity: 1, offset: 0.75 }, { transform: `${t} translateY(-50px)`, opacity: 0 }], { duration: ritmo(1350), easing: "ease-out" });
    setTimeout(() => n.remove(), ritmo(1350));
  }

  /** A pokébola voa até a base, abre e solta o Pokémon na cor do tipo. */
  async lancar(base, deBaixo, tipo) {
    if (parado()) return;
    const c = this.cena.getBoundingClientRect(), p = this.ponto(base, 0.3), x = p.x - 20, y = p.y - 60, ini = deBaixo ? [-50, c.height * 0.7] : [c.width + 10, c.height * 0.2];
    const bola = document.createElement("img");
    bola.src = "bola.svg"; bola.className = "lance"; bola.alt = "";
    this.cena.append(bola);
    await animar(bola, [
      { transform: `translate(${ini[0]}px,${ini[1]}px) rotate(0)`, easing: "cubic-bezier(.2,.7,.5,1)" },
      { transform: `translate(${(ini[0] + x) / 2}px,${Math.max(6, Math.min(ini[1], y) - 110)}px) rotate(${deBaixo ? 400 : -400}deg)`, easing: "cubic-bezier(.5,0,.9,.6)" },
      { transform: `translate(${x}px,${y + 40}px) rotate(${deBaixo ? 720 : -720}deg)`, offset: 0.78, easing: "ease-out" },
      { transform: `translate(${x}px,${y}px) rotate(${deBaixo ? 790 : -790}deg) scale(1.25)` },
    ], { duration: ritmo(720) });
    bola.remove();
    const abre = { x: p.x, y: y + 20 }, cores = TINTAS[tipo] ?? TINTAS.normal;
    this.clarao(cores[1], 0.35);
    this.explodir(abre, 46, 460, { cores: [...cores, "#fff"], luz: true, forma: "estrela", vr: 5 });
    this.feixe(abre, { x: p.x, y: p.y + 10 }, cores, 50, 420);
    this.anel(abre, "#fff", 190); this.anel(p, cores[1], 160, { espera: 120 });
  }

  poeira(base) { const p = this.ponto(base, 0.45); for (let i = 0; i < 26; i++) this.soltar({ x: p.x + entre(-60, 60), y: p.y + entre(-4, 8), vx: entre(-260, 260), vy: entre(-70, -10), vida: entre(350, 650), t: entre(6, 12), fim: 22, cor: "#ffffff", alfa: 0.22 }); }

  confete() {
    const { width: l } = this.cena.getBoundingClientRect(), cores = ["#ffd23e", "#ff7fae", "#62a8ff", "#6fd67a", "#cb84f2", "#ff8551"];
    for (let i = 0; i < 170; i++) { const e = i % 2; this.soltar({ x: e ? -10 : l + 10, y: entre(180, 340), vx: (e ? 1 : -1) * entre(150, 760), vy: entre(-620, -200), g: 520, vida: entre(1600, 3000), espera: entre(0, 700), forma: "papel", t: entre(5, 9), fim: 5, vr: entre(-12, 12), rot: entre(0, TAU), cor: um(cores) }); }
  }
}
