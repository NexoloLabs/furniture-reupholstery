const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { mkdir, writeFile } = require("node:fs/promises");
const { chromium } = require("playwright");
const sharp = require("sharp");

const port = 3039;
const origin = `http://127.0.0.1:${port}`;
const sizes = [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [430, 932], [390, 844], [360, 740]];
const ids = ["hero", "work", "services", "prices", "materials", "benefits", "b2b", "process", "reviews", "warranty", "faq", "request"];
const photo = { name: "divan.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==", "base64") };
const invalidFile = { name: "description.txt", mimeType: "text/plain", buffer: Buffer.from("test") };
const folder = "artwork/qa";

async function waitForServer() {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      if ((await fetch(origin, { signal: AbortSignal.timeout(1500) })).ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 400));
  }
  throw new Error("Next.js did not respond on loopback.");
}

async function inspectSections(page, width) {
  const sections = [];
  for (const id of ids) {
    const section = page.locator(`#${id}`);
    await section.scrollIntoViewIfNeeded();
    await section.locator("img").evaluateAll(images => Promise.all(images.map(image => {
      image.loading = "eager";
      return image.decode();
    })));
    const state = await section.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      const images = [...element.querySelectorAll("img")];
      return { w: Math.round(bounds.width), h: Math.round(bounds.height), images: images.length, hasOverflow: bounds.right > innerWidth + 1 };
    });
    assert.ok(!state.hasOverflow, `${width} ${id} extends beyond viewport`);
    assert.ok(state.h > 0);
    sections.push({ id, ...state });
    await section.screenshot({ path: `${folder}/sections/${width}-${id}.png` });
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${folder}/page-${width}.png`, fullPage: true });
  await page.screenshot({ path: `${folder}/hero-${width}.png` });
  return sections;
}

async function inspectInteractions(page, context, width) {
  await page.locator(".skip").focus();
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(".brand").evaluate(element => element === document.activeElement), true);
  if (width <= 800) {
    await page.getByRole("button", { name: "Меню" }).press("Enter");
    const mobile = page.getByRole("navigation", { name: "Мобильное меню" });
    assert.ok(await mobile.isVisible());
    await page.keyboard.press("Escape");
    assert.ok(!(await mobile.isVisible()));
    await page.getByRole("button", { name: "Меню" }).click();
    await mobile.getByRole("link", { name: "Услуги" }).click();
  } else {
    await page.getByRole("navigation", { name: "Основное меню" }).getByRole("link", { name: "Услуги" }).click();
  }
  assert.equal(new URL(page.url()).hash, "#services");
  for (const accordion of await page.locator("#faq details").all()) {
    await accordion.locator("summary").press("Enter");
    assert.ok(await accordion.getAttribute("open") !== null);
    await accordion.locator("summary").press("Enter");
    assert.equal(await accordion.getAttribute("open"), null);
  }
  for (const link of await page.locator("a[href*='intent=']").all()) {
    const url = new URL(await link.getAttribute("href"), origin);
    await link.click();
    assert.equal(await page.locator("#request-intent").inputValue(), url.searchParams.get("intent"));
    if (url.searchParams.has("item")) {
      assert.equal(await page.locator("#request-item").inputValue(), url.searchParams.get("item"));
    }
  }
  await page.locator("#request-intent").selectOption("Оценка по фото");
  await page.locator("#request-item").selectOption("");
  const submit = page.getByRole("button", { name: "Подготовить заявку" });
  await submit.click();
  assert.ok(await page.getByText("Выберите изделие.", { exact: true }).isVisible());
  assert.equal(await page.locator("#request-item").getAttribute("aria-invalid"), "true");
  await page.locator("#services").getByRole("link", { name: "Узнать стоимость" }).first().click();
  assert.equal(await page.locator("#request-item").inputValue(), "Прямой диван");
  await submit.click();
  assert.ok(await page.getByText("Опишите задачу минимум в 8 символах.").isVisible());
  await page.getByLabel("Опишите задачу").fill("Износилась обивка, просела одна сторона сиденья.");
  await page.locator("#request-photos").setInputFiles(invalidFile);
  assert.ok(await page.getByText("Некоторые фото не добавлены.", { exact: false }).isVisible());
  await page.locator("#request-photos").setInputFiles(Array.from({ length: 7 }, (_, index) => ({ ...photo, name: `photo-${index}.png` })));
  assert.equal(await page.locator(".file-list li").count(), 6);
  await page.getByRole("button", { name: "Убрать photo-0.png" }).click();
  assert.equal(await page.locator(".file-list li").count(), 5);
  await page.locator("#request-photos").setInputFiles(photo);
  assert.equal(await page.locator(".file-list li").count(), 6);
  await page.getByRole("link", { name: "Попросить подобрать материал" }).click();
  assert.equal(await page.locator("#request-intent").inputValue(), "Подбор обивки");
  assert.ok((await page.getByLabel("Опишите задачу").inputValue()).startsWith("Износилась"));
  await submit.click();
  const dialog = page.getByRole("dialog");
  assert.ok(await dialog.isVisible());
  const summary = await dialog.getByLabel("Текст заявки").inputValue();
  assert.ok(summary.includes("Вторая форма") && summary.includes("Фото: 6"));
  await dialog.getByRole("button", { name: "Скопировать текст" }).click();
  assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n"), summary);
  await page.screenshot({ path: `${folder}/contact-${width}.png` });
  assert.equal(await dialog.getByRole("link", { name: /Telegram/ }).getAttribute("href"), "https://t.me/+79999999999");
  assert.equal(await dialog.getByRole("link", { name: /MAX/ }).getAttribute("href"), "https://web.max.ru/");
  const whatsapp = dialog.getByRole("link", { name: /WhatsApp/ });
  assert.equal(await whatsapp.getAttribute("href"), "https://wa.me/79999999999");
  await dialog.getByRole("checkbox").check();
  assert.equal(new URL(await whatsapp.getAttribute("href")).searchParams.get("text"), summary);
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    assert.ok(await dialog.evaluate(element => element.contains(document.activeElement) || document.activeElement === document.body));
  }
  await page.keyboard.press("Escape");
  assert.ok(!(await dialog.isVisible()));
  assert.ok(await submit.evaluate(element => element === document.activeElement));
  assert.ok((await page.getByLabel("Опишите задачу").inputValue()).startsWith("Износилась"));
  await submit.click();
  await dialog.getByRole("button", { name: "Закрыть диалог" }).click();
  assert.ok(!(await dialog.isVisible()));
  assert.equal(context.pages().length, 1);
}

async function inspectLayers(page) {
  for (const selector of [".hero-chair", ".hero-shadow", ".hero-letter", ".swatch", ".work-letter", ".business-unit.rear", ".business-unit.middle", ".business-unit.front"]) {
    const element = page.locator(selector);
    const before = await element.boundingBox();
    await element.evaluate(node => { node.style.visibility = "hidden"; node.style.translate = "19px 0"; });
    assert.ok(!(await element.isVisible()));
    assert.equal(Math.round((await element.boundingBox()).x - before.x), 19);
    await element.evaluate(node => { node.style.visibility = ""; node.style.translate = ""; });
    assert.ok(await element.isVisible());
  }
}

async function atlases() {
  for (const rows of [[1920, 1440, 1024], [768, 430], [390, 360]]) {
    for (let start = 0; start < ids.length; start += 4) {
      const group = ids.slice(start, start + 4);
      const tiles = [];
      let top = 0;
      for (const id of group) {
        let height = 0;
        const buffers = [];
        for (const width of rows) {
          const bitmap = await sharp(`${folder}/sections/${width}-${id}.png`).resize({ width: 345, height: 515, fit: "inside" }).png().toBuffer({ resolveWithObject: true });
          height = Math.max(height, bitmap.info.height);
          buffers.push(bitmap.data);
        }
        buffers.forEach((input, column) => tiles.push({ input, left: column * 350, top }));
        top += height + 10;
      }
      await sharp({ create: { width: rows.length * 350, height: top, channels: 3, background: "#aaa095" } }).composite(tiles).png().toFile(`${folder}/atlas-${rows[0]}-${start}.png`);
    }
  }
}

async function run() {
  const summary = [];
  await mkdir(`${folder}/sections`, { recursive: true });
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], { stdio: "inherit" });
  let browser;
  try {
    await waitForServer();
    browser = await chromium.launch({ executablePath: process.env.FORMA_CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--no-sandbox", "--no-proxy-server"] });
    for (const [width, height] of sizes) {
      const context = await browser.newContext({ viewport: { width, height }, permissions: ["clipboard-read", "clipboard-write"] });
      const page = await context.newPage();
      const failures = [];
      page.on("pageerror", error => failures.push(error.message));
      page.on("console", message => { if (message.type() === "error") failures.push(`${message.text()} ${message.location().url}`); });
      page.on("response", response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
      page.on("requestfailed", request => {
        const reason = request.failure().errorText;
        if (reason === "net::ERR_ABORTED" && request.resourceType() === "image") return;
        failures.push(`${reason} ${request.url()}`);
      });
      await page.goto(origin, { waitUntil: "networkidle" });
      assert.equal(await page.title(), "Вторая форма — мастерская мягкой мебели");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.ok(await page.evaluate(async () => {
        const family = getComputedStyle(document.body).fontFamily.split(",")[0];
        return (await document.fonts.load(`600 18px ${family}`, "Кириллица")).some(font => font.status === "loaded");
      }));
      const sections = await inspectSections(page, width);
      await inspectLayers(page);
      await inspectInteractions(page, context, width);
      assert.deepEqual(failures, []);
      summary.push({ width, height, sections, layers: "passed", interactions: "passed", errors: failures });
      console.log(`${width}×${height}: ${sections.length} sections, layers, interactions and contact dialog passed`);
      await context.close();
    }
    await writeFile(`${folder}/verification.json`, JSON.stringify(summary, null, 2));
    await atlases();
  } finally {
    await browser?.close();
    server.kill();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
