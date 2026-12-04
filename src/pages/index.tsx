import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useEffect, useMemo, useRef, useState } from 'react';

/* -------------------------------------------------------------------------- */
/*  Data                                                                      */
/* -------------------------------------------------------------------------- */
interface CourseClass {
  id: number;
  date: string;
  title: string;
  description: string;
  topics: string[];
  slides: number;
  minutes: number;
  motif: keyof typeof MOTIFS;
  href: string;
}

const COURSE = { name: 'Competitive Programming', term: 'Fall 2026' };

const CLASSES: CourseClass[] = [
  // {
  //   id: 1,
  //   date: '2026-08-11',
  //   title: 'Complexity and reading constraints',
  //   description:
  //     'Big-O in practice: estimate operations from the constraints and predict a TLE before you submit.',
  //   topics: ['Foundations'],
  //   slides: 16,
  //   minutes: 90,
  //   motif: 'curve',
  //   href: '/slides/01-complexity',
  // },
  // {
  //   id: 2,
  //   date: '2026-08-18',
  //   title: 'C++ and the STL for contests',
  //   description:
  //     'Fast I/O, vector, set, map and priority_queue, plus the template worth typing from memory.',
  //   topics: ['Foundations'],
  //   slides: 22,
  //   minutes: 100,
  //   motif: 'array',
  //   href: '/slides/02-cpp-stl',
  // },
  // {
  //   id: 3,
  //   date: '2026-08-25',
  //   title: 'Sorting and binary search',
  //   description:
  //     'Custom comparators, lower_bound and upper_bound, and binary search on the answer.',
  //   topics: ['Searching and sorting'],
  //   slides: 18,
  //   minutes: 95,
  //   motif: 'bars',
  //   href: '/slides/03-binary-search',
  // },
  // {
  //   id: 4,
  //   date: '2026-09-01',
  //   title: 'Prefix sums and two pointers',
  //   description:
  //     'Range sums in O(1), difference arrays for range updates, and sliding windows.',
  //   topics: ['Techniques'],
  //   slides: 17,
  //   minutes: 90,
  //   motif: 'prefix',
  //   href: '/slides/04-prefix-sums',
  // },
  // {
  //   id: 5,
  //   date: '2026-09-08',
  //   title: 'Greedy algorithms',
  //   description:
  //     'Exchange arguments, interval scheduling, and how to tell when greedy is actually correct.',
  //   topics: ['Techniques'],
  //   slides: 19,
  //   minutes: 95,
  //   motif: 'intervals',
  //   href: '/slides/05-greedy',
  // },
  // {
  //   id: 6,
  //   date: '2026-09-15',
  //   title: 'Graph traversal: BFS and DFS',
  //   description:
  //     'Adjacency lists, connected components, grids as graphs and shortest paths without weights.',
  //   topics: ['Graphs'],
  //   slides: 21,
  //   minutes: 100,
  //   motif: 'graph',
  //   href: '/slides/06-bfs-dfs',
  // },
  {
    id: 7,
    date: '2026-09-22',
    title: 'Dynamic programming: recursion to tabulation',
    description:
      'Overlapping subproblems, memoization, bottom-up tables, coin change and the 0/1 knapsack.',
    topics: ['Dynamic programming'],
    slides: 25,
    minutes: 125,
    motif: 'dp',
    href: '/slides/07-dynamic-programming',
  },
];

const NEXT_CLASS = { id: 8, date: '2026-09-29', title: '2D DP: grids and knapsack variants' };

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */
function formatDate(iso: string, withYear = true): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString(
    'en-US',
    withYear
      ? { month: 'short', day: 'numeric', year: 'numeric' }
      : { month: 'short', day: 'numeric' },
  );
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi'));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark
            key={i}
            className="rounded-sm bg-amber-200 px-0.5 text-current dark:bg-amber-400/30"
          >
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Theme                                                                     */
/* -------------------------------------------------------------------------- */
const THEME_KEY = 'lecture-slides-theme';
type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* storage unavailable */
  }
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'light' || attr === 'dark') return attr;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
  }, [theme]);
  const choose = (next: Theme) => {
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* the choice still applies for this visit */
    }
  };
  return [theme, choose];
}

const SunIcon = () => (
  <svg
    viewBox="0 0 20 20"
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <circle cx="10" cy="10" r="3.5" />
    <path
      d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6L16 16M4 16l1.4-1.4M14.6 5.4L16 4"
      strokeLinecap="round"
    />
  </svg>
);

const MoonIcon = () => (
  <svg
    viewBox="0 0 20 20"
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7z" strokeLinejoin="round" />
  </svg>
);

function ThemeSwitch({ theme, onChange }: { theme: Theme; onChange: (t: Theme) => void }) {
  const options: { value: Theme; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Light', icon: <SunIcon /> },
    { value: 'dark', label: 'Dark', icon: <MoonIcon /> },
  ];
  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex shrink-0 rounded-md border border-slate-300 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-950"
    >
      {options.map((o) => {
        const active = theme === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700 sm:px-3 ${
              active
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-50'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {o.icon}
            <span className="sr-only sm:not-sr-only">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Slide thumbnails                                                           */
/* -------------------------------------------------------------------------- */
const S = {
  grid: 'stroke-slate-200 dark:stroke-slate-800',
  cell: 'fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700',
  done: 'fill-slate-200 stroke-slate-300 dark:fill-slate-800 dark:stroke-slate-600',
  read: 'fill-blue-100 stroke-blue-600 dark:fill-blue-950 dark:stroke-blue-400',
  now: 'fill-amber-300 stroke-amber-500 dark:fill-amber-400 dark:stroke-amber-300',
  line: 'stroke-blue-600 dark:stroke-blue-400',
  soft: 'stroke-slate-400 dark:stroke-slate-500',
  limit: 'stroke-rose-500 dark:stroke-rose-400',
  mark: 'fill-blue-600 dark:fill-blue-400',
} as const;

const MOTIFS = {
  dp: () => (
    <g strokeWidth="1.2">
      {(['done', 'done', 'done', 'read', 'read', 'now', 'cell'] as const).map((k, i) => (
        <rect key={i} x={14 + i * 20} y="46" width="16" height="16" rx="2.5" className={S[k]} />
      ))}
      <path d="M82 44 Q102 14 122 44" className={S.line} strokeWidth="1.5" />
      <path d="M102 44 Q112 28 122 44" className={S.line} strokeWidth="1.5" />
    </g>
  ),
  curve: () => (
    <g strokeWidth="1.5" strokeLinecap="round">
      <path d="M22 74 H142 M22 74 V14" className={S.soft} />
      <path d="M22 30 H142" className={S.limit} strokeDasharray="3 3" strokeWidth="1" />
      <path d="M22 74 L142 62" className={S.line} />
      <path d="M22 74 Q84 68 142 46" className={S.line} />
      <path d="M22 74 Q104 72 126 16" className="stroke-amber-500 dark:stroke-amber-300" strokeWidth="2" />
    </g>
  ),
  array: () => (
    <g strokeWidth="1.2">
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x={16 + i * 16}
          y="32"
          width="14"
          height="14"
          rx="2"
          className={i < 5 ? S.done : i === 5 ? S.now : S.cell}
        />
      ))}
      <path d="M99 60 l4 -6 l4 6 z" className={S.mark} />
      <path d="M16 68 v4 H142 v-4" className={S.soft} />
    </g>
  ),
  bars: () => (
    <g strokeWidth="1.2">
      {Array.from({ length: 9 }, (_, i) => {
        const h = 10 + i * 6.5;
        const cls = i < 2 ? S.done : i === 5 ? S.now : S.read;
        return <rect key={i} x={22 + i * 13} y={70 - h} width="9" height={h} rx="1.5" className={cls} />;
      })}
      <path d="M44.5 82 l4 -6 l4 6 z M122.5 82 l4 -6 l4 6 z" className={S.mark} />
    </g>
  ),
  prefix: () => (
    <g strokeWidth="1.2">
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x={10 + i * 18}
          y="46"
          width="15"
          height="15"
          rx="2"
          className={i === 5 ? S.now : i >= 2 && i <= 4 ? S.read : S.cell}
        />
      ))}
      <path d="M46 40 V33 H115 V40" className={S.line} strokeWidth="1.5" />
    </g>
  ),
  intervals: () => (
    <g strokeWidth="1.2">
      {(
        [
          [20, 70, S.read],
          [40, 120, S.done],
          [78, 110, S.read],
          [95, 140, S.done],
          [118, 146, S.now],
        ] as [number, number, string][]
      ).map(([a, b, cls], k) => (
        <rect key={k} x={a} y={16 + k * 13} width={b - a} height="7" rx="3.5" className={cls} />
      ))}
    </g>
  ),
  graph: () => {
    const nodes: [number, number][] = [
      [30, 45],
      [64, 22],
      [64, 68],
      [100, 30],
      [102, 66],
      [134, 46],
    ];
    const edges: [number, number][] = [
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 5],
      [4, 5],
    ];
    const state = [S.now, S.read, S.read, S.cell, S.cell, S.cell] as const;
    return (
      <g strokeWidth="1.4">
        {edges.map(([a, b], k) => (
          <line
            key={k}
            x1={nodes[a][0]}
            y1={nodes[a][1]}
            x2={nodes[b][0]}
            y2={nodes[b][1]}
            className={a === 0 ? S.line : S.soft}
          />
        ))}
        {nodes.map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r="7" className={state[k]} />
        ))}
      </g>
    );
  },
};

function SlideThumb({ motif }: { motif: keyof typeof MOTIFS }) {
  const draw = MOTIFS[motif];
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full" fill="none" aria-hidden="true">
      <g className={S.grid} strokeWidth="0.5">
        {Array.from({ length: 15 }, (_, i) => (
          <line key={`v${i}`} x1={(i + 1) * 10} y1="0" x2={(i + 1) * 10} y2="90" />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={(i + 1) * 10} x2="160" y2={(i + 1) * 10} />
        ))}
      </g>
      {draw ? draw() : null}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Card                                                                      */
/* -------------------------------------------------------------------------- */
interface CopyState {
  id: number;
  status: 'ok' | 'fail';
}

function ClassCard({
  item,
  terms,
  isLatest,
  copyStatus,
  onCopy,
}: {
  item: CourseClass;
  terms: string[];
  isLatest: boolean;
  copyStatus: 'ok' | 'fail' | null;
  onCopy: (item: CourseClass) => void;
}) {
  const copyLabel =
    copyStatus === 'ok' ? 'Link copied' : copyStatus === 'fail' ? 'Copy failed' : 'Copy link';
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-400">
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={-1}
        aria-hidden="true"
        className="relative block aspect-video border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
      >
        <SlideThumb motif={item.motif} />
        {isLatest ? (
          <span className="absolute left-3 top-3 rounded-full bg-amber-300 px-2.5 py-0.5 text-xs font-semibold text-amber-950">
            Latest
          </span>
        ) : null}
      </a>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-blue-700 dark:text-blue-400">Class {item.id}</span>
          <time dateTime={item.date} className="text-slate-500 dark:text-slate-400">
            {formatDate(item.date)}
          </time>
        </div>

        <h2 className="mt-2 text-lg font-semibold leading-snug text-slate-900 dark:text-slate-50">
          <Highlight text={item.title} terms={terms} />
        </h2>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          <Highlight text={item.description} terms={terms} />
        </p>

        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Topics">
          {item.topics.map((t) => (
            <li
              key={t}
              className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {t}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-5">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {item.slides} slides, {item.minutes} minutes
          </p>
          <div className="mt-3 flex gap-2">
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open slides for class ${item.id}: ${item.title}`}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-md bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
            >
              Open slides
            </a>
            <button
              type="button"
              onClick={() => onCopy(item)}
              aria-live="polite"
              className={`inline-flex h-10 w-28 shrink-0 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                copyStatus === 'ok'
                  ? 'border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-400'
                  : copyStatus === 'fail'
                    ? 'border-rose-500 text-rose-600 dark:text-rose-400'
                    : 'border-slate-300 text-slate-700 hover:border-blue-600 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400'
              }`}
            >
              {copyLabel}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */
export default function CourseSlidesDashboard() {
  const { siteConfig: { baseUrl } } = useDocusaurusContext();
  const classes = useMemo(
    () => CLASSES.map((c) => ({ ...c, href: baseUrl + c.href.slice(1) })),
    [baseUrl],
  );
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('All');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [copied, setCopied] = useState<CopyState | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [theme, setTheme] = useTheme();

  const latest = useMemo(() => classes.reduce((a, b) => (a.date > b.date ? a : b)), []);

  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    classes.forEach((c) => c.topics.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
    return Array.from(counts.entries());
  }, []);

  const terms = useMemo(
    () =>
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [query],
  );

  const visible = useMemo(() => {
    const list = classes.filter((c) => {
      if (topic !== 'All' && !c.topics.includes(topic)) return false;
      if (!terms.length) return true;
      const haystack =
        `class ${c.id} ${c.title} ${c.description} ${c.topics.join(' ')}`.toLowerCase();
      return terms.every((t) => haystack.includes(t));
    });
    return list.sort((a, b) =>
      sort === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
    );
  }, [terms, topic, sort]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(null), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const copyLink = async (item: CourseClass) => {
    try {
      const url = new URL(item.href, window.location.href).toString();
      await navigator.clipboard.writeText(url);
      setCopied({ id: item.id, status: 'ok' });
    } catch {
      setCopied({ id: item.id, status: 'fail' });
    }
  };

  const clearFilters = () => {
    setQuery('');
    setTopic('All');
    searchRef.current?.focus();
  };

  const chipClass = (active: boolean) =>
    `inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
      active
        ? 'border-blue-700 bg-blue-700 font-semibold text-white dark:border-blue-400 dark:bg-blue-400 dark:text-slate-950'
        : 'border-slate-300 bg-white text-slate-700 hover:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-400'
    }`;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-5 sm:px-6 lg:px-8 lg:pb-14">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {COURSE.name}, {COURSE.term}
            </p>
            <ThemeSwitch theme={theme} onChange={setTheme} />
          </div>

          <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between lg:mt-10">
            <div className="max-w-2xl">
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Lecture slides</h1>
              <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-400">
                Every deck from class in one place. Open one to review at your own pace, or to
                present it again.
              </p>
            </div>

            <div className="flex flex-col gap-3 md:items-end">
              <a
                href={latest.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-md bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
              >
                Open class {latest.id} slides
              </a>
              <p className="text-sm text-slate-500 dark:text-slate-400 md:text-right">
                Next class on {formatDate(NEXT_CLASS.date, false)}: {NEXT_CLASS.title}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Search and filters */}
      <div className="z-10 border-b border-slate-200 bg-slate-100/90 backdrop-blur sm:sticky sm:top-0 dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="class-search" className="sr-only">
                Search classes
              </label>
              <svg
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="8.5" cy="8.5" r="5.5" />
                <path d="M13 13l4 4" strokeLinecap="round" />
              </svg>
              <input
                id="class-search"
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setQuery('');
                }}
                placeholder="Search by title, topic or class number"
                autoComplete="off"
                className="h-11 w-full rounded-md border border-slate-300 bg-white pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <svg
                    viewBox="0 0 20 20"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                  </svg>
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-slate-300 px-1.5 text-xs text-slate-500 sm:block dark:border-slate-700 dark:text-slate-400">
                  /
                </kbd>
              )}
            </div>

            <label htmlFor="class-sort" className="sr-only">
              Sort classes
            </label>
            <select
              id="class-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}
              className="h-11 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          <div
            className="mt-3 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by topic"
          >
            <button
              type="button"
              onClick={() => setTopic('All')}
              aria-pressed={topic === 'All'}
              className={chipClass(topic === 'All')}
            >
              All topics
            </button>
            {topics.map(([name, count]) => (
              <button
                key={name}
                type="button"
                onClick={() => setTopic(name)}
                aria-pressed={topic === name}
                className={chipClass(topic === name)}
              >
                {name}
                <span className={topic === name ? 'opacity-80' : 'text-slate-400 dark:text-slate-500'}>
                  {count}
                </span>
              </button>
            ))}
            <span
              className="w-full text-sm text-slate-500 sm:ml-auto sm:w-auto dark:text-slate-400"
              aria-live="polite"
            >
              Showing {visible.length} of {classes.length} classes
            </span>
          </div>
        </div>
      </div>

      {/* Grid */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {visible.length ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item) => (
              <ClassCard
                key={item.id}
                item={item}
                terms={terms}
                isLatest={item.id === latest.id}
                copyStatus={copied && copied.id === item.id ? copied.status : null}
                onCopy={copyLink}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              No classes match {query ? `"${query}"` : 'this filter'}
              {topic !== 'All' ? ` in ${topic}` : ''}.
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try fewer words, a class number, or another topic.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-flex h-10 items-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:border-blue-600 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
            >
              Clear search and filters
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
