"use client";

import { useEffect } from "react";
import { startupEvent } from "./startup";

const faqEasing = "cubic-bezier(.22, .61, .36, 1)";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function easeOutPow(t: number, power = 2.1) {
  return 1 - Math.pow(1 - t, power);
}

export function MotionDirector() {
  useEffect(() => {
    const root = document.documentElement;
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointerMq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const coarsePointerMq = window.matchMedia("(pointer: coarse)");
    const desktopMq = window.matchMedia("(min-width: 701px)");

    const header = document.querySelector<HTMLElement>(".masthead");
    const heroSection = document.getElementById("hero");
    const heroLetter = document.querySelector<HTMLElement>(".hero-letter");
    const heroChair = document.querySelector<HTMLElement>(".hero-chair");
    const heroShadow = document.querySelector<HTMLElement>(".hero-shadow");
    const heroContact = document.querySelector<HTMLElement>(".hero-contact");
    const heroFloor = document.querySelector<HTMLElement>(".hero-floor");
    const heroSwatch = document.querySelector<HTMLElement>(".swatch");

    const workSection = document.getElementById("work");
    const workLetter = document.querySelector<HTMLElement>("[data-scrub='work-letter']");
    const workHatch = document.querySelector<HTMLElement>("[data-scrub='work-hatch']");
    const workWipeDiv = document.querySelector<HTMLElement>("[data-scrub='work-wipe'] > div");
    const workWipeImg = document.querySelector<HTMLElement>("[data-scrub='work-wipe'] > div img");
    const workBeforeImg = document.querySelector<HTMLElement>("#work .project-pair figure:first-child > div img");

    const servicesSection = document.getElementById("services");
    const serviceCards = [...document.querySelectorAll<HTMLElement>("#services [data-scrub='card']")];

    const materialsSection = document.getElementById("materials");
    const materialCards = [...document.querySelectorAll<HTMLElement>("#materials [data-scrub='card']")];

    const b2bSection = document.getElementById("b2b");
    const b2bUnits = {
      rear: document.querySelector<HTMLElement>(".business-unit.rear"),
      middle: document.querySelector<HTMLElement>(".business-unit.middle"),
      front: document.querySelector<HTMLElement>(".business-unit.front"),
    };

    const scrubLines = [...document.querySelectorAll<HTMLElement>("[data-scrub='line']")];
    const stepLines = [...document.querySelectorAll<HTMLElement>("[data-scrub='step-line']")];
    const leads = [...document.querySelectorAll<HTMLElement>("[data-scrub='lead']")];
    const counterDowns = [...document.querySelectorAll<HTMLElement>("[data-scrub='counter-down']")];
    const counterUps = [...document.querySelectorAll<HTMLElement>("[data-scrub='counter-up']")];
    const faqList = document.querySelector<HTMLElement>(".faq-list");
    const faqAnimations = new WeakMap<HTMLDetailsElement, Animation>();

    const scrubNodes = [
      heroLetter,
      heroChair,
      heroShadow,
      heroContact,
      heroFloor,
      heroSwatch,
      workLetter,
      workHatch,
      workWipeDiv,
      workWipeImg,
      workBeforeImg,
      ...serviceCards,
      ...materialCards,
      ...leads,
      ...counterDowns,
      ...counterUps,
      b2bUnits.rear,
      b2bUnits.middle,
      b2bUnits.front,
    ].filter((el): el is HTMLElement => Boolean(el));

    const allSections = [...document.querySelectorAll<HTMLElement>("section[data-section-id]")];
    const darkSectionIds = new Set(["work", "services", "materials", "reviews", "request"]);

    let rafId = 0;
    let heroSettleTimer: ReturnType<typeof setTimeout> | undefined;
    let lastTone: string | null = null;

    const isFinePointerDesktop = () => !reducedMq.matches && finePointerMq.matches && !coarsePointerMq.matches;

    function resetAllScrubStyles() {
      for (const el of scrubNodes) {
        if (el.style.transform) el.style.transform = "";
        if (el.style.clipPath) el.style.clipPath = "";
        if (el.style.opacity) el.style.opacity = "";
      }
      for (const line of scrubLines) {
        line.style.removeProperty("--line-p");
      }
      for (const step of stepLines) {
        step.style.removeProperty("--step-p");
      }
    }

    function updateHeaderTone() {
      if (!header) return;
      const headerRect = header.getBoundingClientRect();
      let tone = "cream-top";
      if (window.scrollY > 12) {
        const sampleY = headerRect.bottom + 4;
        let isDarkUnder = false;
        for (const sec of allSections) {
          const r = sec.getBoundingClientRect();
          if (r.top <= sampleY && r.bottom > sampleY) {
            isDarkUnder = darkSectionIds.has(sec.dataset.sectionId ?? "");
            break;
          }
        }
        tone = isDarkUnder ? "light" : "dark";
      }
      if (tone !== lastTone) {
        lastTone = tone;
        header.dataset.tone = tone;
      }
    }

    function updateScrollFrame() {
      rafId = 0;
      updateHeaderTone();
      const vh = window.innerHeight || 900;

      if (reducedMq.matches || document.hidden) return;

      const richDesktop = isFinePointerDesktop();
      const scale = richDesktop ? (desktopMq.matches ? 1 : 0.65) : 0.4;

      // --- BATCHED READS ---
      const heroRect = heroSection?.getBoundingClientRect();
      const workRect = workSection?.getBoundingClientRect();
      const servicesRect = servicesSection?.getBoundingClientRect();
      const materialsRect = materialsSection?.getBoundingClientRect();
      const b2bRect = b2bSection?.getBoundingClientRect();
      const lineRects = scrubLines.map(el => el.getBoundingClientRect());
      const stepRects = stepLines.map(el => el.getBoundingClientRect());
      const leadRects = leads.map(el => el.getBoundingClientRect());
      const counterDownRects = counterDowns.map(el => el.getBoundingClientRect());
      const counterUpRects = counterUps.map(el => el.getBoundingClientRect());

      // --- BATCHED WRITES ---
      // 1. #hero continuous bidirectional depth scrub (fine-pointer desktop)
      if (richDesktop && heroRect && heroRect.bottom > -80) {
        const p = clamp(-heroRect.top / Math.max(heroRect.height, 400), 0, 1);
        if (heroChair) {
          heroChair.style.transform = `translate3d(0, ${(-36 * p * scale).toFixed(2)}px, 0) scale(${(1 - 0.025 * p * scale).toFixed(4)})`;
        }
        if (heroShadow) {
          heroShadow.style.transform = `translate3d(0, ${(-14 * p * scale).toFixed(2)}px, 0)`;
          heroShadow.style.opacity = (0.7 - 0.25 * p).toFixed(3);
        }
        if (heroContact) {
          heroContact.style.transform = `translate3d(0, ${(-14 * p * scale).toFixed(2)}px, 0)`;
          heroContact.style.opacity = (1 - 0.3 * p).toFixed(3);
        }
        if (heroFloor) heroFloor.style.transform = `translate3d(0, ${(22 * p * scale).toFixed(2)}px, 0)`;
        if (heroLetter) heroLetter.style.transform = `translate3d(0, ${(-16 * p * scale).toFixed(2)}px, 0)`;
        if (heroSwatch) heroSwatch.style.transform = `translate3d(0, ${(-48 * p * scale).toFixed(2)}px, 0)`;
      }

      // 2. #work continuous bidirectional wipe + diagonal hatching weave (desktop & mobile)
      if (workRect && workRect.top < vh + 120 && workRect.bottom > -120) {
        const raw = clamp((vh * 0.94 - workRect.top) / (vh * 0.56), 0, 1);
        const e = easeOutPow(raw, 2);
        const clipPct = ((1 - e) * 100).toFixed(1);
        if (workHatch) {
          workHatch.style.clipPath = `inset(0 ${clipPct}% 0 0)`;
        }
        if (workWipeDiv) {
          workWipeDiv.style.clipPath = e >= 0.995 ? "" : `inset(0 ${clipPct}% 0 0)`;
        }
        if (workWipeImg) {
          workWipeImg.style.transform = e >= 0.995 ? "" : `scale(${(1.07 - 0.07 * e).toFixed(4)})`;
        }
        if (workBeforeImg) {
          workBeforeImg.style.transform = e >= 0.995 ? "" : `scale(${(1.04 - 0.04 * e).toFixed(4)})`;
        }
        if (workLetter && richDesktop) {
          workLetter.style.transform = `translate3d(0, ${((1 - e) * 20 * scale).toFixed(2)}px, 0)`;
        }
      }

      // 3. #services 3-card depth drift (desktop bidirectional)
      if (richDesktop && servicesRect && servicesRect.top < vh + 100 && servicesRect.bottom > -100) {
        const prog = clamp((vh * 0.5 - (servicesRect.top + servicesRect.height * 0.5)) / (vh * 0.72), -1, 1);
        serviceCards.forEach((card, i) => {
          const offset = (1 - i) * prog * -16 * scale;
          card.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
        });
      }

      // 4. #materials 3-card depth drift (desktop bidirectional)
      if (richDesktop && materialsRect && materialsRect.top < vh + 100 && materialsRect.bottom > -100) {
        const prog = clamp((vh * 0.5 - (materialsRect.top + materialsRect.height * 0.5)) / (vh * 0.72), -1, 1);
        materialCards.forEach((card, i) => {
          const offset = (1 - i) * prog * 16 * scale;
          card.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
        });
      }

      // 5. #prices / #benefits / #faq hairline rule scaleX scrub (bidirectional)
      scrubLines.forEach((line, index) => {
        const rect = lineRects[index];
        if (rect.top < vh + 80 && rect.bottom > -80) {
          const lp = easeOutPow(clamp((vh * 0.94 - rect.top) / (vh * 0.36), 0, 1), 1.8);
          line.style.setProperty("--line-p", lp.toFixed(3));
        }
      });

      // 6. #process staggered step top-rule scroll draw (bidirectional, always 100% visible)
      stepLines.forEach((step, index) => {
        const rect = stepRects[index];
        if (rect.top < vh + 80 && rect.bottom > -80) {
          const delayShift = index * 0.055;
          const sp = easeOutPow(clamp((vh * (0.93 - delayShift) - rect.top) / (vh * 0.32), 0, 1), 1.7);
          step.style.setProperty("--step-p", sp.toFixed(3));
        }
      });

      // 7. Editorial heading / counterweight column depth parallax (pure translate3d, zero opacity hide)
      if (richDesktop) {
        leads.forEach((el, index) => {
          const r = leadRects[index];
          if (r.top < vh + 100 && r.bottom > -100) {
            const p = clamp((vh * 0.5 - (r.top + r.height * 0.5)) / (vh * 0.75), -1, 1);
            el.style.transform = `translate3d(0, ${(p * 14 * scale).toFixed(2)}px, 0)`;
          }
        });
        counterDowns.forEach((el, index) => {
          const r = counterDownRects[index];
          if (r.top < vh + 100 && r.bottom > -100) {
            const p = clamp((vh * 0.5 - (r.top + r.height * 0.5)) / (vh * 0.75), -1, 1);
            el.style.transform = `translate3d(0, ${(p * 15 * scale).toFixed(2)}px, 0)`;
          }
        });
        counterUps.forEach((el, index) => {
          const r = counterUpRects[index];
          if (r.top < vh + 100 && r.bottom > -100) {
            const p = clamp((vh * 0.5 - (r.top + r.height * 0.5)) / (vh * 0.75), -1, 1);
            el.style.transform = `translate3d(0, ${(p * -13 * scale).toFixed(2)}px, 0)`;
          }
        });
      }

      // 8. #b2b 3-chair layered spatial parallax (desktop + subtle mobile; zero opacity fade)
      if (b2bRect && b2bRect.top < vh + 120 && b2bRect.bottom > -120) {
        const centerOffset = b2bRect.top + b2bRect.height * 0.5 - vh * 0.5;
        const progress = clamp(-centerOffset / (vh * 0.65), -1, 1);
        const depthScale = richDesktop ? scale : 0.35;
        if (b2bUnits.rear) {
          b2bUnits.rear.style.transform = `translate3d(0, ${(progress * -26 * depthScale).toFixed(2)}px, 0)`;
        }
        if (b2bUnits.middle) {
          b2bUnits.middle.style.transform = `translate3d(0, ${(progress * 4 * depthScale).toFixed(2)}px, 0)`;
        }
        if (b2bUnits.front) {
          b2bUnits.front.style.transform = `translate3d(0, ${(progress * 34 * depthScale).toFixed(2)}px, 0)`;
        }
      }
    }

    function scheduleTick() {
      if (rafId) return;
      rafId = requestAnimationFrame(updateScrollFrame);
    }

    function handleHeroStartupReveal() {
      if (reducedMq.matches) {
        root.dataset.heroEnter = "done";
        delete root.dataset.motion;
        return;
      }
      if (root.dataset.startup === "loading") return;
      if (root.dataset.heroEnter === "done" || root.dataset.heroEnter === "play") return;

      if (root.dataset.motion === "armed") {
        requestAnimationFrame(() => {
          if (reducedMq.matches) return;
          root.dataset.heroEnter = "play";
          clearTimeout(heroSettleTimer);
          heroSettleTimer = setTimeout(() => {
            root.dataset.heroEnter = "done";
            delete root.dataset.motion;
          }, 860);
        });
      } else {
        root.dataset.heroEnter = "done";
      }
    }

    function applyProfile() {
      if (reducedMq.matches) {
        root.dataset.motionProfile = "reduced";
        delete root.dataset.motion;
        root.dataset.heroEnter = "done";
        resetAllScrubStyles();
      } else if (isFinePointerDesktop()) {
        root.dataset.motionProfile = "desktop";
      } else {
        root.dataset.motionProfile = "mobile";
        resetAllScrubStyles();
      }
      scheduleTick();
    }

    function onFaqClick(event: MouseEvent) {
      if (reducedMq.matches) return;
      const target = event.target as Element | null;
      const summary = target?.closest("summary");
      const details = summary?.parentElement;
      if (!(details instanceof HTMLDetailsElement)) return;
      const answer = details.querySelector<HTMLElement>("p");
      if (!answer) return;

      event.preventDefault();
      faqAnimations.get(details)?.cancel();

      const isClosing = details.open && details.dataset.closing !== "true";
      const startH = details.open ? answer.getBoundingClientRect().height : 0;

      if (!isClosing) {
        details.open = true;
        delete details.dataset.closing;
        answer.style.height = "";
        answer.style.paddingBottom = "";
        const targetH = answer.scrollHeight;
        const computedPadBottom = getComputedStyle(answer).paddingBottom || "16px";
        answer.style.overflow = "hidden";
        const anim = answer.animate(
          [
            { height: `${startH}px`, paddingBottom: "0px", opacity: 0 },
            { height: `${targetH}px`, paddingBottom: computedPadBottom, opacity: 1 },
          ],
          { duration: 240, easing: faqEasing },
        );
        faqAnimations.set(details, anim);
        anim.onfinish = () => {
          answer.style.height = "";
          answer.style.paddingBottom = "";
          answer.style.overflow = "";
          faqAnimations.delete(details);
        };
        anim.oncancel = () => {
          answer.style.height = "";
          answer.style.paddingBottom = "";
          answer.style.overflow = "";
        };
      } else {
        details.dataset.closing = "true";
        const computedPadBottom = getComputedStyle(answer).paddingBottom || "16px";
        answer.style.overflow = "hidden";
        const anim = answer.animate(
          [
            { height: `${startH}px`, paddingBottom: computedPadBottom, opacity: 1 },
            { height: "0px", paddingBottom: "0px", opacity: 0 },
          ],
          { duration: 210, easing: faqEasing },
        );
        faqAnimations.set(details, anim);
        anim.onfinish = () => {
          details.open = false;
          delete details.dataset.closing;
          answer.style.height = "";
          answer.style.paddingBottom = "";
          answer.style.overflow = "";
          faqAnimations.delete(details);
        };
        anim.oncancel = () => {
          delete details.dataset.closing;
          answer.style.height = "";
          answer.style.paddingBottom = "";
          answer.style.overflow = "";
        };
      }
    }

    function onAnchorClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target) return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;
      // ?intent=...#request links are handled by RequestForm
      if (url.hash === "#request" && url.searchParams.has("intent")) return;

      const id = url.hash.slice(1);
      const target = document.getElementById(id);
      if (!target) return;

      event.preventDefault();
      if (window.location.hash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      const headerH = header?.getBoundingClientRect().height ?? 0;
      const y = id === "top" ? 0 : Math.ceil(window.scrollY + target.getBoundingClientRect().top - headerH + 1);
      window.scrollTo({ top: Math.max(0, y), behavior: reducedMq.matches ? "auto" : "smooth" });
    }

    applyProfile();
    handleHeroStartupReveal();

    document.addEventListener(startupEvent, handleHeroStartupReveal);
    document.addEventListener("click", onAnchorClick);
    window.addEventListener("scroll", scheduleTick, { passive: true });
    window.addEventListener("resize", applyProfile, { passive: true });
    window.addEventListener("hashchange", scheduleTick);
    document.addEventListener("visibilitychange", scheduleTick);
    reducedMq.addEventListener("change", applyProfile);
    finePointerMq.addEventListener("change", applyProfile);
    coarsePointerMq.addEventListener("change", applyProfile);
    desktopMq.addEventListener("change", applyProfile);
    faqList?.addEventListener("click", onFaqClick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(heroSettleTimer);
      resetAllScrubStyles();
      document.removeEventListener(startupEvent, handleHeroStartupReveal);
      document.removeEventListener("click", onAnchorClick);
      window.removeEventListener("scroll", scheduleTick);
      window.removeEventListener("resize", applyProfile);
      window.removeEventListener("hashchange", scheduleTick);
      document.removeEventListener("visibilitychange", scheduleTick);
      reducedMq.removeEventListener("change", applyProfile);
      finePointerMq.removeEventListener("change", applyProfile);
      coarsePointerMq.removeEventListener("change", applyProfile);
      desktopMq.removeEventListener("change", applyProfile);
      faqList?.removeEventListener("click", onFaqClick);
    };
  }, []);

  return null;
}
