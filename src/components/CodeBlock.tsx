import { useEffect, useMemo, useRef, useState } from "preact/hooks";

type Props = {
  code: string;
  language: string;
};

type CopyState = "idle" | "copied" | "error";

function normalizeLanguage(language: string) {
  const normalized = language.trim().toLowerCase();
  const labels: Record<string, string> = {
    bash: "shell",
    shell: "shell",
    sh: "shell",
    shellsession: "shell",
    javascript: "js",
    typescript: "ts",
    jsx: "jsx",
    tsx: "tsx",
    plaintext: "text",
    text: "text",
  };

  return labels[normalized] || normalized || "text";
}

export default function CodeBlock({ code, language }: Props) {
  const source = useMemo(() => code.trimEnd(), [code]);
  const languageLabel = useMemo(() => normalizeLanguage(language), [language]);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const copyTimer = useRef<number>();

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState("idle"), 1600);
  };

  const isCopied = copyState === "copied";
  const isError = copyState === "error";
  const buttonLabel = isCopied ? "已复制" : isError ? "失败" : "复制";

  return (
    <figure class="md-code-block mdx-code-block">
      <div class="md-code-bar">
        <span class="md-code-lang font-mono">{languageLabel}</span>
        <button
          class={`md-code-copy font-mono ${isCopied ? "copied" : ""} ${isError ? "copy-error" : ""}`.trim()}
          type="button"
          aria-label={isCopied ? "已复制代码" : isError ? "复制失败" : "复制代码"}
          aria-live="polite"
          onClick={copyToClipboard}
        >
          {isCopied ? (
            <svg
              viewBox="0 0 16 16"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3.25 8.5 6.5 11.75 12.75 4.5" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 16 16"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" />
              <path d="M3.5 10.5H3A1.5 1.5 0 0 1 1.5 9V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5" />
            </svg>
          )}
          <span>{buttonLabel}</span>
        </button>
      </div>

      <div class="mdx-code-body">
        <pre class="font-mono">
          <code>{source}</code>
        </pre>
      </div>

      <style>{`
        .mdx-code-block .md-code-copy.copy-error {
          color: var(--rose);
          border-color: color-mix(in oklab, var(--rose) 48%, transparent);
        }

        .mdx-code-body {
          overflow-x: auto;
          scrollbar-width: thin;
          scrollbar-color: var(--border-strong) transparent;
        }

        .mdx-code-body pre {
          margin: 0 !important;
          padding: 1.05rem 1.2rem !important;
          border: 0 !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          font-size: 0.9rem !important;
          line-height: 1.65 !important;
          color: var(--text-primary);
          overflow: visible !important;
        }

        .mdx-code-body code {
          display: block;
          min-width: max-content;
          padding: 0 !important;
          border: 0 !important;
          border-radius: 0 !important;
          background: transparent !important;
          color: inherit;
          font-family: inherit !important;
          font-size: inherit !important;
        }

        @media (max-width: 640px) {
          .mdx-code-block .md-code-bar {
            padding: 0.45rem 0.75rem;
          }

          .mdx-code-body pre {
            padding: 0.875rem 1rem !important;
            font-size: 0.84rem !important;
          }
        }
      `}</style>
    </figure>
  );
}
