// Um lugar para cada tipo de treinador, desenhado em SVG. A tela de batalha tem 1000 por 500, com o horizonte perto de 290.
const acaso = (i, k = 1) => { const n = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return n - Math.floor(n); };
const varios = (n, f) => Array.from({ length: n }, (_, i) => f(i, (min, max, k = 1) => +(min + acaso(i + 1, k) * (max - min)).toFixed(1))).join("");
const estrelas = (n, alto = 230) => varios(n, (i, r) => `<circle class="pisca" style="--d:${r(0, 4, 3)}s" cx="${r(0, 1000)}" cy="${r(0, alto, 2)}" r="${r(0.8, 2.4, 4)}" fill="#fff"/>`);
const brilho = (x, y, r, tinta, forca = 0.7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${tinta}" opacity="${forca}" filter="url(#nevoa)"/>`;
const serra = (y, alto, passo, tinta, k) => { let d = `M-20 500V${y}`; for (let x = -20; x <= 1040; x += passo) d += `L${x + passo / 2} ${(y - alto * (0.35 + 0.65 * acaso(x + 50, k))).toFixed()}L${x + passo} ${y}`; return `<path d="${d}V500z" fill="${tinta}"/>`; };
const morro = (y, curva, tinta) => `<path d="M0 ${y}Q250 ${y - curva} 500 ${y}T1000 ${y}V500H0z" fill="${tinta}"/>`;

const CENAS = {
  rock: {
    ceu: ["#120e22", "#4a3252", "#d98a55"], chao: ["#6b4a4d", "#2a1d33"], ar: ["cai", "#ffd9a8", 16],
    fundo: () => `${brilho(560, 250, 170, "#ffb766", 0.8)}<path d="M0 0h1000v330L890 210 800 280 700 130 560 90 420 120 330 270 210 190 110 300 0 220z" fill="#2f2140"/><path d="M0 0h1000v150l-70 20-30-90-60 130-60-150-90 60-60-60-90 40-80-50-70 120-60-110-90 170-60-130-60 40L0 200z" fill="#1a1229"/>`,
    frente: () => `${varios(9, (i, r) => { const x = i < 5 ? r(0, 210) : r(800, 1000), y = r(300, 400, 2), t = r(26, 62, 3); return `<path d="M${x - t} ${y + t}l${t * 0.3}-${t * 1.1} ${t * 0.8}-${t * 0.5} ${t * 0.7} ${t * 0.6} ${t * 0.3} ${t}z" fill="#4d3548"/><path d="M${x - t * 0.7} ${y - t * 0.1}l${t * 0.8}-${t * 0.5} ${t * 0.2} ${t * 1.6}h-${t * 0.6}z" fill="#7a5558"/>`; })}${varios(6, (i, r) => { const x = r(330, 700), y = r(290, 316, 2), a = r(18, 44, 3); return `<path class="pisca" style="--d:${i}s" d="M${x} ${y}l9-${a} 9 ${a}z" fill="#8ff0ff"/>`; })}`,
  },
  water: {
    ceu: ["#0b1445", "#1f4fa8", "#57c1e8"], chao: ["#1b86c4", "#0b2f73"], ar: ["sobe", "#c9f6ff", 22],
    fundo: () => `${estrelas(40, 170)}${brilho(640, 120, 90, "#d9f6ff", 0.5)}<circle cx="640" cy="120" r="46" fill="#f4fdff"/>${serra(292, 90, 190, "#1c3f8d", 4)}<path d="M40 292l26-120h14l26 120z" fill="#e9f3ff"/><path d="M58 210h30l5 24H53zM48 256h50l5 24H43z" fill="#ff5d6c"/><path d="M62 172v-20h22v20z" fill="#ffe9a0"/><path class="farol" d="M73 162L-80 90v150z" fill="#fff3b8" opacity=".28"/>`,
    frente: () => `${varios(6, (i) => `<path class="ondula" style="--d:${-i * 0.7}s" d="M-80 ${308 + i * 32}${"q20-14 40 0t40 0".repeat(16)}V500H-80z" fill="${i % 2 ? "#3aa8dd" : "#0f5fae"}" opacity="${0.28 + i * 0.04}"/>`)}${varios(9, (i, r) => `<rect class="pisca" style="--d:${r(0, 3, 4)}s" x="${640 - r(20, 70)}" y="${300 + i * 16}" width="${r(40, 130)}" height="4" rx="2" fill="#e9fbff" opacity=".7"/>`)}`,
  },
  electric: {
    ceu: ["#150f33", "#44308a", "#f3a93c"], chao: ["#3c3468", "#191433"], ar: ["pisca", "#ffe45c", 26],
    fundo: () => `<path d="M0 0h1000v70q-90 50-180 10T640 90 470 70 300 96 130 70 0 100z" fill="#241a52"/><path class="relampago" d="M330 70l-34 80h30l-40 110 84-130h-34l30-60z" fill="#fff6b0"/><path class="relampago" style="--d:2.3s" d="M730 80l-26 62h24l-30 90 66-106h-28l24-46z" fill="#fff6b0"/>${varios(17, (i, r) => { const x = i * 62 - 10, a = r(50, 165); return `<path d="M${x} 300v-${a}h52v${a}z" fill="#2a2058"/>${varios(6, (j) => acaso(i * 7 + j, 9) > 0.45 ? `<rect x="${x + 9 + (j % 2) * 20}" y="${300 - a + 14 + (j >> 1) * 24}" width="11" height="12" fill="#ffcf4a" opacity=".85"/>` : "")}`; })}`,
    frente: () => `${[90, 480, 900].map((x) => `<path d="M${x - 30} 330L${x - 6} 110h12l24 220M${x - 44} 150h88M${x - 34} 190h68M${x - 22} 250l40 40M${x + 22} 250l-40 40" fill="none" stroke="#0f0b26" stroke-width="6"/>`).join("")}<path d="M-20 150Q260 240 480 150T1020 150M-20 190Q260 270 480 190T1020 190" fill="none" stroke="#0f0b26" stroke-width="3"/>${varios(7, (i) => `<path d="M${i * 170 - 60} 500L${430 + i * 22} 300" stroke="#ffd23e" stroke-width="2" opacity=".25"/>`)}`,
  },
  grass: {
    ceu: ["#0b2437", "#17665a", "#b8e986"], chao: ["#2f8f4e", "#0f3d35"], ar: ["pisca", "#eaff8f", 30],
    fundo: () => `${brilho(560, 230, 160, "#e8ffa8", 0.75)}${varios(15, (i, r) => { const x = i * 72 - 20, l = r(12, 26); return `<path d="M${x} 320V0h${l}v320z" fill="#14514b" opacity=".8"/>`; })}${varios(13, (i, r) => `<ellipse cx="${i * 84}" cy="${r(0, 46, 2)}" rx="${r(80, 120)}" ry="${r(44, 80, 3)}" fill="#0f4742"/>`)}`,
    frente: () => `<path d="M40 340q26-160-20-340h90q-20 170 26 340z" fill="#0b3034"/><path d="M930 340q-10-170 20-340h70v340z" fill="#0b3034"/>${varios(34, (i, r) => { const x = i * 31, a = r(16, 40); return `<path d="M${x} 312q-4-${a * 0.7}-14-${a}q16 6 18 ${a * 0.6}q4-${a * 0.8} 16-${a}q-8 14-8 ${a}z" fill="#3fae5c"/>`; })}${varios(14, (i, r) => { const x = i % 2 ? r(0, 90) : r(560, 1000), y = r(330, 480, 2); return `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((g) => `<ellipse rx="4" ry="8" cy="-8" transform="rotate(${g})" fill="${i % 3 ? "#ff9fc6" : "#fff"}"/>`).join("")}<circle r="4" fill="#ffd23e"/></g>`; })}`,
  },
  poison: {
    ceu: ["#1c0d33", "#5a2380", "#c45fc0"], chao: ["#5b2f7d", "#241040"], ar: ["sobe", "#d58cff", 24],
    fundo: () => `${brilho(480, 240, 150, "#ff9df0", 0.5)}${varios(9, (i, r) => { const x = i * 120 + r(-30, 30), a = r(120, 230, 2); return `<path d="M${x} 310q-8-${a * 0.6} 4-${a}m-4 ${a * 0.45}q-40-20-46-70m46 34q34-20 40-62" fill="none" stroke="#2d1250" stroke-width="13" stroke-linecap="round"/>`; })}`,
    frente: () => `${varios(4, (i) => `<ellipse class="deriva" style="--d:${-i * 5}s" cx="${i * 300}" cy="${285 + i * 14}" rx="300" ry="26" fill="#e3a2ff" opacity=".14"/>`)}<ellipse cx="560" cy="438" rx="150" ry="24" fill="#8be04e"/><ellipse cx="545" cy="432" rx="116" ry="15" fill="#b6f56c"/>${varios(8, (i, r) => { const x = i < 4 ? r(10, 170) : r(850, 990), y = r(320, 380, 2), t = r(16, 36, 3); return `<path d="M${x - t * 0.24} ${y}l${t * 0.08}-${t}h${t * 0.34}l${t * 0.08} ${t}z" fill="#f0dcff"/><path d="M${x - t} ${y - t * 0.8}q${t}-${t * 1.5} ${t * 2} 0z" fill="#ff5fa2"/><circle cx="${x - t * 0.3}" cy="${y - t * 1.15}" r="${t * 0.14}" fill="#fff"/><circle cx="${x + t * 0.35}" cy="${y - t}" r="${t * 0.1}" fill="#fff"/>`; })}`,
  },
  psychic: {
    ceu: ["#1a0b3d", "#7a2b8f", "#ff86b8"], chao: ["#8a3a92", "#2c1257"], ar: ["sobe", "#ffd1ec", 20],
    fundo: () => `${estrelas(40)}<g class="gira" style="transform-origin:560px 175px">${[150, 122, 94, 66, 38].map((r, i) => `<circle cx="560" cy="175" r="${r}" fill="none" stroke="${i % 2 ? "#ffd1ec" : "#ff6fae"}" stroke-width="9" stroke-dasharray="${r * 1.6} ${r * 0.5}" opacity=".6"/>`).join("")}</g>${brilho(560, 175, 34, "#fff", 0.9)}${varios(7, (i, r) => { const x = r(20, 960), y = r(50, 210, 2), t = r(18, 38, 3); return `<g class="boia" style="--d:${-i}s"><path d="M${x} ${y - t}l${t * 0.7} ${t}-${t * 0.7} ${t}-${t * 0.7}-${t}z" fill="#c86be0"/><path d="M${x} ${y - t}l${t * 0.7} ${t}-${t * 0.7} ${t}z" fill="#8c3fb8"/></g>`; })}`,
    frente: () => `<g stroke="#ff9fd0" stroke-width="2" opacity=".5" fill="none">${varios(15, (i) => `<path d="M${500 + (i - 7) * 34} 290L${500 + (i - 7) * 190} 500"/>`)}${[300, 316, 342, 380, 432].map((y) => `<path d="M0 ${y}h1000"/>`).join("")}</g>`,
  },
  fire: {
    ceu: ["#1f0a1f", "#8c1f2c", "#ff8a3c"], chao: ["#6b1f24", "#240c1c"], ar: ["sobe", "#ffc65c", 34],
    fundo: () => `${brilho(520, 120, 130, "#ff6a2e", 0.9)}<path d="M200 310L440 120h150l250 190z" fill="#47121f"/><path d="M440 120h150l-20 26-26-8-22 22-30-20-26 12z" fill="#ffb347"/><path class="brasa" d="M478 140q-14 60 8 100t-24 72h34q20-40 4-80t10-88zM556 138q26 60 14 90t40 84h26q-34-60-34-92t-22-84z" fill="#ff6a2e"/>${serra(310, 80, 150, "#330d1c", 6)}`,
    frente: () => `<path class="brasa" d="M0 350q180-20 330 6t330-6 340 2v20q-170 12-340 0t-330 8-330-4z" fill="#ff7a2e"/><path class="brasa" d="M0 354q180-16 330 6t330-6 340 2v6q-170 10-340 0t-330 8-330-6z" fill="#ffd257"/>${varios(8, (i, r) => { const x = i < 4 ? r(0, 180) : r(840, 1000), y = r(350, 470, 2), t = r(24, 50, 3); return `<path d="M${x - t} ${y}l${t * 0.5}-${t * 1.1} ${t * 0.6} ${t * 0.3} ${t * 0.5} ${t * 0.8}z" fill="#1c0916"/>`; })}`,
  },
  ground: {
    ceu: ["#3b1d54", "#c2505a", "#ffc874"], chao: ["#d99052", "#7a3d43"], ar: ["passa", "#ffe3ae", 26],
    fundo: () => `${brilho(600, 230, 120, "#fff0b0", 0.7)}<circle cx="600" cy="236" r="62" fill="#fff0b8"/><path d="M-10 310l20-150h130l16 40h60l24 110zM720 310l24-130h50l14-50h130l20 90h50v90z" fill="#8f3b4d"/><path d="M12 176h128l4 14H10zM806 148h136l3 14H802zM742 200h190l4 14H738z" fill="#b85a58"/><path d="M340 310l16-80h60l18 80z" fill="#a34a52"/>`,
    frente: () => `${morro(330, 22, "#e6a45f")}${morro(392, 30, "#c97a4a")}${[[70, 372, 1], [945, 350, 0.8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#3f7a57" stroke-width="20" stroke-linecap="round"><path d="M0 0v-110M0-40q-36 0-36-40M0-26q34 0 34-44"/></g>`).join("")}`,
  },
  ice: {
    ceu: ["#081a44", "#1f5c9c", "#a6eef2"], chao: ["#9be3ee", "#3b7fb8"], ar: ["cai", "#ffffff", 44],
    fundo: () => `${estrelas(40, 160)}<path class="aurora" d="M-40 130q180-110 360-20t340-40 380-10v80q-180-40-360 20t-360 20-360 40z" fill="#6dffc9" opacity=".34" filter="url(#nevoa)"/><path class="aurora" style="--d:-4s" d="M-40 80q200-60 400 10t340-20 340-10v60q-160-30-340 20t-380 0-360 30z" fill="#b38cff" opacity=".36" filter="url(#nevoa)"/>${serra(300, 190, 200, "#4a8dc4", 2)}${serra(304, 110, 130, "#c4f2f8", 8)}`,
    frente: () => `${varios(12, (i, r) => { const x = i < 6 ? r(-10, 170) : r(850, 1010), y = r(330, 420, 2), a = r(50, 130, 3); return `<path d="M${x} ${y}l16-${a} 16 ${a}z" fill="#e6fcff"/><path d="M${x + 16} ${y - a}l16 ${a}h-14z" fill="#8fd0ea"/>`; })}<path d="M300 420l90-14 60 20M640 460l80-20 70 12M420 340l50 8 60-10" stroke="#e9fdff" stroke-width="3" fill="none" opacity=".7"/>`,
  },
  fighting: {
    ceu: ["#2a0d24", "#8f2338", "#ff9a5c"], chao: ["#a8573f", "#4a1f2c"], ar: ["passa", "#ffb3c7", 18],
    fundo: () => `<circle cx="560" cy="180" r="112" fill="#ff4d4d"/>${serra(300, 70, 230, "#5c1730", 5)}<path d="M400 306V120h18v186zM702 306V120h18v186z" fill="#2c0d1f"/><path d="M340 92q220 30 440 0l-10 26q-210 22-420 0zM384 150h352v14H384z" fill="#2c0d1f"/>`,
    frente: () => `${varios(10, (i) => `<path d="M${500 + (i - 5) * 60} 300L${500 + (i - 5) * 220} 500" stroke="#5c2a30" stroke-width="3"/>`)}${[330, 372, 430].map((y) => `<path d="M0 ${y}h1000" stroke="#5c2a30" stroke-width="2"/>`).join("")}<path d="M0 60Q250 110 500 40T1000 60" stroke="#2c0d1f" stroke-width="3" fill="none"/>${[60, 210, 800, 940].map((x, i) => `<g class="balanca" style="--d:${-i}s;transform-origin:${x}px ${i < 2 ? 82 : 52}px"><path d="M${x} ${i < 2 ? 80 : 50}v20" stroke="#2c0d1f" stroke-width="3"/><rect x="${x - 20}" y="${i < 2 ? 100 : 70}" width="40" height="50" rx="16" fill="#ffd27a"/><path d="M${x - 20} ${i < 2 ? 116 : 86}h40m-40 17h40" stroke="#ff7a4d" stroke-width="3"/></g>`).join("")}`,
  },
  ghost: {
    ceu: ["#0b0a26", "#33246b", "#8f7ae0"], chao: ["#3a2f6e", "#141031"], ar: ["sobe", "#b9a6ff", 20],
    fundo: () => `${estrelas(30, 160)}${brilho(610, 130, 110, "#d7ccff", 0.6)}<circle cx="610" cy="130" r="74" fill="#efeaff"/><circle cx="584" cy="112" r="12" fill="#cfc4f2"/><circle cx="634" cy="150" r="17" fill="#cfc4f2"/><path d="M130 310V110l40-60 40 60v200z" fill="#1b1440"/><path d="M118 116l52-84 52 84zM128 190h84v12h-84z" fill="#120d30"/>${[[158, 130], [158, 220], [184, 166]].map(([x, y]) => `<path class="pisca" d="M${x} ${y + 18}v-10a6 6 0 0 1 12 0v10z" fill="#ffd66b"/>`).join("")}<path d="M860 310q-6-90 10-150m-4 70q-44-20-50-70m52 40q40-16 44-66" stroke="#120d30" stroke-width="13" fill="none" stroke-linecap="round"/>`,
    frente: () => `${varios(10, (i, r) => { const x = i < 5 ? 20 + i * 46 : 780 + (i - 5) * 48, y = r(318, 372, 2), t = r(17, 24, 3); return `<g transform="rotate(${r(-8, 8, 4)} ${x} ${y})"><path d="M${x - t} ${y}v-${t * 1.6}a${t} ${t} 0 0 1 ${t * 2} 0v${t * 1.6}z" fill="#6f63ab"/><path d="M${x - t * 0.5} ${y - t * 1.5}h${t}m-${t * 0.5}-${t * 0.5}v${t * 1.3}" stroke="#3a2f6e" stroke-width="4"/></g>`; })}${varios(4, (i) => `<ellipse class="deriva" style="--d:${-i * 5}s" cx="${i * 320}" cy="${318 + i * 40}" rx="320" ry="24" fill="#cbbdff" opacity=".17"/>`)}`,
  },
  dragon: {
    ceu: ["#100c3a", "#3d35a8", "#ff9c8f"], chao: ["#6a62c8", "#241d63"], ar: ["passa", "#d6d2ff", 20],
    fundo: () => `${estrelas(50, 170)}${brilho(560, 270, 150, "#ffcf9c", 0.8)}${varios(9, (i, r) => `<g class="deriva" style="--d:${-i * 4}s"><ellipse cx="${i * 125}" cy="${r(236, 300, 2)}" rx="${r(80, 140)}" ry="${r(20, 34, 3)}" fill="#f2b8d0" opacity=".5"/></g>`)}<path d="M330 306l60-160 40 40 60-110 70 120 50-50 80 160z" fill="#2a2380"/>`,
    frente: () => `${[40, 180, 820, 950].map((x, i) => { const y = i % 3 ? 300 : 340, a = i % 3 ? 220 : 300; return `<path d="M${x - 20} ${y}v-${a}h40v${a}z" fill="#8f88ea"/><path d="M${x + 4} ${y}v-${a}h16v${a}z" fill="#5a51b8"/><path d="M${x - 30} ${y - a}h60v-16h-60zM${x - 30} ${y}h60v16h-60z" fill="#b7b1ff"/>`; }).join("")}<g fill="none" stroke="#b7b1ff" stroke-width="3" opacity=".5"><ellipse cx="500" cy="420" rx="260" ry="50"/><ellipse cx="500" cy="420" rx="180" ry="33"/></g>`,
  },
  normal: {
    ceu: ["#0c1233", "#2a3f8f", "#6fa0ff"], chao: ["#3f9a6a", "#17503f"], ar: ["pisca", "#ffffff", 40],
    fundo: () => `<path d="M0 120Q500 40 1000 120v190H0z" fill="#1a2460"/>${varios(210, (i, r) => `<circle cx="${(i % 42) * 24 + r(0, 12)}" cy="${150 + Math.floor(i / 42) * 28 - Math.sin(((i % 42) / 42) * Math.PI) * 34 + r(0, 8, 2)}" r="9" fill="${["#ff6f76", "#ffd23e", "#62a8ff", "#e9ecff", "#6fd67a", "#8f8bff"][Math.floor(r(0, 5.9, 3)) % 6]}" opacity=".62"/>`)}<path d="M0 262Q500 236 1000 262v52H0z" fill="#101846"/>${[120, 380, 640, 880].map((x, i) => `<path class="holofote" style="--d:${-i * 1.7}s;transform-origin:${x}px 0" d="M${x - 8} 0h16l80 330H${x - 88}z" fill="#fff" opacity=".13"/>`).join("")}`,
    frente: () => `<g fill="none" stroke="#e9ffe9" stroke-width="5" opacity=".7"><ellipse cx="500" cy="400" rx="430" ry="82"/><ellipse cx="500" cy="400" rx="80" ry="17"/><path d="M70 400h350m160 0h350"/></g>`,
  },
  fairy: {
    ceu: ["#2b1660", "#b04bb0", "#ffb8d9"], chao: ["#f08fc4", "#7a3a9c"], ar: ["pisca", "#fff3a8", 34],
    fundo: () => `${estrelas(50)}${["#ff8fa8", "#ffc46b", "#fff08a", "#8ff0b0", "#8fc8ff", "#c79bff"].map((c, i) => `<circle cx="520" cy="330" r="${270 - i * 15}" fill="none" stroke="${c}" stroke-width="15" opacity=".55"/>`).join("")}<path d="M600 80l12 26 28 3-21 19 6 28-25-14-25 14 6-28-21-19 28-3z" fill="#fff3a8"/>${morro(290, 60, "#d873c4")}`,
    frente: () => `${morro(330, 30, "#ee92cb")}${varios(8, (i, r) => { const x = i < 4 ? 10 + i * 52 : 800 + (i - 4) * 58, y = r(330, 372, 2), t = r(18, 32, 3); return `<path d="M${x} ${y}v-${t * 2.4}" stroke="#fff" stroke-width="6"/><circle cx="${x}" cy="${y - t * 2.6}" r="${t}" fill="${["#ff6f9c", "#8fc8ff", "#ffd66b"][i % 3]}"/><path d="M${x - t * 0.6} ${y - t * 2.6}a${t * 0.6} ${t * 0.6} 0 1 1 ${t * 0.6} ${t * 0.6}" fill="none" stroke="#fff" stroke-width="4"/>`; })}`,
  },
};

const particulas = ([jeito, tinta, n]) => varios(n, (i, r) => `<circle class="ar ${jeito}" style="--d:${-r(0, 9, 3)}s;--v:${r(5, 11, 5)}s" cx="${r(0, 1000)}" cy="${jeito === "pisca" ? r(60, 470, 2) : jeito === "passa" ? r(40, 480, 2) : jeito === "sobe" ? 510 : -10}" r="${r(1.5, 4.2, 4)}" fill="${tinta}"/>`);

export function cenario(tipo) {
  const c = CENAS[tipo] ?? CENAS.normal;
  const parar = (cores) => cores.map((x, i) => `<stop offset="${i / (cores.length - 1)}" stop-color="${x}"/>`).join("");
  return `<svg class="fundo" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ceu" x2="0" y2="1">${parar(c.ceu)}</linearGradient><linearGradient id="chao" x2="0" y2="1">${parar(c.chao)}</linearGradient><filter id="nevoa" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter></defs>
    <rect width="1000" height="320" fill="url(#ceu)"/>${c.fundo()}<rect y="290" width="1000" height="210" fill="url(#chao)"/>${c.frente()}${particulas(c.ar)}</svg>`;
}
