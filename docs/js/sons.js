// Efeitos sonoros feitos na hora com o Web Audio, sem arquivo nenhum.
import { salvo } from "./comum.js";

let ctx, chiado;
function abrir() {
  ctx ??= new (window.AudioContext ?? window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  if (!chiado) { chiado = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  return ctx;
}
function sair(ini, dura, volume) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, ini);
  g.gain.exponentialRampToValueAtTime(0.0001, ini + dura);
  g.connect(ctx.destination);
  return g;
}
function nota(de, ate, dura, { quando = 0, forma = "square", volume = 0.05 } = {}) {
  const ini = ctx.currentTime + quando, o = ctx.createOscillator();
  o.type = forma;
  o.frequency.setValueAtTime(de, ini);
  o.frequency.exponentialRampToValueAtTime(ate, ini + dura);
  o.connect(sair(ini, dura, volume));
  o.start(ini); o.stop(ini + dura);
}
function sopro(corte, dura, { quando = 0, volume = 0.16, tipo = "lowpass" } = {}) {
  const ini = ctx.currentTime + quando, f = ctx.createBufferSource(), filtro = ctx.createBiquadFilter();
  f.buffer = chiado; filtro.type = tipo; filtro.frequency.value = corte;
  f.connect(filtro).connect(sair(ini, dura, volume));
  f.start(ini); f.stop(ini + dura);
}
const SONS = {
  toque: () => nota(620, 880, 0.07),
  batida: () => { sopro(900, 0.16); nota(190, 60, 0.15, { forma: "triangle", volume: 0.16 }); },
  forte: () => { sopro(1700, 0.32, { volume: 0.24 }); nota(260, 38, 0.36, { forma: "triangle", volume: 0.24 }); nota(900, 200, 0.18, { volume: 0.04 }); },
  carga: () => { nota(110, 880, 0.85, { forma: "sawtooth", volume: 0.045 }); nota(165, 1320, 0.85, { volume: 0.025 }); },
  perfeito: () => { nota(988, 988, 0.08); nota(1319, 1319, 0.24, { quando: 0.07 }); },
  escudo: () => { nota(520, 780, 0.22, { forma: "triangle", volume: 0.1 }); sopro(3000, 0.12, { tipo: "highpass", volume: 0.04 }); },
  cura: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, f, 0.13, { quando: i * 0.07, forma: "triangle", volume: 0.09 })),
  bola: () => { sopro(2400, 0.2, { tipo: "highpass", volume: 0.07 }); nota(420, 1250, 0.16); },
  desmaio: () => nota(420, 60, 0.6, { volume: 0.06 }),
  vitoria: () => [[523, 0], [523, 0.13], [523, 0.26], [659, 0.39], [587, 0.58], [659, 0.72], [784, 0.88]].forEach(([f, q], i) => { nota(f, f, i === 6 ? 0.7 : 0.16, { quando: q }); nota(f / 2, f / 2, i === 6 ? 0.7 : 0.16, { quando: q, forma: "triangle", volume: 0.1 }); }),
  evoluir: () => [392, 440, 494, 523, 587, 659, 698, 784, 1047].forEach((f, i) => nota(f, f, i === 8 ? 0.8 : 0.12, { quando: i * 0.1, forma: "triangle", volume: 0.1 })),
};
/** Cada som é só enfeite: se o navegador não deixar tocar, a luta segue. */
export function som(nome) { if (!salvo.som) return; try { abrir(); SONS[nome](); } catch { /* sem áudio */ } }
