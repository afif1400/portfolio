// Every word on the page lives here, so copy edits never touch the layout.

export const site = {
  name: "Afif Ahmed",
  headline: "Senior software engineer building AI agents.",
  sub: "Evals, guardrails, architecture trade-offs. Sharing what I learn.",
  location: "Gurugram",
  timeZone: "Asia/Kolkata",
  handle: "@afif1400",
};

export const links = {
  x: "https://x.com/afif1400",
  linkedin: "https://www.linkedin.com/in/afif-ahmed",
  github: "https://github.com/afif1400",
};

export type Job = {
  company: string;
  role: string;
  dates: string;
  place: string;
  lead?: string;
  rows: { key: string; text: string }[];
};

export const jobs: Job[] = [
  {
    company: "Tap Health",
    role: "Senior Software Engineer",
    dates: "Apr 2024 to present",
    place: "Gurugram",
    lead: "I built Tap Health's diabetes-coaching agent from scratch. It remembers what patients share across conversations and decides when to follow up.",
    rows: [
      { key: "Agent", text: "Runs across WhatsApp, Telegram and the mobile app." },
      { key: "Memory", text: "Three tiers on Postgres and pgvector, with episodic recall." },
      { key: "Nudges", text: "A nudge engine built on Thompson sampling." },
      {
        key: "Partner",
        text: "A separate agent inside a healthcare partner's app, on FastAPI and LangGraph, built with their engineers from data contract to launch.",
      },
      { key: "Data", text: "A FastMCP server over ClickHouse." },
      {
        key: "Evals",
        text: "A harness that runs multi-turn scenarios against isolated Postgres, Redis and ClickHouse. CI blocks a release when safety scores drop.",
      },
      {
        key: "Platform",
        text: "The move from a monolith to Go and Node.js services on AWS EKS, with Helm, OpenTelemetry, Grafana and Kiali.",
      },
    ],
  },
  {
    company: "ZEE5",
    role: "Software Development Engineer",
    dates: "Jul 2022 to Mar 2024",
    place: "Bengaluru",
    rows: [
      {
        key: "Services",
        text: "Go and Java services for streaming traffic, containerized on AWS EKS, with Terraform modules.",
      },
    ],
  },
];

export const education = {
  school: "PES University, Bengaluru",
  degree: "B.Tech, Computer Science Engineering",
  dates: "2018 to 2022",
};

export const tools: { key: string; items: string }[] = [
  { key: "Languages", items: "Python, TypeScript, Go, Java" },
  { key: "Agents", items: "FastAPI, LangGraph, Vercel AI SDK, FastMCP" },
  { key: "Data", items: "PostgreSQL, pgvector, ClickHouse, Kafka, Redis" },
  { key: "Infra", items: "Kubernetes, Helm, Terraform, GitHub Actions" },
];

export const faderui = {
  name: "Fader UI",
  tagline: "Animated React UI for people and agents.",
  total: 114,
  totalLabel: "spring-animated, agent-operable React and Next.js components, micro-interactions and zero-dependency Web Audio sounds.",
  breakdown: ["66 components", "20 micro-interactions", "28 sounds"],
  meta: "Open source · MIT",
  note: "The buttons, cards, counter, command palette and sounds on this page are Fader UI components.",
  docs: "https://faderui.pages.dev",
  repo: "https://github.com/afif1400/faderui",
};

export const litevm = {
  name: "LiteVM",
  tagline: "Disposable Linux microVMs for coding agents on Apple Silicon.",
  body: "Hand an agent one commit. It works offline in its own VM, and you get back a patch the host has checked before you review it.",
  flow: ["one commit", "its own VM", "a checked patch"],
  meta: "Alpha · Apache-2.0",
  repo: "https://github.com/afif1400/litevm",
};

export const smaller: { name: string; text: string; href?: string }[] = [
  {
    name: "arc",
    text: "An architecture-diagram language in Rust. It ships as a standalone 670 KB binary.",
    href: "https://github.com/afif1400/arc",
  },
  {
    name: "opensre",
    text: "Contributed the Better Stack telemetry and logs integration, with docs, to an open-source AI incident-response toolkit.",
  },
];

export const writing = {
  lead: "For engineers who have to build evals, guardrails and production agent architecture.",
  pillars: [
    "Evals and guardrails for live users",
    "Agent architecture trade-offs",
    "Learning AI engineering by building",
    "Coding agents in real work",
  ],
};

export const contact: { name: string; value: string; href: string }[] = [
  { name: "X", value: "@afif1400", href: links.x },
  { name: "LinkedIn", value: "afif-ahmed", href: links.linkedin },
  { name: "GitHub", value: "afif1400", href: links.github },
];

export const sections = [
  { id: "work", index: "01", label: "Work" },
  { id: "projects", index: "02", label: "Projects" },
  { id: "writing", index: "03", label: "Writing" },
  { id: "contact", index: "04", label: "Contact" },
] as const;

export const EGG_TOTAL = 4;
