// Draws the pixel Istanbul banner. Its windows are the last six months of GitHub
// contributions, one day per window: the busier the day, the brighter the light.
//
// Writes banner-dark.svg (evening) and banner-light.svg (daytime).
//
//   GITHUB_TOKEN=... node scripts/banner.mjs <login> <outdir>
//   node scripts/banner.mjs --levels levels.json <outdir>   (array of 0-4, oldest first)
import { readFileSync, writeFileSync } from "node:fs";

const PX = 6, COLS = 154, ROWS = 57, DAYS = 182;

// lights: window colours from no contributions to a busy day
const THEMES = {
  dark: {
    sky: ["#1b1642", "#2a1d57", "#47286b", "#74346f", "#a94a68", "#dc6f5c", "#f5a35c"],
    text: "#fff3d6", far: "#54305f", near: "#1d1536", mosque: "#1d1536", mosqueLight: "#f0a43e",
    lights: ["#2e2350", "#8a5138", "#c97a35", "#f0a43e", "#ffe08a"],
    water: "#241a4a", glints: ["#f0a43e", "#74346f"], quay: "#54305f", quayTop: "#7d4a78",
  },
  light: {
    sky: ["#5fb4e8", "#7ac3ec", "#96d1ef", "#b0def1", "#c9e8f0", "#e0f0ea", "#f6f1da"],
    text: "#16324f", far: "#a9c4d2", near: "#c77f5a", mosque: "#6f8299", mosqueLight: "#c9dbe6",
    lights: ["#b06c49", "#dba47c", "#efc795", "#ffe3a8", "#fffbe8"],
    water: "#2f86b5", glints: ["#a5dcf0", "#5aa9d0"], quay: "#9a8f86", quayTop: "#c4b9ae",
  },
};
const CREAM = "#fff3d6", RED = "#dc6f5c";
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

async function fetchLevels(login) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "user-agent": "readme-banner" },
    body: JSON.stringify({
      query: `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{contributionLevel}}}}}}`,
      variables: { login },
    }),
  });
  const body = await res.json();
  const weeks = body.data?.user?.contributionsCollection.contributionCalendar.weeks;
  if (!weeks) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(body.errors ?? body)}`);
  return weeks.flatMap((w) => w.contributionDays.map((d) => LEVEL[d.contributionLevel]));
}

const GLYPHS = {
  T: "11111 00100 00100 00100 00100 00100 00100",
  u: "00000 00000 10001 10001 10001 10011 01101",
  b: "10000 10000 10110 11001 10001 10001 11110",
  a: "00000 00000 01110 00001 01111 10001 01111",
  Ç: "01110 10001 10000 10000 10000 10001 01110 00100 01100",
  l: "01100 00100 00100 00100 00100 00100 01110",
  c: "00000 00000 01110 10000 10000 10001 01110",
  ı: "00000 00000 01100 00100 00100 00100 01110",
  S: "01111 10000 10000 01110 00001 00001 11110",
  o: "00000 00000 01110 10001 10001 10001 01110",
  f: "00110 01001 01000 11100 01000 01000 01000",
  t: "01000 01000 11100 01000 01000 01001 00110",
  w: "00000 00000 10001 10001 10101 10101 01010",
  r: "00000 00000 10110 11001 10000 10000 10000",
  e: "00000 00000 01110 10001 11111 10000 01110",
  E: "11111 10000 10000 11110 10000 10000 11111",
  n: "00000 00000 10110 11001 10001 10001 10001",
  g: "00000 00000 01111 10001 10001 01111 00001 00001 01110",
  i: "00100 00000 01100 00100 00100 00100 01110",
};

function draw(levels, name) {
  const T = THEMES[name], night = name === "dark";
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const int = (n) => Math.floor(rand() * n);
  const rect = (x, y, w, h, fill, attr = "") =>
    `<rect x="${x * PX}" y="${y * PX}" width="${w * PX}" height="${h * PX}" fill="${fill}"${attr}/>`;
  const text = (str, x, y, size, fill) => {
    let d = "";
    [...str].forEach((ch, i) =>
      (GLYPHS[ch] ?? "").split(" ").forEach((row, r) =>
        [...row].forEach((bit, c) => {
          if (bit === "1") d += `M${x + (i * 6 + c) * size} ${y + r * size}h${size}v${size}h-${size}z`;
        })));
    return `<path d="${d}" fill="${fill}"/>`;
  };
  const out = [];

  T.sky.forEach((c, i) =>
    out.push(rect(0, i * 6, COLS, i === 6 ? 10 : 6, c)));

  for (let i = 0; i < 48; i++) {
    const x = int(COLS), y = int(16);
    if ((x < 70 && y > 2) || (x > 121 && x < 137)) continue; // keep the name and moon clear
    const delay = int(60) / 10;
    if (night) out.push(rect(x, y, 1, 1, CREAM, ` class="star" style="animation-delay:-${delay}s"`));
  }
  if (night) {
    // crescent moon
    [[2, 4], [1, 3], [0, 3], [0, 3], [0, 3], [1, 3], [2, 4]].forEach(([x, w], i) =>
      out.push(rect(127 + x, 4 + i, w, 1, "#ffe9b0")));
  } else {
    // sun
    [[2, 4], [1, 6], [0, 8], [0, 8], [0, 8], [0, 8], [1, 6], [2, 4]].forEach(([x, w], i) =>
      out.push(rect(126 + x, 3 + i, w, 1, "#ffd55e")));
    const cloud = (x, y) => [rect(x + 3, y, 6, 1, "#fff"), rect(x + 1, y + 1, 11, 1, "#fff"), rect(x, y + 2, 15, 1, "#fff")].join("");
    out.push(`<g class="cloud">${cloud(74, 6)}${cloud(101, 11)}${cloud(141, 14)}</g>`);
  }

  for (let x = 0; x < COLS; ) {
    const w = 5 + int(5), h = 5 + int(12);
    out.push(rect(x, 46 - h, w, h, T.far));
    x += w;
  }

  const windows = [];
  for (const [from, to] of [[0, 51], [95, COLS]])
    for (let x = from; to - x >= 5; ) {
      let w = Math.min([7, 9, 11][int(3)], to - x);
      if (to - x - w < 5) w = to - x;
      const h = 11 + 2 * int(8);
      out.push(rect(x, 46 - h, w, h, T.near));
      for (let a = x + 1; a < x + w - 1; a += 2)
        for (let b = 47 - h; b < 45; b += 2) windows.push([a, b]);
      x += w;
    }
  // scatter the days over the city, always in the same order
  for (let i = windows.length - 1; i > 0; i--) {
    const j = int(i + 1);
    [windows[i], windows[j]] = [windows[j], windows[i]];
  }
  const days = levels.slice(-DAYS);
  windows.forEach(([x, y], i) => out.push(rect(x, y, 1, 1, T.lights[days[i % days.length]])));

  // mosque
  out.push(rect(56, 36, 34, 10, T.mosque), rect(61, 31, 24, 5, T.mosque), rect(72.5, 21, 1, 3, T.mosque));
  for (const [x, w, y] of [[66, 14, 29], [67, 12, 27], [69, 8, 25], [71, 4, 24]]) out.push(rect(x, y, w, 32 - y, T.mosque));
  for (const [x, y] of [[53, 22], [60, 18], [84, 18], [91, 22]])
    out.push(rect(x, y, 2, 46 - y, T.mosque), rect(x + 0.5, y - 4, 1, 4, T.mosque), rect(x - 0.5, y + 6, 3, 1, T.mosque));
  for (let x = 64; x < 83; x += 4) out.push(rect(x, 39, 1, 3, T.mosqueLight));
  for (let x = 68; x < 79; x += 3) out.push(rect(x, 33, 1, 1, T.mosqueLight));

  // Bosphorus
  out.push(rect(0, 46, COLS, 11, T.water));
  for (let i = 0; i < 70; i++)
    out.push(rect(int(150), 47 + int(10), 2 + int(4), 0.5, T.glints[int(2)]));

  // ferry, with gulls trailing behind it
  const ferry = [
    rect(8, 0, 2, 3, RED), rect(3, 3, 12, 2, CREAM), rect(1, 5, 18, 2, CREAM), rect(0, 7, 20, 1, RED),
    ...[3, 6, 9, 12, 15].map((x) => rect(x, 5.5, 1, 1, "#54305f")),
  ].join("");
  const wings = (dots) => dots.map(([x, y]) => rect(x / 2, y / 2, 0.5, 0.5, "#fff")).join("");
  const gull = (x, y, delay) =>
    `<g transform="translate(${x * PX} ${y * PX})"><g class="flap" style="animation-delay:-${delay}s">${wings([[0, 0], [1, 1], [2, 2], [3, 2], [4, 1], [5, 0]])}</g>` +
    `<g class="flap b" style="animation-delay:-${delay}s">${wings([[0, 3], [1, 2], [2, 2], [3, 2], [4, 2], [5, 3]])}</g></g>`;
  out.push(`<g class="ferry"><g transform="translate(0 ${43 * PX})">${ferry}${gull(-4, -3, 0)}${gull(1, -6, 0.3)}${gull(-9, 0, 0.5)}</g></g>`);

  // cat on the quay
  out.push(rect(129, 55, 25, 2, T.quay), rect(129, 55, 25, 0.5, T.quayTop));
  const CAT = [".o....o.", ".oo..oo.", ".oooooo.", ".okooko.", ".oowwoo.", "..owwo..", ".oowwoo.", ".oowwoo.", ".owoowo."];
  const FUR = { o: "#e8924a", w: CREAM, k: "#2b1a2e" };
  CAT.forEach((row, y) => [...row].forEach((c, x) => FUR[c] && out.push(rect(138 + x, 46 + y, 1, 1, FUR[c]))));
  const tail = (dots) => dots.map(([x, y]) => rect(138 + x, 46 + y, 1, 1, FUR.o)).join("");
  out.push(`<g class="tail">${tail([[7, 8], [8, 8], [9, 7], [9, 6]])}</g><g class="tail b">${tail([[7, 8], [8, 8], [9, 8], [10, 7]])}</g>`);

  out.push(text("Tuba Çalcı", 36, 24, 6, T.text), text("Software Engineer", 36, 84, 3, T.text));

  const W = COLS * PX, H = ROWS * PX;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Tuba Çalcı, Software Engineer" shape-rendering="crispEdges">
<style>
.star{animation:twinkle 6s steps(1) infinite}
.cloud{animation:drift 60s ease-in-out infinite alternate}
.ferry{transform:translateX(160px);animation:sail 120s linear -33s infinite}
.flap{animation:frame .8s steps(1) infinite}
.tail{animation:frame 2.4s steps(1) infinite}
.b{opacity:0;animation-direction:reverse}
@keyframes twinkle{0%,100%{opacity:1}80%{opacity:.25}90%{opacity:1}}
@keyframes frame{0%,100%{opacity:1}50%{opacity:0}}
@keyframes drift{to{transform:translateX(-60px)}}
@keyframes sail{from{transform:translateX(-126px)}to{transform:translateX(${W}px)}}
@media (prefers-reduced-motion:reduce){.star,.cloud,.ferry,.flap,.tail{animation:none}}
</style>
<clipPath id="r"><rect width="${W}" height="${H}" rx="10"/></clipPath>
<g clip-path="url(#r)">${out.join("")}</g>
</svg>
`;
}

const args = process.argv.slice(2);
const levels = args[0] === "--levels" ? JSON.parse(readFileSync(args[1], "utf8")) : await fetchLevels(args[0]);
for (const name of Object.keys(THEMES)) writeFileSync(`${args.at(-1)}/banner-${name}.svg`, draw(levels, name));
