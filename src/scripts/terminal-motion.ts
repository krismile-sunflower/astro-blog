import { gsap } from "gsap";

let motionContext: ReturnType<typeof gsap.matchMedia> | null = null;
let hoverController: AbortController | null = null;
let bootFrame = 0;
let bootedKey = "";

const select = <T extends Element>(selector: string) =>
  Array.from(document.querySelectorAll<T>(selector));

function resetMotion() {
  if (bootFrame) {
    cancelAnimationFrame(bootFrame);
    bootFrame = 0;
  }
  motionContext?.revert();
  motionContext = null;
  hoverController?.abort();
  hoverController = null;
}

function scheduleTerminalMotion() {
  const key = `${location.pathname}${location.search}${location.hash}`;

  if (bootFrame) cancelAnimationFrame(bootFrame);
  bootFrame = requestAnimationFrame(() => {
    bootFrame = 0;
    if (bootedKey === key) return;
    bootedKey = key;
    bootTerminalMotion();
  });
}

function bootTerminalMotion() {
  resetMotion();

  const scope = document.querySelector("[data-motion-root]");
  if (!scope) return;

  const ordered = select<HTMLElement>("[data-motion]:not([data-motion='glow'])");
  const glow = select<HTMLElement>("[data-motion='glow']");
  const hoverables = select<HTMLElement>("[data-motion-hover]");

  motionContext = gsap.matchMedia();
  motionContext.add(
    {
      reduce: "(prefers-reduced-motion: reduce)",
      desktop: "(min-width: 768px)",
    },
    (context) => {
      const { reduce } = context.conditions ?? {};
      const animated = [...ordered, ...glow];

      if (reduce) {
        gsap.set(animated, {
          autoAlpha: 1,
          clearProps: "transform,opacity,visibility",
        });
        return;
      }

      const tl = gsap.timeline({
        defaults: { duration: 0.46, ease: "power3.out" },
      });

      if (ordered.length) {
        tl.fromTo(
          ordered,
          {
            autoAlpha: 0,
            y: (_index, target) => target.dataset.motion === "row" ? 6 : 8,
            scale: (_index, target) => target.dataset.motion === "chip" ? 0.985 : 1,
          },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            stagger: { amount: 0.24, from: "start" },
            clearProps: "transform,willChange",
          }
        );
      }

      if (glow.length) {
        gsap.fromTo(
          glow,
          { autoAlpha: 0.45, scale: 0.96 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: 1.8,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          }
        );
      }

      hoverController = new AbortController();
      hoverables.forEach((el) => {
        el.addEventListener(
          "mouseenter",
          () => gsap.to(el, { y: -3, scale: 1.006, duration: 0.2, ease: "power2.out", overwrite: "auto" }),
          { signal: hoverController?.signal }
        );
        el.addEventListener(
          "mouseleave",
          () => gsap.to(el, { y: 0, scale: 1, duration: 0.24, ease: "power2.out", overwrite: "auto" }),
          { signal: hoverController?.signal }
        );
      });
    }
  );
}

document.addEventListener("astro:before-swap", resetMotion);
document.addEventListener("astro:before-swap", () => {
  bootedKey = "";
});
document.addEventListener("astro:page-load", scheduleTerminalMotion);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", scheduleTerminalMotion, { once: true });
} else {
  scheduleTerminalMotion();
}
