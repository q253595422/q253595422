import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const USER = "q253595422";
const YEAR = 2026;

const QUERY = `
  query ProfileSignals($login: String!) {
    user(login: $login) {
      followers { totalCount }
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays { date contributionCount }
          }
        }
      }
      repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: {field: PUSHED_AT, direction: DESC}) {
        totalCount
        nodes {
          name
          isFork
          stargazerCount
          forkCount
          primaryLanguage { name }
          description
          url
        }
      }
    }
  }
`;

export function summarizeSignals(payload, year = YEAR) {
  const user = payload?.data?.user ?? payload?.user;
  if (!user) throw new Error("Missing user in GitHub response");

  const days = user.contributionsCollection.contributionCalendar.weeks.flatMap(
    (week) => week.contributionDays,
  );
  const yearDays = days.filter((day) => day.date.startsWith(`${year}-`));
  const yearTotal = yearDays.reduce((sum, day) => sum + day.contributionCount, 0);
  const repos = user.repositories.nodes.filter((repo) => repo.name !== USER);
  const totalStars = repos.reduce((sum, repo) => sum + repo.stargazerCount, 0);
  const originals = repos.filter((repo) => !repo.isFork);
  const languageCounts = new Map();
  for (const repo of originals) {
    const language = repo.primaryLanguage?.name;
    if (!language) continue;
    languageCounts.set(language, (languageCounts.get(language) ?? 0) + 1);
  }
  const languages = [...languageCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => {
      if (a.name === "Other") return 1;
      if (b.name === "Other") return -1;
      return b.count - a.count;
    });

  return {
    year,
    yearTotal,
    rollingTotal: user.contributionsCollection.contributionCalendar.totalContributions,
    publicRepos: user.repositories.totalCount,
    originalRepos: originals.length,
    totalStars,
    followers: user.followers.totalCount,
    languages,
    languageRepos: languages.reduce((sum, language) => sum + language.count, 0),
    days: yearDays,
    projects: repos
      .filter((repo) => repo.stargazerCount > 0)
      .sort((a, b) => b.stargazerCount - a.stargazerCount)
      .map(({ name, stargazerCount, forkCount, primaryLanguage, description, url }) => ({
        name,
        stars: stargazerCount,
        forks: forkCount,
        language: primaryLanguage?.name ?? null,
        description,
        url,
      })),
  };
}

function polar(cx, cy, radius, angle) {
  return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
}

function annularSector(cx, cy, inner, outer, start, end) {
  const [x1, y1] = polar(cx, cy, outer, start);
  const [x2, y2] = polar(cx, cy, outer, end);
  const [x3, y3] = polar(cx, cy, inner, end);
  const [x4, y4] = polar(cx, cy, inner, start);
  const large = end - start > Math.PI ? 1 : 0;
  return [
    `M${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A${outer} ${outer} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A${inner} ${inner} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function intensityColor(count, max) {
  if (!count) return "#16232c";
  const ratio = count / Math.max(max, 1);
  if (ratio < 0.16) return "#31535a";
  if (ratio < 0.32) return "#4fa79b";
  if (ratio < 0.55) return "#6bd9c0";
  if (ratio < 0.78) return "#e8a27c";
  return "#f4c2a5";
}

export function buildRadialSvg(signals) {
  const width = 1200;
  const height = 560;
  const cx = 600;
  const cy = 280;
  const inner = 104;
  const outer = 236;
  const maxCount = Math.max(1, ...signals.days.map((day) => day.contributionCount));
  const weeks = new Map();

  for (const day of signals.days) {
    const date = new Date(`${day.date}T00:00:00Z`);
    const dayOfYear = Math.floor((date - Date.UTC(signals.year, 0, 1)) / 86400000);
    const weekIndex = Math.floor(dayOfYear / 7);
    if (!weeks.has(weekIndex)) weeks.set(weekIndex, []);
    weeks.get(weekIndex).push(day);
  }

  const weekCount = 53;
  const sector = (Math.PI * 2) / weekCount;
  const gap = 0.022;
  const cells = [];
  for (let w = 0; w < weekCount; w += 1) {
    const start = -Math.PI / 2 + w * sector + gap;
    const end = -Math.PI / 2 + (w + 1) * sector - gap;
    const days = weeks.get(w) ?? [];
    for (let d = 0; d < 7; d += 1) {
      const day = days[d];
      const bandInner = inner + ((outer - inner) / 7) * d + 1.4;
      const bandOuter = inner + ((outer - inner) / 7) * (d + 1) - 1.4;
      const count = day?.contributionCount ?? 0;
      cells.push(
        `<path d="${annularSector(cx, cy, bandInner, bandOuter, start, end)}" fill="${intensityColor(count, maxCount)}"${day ? ` data-date="${day.date}" data-count="${count}"` : ""} />`,
      );
    }
  }

  const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const monthLabels = [];
  for (let month = 0; month < 12; month += 1) {
    const first = `${signals.year}-${String(month + 1).padStart(2, "0")}-01`;
    const dayOfYear = Math.floor(
      (new Date(`${first}T00:00:00Z`) - Date.UTC(signals.year, 0, 1)) / 86400000,
    );
    const angle = -Math.PI / 2 + ((Math.floor(dayOfYear / 7) + 0.5) / weekCount) * Math.PI * 2;
    const [x, y] = polar(cx, cy, outer + 30, angle);
    monthLabels.push(
      `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${monthNames[month]}</text>`,
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="pulse-title pulse-desc">
  <title id="pulse-title">Malang ${signals.year} contribution pulse</title>
  <desc id="pulse-desc">A radial heatmap of ${signals.yearTotal} GitHub contributions across ${signals.year}.</desc>
  <defs>
    <radialGradient id="pulse-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#e8a27c" stop-opacity=".18"/>
      <stop offset=".58" stop-color="#6bd9c0" stop-opacity=".08"/>
      <stop offset="1" stop-color="#6bd9c0" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="pulse-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#091018"/>
      <stop offset=".58" stop-color="#0d1922"/>
      <stop offset="1" stop-color="#14232d"/>
    </linearGradient>
    <filter id="pulse-blur"><feGaussianBlur stdDeviation="28"/></filter>
    <style>
      text{font-family:Manrope,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",PingFang SC,sans-serif}
      .mono{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em}
      .month{font-size:10px;font-weight:700;fill:#80939f;letter-spacing:.12em}
    </style>
  </defs>
  <rect width="${width}" height="${height}" rx="32" fill="url(#pulse-bg)"/>
  <circle cx="${cx}" cy="${cy}" r="280" fill="url(#pulse-glow)"/>
  <circle cx="${cx}" cy="${cy}" r="218" fill="none" stroke="#d9e7ef" stroke-opacity=".09"/>
  <circle cx="${cx}" cy="${cy}" r="96" fill="#0b151e" stroke="#d9e7ef" stroke-opacity=".16"/>
  <g>${cells.join("")}</g>
  <g class="month">${monthLabels.join("")}</g>
  <text x="${cx}" y="${cy - 14}" text-anchor="middle" font-size="58" font-weight="800" fill="#f4f1e9">${signals.yearTotal}</text>
  <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="11" font-weight="700" fill="#e9b195" letter-spacing="2.2">${signals.year} CONTRIBUTIONS</text>
  <text x="${cx}" y="${cy + 38}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#788b97" letter-spacing="1.8">SIGNAL PULSE / 52 WEEKS</text>
  <g fill="#c7d0d7" font-size="10.5" class="mono">
    <text x="42" y="46">MALANG / OPEN SOURCE</text>
    <text x="${width - 42}" y="46" text-anchor="end">${signals.year} · LIVE SIGNAL</text>
    <text x="42" y="${height - 34}">EACH CELL = ONE DAY</text>
    <text x="${width - 42}" y="${height - 34}" text-anchor="end">${signals.rollingTotal} IN THE LAST 12 MONTHS</text>
  </g>
  <g transform="translate(52 ${height - 84})">
    <text x="0" y="0" font-size="9.5" fill="#788b97" letter-spacing="1.6" class="mono">LESS</text>
    ${[0, 1, 2, 4, 7].map((n, i) => `<rect x="${54 + i * 22}" y="-9" width="14" height="14" rx="4" fill="${intensityColor(n, maxCount)}"/>`).join("")}
    <text x="${54 + 5 * 22 + 2}" y="0" font-size="9.5" fill="#788b97" letter-spacing="1.6" class="mono">MORE</text>
  </g>
</svg>`;
}

export function buildSignalBoardSvg(signals) {
  const width = 1200;
  const height = 246;
  const cards = [
    ["PUBLIC REPOS", signals.publicRepos, "shipping in the open"],
    ["TOTAL STARS", signals.totalStars, "across public work"],
    ["CONTRIBUTIONS", signals.yearTotal, `${signals.year} signal`],
    ["FOLLOWERS", signals.followers, "watching the work"],
  ];
  const maxLang = Math.max(1, ...signals.languages.map((item) => item.count));
  const languageRows = signals.languages.slice(0, 5);
  const bars = languageRows
    .map((lang, i) => {
      const y = 72 + i * 31;
      const barWidth = 10 + (lang.count / maxLang) * 130;
      return `<g transform="translate(910 ${y})">
        <text x="0" y="0" font-size="11" font-weight="600" fill="#d4dde4">${lang.name}</text>
        <rect x="92" y="-10" width="150" height="8" rx="4" fill="#172630"/>
        <rect x="92" y="-10" width="${barWidth.toFixed(1)}" height="8" rx="4" fill="${i === 0 ? "#e8a27c" : "#6bd9c0"}"/>
        <text x="260" y="0" font-size="10" fill="#8195a1" text-anchor="end">${lang.count}</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="board-title">
  <title id="board-title">Malang GitHub signal board</title>
  <defs>
    <linearGradient id="board-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#091018"/>
      <stop offset="1" stop-color="#13232d"/>
    </linearGradient>
    <linearGradient id="board-accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#e8a27c"/>
      <stop offset="1" stop-color="#6bd9c0"/>
    </linearGradient>
    <style>
      text{font-family:Manrope,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",PingFang SC,sans-serif}
      .mono{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.12em}
    </style>
  </defs>
  <rect width="${width}" height="${height}" rx="28" fill="url(#board-bg)"/>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="27" fill="none" stroke="#e3eef6" stroke-opacity=".12"/>
  <rect x="44" y="34" width="54" height="4" rx="2" fill="url(#board-accent)"/>
  <text x="44" y="64" font-size="12" font-weight="700" fill="#e9b195" letter-spacing="2.4" class="mono">MALANG / SIGNAL BOARD</text>
  ${cards
    .map(([label, value, note], i) => {
      const x = 44 + i * 195;
      return `<g transform="translate(${x} 104)">
        <text x="0" y="0" font-size="10" font-weight="700" fill="#788c98" letter-spacing="1.5" class="mono">${label}</text>
        <text x="0" y="50" font-size="42" font-weight="800" fill="#f4f1e9">${value}</text>
        <text x="0" y="76" font-size="11" fill="#8da0ac">${note}</text>
      </g>`;
    })
    .join("")}
  <line x1="848" y1="50" x2="848" y2="${height - 46}" stroke="#e3eef6" stroke-opacity=".12"/>
  <text x="884" y="57" font-size="10" font-weight="700" fill="#788c98" letter-spacing="1.5" class="mono">PRIMARY LANGUAGE MIX</text>
  ${bars}
  <text x="${width - 44}" y="${height - 24}" text-anchor="end" font-size="9.5" fill="#667985" class="mono">UPDATED FROM GITHUB · SELF-HOSTED</text>
</svg>`;
}

async function fetchSignals() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN or GH_TOKEN is required");
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "malang-profile-signals",
    },
    body: JSON.stringify({ query: QUERY, variables: { login: USER } }),
  });
  const payload = await response.json();
  if (!response.ok || payload.errors) {
    throw new Error(`GitHub GraphQL failed: ${JSON.stringify(payload.errors ?? payload)}`);
  }
  return summarizeSignals(payload);
}

async function main() {
  const signals = await fetchSignals();
  await mkdir(resolve(ROOT, "docs/assets"), { recursive: true });
  await writeFile(resolve(ROOT, "assets/contribution-pulse.svg"), buildRadialSvg(signals));
  await writeFile(resolve(ROOT, "docs/assets/contribution-pulse.svg"), buildRadialSvg(signals));
  await writeFile(resolve(ROOT, "assets/signal-board.svg"), buildSignalBoardSvg(signals));
  await writeFile(
    resolve(ROOT, "docs/assets/signals.js"),
    `window.MALANG_SIGNALS = ${JSON.stringify(signals, null, 2)};\n`,
  );
  console.log(
    `signals: ${signals.yearTotal} contributions in ${signals.year}, ${signals.totalStars} stars, ${signals.publicRepos} public repos`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
