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
    name: "Pocket Codex",
    repo: "krismile-sunflower/Pocket-Codex",
    url: "https://github.com/krismile-sunflower/Pocket-Codex",
    language: "TypeScript",
    langColor: "#3178c6",
    category: "Mobile Remote",
    summary:
      "Codex CLI 的远程移动端控制器，桌面托管本地终端与项目，手机端随时协作。",
    featured: true,
  },
  {
    name: "LanDrop",
    repo: "krismile-sunflower/landrop",
    url: "https://github.com/krismile-sunflower/landrop",
    language: "TypeScript",
    langColor: "#3178c6",
    category: "WebRTC P2P",
    summary:
      "基于 WebRTC DataChannel 与 Cloudflare Workers 的浏览器点对点文件与文本直传工具。",
    featured: true,
  },
  {
    name: "Web2App",
    repo: "krismile-sunflower/web2app",
    url: "https://github.com/krismile-sunflower/web2app",
    language: "TypeScript",
    langColor: "#3178c6",
    category: "Android Wrapper",
    summary: "网页盒子，将常用 Web 应用快速打包封装为轻量化 Android App。",
    featured: true,
  },
  {
    name: "Emberwell Roguelike",
    repo: "krismile-sunflower/roguelike-game",
    url: "https://github.com/krismile-sunflower/roguelike-game",
    language: "GDScript",
    langColor: "#478cbf",
    category: "Godot 4 Game",
    summary:
      "使用 Godot 4 制作的实时格子地牢 Roguelike 练习项目，含随机地图、祝福构筑与 Boss 战。",
    featured: false,
  },
  {
    name: "Daily English Loop",
    repo: "krismile-sunflower/daily-english-loop",
    url: "https://github.com/krismile-sunflower/daily-english-loop",
    language: "TypeScript",
    langColor: "#3178c6",
    category: "Full-Stack App",
    summary:
      "面向中文学习者的全栈英语学习闭环应用，涵盖词汇学习、间隔复习与每日打卡。",
    featured: false,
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
