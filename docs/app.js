(function () {
  "use strict";

  document.documentElement.classList.add("js");

  const projects = window.ATELIER_PROJECTS || [];
  const promptGroups = window.ATELIER_PROMPTS || [];
  const i18n = window.ATELIER_I18N || { zh: {}, en: {} };
  const signals = window.MALANG_SIGNALS || {
    year: 2026,
    yearTotal: 406,
    rollingTotal: 410,
    publicRepos: 20,
    originalRepos: 13,
    totalStars: 171,
    followers: 2,
    languages: [],
    days: [],
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const state = {
    lang: readStorage("malang-lang") || "zh",
    theme: readStorage("malang-theme") || "obsidian",
    projectIndex: 0,
    promptIndexes: promptGroups.map(() => 0),
    hoveredNode: -1,
  };

  const themes = ["obsidian", "porcelain", "aurora"];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* ignore unavailable storage */
    }
  }

  function resolveKey(source, path) {
    return path.split(".").reduce((value, key) => (value ? value[key] : undefined), source);
  }

  function t(key) {
    return resolveKey(i18n[state.lang], key) ?? key;
  }

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function colorWithAlpha(hex, alpha) {
    const clean = hex.replace("#", "");
    const normalized =
      clean.length === 3
        ? clean
            .split("")
            .map((char) => char + char)
            .join("")
        : clean;
    const value = Number.parseInt(normalized || "ffffff", 16);
    const r = (value >> 16) & 255;
    const g = (value >> 8) & 255;
    const b = value & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function fitCanvas(canvas, wrapper = canvas.parentElement) {
    const rect = wrapper.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const context = canvas.getContext("2d");
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { context, width, height };
  }

  function formatNumber(value) {
    return new Intl.NumberFormat(state.lang === "zh" ? "zh-CN" : "en-US").format(value);
  }

  /* ------------------------------------------------------------ */
  /* Language + theme                                              */
  /* ------------------------------------------------------------ */

  function applyLanguage(lang) {
    state.lang = lang;
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = lang === "zh" ? "Malang — 信号工坊" : "Malang — Signal Atelier";
    const dictionary = i18n[lang] || {};

    $$("[data-i18n]").forEach((element) => {
      const value = resolveKey(dictionary, element.dataset.i18n);
      if (typeof value === "string") element.innerHTML = value;
    });

    const langToggle = $("#langToggle");
    if (langToggle) {
      langToggle.textContent = lang === "zh" ? "EN" : "中文";
      langToggle.setAttribute("aria-label", lang === "zh" ? "Switch to English" : "切换到中文");
    }

    writeStorage("malang-lang", lang);
    renderMethodCards();
    renderProjectRail();
    renderProjectDetail(false);
    renderPromptControls();
    renderPrompt();
    updateSignalNumbers();
    drawPulse();
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    writeStorage("malang-theme", theme);
    const button = $("#themeToggle");
    if (button) {
      const next = themes[(themes.indexOf(theme) + 1) % themes.length];
      button.setAttribute("aria-label", `Switch to ${next} theme`);
    }
    requestAnimationFrame(() => {
      drawHero();
      drawOrrery(0);
      drawPulse();
    });
  }

  /* ------------------------------------------------------------ */
  /* Hero canvas                                                   */
  /* ------------------------------------------------------------ */

  const heroCanvas = $("#heroCanvas");
  const hero = $(".hero");
  const heroNodes = Array.from({ length: 48 }, (_, index) => {
    const seed = Math.sin(index * 91.37) * 43758.5453;
    const rand = seed - Math.floor(seed);
    const seed2 = Math.sin(index * 17.13 + 2.2) * 43758.5453;
    const rand2 = seed2 - Math.floor(seed2);
    return {
      x: rand,
      y: rand2,
      radius: 0.8 + ((index * 7) % 5) * 0.42,
      phase: rand * Math.PI * 2,
      tone: index % 6 === 0 ? "mint" : index % 4 === 0 ? "peach" : "muted",
      drift: 0.45 + rand * 0.8,
    };
  });
  const heroPointer = { x: 0.72, y: 0.38, active: false };

  function drawHero(time = 0) {
    if (!heroCanvas || !hero) return;
    const { context: ctx, width, height } = fitCanvas(heroCanvas, hero);
    const peach = cssVar("--peach");
    const mint = cssVar("--mint");
    const text = cssVar("--text");
    const min = Math.min(width, height);
    ctx.clearRect(0, 0, width, height);

    // Three faint orbit ellipses behind the portrait.
    ctx.save();
    ctx.translate(width * 0.76, height * 0.47);
    ctx.rotate(-0.18);
    [
      [min * 0.38, min * 0.2, 0.22, "peach"],
      [min * 0.48, min * 0.27, 0.12, "mint"],
      [min * 0.58, min * 0.34, 0.08, "muted"],
    ].forEach(([rx, ry, alpha, tone], index) => {
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = colorWithAlpha(tone === "mint" ? mint : tone === "peach" ? peach : text, alpha);
      ctx.setLineDash(index === 1 ? [3, 10] : []);
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    ctx.restore();
    ctx.setLineDash([]);

    const pointerX = heroPointer.x * width;
    const pointerY = heroPointer.y * height;
    const positions = heroNodes.map((node, index) => {
      const driftX = Math.sin(time * 0.00012 * node.drift + node.phase) * 0.018;
      const driftY = Math.cos(time * 0.0001 * node.drift + node.phase) * 0.022;
      let x = (node.x + driftX) * width;
      let y = (node.y + driftY) * height;
      if (heroPointer.active) {
        const dx = x - pointerX;
        const dy = y - pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist < 190 && dist > 0) {
          const pull = (1 - dist / 190) * 13;
          x += (dx / dist) * pull;
          y += (dy / dist) * pull;
        }
      }
      return { ...node, x, y, index };
    });

    // Fine constellation lines.
    ctx.lineWidth = 0.7;
    for (let i = 0; i < positions.length; i += 1) {
      for (let j = i + 1; j < positions.length; j += 1) {
        const a = positions[i];
        const b = positions[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = Math.hypot(dx, dy);
        if (distance < min * 0.17) {
          const alpha = (1 - distance / (min * 0.17)) * 0.16;
          ctx.strokeStyle = colorWithAlpha(a.tone === "mint" || b.tone === "mint" ? mint : text, alpha);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    positions.forEach((node) => {
      const color = node.tone === "mint" ? mint : node.tone === "peach" ? peach : text;
      const alpha = node.tone === "muted" ? 0.34 : 0.68;
      const radius = node.radius;
      if (node.tone !== "muted") {
        const gradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, radius * 8);
        gradient.addColorStop(0, colorWithAlpha(color, 0.25));
        gradient.addColorStop(1, colorWithAlpha(color, 0));
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = colorWithAlpha(color, alpha);
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
      ctx.fill();
    });

    if (heroPointer.active) {
      const gradient = ctx.createRadialGradient(pointerX, pointerY, 0, pointerX, pointerY, 150);
      gradient.addColorStop(0, colorWithAlpha(peach, 0.08));
      gradient.addColorStop(1, colorWithAlpha(peach, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(pointerX, pointerY, 150, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ------------------------------------------------------------ */
  /* Project orrery                                                */
  /* ------------------------------------------------------------ */

  const orreryCanvas = $("#orreryCanvas");
  const orreryWrap = $(".orrery-wrap");
  const orrery = {
    yaw: -0.28,
    pitch: -0.16,
    zoom: 1,
    dragging: false,
    dragStart: { x: 0, y: 0, yaw: 0, pitch: 0 },
    moved: 0,
    lastInteraction: 0,
    hits: [],
    starField: Array.from({ length: 74 }, (_, index) => {
      const seed = Math.sin(index * 38.17 + 1.7) * 43758.5453;
      const seed2 = Math.sin(index * 19.91 + 5.4) * 43758.5453;
      return {
        x: seed - Math.floor(seed),
        y: seed2 - Math.floor(seed2),
        size: 0.4 + ((index * 3) % 4) * 0.36,
        alpha: 0.16 + ((index * 11) % 7) * 0.04,
      };
    }),
  };

  function projectOrbitPoint(angle, radius, ring, yaw, pitch, zoom, cx, cy, scale) {
    const tilt = ring === "inner" ? -0.58 : -0.36;
    const roll = ring === "inner" ? -0.08 : 0.15;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = 0;

    let y1 = y * Math.cos(tilt) - z * Math.sin(tilt);
    let z1 = y * Math.sin(tilt) + z * Math.cos(tilt);
    let x2 = x * Math.cos(roll) - y1 * Math.sin(roll);
    let y2 = x * Math.sin(roll) + y1 * Math.cos(roll);
    const x3 = x2 * Math.cos(yaw) - z1 * Math.sin(yaw);
    const z3 = x2 * Math.sin(yaw) + z1 * Math.cos(yaw);
    const y4 = y2 * Math.cos(pitch) - z3 * Math.sin(pitch);
    const z4 = y2 * Math.sin(pitch) + z3 * Math.cos(pitch);
    const perspective = 2.5 / (2.5 + z4 * 1.05);
    return {
      x: cx + x3 * scale * perspective * zoom,
      y: cy + y4 * scale * perspective * zoom,
      z: z4,
      perspective,
    };
  }

  function drawOrrery(time = 0, delta = 16) {
    if (!orreryCanvas || !orreryWrap) return;
    const { context: ctx, width, height } = fitCanvas(orreryCanvas, orreryWrap);
    const peach = cssVar("--peach");
    const mint = cssVar("--mint");
    const text = cssVar("--text");
    const bg = cssVar("--bg-deep");
    const cx = width * 0.5;
    const cy = height * 0.5;
    const scale = Math.min(width, height) * 0.49;

    if (!orrery.dragging && state.hoveredNode < 0 && !reducedMotion) {
      if (time - orrery.lastInteraction > 1800) {
        orrery.yaw += delta * 0.000085;
      }
    }

    ctx.clearRect(0, 0, width, height);

    // Star field.
    orrery.starField.forEach((star) => {
      ctx.fillStyle = colorWithAlpha(text, star.alpha);
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Soft central halo.
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 0.66);
    halo.addColorStop(0, colorWithAlpha(peach, state.theme === "porcelain" ? 0.1 : 0.17));
    halo.addColorStop(0.45, colorWithAlpha(mint, 0.05));
    halo.addColorStop(1, colorWithAlpha(mint, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 0.66, 0, Math.PI * 2);
    ctx.fill();

    // Orbit rings.
    const rings = [
      { ring: "inner", radius: 0.34, alpha: 0.28, dash: [4, 7] },
      { ring: "outer", radius: 0.47, alpha: 0.18, dash: [] },
      { ring: "inner", radius: 0.18, alpha: 0.12, dash: [] },
    ];
    rings.forEach((ring) => {
      ctx.beginPath();
      for (let i = 0; i <= 72; i += 1) {
        const point = projectOrbitPoint(
          (i / 72) * Math.PI * 2,
          ring.radius,
          ring.ring,
          orrery.yaw,
          orrery.pitch,
          orrery.zoom,
          cx,
          cy,
          scale,
        );
        if (i === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      }
      ctx.closePath();
      ctx.strokeStyle = colorWithAlpha(ring.ring === "inner" ? peach : text, ring.alpha);
      ctx.lineWidth = 1;
      ctx.setLineDash(ring.dash);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Center star.
    const centerPulse = reducedMotion ? 1 : 0.82 + Math.sin(time * 0.0017) * 0.12;
    const centerGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 34 * centerPulse);
    centerGlow.addColorStop(0, colorWithAlpha(peach, 0.95));
    centerGlow.addColorStop(0.24, colorWithAlpha(peach, 0.38));
    centerGlow.addColorStop(1, colorWithAlpha(peach, 0));
    ctx.fillStyle = centerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 34 * centerPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colorWithAlpha("#ffffff", 0.94);
    ctx.beginPath();
    ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();

    const hits = [];
    projects.forEach((project, index) => {
      const radius = project.ring === "inner" ? 0.34 : 0.47;
      const point = projectOrbitPoint(
        (project.angle * Math.PI) / 180,
        radius,
        project.ring,
        orrery.yaw,
        orrery.pitch,
        orrery.zoom,
        cx,
        cy,
        scale,
      );
      const active = index === state.projectIndex;
      const hovered = index === state.hoveredNode;
      const baseRadius = project.kind === "flagship" ? 5.5 : 3.5;
      const nodeRadius = (baseRadius + (active ? 2.4 : 0)) * Math.max(0.72, point.perspective);
      const accent =
        state.theme === "porcelain"
          ? project.accent === "#6bd9c0"
            ? mint
            : peach
          : project.accent || peach;

      // A hairline from the core to each flagship.
      if (project.kind === "flagship") {
        const gradient = ctx.createLinearGradient(cx, cy, point.x, point.y);
        gradient.addColorStop(0, colorWithAlpha(accent, 0.03));
        gradient.addColorStop(1, colorWithAlpha(accent, active ? 0.36 : 0.14));
        ctx.strokeStyle = gradient;
        ctx.lineWidth = active ? 1.2 : 0.8;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
      }

      const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, nodeRadius * 7);
      glow.addColorStop(0, colorWithAlpha(accent, active ? 0.52 : hovered ? 0.38 : 0.2));
      glow.addColorStop(1, colorWithAlpha(accent, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(point.x, point.y, nodeRadius * 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(point.x, point.y, nodeRadius, 0, Math.PI * 2);
      ctx.fill();

      if (active || hovered) {
        ctx.strokeStyle = colorWithAlpha(accent, 0.95);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(point.x, point.y, nodeRadius + 5 + Math.sin(time * 0.003) * 0.8, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (active || hovered) {
        const label = project.name;
        ctx.font = `${active ? "700" : "600"} ${active ? 10.5 : 9}px "JetBrains Mono", ui-monospace, monospace`;
        const metrics = ctx.measureText(label);
        const labelWidth = metrics.width;
        const x = Math.min(width - labelWidth - 18, Math.max(12, point.x + nodeRadius + 9));
        const y = Math.max(22, point.y - 4);
        ctx.fillStyle = colorWithAlpha(bg, active ? 0.76 : 0.5);
        ctx.beginPath();
        ctx.roundRect(x - 5, y - 12, labelWidth + 10, 17, 5);
        ctx.fill();
        ctx.fillStyle = colorWithAlpha(active ? accent : text, active ? 1 : 0.72);
        ctx.fillText(label, x, y);
      } else if (project.kind === "flagship") {
        ctx.font = "600 8px \"JetBrains Mono\", ui-monospace, monospace";
        ctx.fillStyle = colorWithAlpha(text, 0.42);
        ctx.fillText(project.index, point.x + nodeRadius + 7, point.y + 3);
      }

      hits.push({ index, x: point.x, y: point.y, radius: Math.max(14, nodeRadius + 8), depth: point.z });
    });

    orrery.hits = hits.sort((a, b) => b.depth - a.depth);
  }

  function pointerPosition(event, element) {
    const rect = element.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function hitTestOrrery(x, y) {
    for (const hit of orrery.hits) {
      if (Math.hypot(x - hit.x, y - hit.y) <= hit.radius) return hit.index;
    }
    return -1;
  }

  function bindOrreryEvents() {
    if (!orreryWrap || !orreryCanvas) return;

    orreryWrap.addEventListener("pointerdown", (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      const point = pointerPosition(event, orreryWrap);
      orrery.dragging = true;
      orrery.moved = 0;
      orrery.dragStart = { x: point.x, y: point.y, yaw: orrery.yaw, pitch: orrery.pitch };
      orrery.lastInteraction = performance.now();
      orreryWrap.setPointerCapture?.(event.pointerId);
    });

    orreryWrap.addEventListener("pointermove", (event) => {
      const point = pointerPosition(event, orreryWrap);
      if (orrery.dragging) {
        const dx = point.x - orrery.dragStart.x;
        const dy = point.y - orrery.dragStart.y;
        orrery.moved = Math.max(orrery.moved, Math.hypot(dx, dy));
        orrery.yaw = orrery.dragStart.yaw + dx * 0.008;
        orrery.pitch = Math.max(-0.9, Math.min(0.5, orrery.dragStart.pitch + dy * 0.004));
        orrery.lastInteraction = performance.now();
      } else {
        const hovered = hitTestOrrery(point.x, point.y);
        if (hovered !== state.hoveredNode) {
          state.hoveredNode = hovered;
          orreryCanvas.style.cursor = hovered >= 0 ? "pointer" : "grab";
        }
      }
    });

    const finishDrag = (event) => {
      if (!orrery.dragging) return;
      const point = pointerPosition(event, orreryWrap);
      orrery.dragging = false;
      orreryWrap.releasePointerCapture?.(event.pointerId);
      if (orrery.moved < 7) {
        const hit = hitTestOrrery(point.x, point.y);
        if (hit >= 0) selectProject(hit);
      }
    };

    orreryWrap.addEventListener("pointerup", finishDrag);
    orreryWrap.addEventListener("pointercancel", () => {
      orrery.dragging = false;
    });
    orreryWrap.addEventListener("pointerleave", () => {
      if (!orrery.dragging) {
        state.hoveredNode = -1;
        orreryCanvas.style.cursor = "grab";
      }
    });
    orreryWrap.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        const direction = event.deltaY > 0 ? -1 : 1;
        orrery.zoom = Math.max(0.8, Math.min(1.34, orrery.zoom + direction * 0.045));
        orrery.lastInteraction = performance.now();
      },
      { passive: false },
    );
  }

  /* ------------------------------------------------------------ */
  /* Project detail + rail                                         */
  /* ------------------------------------------------------------ */

  function renderProjectRail() {
    const rail = $("#workRail");
    if (!rail) return;
    rail.innerHTML = projects
      .map(
        (project, index) => `<button class="rail-item${index === state.projectIndex ? " is-active" : ""}" type="button" role="tab" aria-selected="${index === state.projectIndex}" data-project-index="${index}">${project.index} · ${project.name}</button>`,
      )
      .join("");
    $$(".rail-item", rail).forEach((button) => {
      button.addEventListener("click", () => selectProject(Number(button.dataset.projectIndex)));
    });
  }

  function renderProjectDetail(animate = true) {
    const project = projects[state.projectIndex];
    if (!project) return;
    const detail = $("#workDetail");
    if (!detail) return;
    if (animate) {
      detail.classList.add("is-switching");
      window.setTimeout(() => detail.classList.remove("is-switching"), 160);
    }

    const cover = $("#detailCover");
    cover.src = project.cover;
    cover.alt = `${project.name} cover`;
    const coverLink = $("#detailCoverLink");
    if (coverLink) coverLink.href = project.links[0]?.url || "#";
    $("#detailKind").textContent = project.kind === "flagship" ? t("work.flagship") : t("work.plugin");
    $("#detailIndex").textContent = project.index;
    $("#detailName").textContent = project.name;
    $("#detailTitle").textContent = project.title[state.lang];
    $("#detailTagline").textContent = project.tagline[state.lang];
    $("#detailDescription").textContent = project.description[state.lang];
    $("#detailFacts").innerHTML = project.facts
      .map(
        (fact) =>
          `<div><dd>${fact.value}</dd><dt>${fact.label[state.lang]}</dt></div>`,
      )
      .join("");
    $("#detailTags").innerHTML = project.tags
      .map((tag) => `<span class="detail-tag">${tag}</span>`)
      .join("");
    $("#detailLinks").innerHTML = project.links
      .map(
        (link) =>
          `<a href="${link.url}" target="_blank" rel="noreferrer">${link.label[state.lang]} <span aria-hidden="true">↗</span></a>`,
      )
      .join("");
    const counter = $("#workCounter");
    if (counter) counter.textContent = `${project.index} / ${String(projects.length).padStart(2, "0")}`;

    $$(".rail-item").forEach((button) => {
      const active = Number(button.dataset.projectIndex) === state.projectIndex;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
    });
  }

  function selectProject(index) {
    if (!projects[index] || index === state.projectIndex) return;
    state.projectIndex = index;
    renderProjectDetail();
  }

  /* ------------------------------------------------------------ */
  /* Prompt foundry                                                */
  /* ------------------------------------------------------------ */

  const promptControls = $("#promptControls");
  const promptPresets = $("#promptPresets");
  const promptText = $("#promptText");
  const promptChips = $("#promptChips");
  const promptStrength = $("#promptStrength");
  const copyState = $("#copyState");
  const PROMPT_PRESETS = [
    { id: "editorial", label: { zh: "编辑肖像", en: "Editorial portrait" }, values: [0, 2, 1, 0, 0, 1] },
    { id: "still", label: { zh: "静物标本", en: "Still life" }, values: [2, 1, 2, 2, 1, 0] },
    { id: "machine", label: { zh: "玻璃机器", en: "Glass machine" }, values: [3, 0, 3, 1, 3, 2] },
    { id: "monument", label: { zh: "建筑纪念", en: "Monument" }, values: [1, 1, 3, 2, 2, 3] },
  ];

  function renderPromptControls() {
    if (!promptControls) return;
    promptControls.innerHTML = promptGroups
      .map(
        (group, groupIndex) => `
          <div class="prompt-group">
            <div class="prompt-label"><span>${String(groupIndex + 1).padStart(2, "0")}</span>${group.label[state.lang]}</div>
            <div class="prompt-options">
              ${group.options
                .map(
                  (option, optionIndex) =>
                    `<button class="prompt-option" type="button" data-group="${groupIndex}" data-option="${optionIndex}" aria-pressed="${state.promptIndexes[groupIndex] === optionIndex}">${option[state.lang]}</button>`,
                )
                .join("")}
            </div>
          </div>`,
      )
      .join("");
    $$(".prompt-option", promptControls).forEach((button) => {
      button.addEventListener("click", () => {
        state.promptIndexes[Number(button.dataset.group)] = Number(button.dataset.option);
        renderPromptControls();
        renderPrompt();
      });
    });
  }

  function buildPrompt() {
    return promptGroups
      .map((group, groupIndex) => group.options[state.promptIndexes[groupIndex]].fragment)
      .join(", ") + ".";
  }

  function renderPrompt() {
    if (!promptText) return;
    promptText.textContent = buildPrompt();
    if (promptChips) {
      promptChips.innerHTML = promptGroups
        .map((group, groupIndex) => {
          const option = group.options[state.promptIndexes[groupIndex]];
          return `<span class="prompt-chip">${group.label[state.lang]} · ${option[state.lang]}</span>`;
        })
        .join("");
    }
    if (promptStrength) promptStrength.textContent = "100%";
    renderPromptDNA();
    renderPromptPresets();
  }

  function renderPromptPresets() {
    if (!promptPresets) return;
    promptPresets.innerHTML = `<span class="preset-label">QUICK START</span>${PROMPT_PRESETS.map((preset) => {
      const active = preset.values.every((value, index) => state.promptIndexes[index] === value);
      return `<button class="preset-btn${active ? " is-active" : ""}" type="button" data-preset="${preset.id}">${preset.label[state.lang]}</button>`;
    }).join("")}`;
    $$(".preset-btn", promptPresets).forEach((button) => {
      button.addEventListener("click", () => {
        const preset = PROMPT_PRESETS.find((item) => item.id === button.dataset.preset);
        if (!preset) return;
        state.promptIndexes = [...preset.values];
        renderPromptControls();
        renderPrompt();
      });
    });
  }

  function renderPromptDNA() {
    const dna = $("#promptDNA");
    if (!dna) return;
    dna.innerHTML = promptGroups
      .map((group, groupIndex) => {
        const optionIndex = state.promptIndexes[groupIndex] ?? 0;
        const height = 28 + ((optionIndex + 1) * 17 + groupIndex * 9) % 66;
        return `
          <div class="dna-cell">
            <span class="dna-track"><span class="dna-fill" style="height:${height}%"></span></span>
            <span class="dna-label">${group.label[state.lang]}</span>
          </div>`;
      })
      .join("");
  }

  function shufflePrompt() {
    state.promptIndexes = promptGroups.map((group, index) => {
      const current = state.promptIndexes[index];
      const alternatives = group.options
        .map((_, optionIndex) => optionIndex)
        .filter((optionIndex) => optionIndex !== current);
      return alternatives[Math.floor(Math.random() * alternatives.length)] ?? 0;
    });
    renderPromptControls();
    renderPrompt();
  }

  async function copyPrompt() {
    const text = buildPrompt();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    if (copyState) {
      copyState.textContent = t("lab.copied");
      window.setTimeout(() => {
        copyState.textContent = "";
      }, 1500);
    }
  }

  /* ------------------------------------------------------------ */
  /* Method cards                                                  */
  /* ------------------------------------------------------------ */

  function renderMethodCards() {
    const grid = $("#methodGrid");
    if (!grid) return;
    const cards = i18n[state.lang].methodCards || [];
    grid.innerHTML = cards
      .map(
        (card) => `
          <article class="method-card">
            <span class="method-number">${card.number}</span>
            <h3>${card.title}</h3>
            <p class="method-zh">${card.zh}</p>
            <p class="method-desc">${card.desc}</p>
            <span class="method-tag">${card.tag}</span>
          </article>`,
      )
      .join("");
  }

  /* ------------------------------------------------------------ */
  /* Contribution pulse                                            */
  /* ------------------------------------------------------------ */

  const pulseCanvas = $("#pulseCanvas");
  const pulseWrap = $(".signals-visual");
  const pulseTooltip = $("#pulseTooltip");
  let pulseCells = [];

  function buildPulseWeeks() {
    const weeks = new Map();
    for (const day of signals.days || []) {
      const date = new Date(`${day.date}T00:00:00Z`);
      const dayOfYear = Math.floor((date - Date.UTC(signals.year, 0, 1)) / 86400000);
      const weekIndex = Math.floor(dayOfYear / 7);
      if (!weeks.has(weekIndex)) weeks.set(weekIndex, []);
      weeks.get(weekIndex).push(day);
    }
    return weeks;
  }

  function pulseColor(count, max, muted = false) {
    const peach = cssVar("--peach");
    const mint = cssVar("--mint");
    if (!count) return colorWithAlpha(cssVar("--text"), 0.06);
    const ratio = count / Math.max(max, 1);
    if (ratio < 0.16) return colorWithAlpha(mint, 0.32);
    if (ratio < 0.34) return colorWithAlpha(mint, 0.55);
    if (ratio < 0.58) return colorWithAlpha(mint, 0.9);
    if (ratio < 0.8) return colorWithAlpha(peach, 0.84);
    return colorWithAlpha(peach, 1);
  }

  function drawPulse() {
    if (!pulseCanvas || !pulseWrap) return;
    const { context: ctx, width, height } = fitCanvas(pulseCanvas, pulseWrap);
    const text = cssVar("--text");
    const peach = cssVar("--peach");
    const mint = cssVar("--mint");
    const dim = cssVar("--dim");
    const cx = width * 0.5;
    const cy = height * 0.5;
    const min = Math.min(width, height);
    const outer = min * 0.39;
    const inner = outer * 0.43;
    const weekCount = 53;
    const sector = (Math.PI * 2) / weekCount;
    const gap = 0.021;
    const weeks = buildPulseWeeks();
    const maxCount = Math.max(1, ...(signals.days || []).map((day) => day.contributionCount));
    const cells = [];
    const k = Math.max(0.66, Math.min(1.18, min / 510));

    ctx.clearRect(0, 0, width, height);

    // Concentric guide rings.
    [inner * 0.86, inner * 1.16, outer * 1.1].forEach((radius, index) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = colorWithAlpha(text, index === 1 ? 0.08 : 0.05);
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Halo.
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, outer * 1.15);
    halo.addColorStop(0, colorWithAlpha(peach, 0.12));
    halo.addColorStop(0.55, colorWithAlpha(mint, 0.05));
    halo.addColorStop(1, colorWithAlpha(mint, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, outer * 1.15, 0, Math.PI * 2);
    ctx.fill();

    for (let week = 0; week < weekCount; week += 1) {
      const start = -Math.PI / 2 + week * sector + gap;
      const end = -Math.PI / 2 + (week + 1) * sector - gap;
      const days = weeks.get(week) || [];
      for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
        const day = days[dayIndex];
        const r0 = inner + ((outer - inner) / 7) * dayIndex + 1.2;
        const r1 = inner + ((outer - inner) / 7) * (dayIndex + 1) - 1.2;
        const count = day?.contributionCount ?? 0;
        ctx.beginPath();
        ctx.arc(cx, cy, r1, start, end);
        ctx.arc(cx, cy, r0, end, start, true);
        ctx.closePath();
        ctx.fillStyle = pulseColor(count, maxCount);
        ctx.fill();
        cells.push({ start, end, r0, r1, day });
      }
    }
    pulseCells = cells;

    // Month labels.
    const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    ctx.font = `700 ${9.5 * k}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillStyle = dim;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let month = 0; month < 12; month += 1) {
      const first = `${signals.year}-${String(month + 1).padStart(2, "0")}-01`;
      const dayOfYear = Math.floor(
        (new Date(`${first}T00:00:00Z`) - Date.UTC(signals.year, 0, 1)) / 86400000,
      );
      const angle = -Math.PI / 2 + ((Math.floor(dayOfYear / 7) + 0.5) / weekCount) * Math.PI * 2;
      const x = cx + Math.cos(angle) * (outer + 26 * k);
      const y = cy + Math.sin(angle) * (outer + 26 * k);
      ctx.fillText(monthNames[month], x, y);
    }

    // Center readout.
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = text;
    ctx.font = `800 ${Math.max(34, 50 * k)}px Manrope, sans-serif`;
    ctx.fillText(String(signals.yearTotal), cx, cy - 8 * k);
    ctx.fillStyle = peach;
    ctx.font = `700 ${Math.max(8, 10 * k)}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText(`${signals.year} CONTRIBUTIONS`, cx, cy + 25 * k);
    ctx.fillStyle = dim;
    ctx.font = `600 ${Math.max(7, 8 * k)}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText("SIGNAL PULSE / 52 WEEKS", cx, cy + 41 * k);

    // Tiny legend.
    ctx.textAlign = "left";
    ctx.font = `600 ${Math.max(7, 8.5 * k)}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillStyle = dim;
    ctx.fillText("LESS", 20, height - 22);
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = pulseColor(i === 0 ? 0 : i * 2.4, maxCount);
      ctx.beginPath();
      ctx.roundRect(58 + i * 18, height - 30, 11, 11, 3);
      ctx.fill();
    }
    ctx.fillStyle = dim;
    ctx.fillText("MORE", 156, height - 22);
    pulseWrap.classList.add("is-live");
  }

  function updatePulseTooltip(event) {
    if (!pulseTooltip || !pulseWrap || !pulseCells.length) return;
    const rect = pulseWrap.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.5;
    const dx = x - cx;
    const dy = y - cy;
    const radius = Math.hypot(dx, dy);
    const outer = Math.min(rect.width, rect.height) * 0.39;
    const inner = outer * 0.43;
    if (radius < inner || radius > outer) {
      pulseTooltip.classList.remove("is-visible");
      return;
    }
    const angle = Math.atan2(dy, dx);
    const normalized = ((angle + Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const week = Math.min(52, Math.floor(normalized / ((Math.PI * 2) / 53)));
    const dayIndex = Math.min(6, Math.floor(((radius - inner) / (outer - inner)) * 7));
    const weeks = buildPulseWeeks();
    const day = (weeks.get(week) || [])[dayIndex];
    if (!day) {
      pulseTooltip.classList.remove("is-visible");
      return;
    }
    pulseTooltip.innerHTML = `<strong>${day.date}</strong><br />${day.contributionCount} contributions`;
    pulseTooltip.style.left = `${x}px`;
    pulseTooltip.style.top = `${y}px`;
    pulseTooltip.classList.add("is-visible");
  }

  function updateSignalNumbers() {
    $$("[data-signal]").forEach((element) => {
      const key = element.dataset.signal;
      if (typeof signals[key] === "number") element.textContent = formatNumber(signals[key]);
    });
    const bars = $("#languageBars");
    const total = $("#languageTotal");
    if (!bars) return;
    const languages = signals.languages || [];
    const max = Math.max(1, ...languages.map((language) => language.count));
    bars.innerHTML = languages
      .slice(0, 5)
      .map(
        (language) => `
          <div class="language-row">
            <span>${language.name}</span>
            <span class="language-track"><span class="language-fill" style="display:block;width:${Math.round((language.count / max) * 100)}%"></span></span>
            <span>${language.count}</span>
          </div>`,
      )
      .join("");
    if (total) total.textContent = `${signals.languageRepos || signals.originalRepos || 0} REPOS`;
  }

  /* ------------------------------------------------------------ */
  /* Interaction + boot                                            */
  /* ------------------------------------------------------------ */

  function bindGlobalEvents() {
    $("#langToggle")?.addEventListener("click", () => {
      applyLanguage(state.lang === "zh" ? "en" : "zh");
    });
    $("#themeToggle")?.addEventListener("click", () => {
      const next = themes[(themes.indexOf(state.theme) + 1) % themes.length];
      applyTheme(next);
    });
    $("#shufflePrompt")?.addEventListener("click", shufflePrompt);
    $("#resetPrompt")?.addEventListener("click", () => {
      state.promptIndexes = promptGroups.map(() => 0);
      renderPromptControls();
      renderPrompt();
    });
    $("#copyPrompt")?.addEventListener("click", copyPrompt);
    window.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT|BUTTON/.test(target.tagName)) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const work = $("#work");
      if (!work) return;
      const rect = work.getBoundingClientRect();
      if (rect.bottom < window.innerHeight * 0.25 || rect.top > window.innerHeight * 0.75) return;
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const next = (state.projectIndex + direction + projects.length) % projects.length;
      selectProject(next);
      event.preventDefault();
    });

    window.addEventListener(
      "pointermove",
      (event) => {
        document.documentElement.style.setProperty("--mx", `${event.clientX}px`);
        document.documentElement.style.setProperty("--my", `${event.clientY}px`);
        if (hero) {
          const rect = hero.getBoundingClientRect();
          heroPointer.x = (event.clientX - rect.left) / Math.max(rect.width, 1);
          heroPointer.y = (event.clientY - rect.top) / Math.max(rect.height, 1);
          heroPointer.active = true;
        }
      },
      { passive: true },
    );
    window.addEventListener("pointerleave", () => {
      heroPointer.active = false;
    });

    window.addEventListener(
      "scroll",
      () => {
        $("#siteNav")?.classList.toggle("is-scrolled", window.scrollY > 24);
        const progress = $("#scrollProgress");
        if (progress) {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
          progress.style.transform = `scaleX(${value.toFixed(4)})`;
        }
        updateActiveSection();
      },
      { passive: true },
    );

    if (pulseWrap) {
      pulseWrap.addEventListener("pointermove", updatePulseTooltip);
      pulseWrap.addEventListener("pointerdown", updatePulseTooltip);
      pulseWrap.addEventListener("pointerleave", () => {
        pulseTooltip?.classList.remove("is-visible");
      });
    }

    let resizeTimer;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        drawHero(performance.now());
        drawOrrery(performance.now(), 0);
        drawPulse();
      }, 100);
    });
  }

  function setupReveal() {
    const elements = $$("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }
    elements.forEach((element, index) => {
      if (element.closest(".hero")) {
        element.style.transitionDelay = `${Math.min(index * 70, 420)}ms`;
      }
    });
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    elements.forEach((element) => observer.observe(element));
  }

  function updateActiveSection() {
    const sections = [
      ["top", document.querySelector(".hero")],
      ["work", $("#work")],
      ["lab", $("#lab")],
      ["method", $("#method")],
      ["signals", $("#signals")],
      ["connect", $("#connect")],
    ].filter(([, element]) => element);
    const probe = window.scrollY + window.innerHeight * 0.34;
    let active = "top";
    for (const [name, element] of sections) {
      if (element.offsetTop <= probe) active = name;
    }
    $$(".section-rail a").forEach((link) => {
      link.classList.toggle("is-active", link.dataset.section === active);
    });
    $$(".nav-links a").forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${active}`);
    });
  }

  let lastFrame = performance.now();
  let heroVisible = true;
  let orreryVisible = true;

  function watchVisibility() {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === hero) heroVisible = entry.isIntersecting;
          if (entry.target === orreryWrap) orreryVisible = entry.isIntersecting;
        });
      },
      { rootMargin: "120px" },
    );
    if (hero) observer.observe(hero);
    if (orreryWrap) observer.observe(orreryWrap);
  }

  function animate(now) {
    const delta = Math.min(50, now - lastFrame);
    lastFrame = now;
    if (!document.hidden) {
      if (heroVisible) drawHero(now);
      if (orreryVisible) drawOrrery(now, delta);
    }
    requestAnimationFrame(animate);
  }

  function boot() {
    renderMethodCards();
    renderProjectRail();
    renderProjectDetail(false);
    renderPromptControls();
    renderPrompt();
    updateSignalNumbers();
    bindGlobalEvents();
    bindOrreryEvents();
    setupReveal();
    watchVisibility();
    updateActiveSection();
    applyTheme(state.theme);
    applyLanguage(state.lang);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        drawHero(performance.now());
        drawOrrery(performance.now(), 0);
        drawPulse();
      });
    }

    if (reducedMotion) {
      drawHero(0);
      drawOrrery(0, 0);
      drawPulse();
    } else {
      requestAnimationFrame(animate);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
