#!/usr/bin/env node
/**
 * Generates dark and light rolling 365-day 3D isometric contribution skyline SVGs
 * with a clean Public vs. Private/Internal telemetry split and Gitomon DNA companion.
 *
 * Zero external dependencies — runs natively on Node 20+ in GitHub Actions or locally.
 *
 * Usage:
 *   GITHUB_TOKEN=... node scripts/generate-contrib-skyline.mjs --user Jeevang1-epic --out-dir dist
 */

import fs from "node:fs";
import path from "node:path";

const GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

const CONTRIB_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      totalRepositoryContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          firstDay
          contributionDays {
            date
            weekday
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

function parseArgs(argv) {
  const args = {
    user: process.env.GITHUB_REPOSITORY_OWNER || "Jeevang1-epic",
    outDir: "dist",
    dataFile: null,
  };
  for (let i = 2; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--user" && argv[i + 1]) {
      args.user = argv[++i];
    } else if (flag === "--out-dir" && argv[i + 1]) {
      args.outDir = argv[++i];
    } else if (flag === "--data" && argv[i + 1]) {
      args.dataFile = argv[++i];
    }
  }
  return args;
}

async function fetchContributionData(login, dataFile) {
  if (dataFile) {
    const raw = JSON.parse(fs.readFileSync(dataFile, "utf8"));
    return raw.data?.user?.contributionsCollection ?? raw;
  }

  const token = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error(
      "Missing GITHUB_TOKEN (or PROFILE_TOKEN). Pass --data <json> for offline rendering.",
    );
  }

  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "Jeevang1-epic-profile-skyline",
    },
    body: JSON.stringify({
      query: CONTRIB_QUERY,
      variables: { login },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub GraphQL error (${response.status}): ${text}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(
      `GitHub GraphQL returned errors: ${JSON.stringify(payload.errors)}`,
    );
  }

  const collection = payload.data?.user?.contributionsCollection;
  if (!collection) {
    throw new Error(`No contributionsCollection returned for user "${login}".`);
  }
  return collection;
}

function fmtNum(n) {
  return Math.max(0, Math.round(n)).toLocaleString("en-US");
}

function formatMonthYear(dateStr) {
  const [y, m] = dateStr.split("-").map(Number);
  return `${MONTHS[(m || 1) - 1]} ${y}`;
}

function getTheme(mode) {
  if (mode === "light") {
    return {
      mode: "light",
      surfaceStart: "#F5F3EE",
      surfaceEnd: "#ECEAE3",
      panelBg: "#E7E5DF",
      panelBgSoft: "#EFECE6",
      border: "#BABDB9",
      innerBorder: "#D3D1CB",
      gridLine: "#D5D4CE",
      textPrimary: "#181B1A",
      textSecondary: "#4B524F",
      textMuted: "#6F7673",
      accent: "#4F7B60",
      accentBright: "#3D6A4E",
      accentSoft: "#CFE2D5",
      privateAccent: "#566F82",
      plinthTop: "#E3E1DB",
      plinthLeft: "#CFCBC3",
      plinthRight: "#BDB9B0",
      plinthStroke: "#B5B2AA",
      levels: [
        // 0: flat subtle architectural pad
        { top: "#DCDAD3", left: "#CBC8BF", right: "#BBB8AE", stroke: "#C4C1B8" },
        // 1: low
        { top: "#A7CEB4", left: "#83AF93", right: "#6B957B", stroke: "#5B836B" },
        // 2: medium
        { top: "#78B28D", left: "#58916E", right: "#447758", stroke: "#3A664C" },
        // 3: high
        { top: "#4E9269", left: "#377350", right: "#295A3E", stroke: "#224B33" },
        // 4: peak
        { top: "#2E744B", left: "#1F5837", right: "#164329", stroke: "#113520" },
      ],
      creature: {
        body: "#566570",
        bodyDeep: "#2F3941",
        highlight: "#A9B8C2",
        energy: "#4F8E68",
        energySoft: "#80BA97",
        eye: "#E9FFF2",
        accent: "#728492",
        shadow: "#1E252B",
        line: "#1A2026",
        bayBg: "#DCDAD3",
      },
    };
  }

  return {
    mode: "dark",
    surfaceStart: "#090A0A",
    surfaceEnd: "#101212",
    panelBg: "#151717",
    panelBgSoft: "#111313",
    border: "#3B3F3D",
    innerBorder: "#272A29",
    gridLine: "#232726",
    textPrimary: "#F3F1EC",
    textSecondary: "#ADB1AF",
    textMuted: "#747977",
    accent: "#78A88A",
    accentBright: "#9CE0B6",
    accentSoft: "#4E6556",
    privateAccent: "#8BA6B8",
    plinthTop: "#141817",
    plinthLeft: "#0E1110",
    plinthRight: "#0A0C0C",
    plinthStroke: "#2E3331",
    levels: [
      // 0: flat architectural tile
      { top: "#1B1F1E", left: "#131615", right: "#0F1211", stroke: "#252A28" },
      // 1: low
      { top: "#2D523D", left: "#213E2E", right: "#182E22", stroke: "#37624A" },
      // 2: medium
      { top: "#447D5C", left: "#326045", right: "#244834", stroke: "#53946F" },
      // 3: high
      { top: "#65AD82", left: "#4B8964", right: "#37694B", stroke: "#7BC498" },
      // 4: peak
      { top: "#9BE6B8", left: "#6CC08E", right: "#4B9469", stroke: "#BFF3D3" },
    ],
    creature: {
      body: "#56636E",
      bodyDeep: "#2A3239",
      highlight: "#AEBBC4",
      energy: "#78A88A",
      energySoft: "#4E8262",
      eye: "#DFFCEB",
      accent: "#7A8C99",
      shadow: "#0B0E11",
      line: "#14191E",
      bayBg: "#0D1010",
    },
  };
}

function tierFromDay(day, maxCount) {
  if (!day || day.contributionCount <= 0) return 0;
  switch (day.contributionLevel) {
    case "FIRST_QUARTILE":
      return 1;
    case "SECOND_QUARTILE":
      return 2;
    case "THIRD_QUARTILE":
      return 3;
    case "FOURTH_QUARTILE":
      return 4;
    default: {
      const ratio = day.contributionCount / Math.max(1, maxCount);
      if (ratio >= 0.7) return 4;
      if (ratio >= 0.4) return 3;
      if (ratio >= 0.18) return 2;
      return 1;
    }
  }
}

function heightFromCount(count, maxCount) {
  if (count <= 0) return 2.2;
  const maxH = 88;
  const minActiveH = 9;
  const norm = Math.pow(count / Math.max(1, maxCount), 0.52);
  return minActiveH + norm * (maxH - minActiveH);
}

function pt(x, y) {
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

function renderGitomonConstruct(theme) {
  const c = theme.creature;
  const uid = `gm-${theme.mode}`;
  // Authentic IronConstruct anatomy adapted from Gitomon (SpeciesAnatomy.tsx)
  return `
  <g transform="translate(972 104) scale(0.365)" class="creature-float">
    <g stroke="${c.line}" stroke-width="3.2" stroke-linejoin="round">
      <path d="M108 185 L151 158 L174 205 L155 300 L103 310 L75 264 L78 211 Z M312 185 L269 158 L246 205 L265 300 L317 310 L345 264 L342 211 Z" fill="url(#${uid}-deep)"/>
      <path d="M80 214 L57 239 L77 279 L108 272 L117 225 Z M340 214 L363 239 L343 279 L312 272 L303 225 Z" fill="${c.body}"/>
      <path d="M155 169 L185 140 L235 140 L265 169 L274 292 L245 341 L175 341 L146 292 Z" fill="url(#${uid}-body)"/>
      <path d="M168 111 L190 89 L230 89 L252 111 L246 177 L226 198 L194 198 L174 177 Z" fill="${c.body}"/>
      <path d="M210 89 L210 58 M210 58 L225 48" fill="none" stroke="${c.accent}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="228" cy="46" r="8" fill="${c.energy}" class="pulse"/>
      <path d="M181 126 L203 120 L201 139 L183 142 Z M239 126 L217 120 L219 139 L237 142 Z" fill="${c.eye}" stroke="none"/>
      <path d="M197 169 L223 169" stroke="${c.highlight}" stroke-width="4"/>
      <path d="M170 208 L250 208 L257 285 L232 319 L188 319 L163 285 Z" fill="${c.bodyDeep}" opacity=".78"/>
      <circle cx="210" cy="258" r="35" fill="${c.shadow}"/>
      <circle cx="210" cy="258" r="25" fill="url(#${uid}-energy)"/>
      <path d="M190 258 L205 243 L230 254 L215 275 Z" fill="${c.eye}" opacity=".62"/>
      <path d="M180 333 L157 386 L205 386 L210 337 M240 333 L263 386 L215 386 L210 337" fill="${c.bodyDeep}"/>
      <path d="M151 181 L123 197 L94 180 L107 151 L143 148 Z M269 181 L297 197 L326 180 L313 151 L277 148 Z" fill="${c.accent}"/>
      <path d="M167 231 L188 239 M253 231 L232 239 M177 295 L197 285 M243 295 L223 285" stroke="${c.highlight}" stroke-width="3" opacity=".55"/>
    </g>
  </g>`;
}

function renderSkylineSvg(collection, mode) {
  const t = getTheme(mode);
  const uid = `gm-${mode}`;
  const weeks = collection.contributionCalendar.weeks || [];
  const allDays = weeks.flatMap((w) => w.contributionDays || []);
  const firstDate = allDays[0]?.date || "2026-01-01";
  const lastDate = allDays[allDays.length - 1]?.date || "2026-12-31";
  const spanLabel = `${formatMonthYear(firstDate)} – ${formatMonthYear(lastDate)}`;

  const calendarTotal = collection.contributionCalendar.totalContributions || 0;
  const publicSum =
    (collection.totalCommitContributions || 0) +
    (collection.totalPullRequestContributions || 0) +
    (collection.totalIssueContributions || 0) +
    (collection.totalPullRequestReviewContributions || 0) +
    (collection.totalRepositoryContributions || 0);
  let privateTotal = collection.restrictedContributionsCount || 0;
  if (privateTotal === 0 && calendarTotal > publicSum) {
    privateTotal = calendarTotal - publicSum;
  }
  const publicTotal = Math.min(calendarTotal, publicSum);
  const totalDisplay = Math.max(calendarTotal, publicTotal + privateTotal);
  const pubPct = totalDisplay > 0 ? Math.round((publicTotal / totalDisplay) * 100) : 50;
  const privPct = totalDisplay > 0 ? 100 - pubPct : 50;

  const maxCount = Math.max(
    1,
    ...allDays.map((d) => d.contributionCount || 0),
  );

  // Isometric projection tuned for 53 weeks x 7 days inside x=[24..910], y=[64..364]
  const numWeeks = weeks.length;
  const wx = 13.7;
  const wy = 1.65;
  const dx = -10.8;
  const dy = 7.4;

  const originX = 128;
  const originY = 176;

  const gap = 0.78;
  const bwx = wx * gap;
  const bwy = wy * gap;
  const bdx = dx * gap;
  const bdy = dy * gap;

  const project = (w, d) => ({
    x: originX + w * wx + d * dx,
    y: originY + w * wy + d * dy,
  });

  // Base architectural plinth wrapping the entire 53x7 terrain
  const padW = 0.65;
  const padD = 0.55;
  const c0 = project(-padW, -padD);
  const c1 = project(numWeeks + padW - 0.2, -padD);
  const c2 = project(numWeeks + padW - 0.2, 7 + padD - 0.2);
  const c3 = project(-padW, 7 + padD - 0.2);
  const plinthDepth = 10;

  const plinthSvg = `
    <polygon points="${pt(c3.x, c3.y)} ${pt(c2.x, c2.y)} ${pt(c2.x, c2.y + plinthDepth)} ${pt(c3.x, c3.y + plinthDepth)}" fill="${t.plinthLeft}" stroke="${t.plinthStroke}" stroke-width="1"/>
    <polygon points="${pt(c2.x, c2.y)} ${pt(c1.x, c1.y)} ${pt(c1.x, c1.y + plinthDepth)} ${pt(c2.x, c2.y + plinthDepth)}" fill="${t.plinthRight}" stroke="${t.plinthStroke}" stroke-width="1"/>
    <polygon points="${pt(c0.x, c0.y)} ${pt(c1.x, c1.y)} ${pt(c2.x, c2.y)} ${pt(c3.x, c3.y)}" fill="${t.plinthTop}" stroke="${t.plinthStroke}" stroke-width="1"/>
  `;

  // Subtle elevation reference lines behind the skyline
  const refLines = [28, 56, 84]
    .map((elev) => {
      const a = project(0, 0);
      const b = project(numWeeks, 0);
      return `<path d="M${a.x.toFixed(1)} ${(a.y - elev).toFixed(1)} L${b.x.toFixed(1)} ${(b.y - elev).toFixed(1)}" stroke="${t.gridLine}" stroke-width="0.9" stroke-dasharray="3 5" opacity="0.7"/>`;
    })
    .join("\n    ");

  // Render building blocks back-to-front (w asc, d asc guarantees exact painter order)
  const blocks = [];
  for (let w = 0; w < numWeeks; w += 1) {
    const days = weeks[w].contributionDays || [];
    for (let i = 0; i < days.length; i += 1) {
      const day = days[i];
      const d = typeof day.weekday === "number" ? day.weekday : i;
      const base = project(w, d);
      const count = day.contributionCount || 0;
      const h = heightFromCount(count, maxCount);
      const tier = tierFromDay(day, maxCount);
      const pal = t.levels[tier];

      const x0 = base.x;
      const y0 = base.y;
      const x1 = x0 + bwx;
      const y1 = y0 + bwy;
      const x2 = x1 + bdx;
      const y2 = y1 + bdy;
      const x3 = x0 + bdx;
      const y3 = y0 + bdy;

      const topPoly = `${pt(x0, y0 - h)} ${pt(x1, y1 - h)} ${pt(x2, y2 - h)} ${pt(x3, y3 - h)}`;

      if (tier === 0) {
        blocks.push(
          `<polygon points="${topPoly}" fill="${pal.top}" stroke="${pal.stroke}" stroke-width="0.45" opacity="0.78"/>`,
        );
      } else {
        const leftPoly = `${pt(x3, y3 - h)} ${pt(x2, y2 - h)} ${pt(x2, y2)} ${pt(x3, y3)}`;
        const rightPoly = `${pt(x2, y2 - h)} ${pt(x1, y1 - h)} ${pt(x1, y1)} ${pt(x2, y2)}`;
        const cls = tier === 4 ? ' class="tower-peak"' : "";
        blocks.push(
          `<g${cls}>` +
            `<polygon points="${leftPoly}" fill="${pal.left}" stroke="${pal.stroke}" stroke-width="0.45"/>` +
            `<polygon points="${rightPoly}" fill="${pal.right}" stroke="${pal.stroke}" stroke-width="0.45"/>` +
            `<polygon points="${topPoly}" fill="${pal.top}" stroke="${pal.stroke}" stroke-width="0.5"/>` +
            `</g>`,
        );
      }
    }
  }

  // Rolling month labels along the front edge (skip tiny 1-2 week partial first month so JAN shows cleanly)
  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelWeek = -4;
  for (let w = 0; w < numWeeks; w += 1) {
    const first = weeks[w].contributionDays?.[0]?.date || weeks[w].firstDay;
    if (!first) continue;
    const [yr, mo] = first.split("-").map(Number);
    if (mo !== lastMonth) {
      const nextWeekDate = weeks[w + 1]?.contributionDays?.[0]?.date;
      const nextMo = nextWeekDate ? Number(nextWeekDate.split("-")[1]) : mo;
      const isTinyLeadingMonth = w === 0 && nextMo !== mo;
      if (!isTinyLeadingMonth && w - lastLabelWeek >= 3) {
        const pos = project(w + 0.8, 7 + padD + 1.5);
        const label =
          mo === 1 || lastLabelWeek < 0
            ? `${MONTHS[mo - 1]} ${String(yr).slice(-2)}`
            : MONTHS[mo - 1];
        monthLabels.push(
          `<text x="${pos.x.toFixed(1)}" y="${(pos.y + 4).toFixed(1)}" class="axis">${label}</text>`,
        );
        lastLabelWeek = w;
      }
      lastMonth = mo;
    }
  }

  // Telemetry pills right-aligned in the header bar
  const totalText = fmtNum(totalDisplay);
  const pubText = fmtNum(publicTotal);
  const privText = fmtNum(privateTotal);

  const pubBarW = Math.max(8, Math.round((pubPct / 100) * 204));
  const privBarW = Math.max(8, Math.round((privPct / 100) * 204));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="390" viewBox="0 0 1200 390" role="img" aria-labelledby="sky-title sky-desc">
  <title id="sky-title">Rolling 365-day 3D contribution skyline and Gitomon companion</title>
  <desc id="sky-desc">Isometric building-block visualization of ${totalText} rolling 12-month GitHub contributions (${pubText} public, ${privText} private or internal) from ${spanLabel}, paired with a Gitomon Iron Construct DNA companion.</desc>
  <defs>
    <linearGradient id="sky-surface-${mode}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${t.surfaceStart}"/>
      <stop offset="1" stop-color="${t.surfaceEnd}"/>
    </linearGradient>
    <pattern id="sky-grid-${mode}" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M24 0H0V24" fill="none" stroke="${t.gridLine}" stroke-width=".55" opacity=".55"/>
    </pattern>
    <linearGradient id="${uid}-body" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${t.creature.highlight}"/>
      <stop offset=".38" stop-color="${t.creature.body}"/>
      <stop offset="1" stop-color="${t.creature.bodyDeep}"/>
    </linearGradient>
    <linearGradient id="${uid}-deep" x1="0" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="${t.creature.body}"/>
      <stop offset="1" stop-color="${t.creature.shadow}"/>
    </linearGradient>
    <radialGradient id="${uid}-energy" cx="50%" cy="45%" r="58%">
      <stop offset="0" stop-color="${t.creature.eye}"/>
      <stop offset=".42" stop-color="${t.creature.energy}"/>
      <stop offset="1" stop-color="${t.creature.energySoft}" stop-opacity=".18"/>
    </radialGradient>
    <radialGradient id="${uid}-aura" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${t.accent}" stop-opacity=".24"/>
      <stop offset="1" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
    <style>
      text { font-family: "SFMono-Regular", Consolas, "Liberation Mono", monospace; }
      .hdr { fill:${t.textSecondary}; font-size:12px; font-weight:700; letter-spacing:1.6px; }
      .micro { fill:${t.textMuted}; font-size:10px; font-weight:600; letter-spacing:1.35px; }
      .axis { fill:${t.textMuted}; font-size:9.5px; font-weight:600; letter-spacing:.9px; }
      .pill-k { fill:${t.textMuted}; font-size:9.5px; font-weight:700; letter-spacing:1.1px; }
      .pill-v { fill:${t.textPrimary}; font-size:12.5px; font-weight:700; letter-spacing:.2px; }
      .deck-title { fill:${t.textPrimary}; font-size:14px; font-weight:700; letter-spacing:.7px; }
      .deck-sub { fill:${t.textSecondary}; font-size:10.5px; letter-spacing:.8px; }
      .bar-label { fill:${t.textSecondary}; font-size:9.5px; font-weight:600; letter-spacing:1px; }
      .bar-val { fill:${t.textPrimary}; font-size:10px; font-weight:700; }
      .link-cta { fill:${t.accent}; font-size:10px; font-weight:700; letter-spacing:1.2px; }
      .pro-badge { fill:${t.accent}; font-size:9.5px; font-weight:700; letter-spacing:1.2px; }
      .pulse { transform-box:fill-box; transform-origin:center; animation:skyPulse 3.4s ease-in-out infinite; }
      .creature-float { animation:gmFloat 5.2s ease-in-out infinite; }
      .tower-peak { animation:peakBreath 4.6s ease-in-out infinite; }
      @keyframes skyPulse { 0%,100%{opacity:.45;transform:scale(.76)} 50%{opacity:1;transform:scale(1)} }
      @keyframes gmFloat { 0%,100%{transform:translate(972px, 104px) scale(0.365)} 50%{transform:translate(972px, 99px) scale(0.365)} }
      @keyframes peakBreath { 0%,100%{opacity:.92} 50%{opacity:1} }
      @media (prefers-reduced-motion: reduce) {
        .pulse, .creature-float, .tower-peak { animation:none; }
      }
    </style>
  </defs>

  <!-- Control surface shell -->
  <rect x="1" y="1" width="1198" height="388" rx="16" fill="url(#sky-surface-${mode})" stroke="${t.border}" stroke-width="2"/>
  <rect x="12" y="12" width="1176" height="366" rx="11" fill="none" stroke="${t.innerBorder}"/>
  <path d="M12 54H1188" stroke="${t.border}"/>

  <!-- Header bar -->
  <circle cx="32" cy="33" r="6.5" fill="${t.accentSoft}" opacity=".35" class="pulse"/>
  <circle cx="32" cy="33" r="3.2" fill="${t.accent}"/>
  <text x="48" y="37" class="hdr">CONTRIBUTION SKYLINE // ROLLING 365D</text>
  <text x="384" y="37" class="micro">${spanLabel}</text>

  <!-- Rolling 12-month contribution totals (commits, PRs, merges, issues — no streaks or single-day peaks) -->
  <g>
    <rect x="572" y="20" width="220" height="26" rx="5" fill="${t.panelBg}" stroke="${t.innerBorder}"/>
    <text x="584" y="37" class="pill-k">12M CONTRIBUTIONS</text>
    <text x="780" y="37" class="pill-v" text-anchor="end">${totalText}</text>

    <rect x="800" y="20" width="148" height="26" rx="5" fill="${t.panelBg}" stroke="${t.innerBorder}"/>
    <circle cx="812" cy="33" r="3" fill="${t.accent}"/>
    <text x="822" y="37" class="pill-k">PUBLIC</text>
    <text x="936" y="37" class="pill-v" text-anchor="end">${pubText}</text>

    <rect x="956" y="20" width="218" height="26" rx="5" fill="${t.panelBg}" stroke="${t.innerBorder}"/>
    <circle cx="968" cy="33" r="3" fill="${t.privateAccent}"/>
    <text x="978" y="37" class="pill-k">PRIVATE / INTERNAL</text>
    <text x="1162" y="37" class="pill-v" text-anchor="end">${privText}</text>
  </g>

  <!-- Left stage: 3D isometric building-block terrain -->
  <rect x="24" y="66" width="884" height="300" rx="8" fill="${t.panelBgSoft}" stroke="${t.innerBorder}"/>
  <rect x="24" y="66" width="884" height="300" rx="8" fill="url(#sky-grid-${mode})" opacity=".75"/>
  <text x="40" y="86" class="micro">BUILDING-BLOCK TERRAIN // COMMITS · PRs · MERGES · ISSUES · CONTINUOUS DAILY SYNC</text>

  <!-- Isometric reference elevation lines + plinth + 3D blocks -->
  <g>
    ${refLines}
    ${plinthSvg}
    ${blocks.join("\n    ")}
    ${monthLabels.join("\n    ")}
  </g>

  <!-- Subtle legend along bottom-left of skyline stage -->
  <g transform="translate(40, 344)">
    <text x="0" y="10" class="micro">DENSITY</text>
    <rect x="64" y="1" width="11" height="11" rx="2" fill="${t.levels[0].top}" stroke="${t.levels[0].stroke}" stroke-width=".8"/>
    <rect x="80" y="1" width="11" height="11" rx="2" fill="${t.levels[1].top}" stroke="${t.levels[1].stroke}" stroke-width=".8"/>
    <rect x="96" y="1" width="11" height="11" rx="2" fill="${t.levels[2].top}" stroke="${t.levels[2].stroke}" stroke-width=".8"/>
    <rect x="112" y="1" width="11" height="11" rx="2" fill="${t.levels[3].top}" stroke="${t.levels[3].stroke}" stroke-width=".8"/>
    <rect x="128" y="1" width="11" height="11" rx="2" fill="${t.levels[4].top}" stroke="${t.levels[4].stroke}" stroke-width=".8"/>
    <text x="150" y="10" class="micro">DAILY SYNC VIA GITHUB ACTIONS</text>
  </g>

  <!-- Right deck: Gitomon DNA companion -->
  <rect x="922" y="66" width="252" height="300" rx="8" fill="${t.panelBg}" stroke="${t.border}"/>
  <text x="938" y="87" class="micro">GITOMON // DNA COMPANION</text>
  <rect x="1124" y="74" width="36" height="17" rx="3" fill="${t.accent}" fill-opacity=".16" stroke="${t.accent}" stroke-width=".9"/>
  <text x="1142" y="86" class="pro-badge" text-anchor="middle">PRO</text>
  <path d="M938 97H1158" stroke="${t.innerBorder}"/>

  <!-- Specimen bay -->
  <rect x="938" y="106" width="220" height="142" rx="6" fill="${t.creature.bayBg}" stroke="${t.innerBorder}"/>
  <circle cx="1048" cy="178" r="58" fill="url(#${uid}-aura)"/>
  ${renderGitomonConstruct(t)}

  <!-- Specimen readout -->
  <text x="938" y="268" class="deck-title">IRON CONSTRUCT</text>
  <text x="1158" y="267" class="micro" text-anchor="end">GENESIS</text>
  <text x="938" y="284" class="deck-sub">REPO DNA · BUILDER CLASS</text>

  <!-- Split ratio meters -->
  <text x="938" y="305" class="bar-label">PUBLIC CONTRIBUTIONS</text>
  <text x="1158" y="305" class="bar-val" text-anchor="end">${pubPct}%</text>
  <rect x="938" y="311" width="220" height="5" rx="2.5" fill="${t.innerBorder}"/>
  <rect x="938" y="311" width="${pubBarW}" height="5" rx="2.5" fill="${t.accent}"/>

  <text x="938" y="331" class="bar-label">PRIVATE CONTRIBUTIONS</text>
  <text x="1158" y="331" class="bar-val" text-anchor="end">${privPct}%</text>
  <rect x="938" y="337" width="220" height="5" rx="2.5" fill="${t.innerBorder}"/>
  <rect x="938" y="337" width="${privBarW}" height="5" rx="2.5" fill="${t.privateAccent}"/>

  <text x="1048" y="358" class="link-cta" text-anchor="middle">GITOMON-WORLD.VERCEL.APP ↗</text>
</svg>
`;
}

async function main() {
  const { user, outDir, dataFile } = parseArgs(process.argv);
  const collection = await fetchContributionData(user, dataFile);

  fs.mkdirSync(outDir, { recursive: true });
  const darkSvg = renderSkylineSvg(collection, "dark");
  const lightSvg = renderSkylineSvg(collection, "light");

  const darkPath = path.join(outDir, "contrib-skyline-dark.svg");
  const lightPath = path.join(outDir, "contrib-skyline-light.svg");
  fs.writeFileSync(darkPath, darkSvg, "utf8");
  fs.writeFileSync(lightPath, lightSvg, "utf8");

  console.log(
    `Generated ${darkPath} (${darkSvg.length} bytes) and ${lightPath} (${lightSvg.length} bytes)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
