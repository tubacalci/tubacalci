// Draws the pixel Istanbul banner. Its windows are the last six months of GitHub
// contributions, one day per window: the busier the day, the brighter the light.
//
//   GITHUB_TOKEN=... node scripts/banner.mjs <login> <out.svg>
//   node scripts/banner.mjs --levels levels.json <out.svg>   (array of 0-4, oldest first)
import { readFileSync, writeFileSync } from "node:fs";

const PX = 6, COLS = 154, ROWS = 57, DAYS = 182;
const DARK = "#1d1536", CREAM = "#fff3d6";
const LIGHTS = ["#2e2350", "#8a5138", "#c97a35", "#f0a43e", "#ffe08a"];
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

function draw(levels) {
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

  ["#1b1642", "#2a1d57", "#47286b", "#74346f", "#a94a68", "#dc6f5c", "#f5a35c"].forEach((c, i) =>
    out.push(rect(0, i * 6, COLS, i === 6 ? 10 : 6, c)));

  for (let i = 0; i < 48; i++) {
    const x = int(COLS), y = int(16);
    if ((x < 70 && y > 2) || (x > 121 && x < 137)) continue; // keep the name and moon clear
    out.push(rect(x, y, 1, 1, CREAM, ` class="star" style="animation-delay:-${int(60) / 10}s"`));
  }
  // crescent moon
  [[2, 4], [1, 3], [0, 3], [0, 3], [0, 3], [1, 3], [2, 4]].forEach(([x, w], i) =>
    out.push(rect(127 + x, 4 + i, w, 1, "#ffe9b0")));

  for (let x = 0; x < COLS; ) {
    const w = 5 + int(5), h = 5 + int(12);
    out.push(rect(x, 46 - h, w, h, "#54305f"));
    x += w;
  }

  const windows = [];
  for (const [from, to] of [[0, 51], [95, COLS]])
    for (let x = from; to - x >= 5; ) {
      let w = Math.min([7, 9, 11][int(3)], to - x);
      if (to - x - w < 5) w = to - x;
      const h = 11 + 2 * int(8);
      out.push(rect(x, 46 - h, w, h, DARK));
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
  windows.forEach(([x, y], i) => out.push(rect(x, y, 1, 1, LIGHTS[days[i % days.length]])));

  // mosque
  out.push(rect(56, 36, 34, 10, DARK), rect(61, 31, 24, 5, DARK), rect(72.5, 21, 1, 3, DARK));
  for (const [x, w, y] of [[66, 14, 29], [67, 12, 27], [69, 8, 25], [71, 4, 24]]) out.push(rect(x, y, w, 32 - y, DARK));
  for (const [x, y] of [[53, 22], [60, 18], [84, 18], [91, 22]])
    out.push(rect(x, y, 2, 46 - y, DARK), rect(x + 0.5, y - 4, 1, 4, DARK), rect(x - 0.5, y + 6, 3, 1, DARK));
  for (let x = 64; x < 83; x += 4) out.push(rect(x, 39, 1, 3, "#f0a43e"));
  for (let x = 68; x < 79; x += 3) out.push(rect(x, 33, 1, 1, "#f0a43e"));

  // Bosphorus
  out.push(rect(0, 46, COLS, 11, "#241a4a"));
  for (let i = 0; i < 70; i++)
    out.push(rect(int(150), 47 + int(10), 2 + int(4), 0.5, rand() < 0.5 ? "#f0a43e" : "#74346f"));

  // ferry
  const ferry = [
    rect(8, 0, 2, 3, "#dc6f5c"), rect(3, 3, 12, 2, CREAM), rect(1, 5, 18, 2, CREAM), rect(0, 7, 20, 1, "#dc6f5c"),
    ...[3, 6, 9, 12, 15].map((x) => rect(x, 5.5, 1, 1, "#54305f")),
  ].join("");
  out.push(`<g class="ferry"><g transform="translate(0 ${43 * PX})">${ferry}</g></g>`);

  out.push(text("Tuba Çalcı", 36, 24, 6, CREAM), text("Software Engineer", 36, 84, 3, CREAM));

  const W = COLS * PX, H = ROWS * PX;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Tuba Çalcı, Software Engineer" shape-rendering="crispEdges">
<style>
.star{animation:twinkle 6s steps(1) infinite}
.ferry{transform:translateX(108px);animation:sail 120s linear -18s infinite}
@keyframes twinkle{0%,100%{opacity:1}80%{opacity:.25}90%{opacity:1}}
@keyframes sail{from{transform:translateX(-126px)}to{transform:translateX(${W}px)}}
@media (prefers-reduced-motion:reduce){.star,.ferry{animation:none}}
</style>
<clipPath id="r"><rect width="${W}" height="${H}" rx="10"/></clipPath>
<g clip-path="url(#r)">${out.join("")}</g>
</svg>
`;
}

const args = process.argv.slice(2);
const levels = args[0] === "--levels" ? JSON.parse(readFileSync(args[1], "utf8")) : await fetchLevels(args[0]);
writeFileSync(args.at(-1), draw(levels));
