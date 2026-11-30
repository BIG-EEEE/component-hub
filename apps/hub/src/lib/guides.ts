// A small set of hand-written guides that answer questions developers really ask. Each one opens with the direct answer.
// Lists inside a guide are computed from the catalog, so the numbers can never go stale. Add a guide only when it is
// accurate and useful: this is not a place for volume.
import { catalog } from '@hub/registry';

export type GuideSection = { heading: string; body: string[]; code?: { lang: string; text: string }; links?: { label: string; href: string }[] };
export type Guide = {
  slug: string;
  title: string;
  question: string;
  /** The direct answer, shown first and used as the page description. */
  answer: string;
  /** Optional shorter text for the meta description (aim for 120 to 160 characters) when the answer is longer. */
  description?: string;
  published: string;
  updated: string;
  sections: GuideSection[];
};

const AUTHOR = 'NexxBuild';
export const GUIDE_AUTHOR = AUTHOR;
const count = (cat: string) => catalog.filter((c) => c.category === cat).length;
const SOURCES = [...new Set(catalog.map((c) => c.source))];
const mit = catalog.filter((c) => c.license === 'MIT').length;

export const GUIDES: Guide[] = [
  {
    slug: 'free-react-components',
    title: 'Free React and Tailwind CSS components with source code',
    question: 'Where can I find free React components with source code?',
    answer: `NexxBuild lists ${catalog.length} free React components styled with Tailwind CSS. Each one has a live preview, the full source, its dependencies and the original author's credit, and none needs an account.`,
    description: `NexxBuild lists ${catalog.length} free React and Tailwind CSS components. Each has a live preview, full source, dependencies and author credit, and needs no account.`,
    published: '2026-11-29',
    updated: '2026-11-29',
    sections: [
      {
        heading: 'What is in the catalog',
        body: [
          `The catalog holds ${catalog.length} components in ${new Set(catalog.map((c) => c.category)).size} categories: ${count('Motion')} motion components, ${count('Cards & display')} cards and display pieces, ${count('Charts & data')} charts and data views, ${count('Text effects')} text effects, ${count('Backgrounds')} backgrounds, ${count('Navigation')} navigation components, ${count('Feedback')} feedback components, ${count('Inputs')} inputs and ${count('Commerce')} commerce components.`,
          `They are ports of open-source libraries (${SOURCES.join(', ')}) and each page credits the original author. ${mit} of them are MIT licensed. Always check the licence on the page of the component you use.`,
        ],
        links: [{ label: 'Browse all components', href: '/components' }],
      },
      {
        heading: 'How to choose one',
        body: [
          'Open a component and check three things: the live preview behaves the way your product needs, the dependency list is small enough for your project, and the licence fits how you will use it.',
          'Components that use framer-motion need that package installed. Components with no dependencies are plain React and Tailwind CSS and are the easiest to adopt.',
        ],
        links: [{ label: 'Install a component step by step', href: '/guides/install-a-component' }],
      },
      {
        heading: 'Use them from a coding agent',
        body: ['The same catalog is available through an MCP server, so Claude Code, Cursor, Codex or Windsurf can search for a component and install it without you copying anything by hand.'],
        links: [{ label: 'Connect the MCP server', href: '/mcp' }],
      },
    ],
  },
  {
    slug: 'install-a-component',
    title: 'How to install and use a component',
    question: 'How do I install a component from NexxBuild into my React project?',
    answer: 'Run the shadcn CLI with the component\'s registry URL. It copies the source files into your project and installs the dependencies, so you own the code and can edit it.',
    published: '2026-11-29',
    updated: '2026-11-29',
    sections: [
      {
        heading: 'Before you start',
        body: ['You need a React project that uses Tailwind CSS, such as a Next.js or Vite app. The shadcn CLI is run with npx, so there is nothing to install globally.'],
      },
      {
        heading: 'Install with one command',
        body: ['Every component page shows its exact command. The pattern is the same for all of them: the registry URL ends with the component slug.'],
        code: { lang: 'bash', text: 'npx shadcn@latest add https://YOUR-SITE/r/animated-tabs.json' },
      },
      {
        heading: 'Then import it',
        body: ['The CLI prints where it wrote the files. Import the component from that path and render it. Because the files live in your repository, you can change the styling or behaviour freely, as long as you keep the licence and credit that come with it.'],
        code: { lang: 'tsx', text: "import { AnimatedTabs } from '@/components/ui/animated-tabs';\n\nexport default function Page() {\n  return <AnimatedTabs />;\n}" },
      },
      {
        heading: 'Prefer to let an agent do it',
        body: ['Connect the MCP server and ask your coding agent for the component by name. It reads the same registry and runs the same install.'],
        links: [{ label: 'MCP server setup', href: '/mcp' }, { label: 'All components', href: '/components' }],
      },
    ],
  },
  {
    slug: 'responsive-product-gallery',
    title: 'How to build a responsive product gallery in React',
    question: 'How can I build a responsive product gallery with front and back views in React?',
    answer: 'Start from a rail of product cards that scroll horizontally on small screens and sit in a grid on large ones, and flip each card between its front and back image on hover or tap. The Product Rail Gallery component does this and you can use it as a starting point.',
    description: 'Build a responsive product gallery in React: a swipeable rail on phones, a grid on large screens, and cards that flip between front and back views.',
    published: '2026-11-29',
    updated: '2026-11-29',
    sections: [
      {
        heading: 'The layout',
        body: ['Use a horizontal scroll container on phones with scroll snapping so one card settles into view, and a grid with several columns from tablet width upward. Keep card images at a fixed aspect ratio so the page does not jump while images load.'],
      },
      {
        heading: 'The front and back view',
        body: ['Stack two images in each card and swap which one is visible. On devices with a pointer, swap on hover. On touch screens there is no hover, so swap on tap and make the control reachable by keyboard as well.'],
      },
      {
        heading: 'Start from a working component',
        body: ['The Product Rail Gallery in this library is a responsive rail with interactive front and back views. Open it to see it running, read the source, and install it into your project.'],
        links: [{ label: 'Product Rail Gallery', href: '/components/product-rail-gallery' }, { label: 'Commerce components', href: '/components?category=Commerce' }],
      },
    ],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
