import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const chromePath =
  process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const url = process.argv[2] || "http://127.0.0.1:8788/";
const port = Number(process.env.CDP_PORT || 9340);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=/tmp/malang-smoke-${port}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

let socket;
let id = 0;
const pending = new Map();
const errors = [];

async function target() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = targets.find((item) => item.type === "page");
      if (page) return page;
    } catch {
      /* starting */
    }
    await sleep(100);
  }
  throw new Error("Chrome target timeout");
}

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const messageId = ++id;
    pending.set(messageId, { resolve, reject });
    socket.send(JSON.stringify({ id: messageId, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || "evaluate failed");
  return result.result.value;
}

async function waitReady() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (await evaluate("document.readyState === 'complete'")) break;
    await sleep(100);
  }
  await evaluate("document.fonts ? document.fonts.ready.then(() => true) : true");
  await sleep(1200);
}

try {
  const page = await target();
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown") {
      errors.push(message.params?.exceptionDetails?.text || "runtime exception");
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params?.type === "error") {
      errors.push(message.params.args?.map((arg) => arg.value ?? arg.description).join(" "));
    }
    if (message.id && pending.has(message.id)) {
      const entry = pending.get(message.id);
      pending.delete(message.id);
      message.error ? entry.reject(new Error(JSON.stringify(message.error))) : entry.resolve(message.result);
    }
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.navigate", { url });
  await waitReady();

  const initialPrompt = await evaluate("document.querySelector('#promptText').textContent");
  assert.match(initialPrompt, /A solitary portrait/);

  await evaluate("document.querySelector('[data-preset=\"machine\"]').click()");
  const presetPrompt = await evaluate("document.querySelector('#promptText').textContent");
  assert.match(presetPrompt, /A small glass machine/);

  await evaluate("document.querySelector('#shufflePrompt').click()");
  const shuffledPrompt = await evaluate("document.querySelector('#promptText').textContent");
  assert.notEqual(shuffledPrompt, presetPrompt);

  await evaluate("document.querySelector('#copyPrompt').click()");
  await sleep(250);
  assert.ok(await evaluate("document.querySelector('#copyState').textContent.length > 0"));

  await evaluate(`(() => {
    const work = document.querySelector('#work');
    window.scrollTo({ top: work.offsetTop, behavior: 'instant' });
  })()`);
  await sleep(300);
  await evaluate("window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))");
  await sleep(500);
  assert.equal(await evaluate("document.querySelector('#detailName').textContent"), "prompt-constraints");

  await evaluate("document.querySelector('#themeToggle').click()");
  await sleep(300);
  assert.equal(await evaluate("document.documentElement.dataset.theme"), "porcelain");

  await evaluate("document.querySelector('#langToggle').click()");
  await sleep(300);
  assert.equal(await evaluate("document.documentElement.lang"), "en");
  assert.equal(await evaluate("document.querySelector('.nav-links a').textContent"), "Work");

  assert.deepEqual(errors, []);
  console.log("site-smoke: presets, shuffle, copy, keyboard, theme and language all passed");
} finally {
  try {
    socket?.close();
  } catch {
    /* ignore */
  }
  chrome.kill("SIGTERM");
}
