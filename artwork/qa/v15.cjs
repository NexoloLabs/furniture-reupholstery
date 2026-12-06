const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { mkdir, writeFile } = require("node:fs/promises");
const { chromium } = require("playwright");
const sharp = require("sharp");

const port = Number(process.env.FORMA_QA_PORT ?? 3046);
const origin = `http://127.0.0.1:${port}`;
const sizes = [[1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],[768,1024],[430,932],[390,844],[360,740],[360,620]];
const folder = "artwork/qa/v15";
const feet = [[.025,.881],[.362,.994],[.577,.828],[.972,.932]];

async function load(page) {
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll(".masthead img, #hero img")].map(image => image.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function glyphCoverage(page, width, height) {
  const letter = page.locator(".hero-letter");
  const before = await letter.screenshot();
  await page.locator(".hero-chair").evaluate(node => { node.style.visibility = "hidden"; });
  const revealed = await letter.screenshot();
  await page.locator(".hero-chair").evaluate(node => { node.style.visibility = ""; });
  const current = await sharp(before).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const full = await sharp(revealed).removeAlpha().raw().toBuffer();
  const { width: w, height: h, channels } = current.info;
  const bands = { upper: { glyphPx: 0, hiddenPx: 0 }, lower: { glyphPx: 0, hiddenPx: 0 } };
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) {
    const band = y < h / 2 ? bands.upper : bands.lower;
    for (let x = 0; x < w; x++) {
      const position = (y * w + x) * channels;
      if (full[position] > 45 || full[position + 1] > 45 || full[position + 2] > 45) continue;
      band.glyphPx++;
      if (current.data[position] - full[position] < 35) continue;
      band.hiddenPx++;
      x0 = Math.min(x0,x); x1 = Math.max(x1,x); y0 = Math.min(y0,y); y1 = Math.max(y1,y);
    }
  }
  await writeFile(`${folder}/heading-${width}x${height}-revealed.png`, revealed);
  await writeFile(`${folder}/heading-${width}x${height}-rendered.png`, before);
  return { ...bands, bounds: x0 === w ? null : [x0/w,y0/h,x1/w,y1/h].map(value => +value.toFixed(3)) };
}

async function pointDetails(page, width, height, heroImage) {
  const stage = page.locator(".business-photo");
  await stage.scrollIntoViewIfNeeded();
  await stage.locator("img").evaluateAll(images => Promise.all(images.map(image => {
    image.loading = "eager";
    return image.decode();
  })));
  const business = await stage.screenshot({ path: `${folder}/business-${width}x${height}.png` });
  const scene = await stage.boundingBox();
  const points = [];
  for (const [index, unit] of (await stage.locator(".business-unit").all()).entries()) {
    const rect = await unit.boundingBox();
    points.push({ index, feet: feet.map(([x, y]) => [rect.x - scene.x + rect.width * x, rect.y - scene.y + rect.height * y].map(Math.round)) });
  }
  await stage.locator(".business-shadow").evaluateAll(nodes => nodes.forEach(node => { node.style.visibility = "hidden"; }));
  const bare = await stage.screenshot();
  await stage.locator(".business-shadow").evaluateAll(nodes => nodes.forEach(node => { node.style.visibility = ""; }));
  const current = await sharp(business).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const noShadow = await sharp(bare).removeAlpha().raw().toBuffer();
  for (const unit of points) {
    unit.shadowNearFoot = unit.feet.map(([x,y]) => {
      let difference = 0;
      for (let sy = y - 2; sy <= y + 3; sy++) for (let sx = x - 3; sx <= x + 3; sx++) {
        const index = (sy * current.info.width + sx) * current.info.channels;
        difference = Math.max(difference, noShadow[index] - current.data[index]);
      }
      return difference;
    });
  }
  const left = Math.max(0, Math.round(heroImage.x - 25));
  const top = Math.round(heroImage.y + heroImage.height * .88);
  await sharp(`${folder}/initial-${width}x${height}.png`).extract({ left, top, width: Math.min(width-left, Math.round(heroImage.width + 75)), height: Math.min(height-top, Math.max(22,Math.round(heroImage.height * .20))) }).png().toFile(`${folder}/hero-contact-${width}x${height}.png`);
  return points;
}

async function compositionMetrics(page, geometry) {
  const { mainArt, swatch, cta, width } = geometry;
  const image = page.locator(".hero-chair img");
  const source = await image.evaluate(node => node.currentSrc);
  const response = await page.request.get(source);
  const { data, info } = await sharp(await response.body()).ensureAlpha()
    .resize(Math.round(mainArt.width), Math.round(mainArt.height), { fit: "fill" })
    .raw().toBuffer({ resolveWithObject: true });
  const radius = await page.locator(".swatch").evaluate(node => parseFloat(getComputedStyle(node).borderTopLeftRadius));
  let visiblePixels = 0;
  let coveredPixels = 0;
  let sumX = 0;
  let leftAtCta = Infinity;
  let visibleMinX = Infinity;
  let visibleMaxX = -Infinity;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] < 170) continue;
      const screenX = mainArt.x + x;
      const screenY = mainArt.y + y;
      const cx = Math.max(swatch.x + radius, Math.min(screenX, swatch.right - radius));
      const cy = Math.max(swatch.y + radius, Math.min(screenY, swatch.bottom - radius));
      const cardCoversPixel = Math.hypot(screenX - cx, screenY - cy) <= radius;
      if (cardCoversPixel) {
        coveredPixels++;
        continue;
      }
      if (screenY >= cta.y && screenY <= cta.bottom) leftAtCta = Math.min(leftAtCta, screenX);
      visibleMinX = Math.min(visibleMinX, screenX);
      visibleMaxX = Math.max(visibleMaxX, screenX);
      sumX += screenX;
      visiblePixels++;
    }
  }
  return {
    leftInset: +cta.x.toFixed(1), rightInset: +(width - swatch.right).toFixed(1),
    chairVisibleX: [visibleMinX / width, visibleMaxX / width].map(value => +value.toFixed(3)),
    silhouetteCenterX: +(sumX / visiblePixels / width).toFixed(3),
    alphaSilhouetteCoveredByCard: coveredPixels,
    chairClearanceAtCta: Number.isFinite(leftAtCta) ? +(leftAtCta - cta.right).toFixed(1) : null,
  };
}

async function fit(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  try {
    await load(page);
    const geometry = await page.evaluate(() => {
      function rect(selector) {
        const box = document.querySelector(selector).getBoundingClientRect();
        return { x: box.x, y: box.y, width: box.width, height: box.height, right: box.right, bottom: box.bottom };
      }
      const cta = document.querySelector(".hero-copy .action");
      const box = cta.getBoundingClientRect();
      const points = [[.5,.5],[.18,.5],[.82,.5],[.5,.25],[.5,.75]];
      return {
        scrollY, width: visualViewport.width, height: visualViewport.height, scrollWidth: document.documentElement.scrollWidth,
        header: rect(".masthead"), hero: rect("#hero"), brand: rect(".brand"), nav: rect(innerWidth <= 800 ? ".menu-toggle" : ".desktop-nav"),
        heading: rect(".hero-letter"), mainArt: rect(".hero-chair"), swatch: rect(".swatch"), supportingCopy: rect(".hero-copy"), cta: rect(".hero-copy .action"),
        ctaHit: points.every(([x,y]) => cta.contains(document.elementFromPoint(box.x + x*box.width,box.y + y*box.height))),
      };
    });
    await page.screenshot({ path: `${folder}/initial-${width}x${height}.png` });
    assert.equal(geometry.scrollY,0);
    assert.equal(geometry.scrollWidth,width);
    const keys = ["header","hero","brand","nav","heading","mainArt","swatch","supportingCopy","cta"];
    const outside = keys.filter(key => {
      const rect = geometry[key];
      return rect.width < 1 || rect.height < 1 || rect.x < -.5 || rect.y < -.5 || rect.right > width + .5 || rect.bottom > height + .5;
    });
    const composition = await compositionMetrics(page, geometry);
    const overlap = await glyphCoverage(page,width,height);
    await page.evaluate(() => scrollTo(0,0));
    await page.locator(".hero-copy .action").click();
    const ctaAction = new URL(page.url()).hash === "#request" && (await page.locator("#request-intent").inputValue()) === "Оценка по фото";
    const support = await pointDetails(page,width,height,geometry.mainArt);
    return { width, height, outside, ctaAction, geometry, composition, overlap, support };
  } finally { await page.close(); }
}

async function performance(browser, mobile) {
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  await session.send("Network.enable");
  const priorities = [];
  session.on("Network.requestWillBeSent", event => {
    const url = new URL(event.request.url);
    if (url.pathname === "/_next/image" || url.pathname.startsWith("/media/")) priorities.push({ url: url.searchParams.get("url") ?? url.pathname, priority: event.request.initialPriority });
  });
  await session.send("Performance.enable");
  if (mobile) {
    await session.send("Network.emulateNetworkConditions", { offline:false, latency:120, downloadThroughput:200000, uploadThroughput:93750 });
    await session.send("Emulation.setCPUThrottlingRate", { rate:4 });
  }
  await page.addInitScript(() => {
    window.collectV15 = { lcp: null, shift: [], tasks: [], events: [] };
    for (const [type,key] of [["largest-contentful-paint","lcp"],["layout-shift","shift"],["longtask","tasks"],["event","events"]]) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (key === "lcp") window.collectV15.lcp = { time:entry.startTime, size:entry.size, url:entry.url, element:entry.element?.className };
          else if (key !== "shift" || !entry.hadRecentInput) window.collectV15[key].push({ start:entry.startTime, duration:entry.duration, value:entry.value, name:entry.name, interactionId:entry.interactionId });
        }
      }).observe({ type, buffered:true, ...(type === "event" ? {durationThreshold:16} : {}) });
    }
  });
  const results = [];
  for (const cache of ["cold","warm"]) {
    priorities.length = 0;
    await session.send("Network.setCacheDisabled", { cacheDisabled: false });
    if (cache === "cold") await session.send("Network.clearBrowserCache");
    await load(page);
    await page.locator(".hero-copy .action").click();
    await page.waitForTimeout(300);
    const result = await page.evaluate(() => {
      const metrics = window.collectV15;
      const waterfall = performance.getEntriesByType("resource").map(entry => ({
        path:entry.name.replace(location.origin,""), from:entry.initiatorType, start:Math.round(entry.startTime), duration:Math.round(entry.duration), transfer:entry.transferSize, encoded:entry.encodedBodySize,
      }));
      const cls = metrics.shift.reduce((total, entry) => total + entry.value, 0);
      const tbt = metrics.tasks.reduce((total, entry) => total+Math.max(0,entry.duration-50),0);
      return { ...metrics, cls, tbt, waterfall };
    });
    const metrics = (await session.send("Performance.getMetrics")).metrics;
    results.push({ cache, ...result, priorities: [...priorities], chromeMetrics: metrics.filter(metric => ["JSHeapUsedSize","ScriptDuration","TaskDuration","LayoutCount"].includes(metric.name)) });
  }
  await context.close();
  return { device: mobile ? "mobile 390×844, DPR2, 4x CPU, 1.6 Mbit/s, 120ms" : "desktop 1440×900, DPR1, no throttle", results };
}

async function orientation(browser) {
  const page = await browser.newPage({ viewport: { width:390, height:844 } });
  try {
    await load(page);
    const records = [];
    for (const [width,height] of [[844,390],[390,844]]) {
      await page.setViewportSize({ width,height });
      await page.evaluate(async () => {
        await Promise.all([...document.querySelectorAll("#hero img")].map(image => image.decode()));
        scrollTo(0,0);
      });
      const state = await page.evaluate(() => ({
        viewport: [innerWidth,innerHeight],
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
        heroBottom: document.querySelector("#hero").getBoundingClientRect().bottom,
        documentScrolls: document.documentElement.scrollHeight > innerHeight,
      }));
      assert.equal(state.horizontalOverflow,false);
      assert.equal(state.documentScrolls,true);
      if (width < height) assert.ok(state.heroBottom <= height + .5);
      await page.screenshot({path:`${folder}/orientation-${width}x${height}.png`});
      records.push(state);
    }
    return records;
  } finally { await page.close(); }
}

async function run() {
  await mkdir(folder,{ recursive:true });
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",String(port)], { stdio:"inherit" });
  let browser;
  try {
    for (let i=0;i<35;i++) {
      try { if ((await fetch(origin, { signal: AbortSignal.timeout(1000) })).ok) break; } catch {}
      if (i===34) throw new Error("Next.js did not start");
      await new Promise(resolve => setTimeout(resolve,300));
    }
    browser = await chromium.launch({ executablePath:process.env.FORMA_CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", args:["--no-sandbox","--no-proxy-server"] });
    const rotated = await orientation(browser);
    await writeFile(`${folder}/orientation.json`,JSON.stringify(rotated,null,2));
    if (process.argv.includes("--orientation")) return;
    if (process.argv.includes("--adjacent")) {
      const adjacent = [];
      for (const [width,height] of [[700,840],[701,840],[800,900],[801,900],[1599,900],[1600,900]]) {
        const record = await fit(browser,width,height);
        adjacent.push(record);
        console.log(width,height,record.outside,record.composition.chairClearanceAtCta);
      }
      await writeFile(`${folder}/adjacent.json`, JSON.stringify(adjacent,null,2));
      assert.deepEqual(adjacent.flatMap(record => record.outside.map(key => [record.width,key])),[]);
      assert.ok(adjacent.every(record => record.geometry.ctaHit && record.ctaAction));
      assert.ok(adjacent.every(record => record.composition.chairClearanceAtCta === null || record.composition.chairClearanceAtCta > 0));
      return;
    }
    const records = [];
    for (const [width,height] of sizes) {
      const entry = await fit(browser,width,height);
      records.push(entry);
      console.log(width,height,"fit",entry.outside,"y",Math.round(entry.geometry.hero.bottom),"occlusion",entry.overlap.lower.hiddenPx, "cta",entry.ctaAction);
    }
    const measurements = [await performance(browser,false), await performance(browser,true)];
    await writeFile(`${folder}/report.json`,JSON.stringify({ records, measurements },null,2));
    const errors = records.filter(record => record.outside.length || !record.geometry.ctaHit || !record.ctaAction);
    assert.deepEqual(errors.map(record => [record.width,record.height,record.outside]),[]);
    for (const record of records) {
      assert.equal(record.overlap.upper.hiddenPx,0);
      assert.equal(record.overlap.lower.hiddenPx > 0,record.width > 700);
      assert.equal(record.composition.leftInset,record.composition.rightInset);
      assert.equal(record.composition.alphaSilhouetteCoveredByCard > 0,record.width > 700);
      assert.ok(record.composition.chairClearanceAtCta === null || record.composition.chairClearanceAtCta > 0);
      assert.ok(record.support.every(unit => unit.shadowNearFoot.every(value => value > 0)));
    }
  } finally { await browser?.close(); server.kill(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
