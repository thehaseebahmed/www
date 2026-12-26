// Every fact on the site lives here. Edit this file to change the copy.

export const site = {
  name: 'Haseeb Ahmed',
  title: 'Haseeb Ahmed, AI software engineer in Amsterdam',
  description:
    'Haseeb Ahmed is a software engineer in Amsterdam who builds AI tools at work, and Orlok and Gots at home.',
};

export const links = {
  linkedin: 'https://www.linkedin.com/in/thehaseebahmed',
  github: 'https://github.com/thehaseebahmed',
  blog: 'https://zestbyhaseeb.substack.com',
  rss: 'https://zestbyhaseeb.substack.com/feed',
};

export const nav = [
  { label: 'Projects', id: 'projects' },
  { label: 'Blog', id: 'writing' },
  { label: 'Work', id: 'career' },
  { label: 'Reading', id: 'reading' },
];

/** Every project in the list. The first two also get a closer look on the page. */
export const projects: { name: string; repo: string; kind: string; text: string }[] = [
  { name: 'Orlok', repo: 'thehaseebahmed/laughing-octo-waffle', kind: 'App', text: 'A keyboard launcher for macOS, Windows and Linux' },
  { name: 'Gots', repo: 'gotsfather/hermesgots', kind: 'App', text: 'Your own AI agents, on your phone' },
  { name: 'bunq-cli', repo: 'thehaseebahmed/bunq-cli', kind: 'CLI', text: 'The bank bunq, for a terminal or an agent' },
  { name: 'mempalace-mcp', repo: 'thehaseebahmed/mempalace-mcp', kind: 'MCP', text: 'A separate memory for each user of an agent' },
  { name: 'instaloader-mcp', repo: 'thehaseebahmed/instaloader-mcp', kind: 'MCP', text: 'Lets an agent read an Instagram post' },
  { name: 'actual-budget-api', repo: 'thehaseebahmed/actual-budget-api', kind: 'API', text: 'Actual Budget over HTTP' },
  { name: 'dotfiles', repo: 'thehaseebahmed/dotfiles', kind: 'Setup', text: 'One setup for Windows, macOS and Arch' },
  { name: 'aspnetcore-clean-architecture', repo: 'thehaseebahmed/aspnetcore-clean-architecture', kind: 'Template', text: 'A starting point for .NET services' },
];

/** Marked in the feed. These led the blog's own "Top" list on Substack on 26 December 2026. */
export const popular = [
  'https://zestbyhaseeb.substack.com/p/vibe-coding-to-agentic-development',
  'https://zestbyhaseeb.substack.com/p/why-does-everyone-copy-apple',
  'https://zestbyhaseeb.substack.com/p/finally-is-2025-year-of-the-linux',
];

/** The post a new reader is pointed to */
export const startHere = popular[0];

/** Left off the site. The post describes a Claude login that Anthropic stopped allowing in 2026. */
export const unlisted = ['https://zestbyhaseeb.substack.com/p/stop-paying-twice-connecting-claudes'];

/** `from` and `to` place each job on the timeline drawn in src/motion/scenes.ts. */
export const career = [
  {
    years: '2022 to now',
    from: 2022,
    to: 2027,
    role: 'Senior software engineer',
    org: 'Lobster Ink',
    href: 'https://lobsterink.com/',
    text: 'I shipped Publish AI, which turns a document into a training course, and led our move to coding agents: the Copilot workshop, and an AGENTS.md in our services.',
  },
  {
    years: '2016 to 2022',
    from: 2016,
    to: 2022,
    role: 'Software engineer, then team lead',
    org: 'Replenium',
    href: 'https://www.replenium.com/',
    text: 'Joined when there was no platform yet. Built it with .NET, Angular and Azure, and ended up leading ten people.',
  },
  {
    years: '2015 to 2016',
    from: 2015,
    to: 2016,
    role: 'Software engineer',
    org: 'Intelico',
    href: 'https://www.intelico.com/',
    text: 'An event-driven system that took five million events a month and ended up at Heathrow Airport.',
  },
  {
    years: '2014 to 2015',
    from: 2014,
    to: 2015,
    role: 'Student partner',
    org: 'Microsoft',
    text: 'Workshops for university students in Lahore.',
  },
  {
    years: '2011 to 2014',
    from: 2011,
    to: 2014,
    role: 'Freelance developer',
    org: 'Upwork',
    text: 'Web apps for clients on three continents.',
  },
];
