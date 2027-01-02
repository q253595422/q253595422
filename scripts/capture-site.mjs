import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const CHROME =
  process.env.CHROME_BIN ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const url = process.argv[2] || "http://127.0.0.1:8788/";
const outDir = resolve(process.argv[3] || "/tmp/malang-site-audit");
const port = Number(process.env.CDP_PORT || 9338);
const profile = `/tmp/malang-cdp-profile-${port}`;

const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms));

await mkdir(outDir, { recursive: true });

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

let socket;
let messageId = 0;
const pending = new Map();
const runtimeErrors = [];

async function waitForTarget() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await response.json();
      const page = targets.find((target) => target.type === "page");
      if (page) return page;
    } catch {
      /* browser still starting */
    }
    await sleep(100);
  }
  throw new Error("Timed out waiting for Chrome DevTools target");
}

function send(method, params = {}) {
  return new Promise((resolveSend, rejectSend) => {
    const id = ++messageId;
    pending.set(id, { resolve: resolveSend, reject: rejectSend });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(JSON.stringify(result.exceptionDetails).slice(0, 800));
  }
  return result.result.value;
}

async function waitForReady() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const ready = await evaluate("document.readyState === 'complete'");
    if (ready) break;
    await sleep(100);
  }
  await evaluate("document.fonts ? document.fonts.ready.then(() => true) : true");
  await sleep(1800);
}

async function setViewport(width, height, mobile = false) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  });
}

async function screenshot(name, fullPage = false) {
  let params = { format: "png", captureBeyondViewport: fullPage };
  if (fullPage) {
    const metrics = await send("Page.getLayoutMetrics");
    const width = Math.ceil(metrics.cssContentSize.width);
    const height = Math.ceil(metrics.cssContentSize.height);
    params = {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    };
  }
  const shot = await send("Page.captureScreenshot", params);
  await writeFile(resolve(outDir, `${name}.png`), Buffer.from(shot.data, "base64"));
  console.log(`captured ${name}${fullPage ? " (full page)" : ""}`);
}

async function scrollTo(selector) {
  await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    const y = el.getBoundingClientRect().top + window.scrollY - 84;
    window.scrollTo({ top: y, behavior: "instant" });
    return true;
  })()`);
  await sleep(1000);
}

try {
  const target = await waitForTarget();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolveOpen, rejectOpen) => {
    socket.addEventListener("open", resolveOpen, { once: true });
    socket.addEventListener("error", rejectOpen, { once: true });
  });
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown") {
      runtimeErrors.push(message.params?.exceptionDetails?.text || "Runtime exception");
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params?.type === "error") {
      runtimeErrors.push(
        message.params.args?.map((arg) => arg.value ?? arg.description ?? "").join(" ") || "console.error",
      );
    }
    if (message.id && pending.has(message.id)) {
      const { resolve: resolvePending, reject: rejectPending } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) rejectPending(new Error(JSON.stringify(message.error)));
      else resolvePending(message.result);
    }
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await setViewport(1440, 1000, false);
  await send("Page.navigate", { url });
  await waitForReady();

  await screenshot("desktop-hero");
  await screenshot("desktop-full", true);

  for (const [name, selector] of [
    ["work", "#work"],
    ["lab", "#lab"],
    ["method", "#method"],
    ["signals", "#signals"],
    ["connect", "#connect"],
  ]) {
    await scrollTo(selector);
    await screenshot(`desktop-${name}`);
  }

  // Interaction snapshots: select project 2, then switch theme and language.
  await scrollTo("#work");
  await evaluate(`document.querySelector('.rail-item[data-project-index="1"]')?.click()`);
  await sleep(800);
  await screenshot("desktop-work-constraints");
  await evaluate(`document.querySelector('.rail-item[data-project-index="4"]')?.click()`);
  await sleep(800);
  await screenshot("desktop-work-plugin");
  await evaluate(`document.querySelector('.rail-item[data-project-index="1"]')?.click()`);
  await sleep(500);

  await scrollTo("#lab");
  await evaluate(`document.querySelector('#shufflePrompt')?.click()`);
  await sleep(500);
  await screenshot("desktop-lab-shuffled");

  await evaluate(`document.querySelector('#themeToggle')?.click()`);
  await sleep(800);
  await scrollTo("#top");
  await screenshot("desktop-hero-porcelain");
  await scrollTo("#work");
  await screenshot("desktop-work-porcelain");
  await scrollTo("#lab");
  await screenshot("desktop-lab-porcelain");

  await scrollTo("#top");
  await evaluate(`document.querySelector('#langToggle')?.click()`);
  await sleep(800);
  await screenshot("desktop-hero-porcelain-en");

  await setViewport(390, 844, true);
  await evaluate(`localStorage.removeItem('malang-theme'); localStorage.removeItem('malang-lang'); location.reload()`);
  await waitForReady();
  await screenshot("mobile-hero");
  await scrollTo("#work");
  await screenshot("mobile-work");
  await scrollTo("#lab");
  await screenshot("mobile-lab");
  await scrollTo("#signals");
  await screenshot("mobile-signals");
  await scrollTo(".signals-visual");
  await screenshot("mobile-pulse");
  await scrollTo("#method");
  await screenshot("mobile-method");
  await scrollTo("#connect");
  await screenshot("mobile-connect");
  await scrollTo("#top");
  await screenshot("mobile-full", true);

  if (runtimeErrors.length) {
    console.error(`runtime errors:\n${[...new Set(runtimeErrors)].join("\n")}`);
    process.exitCode = 1;
  } else {
    console.log("runtime check: no page exceptions or console errors");
  }
  console.log(`done -> ${outDir}`);
} finally {
  try {
    socket?.close();
  } catch {
    /* ignore */
  }
  chrome.kill("SIGTERM");
}
