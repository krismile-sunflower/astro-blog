export type ProjectItem = {
  name: string;
  repo: string;
  url: string;
  language: string;
  langColor: string;
  category: string;
  summary: string;
  featured: boolean;
};

export type TechGroup = {
  label: string;
  accent: "amber" | "cyan" | "green";
  items: string[];
};

export type SocialLink = {
  label: string;
  handle: string;
  href: string;
  external?: boolean;
};

export const SITE = {
  name: "krismile.blog",
  brand: "krismile",
  author: "krismile",
  headline: "因为热爱 拥抱未来",
  subheadline:
    "写代码、做实验，记录 AI Agent 工程、前端交互与那些短暂发亮的构建片段。",
  poem: "今日江头两三春，可怜和叶度残春。",
  note: "从具体问题里长出一点点秩序。",
  statusBadge: "Exploring AI Agents & Motion Craft",
  nowFocus: [
    "多模型 AI Agent 工作台与工程工作流",
    "RAG 检索、MCP 协议与 Skill 体系",
    "有物理质感的前端微交互与视觉实验",
  ],
  bio: [
    "专注于 Web 前端、TypeScript 与 AI Agent 应用工程，喜欢把复杂系统打磨出清晰的结构与顺滑的交互手感。",
    "日常会在这里记录 AI 编程工具链、RAG 实践笔记以及一些充满实验气质的小工具和视觉探索。",
  ],
  locationLabel: "UTC+8",
} as const;

export const TECH_GROUPS: TechGroup[] = [
  {
    label: "AI & Agent",
    accent: "amber",
    items: [
      "AI Agent",
      "LangChain",
      "RAG",
      "MCP",
      "Tool & Skill",
      "Prompt Engineering",
    ],
  },
  {
    label: "Frontend & Motion",
    accent: "cyan",
    items: [
      "TypeScript",
      "Astro",
      "React / Preact",
      "Tailwind CSS",
      "GSAP",
      "View Transitions",
    ],
  },
  {
    label: "Systems & Lab",
    accent: "green",
    items: ["WebRTC", "Cloudflare Workers", "Node.js", "Godot 4", "GDScript"],
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    name: "PiCode",
    repo: "krismile-sunflower/PiCode",
    url: "https://github.com/krismile-sunflower/PiCode",
    language: "TypeScript",
    langColor: "#3178c6",
    category: "AI Agent Workbench",
    summary:
      "跨平台 AI 编程 Agent 指挥台，支持任意模型接入、隔离并行执行与先审后落地。",
    featured: true,
  },
  {
    name: "Web2App",
    repo: "krismile-sunflower/web2app",
    url: "https://github.com/krismile-sunflower/web2app",
    language: "TypeScript",
    langColor: "#3178c6",
    category: "Capacitor · Android",
    summary:
      "网页盒子：基于 Capacitor 8 与 React 19，将常用网页以全屏原生 WebView 封装为手机上的独立 App，数据纯本地存储。",
    featured: true,
  },
];

export const SOCIAL_LINKS: SocialLink[] = [
  {
    label: "GitHub",
    handle: "@krismile-sunflower",
    href: "https://github.com/krismile-sunflower",
    external: true,
  },
  {
    label: "Blog Source",
    handle: "krismile-sunflower/astro-blog",
    href: "https://github.com/krismile-sunflower/astro-blog",
    external: true,
  },
  {
    label: "RSS Feed",
    handle: "/rss.xml",
    href: "/rss.xml",
    external: false,
  },
];
