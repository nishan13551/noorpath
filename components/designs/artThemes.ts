/**
 * Moving backgrounds for the home player card. Each theme draws an SVG (viewBox 940×270)
 * from a small motion vocabulary styled in app/designs.css under `.player-art`.
 */

const repeat = (count: number, draw: (index: number) => string) => Array.from({ length: count }, (_, index) => draw(index)).join("");
/** A fixed pseudo-random number in [0, 1), so every visit draws the same picture. */
const R = (i: number, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const f = (n: number) => n.toFixed(1);
const at = (x: number, y: number, inner: string) => `<g transform="translate(${f(x)} ${f(y)})">${inner}</g>`;
const anim = (cls: string, vars: Record<string, string>, inner: string) =>
  `<g class="${cls}" style="${Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(";")}">${inner}</g>`;
const star = (points: number, inner: number, outer: number) => repeat(points * 2, (i) => {
  const a = Math.PI * i / points - Math.PI / 2;
  const radius = i % 2 ? inner : outer;
  return `${(Math.cos(a) * radius).toFixed(2)},${(Math.sin(a) * radius).toFixed(2)} `;
});
const tiles = (tile: string, size = 76) =>
  `<defs><pattern id="tile" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${tile}</pattern></defs>` +
  `<g class="move"><rect x="-95" y="-80" width="1160" height="450" fill="url(#tile)"/></g>`;
const light = (color: string) =>
  `<defs><linearGradient id="beam"><stop stop-color="${color}" stop-opacity="0"/><stop offset=".5" stop-color="${color}" stop-opacity=".44"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>` +
  `<g class="sweep"><path d="M375-30h175L399 320H224z" fill="url(#beam)"/></g>`;
const stars = (count: number, color = "#f6e7b8", maxY = 270) => repeat(count, (i) =>
  at(R(i, 11) * 940, R(i, 12) * maxY, `<circle r="${f(.7 + R(i, 13) * 1.7)}" fill="${color}" class="twinkle" style="--t:${f(.9 + R(i, 14) * 2)}s;--d:-${f(R(i, 15) * 3)}s"/>`));
const wavePath = (y: number, amp: number, p: number) => {
  const halves = Math.ceil((940 + 4 * p) / (p / 2));
  return `M${-2 * p} ${y}` + repeat(halves, (i) => ` q${p / 4} ${i % 2 ? amp : -amp} ${p / 2} 0`);
};
const curl = (r: number, turns: number, dir: number) => repeat(49, (k) => {
  const t = k / 48, a = t * turns * 2 * Math.PI, rr = r * (1 - t * .85);
  return `${k ? "L" : "M"}${f(Math.cos(a) * rr * dir)} ${f(Math.sin(a) * rr)}`;
});
const glow = (id: string, inner: string, outer: string) =>
  `<radialGradient id="${id}"><stop stop-color="${inner}" stop-opacity=".8"/><stop offset="1" stop-color="${outer}" stop-opacity="0"/></radialGradient>`;
const lantern = `<circle cy="-18" r="46" fill="url(#glow)"/><path d="M0-78v14" stroke="#e8b765" stroke-width="2"/><path d="M-10-64h20l-4-8h-12z" fill="#e8b765"/><path d="M-16-56h32l6 28-10 26h-24l-10-26z" fill="#ffd27a" fill-opacity=".9" stroke="#8a5420" stroke-width="2.5"/><path d="M0-56v54M-22-28h44" stroke="#8a5420" stroke-width="2"/><path d="M-12-2h24l-5 9h-14z" fill="#e8b765"/>`;
const crescentD = "M4-16A16 16 0 1 0 14 10A14 14 0 0 1 4-16Z";
const mosque = (fill: string) => `<path d="M-90 0V-58H-62Q-62-122 0-142Q62-122 62-58H90V0Z M-2-142v-16h4v16z" fill="${fill}"/><path d="M-122 0V-150l9-22 9 22V0Z M104 0V-150l9-22 9 22V0Z" fill="${fill}"/><path transform="translate(-2 -170) scale(.5)" d="${crescentD}" fill="${fill}"/>`;
const burst = (color: string, n: number, r: number) => repeat(n, (k) => {
  const a = k * 2 * Math.PI / n;
  return `<path d="M${f(Math.cos(a) * r * .25)} ${f(Math.sin(a) * r * .25)}L${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}" stroke="${color}" stroke-width="2" stroke-linecap="round"/><circle cx="${f(Math.cos(a) * r * 1.12)}" cy="${f(Math.sin(a) * r * 1.12)}" r="2.2" fill="#fff6d8"/>`;
});
const kaaba = `<polygon points="-45,-55 25,-55 55,-68 -15,-68" fill="#2b2b2b"/><rect x="-45" y="-55" width="70" height="95" fill="#121212"/><polygon points="25,-55 55,-68 55,27 25,40" fill="#070707"/><rect x="-45" y="-36" width="70" height="9" fill="#d4ad5c"/><polygon points="25,-36 55,-49 55,-40 25,-27" fill="#a8843f"/><rect x="2" y="-6" width="14" height="30" rx="1" fill="#c79a48"/>`;
const orbits: [number, number, number][] = [[95, 30, 16], [140, 44, 22], [190, 60, 30], [245, 76, 40]];
const orbit = ([r, n, t]: [number, number, number]) =>
  `<g transform="scale(1 .34)"><g class="spin rev" style="--t:${t}s">${repeat(n, (k) => { const a = k * 2 * Math.PI / n; return `<circle cx="${f(Math.cos(a) * r)}" cy="${f(Math.sin(a) * r)}" r="4.2" fill="#f7f3e8" opacity="${(.55 + R(k, r) * .45).toFixed(2)}"/>`; })}</g></g>`;

export type ArtTheme = { id: string; bn: string; en: string; ground: string; draw: () => string };

export const artThemes: ArtTheme[] = [
  { id: "zellige", bn: "জেলিজ টাইল", en: "Zellige Drift", ground: "#12372f", draw: () =>
    tiles(`<g transform="translate(38 38)"><polygon points="${star(8, 23, 36)}" fill="#69a391" stroke="#eddbab" stroke-width="2"/><polygon points="${star(8, 13, 21)}" fill="#24564b" stroke="#cfd7a5"/></g><path d="M0 0l13 13L0 26M76 0 63 13l13 13M0 76l13-13L0 50m76 26L63 63l13-13" stroke="#c6dfba" fill="none"/>`) + light("#e9da99") },
  { id: "lapis", bn: "নীলা ও সোনা", en: "Lapis & Gold", ground: "#202a48", draw: () =>
    `<rect x="11" y="12" width="918" height="246" rx="20" fill="none" stroke="#bd9450" stroke-width="2"/><rect x="23" y="23" width="894" height="224" rx="15" fill="none" stroke="#e4ba71" stroke-width="1.5" stroke-dasharray="8 6" class="march"/>` +
    [35, 905].map((x) => at(x, 135, `<g class="bloom"><polygon points="${star(16, 60, 107)}" stroke="#dfb977" stroke-width="2" fill="#637cb544"/><polygon points="${star(8, 37, 70)}" fill="none" stroke="#edca80"/></g>`)).join("") },
  { id: "prism", bn: "প্রিজম বুনন", en: "Prism Weave", ground: "#273340", draw: () =>
    `<defs><pattern id="weave" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M24 0 48 24 24 48 0 24Z" fill="none" stroke="#c1e2be" stroke-width="2"/></pattern></defs>` +
    `<g class="move"><rect x="-90" y="-60" width="1130" height="400" fill="url(#weave)"/></g>` +
    `<g class="move slower" opacity=".48"><rect x="-85" y="-55" width="1130" height="400" fill="url(#weave)"/></g>` + light("#d6b375") },
  { id: "lanterns", bn: "ভাসমান ফানুস", en: "Lantern Rise", ground: "#1d1a2e", draw: () =>
    `<defs>${glow("glow", "#ffcf72", "#ff9d3d")}</defs>` + stars(30) +
    repeat(16, (i) => { const s = .45 + R(i) * .75; return at(20 + i * 58 + R(i, 2) * 30, 300, anim("rise", { t: `${f(5 + R(i, 3) * 5)}s`, d: `-${f(R(i, 4) * 10)}s` }, `<g transform="scale(${s.toFixed(2)})" opacity="${(.5 + s * .4).toFixed(2)}">${lantern}</g>`)); }) },
  { id: "crescent", bn: "চাঁদ ও তারা", en: "Crescent Orbit", ground: "#141c33", draw: () =>
    stars(40) +
    at(780, 128, `<g class="spin" style="--t:14s">${repeat(12, (i) => { const a = i * Math.PI / 6; return at(Math.cos(a) * 112, Math.sin(a) * 112, `<polygon points="${star(4, 2.6, 9)}" fill="#f4d28a"/>`); })}</g>`) +
    at(780, 128, `<g class="spin rev" style="--t:22s">${repeat(24, (i) => { const a = i * Math.PI / 12; return `<circle cx="${f(Math.cos(a) * 165)}" cy="${f(Math.sin(a) * 165)}" r="${i % 3 ? 1.6 : 3}" fill="#c9b7f0"/>`; })}</g>`) +
    at(780, 128, `<g class="bloom"><circle r="64" fill="#f2cf83"/><circle cx="24" cy="-14" r="54" fill="#141c33"/></g>`) },
  { id: "waves", bn: "তিলাওয়াতের ঢেউ", en: "Recitation Waves", ground: "#1b2a26", draw: () =>
    [118, 820].map((x) => repeat(6, (i) => at(x, 135, `<circle class="ring" r="120" fill="none" stroke="${i % 2 ? "#e7cf8f" : "#8ed1b1"}" stroke-width="2" style="--d:-${f(i * .5)}s"/>`))).join("") +
    ([[232, 22, 120, "1.6s", "#e7cf8f", 2.5], [236, 13, 80, "1.1s", "#8ed1b1", 1.8]] as const).map(([y, amp, p, t, color, width]) =>
      `<g class="slide" style="--dx:-${p}px;--t:${t}"><path d="${wavePath(y, amp, p)}" fill="none" stroke="${color}" stroke-width="${width}" opacity=".85"/></g>`).join("") },
  { id: "vines", bn: "সোনালি লতা", en: "Arabesque Vines", ground: "#22301f", draw: () =>
    [70, 140, 210].map((y, j) => `<path d="M-50 ${y}C150 ${y - 80} 250 ${y + 80} 470 ${y}S790 ${y - 80} 1000 ${y}" pathLength="100" fill="none" stroke="${j === 1 ? "#e6c77f" : "#9ebd7a"}" stroke-width="${j === 1 ? 3 : 2}" class="draw" style="--t:${3 + j}s;--d:-${j}s"/>`).join("") +
    repeat(12, (i) => at(60 + i * 80, [52, 128, 190][i % 3] + (i % 2 ? 22 : -22), `<path d="${curl(24, 1.6, i % 2 ? 1 : -1)}" pathLength="100" fill="none" stroke="#e6c77f" stroke-width="2" class="draw" style="--t:${f(2 + R(i) * 2)}s;--d:-${f(R(i, 2) * 3)}s"/><ellipse cx="18" cy="-14" rx="11" ry="4.5" transform="rotate(-35)" fill="#9ebd7a" class="twinkle" style="--t:1.6s;--d:-${f(R(i, 3) * 2)}s"/>`)) },
  { id: "rain", bn: "সোনালি বৃষ্টি", en: "Golden Rain", ground: "#1f1b14", draw: () =>
    repeat(60, (i) => at(R(i) * 1100, -40, `<g class="fall" style="--t:${f(1 + R(i, 2) * 1.2)}s;--d:-${f(R(i, 3) * 2)}s"><path d="M0 0l-10 34" stroke="#f2cf86" stroke-width="${f(1 + R(i, 4) * 1.6)}" stroke-linecap="round" opacity="${(.4 + R(i, 5) * .6).toFixed(2)}"/></g>`)) +
    repeat(8, (i) => at(80 + i * 115, 256, `<ellipse class="ring" rx="34" ry="7" fill="none" stroke="#f2cf86" stroke-width="1.5" style="--d:-${f(R(i, 6) * 3)}s"/>`)) },
  { id: "fireflies", bn: "জোনাকি", en: "Noor Fireflies", ground: "#10201c", draw: () =>
    `<defs><radialGradient id="ff"><stop stop-color="#fff6b8"/><stop offset=".3" stop-color="#f6d36b" stop-opacity=".8"/><stop offset="1" stop-color="#f6d36b" stop-opacity="0"/></radialGradient></defs>` +
    `<path d="M0 230Q240 180 480 222T940 205V270H0Z" fill="#0a1713" opacity=".9"/>` +
    repeat(45, (i) => at(R(i) * 940, R(i, 2) * 260, anim("wander", { x: `${Math.round(R(i, 3) * 160 - 80)}px`, y: `${Math.round(R(i, 4) * 100 - 50)}px`, t: `${f(2.5 + R(i, 5) * 3)}s`, d: `-${f(R(i, 6) * 4)}s` },
      `<circle r="${f(6 + R(i, 7) * 10)}" fill="url(#ff)" class="twinkle" style="--t:${f(.8 + R(i, 8) * 1.5)}s;--d:-${f(R(i, 9) * 2)}s"/>`))) },
  { id: "ocean", bn: "সাগরের ঢেউ", en: "Ocean Tide", ground: "#0f2a3a", draw: () =>
    `<circle cx="800" cy="60" r="34" fill="#f2e3b8" opacity=".85"/>` +
    repeat(10, (i) => at(740 + R(i) * 120, 120 + i * 8, `<rect x="-${f(10 + R(i, 2) * 20)}" width="${f(20 + R(i, 2) * 40)}" height="2" fill="#f2e3b8" class="twinkle" style="--t:.8s;--d:-${f(R(i, 3))}s"/>`)) +
    ([[150, 18, 220, "5s", "#2e7fa0", .5, -1], [175, 14, 160, "3.5s", "#3fa3b0", .55, 1], [205, 12, 120, "2.6s", "#7fd0c8", .5, -1], [235, 10, 90, "2s", "#d9f0e6", .35, 1]] as const).map(([y, amp, p, t, color, op, dir]) =>
      `<g class="slide" style="--dx:${dir * p}px;--t:${t}"><path d="${wavePath(y, amp, p)} V330 H${-2 * p} Z" fill="${color}" opacity="${op}"/></g>`).join("") },
  { id: "sunrise", bn: "মরুভূমির ভোর", en: "Desert Sunrise", ground: "#3a2218", draw: () =>
    `<defs><radialGradient id="sunG"><stop stop-color="#fff1c7"/><stop offset="1" stop-color="#ff9b4a" stop-opacity="0"/></radialGradient></defs>` +
    at(760, 170, `<g class="sun"><g class="spin" style="--t:18s">${repeat(24, (i) => `<path d="M-6-70 0-200 6-70Z" transform="rotate(${i * 15})" fill="#ffd28a" opacity=".35"/>`)}</g><circle r="62" fill="#ffc46e"/><circle r="62" fill="url(#sunG)"/></g>`) +
    [["#8a4a2a", 190, "move"], ["#b0663a", 215, "move slower"], ["#d48a4e", 240, "move"]].map(([color, y, cls]) =>
      `<g class="${cls}"><path d="M-120 ${y}Q120 ${+y - 70} 320 ${+y - 10}T760 ${+y - 20}T1100 ${y}V300H-120Z" fill="${color}" opacity=".9"/></g>`).join("") },
  { id: "honeycomb", bn: "মৌচাক", en: "Honeycomb Pulse", ground: "#2a2210", draw: () => {
    const hex = repeat(6, (i) => { const a = Math.PI / 3 * i + Math.PI / 6; return `${f(Math.cos(a) * 18)},${f(Math.sin(a) * 18)} `; });
    return repeat(330, (i) => {
      const c = i % 30, r = Math.floor(i / 30);
      return at(c * 34.64 + (r % 2 ? 17.32 : 0) - 20, r * 30 - 15, `<polygon points="${hex}" fill="#e7b64b" fill-opacity=".55" stroke="#f6dc94" stroke-opacity=".5" class="twinkle" style="--t:1.2s;--d:-${f((c + r * .6) * .12)}s"/>`);
    });
  } },
  { id: "carpet", bn: "পারস্য গালিচা", en: "Persian Carpet", ground: "#3b1518", draw: () =>
    `<defs><pattern id="b1" width="40" height="34" patternUnits="userSpaceOnUse"><rect width="40" height="34" fill="#6e1d22"/><path d="M20 4 32 17 20 30 8 17z" fill="#e3b866"/><circle cx="20" cy="17" r="4" fill="#2b5f6b"/><path d="M0 17h6M34 17h6" stroke="#e3b866" stroke-width="2"/></pattern>` +
    `<pattern id="field" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 2 58 30 30 58 2 30z" fill="none" stroke="#c96a5e" stroke-opacity=".45"/><circle cx="30" cy="30" r="3" fill="#e3b866" fill-opacity=".6"/></pattern></defs>` +
    `<rect width="940" height="270" fill="url(#field)"/>` +
    `<g class="slide" style="--dx:40px;--t:1.4s"><rect x="-80" y="6" width="1100" height="34" fill="url(#b1)"/></g>` +
    `<g class="slide" style="--dx:-40px;--t:1.4s"><rect x="-80" y="230" width="1100" height="34" fill="url(#b1)"/></g>` +
    at(800, 135, `<g class="bloom"><polygon points="${star(16, 50, 90)}" fill="#2b5f6b" stroke="#e3b866" stroke-width="2"/><polygon points="${star(8, 25, 50)}" fill="#e3b866"/><circle r="12" fill="#6e1d22"/></g>`) },
  { id: "tessera", bn: "মোজাইক ঢেউ", en: "Tessera Wave", ground: "#132a2f", draw: () =>
    repeat(320, (i) => {
      const c = i % 32, r = Math.floor(i / 32);
      return at(c * 30, r * 30 - 10, `<rect x="-12" y="-12" width="24" height="24" rx="3" fill="${(c + r) % 3 ? "#3d9c94" : "#e4c37c"}" fill-opacity=".7" class="flip" style="--d:-${f(c * .07 + r * .11)}s"/>`);
    }) },
  { id: "ink", bn: "ক্যালিগ্রাফি কালি", en: "Calligraphy Ink", ground: "#1f1a17", draw: () =>
    ["M60 200C160 60 300 60 360 150S520 250 620 120", "M520 232C600 180 700 250 780 170S900 60 960 120", "M680 60C760 20 840 40 870 90", "M110 90C200 40 260 120 340 70", "M380 245Q480 200 560 250"].map((d, i) =>
      `<path d="${d}" pathLength="100" fill="none" stroke="#c9a15f" stroke-width="12" stroke-linecap="round" opacity=".55" class="draw" style="--t:${f(2.4 + i * .4)}s;--d:-${f(i * .7)}s"/>` +
      `<path d="${d}" pathLength="100" fill="none" stroke="#ffe2a3" stroke-width="2.5" stroke-linecap="round" class="draw" style="--t:${f(2.4 + i * .4)}s;--d:-${f(i * .7)}s"/>`).join("") +
    repeat(9, (i) => at(120 + i * 95, 40 + R(i) * 190, `<rect x="-6" y="-6" width="12" height="12" transform="rotate(45)" fill="#ffe2a3" class="twinkle" style="--t:1.6s;--d:-${f(R(i, 2) * 2)}s"/>`)) },
  { id: "tawaf", bn: "তাওয়াফ", en: "Tawaf", ground: "#1b2422", draw: () =>
    `<defs>${glow("floor", "#e8dcc0", "#e8dcc0")}</defs>` + light("#e9d39a") +
    at(790, 140, `<ellipse cy="40" rx="290" ry="100" fill="url(#floor)" opacity=".25"/><defs><clipPath id="front"><rect x="-400" y="0" width="800" height="200"/></clipPath></defs>` +
      at(0, 40, orbits.map(orbit).join("")) + kaaba +
      at(0, 40, `<g clip-path="url(#front)">${orbits.map(orbit).join("")}</g>`)) },
  { id: "fireworks", bn: "ঈদের আতশবাজি", en: "Eid Fireworks", ground: "#11182f", draw: () =>
    stars(30, "#fff3d6", 160) +
    repeat(8, (i) => at(140 + i * 100 + R(i) * 40, 45 + R(i, 2) * 105, `<g class="burst" style="--t:${f(2.2 + R(i, 3) * 1.2)}s;--d:-${f(R(i, 4) * 3)}s">${burst(["#f4cf7c", "#f08aa8", "#8fe0c4", "#9fb8ff"][i % 4], 14 + (i % 3) * 4, 34 + R(i, 5) * 30)}</g>`)) +
    `<path d="M0 252H940V270H0Z" fill="#0a0f20"/>` + repeat(5, (i) => at(80 + i * 200, 256, `<g transform="scale(${f(.4 + R(i, 6) * .25)})">${mosque("#0a0f20")}</g>`)) },
];

/** Draws a theme with its ids prefixed, so they never clash with other SVGs on the page. */
export function drawArt(theme: ArtTheme) {
  return theme.draw()
    .replace(/id="([^"]+)"/g, 'id="pa-$1"')
    .replace(/url\(#/g, "url(#pa-")
    .replace(/href="#/g, 'href="#pa-');
}

/** A different theme from `current`, picked at random. */
export function pickArt(current: string) {
  const choices = artThemes.filter(({ id }) => id !== current);
  return choices[Math.floor(Math.random() * choices.length)].id;
}

export const SHUFFLE_EVERY = 30 * 60 * 1000;
