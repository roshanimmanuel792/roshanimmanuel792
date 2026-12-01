import { readFileSync } from "node:fs";

/**
 * Developer RPG character sheet, drawn as a self-contained SVG.
 *
 * Layout follows a JRPG status screen: name plate, portrait frame, stat block,
 * class box, command menu, status effects, gear and a help box. Every number
 * comes from the GitHub data passed in; the flavour (class, gear names, status
 * effects) is Roshan's own.
 */

const ICONS = {
  sword: [
    ".......#",
    "......##",
    ".#...##.",
    "..#.##..",
    "...###..",
    "..##.#..",
    ".##...#.",
    "##......",
  ],
  bolt: [
    "...####.",
    "..###...",
    ".###....",
    ".######.",
    "...###..",
    "..###...",
    ".##.....",
    ".#......",
  ],
  shield: [
    "########",
    "###..###",
    "#......#",
    "###..###",
    "###..###",
    ".##..##.",
    "..####..",
    "...##...",
  ],
  flask: [
    "..####..",
    "...##...",
    "...##...",
    "..####..",
    ".######.",
    "########",
    "########",
    ".######.",
  ],
};

const PALETTES = {
  dark: {
    panel: "#000000",
    edge: "#F2F2F2",
    edgeDim: "#474747",
    tabText: "#0B0B0B",
    label: "#FFFFFF",
    value: "#F2F2F2",
    muted: "#9A9A9A",
    red: "#FFFFFF",
    class: "#FFFFFF",
    frameTop: "#000000",
    frameBottom: "#000000",
    glow: "#FFFFFF",
    glowOpacity: 0.12,
    track: "#070707",
    chipDim: "#1C1C1C",
    chipDimText: "#7A7A7A",
    star: "#FFFFFF",
  },
  light: {
    panel: "#EEE1C8",
    edge: "#1C1612",
    edgeDim: "#9C8466",
    tabText: "#F7F1E6",
    label: "#1E3FAE",
    value: "#1C1612",
    muted: "#6A5646",
    red: "#B52E0E",
    class: "#1E3FAE",
    frameTop: "#F8EDD6",
    frameBottom: "#DDC9A4",
    glow: "#B52E0E",
    glowOpacity: 0.16,
    track: "#D8C4A0",
    chipDim: "#D8C7A6",
    chipDimText: "#7A6650",
    star: "#1C1612",
  },
};

const PORTRAIT = JSON.parse(readFileSync(new URL("./rpg-portrait.json", import.meta.url), "utf8"));
const PHOTO_DARK = `data:image/jpeg;base64,${readFileSync(new URL("./rpg-portrait-dark.jpg", import.meta.url)).toString("base64")}`;

function inkPortrait(x, y, cell, theme) {
  const shade = { 1: theme.dim, 2: theme.muted, 3: theme.ink };
  const runs = { 1: "", 2: "", 3: "" };
  PORTRAIT.levels.forEach((row, r) => {
    let c = 0;
    while (c < row.length) {
      const lvl = Number(row[c]);
      if (!lvl) {
        c++;
        continue;
      }
      let n = 1;
      while (c + n < row.length && row[c + n] === row[c]) n++;
      runs[lvl] += `M${(x + c * cell).toFixed(1)} ${(y + r * cell).toFixed(1)}h${(n * cell).toFixed(1)}v${cell}h${(-n * cell).toFixed(1)}z`;
      c += n;
    }
  });
  return [1, 2, 3]
    .filter((lvl) => runs[lvl])
    .map((lvl) => `<path d="${runs[lvl]}" fill="${shade[lvl]}" shape-rendering="crispEdges"/>`)
    .join("");
}

const DARK_ACCENTS = {
  screen: "#0A0A0A",
  ink: "#F2F2F2",
  muted: "#9A9A9A",
  dim: "#6E6E6E",
  amber: "#FFFFFF",
  rim: "#FFFFFF",
  rimOpacity: 0.3,
  bezelTop: "#1E1E1E",
  bezel: "#0E0E0E",
  bezelBot: "#050505",
  lamp: ["#FFFFFF", "#BFBFBF", "#7A7A7A"],
  power: [
    ["#FFFFFF", "#0A0A0A"],
    ["#D9D9D9", "#0A0A0A"],
    ["#1C1C1C", "#F2F2F2"],
    ["#BFBFBF", "#0A0A0A"],
    ["#2E2E2E", "#F2F2F2"],
    ["#8C8C8C", "#0A0A0A"],
  ],
};

export function rpgSvg({ data, theme: base, kit }) {
  const theme = base.id === "dark" ? { ...base, ...DARK_ACCENTS } : base;
  const { PROFILE, cardOpen, cardClose, powerline, esc, FONT_ATTR, group, langAlias } = kit;
  const P = PALETTES[theme.id];
  const [barXp, barSp, barHp] = [theme.lamp[0], theme.lamp[1], theme.lamp[2]];

  const xp =
    data.commits * 10 +
    data.prs * 30 +
    data.issues * 15 +
    data.reviews * 20 +
    data.stars * 50 +
    data.repos * 10 +
    data.followers * 20;
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const xpFloor = 50 * (level - 1) ** 2;
  const xpCeil = 50 * level ** 2;
  const xpFrac = (xp - xpFloor) / (xpCeil - xpFloor);
  const hpMax = Math.max(100, Math.ceil(data.yearContrib / 100) * 100);
  const spMax = 365;

  const W = 1000;
  const H = 660;
  const uid = `rpg-${theme.id}`;
  const cellPx = 3;

  const css = [
    `.bar{transform-box:fill-box;transform-origin:0 50%;animation:fill 1.8s cubic-bezier(.2,.8,.2,1) both}`,
    `@keyframes fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}`,
    `.bob{animation:bob 3.4s ease-in-out infinite}`,
    `@keyframes bob{50%{transform:translateY(-3px)}}`,
    `.nudgeL{animation:nudgeL 1s ease-in-out infinite}`,
    `.nudgeR{animation:nudgeR 1s ease-in-out infinite}`,
    `@keyframes nudgeL{50%{transform:translateX(4px)}}`,
    `@keyframes nudgeR{50%{transform:translateX(-4px)}}`,
    `.tw{animation:tw 2.6s steps(1,end) infinite}`,
    `@keyframes tw{0%{opacity:.15}50%{opacity:.95}100%{opacity:.15}}`,
    `.pick{animation:pick 1.6s ease-in-out infinite}`,
    `@keyframes pick{50%{opacity:.62}}`,
    `@media (prefers-reduced-motion:reduce){.bar,.bob,.nudgeL,.nudgeR,.tw,.pick{animation:none!important}}`,
  ].join("");

  const defs = `
  <linearGradient id="${uid}-frame" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${P.frameTop}"/>
    <stop offset="1" stop-color="${P.frameBottom}"/>
  </linearGradient>
  <radialGradient id="${uid}-glow" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="${P.glow}" stop-opacity="${P.glowOpacity}"/>
    <stop offset="1" stop-color="${P.glow}" stop-opacity="0"/>
  </radialGradient>`;

  const opened = cardOpen({
    w: W,
    h: H,
    theme,
    uid,
    title: "character.sheet",
    desc: `${PROFILE.name}'s developer RPG character sheet. Level ${level} creative web developer. Stats are drawn from GitHub: ${data.commits} commits, ${data.repos} repos, ${data.streakBest} day best streak.`,
    aside: `${PROFILE.login}  ·  class: web / game / ai`,
    spin: false,
    extraCss: css,
    extraDefs: defs,
  });
  const { screen } = opened;

  const text = (x, y, str, { fs = 18, fill = P.value, anchor = "start", weight = "normal", spacing = 0 } = {}) =>
    `<text x="${x}" y="${y}" fill="${fill}" font-family="${FONT_ATTR}" font-size="${fs}" font-weight="${weight}" text-anchor="${anchor}"${spacing ? ` letter-spacing="${spacing}"` : ""} xml:space="preserve">${esc(str)}</text>`;

  const panel = (x, y, w, h, label) => {
    let out = `<g shape-rendering="crispEdges">`;
    out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${P.panel}"/>`;
    out += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" fill="none" stroke="${P.edge}" stroke-width="2"/>`;
    out += `<rect x="${x + 5.5}" y="${y + 5.5}" width="${w - 11}" height="${h - 11}" fill="none" stroke="${P.edgeDim}" stroke-width="1"/>`;
    for (const [cx, cy] of [
      [x, y],
      [x + w - 6, y],
      [x, y + h - 6],
      [x + w - 6, y + h - 6],
    ]) {
      out += `<rect x="${cx}" y="${cy}" width="6" height="6" fill="${P.edge}"/>`;
    }
    if (label) {
      const tw = label.length * 8 + 18;
      out += `<rect x="${x + 16}" y="${y - 8}" width="${tw}" height="17" fill="${P.edge}"/>`;
    }
    out += `</g>`;
    if (label) {
      out += text(x + 16 + 9, y + 5, label, { fs: 11.5, fill: P.tabText, weight: "bold", spacing: 1 });
    }
    return out;
  };

  const icon = (name, x, y, color, scale = 3) => {
    const rows = ICONS[name];
    let out = `<g shape-rendering="crispEdges" fill="${color}">`;
    rows.forEach((row, ry) => {
      let c = 0;
      while (c < row.length) {
        if (row[c] !== "#") {
          c++;
          continue;
        }
        let n = 1;
        while (c + n < row.length && row[c + n] === "#") n++;
        out += `<rect x="${x + c * scale}" y="${y + ry * scale}" width="${n * scale}" height="${scale}"/>`;
        c += n;
      }
    });
    return `${out}</g>`;
  };

  const bar = (x, y, w, frac, color, delay) =>
    `<rect x="${x}" y="${y}" width="${w}" height="8" fill="${P.track}" stroke="${P.edgeDim}" stroke-width="1"/>` +
    `<rect class="bar" style="animation-delay:${delay}s" x="${x + 1}" y="${y + 1}" width="${((w - 2) * Math.min(1, Math.max(0.02, frac))).toFixed(1)}" height="6" fill="${color}"/>`;

  const ox = screen.x + 14;
  const oy = screen.y + 12;
  const leftW = 320;
  const rx = ox + leftW + 16;
  const rw = 944 - leftW - 16;

  let body = "";

  body += panel(ox, oy, leftW, 46, "NAME");
  body += text(ox + leftW / 2, oy + 31, "ROSHAN IMMANUEL", { fs: 21, anchor: "middle", weight: "bold", spacing: 1 });

  const fy = oy + 54;
  const fh = 536 - 54;
  body += panel(ox, fy, leftW, fh);
  body += `<rect x="${ox + 7}" y="${fy + 7}" width="${leftW - 14}" height="${fh - 14}" fill="url(#${uid}-frame)"/>`;
  body += `<ellipse cx="${ox + leftW / 2}" cy="${fy + 150}" rx="190" ry="170" fill="url(#${uid}-glow)"/>`;
  const stars = [
    [24, 30, 0],
    [286, 52, 0.7],
    [40, 120, 1.4],
    [292, 170, 0.3],
    [30, 250, 1.1],
    [290, 300, 1.9],
    [60, 60, 2.2],
    [262, 110, 0.9],
  ];
  for (const [sx, sy, d] of stars) {
    body += `<rect class="tw" style="animation-delay:${d}s" x="${ox + sx}" y="${fy + sy}" width="3" height="3" fill="${P.star}" opacity="0.2"/>`;
  }
  const portrait =
    base.id === "dark"
      ? `<image x="${ox + 12}" y="${fy + 12}" width="${leftW - 24}" height="${fh - 24}" preserveAspectRatio="xMidYMin meet" href="${PHOTO_DARK}"/>`
      : inkPortrait(ox + (leftW - PORTRAIT.w * cellPx) / 2, fy + 12, cellPx, theme);
  body += `<g class="bob">${portrait}</g>`;

  const hx = ox - 6;
  const hy = fy + fh - 66;
  body += panel(hx, hy, 296, 58);
  body += text(hx + 16, hy + 25, "WEB", { fs: 12, fill: P.label, weight: "bold" });
  body += text(hx + 58, hy + 25, PROFILE.portfolioLabel, { fs: 12.5 });
  body += text(hx + 16, hy + 44, "MAIL", { fs: 12, fill: P.label, weight: "bold" });
  body += text(hx + 58, hy + 44, PROFILE.email, { fs: 12.5 });

  const sw = 330;
  const sh = 300;
  body += panel(rx, oy, sw, sh);
  const rowsAt = (i) => oy + 44 + i * 31;
  const statRows = [
    { k: "Level", v: String(level), bar: xpFrac, color: barXp, cap: "" },
    { k: "HP", v: `${data.yearContrib}/${hpMax}`, bar: data.yearContrib / hpMax, color: barHp },
    { k: "SP", v: `${data.activeDays}/${spMax}`, bar: data.activeDays / spMax, color: barSp },
    { k: "STR", v: group(data.commits), cap: "commits" },
    { k: "RES", v: String(data.streakBest), cap: "day best streak" },
    { k: "SPR", v: String(data.repos), cap: "repos shipped" },
    { k: "DEX", v: String(data.languages.length), cap: "languages" },
    { k: "LUK", v: String(data.stars), cap: "stars earned" },
  ];
  statRows.forEach((row, i) => {
    const y = rowsAt(i);
    body += text(rx + 22, y, row.k, { fs: 20, fill: P.label });
    body += text(rx + 100, y, row.v, { fs: 20 });
    if (row.bar !== undefined) {
      body += bar(rx + 206, y - 12, sw - 206 - 20, row.bar, row.color, 0.15 * i);
    } else {
      body += text(rx + 206, y - 1, row.cap, { fs: 12.5, fill: P.muted });
    }
  });
  body += text(rx + 22, oy + sh - 14, `exp ${group(xp)} / ${group(xpCeil)}`, { fs: 11.5, fill: P.muted });

  const cx = rx + sw + 10;
  const cw = rw - sw - 10;
  body += panel(cx, oy, cw, 62, "CLASS");
  body += text(cx + cw / 2, oy + 40, "WEB · GAME · AI", { fs: 20, fill: P.class, anchor: "middle", weight: "bold" });

  const my = oy + 72;
  const mh = sh - 72;
  body += panel(cx, my, cw, mh, "COMMAND");
  const menu = [
    { label: "Commit", icon: "sword" },
    { label: "Skills", icon: "bolt", picked: true },
    { label: "Debug", icon: "shield" },
    { label: "Loot", icon: "flask" },
  ];
  menu.forEach((item, i) => {
    const y = my + 52 + i * 44;
    const color = item.picked ? P.red : P.value;
    body += `<g${item.picked ? ' class="pick"' : ""}>`;
    body += icon(item.icon, cx + 34, y - 20, color);
    body += text(cx + 74, y, item.label, { fs: 24, fill: color, weight: item.picked ? "bold" : "normal" });
    body += `</g>`;
    if (item.picked) {
      body += `<polygon class="nudgeL" points="${cx + 10},${y - 18} ${cx + 22},${y - 9} ${cx + 10},${y}" fill="${P.red}"/>`;
      body += `<polygon class="nudgeR" points="${cx + cw - 10},${y - 18} ${cx + cw - 22},${y - 9} ${cx + cw - 10},${y}" fill="${P.red}"/>`;
    }
  });

  const stY = oy + 310;
  body += panel(rx, stY, rw, 88, "STATES");
  const chip = (x, y, label, lit, color) => {
    const w = label.length * 7.6 + 14;
    const fill = lit ? color : P.chipDim;
    const ink = lit ? (theme.id === "dark" ? "#14110E" : "#FFF8F3") : P.chipDimText;
    return {
      w,
      svg:
        `<rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="20" fill="${fill}" shape-rendering="crispEdges"/>` +
        text((x + w / 2).toFixed(1), y + 14.5, label, { fs: 11.5, fill: ink, anchor: "middle", weight: "bold" }),
    };
  };
  const langs = data.languages.slice(0, 7);
  const totalBytes = data.languages.reduce((s, l) => s + l.bytes, 0) || 1;
  let cxp = rx + 22;
  const lit = [theme.lamp[1], theme.lamp[2], theme.lamp[0]];
  langs.forEach((l, i) => {
    const c = chip(cxp, stY + 22, langAlias(l.name).toUpperCase(), i < 3, lit[i % 3]);
    body += c.svg;
    cxp += c.w + 6;
  });
  cxp = rx + 22;
  [
    ["FOCUS +", true, theme.lamp[2]],
    ["SHIP-IT +", true, theme.lamp[1]],
    ["CURIOUS +", true, theme.lamp[0]],
    ["NO-BUGS -", false, P.chipDim],
  ].forEach(([label, on, color]) => {
    const c = chip(cxp, stY + 50, label, on, color);
    body += c.svg;
    cxp += c.w + 6;
  });

  const gY = oy + 408;
  body += panel(rx, gY, rw, 128, "GEAR");
  const top = data.languages[0];
  const second = data.languages[1];
  const pct = (l) => (l ? `${Math.round((100 * l.bytes) / totalBytes)}% of code` : "");
  const gear = [
    ["Weapon", "Agentic Systems", "Lv.MAX"],
    ["Off-hand", "GitHub Actions", "auto-run"],
    ["Armor", `${top ? top.name : "Vanilla"} Plate`, pct(top)],
    ["Boots", second ? `${second.name} Sprinters` : "Boots of Vercel", pct(second)],
  ];
  gear.forEach(([k, v, cap], i) => {
    const y = gY + 38 + i * 24;
    body += text(rx + 22, y, k, { fs: 17, fill: P.label });
    body += text(rx + 150, y, v, { fs: 17 });
    if (cap) body += text(rx + rw - 22, y, cap, { fs: 12.5, fill: P.muted, anchor: "end" });
  });

  const bar2 = powerline(
    theme,
    [
      { text: "character.sheet" },
      { text: `Lv.${level}` },
      { text: `${group(data.commits)} commits` },
      { text: `${data.repos} repos` },
      { text: `${data.streakBest}d best streak` },
      { text: data.drawn },
    ],
    14,
    H - 40,
    W - 28,
    30,
  );

  return {
    svg: `${opened.svg}${body}${cardClose(theme, uid, screen)}${bar2}</svg>\n`,
    w: W,
    h: H,
    level,
  };
}
