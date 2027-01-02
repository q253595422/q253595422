import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const avatar = await readFile(resolve(root, "assets/avatar.jpg"));
const avatarData = `data:image/jpeg;base64,${avatar.toString("base64")}`;

const fontStack =
  "Manrope,ui-sans-serif,-apple-system,BlinkMacSystemFont,'Segoe UI',PingFang SC,Hiragino Sans GB,Microsoft YaHei,sans-serif";
const serifStack =
  "'Instrument Serif','Iowan Old Style',Baskerville,'Songti SC',STSong,Georgia,serif";
const monoStack =
  "'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace";

const banner = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="420" viewBox="0 0 1200 420" role="img" aria-labelledby="banner-title banner-desc">
  <title id="banner-title">Malang — Build tools that feel inevitable.</title>
  <desc id="banner-desc">A dark editorial banner with a portrait medallion, orbital project rings and warm peach and mint accents.</desc>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#071017"/>
      <stop offset=".58" stop-color="#0d1b25"/>
      <stop offset="1" stop-color="#152c36"/>
    </linearGradient>
    <radialGradient id="glow" cx=".8" cy=".46" r=".54">
      <stop offset="0" stop-color="#e8a27c" stop-opacity=".25"/>
      <stop offset=".48" stop-color="#6bd9c0" stop-opacity=".08"/>
      <stop offset="1" stop-color="#6bd9c0" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="peach" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f5c5a8"/>
      <stop offset="1" stop-color="#d47d58"/>
    </linearGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" fill="none" stroke="#e8f2f7" stroke-opacity=".05"/>
    </pattern>
    <clipPath id="portrait-clip"><circle cx="940" cy="204" r="116"/></clipPath>
    <filter id="blur"><feGaussianBlur stdDeviation="42"/></filter>
    <style>
      text{font-family:${fontStack}}
      .serif{font-family:${serifStack}}
      .mono{font-family:${monoStack};letter-spacing:.16em}
      .orbit{transform-box:fill-box;transform-origin:center}
      .orbit-a{animation:orbit 38s linear infinite}
      .orbit-b{animation:orbit 54s linear infinite reverse}
      @keyframes orbit{to{transform:rotate(360deg)}}
      .pulse{animation:pulse 3.6s ease-in-out infinite}
      .pulse-delay{animation-delay:1.3s}
      @keyframes pulse{50%{opacity:.42}}
    </style>
  </defs>
  <rect width="1200" height="420" rx="30" fill="url(#bg)"/>
  <rect width="1200" height="420" rx="30" fill="url(#grid)"/>
  <rect width="1200" height="420" rx="30" fill="url(#glow)"/>
  <circle cx="950" cy="205" r="220" fill="#e8a27c" fill-opacity=".12" filter="url(#blur)"/>
  <path d="M0 344C190 290 330 386 526 342S914 280 1200 352V420H0Z" fill="#6bd9c0" fill-opacity=".045"/>
  <rect x="1" y="1" width="1198" height="418" rx="29" fill="none" stroke="#e7f1f7" stroke-opacity=".15"/>

  <g class="mono" fill="#b5c5cf" font-size="11">
    <text x="64" y="62">MALANG / SIGNAL ATELIER</text>
    <text x="1136" y="62" text-anchor="end">OPEN SOURCE / 2027</text>
  </g>
  <rect x="64" y="82" width="76" height="3" rx="1.5" fill="#e8a27c"/>

  <text x="62" y="170" font-size="68" font-weight="800" letter-spacing="-4" fill="#f4f1e9">Build tools</text>
  <text x="64" y="246" class="serif" font-size="76" font-style="italic" letter-spacing="-2" fill="#f2c2a5">that feel inevitable.</text>
  <text x="66" y="294" font-size="18" font-weight="600" fill="#cfd9e0">AI Agent 工具 · DeepSeek Harness 插件 · 提示词工程 · 多智能体</text>
  <text x="66" y="324" class="mono" font-size="10" fill="#788d9a">FROM IDEA TO INSTALLED · CRAFTED WITH CONSTRAINTS</text>

  <g transform="translate(64 352)">
    <rect width="112" height="32" rx="16" fill="#e8a27c" fill-opacity=".15" stroke="#e8a27c" stroke-opacity=".5"/>
    <text x="56" y="21" text-anchor="middle" font-size="10" font-weight="700" fill="#f2c2a5">20 REPOS</text>
    <rect x="122" width="112" height="32" rx="16" fill="#6bd9c0" fill-opacity=".08" stroke="#6bd9c0" stroke-opacity=".32"/>
    <text x="178" y="21" text-anchor="middle" font-size="10" font-weight="700" fill="#8fe7d7">171 STARS</text>
    <rect x="244" width="138" height="32" rx="16" fill="#f4f1e9" fill-opacity=".04" stroke="#f4f1e9" stroke-opacity=".12"/>
    <text x="313" y="21" text-anchor="middle" font-size="10" font-weight="600" fill="#b4c2cb">406 CONTRIBUTIONS</text>
  </g>

  <!-- orbital portrait -->
  <g>
    <circle class="orbit orbit-a" cx="940" cy="204" r="168" fill="none" stroke="#e8a27c" stroke-opacity=".36" stroke-dasharray="3 9"/>
    <circle class="orbit orbit-b" cx="940" cy="204" r="194" fill="none" stroke="#6bd9c0" stroke-opacity=".2"/>
    <circle cx="940" cy="204" r="138" fill="none" stroke="#e9f1f6" stroke-opacity=".12"/>
    <circle cx="940" cy="204" r="128" fill="#0a131b" stroke="#f2c2a5" stroke-opacity=".54"/>
    <image href="${avatarData}" x="824" y="88" width="232" height="232" preserveAspectRatio="xMidYMid slice" clip-path="url(#portrait-clip)"/>
    <circle cx="940" cy="204" r="116" fill="none" stroke="#f4f1e9" stroke-opacity=".14"/>
    <g>
      <circle class="pulse" cx="811" cy="127" r="7" fill="#e8a27c"/>
      <circle class="pulse pulse-delay" cx="1088" cy="277" r="6" fill="#6bd9c0"/>
      <circle class="pulse" cx="1081" cy="114" r="4" fill="#f2c2a5"/>
      <circle class="pulse pulse-delay" cx="800" cy="282" r="4" fill="#6bd9c0"/>
    </g>
  </g>

  <g class="mono" fill="#6f8390" font-size="9">
    <text x="1136" y="388" text-anchor="end">BUILD WITH CURIOSITY · SHIP WITH CARE</text>
  </g>
</svg>`;

const footer = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="250" viewBox="0 0 1200 250" role="img" aria-labelledby="footer-title">
  <title id="footer-title">Malang — Let's make something that works.</title>
  <defs>
    <linearGradient id="footer-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#081118"/>
      <stop offset="1" stop-color="#132a33"/>
    </linearGradient>
    <radialGradient id="footer-glow">
      <stop offset="0" stop-color="#e8a27c" stop-opacity=".24"/>
      <stop offset="1" stop-color="#e8a27c" stop-opacity="0"/>
    </radialGradient>
    <pattern id="footer-grid" width="30" height="30" patternUnits="userSpaceOnUse">
      <path d="M30 0H0V30" fill="none" stroke="#e8f2f7" stroke-opacity=".045"/>
    </pattern>
    <style>
      text{font-family:${fontStack}}
      .serif{font-family:${serifStack}}
      .mono{font-family:${monoStack};letter-spacing:.16em}
    </style>
  </defs>
  <rect width="1200" height="250" rx="30" fill="url(#footer-bg)"/>
  <rect width="1200" height="250" rx="30" fill="url(#footer-grid)"/>
  <circle cx="1060" cy="124" r="190" fill="url(#footer-glow)"/>
  <circle cx="1060" cy="124" r="118" fill="none" stroke="#e8f2f7" stroke-opacity=".12"/>
  <circle cx="1060" cy="124" r="82" fill="none" stroke="#e8a27c" stroke-opacity=".36" stroke-dasharray="3 9"/>
  <circle cx="1060" cy="124" r="38" fill="#0b1820" stroke="#6bd9c0" stroke-opacity=".52"/>
  <text x="1060" y="131" text-anchor="middle" class="serif" font-size="34" font-style="italic" fill="#f2c2a5">M</text>
  <g class="mono" fill="#8fa4b0" font-size="9">
    <text x="60" y="55">OPEN SOURCE / ALWAYS IN BETA</text>
    <text x="60" y="216">AI AGENT TOOLS · PROMPT SYSTEMS · MULTI-AGENT · LOCAL-FIRST</text>
    <text x="1140" y="216" text-anchor="end">© 2026–2027 MALANG</text>
  </g>
  <text x="58" y="124" font-size="48" font-weight="800" letter-spacing="-2.5" fill="#f4f1e9">Let's make something</text>
  <text x="58" y="178" class="serif" font-size="54" font-style="italic" letter-spacing="-1.4" fill="#f2c2a5">that works.</text>
  <path d="M60 188H264" stroke="#6bd9c0" stroke-opacity=".72" stroke-width="3" stroke-linecap="round"/>
</svg>`;

function pluginCover({ index, titleA, titleB, subtitle, detail, tags, accent, motif }) {
  const soft = accent === "#6bd9c0" ? "#a4efe0" : "#f2c2a5";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540" role="img" aria-labelledby="title desc">
  <title id="title">${titleA} ${titleB} — a DeepSeek Harness plugin experiment</title>
  <desc id="desc">${subtitle}</desc>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#071017"/>
      <stop offset=".56" stop-color="#0c1a23"/>
      <stop offset="1" stop-color="#142c35"/>
    </linearGradient>
    <radialGradient id="glow">
      <stop offset="0" stop-color="${accent}" stop-opacity=".28"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
      <path d="M30 0H0V30" fill="none" stroke="#e8f2f7" stroke-opacity=".05"/>
    </pattern>
    <style>
      text{font-family:${fontStack}}
      .serif{font-family:${serifStack}}
      .mono{font-family:${monoStack};letter-spacing:.15em}
    </style>
  </defs>
  <rect width="960" height="540" rx="32" fill="url(#bg)"/>
  <rect width="960" height="540" rx="32" fill="url(#grid)"/>
  <rect x="1" y="1" width="958" height="538" rx="31" fill="none" stroke="#e8f2f7" stroke-opacity=".14"/>
  <circle cx="746" cy="268" r="220" fill="url(#glow)"/>

  <g class="mono" fill="#b3c5cf" font-size="10.5">
    <text x="52" y="56">MALANG / PLUGIN EXPERIMENT ${index}</text>
    <text x="908" y="56" text-anchor="end">DEEPSEEK HARNESS / CORDIS</text>
  </g>
  <rect x="52" y="78" width="66" height="3" rx="1.5" fill="${accent}"/>

  <text x="50" y="190" class="serif" font-size="82" font-style="italic" fill="#f4f1e9">${titleA}</text>
  <text x="50" y="268" class="serif" font-size="82" font-style="italic" fill="${soft}">${titleB}</text>
  <text x="54" y="316" font-size="17" font-weight="600" fill="#d7e1e6">${subtitle}</text>
  <text x="54" y="344" font-size="12.5" fill="#8ea2ae">${detail}</text>

  <g transform="translate(52 430)">
    ${tags
      .map(
        (tag, tagIndex) => `<rect x="${tagIndex * 126}" width="${tagIndex === 2 ? 136 : 114}" height="31" rx="15.5" fill="${accent}" fill-opacity="${tagIndex === 0 ? 0.14 : 0.06}" stroke="${accent}" stroke-opacity="${tagIndex === 0 ? 0.46 : 0.2}"/>
    <text x="${tagIndex * 126 + (tagIndex === 2 ? 68 : 57)}" y="20" text-anchor="middle" font-size="9.5" font-weight="700" fill="${tagIndex === 0 ? soft : "#aebdc6"}">${tag}</text>`,
      )
      .join("")}
  </g>

  <g transform="translate(592 100)">
    <rect width="320" height="336" rx="26" fill="#0a151d" stroke="#dceaf2" stroke-opacity=".16"/>
    <circle cx="38" cy="36" r="3" fill="${accent}"/>
    <circle cx="50" cy="36" r="3" fill="#f4f1e9" fill-opacity=".28"/>
    <text x="286" y="40" text-anchor="end" class="mono" font-size="7.5" fill="#718692">MODULE / ${index}</text>
    ${motif}
  </g>

  <g class="mono" fill="#7f939f" font-size="9">
    <text x="54" y="494">OPEN SOURCE / MIT</text>
    <text x="906" y="494" text-anchor="end">SMALL TOOLS / DEEP ROOTS</text>
  </g>
</svg>`;
}

const pluginCovers = {
  "plugin-memory.svg": pluginCover({
    index: "05",
    titleA: "DSH",
    titleB: "Memory",
    subtitle: "Persistent memory across sessions",
    detail: "Auto-capture · layered scopes · pinned injection · knowledge cards",
    tags: ["2 STARS", "AUTO-CAPTURE", "MIT"],
    accent: "#6bd9c0",
    motif: `
      <circle cx="160" cy="164" r="54" fill="#0f2429" stroke="#6bd9c0" stroke-opacity=".5"/>
      <circle cx="160" cy="164" r="19" fill="#6bd9c0" fill-opacity=".7"/>
      <path d="M160 164L78 94M160 164L242 94M160 164L72 236M160 164L246 236" stroke="#6bd9c0" stroke-opacity=".28" stroke-width="1.2"/>
      <g fill="#12242c" stroke="#6bd9c0" stroke-opacity=".4">
        <rect x="36" y="64" width="84" height="58" rx="14"/>
        <rect x="200" y="64" width="84" height="58" rx="14"/>
        <rect x="28" y="206" width="88" height="62" rx="14"/>
        <rect x="202" y="206" width="84" height="62" rx="14"/>
      </g>
      <g fill="#dbe7eb" fill-opacity=".66">
        <rect x="50" y="82" width="44" height="5" rx="2.5"/><rect x="50" y="94" width="56" height="4" rx="2"/>
        <rect x="214" y="82" width="44" height="5" rx="2.5"/><rect x="214" y="94" width="56" height="4" rx="2"/>
        <rect x="42" y="224" width="44" height="5" rx="2.5"/><rect x="42" y="236" width="56" height="4" rx="2"/>
        <rect x="216" y="224" width="44" height="5" rx="2.5"/><rect x="216" y="236" width="56" height="4" rx="2"/>
      </g>
      <g fill="#e8a27c"><circle cx="78" cy="94" r="4"/><circle cx="246" cy="236" r="4"/></g>
    `,
  }),
  "plugin-recycle.svg": pluginCover({
    index: "06",
    titleA: "Plugin",
    titleB: "Recycle",
    subtitle: "A second life for removed plugins",
    detail: "Automatic capture · one-click restore · permanent delete",
    tags: ["1 STAR", "RESTORE", "MIT"],
    accent: "#e8a27c",
    motif: `
      <circle cx="160" cy="168" r="92" fill="none" stroke="#e8a27c" stroke-opacity=".3" stroke-dasharray="5 10"/>
      <path d="M160 76A92 92 0 0 1 245 124" fill="none" stroke="#e8a27c" stroke-width="7" stroke-linecap="round"/>
      <path d="M160 260A92 92 0 0 1 75 212" fill="none" stroke="#6bd9c0" stroke-width="7" stroke-linecap="round"/>
      <path d="M235 107L247 127L224 132M85 229L73 209L96 204" fill="none" stroke="#f4f1e9" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>
      <rect x="106" y="122" width="108" height="92" rx="20" fill="#1a1a20" stroke="#e8a27c" stroke-opacity=".55"/>
      <rect x="134" y="146" width="52" height="44" rx="12" fill="#e8a27c" fill-opacity=".74"/>
      <path d="M150 168H170M160 158V178" stroke="#0b151d" stroke-width="4" stroke-linecap="round"/>
    `,
  }),
  "plugin-archive.svg": pluginCover({
    index: "07",
    titleA: "Session",
    titleB: "Archive",
    subtitle: "Keep the past restorable",
    detail: "Archived sessions · restore · permanent delete",
    tags: ["ARCHIVE", "SETTINGS", "MIT"],
    accent: "#f4c2a5",
    motif: `
      <g fill="#14222a" stroke="#f2c2a5" stroke-opacity=".42">
        <rect x="64" y="90" width="192" height="62" rx="16"/>
        <rect x="64" y="164" width="192" height="62" rx="16"/>
        <rect x="64" y="238" width="192" height="54" rx="16"/>
      </g>
      <g fill="#e8a27c"><circle cx="88" cy="121" r="8"/><circle cx="88" cy="195" r="8"/><circle cx="88" cy="265" r="8"/></g>
      <g fill="#dce7eb" fill-opacity=".58">
        <rect x="110" y="112" width="102" height="6" rx="3"/><rect x="110" y="126" width="72" height="5" rx="2.5"/>
        <rect x="110" y="186" width="102" height="6" rx="3"/><rect x="110" y="200" width="72" height="5" rx="2.5"/>
        <rect x="110" y="256" width="102" height="6" rx="3"/><rect x="110" y="270" width="72" height="5" rx="2.5"/>
      </g>
      <circle cx="250" cy="270" r="27" fill="#0d1a22" stroke="#6bd9c0" stroke-opacity=".65"/>
      <path d="M238 270L247 279L263 260" fill="none" stroke="#6bd9c0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    `,
  }),
  "plugin-resize.svg": pluginCover({
    index: "08",
    titleA: "Settings",
    titleB: "Resize",
    subtitle: "Small fix, smoother settings",
    detail: "Scrollable navigation · draggable width · zero friction",
    tags: ["1 STAR", "DSH DESKTOP", "MIT"],
    accent: "#6bd9c0",
    motif: `
      <rect x="46" y="88" width="228" height="198" rx="18" fill="#0e1c24" stroke="#dceaf2" stroke-opacity=".18"/>
      <rect x="46" y="88" width="86" height="198" rx="18" fill="#132730" stroke="#6bd9c0" stroke-opacity=".4"/>
      <path d="M132 88V286" stroke="#e8a27c" stroke-width="2" stroke-dasharray="4 5"/>
      <rect x="124" y="168" width="16" height="38" rx="8" fill="#e8a27c" stroke="#0e1c24" stroke-width="3"/>
      <g fill="#dbe7eb" fill-opacity=".5">
        <rect x="62" y="112" width="52" height="6" rx="3"/><rect x="62" y="130" width="42" height="5" rx="2.5"/><rect x="62" y="148" width="48" height="5" rx="2.5"/>
      </g>
      <g fill="#dbe7eb" fill-opacity=".24">
        <rect x="158" y="114" width="86" height="8" rx="4"/><rect x="158" y="136" width="60" height="6" rx="3"/><rect x="158" y="160" width="96" height="6" rx="3"/><rect x="158" y="184" width="72" height="6" rx="3"/>
      </g>
      <path d="M252 184L282 184M272 174L282 184L272 194" fill="none" stroke="#6bd9c0" stroke-width="3" stroke-linecap="round"/>
      <path d="M252 208L282 208M262 198L252 208L262 218" fill="none" stroke="#6bd9c0" stroke-width="3" stroke-linecap="round"/>
    `,
  }),
};

await writeFile(resolve(root, "assets/profile-banner.svg"), banner);
await writeFile(resolve(root, "assets/profile-footer.svg"), footer);
for (const [name, contents] of Object.entries(pluginCovers)) {
  await writeFile(resolve(root, "assets/covers", name), contents);
}
console.log("profile banner, footer and plugin covers rebuilt");
