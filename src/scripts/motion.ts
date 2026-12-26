import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

let ctx: gsap.Context | null = null;
let listenerController: AbortController | null = null;
let bootFrame = 0;
let bootedKey = "";
const activeRafs = new Set<number>();

function trackRaf(callback: FrameRequestCallback): number {
  const id = requestAnimationFrame((time) => {
    activeRafs.delete(id);
    callback(time);
  });
  activeRafs.add(id);
  return id;
}

function cancelAllRafs(): void {
  activeRafs.forEach((id) => cancelAnimationFrame(id));
  activeRafs.clear();
}

function teardownMotion(): void {
  if (bootFrame) {
    cancelAnimationFrame(bootFrame);
    bootFrame = 0;
  }
  cancelAllRafs();
  ctx?.revert();
  ctx = null;
  listenerController?.abort();
  listenerController = null;
}

function resetForSwap(): void {
  teardownMotion();
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  bootedKey = "";
}

function scheduleMotion(): void {
  const key = `${location.pathname}${location.search}${location.hash}`;
  if (bootFrame) cancelAnimationFrame(bootFrame);
  bootFrame = requestAnimationFrame(() => {
    bootFrame = 0;
    if (bootedKey === key) return;
    bootedKey = key;
    bootMotion();
  });
}

function bootMotion(): void {
  teardownMotion();

  const scope = document.querySelector<HTMLElement>("[data-motion-root]");
  if (!scope) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHoverFine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const heroItems = Array.from(scope.querySelectorAll<HTMLElement>('[data-animate="hero"]'));
  const revealItems = Array.from(scope.querySelectorAll<HTMLElement>('[data-animate="reveal"]'));
  const glows = Array.from(document.querySelectorAll<HTMLElement>(".site-glow"));
  const spotlights = Array.from(scope.querySelectorAll<HTMLElement>("[data-spotlight]"));
  const tilts = Array.from(scope.querySelectorAll<HTMLElement>("[data-tilt]"));
  const magnetics = Array.from(scope.querySelectorAll<HTMLElement>("[data-magnetic]"));

  if (prefersReduced) {
    gsap.set([...heroItems, ...revealItems, ...glows], {
      autoAlpha: 1,
      clearProps: "transform,opacity,visibility,willChange",
    });
    return;
  }

  listenerController = new AbortController();
  const { signal } = listenerController;

  ctx = gsap.context(() => {
    if (heroItems.length) {
      gsap.fromTo(
        heroItems,
        { autoAlpha: 0, y: 18, scale: 0.985 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.52,
          ease: "power3.out",
          stagger: 0.06,
          clearProps: "transform,willChange",
        }
      );
    }

    if (revealItems.length) {
      const passedItems: HTMLElement[] = [];
      const inViewItems: HTMLElement[] = [];
      const belowFoldItems: HTMLElement[] = [];
      const viewportThreshold = window.innerHeight * 0.96;

      revealItems.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0) {
          passedItems.push(el);
        } else if (rect.top < viewportThreshold) {
          inViewItems.push(el);
        } else {
          belowFoldItems.push(el);
        }
      });

      if (passedItems.length) {
        gsap.set(passedItems, {
          autoAlpha: 1,
          clearProps: "transform,opacity,visibility,willChange",
        });
      }

      if (inViewItems.length) {
        gsap.fromTo(
          inViewItems,
          { autoAlpha: 0, y: 16, scale: 0.988 },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.48,
            ease: "power3.out",
            stagger: 0.05,
            delay: heroItems.length ? 0.1 : 0,
            clearProps: "transform,willChange",
          }
        );
      }

      belowFoldItems.forEach((el) => {
        gsap.fromTo(
          el,
          { autoAlpha: 0, y: 20, scale: 0.988 },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.5,
            ease: "power3.out",
            clearProps: "transform,willChange",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          }
        );
      });

      ScrollTrigger.refresh();
    }

    glows.forEach((glow, index) => {
      const dir = index % 2 === 0 ? 1 : -1;
      gsap.to(glow, {
        x: 24 * dir,
        y: -18 * dir,
        scale: index % 2 === 0 ? 1.06 : 0.94,
        duration: 8.5 + index * 2,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
      });
    });

    if (!canHoverFine) return;

    spotlights.forEach((el) => {
      let pending = false;
      let lastX = 0;
      let lastY = 0;

      el.addEventListener(
        "pointermove",
        (event: PointerEvent) => {
          const rect = el.getBoundingClientRect();
          lastX = event.clientX - rect.left;
          lastY = event.clientY - rect.top;
          if (pending) return;
          pending = true;
          trackRaf(() => {
            pending = false;
            el.style.setProperty("--mx", `${lastX.toFixed(1)}px`);
            el.style.setProperty("--my", `${lastY.toFixed(1)}px`);
          });
        },
        { signal, passive: true }
      );
    });

    const maxTilt = 2.2;
    tilts.forEach((el) => {
      const rotateXTo = gsap.quickTo(el, "rotationX", {
        duration: 0.35,
        ease: "power3.out",
      });
      const rotateYTo = gsap.quickTo(el, "rotationY", {
        duration: 0.35,
        ease: "power3.out",
      });

      el.addEventListener(
        "pointerenter",
        () => {
          gsap.set(el, { transformPerspective: 900, transformOrigin: "center center" });
        },
        { signal, passive: true }
      );

      el.addEventListener(
        "pointermove",
        (event: PointerEvent) => {
          const rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
          const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
          rotateXTo(-ny * maxTilt);
          rotateYTo(nx * maxTilt);
        },
        { signal, passive: true }
      );

      el.addEventListener(
        "pointerleave",
        () => {
          rotateXTo(0);
          rotateYTo(0);
        },
        { signal, passive: true }
      );
    });

    const maxPull = 5;
    magnetics.forEach((el) => {
      const xTo = gsap.quickTo(el, "x", {
        duration: 0.32,
        ease: "power3.out",
      });
      const yTo = gsap.quickTo(el, "y", {
        duration: 0.32,
        ease: "power3.out",
      });

      el.addEventListener(
        "pointermove",
        (event: PointerEvent) => {
          const rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
          const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
          xTo(nx * maxPull);
          yTo(ny * maxPull);
        },
        { signal, passive: true }
      );

      el.addEventListener(
        "pointerleave",
        () => {
          xTo(0);
          yTo(0);
        },
        { signal, passive: true }
      );
    });
  }, scope);
}

document.addEventListener("astro:before-swap", resetForSwap);
document.addEventListener("astro:page-load", scheduleMotion);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", scheduleMotion, { once: true });
} else {
  scheduleMotion();
}
