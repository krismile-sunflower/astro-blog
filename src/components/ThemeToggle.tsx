import { useEffect, useRef, useState } from "preact/hooks";

type Theme = "dark" | "light";

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type DocumentWithVT = Document & {
  startViewTransition?: (cb: () => void) => ViewTransitionLike;
};

const readStoredTheme = (): Theme | null => {
  try {
    const saved = window.localStorage.getItem("theme");
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
};

const getSystemTheme = (): Theme => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "dark";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const applyDomTheme = (next: Theme, manual: boolean) => {
  const root = document.documentElement;
  root.classList.toggle("dark", next === "dark");
  root.classList.toggle("light", next === "light");
  if (manual) {
    try {
      window.localStorage.setItem("theme", next);
    } catch {}
    root.setAttribute("data-theme", "manual");
  } else {
    root.removeAttribute("data-theme");
  }
};

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");
  const btnRef = useRef<HTMLButtonElement>(null);
  const transitioningRef = useRef(false);

  const performToggle = (origin?: { x?: number; y?: number }) => {
    if (typeof window === "undefined" || transitioningRef.current) return;

    const root = document.documentElement;
    const current: Theme = root.classList.contains("light") ? "light" : "dark";
    const next: Theme = current === "dark" ? "light" : "dark";

    const rect = btnRef.current?.getBoundingClientRect();
    const x =
      typeof origin?.x === "number"
        ? origin.x
        : rect
          ? rect.left + rect.width / 2
          : window.innerWidth / 2;
    const y =
      typeof origin?.y === "number"
        ? origin.y
        : rect
          ? rect.top + rect.height / 2
          : window.innerHeight / 2;

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const doc = document as DocumentWithVT;

    if (!doc.startViewTransition || reduce) {
      applyDomTheme(next, true);
      setTheme(next);
      return;
    }

    transitioningRef.current = true;
    root.classList.add("theme-transitioning");

    try {
      const transition = doc.startViewTransition(() => {
        applyDomTheme(next, true);
        setTheme(next);
      });

      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 480,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {});

      transition.finished.finally(() => {
        root.classList.remove("theme-transitioning");
        transitioningRef.current = false;
      });
    } catch {
      applyDomTheme(next, true);
      setTheme(next);
      root.classList.remove("theme-transitioning");
      transitioningRef.current = false;
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncTheme = () => {
      const saved = readStoredTheme();
      const resolved = saved ?? getSystemTheme();
      applyDomTheme(resolved, Boolean(saved));
      setTheme(resolved);
    };

    syncTheme();

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (!readStoredTheme()) {
        const next = mql.matches ? "dark" : "light";
        applyDomTheme(next, false);
        setTheme(next);
      }
    };

    const onExternalToggle = (e: Event) => {
      const detail = (e as CustomEvent<{ x?: number; y?: number }>).detail;
      performToggle(detail);
    };

    document.addEventListener("astro:after-swap", syncTheme);
    mql.addEventListener("change", onSystemChange);
    window.addEventListener("theme:toggle", onExternalToggle);

    return () => {
      document.removeEventListener("astro:after-swap", syncTheme);
      mql.removeEventListener("change", onSystemChange);
      window.removeEventListener("theme:toggle", onExternalToggle);
    };
  }, []);

  const isDark = theme !== "light";

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={() => performToggle()}
      class="tt-btn"
      aria-label={isDark ? "切换到浅色模式" : "切换到深色模式"}
      title={isDark ? "切换到浅色模式" : "切换到深色模式"}
    >
      <span class="tt-icon-wrap" aria-hidden="true">
        {/* Sun icon */}
        <svg
          class="tt-icon tt-sun"
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.55 1.55M17.55 17.55l1.55 1.55M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.55-1.55M17.55 6.45l1.55-1.55" />
        </svg>
        {/* Moon icon */}
        <svg
          class="tt-icon tt-moon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20.4 14.3A8.6 8.6 0 0 1 9.7 3.6a8.6 8.6 0 1 0 10.7 10.7Z" />
        </svg>
      </span>
      <style>{`
        .tt-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          padding: 0;
          flex-shrink: 0;
          color: var(--text-secondary);
          background: rgba(var(--elevated-rgb), 0.52);
          border: 1px solid var(--border-subtle);
          border-radius: 999px;
          cursor: pointer;
          transition:
            color 180ms ease,
            border-color 180ms ease,
            background 180ms ease,
            transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .tt-btn:hover {
          color: var(--accent);
          border-color: var(--border-default);
          background: rgba(var(--elevated-rgb), 0.92);
        }
        .tt-btn:active {
          transform: scale(0.92);
        }
        .tt-icon-wrap {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 18px;
          height: 18px;
        }
        .tt-icon {
          position: absolute;
          transition:
            transform 360ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 240ms ease;
        }
        html.dark .tt-moon,
        html:not(.light) .tt-moon {
          opacity: 1;
          transform: rotate(0deg) scale(1);
        }
        html.dark .tt-sun,
        html:not(.light) .tt-sun {
          opacity: 0;
          transform: rotate(90deg) scale(0.45);
        }
        html.light .tt-sun {
          opacity: 1;
          transform: rotate(0deg) scale(1);
        }
        html.light .tt-moon {
          opacity: 0;
          transform: rotate(-90deg) scale(0.45);
        }
        @media (prefers-reduced-motion: reduce) {
          .tt-btn,
          .tt-icon {
            transition: none !important;
          }
        }
      `}</style>
    </button>
  );
}
