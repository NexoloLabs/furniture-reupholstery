"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { startupEvent } from "./startup";

const dissolve = "cubic-bezier(.42, 0, .35, 1)";
const upholsteryVariants = ["olive", "terracotta"];

export function UpholsteryMotion({ chairSizes, swatchSizes }: { chairSizes: string; swatchSizes: string }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const animations = useRef<Animation[]>([]);
  const advanceSwatch = useRef<() => void>(() => {});
  const [targets, setTargets] = useState<{ chair: HTMLElement; swatch: HTMLElement }>();

  useEffect(() => {
    const hero = anchor.current?.closest(".hero-set");
    if (!hero) return;
    const chair = hero.querySelector<HTMLElement>(".hero-chair");
    const swatch = hero.querySelector<HTMLElement>(".swatch-photo");
    if (!chair || !swatch) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let attached = false;

    function attach() {
      if (attached || !visible || document.hidden || reduced.matches || document.documentElement.dataset.startup === "loading") {
        return;
      }
      if (chair?.dataset.resourceFallback || swatch?.dataset.resourceFallback) return;
      attached = true;
      setTargets({ chair: chair!, swatch: swatch! });
      observer.disconnect();
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        attach();
      },
      { threshold: 0.12 },
    );
    observer.observe(hero);
    document.addEventListener(startupEvent, attach);
    document.addEventListener("visibilitychange", attach);
    reduced.addEventListener("change", attach);
    return () => {
      observer.disconnect();
      document.removeEventListener(startupEvent, attach);
      document.removeEventListener("visibilitychange", attach);
      reduced.removeEventListener("change", attach);
    };
  }, []);

  useEffect(() => {
    const hero = targets?.chair.closest(".hero-set") as HTMLElement | null;
    if (!hero || !targets) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width: 700px)");
    const layers = [...hero.querySelectorAll<HTMLElement>("[data-upholstery]")];
    const swatchEl = targets.swatch;
    let visible = false;
    let revision = 0;
    let initializing = false;
    let timing = { hold: 2800, fade: 650, beat: 3450, duration: 10350 };

    function sync() {
      const play = visible && !document.hidden && !reduced.matches;
      const now = document.timeline.currentTime;
      for (const animation of animations.current) {
        if (play && animation.playState === "paused") {
          const elapsed = animation.currentTime;
          animation.play();
          if (typeof now === "number" && typeof elapsed === "number") animation.startTime = now - elapsed;
        } else if (!play && animation.playState === "running") {
          animation.pause();
        }
      }
    }

    function stepNextFabric() {
      if (!animations.current.length || reduced.matches) return;
      const { hold, beat, duration } = timing;
      const raw = animations.current[0]?.currentTime;
      const elapsed = (typeof raw === "number" ? raw : 0) % duration;
      let targetMs = 0;
      if (elapsed < beat * 0.75) {
        targetMs = hold;
      } else if (elapsed < beat * 1.75) {
        targetMs = beat + hold;
      } else {
        targetMs = beat * 2 + hold;
      }
      for (const animation of animations.current) {
        animation.currentTime = targetMs;
      }
      sync();
    }

    async function prepare() {
      if (!visible || document.hidden || reduced.matches || initializing || animations.current.length) return;
      initializing = true;
      const attempt = ++revision;
      const images = [...hero!.querySelectorAll<HTMLImageElement>(".hero-chair img, .swatch-photo img")];
      hero!.setAttribute("data-upholstery-state", "loading");
      try {
        await Promise.all(images.map(image => image.decode()));
        if (attempt !== revision) return;
        const hold = mobile.matches ? 3800 : 2800;
        const fade = mobile.matches ? 550 : 650;
        const beat = hold + fade;
        const duration = beat * 3;
        timing = { hold, fade, beat, duration };
        const step = (ms: number, opacity: number, easing = "linear") => ({ offset: ms / duration, opacity, easing });
        const oliveOutStart = beat + hold + fade * 0.15;
        const oliveOutEnd = beat * 2;
        const olive = [
          step(0, 0),
          step(hold, 0, dissolve),
          step(beat, 1),
          step(oliveOutStart, 1, dissolve),
          step(oliveOutEnd, 0),
          step(duration, 0),
        ];
        const terracotta = [
          step(0, 0),
          step(beat + hold, 0, dissolve),
          step(beat * 2, 1),
          step(2 * beat + hold, 1, dissolve),
          step(duration, 0),
        ];

        animations.current = layers.map(layer => {
          const animation = layer.animate(layer.dataset.upholstery === "olive" ? olive : terracotta, { duration, iterations: Infinity });
          animation.pause();
          animation.currentTime = 0;
          return animation;
        });
        hero!.setAttribute("data-upholstery-state", "decoded_or_ready");
        swatchEl.setAttribute("role", "button");
        swatchEl.setAttribute("tabindex", "0");
        swatchEl.setAttribute("aria-label", "Переключить образец обивки");
        swatchEl.dataset.interactive = "true";
        sync();
      } catch {
        if (attempt === revision) hero!.setAttribute("data-upholstery-state", "fallback_ready");
      } finally {
        if (attempt === revision) initializing = false;
      }
    }

    function onSwatchKey(event: KeyboardEvent) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        stepNextFabric();
      }
    }

    function reset() {
      revision++;
      initializing = false;
      animations.current.forEach(animation => animation.cancel());
      animations.current = [];
      hero!.removeAttribute("data-upholstery-state");
      swatchEl.removeAttribute("role");
      swatchEl.removeAttribute("tabindex");
      swatchEl.removeAttribute("aria-label");
      delete swatchEl.dataset.interactive;
    }

    function refresh() {
      reset();
      void prepare();
    }

    function update() {
      sync();
      void prepare();
    }

    swatchEl.addEventListener("click", stepNextFabric);
    swatchEl.addEventListener("keydown", onSwatchKey);

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        update();
      },
      { threshold: 0.12 },
    );
    observer.observe(hero);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", refresh);
    mobile.addEventListener("change", refresh);
    advanceSwatch.current = stepNextFabric;

    return () => {
      observer.disconnect();
      swatchEl.removeEventListener("click", stepNextFabric);
      swatchEl.removeEventListener("keydown", onSwatchKey);
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", refresh);
      mobile.removeEventListener("change", refresh);
      reset();
    };
  }, [targets]);

  return (
    <>
      <span ref={anchor} hidden aria-hidden="true" />
      {targets &&
        ([targets.chair, targets.swatch] as const).map((target, index) =>
          createPortal(
            upholsteryVariants.map(fabric => (
              <div key={fabric} className="upholstery-layer" data-upholstery={fabric} aria-hidden="true">
                <Image
                  src={`/media/${index === 0 ? `hero-${fabric}` : `${fabric}-macro`}.webp`}
                  alt=""
                  fill
                  sizes={index === 0 ? chairSizes : swatchSizes}
                  loading="eager"
                  fetchPriority="low"
                />
              </div>
            )),
            target,
            index === 0 ? "chair" : "swatch",
          ),
        )}
    </>
  );
}
