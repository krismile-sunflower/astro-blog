import { gsap } from "gsap";
import { useCallback, useEffect, useMemo, useRef, useState } from "preact/hooks";

type PFResultData = {
  url: string;
  excerpt: string;
  meta: Record<string, string>;
  filters: Record<string, string[]>;
  word_count: number;
};
type PFResult = { id: string; data: () => Promise<PFResultData> };
type PFSearch = { results: PFResult[] };
type PFModule = {
  search: (q: string) => Promise<PFSearch>;
  init?: () => Promise<void>;
  options?: (opts: Record<string, unknown>) => Promise<void>;
};

declare global {
  interface Window {
    __pagefind?: PFModule | "loading" | "error";
  }
}

type Row = {
  url: string;
  title: string;
  date: string;
  tags: string[];
  excerpt: string;
};

type QuickAction =
  | { id: string; label: string; hint: string; kind: "link"; href: string; icon: "home" | "blog" | "tags" | "about" }
  | { id: string; label: string; hint: string; kind: "theme"; icon: "theme" };

const QUICK_ACTIONS: QuickAction[] = [
  { id: "home", label: "首页", hint: "/", kind: "link", href: "/", icon: "home" },
  { id: "blog", label: "文章归档", hint: "/blog", kind: "link", href: "/blog", icon: "blog" },
  { id: "tags", label: "标签云", hint: "/tags", kind: "link", href: "/tags", icon: "tags" },
  { id: "about", label: "关于我", hint: "/about", kind: "link", href: "/about", icon: "about" },
  { id: "theme", label: "切换暗/亮模式", hint: "主题", kind: "theme", icon: "theme" },
];

async function loadPagefind(): Promise<PFModule | null> {
  if (typeof window === "undefined") return null;
  if (window.__pagefind === "error") return null;
  if (window.__pagefind && window.__pagefind !== "loading") {
    return window.__pagefind as PFModule;
  }
  if (window.__pagefind === "loading") {
    return new Promise((resolve) => {
      const tick = () => {
        if (window.__pagefind === "loading") setTimeout(tick, 30);
        else resolve(window.__pagefind === "error" ? null : (window.__pagefind as PFModule));
      };
      tick();
    });
  }
  window.__pagefind = "loading";
  try {
    // Bypass Rollup/Vite static analysis — /pagefind/pagefind.js is generated at build time.
    const dynamicImport = new Function("u", "return import(u)") as (u: string) => Promise<PFModule>;
    const mod = await dynamicImport("/pagefind/pagefind.js");
    if (mod.init) await mod.init();
    window.__pagefind = mod;
    return mod;
  } catch (err) {
    console.warn("[search] pagefind not available — did you `npm run build` yet?", err);
    window.__pagefind = "error";
    return null;
  }
}

function toRow(url: string, data: PFResultData): Row {
  const tags = data.filters?.tag ?? [];
  return {
    url,
    title: data.meta.title ?? url,
    date: data.meta.date ?? "",
    tags,
    excerpt: data.excerpt ?? "",
  };
}

function ActionIcon({ icon }: { icon: QuickAction["icon"] }) {
  switch (icon) {
    case "home":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.8V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.8" />
        </svg>
      );
    case "blog":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
      );
    case "tags":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
          <circle cx="7.5" cy="7.5" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "about":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20a8 8 0 0 1 16 0" />
        </svg>
      );
    case "theme":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      );
  }
}

export default function SearchPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "missing">("idle");
  const [searching, setSearching] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reqIdRef = useRef(0);

  const trimmedQuery = query.trim();
  const isShowingQuick = trimmedQuery.length === 0;
  const itemCount = isShowingQuick ? QUICK_ACTIONS.length : rows.length;

  const closePalette = useCallback(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (reduce || !panel || !backdrop) {
      setOpen(false);
      return;
    }
    gsap.killTweensOf([panel, backdrop]);
    gsap
      .timeline({ onComplete: () => setOpen(false) })
      .to(panel, { autoAlpha: 0, y: -10, scale: 0.98, duration: 0.15, ease: "power2.in" }, 0)
      .to(backdrop, { autoAlpha: 0, duration: 0.16, ease: "power2.out" }, 0);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      if (isMod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) closePalette();
        else setOpen(true);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        closePalette();
      }
    };
    const onOpen = () => setOpen(true);
    const onBeforeSwap = () => setOpen(false);
    document.addEventListener("keydown", onKey);
    window.addEventListener("search:open", onOpen as EventListener);
    document.addEventListener("astro:before-swap", onBeforeSwap);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("search:open", onOpen as EventListener);
      document.removeEventListener("astro:before-swap", onBeforeSwap);
    };
  }, [open, closePalette]);

  useEffect(() => {
    if (!open || status !== "idle") return;
    setStatus("loading");
    loadPagefind().then((mod) => {
      setStatus(mod ? "ready" : "missing");
    });
  }, [open, status]);

  useEffect(() => {
    if (open) {
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      reqIdRef.current++;
      setQuery("");
      setRows([]);
      setSearching(false);
      setActive(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (!panel || !backdrop) return;
    if (reduce) {
      gsap.set([backdrop, panel], { autoAlpha: 1, clearProps: "transform,opacity,visibility" });
      return;
    }
    gsap
      .timeline({ defaults: { ease: "power3.out" } })
      .fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.18 }, 0)
      .fromTo(
        panel,
        { autoAlpha: 0, y: -16, scale: 0.965 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.28 },
        0.02,
      );
  }, [open]);

  useEffect(() => {
    if (!open || isShowingQuick || rows.length === 0) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const rowEls = listRef.current?.querySelectorAll(".sp-row");
    if (!rowEls?.length) return;
    gsap.fromTo(
      rowEls,
      { autoAlpha: 0, y: 8 },
      { autoAlpha: 1, y: 0, duration: 0.22, stagger: 0.024, ease: "power2.out" },
    );
  }, [open, isShowingQuick, rows]);

  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!trimmedQuery) {
      reqIdRef.current++;
      setRows([]);
      setSearching(false);
      setActive(0);
      return;
    }
    if (status !== "ready") return;

    const reqId = ++reqIdRef.current;
    setSearching(true);

    (async () => {
      const mod = (window.__pagefind as PFModule) ?? null;
      if (!mod) {
        if (reqId === reqIdRef.current) setSearching(false);
        return;
      }
      try {
        const res = await mod.search(trimmedQuery);
        const top = res.results.slice(0, 12);
        const datas = await Promise.all(top.map(async (r) => ({ id: r.id, data: await r.data() })));
        if (reqId !== reqIdRef.current) return;
        const next: Row[] = datas.map((d) => toRow(d.data.url, d.data));
        setRows(next);
        setSearching(false);
        setActive(0);
      } catch (err) {
        if (reqId !== reqIdRef.current) return;
        console.warn("[search] query failed", err);
        setRows([]);
        setSearching(false);
      }
    })();
  }, [trimmedQuery, status, open]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const row = list.querySelector<HTMLElement>(`[data-row="${active}"]`);
    if (!row) return;
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top - 8;
    else if (bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = bottom - list.clientHeight + 8;
    }
  }, [active, itemCount]);

  const statusText = useMemo(() => {
    if (status === "loading") return "加载索引中…";
    if (status === "missing") return "待构建索引";
    if (searching) return "搜索中…";
    if (trimmedQuery && rows.length === 0) return "无匹配结果";
    if (trimmedQuery) return `${rows.length} 条结果`;
    return "就绪";
  }, [status, searching, trimmedQuery, rows.length]);

  if (!open) return null;

  const go = (url: string) => {
    setOpen(false);
    import("astro:transitions/client")
      .then((m) => m.navigate(url))
      .catch(() => {
        window.location.href = url;
      });
  };

  const runQuickAction = (action: QuickAction) => {
    if (action.kind === "link") {
      go(action.href);
      return;
    }
    setOpen(false);
    requestAnimationFrame(() => {
      window.dispatchEvent(
        new CustomEvent("theme:toggle", {
          detail: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
        }),
      );
    });
  };

  const onKeyInput = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (itemCount > 0) setActive((a) => (a + 1) % itemCount);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (itemCount > 0) setActive((a) => (a - 1 + itemCount) % itemCount);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (isShowingQuick) {
        const action = QUICK_ACTIONS[active];
        if (action) runQuickAction(action);
      } else {
        const row = rows[active];
        if (row) go(row.url);
      }
    }
  };

  return (
    <div class="sp-backdrop" ref={backdropRef} onClick={closePalette}>
      <div
        class="sp-panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="全局搜索与快捷操作"
        onClick={(e) => e.stopPropagation()}
      >
        <div class="sp-input-row">
          <svg
            class={`sp-search-icon ${searching || status === "loading" ? "is-busy" : ""}`}
            width="18"
            height="18"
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
          <input
            ref={inputRef}
            class="sp-input"
            type="text"
            value={query}
            placeholder="搜索文章、标签、正文，或执行快捷操作…"
            spellcheck={false}
            autocomplete="off"
            onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
            onKeyDown={onKeyInput}
          />
          {query && (
            <button
              type="button"
              class="sp-clear-btn"
              aria-label="清空输入"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          )}
          <button type="button" class="sp-esc-pill font-mono" onClick={closePalette} aria-label="关闭搜索">
            ESC
          </button>
        </div>

        <div ref={listRef} class="sp-list">
          {isShowingQuick && (
            <div class="sp-section">
              <div class="sp-section-label">快捷操作</div>
              {QUICK_ACTIONS.map((action, i) => (
                <button
                  key={action.id}
                  type="button"
                  data-row={i}
                  class={`sp-action ${i === active ? "sp-item-active" : ""}`}
                  onClick={() => runQuickAction(action)}
                  onMouseEnter={() => setActive(i)}
                >
                  <span class="sp-action-icon">
                    <ActionIcon icon={action.icon} />
                  </span>
                  <span class="sp-action-label">{action.label}</span>
                  <span class="sp-action-hint font-mono">{action.hint}</span>
                  <span class="sp-action-arrow" aria-hidden="true">
                    ↵
                  </span>
                </button>
              ))}
              {status === "missing" && (
                <div class="sp-notice">
                  全文检索索引尚未生成，运行 <code class="font-mono">npm run build</code> 后即可搜索文章正文与标签。
                </div>
              )}
            </div>
          )}

          {!isShowingQuick && status === "missing" && (
            <div class="sp-empty">
              <div class="sp-empty-title">全文搜索索引尚未生成</div>
              <div class="sp-empty-hint">
                执行 <code class="font-mono">npm run build</code> 生成 <code class="font-mono">dist/pagefind</code> 后，开发与生产环境均可搜索。
              </div>
            </div>
          )}

          {!isShowingQuick && status === "loading" && (
            <div class="sp-empty">
              <div class="sp-empty-hint">正在加载搜索引擎…</div>
            </div>
          )}

          {!isShowingQuick && status === "ready" && searching && rows.length === 0 && (
            <div class="sp-empty">
              <div class="sp-empty-hint">正在检索「{trimmedQuery}」…</div>
            </div>
          )}

          {!isShowingQuick && status === "ready" && !searching && rows.length === 0 && (
            <div class="sp-empty">
              <div class="sp-empty-title">未找到相关内容</div>
              <div class="sp-empty-hint">没有匹配「{trimmedQuery}」的文章或标签，试试其他关键词。</div>
            </div>
          )}

          {!isShowingQuick && rows.length > 0 && (
            <div class="sp-section">
              <div class="sp-section-label">搜索结果</div>
              {rows.map((row, i) => (
                <div
                  key={`${row.url}-${i}`}
                  data-row={i}
                  class={`sp-row ${i === active ? "sp-item-active" : ""}`}
                  onClick={() => go(row.url)}
                  onMouseEnter={() => setActive(i)}
                >
                  <div class="sp-row-head">
                    <span class="sp-title">{row.title}</span>
                    {row.date && <span class="sp-date font-mono">{row.date}</span>}
                  </div>
                  {row.excerpt && (
                    <div class="sp-desc" dangerouslySetInnerHTML={{ __html: row.excerpt }} />
                  )}
                  {row.tags.length > 0 && (
                    <div class="sp-tags">
                      {row.tags.map((t) => (
                        <span key={t} class="sp-tag font-mono">
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div class="sp-footer">
          <div class="sp-hints">
            <span>
              <kbd class="font-mono">↑</kbd>
              <kbd class="font-mono">↓</kbd> 选择
            </span>
            <span>
              <kbd class="font-mono">↵</kbd> 打开
            </span>
            <span>
              <kbd class="font-mono">ESC</kbd> 关闭
            </span>
          </div>
          <div class="sp-status">
            <span class={`sp-status-dot ${status === "ready" ? "is-ready" : status === "missing" ? "is-warn" : ""}`} aria-hidden="true" />
            <span>{statusText}</span>
          </div>
        </div>
      </div>

      <style>{`
        .sp-backdrop {
          position: fixed;
          inset: 0;
          z-index: 200;
          background: rgba(6, 7, 10, 0.58);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 13vh 1rem 1rem;
        }
        html.light .sp-backdrop {
          background: rgba(28, 25, 22, 0.28);
        }

        .sp-panel {
          width: 100%;
          max-width: 640px;
          background: linear-gradient(
            180deg,
            rgba(var(--surface-rgb), 0.94),
            rgba(var(--surface-rgb), 0.86)
          );
          border: 1px solid var(--border-default);
          border-radius: var(--radius-card, 20px);
          box-shadow:
            0 28px 80px rgba(0, 0, 0, 0.45),
            inset 0 1px 0 rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(24px) saturate(140%);
          -webkit-backdrop-filter: blur(24px) saturate(140%);
          display: flex;
          flex-direction: column;
          max-height: 72vh;
          overflow: hidden;
        }
        html.light .sp-panel {
          box-shadow:
            0 24px 64px rgba(34, 28, 22, 0.18),
            inset 0 1px 0 rgba(255, 255, 255, 0.9);
        }

        .sp-input-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem 1.15rem;
          border-bottom: 1px solid var(--border-subtle);
        }

        .sp-search-icon {
          flex-shrink: 0;
          color: var(--text-muted);
          transition: color 180ms ease;
        }
        .sp-search-icon.is-busy {
          color: var(--accent);
        }

        .sp-input {
          flex: 1;
          min-width: 0;
          background: transparent;
          border: 0;
          outline: 0;
          color: var(--text-primary);
          font: inherit;
          font-size: 1rem;
          line-height: 1.4;
          padding: 0;
          caret-color: var(--accent);
        }
        .sp-input::placeholder {
          color: var(--text-muted);
        }

        .sp-clear-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 26px;
          padding: 0;
          border: 0;
          border-radius: 999px;
          background: rgba(var(--elevated-rgb), 0.7);
          color: var(--text-muted);
          cursor: pointer;
          flex-shrink: 0;
          transition: color 150ms ease, background 150ms ease;
        }
        .sp-clear-btn:hover {
          color: var(--text-primary);
          background: rgba(var(--elevated-rgb), 1);
        }

        .sp-esc-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0.2rem 0.5rem;
          font-size: 0.6875rem;
          line-height: 1.1;
          color: var(--text-muted);
          background: rgba(var(--elevated-rgb), 0.65);
          border: 1px solid var(--border-default);
          border-radius: 7px;
          cursor: pointer;
          flex-shrink: 0;
          transition: color 150ms ease, border-color 150ms ease;
        }
        .sp-esc-pill:hover {
          color: var(--text-primary);
          border-color: var(--border-strong);
        }

        .sp-list {
          position: relative;
          flex: 1;
          overflow-y: auto;
          padding: 0.55rem;
        }

        .sp-section {
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
        }

        .sp-section-label {
          padding: 0.35rem 0.65rem 0.25rem;
          font-size: 0.72rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          color: var(--text-muted);
        }

        .sp-action {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          width: 100%;
          padding: 0.65rem 0.75rem;
          border: 1px solid transparent;
          border-radius: var(--radius-sub, 14px);
          background: transparent;
          color: var(--text-secondary);
          font: inherit;
          font-size: 0.9375rem;
          text-align: left;
          cursor: pointer;
          transition:
            background 140ms ease,
            border-color 140ms ease,
            color 140ms ease;
        }
        .sp-action-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 30px;
          border-radius: 9px;
          background: rgba(var(--elevated-rgb), 0.75);
          border: 1px solid var(--border-subtle);
          color: var(--text-muted);
          flex-shrink: 0;
          transition: color 140ms ease, border-color 140ms ease, background 140ms ease;
        }
        .sp-action-label {
          flex: 1;
          font-weight: 500;
          color: var(--text-primary);
        }
        .sp-action-hint {
          font-size: 0.75rem;
          color: var(--text-faint);
        }
        .sp-action-arrow {
          font-size: 0.78rem;
          color: var(--accent);
          opacity: 0;
          transform: translateX(-4px);
          transition: opacity 140ms ease, transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .sp-row {
          padding: 0.72rem 0.85rem;
          border: 1px solid transparent;
          border-radius: var(--radius-sub, 14px);
          cursor: pointer;
          transition: background 140ms ease, border-color 140ms ease;
        }

        .sp-item-active {
          background: rgba(var(--elevated-rgb), 0.88);
          border-color: var(--border-default);
        }
        .sp-action.sp-item-active .sp-action-icon {
          color: var(--accent);
          border-color: color-mix(in oklab, var(--accent-dim) 65%, transparent);
          background: rgba(var(--accent-rgb), 0.12);
        }
        .sp-action.sp-item-active .sp-action-label {
          color: var(--accent);
        }
        .sp-action.sp-item-active .sp-action-arrow {
          opacity: 1;
          transform: translateX(0);
        }

        .sp-row-head {
          display: flex;
          align-items: baseline;
          gap: 0.75rem;
        }
        .sp-title {
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 0.96875rem;
          font-weight: 600;
          color: var(--text-primary);
          transition: color 140ms ease;
        }
        .sp-row.sp-item-active .sp-title {
          color: var(--accent);
        }
        .sp-date {
          flex-shrink: 0;
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .sp-desc {
          margin-top: 0.3rem;
          font-size: 0.84375rem;
          line-height: 1.55;
          color: var(--text-secondary);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .sp-desc mark {
          background: rgba(var(--accent-rgb), 0.16);
          color: var(--accent-soft);
          padding: 0 0.2em;
          border-radius: 4px;
          font-weight: 600;
        }
        html.light .sp-desc mark {
          color: var(--accent);
        }

        .sp-tags {
          margin-top: 0.45rem;
          display: flex;
          flex-wrap: wrap;
          gap: 0.35rem;
        }
        .sp-tag {
          font-size: 0.72rem;
          color: var(--text-muted);
          padding: 0.1rem 0.45rem;
          border-radius: 999px;
          border: 1px solid var(--border-subtle);
          background: rgba(var(--surface-rgb), 0.65);
        }
        .sp-row.sp-item-active .sp-tag {
          color: var(--accent);
          border-color: color-mix(in oklab, var(--accent-dim) 55%, transparent);
        }

        .sp-notice {
          margin: 0.5rem 0.25rem 0.15rem;
          padding: 0.6rem 0.85rem;
          border-radius: 12px;
          border: 1px solid var(--border-subtle);
          background: rgba(var(--elevated-rgb), 0.45);
          font-size: 0.8125rem;
          color: var(--text-muted);
          line-height: 1.5;
        }

        .sp-empty {
          padding: 2.25rem 1rem;
          text-align: center;
        }
        .sp-empty-title {
          font-size: 0.96875rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 0.35rem;
        }
        .sp-empty-hint {
          font-size: 0.84375rem;
          color: var(--text-muted);
          line-height: 1.6;
        }

        .sp-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 0.625rem 1rem;
          border-top: 1px solid var(--border-subtle);
          background: rgba(var(--bg-rgb), 0.38);
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        .sp-hints {
          display: flex;
          align-items: center;
          gap: 0.9rem;
        }
        .sp-hints span {
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
        }
        .sp-footer kbd {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 1.25rem;
          padding: 0.08rem 0.32rem;
          font-size: 0.6875rem;
          line-height: 1.15;
          background: rgba(var(--surface-rgb), 0.9);
          border: 1px solid var(--border-default);
          border-radius: 5px;
          color: var(--text-secondary);
        }
        .sp-status {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          white-space: nowrap;
        }
        .sp-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: var(--text-faint);
        }
        .sp-status-dot.is-ready {
          background: var(--green);
        }
        .sp-status-dot.is-warn {
          background: var(--accent);
        }

        @media (max-width: 640px) {
          .sp-backdrop {
            padding: 7vh 0.75rem 0.75rem;
          }
          .sp-panel {
            max-height: 82vh;
          }
          .sp-hints {
            display: none;
          }
          .sp-footer {
            justify-content: flex-end;
          }
        }
      `}</style>
    </div>
  );
}
