#!/usr/bin/env node
/**
 * Phosphor profile cards for roshanimmanuel792.
 *
 * GitHub renders README images through Camo, strips scripts, and will not
 * fetch anything from inside an SVG. These cards are self-contained: system
 * monospace, inline CSS, no external URLs. The heart is drawn once per
 * frame and stepped with @keyframes (negative delays, so the loop is already
 * turning when the image loads). prefers-reduced-motion holds the hero frame.
 * The whoami portrait is a baked pixel cutout (scripts/portrait.json): Roshan
 * only, no backdrop.
 *
 *   GITHUB_TOKEN=... node scripts/generate.mjs
 *
 * Stats come from the GitHub API. The identity lines are the ones in the
 * profile README (name, craft, India, portfolio, LinkedIn, email).
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rpgSvg } from "./rpg.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const USER = process.env.GITHUB_USER || "roshanimmanuel792";

const PROFILE = {
  name: "Roshan Immanuel",
  login: USER,
  craft: "Creative and Adaptive Developer",
  builds: [
    "Agentic Systems, Agent Harness,",
    "Interactive Web Experiences & AI projects",
  ],
  location: "India",
  portfolio: "https://roshanimmanuel.vercel.app",
  portfolioLabel: "roshanimmanuel.vercel.app",
  linkedin: "https://www.linkedin.com/in/roshan-immanuel-e-1b1aa4353",
  linkedinLabel: "in/roshan-immanuel-e-1b1aa4353",
  email: "roshanimmanuel10@gmail.com",
  quote: "The best way to predict the future is to invent it.",
  quoteBy: "Alan Kay",
  tagline: "always experimenting  ·  always learning  ·  always building",
};

/** Bioluminescent amber / acid chartreuse / ultraviolet on obsidian,
 *  and the same instrument printed in vermilion + cobalt on warm paper. */
const THEMES = {
  dark: {
    id: "dark",
    invertShade: false,
    bezelTop: "#2C261E",
    bezel: "#14110E",
    bezelBot: "#0B0A09",
    rim: "#FFB03A",
    rimOpacity: 0.55,
    screen: "#0C0A10",
    ink: "#F6EADF",
    muted: "#C6B39A",
    dim: "#8A7968",
    amber: "#FFB03A",
    chartreuse: "#D6FF3C",
    ultraviolet: "#B79BFF",
    lamp: ["#B79BFF", "#FFB03A", "#D6FF3C"],
    scanOpacity: 0.15,
    grainOpacity: 0,
    vignette: 0.55,
    legend: ["#7C68AE", "#A57CFF", "#FFB03A", "#D6FF3C", "#F7FFD0"],
    power: [
      ["#5C46C8", "#F6EADF"],
      ["#FFB03A", "#1A1208"],
      ["#1C1726", "#F6EADF"],
      ["#D6FF3C", "#16180C"],
      ["#2A231C", "#FFB03A"],
      ["#3C2C68", "#F6EADF"],
    ],
  },
  light: {
    id: "light",
    invertShade: true,
    bezelTop: "#F8F2E7",
    bezel: "#E8D5BE",
    bezelBot: "#DCC7AE",
    rim: "#1E3FAE",
    rimOpacity: 0.7,
    screen: "#F7F1E6",
    ink: "#1C1612",
    muted: "#5E4C3E",
    dim: "#8C7764",
    amber: "#B52E0E",
    chartreuse: "#1E3FAE",
    ultraviolet: "#1E3FAE",
    lamp: ["#1E3FAE", "#B52E0E", "#5C6B16"],
    scanOpacity: 0.045,
    grainOpacity: 0.09,
    vignette: 0.16,
    legend: ["#6A5344", "#C45A32", "#B52E0E", "#1E3FAE", "#1A140F"],
    power: [
      ["#1E3FAE", "#F7F1E6"],
      ["#B52E0E", "#FFF8F3"],
      ["#1C1612", "#F7F1E6"],
      ["#E7D3B4", "#1C1612"],
      ["#8E2810", "#FFF8F3"],
      ["#16348C", "#F7F1E6"],
    ],
  },
};

const SHADES = ["░", "▒", "▓", "█"];
const FONT =
  '"DejaVu Sans Mono","JetBrains Mono","Cascadia Mono","SFMono-Regular",ui-monospace,Menlo,Consolas,"Liberation Mono",monospace';
const FONT_ATTR = FONT.replaceAll('"', "&quot;");

const SHAPE = {
  cols: 64,
  rows: 36,
  frames: 20,
  duration: 8,
  elev: 0.04,
  angle0: 0,
  sway: 0.9,
  cam: 4.6,
  focal: 46,
  aspect: 0.55,
};

const PORTRAIT = JSON.parse(readFileSync(new URL("./portrait.json", import.meta.url), "utf8"));

const LEVEL_NAME = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = (a) => {
  const l = Math.hypot(...a) || 1;
  return mul(a, 1 / l);
};
const rotX = (p, a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};
const rotY = (p, a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};

const LIGHT = norm([0.45, 0.7, -1]);

function group(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function prettyDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${String(d).padStart(2, "0")} ${months[m - 1]} ${y}`;
}

function stamp(date) {
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

/** 2D heart (x²+y²−1)³ − x²y³, pushed out into a rounded 3D volume. */
function heart2d(x, y) {
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y;
}

function buildMesh(levels) {
  const nx = 96;
  const ny = 80;
  const zScale = 0.42;
  let hmin = 0;
  const samples = [];
  for (let iy = 0; iy < ny; iy++) {
    const y = 1.35 - (iy / (ny - 1)) * 2.7;
    for (let ix = 0; ix < nx; ix++) {
      const x = -1.55 + (ix / (nx - 1)) * 3.1;
      const h = heart2d(x, y);
      if (h < 0) {
        if (h < hmin) hmin = h;
        samples.push({ x, y, h, iy });
      }
    }
  }
  const pts = [];
  const e = 1e-3;
  for (const s of samples) {
    const { x, y, h, iy } = s;
    const depth = zScale * Math.sqrt(h / hmin);
    const li = Math.min(levels.length - 1, Math.floor((iy / ny) * levels.length));
    const level = levels[li] ?? 0;
    const gx = (heart2d(x + e, y) - h) / e;
    const gy = (heart2d(x, y + e) - h) / e;
    for (const sign of [1, -1]) {
      const p = [x, y, sign * depth];
      const gz = (-2 * hmin * sign * depth) / (zScale * zScale);
      let n = norm([gx, gy, gz]);
      if (dot(n, [0, 0, sign]) < 0) n = mul(n, -1);
      pts.push({ p, n, level });
    }
  }
  return pts;
}

function emptyGrid(cols, rows) {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => null));
}

function closeGaps(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  let g = grid;
  for (let pass = 0; pass < 2; pass++) {
    const next = g.map((row) => row.slice());
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        if (g[y][x]) continue;
        const ns = [];
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const c = g[y + dy][x + dx];
            if (c) ns.push(c);
          }
        }
        if (ns.length >= 6) {
          ns.sort((a, b) => a.z - b.z);
          next[y][x] = { ...ns[0] };
        }
      }
    }
    g = next;
  }
  return g;
}

function projectFrame(mesh, angle, cols, rows, focal) {
  const { elev, cam, aspect } = SHAPE;
  const grid = emptyGrid(cols, rows);
  let oob = 0;
  let hit = 0;
  for (const s of mesh) {
    let p = rotX(s.p, elev);
    let n = rotX(s.n, elev);
    p = rotY(p, angle);
    n = rotY(n, angle);
    // Camera sits on -Z. Drop faces pointing away from it.
    if (dot(n, [0, 0, -1]) < 0.02) continue;
    const z = p[2] + cam;
    const x = (p[0] / z) * focal / aspect + cols / 2;
    const y = -(p[1] / z) * focal + rows / 2;
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= cols || iy >= rows) {
      oob++;
      continue;
    }
    hit++;
    const lum = Math.pow(0.12 + 0.88 * Math.max(0, dot(n, LIGHT)), 0.65);
    const prev = grid[iy][ix];
    if (!prev || z < prev.z) grid[iy][ix] = { z, lum, level: s.level };
  }
  return { grid: closeGaps(grid), oob, hit };
}

function projectFrames(levels) {
  const mesh = buildMesh(levels);
  const frames = [];
  let worst = 0;
  for (let i = 0; i < SHAPE.frames; i++) {
    const angle = SHAPE.angle0 + Math.sin((i / SHAPE.frames) * Math.PI * 2) * SHAPE.sway;
    const frame = projectFrame(mesh, angle, SHAPE.cols, SHAPE.rows, SHAPE.focal);
    worst = Math.max(worst, frame.oob);
    frames.push(frame.grid);
  }
  if (worst > mesh.length * 0.02) {
    console.warn(`heart clipped ${worst} samples; reduce SHAPE.focal if the PNG shows a cut-off edge`);
  }
  return frames;
}

function portraitRects(x, y, cell) {
  const { w, h, palette, idx } = PORTRAIT;
  let out = "";
  for (let row = 0; row < h; row++) {
    let c = 0;
    while (c < w) {
      const color = idx[row * w + c];
      let n = 1;
      while (c + n < w && idx[row * w + c + n] === color) n++;
      if (color >= 0) {
        out += `<rect x="${(x + c * cell).toFixed(1)}" y="${(y + row * cell).toFixed(1)}" width="${(n * cell).toFixed(1)}" height="${cell}" fill="${palette[color]}"/>`;
      }
      c += n;
    }
  }
  return out;
}

function clipMsg(msg, room) {
  if (msg.length <= room) return msg;
  let cut = msg.slice(0, room - 3);
  const space = cut.lastIndexOf(" ");
  if (space >= Math.floor(room * 0.55)) cut = cut.slice(0, space);
  return `${cut.replace(/[.,:;/-]+$/, "")}...`;
}

function shadeChar(lum, invert) {
  let i = Math.round(clamp(lum, 0, 1) * 3);
  if (invert) i = 3 - i;
  return SHADES[i];
}

function gridTexts(grid, { x, y, fs, palette, invert }) {
  const rows = grid.length;
  const x0 = Number(x);
  const y0 = Number(y);
  let out = "";
  for (let r = 0; r < rows; r++) {
    let inner = "";
    let run = null;
    const flush = () => {
      if (!run) return;
      inner += run.fill ? `<tspan fill="${run.fill}">${run.t}</tspan>` : run.t;
      run = null;
    };
    let end = grid[r].length;
    while (end > 0 && !grid[r][end - 1]) end--;
    for (let c = 0; c < end; c++) {
      const cell = grid[r][c];
      const ch = cell ? shadeChar(cell.lum, invert) : " ";
      const fill = cell ? palette[cell.level] : null;
      if (run && run.fill === fill) run.t += ch;
      else {
        flush();
        run = { t: ch, fill };
      }
    }
    flush();
    if (!inner) inner = " ";
    out += `<text x="${x0.toFixed(1)}" y="${(y0 + r * fs).toFixed(1)}" xml:space="preserve" font-family="${FONT_ATTR}" font-size="${fs}">${inner}</text>`;
  }
  return out;
}

function spinCSS(frames, dur) {
  const step = dur / frames;
  let css = `.f{animation:ph ${dur}s linear infinite}\n`;
  for (let i = 0; i < frames; i++) {
    const delay = -(i * step);
    css += `.f${i}{animation-delay:${delay.toFixed(3)}s}\n`;
  }
  css += `@keyframes ph{0%{opacity:1}4%{opacity:1}8%{opacity:.4}12%{opacity:0}100%{opacity:0}}\n`;
  css += `@media (prefers-reduced-motion:reduce){.f,.blink,.sheen{animation:none!important}.sheen{display:none}}\n`;
  css += `.blink{animation:blink 1.1s steps(1,end) infinite}\n`;
  css += `@keyframes blink{50%{opacity:0}}\n`;
  css += `.sheen{animation:sweep 9s linear infinite}\n`;
  css += `@keyframes sweep{from{transform:translateY(-48px)}to{transform:translateY(560px)}}\n`;
  return css;
}

function cardOpen({ w, h, theme, uid, title, desc, aside, spin, extraCss = "", extraDefs = "" }) {
  const screen = { x: 14, y: 50, w: w - 28, h: h - 50 - 50 };
  const css = [
    `text{font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0}`,
    spin ? spinCSS(SHAPE.frames, SHAPE.duration) : "",
    extraCss,
    `.blink{animation:blink 1.1s steps(1,end) infinite}`,
    `@keyframes blink{50%{opacity:0}}`,
    `.sheen{animation:sweep 9s linear infinite}`,
    `@keyframes sweep{from{transform:translateY(-48px)}to{transform:translateY(560px)}}`,
    `@media (prefers-reduced-motion:reduce){.f,.blink,.sheen{animation:none!important}.sheen{display:none}}`,
  ].join("");
  const lamps = theme.lamp
    .map((color, i) => {
      const cx = 28 + i * 18;
      return `<circle cx="${cx}" cy="28" r="7" fill="${color}" opacity="0.22"/><circle cx="${cx}" cy="28" r="4" fill="${color}"/>`;
    })
    .join("");
  const grain =
    theme.grainOpacity > 0
      ? `<pattern id="${uid}-grain" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.7" fill="${theme.ink}" opacity="${theme.grainOpacity}"/></pattern>`
      : "";
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${esc(title)}</title>
<desc>${esc(desc)}</desc>
<defs>
  <linearGradient id="${uid}-bezel" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${theme.bezelTop}"/>
    <stop offset="0.12" stop-color="${theme.bezel}"/>
    <stop offset="1" stop-color="${theme.bezelBot}"/>
  </linearGradient>
  <radialGradient id="${uid}-vig" cx="50%" cy="42%" r="72%">
    <stop offset="62%" stop-color="${theme.id === "dark" ? "#000" : "#6A4A32"}" stop-opacity="0"/>
    <stop offset="100%" stop-color="${theme.id === "dark" ? "#000" : "#6A4A32"}" stop-opacity="${theme.vignette}"/>
  </radialGradient>
  <linearGradient id="${uid}-sheen" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${theme.amber}" stop-opacity="0"/>
    <stop offset="0.5" stop-color="${theme.amber}" stop-opacity="${theme.id === "dark" ? 0.09 : 0.05}"/>
    <stop offset="1" stop-color="${theme.amber}" stop-opacity="0"/>
  </linearGradient>
  <pattern id="${uid}-scan" width="3" height="3" patternUnits="userSpaceOnUse">
    <rect width="3" height="1" fill="${theme.id === "dark" ? "#000" : theme.ink}" opacity="${theme.scanOpacity}"/>
  </pattern>
  ${grain}
  ${extraDefs}
  <clipPath id="${uid}-clip"><rect x="${screen.x}" y="${screen.y}" width="${screen.w}" height="${screen.h}" rx="10"/></clipPath>
  <style><![CDATA[${css}]]></style>
</defs>
<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="26" fill="url(#${uid}-bezel)" stroke="${theme.rim}" stroke-opacity="${theme.rimOpacity}" stroke-width="1.5"/>
${lamps}
<text x="86" y="33" fill="${theme.ink}" font-family="${FONT_ATTR}" font-size="15">${esc(title)}</text>
<text x="${w - 26}" y="33" fill="${theme.muted}" font-family="${FONT_ATTR}" font-size="13" text-anchor="end">${esc(aside)}</text>
<line x1="20" y1="46" x2="${w - 20}" y2="46" stroke="${theme.dim}" stroke-opacity="0.45"/>
<g clip-path="url(#${uid}-clip)">
  <rect x="${screen.x}" y="${screen.y}" width="${screen.w}" height="${screen.h}" fill="${theme.screen}"/>
`;
  return { svg, screen };
}

function cardClose(theme, uid, screen) {
  const grain = theme.grainOpacity > 0 ? `<rect x="${screen.x}" y="${screen.y}" width="${screen.w}" height="${screen.h}" fill="url(#${uid}-grain)"/>` : "";
  return `${grain}
  <rect x="${screen.x}" y="${screen.y}" width="${screen.w}" height="${screen.h}" fill="url(#${uid}-scan)"/>
  <rect x="${screen.x}" y="${screen.y}" width="${screen.w}" height="${screen.h}" fill="url(#${uid}-vig)"/>
  <rect class="sheen" x="${screen.x}" y="${screen.y - 40}" width="${screen.w}" height="28" fill="url(#${uid}-sheen)"/>
</g>`;
}

function powerline(theme, segments, x, y, w, h) {
  const chev = Math.round(h * 0.62);
  const charW = 8;
  const textW = segments.map((s) => s.text.length * charW + 26);
  const sumText = textW.reduce((a, b) => a + b, 0);
  const target = w + (segments.length - 1) * chev;
  const widths = textW.map((tw) => (tw / sumText) * target);
  let cursor = x;
  let d = "";
  const labels = [];
  segments.forEach((seg, i) => {
    const sw = widths[i];
    const left = i > 0;
    const right = i < segments.length - 1;
    const x0 = cursor;
    const x1 = cursor + sw;
    const mid = y + h / 2;
    const [bg, fg] = theme.power[i % theme.power.length];
    let path = `M${x0.toFixed(1)} ${y}`;
    if (right) path += ` H${(x1 - chev).toFixed(1)} L${x1.toFixed(1)} ${mid} L${(x1 - chev).toFixed(1)} ${y + h}`;
    else path += ` H${x1.toFixed(1)} V${y + h}`;
    if (left) path += ` H${(x0 + chev).toFixed(1)} L${x0.toFixed(1)} ${mid} Z`;
    else path += ` H${x0.toFixed(1)} Z`;
    d += `<path d="${path}" fill="${bg}"/>`;
    const safeL = x0 + (left ? chev * 0.72 : 10);
    const safeR = right ? x1 - chev - 6 : x1 - 10;
    const cx = (safeL + safeR) / 2;
    labels.push(
      `<text x="${cx.toFixed(1)}" y="${(y + h / 2 + 4.5).toFixed(1)}" fill="${fg}" font-family="${FONT_ATTR}" font-size="13" text-anchor="middle">${esc(seg.text)}</text>`,
    );
    cursor += sw - (right ? chev : 0);
  });
  return d + labels.join("");
}

function partsText(parts, x, y, fs) {
  let inner = "";
  for (const p of parts) {
    if (!p.text) continue;
    inner += `<tspan fill="${p.fill}">${esc(p.text)}</tspan>`;
  }
  return `<text x="${x}" y="${y}" xml:space="preserve" font-family="${FONT_ATTR}" font-size="${fs}">${inner}</text>`;
}

function langAlias(name) {
  const map = {
    TypeScript: "TS",
    JavaScript: "JS",
    Python: "PY",
    HTML: "HTML",
    CSS: "CSS",
    Java: "Java",
    "C++": "C++",
    C: "C",
    Shell: "Sh",
    "Jupyter Notebook": "IPYNB",
  };
  return map[name] || name.slice(0, 6);
}

function whoamiSvg(data, theme) {
  const fs = 16;
  const lineH = 22;
  const cell = 5;
  const rows = [];
  const uv = theme.ultraviolet;
  const ink = theme.ink;
  const push = (parts) => rows.push(parts);
  push([
    { text: "roshan@india", fill: theme.amber },
    { text: ":~$ ", fill: theme.muted },
    { text: "whoami", fill: theme.chartreuse },
  ]);
  push([{ text: " ", fill: ink }]);
  const kv = (label, value, fill = ink) => push([{ text: label.padEnd(8), fill: uv }, { text: value, fill }]);
  kv("name", PROFILE.name);
  kv("craft", PROFILE.craft);
  kv("builds", PROFILE.builds[0]);
  kv("", PROFILE.builds[1]);
  kv("base", PROFILE.location);
  kv("site", PROFILE.portfolioLabel);
  kv("in", PROFILE.linkedinLabel);
  kv("mail", PROFILE.email);
  push([{ text: " ", fill: ink }]);
  kv("commits", group(data.commits), theme.amber);
  kv("contrib", `${group(data.yearContrib)} / yr`, theme.amber);
  kv("repos", String(data.repos), theme.amber);
  kv("stars", String(data.stars), theme.amber);
  const langs = data.languages.slice(0, 3);
  const maxBytes = langs[0]?.bytes || 1;
  const totalBytes = data.languages.reduce((s, l) => s + l.bytes, 0) || 1;
  langs.forEach((l, i) => {
    const n = Math.max(1, Math.round((l.bytes / maxBytes) * 8));
    const pct = Math.round((100 * l.bytes) / totalBytes);
    push([
      { text: (i === 0 ? "langs" : "").padEnd(8), fill: uv },
      { text: langAlias(l.name).padEnd(6), fill: ink },
      { text: "█".repeat(n), fill: theme.chartreuse },
      { text: "░".repeat(8 - n), fill: theme.dim },
      { text: `  ${String(pct).padStart(2)}%`, fill: theme.muted },
    ]);
  });
  if (!langs.length) kv("langs", "public repos are still warming up", theme.muted);

  const longest = Math.max(...rows.map((r) => r.reduce((s, p) => s + p.text.length, 0)));
  const slot = fs * 0.64;
  const portraitW = PORTRAIT.w * cell;
  const portraitH = PORTRAIT.h * cell;
  const infoW = longest * slot;
  const gap = 36;
  const inner = 36 + portraitW + gap + infoW + 36;
  const W = Math.max(1000, Math.ceil(inner));
  const bodyH = Math.max(portraitH, rows.length * lineH);
  const extra = 52;
  const screenH = 28 + bodyH + extra;
  const H = 50 + screenH + 50;
  const uid = `whoami-${theme.id}`;
  const opened = cardOpen({
    w: W,
    h: H,
    theme,
    uid,
    title: "whoami",
    desc: `${PROFILE.name}, ${PROFILE.craft} in ${PROFILE.location}. Pixel portrait of his face, no backdrop. Agentic systems, agent harness, interactive web experiences and AI projects.`,
    aside: `${PROFILE.login}@india`,
    spin: false,
  });
  const { screen } = opened;
  const blockW = portraitW + gap + infoW;
  const left = screen.x + Math.max(24, (screen.w - blockW) / 2);
  const infoX = left + portraitW + gap;
  const top = screen.y + 22;
  const infoH = rows.length * lineH;
  const portraitY = top + Math.max(0, (infoH - portraitH) / 2);
  const infoTop = top + fs;

  let body = portraitRects(left, portraitY, cell);
  rows.forEach((parts, i) => {
    body += partsText(parts, infoX.toFixed(1), (infoTop + i * lineH).toFixed(1), fs);
  });
  const prompt = "roshan@india:~$ whoami";
  const cursorX = infoX + prompt.length * fs * 0.6 + 3;
  const cursorY = infoTop - fs * 0.82;
  body += `<rect class="blink" x="${cursorX.toFixed(1)}" y="${cursorY.toFixed(1)}" width="${(fs * 0.55).toFixed(1)}" height="${fs}" fill="${theme.chartreuse}"/>`;

  const footY = top + bodyH + 22;
  body += partsText(
    [{ text: PROFILE.tagline, fill: theme.amber }],
    left.toFixed(1),
    footY.toFixed(1),
    13,
  );
  body += partsText(
    [{ text: `"${PROFILE.quote}"  - ${PROFILE.quoteBy}`, fill: theme.ink }],
    left.toFixed(1),
    (footY + 20).toFixed(1),
    13,
  );

  const bar = powerline(
    theme,
    [
      { text: "whoami" },
      { text: "portfolio" },
      { text: "linkedin" },
      { text: "mail" },
      { text: PROFILE.location },
      { text: data.drawn },
    ],
    14,
    H - 40,
    W - 28,
    30,
  );
  return {
    svg: `${opened.svg}${body}${cardClose(theme, uid, screen)}${bar}</svg>\n`,
    w: W,
    h: H,
    longest,
  };
}

function terminalSvg(data, theme, frames) {
  const fs = 13;
  const shapeBudgetW = SHAPE.cols * fs * 0.64;
  const shapeH = SHAPE.rows * fs;
  const logFs = 14;
  const logLine = 21;
  const logCols = 38;
  const logW = logCols * logFs * 0.64;
  const gap = 28;
  const pad = 22;
  const inner = pad + shapeBudgetW + gap + logW + pad;
  const W = Math.max(1000, Math.ceil(inner + 28));
  const legendH = 32;
  const screenContentH = 20 + shapeH + legendH + 12;
  const H = 50 + screenContentH + 50;
  const uid = `terminal-${theme.id}`;
  const opened = cardOpen({
    w: W,
    h: H,
    theme,
    uid,
    title: "heart  ·  contribution year",
    desc: `A spinning heart. Colour is the strongest GitHub contribution level of each week in the last year. Recent commits sit beside it.`,
    aside: "git log --oneline",
    spin: true,
  });
  const { screen } = opened;
  const shapeX = screen.x + pad;
  const shapeY = screen.y + 16 + fs;
  let framesSvg = "";
  frames.forEach((grid, i) => {
    const painted = gridTexts(grid, {
      x: shapeX.toFixed(1),
      y: shapeY.toFixed(1),
      fs,
      palette: theme.legend,
      invert: theme.invertShade,
    });
    const opacity = i === 0 ? "1" : "0";
    framesSvg += `<g class="f f${i}" opacity="${opacity}">${painted}</g>`;
  });

  const legendY = shapeY + shapeH + 6;
  const labels = ["quiet", "low", "mid", "high", "peak"];
  let legend = "";
  labels.forEach((label, i) => {
    const x = shapeX + i * 100;
    legend += `<rect x="${x}" y="${legendY}" width="12" height="12" rx="2" fill="${theme.legend[i]}"/>`;
    legend += `<text x="${x + 18}" y="${legendY + 11}" fill="${theme.muted}" font-family="${FONT_ATTR}" font-size="12">${label}</text>`;
  });

  const logX = shapeX + shapeBudgetW + gap;
  const dividerX = shapeX + shapeBudgetW + gap / 2;
  let log = `<line x1="${dividerX.toFixed(1)}" y1="${screen.y + 12}" x2="${dividerX.toFixed(1)}" y2="${screen.y + screen.h - 12}" stroke="${theme.ultraviolet}" stroke-opacity="0.35"/>`;
  const logTop = screen.y + 28;
  log += partsText(
    [
      { text: "git log ", fill: theme.muted },
      { text: "--oneline", fill: theme.chartreuse },
    ],
    logX,
    logTop,
    logFs,
  );
  log += partsText([{ text: data.logHeader, fill: theme.dim }], logX, logTop + logLine, logFs);
  log += `<line x1="${logX}" y1="${logTop + logLine + 8}" x2="${logX + logW - 16}" y2="${logTop + logLine + 8}" stroke="${theme.dim}" stroke-opacity="0.5"/>`;
  data.commitsLog.forEach((c, i) => {
    const y = logTop + logLine * (i + 2) + 6;
    log += partsText(
      [
        { text: c.hash.padEnd(8), fill: theme.ultraviolet },
        { text: c.msg, fill: theme.ink },
      ],
      logX,
      y,
      logFs,
    );
  });
  const metaY = logTop + logLine * (data.commitsLog.length + 3) + 10;
  log += partsText(
    [
      { text: "peak".padEnd(8), fill: theme.ultraviolet },
      { text: data.peakLabel, fill: theme.amber },
    ],
    logX,
    metaY,
    logFs,
  );
  log += partsText(
    [
      { text: "active".padEnd(8), fill: theme.ultraviolet },
      { text: data.activeLabel, fill: theme.ink },
    ],
    logX,
    metaY + logLine,
    logFs,
  );

  const bar = powerline(
    theme,
    [
      { text: "heart" },
      { text: `${group(data.commits)} commits` },
      { text: `${data.repos} repos` },
      { text: `${data.stars} stars` },
      { text: `${group(data.yearContrib)} / yr` },
      { text: data.drawn },
    ],
    14,
    H - 40,
    W - 28,
    30,
  );

  return {
    svg: `${opened.svg}${framesSvg}${legend}${log}${cardClose(theme, uid, screen)}${bar}</svg>\n`,
    w: W,
    h: H,
  };
}

function readme(names) {
  return `<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/${names["whoami-dark"]}" />
    <img alt="CRT whoami card for Roshan Immanuel, with a pixel portrait of his face on a transparent background. Creative and Adaptive Developer in India." src="assets/${names["whoami-light"]}" width="100%" />
  </picture>
</p>

<p align="center">
  <em>"${PROFILE.quote}" — ${PROFILE.quoteBy}</em>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/${names["terminal-dark"]}" />
    <img alt="Spinning ASCII heart coloured by Roshan Immanuel's GitHub contribution levels, beside a git log of recent commits." src="assets/${names["terminal-light"]}" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/${names["rpg-dark"]}" />
    <img alt="Developer RPG character sheet for Roshan Immanuel. Stats, gear and skills drawn from GitHub activity." src="assets/${names["rpg-light"]}" width="100%" />
  </picture>
</p>

<p align="center">
  <a href="${PROFILE.portfolio}"><strong>Portfolio</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="${PROFILE.linkedin}"><strong>LinkedIn</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="mailto:${PROFILE.email}"><strong>Email</strong></a>
</p>

<!-- metaball.svg stays in the repo root as its own piece. These cards are redrawn by .github/workflows/update-readme.yml. -->
`;
}

async function gh(url, token, options = {}) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "roshan-phosphor-readme",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub ${res.status} for ${url}\n${body.slice(0, 400)}`);
  }
  return res.json();
}

async function fetchData(token) {
  const query = `query ($login: String!) {
    user(login: $login) {
      createdAt
      followers { totalCount }
      pullRequests { totalCount }
      issues { totalCount }
      repositories(privacy: PUBLIC, ownerAffiliations: OWNER) { totalCount }
      owned: repositories(first: 100, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER) {
        nodes {
          stargazerCount
          languages(first: 8, orderBy: {field: SIZE, direction: DESC}) {
            edges { size node { name } }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestReviewContributions
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount contributionLevel } }
        }
      }
    }
  }`;
  const gql = await gh("https://api.github.com/graphql", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: USER } }),
  });
  if (gql.errors?.length) {
    throw new Error(`GraphQL: ${gql.errors.map((e) => e.message).join("; ")}`);
  }
  const user = gql.data.user;
  const weeks = user.contributionsCollection.contributionCalendar.weeks;
  const days = weeks.flatMap((w) => w.contributionDays);
  const levels = weeks.map((w) =>
    w.contributionDays.reduce((m, d) => Math.max(m, LEVEL_NAME[d.contributionLevel] ?? 0), 0),
  );
  const langBytes = new Map();
  let stars = 0;
  for (const repo of user.owned.nodes || []) {
    stars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      langBytes.set(edge.node.name, (langBytes.get(edge.node.name) || 0) + edge.size);
    }
  }
  const languages = [...langBytes.entries()]
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));

  let commits = user.contributionsCollection.totalCommitContributions;
  let commitsLog = [];
  try {
    const search = await gh(
      `https://api.github.com/search/commits?q=${encodeURIComponent(`author:${USER}`)}&sort=committer-date&order=desc&per_page=12`,
      token,
    );
    if (typeof search.total_count === "number" && search.total_count > 0) commits = search.total_count;
    const seen = new Set();
    for (const item of search.items || []) {
      const hash = item.sha?.slice(0, 7);
      if (!hash || seen.has(hash)) continue;
      seen.add(hash);
      const msg = String(item.commit?.message || "")
        .split("\n")[0]
        .replace(/\s+/g, " ")
        .replace(/[^\x20-\x7E]/g, "")
        .trim();
      commitsLog.push({ hash, msg: msg || "(no message)", repo: item.repository?.name || "" });
    }
  } catch (error) {
    console.warn(`commit search failed, using the year total: ${error.message}`);
  }
  commitsLog = commitsLog.slice(0, 8);
  const reposInLog = new Set(commitsLog.map((c) => c.repo).filter(Boolean));
  const room = 28;
  commitsLog = commitsLog.map((c) => {
    let msg = c.msg;
    if (reposInLog.size > 1 && c.repo) msg = `${c.repo.slice(0, 12)} ${msg}`;
    msg = clipMsg(msg, room);
    return { hash: c.hash, msg };
  });
  const logHeader = reposInLog.size === 1 ? [...reposInLog][0] : "across public repos";

  const peak = days.reduce((best, d) => (d.contributionCount > best.contributionCount ? d : best), days[0]);
  const active = days.filter((d) => d.contributionCount > 0).length;
  const hist = [0, 0, 0, 0, 0];
  for (const level of levels) hist[level]++;

  let streakBest = 0;
  let run = 0;
  for (const d of days) {
    run = d.contributionCount > 0 ? run + 1 : 0;
    streakBest = Math.max(streakBest, run);
  }
  let streakNow = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) streakNow++;
    else if (i === days.length - 1) continue;
    else break;
  }

  return {
    createdAt: user.createdAt,
    followers: user.followers.totalCount,
    prs: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    reviews: user.contributionsCollection.totalPullRequestReviewContributions,
    activeDays: active,
    streakBest,
    streakNow,
    commits,
    repos: user.repositories.totalCount,
    stars,
    yearContrib: user.contributionsCollection.contributionCalendar.totalContributions,
    yearCommits: user.contributionsCollection.totalCommitContributions,
    languages,
    levels,
    hist,
    commitsLog,
    logHeader,
    peakLabel: peak?.contributionCount ? `${peak.contributionCount} on ${prettyDate(peak.date)}` : "quiet year",
    activeLabel: `${active} days this year`,
    drawn: stamp(new Date()),
  };
}

function assertSafe(name, svg) {
  if (svg.length > 700_000) throw new Error(`${name} is ${svg.length} bytes (limit 700000)`);
  const inlineImage = /<image [^>]*href="data:image\/jpeg;base64,[A-Za-z0-9+/=]+"[^>]*\/>/g;
  const bare = svg.replace(inlineImage, "");
  if (/<script|foreignObject|<image\b|<use\b/i.test(bare)) throw new Error(`${name} has a disallowed element`);
  if (/https?:\/\/(?!www\.w3\.org)/i.test(svg)) throw new Error(`${name} has an external URL`);
  if (!svg.includes("</svg>")) throw new Error(`${name} is not closed`);
}

async function writeAssets(svgs) {
  const dir = path.join(ROOT, "assets");
  await mkdir(dir, { recursive: true });
  const names = {};
  const keep = new Set();
  for (const [key, svg] of Object.entries(svgs)) {
    assertSafe(key, svg);
    const hash = createHash("sha256").update(svg).digest("hex").slice(0, 8);
    const filename = `${key}-${hash}.svg`;
    await writeFile(path.join(dir, filename), svg);
    names[key] = filename;
    keep.add(filename);
    console.log(`${filename}  ${(svg.length / 1024).toFixed(1)} KB`);
  }
  for (const file of await readdir(dir)) {
    if (/^(whoami|terminal|rpg)-(dark|light)-[0-9a-f]{8}\.svg$/.test(file) && !keep.has(file)) {
      await unlink(path.join(dir, file));
    }
  }
  return names;
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("Set GITHUB_TOKEN so the generator can read contributions.");
  const data = await fetchData(token);
  console.log(
    `commits ${data.commits}  repos ${data.repos}  stars ${data.stars}  year ${data.yearContrib}  week levels ${data.hist.join("/")}`,
  );
  const frames = projectFrames(data.levels.length ? data.levels : [1]);
  const svgs = {};
  for (const theme of [THEMES.dark, THEMES.light]) {
    const who = whoamiSvg(data, theme);
    const term = terminalSvg(data, theme, frames);
    console.log(`${theme.id} whoami ${who.w}x${who.h} cols ${who.longest}  terminal ${term.w}x${term.h}`);
    svgs[`whoami-${theme.id}`] = who.svg;
    svgs[`terminal-${theme.id}`] = term.svg;
    const rpg = rpgSvg({
      data,
      theme,
      kit: { PROFILE, PORTRAIT, cardOpen, cardClose, powerline, portraitRects, esc, FONT_ATTR, group, langAlias },
    });
    console.log(`${theme.id} rpg ${rpg.w}x${rpg.h}  level ${rpg.level}`);
    svgs[`rpg-${theme.id}`] = rpg.svg;
  }
  if (process.env.PHOSPHOR_STILLS) {
    const dir = process.env.PHOSPHOR_STILLS;
    await mkdir(dir, { recursive: true });
    for (const index of [0, 5, 10, 15]) {
      const ordered = frames.map(() => emptyGrid(SHAPE.cols, SHAPE.rows));
      ordered[0] = frames[index];
      const term = terminalSvg(data, THEMES.dark, ordered);
      await writeFile(path.join(dir, `still-${index}.svg`), term.svg);
    }
  }
  const names = await writeAssets(svgs);
  if (process.env.SKIP_README) {
    console.log("README.md left alone");
  } else {
    await writeFile(path.join(ROOT, "README.md"), readme(names));
    console.log("README.md updated");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
