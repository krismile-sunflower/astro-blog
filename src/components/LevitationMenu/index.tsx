import { gsap } from "gsap";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";

const items = [
  { label: "首页", href: "/", match: (p: string) => p === "/" },
  { label: "文章", href: "/blog", match: (p: string) => p.startsWith("/blog") || p.startsWith("/posts") },
  { label: "标签", href: "/tags", match: (p: string) => p.startsWith("/tags") },
  { label: "关于", href: "/about", match: (p: string) => p.startsWith("/about") },
];

export default function LevitationMenu() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string>("/");
  const panelRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback((afterClose?: () => void) => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (reduce || !panel || !backdrop) {
      setOpen(false);
      afterClose?.();
      return;
    }
    gsap.killTweensOf([panel, backdrop]);
    gsap
      .timeline({
        onComplete: () => {
          setOpen(false);
          afterClose?.();
        },
      })
      .to(panel, { autoAlpha: 0, y: 12, scale: 0.94, duration: 0.16, ease: "power2.in" }, 0)
      .to(backdrop, { autoAlpha: 0, duration: 0.16, ease: "power2.out" }, 0);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncPath = () => setCurrent(window.location.pathname || "/");
    const onBeforeSwap = () => setOpen(false);
    syncPath();
    document.addEventListener("astro:page-load", syncPath);
    document.addEventListener("astro:before-swap", onBeforeSwap);
    return () => {
      document.removeEventListener("astro:page-load", syncPath);
      document.removeEventListener("astro:before-swap", onBeforeSwap);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closeMenu]);

  useEffect(() => {
    if (!open) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    const entries = panel?.querySelectorAll(".lm-entry");
    if (!panel || !backdrop) return;
    if (reduce) {
      gsap.set([backdrop, panel, ...(entries ? Array.from(entries) : [])], {
        autoAlpha: 1,
        clearProps: "transform,opacity,visibility",
      });
      return;
    }
    gsap
      .timeline()
      .fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.18, ease: "power2.out" }, 0)
      .fromTo(
        panel,
        { autoAlpha: 0, y: 16, scale: 0.92 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.34, ease: "back.out(1.4)" },
        0,
      )
      .fromTo(
        entries ?? [],
        { autoAlpha: 0, y: 8 },
        { autoAlpha: 1, y: 0, duration: 0.22, stagger: 0.032, ease: "power3.out" },
        0.07,
      );
  }, [open]);

  const openSearch = () => {
    closeMenu(() => {
      window.dispatchEvent(new Event("search:open"));
    });
  };

  return (
    <>
      {open && (
        <>
          <div class="lm-backdrop" ref={backdropRef} onClick={() => closeMenu()} />
          <div
            class="lm-panel"
            ref={panelRef}
            role="menu"
            aria-label="站点导航菜单"
          >
            <ul class="lm-list">
              {items.map((it) => {
                const isActive = it.match(current);
                return (
                  <li key={it.href}>
                    <a
                      href={it.href}
                      role="menuitem"
                      aria-current={isActive ? "page" : undefined}
                      class={`lm-entry lm-link ${isActive ? "active" : ""}`}
                      onClick={() => setOpen(false)}
                    >
                      <span>{it.label}</span>
                      {isActive && <span class="lm-active-dot" aria-hidden="true" />}
                    </a>
                  </li>
                );
              })}
            </ul>
            <div class="lm-divider" aria-hidden="true" />
            <button type="button" role="menuitem" class="lm-entry lm-search-btn" onClick={openSearch}>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <span>搜索文章</span>
            </button>
          </div>
        </>
      )}

      <button
        type="button"
        class={`lm-fab ${open ? "is-open" : ""}`}
        onClick={() => (open ? closeMenu() : setOpen(true))}
        aria-label={open ? "关闭菜单" : "打开菜单"}
        aria-expanded={open}
      >
        <svg class="lm-bars" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <line class="lm-bar lm-bar-top" x1="3.5" y1="7" x2="16.5" y2="7" />
          <line class="lm-bar lm-bar-bottom" x1="3.5" y1="13" x2="16.5" y2="13" />
        </svg>
      </button>

      <style>{`
        .lm-fab {
          position: relative;
          z-index: 52;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 48px;
          height: 48px;
          padding: 0;
          color: var(--text-primary);
          background: linear-gradient(
            180deg,
            rgba(var(--surface-rgb), 0.9),
            rgba(var(--surface-rgb), 0.78)
          );
          border: 1px solid var(--border-default);
          border-radius: 999px;
          box-shadow:
            var(--shadow-sharp),
            inset 0 1px 0 rgba(255, 255, 255, 0.1);
          backdrop-filter: blur(18px) saturate(140%);
          -webkit-backdrop-filter: blur(18px) saturate(140%);
          cursor: pointer;
          transition:
            color 180ms ease,
            border-color 180ms ease,
            background 180ms ease,
            transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        html.light .lm-fab {
          box-shadow:
            0 12px 28px rgba(34, 28, 22, 0.14),
            inset 0 1px 0 rgba(255, 255, 255, 0.9);
        }
        .lm-fab:hover,
        .lm-fab.is-open {
          color: var(--accent);
          border-color: color-mix(in oklab, var(--accent-dim) 75%, transparent);
          background: rgba(var(--elevated-rgb), 0.94);
        }
        .lm-fab:active {
          transform: scale(0.92);
        }

        .lm-bars {
          overflow: visible;
        }
        .lm-bar {
          stroke: currentColor;
          stroke-width: 1.9;
          stroke-linecap: round;
          transform-box: view-box;
          transform-origin: 10px 10px;
          transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lm-fab.is-open .lm-bar-top {
          transform: translateY(3px) rotate(45deg);
        }
        .lm-fab.is-open .lm-bar-bottom {
          transform: translateY(-3px) rotate(-45deg);
        }

        .lm-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(6, 7, 10, 0.42);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          z-index: 40;
        }
        html.light .lm-backdrop {
          background: rgba(28, 25, 22, 0.2);
        }

        .lm-panel {
          position: fixed;
          right: 1rem;
          bottom: 5.25rem;
          z-index: 50;
          min-width: 12.5rem;
          padding: 0.45rem;
          border-radius: var(--radius-card, 20px);
          border: 1px solid var(--border-default);
          background: linear-gradient(
            180deg,
            rgba(var(--surface-rgb), 0.94),
            rgba(var(--surface-rgb), 0.84)
          );
          box-shadow:
            0 20px 52px rgba(0, 0, 0, 0.4),
            inset 0 1px 0 rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(22px) saturate(140%);
          -webkit-backdrop-filter: blur(22px) saturate(140%);
          transform-origin: bottom right;
        }
        html.light .lm-panel {
          box-shadow:
            0 18px 44px rgba(34, 28, 22, 0.16),
            inset 0 1px 0 rgba(255, 255, 255, 0.92);
        }

        .lm-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }
        .lm-list li {
          margin: 0;
        }

        .lm-link,
        .lm-search-btn {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          padding: 0.62rem 0.85rem;
          border: 1px solid transparent;
          border-radius: 13px;
          background: transparent;
          font: inherit;
          font-size: 0.9375rem;
          font-weight: 500;
          color: var(--text-secondary);
          cursor: pointer;
          transition:
            color 140ms ease,
            background 140ms ease,
            border-color 140ms ease;
        }
        .lm-link:hover,
        .lm-search-btn:hover {
          color: var(--text-primary);
          background: rgba(var(--elevated-rgb), 0.86);
        }
        .lm-link.active {
          color: var(--accent);
          font-weight: 600;
          background: rgba(var(--accent-rgb), 0.1);
          border-color: color-mix(in oklab, var(--accent-dim) 45%, transparent);
        }

        .lm-active-dot {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: var(--accent);
          box-shadow: 0 0 8px rgba(var(--accent-rgb), 0.65);
        }

        .lm-divider {
          height: 1px;
          margin: 0.4rem 0.5rem;
          background: var(--border-subtle);
        }

        .lm-search-btn {
          justify-content: flex-start;
          gap: 0.55rem;
          color: var(--text-primary);
        }
        .lm-search-btn:hover {
          color: var(--accent);
        }

        @media (prefers-reduced-motion: reduce) {
          .lm-fab,
          .lm-bar {
            transition: none !important;
          }
        }
      `}</style>
    </>
  );
}
