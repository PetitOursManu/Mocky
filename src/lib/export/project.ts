/**
 * Assemble a RUNNABLE Vite + React + Tailwind project from a set of screens.
 * Returns a flat list of {path, content} files ready to be zipped.
 *
 * Stack targets:
 *  - 'plain'   : Tailwind + the vendored Mocky UI packs.
 *  - 'shadcn'  : same, plus a shadcn-compatible setup (components.json, the
 *                standard cn(), shadcn tailwind theme) so `npx shadcn add …`
 *                inherits the DESIGN.md brand via globals.css.
 *  - 'daisyui' : Tailwind + the daisyUI plugin.
 */
import { iconsFor } from '../visuals/iconData'
import { scenesFor } from '../places'
import type { Screen } from '../project'
import type { ZipEntry } from '../zip'
import { pascalCase } from '../export'
import { rewriteScreenToEsm } from './rewrite'
import { uiFiles } from './snippets'
import { capabilitiesUsedBy } from '../capabilities/select'
import { globalsCssFromDesign } from './theme'

export type StackTarget = 'plain' | 'shadcn' | 'daisyui'

export interface ExportOptions {
  stack: StackTarget
  designMarkdown?: string
  projectName?: string
  /** BCP-47 two-letter tag for `<html lang>`. Defaults to 'en'. */
  lang?: string
  /** `<meta name="description">`. Omitted entirely when absent — an empty one is worse than none. */
  description?: string
}

interface NamedScreen {
  screen: Screen
  /** unique PascalCase base used for the file + import alias */
  base: string
}

/** Assign unique PascalCase file bases to each screen. */
function nameScreens(screens: Screen[]): NamedScreen[] {
  const used = new Set<string>()
  return screens.map((screen) => {
    let base = pascalCase(screen.name || screen.componentName || 'Screen')
    let candidate = base
    let i = 2
    while (used.has(candidate.toLowerCase())) candidate = `${base}${i++}`
    used.add(candidate.toLowerCase())
    return { screen, base: candidate }
  })
}

// ---- static templates -------------------------------------------------------

/**
 * The one runtime dependency a generated screen can ADD, and it is added only
 * when a screen asked for it.
 *
 * `<Scene3D>` reads `window.THREE`; the exported `scene3d.tsx` is what puts it
 * there (see `snippets.ts`). Shipping 600 KB of three.js into every export —
 * most of which have no scene at all — would be paying for the catalogue rather
 * than for the screens, and the component's own fallback is a calm gradient, so
 * the project without it still builds and still renders.
 *
 * The version is pinned to the one Mocky vendors, so a scene drawn in the
 * preview is the same scene drawn in the exported project.
 */
const THREE_VERSION = '^0.185.1'

/** The version Mocky vendors (`public/vendor/tegaki.js`), exactly: a bundle is font data, and its format moves with the renderer. */
const TEGAKI_VERSION = '1.1.0'

function packageJson(name: string, stack: StackTarget, three = false, tegaki = false): string {
  const deps: Record<string, string> = {
    react: '^18.3.1',
    'react-dom': '^18.3.1',
  }
  if (three) deps['three'] = THREE_VERSION
  if (tegaki) deps['tegaki'] = TEGAKI_VERSION
  const devDeps: Record<string, string> = {
    '@types/react': '^18.3.12',
    '@types/react-dom': '^18.3.1',
    '@vitejs/plugin-react': '^4.3.4',
    autoprefixer: '^10.4.20',
    postcss: '^8.4.49',
    tailwindcss: '^3.4.17',
    typescript: '^5.7.2',
    vite: '^5.4.11',
  }
  if (stack === 'shadcn') {
    deps['class-variance-authority'] = '^0.7.1'
    deps['clsx'] = '^2.1.1'
    deps['tailwind-merge'] = '^2.6.0'
    deps['tailwindcss-animate'] = '^1.0.7'
    deps['lucide-react'] = '^0.468.0'
  }
  if (stack === 'daisyui') {
    devDeps['daisyui'] = '^4.12.10'
  }
  return (
    JSON.stringify(
      {
        name,
        private: true,
        version: '0.1.0',
        type: 'module',
        scripts: {
          dev: 'vite',
          build: 'tsc && vite build',
          preview: 'vite preview',
        },
        dependencies: deps,
        devDependencies: devDeps,
      },
      null,
      2,
    ) + '\n'
  )
}

function viteConfig(): string {
  return `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// Classic JSX runtime so the exported screens' \`import React\` is genuinely used.
export default defineConfig({
  plugins: [react({ jsxRuntime: 'classic' })],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
})
`
}

function tsconfig(): string {
  return (
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2020',
          useDefineForClassFields: true,
          lib: ['ES2020', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          skipLibCheck: true,
          moduleResolution: 'bundler',
          allowImportingTsExtensions: true,
          resolveJsonModule: true,
          isolatedModules: true,
          noEmit: true,
          jsx: 'react',
          // Lenient on purpose: the vendored packs and generated screens are
          // untyped and may carry unused imports. This keeps `npm run build`
          // (tsc) green without hand-annotating machine-written code.
          strict: false,
          noImplicitAny: false,
          noUnusedLocals: false,
          noUnusedParameters: false,
          baseUrl: '.',
          paths: { '@/*': ['./src/*'] },
        },
        include: ['src'],
      },
      null,
      2,
    ) + '\n'
  )
}

/** Escape for HTML text and double-quoted attribute values alike. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * The exported document's head.
 *
 * Exported so `src/lib/audit` can check what this REALLY writes rather than a
 * description of it — a report that grades a template from memory goes stale
 * the first time the template changes.
 *
 * Three things here were wrong until the audit went looking, and all three were
 * invisible because nobody reads their own export's `<head>`:
 *
 *  - the title was the *slugified package name* (`my-shop`), not the project's
 *    name (`My Shop`). It is the single most visible string in a search result
 *    and it was a filename.
 *  - `lang` was hardcoded `en` for every export, including French projects. It
 *    is what tells a screen reader which language to pronounce, so it was not a
 *    cosmetic default: it made every French export unreadable aloud.
 *  - there was no description at all, so a search engine had to invent one.
 */
export function indexHtml(
  title: string,
  opts: { lang?: string; description?: string } = {},
): string {
  // Two letters, no more: `lang` takes a BCP-47 tag and anything else here
  // would have come from a place that does not know that.
  const lang = /^[a-z]{2}$/i.test(opts.lang || '') ? (opts.lang as string).toLowerCase() : 'en'
  const description = (opts.description || '').trim()
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
${description ? `    <meta name="description" content="${escapeHtml(description.slice(0, 160))}" />\n` : ''}  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`
}

function postcssConfig(): string {
  return `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
`
}

function tailwindConfig(stack: StackTarget): string {
  if (stack === 'shadcn') {
    return `import type { Config } from 'tailwindcss'

// shadcn-compatible theme: colors resolve to the CSS variables in globals.css,
// which are derived from your DESIGN.md. \`npx shadcn add …\` inherits the brand.
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '2rem', screens: { '2xl': '1400px' } },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        secondary: { DEFAULT: 'hsl(var(--secondary))', foreground: 'hsl(var(--secondary-foreground))' },
        destructive: { DEFAULT: 'hsl(var(--destructive))', foreground: 'hsl(var(--destructive-foreground))' },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
        popover: { DEFAULT: 'hsl(var(--popover))', foreground: 'hsl(var(--popover-foreground))' },
        card: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
      },
      borderRadius: { lg: 'var(--radius)', md: 'calc(var(--radius) - 2px)', sm: 'calc(var(--radius) - 4px)' },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config
`
  }
  const daisy = stack === 'daisyui' ? '\n  plugins: [require(\'daisyui\')],' : ''
  return `import type { Config } from 'tailwindcss'

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {} },${daisy}
} satisfies Config
`
}

function mainTsx(): string {
  return `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './globals.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
`
}

/** A simple client-side router: a sidebar to switch between screens. */
function appTsx(named: NamedScreen[]): string {
  const imports = named
    .map((n, i) => `import Screen${i} from './screens/${n.base}'`)
    .join('\n')
  const list = named
    .map(
      (n, i) =>
        `  { name: ${JSON.stringify(n.screen.name || n.base)}, route: ${JSON.stringify(n.screen.route || '')}, Component: Screen${i} }`,
    )
    .join(',\n')
  return `import React, { useEffect, useState } from 'react'
${imports}

const SCREENS = [
${list},
]

// A working prototype's MockyFlow.go("cart") (components/ui/flow.jsx): the
// screen that declares the route, else the one whose name is the route.
const slug = (s) => String(s || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
function screenFor(route) {
  const r = slug(route)
  const i = SCREENS.findIndex((s) => s.route === r)
  return i >= 0 ? i : SCREENS.findIndex((s) => slug(s.name) === r)
}

export default function App() {
  const [active, setActive] = useState(0)
  useEffect(() => {
    const onGo = (e) => {
      const i = screenFor(e.detail && e.detail.route)
      if (i >= 0) setActive(i)
    }
    window.addEventListener('mocky:flow-go', onGo)
    return () => window.removeEventListener('mocky:flow-go', onGo)
  }, [])
  const Current = SCREENS[active]?.Component ?? (() => null)
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <nav className="w-56 shrink-0 border-r p-4 space-y-1">
        <div className="mb-3 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Screens</div>
        {SCREENS.map((s, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            className={\`block w-full rounded-md px-3 py-2 text-left text-sm \${i === active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}\`}
          >
            {s.name}
          </button>
        ))}
      </nav>
      <main className="flex-1 overflow-auto">
        <Current />
      </main>
    </div>
  )
}
`
}

function componentsJson(): string {
  return (
    JSON.stringify(
      {
        $schema: 'https://ui.shadcn.com/schema.json',
        style: 'default',
        rsc: false,
        tsx: true,
        tailwind: {
          config: 'tailwind.config.ts',
          css: 'src/globals.css',
          baseColor: 'slate',
          cssVariables: true,
        },
        aliases: { components: '@/components', utils: '@/lib/utils' },
      },
      null,
      2,
    ) + '\n'
  )
}

/** For the shadcn target, use the standard clsx + tailwind-merge cn(). */
function shadcnUtilsTs(): string {
  return `import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
`
}

function readme(name: string, stack: StackTarget, screenCount: number): string {
  const lines = [
    `# ${name}`,
    '',
    `A runnable Vite + React + Tailwind project exported from Mocky — ${screenCount} screen${screenCount === 1 ? '' : 's'}.`,
    '',
    '## Getting started',
    '',
    '```bash',
    'npm install',
    'npm run dev',
    '```',
    '',
    '`src/globals.css` carries the color tokens derived from your DESIGN.md as CSS custom properties (light + dark).',
    '',
  ]
  if (stack === 'shadcn') {
    lines.push(
      '## Adding shadcn/ui components',
      '',
      'This project is shadcn-ready — the theme tokens already live in `src/globals.css`, so components inherit your brand automatically.',
      '',
      '```bash',
      'npx shadcn@latest init   # accept the detected config (components.json is included)',
      'npx shadcn@latest add button card input',
      '```',
      '',
      'No manual theming needed: `add`ed components read the same `--primary`, `--background`, `--radius`, … tokens.',
      '',
    )
  }
  if (stack === 'daisyui') {
    lines.push(
      '## daisyUI',
      '',
      'The daisyUI plugin is enabled in `tailwind.config.ts`. Use its semantic classes (`btn`, `card`, …) directly.',
      '',
    )
  }
  lines.push(
    '## Structure',
    '',
    '- `src/screens/*` — one component per screen.',
    '- `src/components/ui/*` — the components the screens use: icons, charts, animation (`<Animated>`),',
    '  a 3D scene (`<Scene3D>`), a scroll sequence and a film player. Plain JavaScript with a `.d.ts`',
    '  beside each one, so your own TypeScript is checked and the vendored code is not.',
    stack === 'shadcn'
      ? '- `src/lib/utils.ts` — the `cn()` class-name helper.'
      : '- `src/lib/utils.js` — the `cn()` class-name helper.',
    '',
  )
  /*
   * Two things a reader will otherwise discover by being surprised: what a
   * scene needs, and what a film and an image point at.
   */
  lines.push(
    '## Media and 3D',
    '',
    '- `<Scene3D>` draws with three.js when the project depends on it (it is in `package.json` only if a',
    '  screen uses one) and draws a calm gradient otherwise. The component reads `window.THREE`;',
    '  `src/components/ui/scene3d.jsx` is what puts it there.',
    '- Images and films are still served by Mocky: a `src="/api/images/…"` or `"/api/video/…"` resolves',
    '  only where that server is. Copy the files and rewrite those paths before deploying elsewhere.',
    '',
  )
  /*
   * Mocky is AGPL, and an export carries Mocky's own components. Without this
   * section a reader of the zip alone could not know that the NOTICE's output
   * exception frees them, and would have to assume the site they publish with
   * these files has to be AGPL too.
   */
  lines.push(
    '## License',
    '',
    'This project is yours, under whatever terms you choose. Mocky is AGPL-3.0-or-later, and it grants an',
    'explicit exception for the files it produces — the screens, `src/components/ui/*`, `src/lib/*` and the',
    'scaffolding — so the AGPL does not follow them here. A file that carries its own notice (the MIT',
    'header on `cn()`, for instance) stays under that notice. The exact wording is in Mocky\'s `NOTICE`:',
    'https://github.com/PetitOursManu/Mocky/blob/main/NOTICE',
    '',
  )
  return lines.join('\n')
}

// ---- assembly ---------------------------------------------------------------

/**
 * Build every file of the exported project. Async because the screen rewrite
 * uses Babel to analyze scope.
 */
export async function buildProjectFiles(
  screens: Screen[],
  opts: ExportOptions,
): Promise<ZipEntry[]> {
  const name = (opts.projectName || 'mocky-app').replace(/[^a-zA-Z0-9-_]+/g, '-').toLowerCase() || 'mocky-app'
  const named = nameScreens(screens)
  /*
   * Does anything here draw a 3D scene?
   *
   * Asked of the CODE rather than of `screen.caps`: a capability is what the
   * prompt selected, and this needs to know what the screens actually reach
   * for — which is exactly what `capabilitiesUsedBy` answers, by the globals
   * each pack declares. A project with no scene gets no three.js.
   */
  const usesThree = screens.some((screen) => capabilitiesUsedBy(screen.code || '').includes('scene3d'))
  // The same question for handwriting: tegaki and its fonts only when a screen writes by hand.
  const usesTegaki = screens.some((screen) => capabilitiesUsedBy(screen.code || '').includes('handwriting'))
  const files: ZipEntry[] = []

  // Root config
  files.push({ name: 'package.json', content: packageJson(name, opts.stack, usesThree, usesTegaki) })
  files.push({ name: 'vite.config.ts', content: viteConfig() })
  files.push({ name: 'tsconfig.json', content: tsconfig() })
  // The project's real name, not `name` — that one is slugified for package.json
  // and npm, and a <title> of "my-shop" is a filename shown to a reader.
  files.push({
    name: 'index.html',
    content: indexHtml(opts.projectName?.trim() || name, { lang: opts.lang, description: opts.description }),
  })
  files.push({ name: 'tailwind.config.ts', content: tailwindConfig(opts.stack) })
  files.push({ name: 'postcss.config.js', content: postcssConfig() })

  // src entry + router
  files.push({ name: 'src/main.tsx', content: mainTsx() })
  files.push({ name: 'src/App.tsx', content: appTsx(named) })
  files.push({ name: 'src/globals.css', content: globalsCssFromDesign(opts.designMarkdown) })

  /*
   * Vendored UI packs (+ cn).
   *
   * For shadcn the standard `cn` replaces ours — it is real TypeScript (clsx +
   * tailwind-merge), so it ships as `utils.ts` and the JS pair goes: two
   * modules answering to `@/lib/utils` is one of them being resolved at random.
   */
  // The Phosphor icons the visuals name, carried in the file (lib/visuals/iconData.ts).
  const icons = await iconsFor(screens.map((screen) => screen.code || '')).catch(() => ({}))
  // The neighbourhoods the screens draw, carried the same way (lib/places.ts):
  // one that cannot be read is left out and its plan draws an empty tile —
  // an export never fails for a map (Q1).
  const places = await scenesFor(screens.map((screen) => screen.code || '')).catch(() => ({}))
  for (const f of uiFiles({ three: usesThree, tegaki: usesTegaki, icons, places })) {
    if (opts.stack === 'shadcn' && (f.path === 'src/lib/utils.js' || f.path === 'src/lib/utils.d.ts')) continue
    files.push({ name: f.path, content: f.content })
  }
  if (opts.stack === 'shadcn') files.push({ name: 'src/lib/utils.ts', content: shadcnUtilsTs() })

  // Screens (rewritten to explicit ESM)
  for (const n of named) {
    const { source } = await rewriteScreenToEsm(n.screen.code)
    files.push({ name: `src/screens/${n.base}.tsx`, content: source })
  }

  // shadcn config
  if (opts.stack === 'shadcn') {
    files.push({ name: 'components.json', content: componentsJson() })
  }

  files.push({ name: 'README.md', content: readme(name, opts.stack, screens.length) })
  return files
}
