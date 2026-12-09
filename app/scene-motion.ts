const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const composition = [
  [
    { selector: ".work-letter", start: -.49, duration: .43, x: -40, y: 0 },
    { selector: ".hatching", start: -.38, duration: .46, x: 42, y: 0 },
    { selector: ".project-pair figure:first-child", start: -.26, duration: .47, x: -37, y: 24 },
    { selector: ".project-pair figure:last-child", start: -.07, duration: .43, x: 33, y: 12 },
    { selector: ".project-copy", start: .1, duration: .31, x: 0, y: 25 },
  ],
  [
    { selector: ".section-lead h2", start: .83, duration: .33, x: -35, y: -16 },
    { selector: ".section-lead p", start: 1, duration: .32, x: 28, y: 12 },
    { selector: ".catalog-card:nth-child(1)", start: .99, duration: .34, x: -38, y: 22 },
    { selector: ".catalog-card:nth-child(2)", start: 1.15, duration: .32, x: 0, y: 38 },
    { selector: ".catalog-card:nth-child(3)", start: 1.27, duration: .31, x: 38, y: 16 },
    { selector: ".repairs", start: 1.41, duration: .24, x: 0, y: 20 },
  ],
  [
    { selector: ".price-intro", start: 1.86, duration: .39, x: -40, y: 15 },
    { selector: ".price-row", start: 2.03, duration: .29, x: 36, y: 0, stagger: .077 },
  ],
];

export function pinnedScenes(header: HTMLElement | null, enabled: () => boolean, schedule: () => void) {
  const sequence = document.querySelector<HTMLElement>(".chapter-sequence")!;
  const stage = sequence.querySelector<HTMLElement>(".chapter-stage")!;
  const scenes = [...stage.querySelectorAll<HTMLElement>("[data-pin]")].map((section, chapter) => ({
    section,
    panel: section.querySelector<HTMLElement>(".pin-panel")!,
    details: [...section.querySelectorAll<HTMLElement>(".work-after, .card-photo, .price-row")],
    items: composition[chapter].flatMap(track => [...section.querySelectorAll<HTMLElement>(track.selector)].map((element, index) => ({
      element,
      x: track.x,
      y: track.y,
      start: track.start + (track.stagger ?? 0) * index,
      duration: track.duration,
    }))),
  }));
  const destinations = scenes.map(({ items }, chapter) => {
    const assembled = Math.max(...items.map(item => item.start + item.duration));
    const nextTransition = chapter === scenes.length - 1 ? 3 : chapter + .71;
    return (assembled + nextTransition) / 2;
  });
  let top = 0;
  let distance = 0;
  let lastProgress = -1;
  let activeChapter = -1;
  let previousLocation = "";
  const observer = new ResizeObserver(measure);
  for (const scene of scenes) observer.observe(scene.panel);
  if (header) observer.observe(header);

  function jump(index: number, behavior: ScrollBehavior) {
    const start = scrollY + sequence.getBoundingClientRect().top - top;
    window.scrollTo({ top: start + distance * destinations[index] / 3, behavior });
  }

  function chapterFromHash() {
    return scenes.findIndex(({ section }) => "#" + section.id === location.hash);
  }

  function measure() {
    const height = document.documentElement.clientHeight;
    top = header?.offsetHeight ?? 0;
    const available = height - top;
    const wasPinned = distance > 0;
    const candidate = enabled() && available >= 590;
    if (candidate) sequence.setAttribute("data-pinned", "");
    const allow = candidate && scenes.every(({ panel }) => panel.offsetHeight + 20 <= available);
    if (!allow) {
      if (candidate || wasPinned) clear();
      schedule();
      return;
    }
    distance = Math.round(available * 2.1);
    sequence.style.setProperty("--stage-top", top + "px");
    sequence.style.setProperty("--stage-height", available + "px");
    sequence.style.setProperty("--stage-distance", distance + "px");
    sequence.toggleAttribute("data-pinned", true);
    for (const { section } of scenes) section.toggleAttribute("data-pin-active", true);
    if (!wasPinned && chapterFromHash() >= 0) jump(chapterFromHash(), "instant");
    schedule();
  }

  function smooth(value: number) {
    const p = between(value, 0, 1);
    return p * p * (3 - 2 * p);
  }

  function update() {
    if (!distance) return;
    const p = between((top - sequence.getBoundingClientRect().top) / distance * 3, -.7, 3);
    if (p === lastProgress) return;
    lastProgress = p;
    const next = smooth((p - .74) / .52);
    const light = smooth((p - 1.74) / .52);
    const exitWork = smooth((p - .74) / .30);
    const enterServices = smooth((p - .94) / .32);
    const exitServices = smooth((p - 1.74) / .30);
    const enterPrices = smooth((p - 1.94) / .32);
    sequence.style.setProperty("--stage-light", (100 * light).toFixed(2) + "%");
    const weights = [1 - exitWork, enterServices * (1 - exitServices), enterPrices];
    const shifts = [-26 * next, 26 * (1 - next - light), 26 * (1 - light)];
    const chapter = p < 1 ? 0 : p < 2 ? 1 : 2;
    scenes.forEach(({ section, details, items }, index) => {
      section.style.setProperty("--stage-opacity", weights[index].toFixed(3));
      section.style.setProperty("--stage-shift", shifts[index].toFixed(2) + "px");
      if (activeChapter !== chapter) section.inert = index !== chapter;
      const progress = between((p - index - .25) / .49, 0, 1);
      items.forEach(({ element, x, y, start, duration }, itemIndex) => {
        const enter = smooth((p - start) / duration);
        const leave = index === 2 ? 0 : smooth((p - index - .71 - itemIndex * .022) / .27);
        const offset = 1 - enter - leave * .55;
        const opacity = enter * (1 - leave);
        element.setAttribute("data-chapter-item", "");
        element.style.setProperty("--item-opacity", opacity.toFixed(3));
        element.style.setProperty("--item-x", (x * offset).toFixed(2) + "px");
        element.style.setProperty("--item-y", (y * offset - 25 * leave).toFixed(2) + "px");
      });
      details.forEach((detail, detailIndex) => {
        const phase = between(progress * details.length - detailIndex, 0, 1);
        const accent = index === 1 ? Math.sin(Math.PI * phase) ** 2 : phase;
        detail.style.setProperty("--pin-accent", accent.toFixed(3));
      });
    });
    activeChapter = chapter;
  }

  function clear() {
    distance = 0;
    lastProgress = -1;
    activeChapter = -1;
    sequence.removeAttribute("data-pinned");
    for (const property of ["--stage-top", "--stage-height", "--stage-distance", "--stage-light"]) sequence.style.removeProperty(property);
    for (const { section, details, items } of scenes) {
      section.removeAttribute("data-pin-active");
      section.inert = false;
      section.style.removeProperty("--stage-opacity");
      section.style.removeProperty("--stage-shift");
      details.forEach(detail => detail.style.removeProperty("--pin-accent"));
      for (const { element } of items) {
        element.removeAttribute("data-chapter-item");
        for (const name of ["--item-opacity", "--item-x", "--item-y"]) element.style.removeProperty(name);
      }
    }
  }

  function onClick(event: MouseEvent) {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest("a");
    if (!link || link.target) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
    const chapter = scenes.findIndex(({ section }) => "#" + section.id === url.hash);
    if (url.hash !== "#top" && (!distance || chapter < 0)) return;
    event.preventDefault();
    if (location.hash !== url.hash) history.pushState(history.state, "", url.hash);
    previousLocation = location.href;
    if (url.hash === "#top") window.scrollTo({ top: 0, behavior: "auto" });
    else jump(chapter, "smooth");
  }

  function onHashChange() {
    if (location.href === previousLocation) return;
    previousLocation = location.href;
    const chapter = chapterFromHash();
    if (distance && chapter >= 0) jump(chapter, "instant");
  }

  document.addEventListener("click", onClick);
  window.addEventListener("hashchange", onHashChange);
  return {
    measure,
    update,
    disconnect() {
      observer.disconnect();
      document.removeEventListener("click", onClick);
      window.removeEventListener("hashchange", onHashChange);
      clear();
    },
  };
}
export function chairRetreat(hero: HTMLElement | null, enabled: () => boolean, schedule: () => void) {
  const footprint = hero?.querySelector<HTMLElement>(".hero-product");
  const retreat = hero?.querySelector<HTMLElement>(".hero-retreat");
  let mouse: { x: number; y: number } | undefined;
  let listening = false;
  let displacement = 0;
  let timestamp = 0;

  function move(event: PointerEvent) {
    if (event.pointerType !== "mouse" || (event.target instanceof Element && event.target.closest(".swatch, a, button"))) {
      reset();
      return;
    }
    mouse = { x: event.clientX, y: event.clientY };
    schedule();
  }

  function reset() {
    mouse = undefined;
    schedule();
  }

  function profile() {
    const allow = enabled();
    if (allow === listening) return;
    listening = allow;
    if (allow) {
      hero?.addEventListener("pointermove", move, { passive: true });
      hero?.addEventListener("pointerleave", reset);
      window.addEventListener("blur", reset);
    } else {
      disconnect();
    }
  }

  function disconnect() {
    listening = false;
    hero?.removeEventListener("pointermove", move);
    hero?.removeEventListener("pointerleave", reset);
    window.removeEventListener("blur", reset);
    mouse = undefined;
    displacement = 0;
    timestamp = 0;
    retreat?.style.removeProperty("--chair-retreat");
  }

  return {
    profile,
    reset,
    disconnect,
    update() {
      if (!listening || !footprint || !retreat || (!mouse && !displacement)) return;
      const root = document.documentElement.dataset;
      let target = 0;
      if (mouse && root.startup !== "loading" && root.heroEnter === "done" && hero?.dataset.upholsteryTurning !== "true") {
        const rect = footprint.getBoundingClientRect();
        const vertical = Math.max(rect.top - mouse.y, mouse.y - rect.bottom, 0) / 100;
        const horizontal = (mouse.x - rect.left - rect.width / 2) / Math.max(1, rect.width / 2 + 88);
        const reach = 1 - between(Math.abs(horizontal), 0, 1);
        target = -horizontal * 110 * reach ** 2 * between(1 - vertical, 0, 1) ** 2;
      }
      const now = performance.now();
      const delta = timestamp ? between(now - timestamp, 0, 34) : 16;
      const change = target - displacement;
      if (Math.abs(change) < .025) {
        displacement = target;
        timestamp = 0;
      } else {
        displacement += change * (1 - Math.exp(-delta / 180));
        timestamp = now;
        schedule();
      }
      retreat.style.setProperty("--chair-retreat", `${displacement.toFixed(2)}px`);
    },
  };
}
