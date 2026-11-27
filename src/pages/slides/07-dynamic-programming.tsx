/**
 * Dynamic Programming: from recursion to tabulation
 * Interactive lecture slides for a university competitive programming course.
 *
 * Stack: React + Tailwind core utilities, plus one small theme stylesheet
 * (CSS variables) so light and dark mode share every component.
 *
 * Keys:  ← →  slides    ↓ ↑  step the animation    Space  play/pause    T  theme
 *
 * Colour language used on every slide:
 *   highlighter yellow = what is executing / being written right now
 *   blue               = on the call stack, or a value being read
 *   green              = cached or correct
 *   red                = repeated work, overflow, or a failing verdict
 */
import React, { useState, useEffect, useMemo, useRef, useCallback, createContext, useContext } from "react";
import { ChevronLeft, ChevronRight, Sun, Moon, Play, Pause, RotateCcw, SkipForward, Maximize2, ExternalLink } from "lucide-react";

/* ============================================================================
   TypeScript types
   ========================================================================== */
type SpeedKey = "slow" | "normal" | "fast";
type TokenKind = "com" | "str" | "num" | "kw" | "type" | "fn" | "id" | "plain" | "pre";

interface Token { v: string; k: TokenKind; }
interface Section { id: number; name: string; short: string; minutes: number; }
interface StepHandle { next: () => void; prev: () => void; toggle: () => void; }
interface StepperApi {
  i: number; total: number; playing: boolean;
  speed: SpeedKey; setSpeed: (s: SpeedKey) => void;
  atEnd: boolean; next: () => void; prev: () => void;
  reset: () => void; end: () => void; seek: (v: number) => void; toggle: () => void;
}
interface TreeNode { id: number; n: number; parent: number | null; depth: number; children: number[]; }
interface LayoutResult { pos: Record<number, { x: number; y: number }>; leaves: number; depth: number; }
interface TreeNodeState { visible: boolean; cls: string; val?: number; edge?: string; faded?: boolean; fadeTo?: number; }
interface FibStep {
  line: number; active: number | null; note: string;
  status: Record<number, string>; vals: Record<number, number>;
  visible: number; memo: number[]; calls: number; hits: number;
  lookup?: { idx: number; hit: boolean }; stored?: number; final?: boolean;
}
interface SimFibResult { nodes: TreeNode[]; steps: FibStep[]; result: number; }
interface FactFrame { key: string; label: string; state: string; note: string; }
interface FactStep { line: number; note: string; stack: FactFrame[]; output?: number; }
interface TabStep {
  line: number; note: string; dp: number[]; done: boolean[];
  i?: number; cur?: number; reads?: number[]; pre?: boolean; final?: boolean;
}
interface CoinStep {
  line: number; note: string; dp: number[];
  i?: number; coin?: number; read?: number; old?: number; cand?: number;
  improved?: boolean; skipped?: boolean; ctx?: number[]; pre?: boolean; final?: boolean; out?: number;
}
interface CodeBlockProps {
  lines: string[]; active?: number; ctx?: number[]; bad?: number[];
  strike?: number[]; size?: number; title?: string;
  className?: string; style?: React.CSSProperties;
}
interface StatProps { label: string; value: string | number; tone?: string; size?: number; }
interface LegendProps { items: [string, string][]; }
interface SlideProps { title: string; lede?: string; children: React.ReactNode; }
interface ArrayArc { from: number; to: number; kind?: string; label?: string; }
interface ArraySVGProps {
  values: string[]; cls?: (i: number) => string; arcs?: ArrayArc[];
  cw?: number; ch?: number; gap?: number; top?: number;
  onCell?: (i: number) => void; maxWidth?: number;
}
interface TreeSVGProps {
  nodes: TreeNode[]; layout: LayoutResult;
  stateOf: (id: number) => TreeNodeState;
  height?: number; onHoverN?: (n: number | null) => void;
  dx?: number; dy?: number; nw?: number; nh?: number; label?: (nd: TreeNode) => string;
}
interface TitleSlideProps { jumpSection: (sid: number) => void; }
interface CacheTab { label: string; file: string; lines: string[]; active: number; text: string; }
interface CoinRow2Props { title: string; res: { picks: number[]; ok: boolean }; tone: string; }
interface KnapItem { w: number; v: number; }
interface GridArc { fr: number; fc: number; tr: number; tc: number; kind?: string; label?: string; }
interface GridSVGProps {
  rows: string[][]; cls?: (r: number, c: number) => string; arcs?: GridArc[];
  rowLabels?: string[]; rowCls?: (r: number) => string;
  cw?: number; ch?: number; gap?: number; rgap?: number; lw?: number;
  onCell?: (r: number, c: number) => void; maxWidth?: number;
}
interface KnapTreeStep {
  line: number; active: number | null; note: string;
  status: Record<number, string>; vals: Record<number, number>;
  visible: number; calls: number; final?: boolean;
}
interface KnapTreeSim { nodes: TreeNode[]; js: number[]; steps: KnapTreeStep[]; result: number; }
interface MemoStep {
  line: number; note: string; memo: number[][]; stack: [number, number][];
  calls: number; hits: number; hit?: boolean; pre?: boolean; final?: boolean; out?: number;
}
interface Knap1DStep {
  line: number; note: string; dp: number[];
  i?: number; j?: number; read?: number; reused?: boolean; improved?: boolean;
  touched?: number[]; ctx?: number[]; final?: boolean; out?: number;
}

const STAGE_W = 1280;
const STAGE_H = 720;

/* ============================================================================
   Theme stylesheet
   ========================================================================== */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=JetBrains+Mono:wght@400;500;700&display=swap');

.deck{
  --surround:#D8DEE5;--paper:#EBEEF2;--sheet:#F9FAFC;--sheet2:#E2E7EE;--ink:#172033;--muted:#566077;--faint:#848DA0;--rule:#CAD1DB;--grid:rgba(23,32,51,.045);
  --accent:#2E4FD1;--accent-soft:rgba(46,79,209,.10);--accent-ink:#FFFFFF;
  --hl:rgba(245,203,66,.50);--hl-solid:#F1C232;--hl-ink:#2A2100;
  --good:#11805A;--good-soft:rgba(17,128,90,.12);--bad:#C0392F;--bad-soft:rgba(192,57,47,.10);
  --c-kw:#2E4FD1;--c-type:#0C7373;--c-fn:#172033;--c-num:#AD4C12;--c-str:#11805A;--c-com:#7A8497;--c-pre:#7747B0;
  font-family:"Atkinson Hyperlegible","Segoe UI",system-ui,-apple-system,sans-serif;
  color:var(--ink);background:var(--surround);-webkit-font-smoothing:antialiased;
}
.deck.dark{
  --surround:#0F141C;--paper:#161C28;--sheet:#1D2433;--sheet2:#262F41;--ink:#E3E8F0;--muted:#9AA5B9;--faint:#6F7B91;--rule:#313B4F;--grid:rgba(227,232,240,.03);
  --accent:#90A6FF;--accent-soft:rgba(144,166,255,.14);--accent-ink:#10172A;
  --hl:rgba(234,193,80,.22);--hl-solid:#E6BE52;--hl-ink:#1C1500;
  --good:#55C795;--good-soft:rgba(85,199,149,.14);--bad:#F27D71;--bad-soft:rgba(242,125,113,.13);
  --c-kw:#9DB1FF;--c-type:#66CDC8;--c-fn:#E3E8F0;--c-num:#F3A870;--c-str:#8AD9AB;--c-com:#77849B;--c-pre:#C8AAF3;
}
.deck *{box-sizing:border-box}
:where(.deck h1,.deck h2,.deck h3,.deck p,.deck pre,.deck ol,.deck ul){margin:0}
.deck .mono{font-family:"JetBrains Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-variant-ligatures:none}
.stage{background-color:var(--paper);background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:32px 32px;border:1px solid var(--rule);position:relative}
.panel{background:var(--sheet);border:1px solid var(--rule);border-radius:10px}
.ink{color:var(--ink)}.muted{color:var(--muted)}.faint{color:var(--faint)}.acc{color:var(--accent)}.good{color:var(--good)}.bad{color:var(--bad)}
.rule-b{border-bottom:1px solid var(--rule)}.rule-t{border-top:1px solid var(--rule)}
.deck button,.deck input{font-family:inherit}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 12px;border:1px solid var(--rule);background:var(--sheet);color:var(--ink);border-radius:6px;font-size:14px;cursor:pointer;transition:border-color .15s,background-color .15s,color .15s;white-space:nowrap}
.btn:hover{border-color:var(--accent)}
.btn.on{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:700}
.btn.icon{width:34px;padding:0}
.btn:disabled{opacity:.4;cursor:default}
.btn:disabled:hover{border-color:var(--rule)}
.seg{display:inline-flex;border:1px solid var(--rule);border-radius:6px;overflow:hidden;background:var(--sheet);flex-shrink:0}
.seg button{height:32px;padding:0 11px;font-size:13.5px;color:var(--muted);background:transparent;border:0;border-right:1px solid var(--rule);cursor:pointer;white-space:nowrap}
.seg button:last-child{border-right:0}
.seg button:hover{color:var(--ink)}
.seg button.on{background:var(--accent-soft);color:var(--accent);font-weight:700}
.deck button:focus-visible,.deck input:focus-visible,.deck a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.deck input[type=range]{accent-color:var(--accent);cursor:pointer}
.field{height:34px;border:1px solid var(--rule);background:var(--sheet);color:var(--ink);border-radius:6px;padding:0 10px;font-size:14px}
.kbd{display:inline-block;min-width:20px;text-align:center;font-size:12px;line-height:18px;border:1px solid var(--rule);border-bottom-width:2px;border-radius:4px;padding:0 5px;background:var(--sheet);color:var(--ink);font-family:"JetBrains Mono",ui-monospace,monospace}
.note{background:var(--sheet);border:1px solid var(--rule);border-left:4px solid var(--hl-solid);border-radius:4px 10px 10px 4px;padding:10px 14px;font-size:16px;line-height:1.45;min-height:72px}
.rail-track{display:block;height:4px;border-radius:2px;background:var(--rule);overflow:hidden}
.rail-fill{display:block;height:100%;background:var(--accent);transition:width .35s ease}
.rail-wrap{position:relative;display:block}
.rail-dot{position:absolute;top:50%;width:9px;height:9px;border-radius:50%;transform:translate(-50%,-50%);background:var(--paper);border:2px solid var(--faint);pointer-events:none;transition:width .2s,height .2s,background-color .2s,border-color .2s}
.rail-dot.here{width:15px;height:15px;border:3px solid var(--hl-solid);animation:railPulse 1.6s ease-in-out infinite}
.rail-dot.here.played{background:var(--hl-solid);animation:none}
@keyframes railPulse{0%,100%{box-shadow:0 0 0 0 var(--hl)}50%{box-shadow:0 0 0 6px var(--hl)}}
.agenda-row{display:flex;align-items:center;gap:14px;width:100%;padding:15px 4px;border:0;border-bottom:1px solid var(--rule);background:transparent;color:var(--ink);cursor:pointer;text-align:left}
.agenda-row:hover .ag-name{color:var(--accent)}
.link{color:var(--accent);text-decoration:none;border-bottom:1px solid var(--accent-soft)}
.link:hover{border-bottom-color:var(--accent)}
.code-line{display:flex;white-space:pre;position:relative;transition:background-color .2s}
.code-line .ln{width:2.9em;flex-shrink:0;text-align:right;padding-right:1.1em;color:var(--faint);user-select:none}
.code-line.is-active{background:var(--hl)}
.code-line.is-active::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--hl-solid)}
.code-line.is-active .ln{color:var(--ink);font-weight:700}
.code-line.is-ctx{background:var(--accent-soft)}
.code-line.is-bad{background:var(--bad-soft)}
.code-line.is-bad::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--bad)}
.code-line.is-strike .lc{text-decoration:line-through;opacity:.45}
.tk-kw{color:var(--c-kw);font-weight:500}.tk-type{color:var(--c-type)}.tk-fn{color:var(--c-fn);font-weight:700}
.tk-num{color:var(--c-num)}.tk-str{color:var(--c-str)}.tk-com{color:var(--c-com);font-style:italic}.tk-pre{color:var(--c-pre)}
.tk-id,.tk-plain{color:var(--ink)}
.tn{transition:opacity .35s}
.tn rect{fill:var(--sheet);stroke:var(--rule);stroke-width:1.5;transition:fill .25s,stroke .25s,stroke-width .25s}
.tn text{fill:var(--ink);font-size:13px;font-family:"JetBrains Mono",ui-monospace,monospace;transition:fill .25s}
.tn.active rect{fill:var(--hl-solid);stroke:var(--ink);stroke-width:2}
.tn.active text{fill:var(--hl-ink);font-weight:700}
.tn.waiting rect{fill:var(--sheet);stroke:var(--accent);stroke-width:2.5}
.tn.waiting text{fill:var(--accent);font-weight:700}
.tn.done rect,.tn.base rect{fill:var(--sheet2);stroke:var(--faint)}
.tn.hit rect{fill:var(--good-soft);stroke:var(--good);stroke-width:2;stroke-dasharray:4 3}
.tn.hit text{fill:var(--good);font-weight:700}
.tn.dup rect{fill:var(--bad-soft);stroke:var(--bad);stroke-width:2.5}
.tn.dup text{fill:var(--bad);font-weight:700}
.tn.now rect{stroke-width:3}
.tn text.val{fill:var(--muted);font-size:11px;font-weight:400;paint-order:stroke;stroke:var(--sheet);stroke-width:4px;stroke-linejoin:round}
.te{stroke:var(--rule);stroke-width:1.5;transition:opacity .35s,stroke .25s}
.te.live{stroke:var(--accent);stroke-width:2.4}
.dag-e{fill:none;stroke:var(--accent);stroke-width:1.8;opacity:.75}
.ac rect{fill:var(--sheet);stroke:var(--rule);stroke-width:1.5;transition:fill .25s,stroke .25s}
.ac text{font-family:"JetBrains Mono",ui-monospace,monospace}
.ac text.v{fill:var(--ink);font-size:15px}
.ac text.i{fill:var(--faint);font-size:11px}
.ac.filled rect{fill:var(--sheet2)}
.ac.cur rect{fill:var(--hl-solid);stroke:var(--hl-solid)}
.ac.cur text.v{fill:var(--hl-ink);font-weight:700}
.ac.read rect{fill:var(--accent-soft);stroke:var(--accent);stroke-width:2}
.ac.read text.v{fill:var(--accent);font-weight:700}
.ac.good rect{fill:var(--good-soft);stroke:var(--good);stroke-width:2}
.ac.good text.v{fill:var(--good);font-weight:700}
.ac.bad rect{fill:var(--bad-soft);stroke:var(--bad);stroke-width:2}
.ac.bad text.v{fill:var(--bad);font-weight:700}
.ac.empty text.v{fill:var(--faint)}
.ac.dim{opacity:.38}
.arc{fill:none;stroke-width:2}
.arc.acc{stroke:var(--accent)}.arc.good{stroke:var(--good)}.arc.mut{stroke:var(--faint)}.arc.bad{stroke:var(--bad)}
.arclbl{font-size:12px;font-family:"JetBrains Mono",ui-monospace,monospace;paint-order:stroke;stroke:var(--sheet);stroke-width:4px;stroke-linejoin:round}
.arclbl.acc{fill:var(--accent)}.arclbl.good{fill:var(--good)}.arclbl.mut{fill:var(--faint)}.arclbl.bad{fill:var(--bad)}
.mk-acc{fill:var(--accent)}.mk-good{fill:var(--good)}.mk-mut{fill:var(--faint)}.mk-bad{fill:var(--bad)}
.frame{display:flex;justify-content:space-between;align-items:center;gap:10px;height:38px;padding:0 12px;border:1.5px solid var(--rule);border-radius:6px;background:var(--sheet);transition:background-color .2s,border-color .2s}
.frame.run{background:var(--hl);border-color:var(--hl-solid)}
.frame.wait{border-color:var(--accent)}
.frame.ret{background:var(--good-soft);border-color:var(--good)}
.frame.main{background:var(--sheet2)}
.bar{fill:var(--rule);cursor:pointer;transition:fill .2s}
.bar.over{fill:var(--bad);opacity:.5}
.bar.sel{fill:var(--hl-solid);opacity:1}
.gridline{stroke:var(--rule);stroke-width:1;stroke-dasharray:2 4}
.axis{fill:var(--faint);font-size:11px;font-family:"JetBrains Mono",ui-monospace,monospace}
.axis.on{fill:var(--accent);font-weight:700}
.thr{stroke:var(--bad);stroke-width:1.5;stroke-dasharray:6 4}
.thr-l{fill:var(--bad);font-size:12px}
.verdict{display:inline-flex;align-items:center;min-height:36px;padding:4px 14px;border-radius:6px;font-weight:700;font-size:16px}
.verdict.good{background:var(--good-soft);color:var(--good)}
.verdict.bad{background:var(--bad-soft);color:var(--bad)}
.coinseg{display:flex;align-items:center;justify-content:center;border-radius:5px;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:15px;font-weight:700;min-width:24px}
.coinseg.acc{background:var(--accent-soft);color:var(--accent);border:1.5px solid var(--accent)}
.coinseg.good{background:var(--good-soft);color:var(--good);border:1.5px solid var(--good)}
.dot{width:12px;height:12px;border-radius:3px;background:var(--sheet2);transition:background-color .2s}
.dot.on{background:var(--accent)}
.dot.root{background:var(--hl-solid)}
.unfold{padding:0 10px;border-radius:4px;transition:background-color .2s}
.unfold.now{background:var(--hl)}
.unfold.error{color:var(--bad)}
.unfold.done{color:var(--good);font-weight:700}
.chip{display:inline-flex;align-items:center;justify-content:center;min-width:40px;height:30px;padding:0 12px;border-radius:15px;border:1.5px solid var(--rule);background:var(--sheet);font-size:14px;transition:background-color .2s,border-color .2s,opacity .2s}
.chip.cur{background:var(--hl);border-color:var(--hl-solid);font-weight:700}
.chip.skip{opacity:.5;text-decoration:line-through}
.gauge{display:block;height:18px;border-radius:4px;background:var(--sheet2);overflow:hidden}
.gauge span{display:block;height:100%;transition:width .4s ease,background-color .3s}
.freq-row{display:flex;align-items:center;gap:10px;width:100%;height:36px;padding:0 10px;border:1.5px solid transparent;border-radius:6px;background:transparent;color:var(--ink);cursor:pointer;font-size:14.5px}
.freq-row:hover{border-color:var(--rule)}
.freq-row.on{border-color:var(--bad);background:var(--bad-soft)}
.freq-bar{flex:1;height:10px;background:var(--sheet2);border-radius:5px;overflow:hidden}
.freq-bar span{display:block;height:100%;background:var(--faint);transition:width .3s}
.freq-bar span.rep{background:var(--bad)}
.sample{background:var(--sheet2);border-radius:6px;padding:10px 12px;font-size:15px;line-height:1.5;margin-top:4px;white-space:pre}
.tbl-row{display:grid;grid-template-columns:128px 1fr 1fr;gap:16px;padding:8px 2px;border-bottom:1px solid var(--rule);font-size:14.5px;line-height:1.4}
.mantra{font-size:30px;line-height:1.3;font-weight:700;letter-spacing:-.01em}
.mantra span{background:linear-gradient(transparent 60%,var(--hl) 60%);padding:0 2px}
.swatch{display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px}
.slide-enter{animation:deckFade .22s ease-out}
@keyframes deckFade{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.deck *,.deck *::before,.deck *::after{transition:none!important;animation:none!important}}
`;

/* ============================================================================
   Course structure
   ========================================================================== */
const SECTIONS: Section[] = [
  { id: 1, name: "Recursion and overlapping subproblems", short: "Recursion", minutes: 20 },
  { id: 2, name: "Top-down DP: memoization", short: "Memoization", minutes: 30 },
  { id: 3, name: "Bottom-up DP: tabulation", short: "Tabulation", minutes: 25 },
  { id: 4, name: "Coin change", short: "Coin change", minutes: 20 },
  { id: 5, name: "0/1 knapsack", short: "Knapsack", minutes: 25 },
  { id: 6, name: "Summary and practice", short: "Summary", minutes: 5 },
];

/* ============================================================================
   Small helpers
   ========================================================================== */
const SUP: Record<string, string> = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻" };
const sup = (s: string | number): string => String(s).split("").map((ch) => SUP[ch] || ch).join("");
const minus = (s: string | number): string => String(s).replace(/-/g, "−");

function fibNum(k: number): number {
  let a = 0;
  let b = 1;
  for (let i = 0; i < k; i++) {
    const t = a + b;
    a = b;
    b = t;
  }
  return a;
}
const fibCalls = (n: number): number => 2 * fibNum(n + 1) - 1;

function fmtBig(x: number): string {
  if (!isFinite(x)) return "∞";
  if (Math.abs(x) < 1e12) return Math.round(x).toLocaleString("en-US");
  const e = Math.floor(Math.log10(x));
  return `${(x / Math.pow(10, e)).toFixed(1)} × 10${sup(e)}`;
}
function fmtSci(x: number): string {
  const e = Math.floor(Math.log10(x));
  return `${(x / Math.pow(10, e)).toFixed(1)} × 10${sup(e)}`;
}
function fmtTime(sec: number): string {
  if (sec < 1e-3) return `${(sec * 1e6).toFixed(sec * 1e6 < 10 ? 1 : 0)} µs`;
  if (sec < 1) return `${(sec * 1e3).toFixed(sec * 1e3 < 10 ? 1 : 0)} ms`;
  if (sec < 60) return `${sec.toFixed(sec < 10 ? 2 : 1)} s`;
  if (sec < 3600) return `${(sec / 60).toFixed(1)} min`;
  if (sec < 86400) return `${(sec / 3600).toFixed(1)} hours`;
  if (sec < 86400 * 365) return `${(sec / 86400).toFixed(1)} days`;
  return `${(sec / (86400 * 365)).toFixed(1)} years`;
}
function fmtBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1048576).toFixed(1)} MB`;
  return `${(b / 1073741824).toFixed(2)} GB`;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    try {
      setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      setReduced(false);
    }
  }, []);
  return reduced;
}

/* ============================================================================
   C++ syntax highlighting
   ========================================================================== */
const KEYWORDS = new Set(["int", "long", "void", "return", "if", "else", "for", "while", "const", "auto", "using", "namespace", "bool", "char", "unsigned", "sizeof", "true", "false", "static", "struct", "break", "continue"]);
const LIBNAMES = new Set(["vector", "map", "string", "std", "size_t", "INT_MAX", "cin", "cout"]);

function tokenize(line: string): Token[] {
  if (/^\s*#/.test(line)) return [{ v: line, k: "pre" }];
  const out: Token[] = [];
  const re = /(\/\/.*)|("(?:[^"\\]|\\.)*")|('(?:[^'\\]|\\.)*')|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?(?:e\d+)?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) !== null) {
    if (m[1]) out.push({ v: m[1], k: "com" });
    else if (m[2] || m[3]) out.push({ v: m[0], k: "str" });
    else if (m[4]) out.push({ v: m[4], k: "num" });
    else if (m[5]) {
      const w = m[5];
      const rest = line.slice(re.lastIndex);
      if (KEYWORDS.has(w)) out.push({ v: w, k: "kw" });
      else if (LIBNAMES.has(w)) out.push({ v: w, k: "type" });
      else if (/^\s*\(/.test(rest)) out.push({ v: w, k: "fn" });
      else out.push({ v: w, k: "id" });
    } else out.push({ v: m[0], k: "plain" });
  }
  return out;
}

function CodeBlock({ lines, active = -1, ctx = [], bad = [], strike = [], size = 14, title, className = "", style }: CodeBlockProps) {
  return (
    <div className={`panel overflow-hidden ${className}`} style={style}>
      {title ? (
        <div className="flex items-center px-4 rule-b" style={{ height: 32 }}>
          <span className="mono faint" style={{ fontSize: 12 }}>{title}</span>
        </div>
      ) : null}
      <div className="mono py-2" style={{ fontSize: size, lineHeight: 1.62 }}>
        {lines.map((ln, i) => {
          const c = ["code-line"];
          if (i === active) c.push("is-active");
          else if (bad.includes(i)) c.push("is-bad");
          else if (ctx.includes(i)) c.push("is-ctx");
          if (strike.includes(i)) c.push("is-strike");
          return (
            <div key={i} className={c.join(" ")}>
              <span className="ln">{i + 1}</span>
              <span className="lc">
                {ln.length === 0 ? " " : tokenize(ln).map((t, j) => (
                  <span key={j} className={`tk-${t.k}`}>{t.v}</span>
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   Stepper: shared playback engine for every synced animation
   ========================================================================== */
const StepCtx = createContext<React.MutableRefObject<StepHandle | null> | null>(null);
// Tells the deck that the current slide's animation has been started (drives the rail marker).
const PlayedCtx = createContext<(() => void) | null>(null);
const SPEEDS: Record<SpeedKey, number> = { slow: 1400, normal: 800, fast: 330 };

function useStepper(total: number, resetKey: string | number): StepperApi {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedKey>("normal");
  const last = Math.max(total - 1, 0);
  const safeI = Math.min(i, last);

  useEffect(() => {
    setI(0);
    setPlaying(false);
  }, [resetKey]);

  useEffect(() => {
    if (!playing) return undefined;
    if (safeI >= last) {
      setPlaying(false);
      return undefined;
    }
    const t = setTimeout(() => setI((x) => Math.min(x + 1, last)), SPEEDS[speed]);
    return () => clearTimeout(t);
  }, [playing, safeI, last, speed]);

  const api: StepperApi = {
    i: safeI,
    total,
    playing,
    speed,
    setSpeed,
    atEnd: safeI >= last,
    next: () => { setPlaying(false); setI((x) => Math.min(x + 1, last)); },
    prev: () => { setPlaying(false); setI((x) => Math.max(Math.min(x, last) - 1, 0)); },
    reset: () => { setPlaying(false); setI(0); },
    end: () => { setPlaying(false); setI(last); },
    seek: (v: number) => { setPlaying(false); setI(v); },
    toggle: () => {
      if (safeI >= last) { setI(0); setPlaying(true); } else setPlaying((p) => !p);
    },
  };

  const onPlayed = useContext(PlayedCtx);
  useEffect(() => {
    if ((safeI > 0 || playing) && onPlayed) onPlayed();
  }, [safeI, playing, onPlayed]);

  const reg = useContext(StepCtx);
  const apiRef = useRef(api);
  apiRef.current = api;
  useEffect(() => {
    if (!reg) return undefined;
    const handle: StepHandle = {
      next: () => apiRef.current.next(),
      prev: () => apiRef.current.prev(),
      toggle: () => apiRef.current.toggle(),
    };
    reg.current = handle;
    return () => {
      if (reg.current === handle) reg.current = null;
    };
  }, [reg]);

  return api;
}

function Seg<T extends string | number | boolean>({ options, value, onChange, label }: {
  options: Array<T | { value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => {
        const v = typeof o === "object" && o !== null && "value" in o ? (o as { value: T; label: string }).value : o as T;
        const l = typeof o === "object" && o !== null && "label" in o ? (o as { value: T; label: string }).label : String(o);
        const on = v === value;
        return (
          <button key={String(v)} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => onChange(v)}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

function StepControls({ st }: { st: StepperApi }) {
  const label = st.playing ? "Pause" : st.atEnd ? "Replay" : "Play";
  return (
    <div className="flex items-center gap-2">
      <button type="button" className="btn icon" onClick={st.reset} aria-label="Back to the first step" title="Back to the first step">
        <RotateCcw size={16} />
      </button>
      <button type="button" className="btn icon" onClick={st.prev} disabled={st.i === 0} aria-label="Previous step" title="Previous step (↑)">
        <ChevronLeft size={18} />
      </button>
      <button type="button" className="btn on" onClick={st.toggle} style={{ width: 106 }}>
        {st.playing ? <Pause size={16} /> : <Play size={16} />}
        {label}
      </button>
      <button type="button" className="btn icon" onClick={st.next} disabled={st.atEnd} aria-label="Next step" title="Next step (↓)">
        <ChevronRight size={18} />
      </button>
      <button type="button" className="btn icon" onClick={st.end} aria-label="Jump to the last step" title="Jump to the last step">
        <SkipForward size={16} />
      </button>
      <input
        type="range"
        min={0}
        max={Math.max(st.total - 1, 0)}
        value={st.i}
        onChange={(e) => st.seek(Number(e.target.value))}
        className="flex-1 mx-2"
        aria-label="Animation step"
      />
      <span className="mono muted" style={{ fontSize: 13, minWidth: 72, textAlign: "right" }}>
        {st.i + 1} / {st.total}
      </span>
      <Seg
        options={[{ value: "slow" as SpeedKey, label: "Slow" }, { value: "normal" as SpeedKey, label: "Normal" }, { value: "fast" as SpeedKey, label: "Fast" }]}
        value={st.speed}
        onChange={st.setSpeed}
        label="Playback speed"
      />
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <div className="note" aria-live="polite">{children}</div>;
}

function Stat({ label, value, tone = "", size = 26 }: StatProps) {
  return (
    <div>
      <div className="muted" style={{ fontSize: 13.5 }}>{label}</div>
      <div className={`mono ${tone}`} style={{ fontSize: size, fontWeight: 700, lineHeight: 1.25 }}>{value}</div>
    </div>
  );
}

function Legend({ items }: LegendProps) {
  return (
    <div className="flex flex-wrap gap-4 muted" style={{ fontSize: 13 }}>
      {items.map(([cls, text]) => (
        <span key={cls + text} className="flex items-center gap-2">
          <svg width="28" height="16" aria-hidden="true">
            <g className={`tn ${cls}`}>
              <rect x="1.5" y="1.5" width="25" height="13" rx="6.5" />
            </g>
          </svg>
          {text}
        </span>
      ))}
    </div>
  );
}

function Slide({ title, lede, children }: SlideProps) {
  return (
    <div className="h-full flex flex-col">
      <header style={{ marginBottom: 18 }}>
        <h2 style={{ fontSize: 31, lineHeight: 1.15, fontWeight: 700, letterSpacing: "-0.012em" }}>{title}</h2>
        {lede ? <p className="muted" style={{ fontSize: 17.5, lineHeight: 1.45, marginTop: 6, maxWidth: 860 }}>{lede}</p> : null}
      </header>
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}

/* ============================================================================
   Array visual (dp tables, memo arrays) with dependency arcs
   ========================================================================== */
function ArraySVG({ values, cls = () => "", arcs = [], cw = 52, ch = 44, gap = 6, top = 64, onCell, maxWidth }: ArraySVGProps) {
  const uid = useMemo(() => "m" + Math.random().toString(36).slice(2, 9), []);
  const n = values.length;
  const W = n * cw + Math.max(n - 1, 0) * gap + 4;
  const H = top + ch + 22;
  const cx = (i: number) => 2 + i * (cw + gap) + cw / 2;
  const byTo: Record<number, number> = {};
  arcs.forEach((a) => { byTo[a.to] = (byTo[a.to] || 0) + 1; });
  const seen: Record<number, number> = {};
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", maxWidth: maxWidth || W * 1.25, margin: "0 auto" }} role="img" aria-label="Array">
      <defs>
        {["acc", "good", "mut", "bad"].map((k) => (
          <marker key={k} id={`${uid}-${k}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className={`mk-${k}`} />
          </marker>
        ))}
      </defs>
      {arcs.map((a, k) => {
        const kind = a.kind || "acc";
        const m = byTo[a.to];
        seen[a.to] = (seen[a.to] || 0) + 1;
        const j = seen[a.to] - 1;
        const off = (j - (m - 1) / 2) * Math.min(12, cw / (m + 1));
        const x1 = cx(a.from);
        const x2 = cx(a.to) + off;
        const base = top - 3;
        const h = Math.max(8, Math.min(top - 18, 12 + Math.abs(x2 - x1) * 0.22));
        const mx = (x1 + x2) / 2;
        return (
          <g key={`arc${k}`}>
            <path d={`M ${x1} ${base} Q ${mx} ${base - 2 * h} ${x2} ${base}`} className={`arc ${kind}`} markerEnd={`url(#${uid}-${kind})`} />
            {a.label ? (
              <text className={`arclbl ${kind}`} x={mx} y={base - h - 5} textAnchor="middle">{a.label}</text>
            ) : null}
          </g>
        );
      })}
      {values.map((v, i) => (
        <g key={i} className={`ac ${cls(i)}`} onClick={onCell ? () => onCell(i) : undefined} style={{ cursor: onCell ? "pointer" : "default" }}>
          <rect x={cx(i) - cw / 2} y={top} width={cw} height={ch} rx="5" />
          <text className="v" x={cx(i)} y={top + ch / 2 + 5} textAnchor="middle">{v}</text>
          <text className="i" x={cx(i)} y={top + ch + 15} textAnchor="middle">{i}</text>
        </g>
      ))}
    </svg>
  );
}

/* ============================================================================
   Fibonacci recursion: simulation, layout and rendering
   ========================================================================== */
function simulateFib(N: number, memoOn: boolean): SimFibResult {
  const nodes: TreeNode[] = [];
  const steps: FibStep[] = [];
  const status: Record<number, string> = {};
  const vals: Record<number, number> = {};
  const memo = Array(N + 1).fill(-1);
  let calls = 0;
  let hits = 0;
  const L = memoOn ? { sig: 2, base: 3, check: 4, rec: 5, ret: 6 } : { sig: 0, base: 1, rec: 2, ret: 2 };
  const snap = (line: number, active: number | null, note: string, extra?: Partial<FibStep>) =>
    steps.push({ line, active, note, status: { ...status }, vals: { ...vals }, visible: nodes.length, memo: memo.slice(), calls, hits, ...(extra || {}) });

  snap(-1, null, memoOn
    ? `memo[] starts filled with −1, meaning "not computed". Press Play or ↓ to evaluate fib(${N}).`
    : `Press Play or ↓ to evaluate fib(${N}) with plain recursion.`);

  const call = (n: number, parent: number | null, depth: number): number => {
    const id = nodes.length;
    nodes.push({ id, n, parent, depth, children: [] });
    if (parent !== null) nodes[parent].children.push(id);
    calls += 1;
    status[id] = "active";
    snap(L.sig, id, `Call fib(${n}). A new frame is pushed for it.`);
    if (n <= 1) {
      vals[id] = n;
      snap(L.base, id, `n = ${n} ≤ 1 is a base case: return ${n} immediately.`);
      status[id] = "base";
      return n;
    }
    snap(L.base, id, `n = ${n} > 1, so this is not a base case.`);
    if (memoOn) {
      if (memo[n] !== -1) {
        hits += 1;
        status[id] = "hit";
        vals[id] = memo[n];
        snap((L as { check: number }).check, id, `memo[${n}] = ${memo[n]} is already known. Cache hit: return it without recursing.`, { lookup: { idx: n, hit: true } });
        return memo[n];
      }
      snap((L as { check: number }).check, id, `memo[${n}] = −1: not solved yet, so fib(${n}) has to recurse.`, { lookup: { idx: n, hit: false } });
    }
    snap(L.rec, id, `fib(${n}) evaluates fib(${n - 1}) first and waits for it.`);
    status[id] = "waiting";
    const a = call(n - 1, id, depth + 1);
    status[id] = "active";
    snap(L.rec, id, `fib(${n - 1}) returned ${a}. Now fib(${n}) evaluates fib(${n - 2}).`);
    status[id] = "waiting";
    const b = call(n - 2, id, depth + 1);
    const v = a + b;
    status[id] = "active";
    vals[id] = v;
    if (memoOn) {
      memo[n] = v;
      snap(L.rec, id, `${a} + ${b} = ${v}. Store it: memo[${n}] = ${v}.`, { stored: n });
      snap(L.ret, id, `Return memo[${n}] = ${v}. fib(${n}) will never be expanded again.`, { stored: n });
    } else {
      snap(L.ret, id, `fib(${n - 2}) returned ${b}. Return ${a} + ${b} = ${v} to the caller.`);
    }
    status[id] = "done";
    return v;
  };

  const res = call(N, null, 0);
  snap(-1, null, memoOn
    ? `Done: fib(${N}) = ${res} in ${calls} calls, ${hits} of them cache hits. Naive recursion needs ${fibCalls(N)}.`
    : `Done: fib(${N}) = ${res}. That took ${calls} calls for only ${N + 1} distinct values of n.`, { final: true });
  return { nodes, steps, result: res };
}

function layoutTree(nodes: TreeNode[]): LayoutResult {
  let leaf = 0;
  const pos: Record<number, { x: number; y: number }> = {};
  const dfs = (id: number) => {
    const nd = nodes[id];
    if (nd.children.length === 0) {
      pos[id] = { x: leaf, y: nd.depth };
      leaf += 1;
      return;
    }
    nd.children.forEach(dfs);
    const xs = nd.children.map((c) => pos[c].x);
    pos[id] = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: nd.depth };
  };
  if (nodes.length) dfs(0);
  return { pos, leaves: leaf, depth: nodes.length ? Math.max(...nodes.map((d) => d.depth)) : 0 };
}

function pruneInfo(nodes: TreeNode[]): Record<number, string> {
  const seen = new Set<number>();
  const st: Record<number, string> = {};
  const visit = (id: number, prunedAbove: boolean) => {
    const nd = nodes[id];
    if (prunedAbove) {
      st[id] = "pruned";
      nd.children.forEach((c) => visit(c, true));
      return;
    }
    if (nd.n <= 1) { st[id] = "base"; return; }
    if (seen.has(nd.n)) {
      st[id] = "hit";
      nd.children.forEach((c) => visit(c, true));
      return;
    }
    nd.children.forEach((c) => visit(c, false));
    seen.add(nd.n);
    st[id] = "computed";
  };
  if (nodes.length) visit(0, false);
  return st;
}

function stackPath(nodes: TreeNode[], active: number | null): number[] {
  const p: number[] = [];
  let v: number | null = active;
  while (v !== null && v !== undefined) {
    p.push(v);
    v = nodes[v].parent;
  }
  return p.reverse();
}

function treeStepState(s: Pick<FibStep, "status" | "active" | "visible" | "vals">, id: number): TreeNodeState {
  const status = s.status[id] || "";
  return {
    visible: id < s.visible,
    cls: `${status}${s.active === id ? " now" : ""}`,
    val: s.vals[id],
    edge: status === "active" || status === "waiting" ? "live" : "",
  };
}

function TreeSVG({ nodes, layout, stateOf, height = 320, onHoverN, dx = 58, dy = 58, nw = 44, nh = 26, label = (nd) => `f(${nd.n})` }: TreeSVGProps) {
  const { pos, leaves, depth } = layout;
  const W = Math.max(leaves, 1) * dx;
  const H = (depth + 1) * dy;
  const X = (id: number) => pos[id].x * dx + dx / 2;
  const Y = (id: number) => pos[id].y * dy + dy / 2 - 3;
  const states = nodes.map((nd) => stateOf(nd.id));
  const op = (s: TreeNodeState) => (s.visible ? (s.faded ? (s.fadeTo !== undefined ? s.fadeTo : 0.22) : 1) : 0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={height} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Recursion tree">
      {nodes.map((nd) =>
        nd.parent === null ? null : (
          <line
            key={`e${nd.id}`}
            className={`te ${states[nd.id].edge || ""}`}
            x1={X(nd.parent)}
            y1={Y(nd.parent) + nh / 2}
            x2={X(nd.id)}
            y2={Y(nd.id) - nh / 2}
            style={{ opacity: op(states[nd.id]) }}
          />
        )
      )}
      {nodes.map((nd) => {
        const s = states[nd.id];
        return (
          <g
            key={`n${nd.id}`}
            className={`tn ${s.cls || ""}`}
            style={{ opacity: op(s), cursor: onHoverN ? "pointer" : "default" }}
            onMouseEnter={onHoverN ? () => onHoverN(nd.n) : undefined}
            onMouseLeave={onHoverN ? () => onHoverN(null) : undefined}
          >
            <rect x={X(nd.id) - nw / 2} y={Y(nd.id) - nh / 2} width={nw} height={nh} rx={nh / 2} />
            <text x={X(nd.id)} y={Y(nd.id) + 4.5} textAnchor="middle">{label(nd)}</text>
            {s.val !== undefined && s.visible ? (
              <text className="val" x={X(nd.id)} y={Y(nd.id) + nh / 2 + 12} textAnchor="middle">{`= ${s.val}`}</text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/* ============================================================================
   Slide 0: title
   ========================================================================== */
function TitleSlide({ jumpSection }: TitleSlideProps) {
  const F = [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89];
  const reduced = useReducedMotion();
  const [k, setK] = useState(2);
  useEffect(() => {
    if (reduced) {
      setK(F.length);
      return undefined;
    }
    const t = setInterval(() => setK((v) => (v >= F.length + 2 ? 2 : v + 1)), 800);
    return () => clearInterval(t);
  }, [reduced]);
  const cur = k < F.length ? k : -1;
  const values = F.map((v, i) => (i <= k ? String(v) : ""));
  const cls = (i: number) => (i === cur ? "cur" : cur >= 0 && (i === cur - 1 || i === cur - 2) ? "read" : i < k ? "filled" : "empty");
  const arcs: ArrayArc[] = cur >= 2 ? [{ from: cur - 2, to: cur, kind: "acc" }, { from: cur - 1, to: cur, kind: "acc" }] : [];
  return (
    <div className="h-full grid" style={{ gridTemplateColumns: "1.5fr 1fr", gap: 64 }}>
      <div className="flex flex-col justify-center">
        <h1 style={{ fontSize: 78, lineHeight: 1.0, fontWeight: 700, letterSpacing: "-0.025em" }}>
          Dynamic
          <br />
          programming
        </h1>
        <p className="muted" style={{ fontSize: 21, lineHeight: 1.45, marginTop: 22, maxWidth: 620 }}>
          From a recursion that times out to a table that runs in linear time, and the coin change and knapsack problems that tie it together.
        </p>
        <div className="panel mt-8 px-5 pt-3 pb-3" style={{ maxWidth: 720 }}>
          <ArraySVG values={values} cls={cls} arcs={arcs} cw={48} ch={42} top={58} />
          <div className="mono mt-2" style={{ fontSize: 18 }}>dp[i] = dp[i - 1] + dp[i - 2]</div>
        </div>
      </div>
      <div className="flex flex-col justify-center">
        <div className="flex items-baseline justify-between rule-b pb-3">
          <span style={{ fontSize: 20, fontWeight: 700 }}>Today's session</span>
          <span className="muted" style={{ fontSize: 15 }}>{SECTIONS.reduce((a, sec) => a + sec.minutes, 0)} minutes</span>
        </div>
        {SECTIONS.map((sec) => (
          <button key={sec.id} type="button" className="agenda-row" onClick={() => jumpSection(sec.id)}>
            <span className="mono acc" style={{ fontSize: 15, width: 22 }}>{sec.id}</span>
            <span className="ag-name" style={{ fontSize: 18, flex: 1 }}>{sec.name}</span>
            <span className="muted" style={{ fontSize: 15 }}>{sec.minutes} min</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   1.1 Anatomy of a recursive function
   ========================================================================== */
const FACT_CODE = [
  "long long fact(int n) {          // state: n",
  "    if (n == 0) return 1;        // base case",
  "    return n * fact(n - 1);      // recursive step",
  "}",
];
const ANATOMY_PARTS = [
  { key: "state", line: 0, title: "State", body: "The parameters that identify one subproblem. Here a single integer n says everything about the question being asked." },
  { key: "base", line: 1, title: "Base case", body: "A state answered directly, without another call. It is the stopping condition: without it the calls never end." },
  { key: "step", line: 2, title: "Recursive step", body: "The answer for n written in terms of a strictly smaller state. Every call must move closer to a base case." },
];

function buildExpansion(N: number, broken: boolean) {
  const rows: { text: string; kind: string }[] = [{ text: `fact(${N})`, kind: "call" }];
  const factors: number[] = [];
  let m = N;
  for (;;) {
    if (!broken && m === 0) break;
    if (broken && factors.length >= N + 3) break;
    factors.push(m);
    m -= 1;
    rows.push({ text: minus(`${factors.join(" × ")} × fact(${m})`), kind: "call" });
  }
  if (!broken) {
    rows.push({ text: `${factors.join(" × ")} × 1`, kind: "base" });
    rows.push({ text: String(factors.reduce((a, b) => a * b, 1)), kind: "done" });
  } else {
    rows.push({ text: `fact(${minus(m - 1)}), fact(${minus(m - 2)}), … no call ever stops: stack overflow, Runtime Error`, kind: "error" });
  }
  return rows;
}

function AnatomySlide() {
  const [part, setPart] = useState("base");
  const [broken, setBroken] = useState(false);
  const [k, setK] = useState(0);
  const rows = useMemo(() => buildExpansion(4, broken), [broken]);
  useEffect(() => { setK(0); }, [broken]);
  const cur = ANATOMY_PARTS.find((p) => p.key === part)!;
  return (
    <Slide title="The anatomy of a recursive function" lede="Every recursive solution has the same three parts. Get one wrong and it never stops.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 1fr", gap: 28 }}>
        <div className="flex flex-col gap-4">
          <CodeBlock title="fact.cpp" lines={FACT_CODE} active={broken ? -1 : cur.line} strike={broken ? [1] : []} size={16} />
          <div className="flex gap-2">
            {ANATOMY_PARTS.map((p) => (
              <button key={p.key} type="button" className={`btn ${part === p.key ? "on" : ""}`} onClick={() => { setPart(p.key); setBroken(false); }}>
                {p.title}
              </button>
            ))}
          </div>
          <div className="panel p-5">
            <div style={{ fontWeight: 700, fontSize: 20 }}>{broken ? "What the base case was doing" : cur.title}</div>
            <p className="muted mt-2" style={{ fontSize: 17, lineHeight: 1.55 }}>
              {broken
                ? "With line 2 gone, fact(0) calls fact(−1), which calls fact(−2), and so on. The product became 0 long before the crash, so the answer is wrong even before the stack runs out."
                : cur.body}
            </p>
          </div>
        </div>
        <div className="panel p-5 flex flex-col">
          <div className="flex items-center justify-between">
            <div style={{ fontWeight: 700, fontSize: 19 }}>Unfold fact(4) by hand</div>
            <button type="button" className={`btn ${broken ? "on" : ""}`} onClick={() => setBroken((b) => !b)}>
              {broken ? "Restore the base case" : "Delete the base case"}
            </button>
          </div>
          <div className="mono mt-4 flex-1" style={{ fontSize: 17, lineHeight: 1.95 }}>
            {rows.slice(0, k + 1).map((r, i) => (
              <div key={i} className={`unfold ${i === k ? "now" : ""} ${r.kind}`}>
                {i === 0 || r.kind === "error" ? "" : "= "}
                {r.text}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 mt-3">
            <button type="button" className="btn on" onClick={() => setK((v) => Math.min(v + 1, rows.length - 1))} disabled={k >= rows.length - 1}>
              Unfold one call
            </button>
            <button type="button" className="btn" onClick={() => setK(0)}>Start over</button>
            <span className="muted ml-auto" style={{ fontSize: 14 }}>{k + 1} of {rows.length}</span>
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   1.2 Call stack
   ========================================================================== */
const stackCode = (N: number): string[] => [
  "long long fact(int n) {",
  "    if (n == 0) return 1;",
  "    return n * fact(n - 1);",
  "}",
  "",
  "int main() {",
  `    cout << fact(${N}) << '\\n';`,
  "}",
];

function buildFactSteps(N: number): FactStep[] {
  const steps: FactStep[] = [];
  const stack: FactFrame[] = [{ key: "main", label: "main()", state: "main", note: `waiting for fact(${N})` }];
  const snap = (line: number, note: string, extra?: Partial<FactStep>) => steps.push({ line, note, stack: stack.map((f) => ({ ...f })), ...(extra || {}) });
  snap(6, `main() calls fact(${N}). Its frame will sit on top of main's frame.`);
  const rec = (n: number): number => {
    stack.push({ key: `f${n}`, label: `fact(n = ${n})`, state: "run", note: "running" });
    const top = () => stack[stack.length - 1];
    snap(0, `Enter fact(${n}). A frame is pushed to hold n = ${n} and the return address.`);
    if (n === 0) {
      top().state = "ret";
      top().note = "returns 1";
      snap(1, "n == 0: base case. fact(0) returns 1 without calling anything.");
      stack.pop();
      return 1;
    }
    snap(1, `n = ${n} is not 0, so the base case doesn't apply.`);
    top().state = "wait";
    top().note = `waiting for fact(${n - 1})`;
    snap(2, `fact(${n}) can't multiply yet. It calls fact(${n - 1}) and waits.`);
    const r = rec(n - 1);
    top().state = "ret";
    top().note = `returns ${n * r}`;
    snap(2, `fact(${n - 1}) returned ${r}. Compute ${n} × ${r} = ${n * r}, then pop this frame.`);
    stack.pop();
    return n * r;
  };
  const res = rec(N);
  stack[0].note = `prints ${res}`;
  snap(6, `Back in main: fact(${N}) = ${res}. Every fact frame has been popped.`, { output: res });
  return steps;
}

function CallStackSlide() {
  const [N, setN] = useState(4);
  const steps = useMemo(() => buildFactSteps(N), [N]);
  const st = useStepper(steps.length, N);
  const s = steps[st.i];
  const code = useMemo(() => stackCode(N), [N]);
  const depth = s.stack.length - 1;
  const maxDepth = N + 1;
  return (
    <Slide title="Visualizing the call stack" lede="Each active call owns a frame. Stack memory grows with depth, not with the total number of calls.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "1.05fr 0.9fr 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="stack.cpp" lines={code} active={s.line} size={15} />
            <Note>{s.note}</Note>
            <div className="flex items-center gap-3">
              <span className="muted" style={{ fontSize: 14 }}>Evaluate</span>
              <Seg options={[2, 3, 4, 5, 6].map((v) => ({ value: v, label: `fact(${v})` }))} value={N} onChange={setN} label="Argument" />
            </div>
          </div>
          <div className="panel p-4 flex flex-col">
            <div className="flex items-baseline justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>Call stack</span>
              <span className="mono muted" style={{ fontSize: 13 }}>depth {depth} of {maxDepth}</span>
            </div>
            <div className="flex-1 flex flex-col justify-end gap-2 mt-3">
              {s.stack.slice().reverse().map((f) => (
                <div key={f.key} className={`frame ${f.state}`}>
                  <span className="mono" style={{ fontSize: 14, fontWeight: 700 }}>{f.label}</span>
                  <span className="muted" style={{ fontSize: 13 }}>{f.note}</span>
                </div>
              ))}
            </div>
            <div className="rule-t pt-2 mt-3 muted" style={{ fontSize: 13 }}>
              Grows upward. Around {depth * 48} bytes in use at roughly 48 B per frame.
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div className="panel p-4">
              <div style={{ fontWeight: 700, fontSize: 16.5 }}>What a frame holds</div>
              <p className="muted mt-1" style={{ fontSize: 15, lineHeight: 1.5 }}>Parameters, locals, saved registers and the return address: tens of bytes for a small function.</p>
            </div>
            <div className="panel p-4">
              <div style={{ fontWeight: 700, fontSize: 16.5 }}>How big the stack is</div>
              <p className="muted mt-1" style={{ fontSize: 15, lineHeight: 1.5 }}>Often 8 MB by default on Linux. Some judges, Codeforces among them, raise it a lot. Check yours before trusting deep recursion.</p>
            </div>
            <div className="panel p-4">
              <div style={{ fontWeight: 700, fontSize: 16.5 }}>What overflow looks like</div>
              <p className="muted mt-1" style={{ fontSize: 15, lineHeight: 1.5 }}>Depth 10⁶ at ~50 B is ~50 MB. You get Runtime Error (segfault), not TLE, which is easy to misread.</p>
            </div>
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   1.3 Naive Fibonacci with the tree growing in sync
   ========================================================================== */
const FIB_NAIVE = [
  "long long fib(int n) {",
  "    if (n <= 1) return n;            // base case",
  "    return fib(n - 1) + fib(n - 2);  // recursive step",
  "}",
];

function NaiveFibSlide() {
  const [N, setN] = useState(5);
  const sim = useMemo(() => simulateFib(N, false), [N]);
  const layout = useMemo(() => layoutTree(sim.nodes), [sim]);
  const st = useStepper(sim.steps.length, `naive${N}`);
  const s = sim.steps[st.i];
  const path = stackPath(sim.nodes, s.active);
  return (
    <Slide title="Naive recursion: Fibonacci" lede="F(n) = F(n − 1) + F(n − 2) turns into C++ line by line. Step through it and watch the calls pile up.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "520px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="fib_naive.cpp" lines={FIB_NAIVE} active={s.line} size={14} />
            <Note>{s.note}</Note>
            <div className="panel p-4 grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Stat label="Calls so far" value={s.calls} />
              <Stat label="Stack depth" value={path.length} />
            </div>
            <div className="mono muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
              {path.length ? `stack: ${path.map((id) => `fib(${sim.nodes[id].n})`).join(" › ")}` : "stack: empty"}
            </div>
          </div>
          <div className="panel p-4 flex flex-col">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>Recursion tree of fib({N})</span>
              <Seg options={[3, 4, 5, 6].map((v) => ({ value: v, label: `n = ${v}` }))} value={N} onChange={setN} label="n" />
            </div>
            <div className="flex-1 min-h-0 flex items-center">
              <TreeSVG nodes={sim.nodes} layout={layout} stateOf={(id) => treeStepState(s, id)} height={320} />
            </div>
            <Legend items={[["active", "executing now"], ["waiting", "on the stack, waiting"], ["done", "returned"]]} />
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   1.4 Overlapping subproblems
   ========================================================================== */
function OverlapSlide() {
  const [N, setN] = useState(5);
  const [hover, setHover] = useState<number | null>(null);
  const [locked, setLocked] = useState<number | null>(null);
  const sim = useMemo(() => simulateFib(N, false), [N]);
  const layout = useMemo(() => layoutTree(sim.nodes), [sim]);
  useEffect(() => { setLocked(null); setHover(null); }, [N]);
  const hl = hover !== null ? hover : locked;
  const freq = useMemo(() => {
    const f = Array(N + 1).fill(0);
    sim.nodes.forEach((nd) => { f[nd.n] += 1; });
    return f as number[];
  }, [sim, N]);
  const maxF = Math.max(...freq);
  const total = sim.nodes.length;
  const wasted = total - (N + 1);
  const final = sim.steps[sim.steps.length - 1];
  const stateOf = (id: number): TreeNodeState => {
    const nd = sim.nodes[id];
    const val = final.vals[id];
    if (hl === null) return { visible: true, cls: "done", val };
    return nd.n === hl ? { visible: true, cls: "dup", val } : { visible: true, cls: "done", faded: true, val };
  };
  let message = `fib(${N}) makes ${total} calls for only ${N + 1} distinct states. ${wasted} calls redo work that was already done.`;
  if (hl !== null) {
    message = freq[hl] > 1
      ? `fib(${hl}) is evaluated ${freq[hl]} times from scratch. ${freq[hl] - 1} of those are pure repetition.`
      : `fib(${hl}) is evaluated once. The waste lives further down the tree.`;
  }
  return (
    <Slide title="Overlapping subproblems" lede="Hover a state, or pick one on the right, to see every place it is recomputed from scratch.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 380px", gap: 24 }}>
        <div className="panel p-4 flex flex-col">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Full recursion tree of fib({N})</span>
            <Seg options={[3, 4, 5, 6, 7].map((v) => ({ value: v, label: `n = ${v}` }))} value={N} onChange={setN} label="n" />
          </div>
          <div className="flex-1 min-h-0 flex items-center">
            <TreeSVG nodes={sim.nodes} layout={layout} stateOf={stateOf} height={390} onHoverN={setHover} dy={52} />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div className="panel p-4">
            <div className="flex items-baseline justify-between mb-2">
              <span style={{ fontWeight: 700, fontSize: 17 }}>How often each state runs</span>
            </div>
            {Array.from({ length: N + 1 }, (_, i) => N - i).map((k) => (
              <button
                key={k}
                type="button"
                className={`freq-row ${hl === k ? "on" : ""}`}
                onMouseEnter={() => setHover(k)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setLocked((l) => (l === k ? null : k))}
                aria-pressed={locked === k}
              >
                <span className="mono" style={{ width: 62, textAlign: "left" }}>fib({k})</span>
                <span className="freq-bar"><span className={freq[k] > 1 ? "rep" : ""} style={{ width: `${(freq[k] / maxF) * 100}%` }} /></span>
                <span className="mono" style={{ width: 34, textAlign: "right" }}>×{freq[k]}</span>
              </button>
            ))}
          </div>
          <Note>{message}</Note>
          <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.5 }}>
            The counts are Fibonacci numbers again: fib(k) runs F(n − k + 1) times. The waste grows exactly as fast as the answer.
          </p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   1.5 Exponential blow-up and TLE
   ========================================================================== */
function BlowupSlide() {
  const [n, setN] = useState(40);
  const RATE = 5e8;
  const calls = fibCalls(n);
  const secs = calls / RATE;
  const tle = secs > 1;
  const NMAX = 60;
  const W = 700;
  const H = 300;
  const PL = 46;
  const PR = 8;
  const PT = 12;
  const PB = 28;
  const YMAX = 13;
  const bw = (W - PL - PR) / NMAX;
  const Y = (lv: number) => PT + (H - PT - PB) * (1 - lv / YMAX);
  const thr = Math.log10(RATE);
  return (
    <Slide title="From O(2ⁿ) to Time Limit Exceeded" lede="Each +1 on n multiplies the work by about φ ≈ 1.618. Drag n and find the cliff.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 390px", gap: 24 }}>
        <div className="panel p-4 flex flex-col">
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="340" role="img" aria-label="Calls made by naive fib(n), log scale">
            {[0, 3, 6, 9, 12].map((t) => (
              <g key={t}>
                <line x1={PL} x2={W - PR} y1={Y(t)} y2={Y(t)} className="gridline" />
                <text x={PL - 8} y={Y(t) + 4} textAnchor="end" className="axis">{t === 0 ? "1" : `10${sup(t)}`}</text>
              </g>
            ))}
            {Array.from({ length: NMAX }, (_, i) => i + 1).map((k) => {
              const c = fibCalls(k);
              const lv = Math.log10(c);
              return (
                <rect
                  key={k}
                  x={PL + (k - 1) * bw + 1}
                  y={Y(lv)}
                  width={Math.max(bw - 2, 1)}
                  height={Math.max(Y(0) - Y(lv), 1)}
                  className={`bar ${c / RATE > 1 ? "over" : ""} ${k === n ? "sel" : ""}`}
                  onClick={() => setN(k)}
                />
              );
            })}
            <line x1={PL} x2={W - PR} y1={Y(thr)} y2={Y(thr)} className="thr" />
            <text x={PL + 8} y={Y(thr) - 7} className="thr-l">1 second of work at 5 × 10⁸ calls per second</text>
            {[10, 20, 30, 40, 50, 60].map((k) => (
              <text key={k} x={PL + (k - 0.5) * bw} y={H - 8} textAnchor="middle" className="axis">{k}</text>
            ))}
          </svg>
          <div className="flex items-center gap-3 mt-2">
            <span className="muted mono">n</span>
            <input type="range" min={1} max={NMAX} value={n} onChange={(e) => setN(Number(e.target.value))} className="flex-1" aria-label="n" />
            <span className="mono" style={{ width: 36, textAlign: "right", fontWeight: 700 }}>{n}</span>
          </div>
          <div className="muted mt-2" style={{ fontSize: 13.5 }}>Bars: number of calls made by naive fib(n), log scale. Click a bar to select it.</div>
        </div>
        <div className="flex flex-col gap-3">
          <div className="panel p-5">
            <div className="muted" style={{ fontSize: 14 }}>Calls made by fib({n})</div>
            <div className="mono" style={{ fontSize: 28, fontWeight: 700 }}>{fmtBig(calls)}</div>
            <div className="muted mt-3" style={{ fontSize: 14 }}>Estimated running time</div>
            <div className="mono" style={{ fontSize: 28, fontWeight: 700 }}>{fmtTime(secs)}</div>
            <div className={`verdict ${tle ? "bad" : "good"} mt-4`}>{tle ? "Time Limit Exceeded" : "Accepted"}</div>
          </div>
          <div className="panel p-4" style={{ fontSize: 15, lineHeight: 1.5 }}>
            <div className="mono" style={{ fontSize: 15 }}>T(n) = T(n − 1) + T(n − 2) + O(1)</div>
            <p className="muted mt-2">That is the Fibonacci recurrence itself, so T(n) = Θ(φⁿ) ⊆ O(2ⁿ). Exactly 2·F(n + 1) − 1 calls.</p>
            <p className="muted mt-2">Budget roughly 10⁸ to 10⁹ simple operations per second. With n up to 10⁵, the call count would have about 20,900 digits.</p>
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.1 The two ideas behind DP: the tree collapses into a DAG
   ========================================================================== */
function CoreIdeasSlide() {
  const [mode, setMode] = useState<"tree" | "dag">("tree");
  const N = 5;
  const nodes = useMemo(() => simulateFib(N, false).nodes, []);
  const layout = useMemo(() => layoutTree(nodes), [nodes]);
  const dx = 64;
  const dy = 60;
  const nw = 46;
  const nh = 28;
  const W = layout.leaves * dx;
  const H = (layout.depth + 1) * dy;
  const treeXY = (id: number): [number, number] => [layout.pos[id].x * dx + dx / 2, layout.pos[id].y * dy + dy / 2];
  const dagXY = (n: number): [number, number] => [(n + 0.5) * (W / (N + 1)), H / 2];
  const firstOf: Record<number, number> = {};
  nodes.forEach((nd) => { if (firstOf[nd.n] === undefined) firstOf[nd.n] = nd.id; });
  const dag = mode === "dag";
  const dagEdges: React.ReactNode[] = [];
  for (let n = 2; n <= N; n++) {
    [1, 2].forEach((d) => {
      const [x0, y0] = dagXY(n);
      const [x1] = dagXY(n - d);
      const up = d === 1;
      const yEdge = up ? y0 - nh / 2 : y0 + nh / 2;
      const h = up ? 30 : 58;
      dagEdges.push(
        <path key={`${n}-${d}`} className="dag-e" d={`M ${x0} ${yEdge} Q ${(x0 + x1) / 2} ${up ? yEdge - 2 * h : yEdge + 2 * h} ${x1} ${yEdge}`} />
      );
    });
  }
  return (
    <Slide title="The two ideas behind DP" lede="Dynamic programming needs two properties of a problem. Fibonacci has both.">
      <div className="grid h-full" style={{ gridTemplateColumns: "0.85fr 1.15fr", gap: 32 }}>
        <div className="flex flex-col gap-6 justify-center">
          <div>
            <div style={{ fontWeight: 700, fontSize: 21 }}>Overlapping subproblems</div>
            <p className="muted mt-2" style={{ fontSize: 17, lineHeight: 1.55 }}>
              The same state is solved again and again. In fib(5), fib(2) runs 3 times and fib(1) runs 5 times.
            </p>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 21 }}>Optimal substructure</div>
            <p className="muted mt-2" style={{ fontSize: 17, lineHeight: 1.55 }}>
              The answer for a state is built from answers to smaller states. fib(n) needs only fib(n − 1) and fib(n − 2).
            </p>
          </div>
          <p className="mantra"><span>If you have solved it before, don't solve it again.</span></p>
        </div>
        <div className="panel p-5 flex flex-col">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>fib(5)</span>
            <Seg options={[{ value: "tree" as const, label: "Recursion tree" }, { value: "dag" as const, label: "Distinct states" }]} value={mode} onChange={setMode} label="View" />
          </div>
          <div className="flex-1 min-h-0 flex items-center">
            <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="330" role="img" aria-label="Recursion tree collapsing into a graph of distinct states">
              <g style={{ opacity: dag ? 0 : 1, transition: "opacity .3s" }}>
                {nodes.filter((nd) => nd.parent !== null).map((nd) => {
                  const [x1, y1] = treeXY(nd.parent!);
                  const [x2, y2] = treeXY(nd.id);
                  return <line key={nd.id} className="te" x1={x1} y1={y1 + nh / 2} x2={x2} y2={y2 - nh / 2} />;
                })}
              </g>
              <g style={{ opacity: dag ? 1 : 0, transition: dag ? "opacity .4s .6s" : "opacity .2s" }}>{dagEdges}</g>
              {nodes.map((nd) => {
                const [x, y] = dag ? dagXY(nd.n) : treeXY(nd.id);
                const dupe = firstOf[nd.n] !== nd.id;
                return (
                  <g
                    key={nd.id}
                    className={`tn ${dupe ? "dup" : "waiting"}`}
                    style={{
                      transform: `translate(${x}px, ${y}px)`,
                      transition: `transform .8s cubic-bezier(.3,.7,.2,1), opacity .3s ${dag ? ".75s" : "0s"}`,
                      opacity: dag && dupe ? 0 : 1,
                    }}
                  >
                    <rect x={-nw / 2} y={-nh / 2} width={nw} height={nh} rx={nh / 2} />
                    <text x={0} y={4.5} textAnchor="middle">{`f(${nd.n})`}</text>
                  </g>
                );
              })}
            </svg>
          </div>
          <Note>
            {dag
              ? "Merge identical states and 15 nodes collapse to 6 states with 8 dependencies. This graph is what DP actually computes, once per state."
              : "15 calls. Red nodes repeat a state that already appeared earlier in the tree. Switch to distinct states to merge them."}
          </Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.2 Cache setup: array vs vector vs fill, and what memset really does
   ========================================================================== */
const CACHE_TABS: Record<string, CacheTab> = {
  array: {
    label: "Global array + memset",
    file: "memo_array.cpp",
    lines: [
      "const int MAXN = 100005;",
      "long long memo[MAXN];                // global: not on the stack",
      "",
      "int main() {",
      "    memset(memo, -1, sizeof(memo));  // bytes 0xFF: values -1",
      "    // read n, print fib(n)",
      "}",
    ],
    active: 4,
    text: "Globals are zero-initialized and live outside the stack. One memset resets the whole cache, which is handy between test cases.",
  },
  vector: {
    label: "std::vector",
    file: "memo_vector.cpp",
    lines: [
      "int n;  cin >> n;",
      "vector<long long> memo(n + 1, -1);   // n + 1 values, all -1",
      "",
      "memo.assign(n + 1, -1);              // reset for the next test",
      "",
      "// memset(memo.data(), -1, sizeof(memo));",
      "// bug: sizeof(memo) is the vector header (24 B), not the data",
    ],
    active: 1,
    text: "Size it at runtime and let the constructor fill it. Never feed sizeof(vector) to memset: it measures the object, not its elements.",
  },
  fill: {
    label: "std::fill",
    file: "memo_fill.cpp",
    lines: [
      "long long memo[MAXN];",
      "fill(memo, memo + MAXN, -1);         // any value works",
      "",
      "vector<int> best(n + 1);",
      "fill(best.begin(), best.end(), -1);",
    ],
    active: 1,
    text: "memset writes bytes, fill writes elements. Use fill for values like 1e9 that are not one repeated byte.",
  },
};
const MEMSET_BYTES = [
  { key: "0", byte: 0x00, label: "0" },
  { key: "-1", byte: 0xff, label: "-1" },
  { key: "0x3f", byte: 0x3f, label: "0x3f" },
  { key: "1", byte: 0x01, label: "1" },
  { key: "0x7f", byte: 0x7f, label: "0x7f" },
];
function memsetValue(byteVal: number, bits: number): bigint {
  let v = BigInt(0);
  for (let i = 0; i < bits / 8; i++) v = v * BigInt(256) + BigInt(byteVal);
  return BigInt.asIntN(bits, v);
}
function memsetVerdict(key: string, bits: number): { ok: boolean; text: string } {
  if (key === "0") return { ok: true, text: "Safe. Every byte 0x00 is the integer 0 at any width." };
  if (key === "-1") return { ok: true, text: "Safe. In two's complement, all bits set means −1 at any width." };
  if (key === "0x3f")
    return bits === 32
      ? { ok: true, text: "A classic INF: about 1.06 × 10⁹, and INF + INF = 2,122,219,134 still fits in an int." }
      : { ok: true, text: "The long long version of the same trick: about 4.56 × 10¹⁸." };
  if (key === "1") return { ok: false, text: "Not 1. memset copies the byte 0x01 into every byte, so you get 0x01010101." };
  return { ok: false, text: "Close to the maximum. INF + 1 fits, but INF + INF overflows." };
}

function CacheSetupSlide() {
  const [tab, setTab] = useState("array");
  const [byteKey, setByteKey] = useState("-1");
  const [bits, setBits] = useState(32);
  const T = CACHE_TABS[tab];
  const b = MEMSET_BYTES.find((x) => x.key === byteKey)!;
  const value = memsetValue(b.byte, bits);
  const hex = b.byte.toString(16).toUpperCase().padStart(2, "0");
  const verdict = memsetVerdict(byteKey, bits);
  const typeName = bits === 32 ? "int" : "long long";
  return (
    <Slide title="Setting up the cache in C++" lede={"A cache is an array plus a sentinel value that means “not computed yet”."}>
      <div className="grid h-full" style={{ gridTemplateColumns: "1.1fr 1fr", gap: 28 }}>
        <div className="flex flex-col gap-3">
          <Seg options={Object.keys(CACHE_TABS).map((k) => ({ value: k, label: CACHE_TABS[k].label }))} value={tab} onChange={setTab} label="Cache style" />
          <CodeBlock title={T.file} lines={T.lines} active={T.active} size={13.5} />
          <Note>{T.text}</Note>
          <div className="panel p-4">
            <div style={{ fontWeight: 700, fontSize: 16.5 }}>Why −1 is a safe sentinel here</div>
            <p className="muted mt-1" style={{ fontSize: 15, lineHeight: 1.5 }}>
              fib(n) is never negative, so −1 can't be a real answer. When every value is possible, keep a separate bool visited[MAXN] instead.
            </p>
          </div>
        </div>
        <div className="panel p-5 flex flex-col gap-4">
          <div style={{ fontWeight: 700, fontSize: 19 }}>memset works on bytes</div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="muted" style={{ fontSize: 14, width: 64 }}>Value</span>
            <Seg options={MEMSET_BYTES.map((x) => ({ value: x.key, label: x.label }))} value={byteKey} onChange={setByteKey} label="memset value" />
          </div>
          <div className="flex items-center gap-3">
            <span className="muted" style={{ fontSize: 14, width: 64 }}>Type</span>
            <Seg options={[{ value: 32, label: "int" }, { value: 64, label: "long long" }]} value={bits} onChange={setBits} label="Element type" />
          </div>
          <div className="mono" style={{ fontSize: 16 }}>{`${typeName} a[N];  memset(a, ${b.label}, sizeof(a));`}</div>
          <div>
            <div className="muted" style={{ fontSize: 13.5 }}>Bytes of one element</div>
            <div className="flex gap-2 mt-2">
              {Array.from({ length: bits / 8 }, (_, i) => (
                <div key={i} className="mono flex items-center justify-center" style={{ width: 44, height: 40, borderRadius: 5, border: "1.5px solid var(--rule)", background: "var(--sheet2)", fontSize: 15, fontWeight: 700 }}>
                  {hex}
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 13.5 }}>{`Each ${typeName} reads as`}</div>
            <div className={`mono ${verdict.ok ? "" : "bad"}`} style={{ fontSize: 26, fontWeight: 700 }}>{minus(value.toLocaleString("en-US"))}</div>
          </div>
          <div className={`verdict ${verdict.ok ? "good" : "bad"}`} style={{ fontWeight: 400, fontSize: 15.5, lineHeight: 1.45 }}>{verdict.text}</div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.3 Memoized Fibonacci
   ========================================================================== */
const FIB_MEMO = [
  "long long memo[MAXN];                  // all -1 at start",
  "",
  "long long fib(int n) {",
  "    if (n <= 1) return n;                // base case",
  "    if (memo[n] != -1) return memo[n];   // reuse",
  "    memo[n] = fib(n - 1) + fib(n - 2);   // solve once",
  "    return memo[n];                      // store, return",
  "}",
];

function MemoFibSlide() {
  const [N, setN] = useState(5);
  const sim = useMemo(() => simulateFib(N, true), [N]);
  const layout = useMemo(() => layoutTree(sim.nodes), [sim]);
  const st = useStepper(sim.steps.length, `memo${N}`);
  const s = sim.steps[st.i];
  const memoVals = s.memo.map((v) => (v === -1 ? "−1" : String(v)));
  const cls = (i: number) => {
    if (s.stored === i) return "cur";
    if (s.lookup && s.lookup.idx === i) return s.lookup.hit ? "good" : "read";
    if (i <= 1) return "dim";
    return s.memo[i] === -1 ? "empty" : "filled";
  };
  return (
    <Slide title="Memoized Fibonacci" lede="Two new lines: check the cache before recursing, and write to it before returning.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "520px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="fib_memo.cpp" lines={FIB_MEMO} active={s.line} size={13.5} />
            <Note>{s.note}</Note>
            <div className="panel p-4 grid" style={{ gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <Stat label="Calls" value={s.calls} />
              <Stat label="Cache hits" value={s.hits} tone="good" />
              <Stat label="Naive needs" value={fibCalls(N)} tone="muted" />
            </div>
          </div>
          <div className="panel p-4 flex flex-col">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>Calls actually made for fib({N})</span>
              <Seg options={[3, 4, 5, 6].map((v) => ({ value: v, label: `n = ${v}` }))} value={N} onChange={setN} label="n" />
            </div>
            <div className="flex-1 min-h-0 flex items-center">
              <TreeSVG nodes={sim.nodes} layout={layout} stateOf={(id) => treeStepState(s, id)} height={236} dy={48} />
            </div>
            <div className="rule-t pt-3 flex items-center gap-3">
              <span className="mono muted" style={{ fontSize: 14 }}>memo</span>
              <div className="flex-1">
                <ArraySVG values={memoVals} cls={cls} cw={50} ch={34} top={4} maxWidth={440} />
              </div>
            </div>
            <div className="mt-2">
              <Legend items={[["active", "executing"], ["waiting", "on the stack"], ["hit", "cache hit"], ["done", "returned"]]} />
            </div>
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.4 Complexity shift: pruning the tree
   ========================================================================== */
function PruneSlide() {
  const [N, setN] = useState(6);
  const [memoOn, setMemoOn] = useState(false);
  const sim = useMemo(() => simulateFib(N, false), [N]);
  const layout = useMemo(() => layoutTree(sim.nodes), [sim]);
  const info = useMemo(() => pruneInfo(sim.nodes), [sim]);
  const naiveCalls = sim.nodes.length;
  const memoCalls = Object.values(info).filter((v) => v !== "pruned").length;
  const stateOf = (id: number): TreeNodeState => {
    if (!memoOn) return { visible: true, cls: "done" };
    const p = info[id];
    if (p === "pruned") return { visible: true, cls: "done", faded: true, fadeTo: 0.1 };
    if (p === "hit") return { visible: true, cls: "hit" };
    if (p === "computed") return { visible: true, cls: "waiting" };
    return { visible: true, cls: "base" };
  };
  const rows = [10, 20, 30, 40, 50, 90];
  return (
    <Slide title="The complexity shift: O(2ⁿ) to O(n)" lede="Same tree, same n. Memoization turns every repeated subtree into a single lookup.">
      <div className="flex flex-col h-full gap-4">
        <div className="panel p-4 flex-1 min-h-0 flex flex-col">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Seg options={[{ value: false, label: "Naive" }, { value: true, label: "Memoized" }]} value={memoOn} onChange={setMemoOn} label="Version" />
              <Seg options={[3, 4, 5, 6, 7].map((v) => ({ value: v, label: `n = ${v}` }))} value={N} onChange={setN} label="n" />
            </div>
            <Legend items={memoOn ? [["waiting", "computed once"], ["hit", "cache hit, O(1)"], ["base", "base case"]] : [["done", "every call runs in full"]]} />
          </div>
          <div className="flex-1 min-h-0 flex items-center">
            <TreeSVG nodes={sim.nodes} layout={layout} stateOf={stateOf} height={290} dy={50} />
          </div>
        </div>
        <div className="grid" style={{ gridTemplateColumns: "360px 1fr", gap: 24 }}>
          <div className="panel p-4 grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Stat label="Naive calls" value={naiveCalls} tone={memoOn ? "muted" : ""} />
            <Stat label="Memoized calls" value={memoCalls} tone={memoOn ? "good" : "muted"} />
            <div className="muted" style={{ gridColumn: "1 / span 2", fontSize: 13.5 }}>
              Memoized: n − 1 computed, n − 3 cache hits and 3 base calls, so 2n − 1 in total.
            </div>
          </div>
          <div className="panel p-4">
            <div className="grid mono" style={{ gridTemplateColumns: "110px repeat(6, 1fr)", fontSize: 13.5, rowGap: 8 }}>
              <span className="muted">n</span>
              {rows.map((r) => <span key={`h${r}`} style={{ fontWeight: 700 }}>{r}</span>)}
              <span className="muted">naive</span>
              {rows.map((r) => <span key={`a${r}`} className="bad">{fibCalls(r) >= 1e10 ? fmtSci(fibCalls(r)) : fmtBig(fibCalls(r))}</span>)}
              <span className="muted">memoized</span>
              {rows.map((r) => <span key={`b${r}`} className="good">{2 * r - 1}</span>)}
            </div>
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.1 Why bottom-up
   ========================================================================== */
const BOTTOM_UP_REASONS = [
  { t: "No call overhead", d: "Every call pushes a frame, saves registers, jumps and returns. A loop iteration is an add, a store and a compare." },
  { t: "No stack overflow", d: "Recursion depth grows with n. A loop uses one frame whatever n is, so big inputs stop being a Runtime Error risk." },
  { t: "Memory is easy to shrink", d: "When dp[i] only needs the last few entries, keep only those. Fibonacci drops to O(1) memory with two variables." },
];

function WhyBottomUpSlide() {
  const [e, setE] = useState(6);
  const [lim, setLim] = useState(8);
  const FRAME = 48;
  const n = Math.pow(10, e);
  const used = n * FRAME;
  const limB = lim * 1024 * 1024;
  const over = used > limB;
  const pct = Math.min(used / limB, 1) * 100;
  return (
    <Slide title="Why bottom-up?" lede="Same states, same transition. A for loop drives the work instead of the call stack.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 1.1fr", gap: 28 }}>
        <div className="flex flex-col gap-4">
          {BOTTOM_UP_REASONS.map((r) => (
            <div key={r.t} className="panel p-5">
              <div style={{ fontWeight: 700, fontSize: 19 }}>{r.t}</div>
              <p className="muted mt-2" style={{ fontSize: 16.5, lineHeight: 1.5 }}>{r.d}</p>
            </div>
          ))}
        </div>
        <div className="panel p-5 flex flex-col gap-4">
          <div style={{ fontWeight: 700, fontSize: 19 }}>Stack budget for memoized fib(n)</div>
          <div className="flex items-center gap-3">
            <span className="muted" style={{ width: 92, fontSize: 14.5 }}>n</span>
            <Seg options={[3, 4, 5, 6, 7].map((k) => ({ value: k, label: `10${sup(k)}` }))} value={e} onChange={setE} label="n" />
          </div>
          <div className="flex items-center gap-3">
            <span className="muted" style={{ width: 92, fontSize: 14.5 }}>Stack limit</span>
            <Seg options={[{ value: 8, label: "8 MB" }, { value: 64, label: "64 MB" }, { value: 256, label: "256 MB" }]} value={lim} onChange={setLim} label="Stack limit" />
          </div>
          <div className="mt-1">
            <div className="flex justify-between" style={{ fontSize: 15 }}>
              <span>Top-down: depth n, about {FRAME} B per frame</span>
              <span className="mono">{fmtBytes(used)}</span>
            </div>
            <span className="gauge mt-2"><span style={{ width: `${pct}%`, background: over ? "var(--bad)" : "var(--accent)" }} /></span>
            <div className={`verdict ${over ? "bad" : "good"} mt-3`}>
              {over ? `Runtime Error: stack overflow, ${(used / limB).toFixed(1)}× the limit` : "Fits in the stack"}
            </div>
          </div>
          <div>
            <div className="flex justify-between" style={{ fontSize: 15 }}>
              <span>Bottom-up: one frame for the whole loop</span>
              <span className="mono">{fmtBytes(FRAME)}</span>
            </div>
            <span className="gauge mt-2"><span style={{ width: "0.8%", background: "var(--good)" }} /></span>
            <div className="verdict good mt-3">Fits in the stack</div>
          </div>
          <p className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
            Both versions still need the table: {fmtBytes(n * 8)} of long long, stored globally or on the heap, where the full memory limit applies. Frame size is an estimate that depends on compiler, flags and locals.
          </p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.2 Defining the state and a valid evaluation order
   ========================================================================== */
function stateView(order: string, sel: number, N: number) {
  const dp = Array(N + 1).fill(0) as number[];
  dp[1] = 1;
  const done = new Set([0, 1]);
  if (order === "lr") {
    for (let i = 2; i <= sel; i++) { dp[i] = dp[i - 1] + dp[i - 2]; done.add(i); }
  } else {
    for (let i = N; i >= sel; i--) { dp[i] = dp[i - 1] + dp[i - 2]; done.add(i); }
  }
  return { dp, done };
}

function StateSlide() {
  const N = 10;
  const [sel, setSel] = useState(6);
  const [order, setOrder] = useState("lr");
  const { dp, done } = stateView(order, sel, N);
  const badRead = (r: number) => order === "rl" && r >= 2;
  const reads = [sel - 1, sel - 2];
  const values = dp.map((v, i) => String(done.has(i) ? v : 0));
  const cls = (i: number) => {
    if (i === sel) return "cur";
    if (reads.includes(i)) return badRead(i) ? "bad" : "read";
    return done.has(i) ? "filled" : "empty";
  };
  const arcs: ArrayArc[] = reads.map((r) => ({ from: r, to: sel, kind: badRead(r) ? "bad" : "acc" }));
  const anyBad = reads.some(badRead);
  let caption: string;
  if (order === "lr") {
    caption = `dp[${sel}] reads dp[${sel - 1}] = ${dp[sel - 1]} and dp[${sel - 2}] = ${dp[sel - 2]}, both final. Every arrow points right, so increasing i is a valid order.`;
  } else if (anyBad) {
    caption = `dp[${sel}] reads dp[${sel - 1}], which isn't computed yet and still holds 0. Right-to-left, dp[10] ends up 0 instead of 55.`;
  } else {
    caption = "dp[2] reads only base cases, so it is correct. Every cell to its right was already built from zeros.";
  }
  return (
    <Slide title="Defining the state" lede="Before writing the loop, say what one cell means and which cells it reads.">
      <div className="grid h-full" style={{ gridTemplateColumns: "470px 1fr", gap: 28 }}>
        <div className="panel p-5 flex flex-col gap-3">
          {[
            ["State", "dp[i] = F(i), the i-th Fibonacci number"],
            ["Base cases", "dp[0] = 0,  dp[1] = 1"],
            ["Transition", "dp[i] = dp[i - 1] + dp[i - 2]"],
            ["Answer", "dp[n]"],
            ["Order", "i = 2, 3, …, n"],
          ].map(([k, v]) => (
            <div key={k} className="rule-b pb-2">
              <div className="muted" style={{ fontSize: 13.5 }}>{k}</div>
              <div className="mono mt-1" style={{ fontSize: 15.5 }}>{v}</div>
            </div>
          ))}
          <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.5 }}>If you can't say what dp[i] means in one sentence, the transition will be wrong. Put that sentence in a comment.</p>
        </div>
        <div className="panel p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Click a cell to see what it reads</span>
            <Seg options={[{ value: "lr", label: "Fill left to right" }, { value: "rl", label: "Fill right to left" }]} value={order} onChange={setOrder} label="Order" />
          </div>
          <div className="flex-1 flex items-center">
            <ArraySVG values={values} cls={cls} arcs={arcs} cw={54} ch={46} top={80} onCell={(i) => { if (i >= 2) setSel(i); }} />
          </div>
          <Note>{caption}</Note>
          <p className="muted" style={{ fontSize: 14 }}>Cells 0 and 1 are base cases. Uncomputed cells still hold the 0 that vector started them with.</p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.3 Building the table
   ========================================================================== */
const FIB_TAB = [
  "long long fib(int n) {",
  "    vector<long long> dp(n + 2);        // +2 keeps dp[1] valid",
  "    dp[0] = 0;                          // base case",
  "    dp[1] = 1;                          // base case",
  "    for (int i = 2; i <= n; i++)",
  "        dp[i] = dp[i - 1] + dp[i - 2];  // transition",
  "    return dp[n];",
  "}",
];

function buildTabSteps(n: number): TabStep[] {
  const size = n + 2;
  const dp = Array(size).fill(0) as number[];
  const done = Array(size).fill(false) as boolean[];
  const steps: TabStep[] = [];
  const snap = (line: number, note: string, extra?: Partial<TabStep>) => steps.push({ line, note, dp: dp.slice(), done: done.slice(), ...(extra || {}) });
  snap(-1, `Compute fib(${n}) bottom-up: no recursion, one table and one loop.`, { pre: true });
  snap(1, `Allocate dp[0..${n + 1}]. vector value-initializes, so every entry starts at 0.`);
  done[0] = true;
  snap(2, "Base case: dp[0] = 0.", { cur: 0 });
  dp[1] = 1;
  done[1] = true;
  snap(3, "Base case: dp[1] = 1.", { cur: 1 });
  for (let i = 2; i <= n; i++) {
    snap(4, `i = ${i}: ${i} ≤ ${n}, so run the loop body.`, { i });
    dp[i] = dp[i - 1] + dp[i - 2];
    done[i] = true;
    snap(5, `dp[${i}] = dp[${i - 1}] + dp[${i - 2}] = ${dp[i - 1]} + ${dp[i - 2]} = ${dp[i]}.`, { i, cur: i, reads: [i - 2, i - 1] });
  }
  snap(4, `i = ${n + 1} > ${n}: the loop ends.`, { i: n + 1 });
  snap(6, `Return dp[${n}] = ${dp[n]}. ${n - 1} loop iterations and zero recursive calls.`, { cur: n, final: true });
  return steps;
}

function TabulationSlide() {
  const [N, setN] = useState(8);
  const steps = useMemo(() => buildTabSteps(N), [N]);
  const st = useStepper(steps.length, `tab${N}`);
  const s = steps[st.i];
  const size = N + 2;
  const values = Array.from({ length: size }, (_, k) => (s.pre ? "" : String(s.dp[k])));
  const cls = (k: number) => {
    if (s.pre) return "empty";
    if (s.final && k === N) return "good";
    if (s.cur === k) return "cur";
    if (s.reads && s.reads.includes(k)) return "read";
    if (k === N + 1) return "dim";
    return s.done[k] ? "filled" : "empty";
  };
  const arcs: ArrayArc[] = s.reads ? s.reads.map((r) => ({ from: r, to: s.cur!, kind: "acc" })) : [];
  const ctx = s.line === 5 ? [4] : [];
  return (
    <Slide title="Building the table" lede="Base cases first, then one pass of the recurrence from left to right.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "560px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="fib_table.cpp" lines={FIB_TAB} active={s.line} ctx={ctx} size={14} />
            <Note>{s.note}</Note>
          </div>
          <div className="flex flex-col gap-3">
            <div className="panel p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span style={{ fontWeight: 700, fontSize: 17 }}>dp table</span>
                <div className="flex items-center gap-3">
                  <span className="mono" style={{ fontSize: 15 }}>i = {s.i === undefined ? "–" : s.i}</span>
                  <Seg options={[6, 8, 10, 12].map((v) => ({ value: v, label: `n = ${v}` }))} value={N} onChange={setN} label="n" />
                </div>
              </div>
              <ArraySVG values={values} cls={cls} arcs={arcs} cw={size > 12 ? 40 : 46} ch={42} top={60} />
            </div>
            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="panel p-4">
                <div style={{ fontWeight: 700, fontSize: 16 }}>Cost</div>
                <p className="muted mt-1" style={{ fontSize: 14.5, lineHeight: 1.5 }}>O(n) time, O(n) memory. Keep only the last two values and memory drops to O(1).</p>
              </div>
              <div className="panel p-4">
                <div style={{ fontWeight: 700, fontSize: 16 }}>Overflow</div>
                <p className="muted mt-1" style={{ fontSize: 14.5, lineHeight: 1.5 }}>long long holds up to F(92). F(93) overflows, which is why problems usually ask for F(n) mod 10⁹ + 7.</p>
              </div>
            </div>
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.4 Top-down vs. bottom-up, with a sparse-state example
   ========================================================================== */
const COMPARE_ROWS: [string, string, string][] = [
  ["Writing it", "Add a cache to the recursion.", "Loop over states in dependency order."],
  ["Order", "Found by the recursion itself.", "Chosen by you. A wrong one reads empty cells."],
  ["States computed", "Only those reachable from the answer.", "Every cell of the table."],
  ["Speed", "A call and a cache check per state.", "A tight loop. Usually faster."],
  ["Stack risk", "Depth can reach the number of states.", "None."],
  ["Memory tricks", "Hard: the whole cache stays alive.", "Easy: keep only the rows you need."],
];
const SPARSE_CODE = [
  "map<long long, long long> memo;",
  "long long f(long long n) {             // f(n) = f(n/2) + f(n/3)",
  "    if (n == 0) return 1;",
  "    if (memo.count(n)) return memo[n];",
  "    return memo[n] = f(n / 2) + f(n / 3);",
  "}",
];
function reachable(n: number): Set<number> {
  const seen = new Set([n]);
  const q = [n];
  while (q.length) {
    const v = q.pop()!;
    if (v === 0) continue;
    [Math.floor(v / 2), Math.floor(v / 3)].forEach((w) => {
      if (!seen.has(w)) { seen.add(w); q.push(w); }
    });
  }
  return seen;
}
function reachableBigCount(str: string): number {
  const Z = BigInt(0);
  const TWO = BigInt(2);
  const THREE = BigInt(3);
  const start = BigInt(str);
  const seen = new Set([start.toString()]);
  const q: bigint[] = [start];
  while (q.length) {
    const v = q.pop()!;
    if (v === Z) continue;
    [v / TWO, v / THREE].forEach((w) => {
      const key = w.toString();
      if (!seen.has(key)) { seen.add(key); q.push(w); }
    });
  }
  return seen.size;
}

function CompareSlide() {
  const [N, setN] = useState(120);
  const vis = useMemo(() => reachable(N), [N]);
  const huge = useMemo(() => reachableBigCount("1000000000000000000"), []);
  return (
    <Slide title="Top-down vs. bottom-up" lede="Both compute the same states. Choose by how the states are shaped.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1.3fr 1fr", gap: 24 }}>
        <div className="panel p-5 flex flex-col">
          <div className="tbl-row" style={{ fontWeight: 700, paddingTop: 0 }}>
            <span />
            <span>Top-down (memoization)</span>
            <span>Bottom-up (tabulation)</span>
          </div>
          {COMPARE_ROWS.map(([a, b, c]) => (
            <div key={a} className="tbl-row">
              <span className="muted">{a}</span>
              <span>{b}</span>
              <span>{c}</span>
            </div>
          ))}
          <p className="mt-4" style={{ fontSize: 15.5, lineHeight: 1.5 }}>
            Rule of thumb: write top-down when states are sparse or hard to order. Write bottom-up when the table is dense and n is large.
          </p>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div style={{ fontWeight: 700, fontSize: 17 }}>When states are sparse, top-down wins</div>
          <CodeBlock lines={SPARSE_CODE} size={12.5} />
          <div className="flex items-center gap-3">
            <span className="muted mono" style={{ fontSize: 14 }}>n</span>
            <input type="range" min={20} max={200} value={N} onChange={(e) => setN(Number(e.target.value))} className="flex-1" aria-label="n" />
            <span className="mono" style={{ width: 36, textAlign: "right", fontWeight: 700 }}>{N}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(25, 12px)", gap: 5 }} aria-label="States 0 to n; highlighted ones are visited">
            {Array.from({ length: N + 1 }, (_, i) => (
              <span key={i} className={`dot ${i === N ? "root" : vis.has(i) ? "on" : ""}`} title={`state ${i}`} />
            ))}
          </div>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Stat label="Top-down visits" value={vis.size} tone="acc" size={22} />
            <Stat label="Bottom-up fills" value={N + 1} size={22} />
          </div>
          <p className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
            For n = 10¹⁸ (AtCoder ABC275 D) top-down visits {huge.toLocaleString("en-US")} states. A table would need 10¹⁸ entries, about 8 exabytes.
          </p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   Coin change helpers
   ========================================================================== */
function minCoinsTable(coins: number[], x: number): { dp: number[]; par: number[] } {
  const dp = Array(x + 1).fill(Infinity) as number[];
  const par = Array(x + 1).fill(-1) as number[];
  dp[0] = 0;
  for (let i = 1; i <= x; i++) {
    coins.forEach((c) => {
      if (c <= i && dp[i - c] + 1 < dp[i]) { dp[i] = dp[i - c] + 1; par[i] = c; }
    });
  }
  return { dp, par };
}
function optimalCoins(coins: number[], x: number): { picks: number[]; ok: boolean } {
  const { dp, par } = minCoinsTable(coins, x);
  if (dp[x] === Infinity) return { picks: [], ok: false };
  const picks: number[] = [];
  let i = x;
  while (i > 0) { picks.push(par[i]); i -= par[i]; }
  picks.sort((a, b) => b - a);
  return { picks, ok: true };
}
function greedyCoins(coins: number[], x: number): { picks: number[]; ok: boolean } {
  const sorted = coins.slice().sort((a, b) => b - a);
  const picks: number[] = [];
  let rem = x;
  while (rem > 0) {
    const c = sorted.find((v) => v <= rem);
    if (c === undefined) break;
    picks.push(c);
    rem -= c;
  }
  return { picks, ok: rem === 0 };
}

/* ============================================================================
   4.1 Coin change: the problem and why greedy fails
   ========================================================================== */
const GREEDY_PRESETS = [
  { value: "a", label: "{1, 3, 4}, x = 6", coins: [1, 3, 4], x: 6 },
  { value: "b", label: "{1, 5, 7}, x = 11", coins: [1, 5, 7], x: 11 },
  { value: "c", label: "{1, 5, 6, 9}, x = 11", coins: [1, 5, 6, 9], x: 11 },
];

function CoinRow({ title, res, tone }: CoinRow2Props) {
  const sum = res.picks.reduce((a, b) => a + b, 0);
  return (
    <div>
      <div className="flex justify-between" style={{ fontSize: 15.5 }}>
        <span style={{ fontWeight: 700 }}>{title}</span>
        <span className="mono">{res.ok ? `${res.picks.length} coin${res.picks.length === 1 ? "" : "s"}` : "stuck"}</span>
      </div>
      <div className="flex mt-2" style={{ gap: 3, height: 42 }}>
        {res.picks.map((c, j) => (
          <div key={j} className={`coinseg ${tone}`} style={{ flexGrow: c, flexBasis: 0 }}>{c}</div>
        ))}
      </div>
      <div className="mono muted mt-1" style={{ fontSize: 13.5 }}>{`${res.picks.join(" + ")} = ${sum}`}</div>
    </div>
  );
}

function CoinProblemSlide() {
  const [pk, setPk] = useState("a");
  const [reveal, setReveal] = useState(false);
  useEffect(() => { setReveal(false); }, [pk]);
  const p = GREEDY_PRESETS.find((q) => q.value === pk)!;
  const g = greedyCoins(p.coins, p.x);
  const o = optimalCoins(p.coins, p.x);
  return (
    <Slide title="Coin change: the problem" lede="The classic first DP problem, and a reminder that greedy is not a proof.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 1fr", gap: 28 }}>
        <div className="panel p-6 flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <span style={{ fontWeight: 700, fontSize: 22 }}>Minimizing Coins</span>
            <a className="link flex items-center gap-1" href="https://cses.fi/problemset/task/1634" target="_blank" rel="noreferrer" style={{ fontSize: 14.5 }}>
              CSES 1634 <ExternalLink size={13} />
            </a>
          </div>
          <p style={{ fontSize: 17.5, lineHeight: 1.6 }}>
            You have n coin values c₁, …, cₙ and an unlimited supply of each. Find the minimum number of coins whose values add up to exactly x. If that is impossible, print −1.
          </p>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <div className="muted" style={{ fontSize: 13.5 }}>Input</div>
              <pre className="mono sample">{"5 32\n1 6 10 15 21"}</pre>
            </div>
            <div>
              <div className="muted" style={{ fontSize: 13.5 }}>Output</div>
              <pre className="mono sample">{"3"}</pre>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.5 }}>1 ≤ n ≤ 100, 1 ≤ x ≤ 10⁶, 1 ≤ cᵢ ≤ 10⁶. In the sample, 32 = 21 + 10 + 1.</p>
          <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.5 }}>With x up to 10⁶, trying every combination is out. We need one number per sum.</p>
        </div>
        <div className="panel p-6 flex flex-col gap-4">
          <div style={{ fontWeight: 700, fontSize: 19 }}>Does greedy work?</div>
          <Seg options={GREEDY_PRESETS.map((q) => ({ value: q.value, label: q.label }))} value={pk} onChange={setPk} label="Example" />
          <p className="muted" style={{ fontSize: 15.5 }}>Greedy rule: always take the largest coin that still fits.</p>
          <CoinRow title="Greedy" res={g} tone="acc" />
          {reveal ? (
            <CoinRow title="Optimal" res={o} tone="good" />
          ) : (
            <div>
              <button type="button" className="btn on" onClick={() => setReveal(true)}>Show the optimal answer</button>
            </div>
          )}
          <Note>
            {reveal
              ? `Greedy uses ${g.picks.length} coins, the optimum is ${o.picks.length}. Grabbing the largest coin can block the best combination, so we must consider every possible last coin.`
              : "Ask the room first: is greedy's answer optimal here?"}
          </Note>
          <p className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>Greedy is correct for canonical systems such as {"{1, 5, 10, 25}"}. Contest tests are built to break it.</p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.2 State and recurrence
   ========================================================================== */
function RecurrenceSlide() {
  const coins = [1, 3, 4];
  const X = 10;
  const dp = useMemo(() => minCoinsTable([1, 3, 4], 10).dp, []);
  const [sel, setSel] = useState(7);
  const cands = coins.map((c) => (c <= sel ? { c, from: sel - c, val: dp[sel - c] + 1 } : { c, skip: true as const }));
  const valid = cands.filter((q): q is { c: number; from: number; val: number } => !("skip" in q));
  const best = valid.length ? Math.min(...valid.map((q) => q.val)) : 0;
  const bestFrom = new Set(valid.filter((q) => q.val === best).map((q) => q.from));
  const otherFrom = new Set(valid.filter((q) => q.val !== best).map((q) => q.from));
  const arcs: ArrayArc[] = valid.map((q) => ({ from: q.from, to: sel, kind: q.val === best ? "good" : "acc", label: `+${q.c}` }));
  const cls = (i: number) => (i === sel ? "cur" : bestFrom.has(i) ? "good" : otherFrom.has(i) ? "read" : "filled");
  return (
    <Slide title="State and recurrence" lede="Fix the last coin. Whatever remains must itself be solved optimally.">
      <div className="grid h-full" style={{ gridTemplateColumns: "470px 1fr", gap: 28 }}>
        <div className="panel p-6 flex flex-col gap-5">
          <div>
            <div className="muted" style={{ fontSize: 14 }}>State</div>
            <div className="mono mt-1" style={{ fontSize: 16.5 }}>dp[i] = fewest coins with sum exactly i</div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 14 }}>Transition</div>
            <div className="flex items-center gap-3 mono mt-2" style={{ fontSize: 22 }}>
              <span>dp[i] =</span>
              <span className="flex flex-col items-center" style={{ lineHeight: 1.1 }}>
                <span>min</span>
                <span className="muted" style={{ fontSize: 12 }}>c ∈ coins, c ≤ i</span>
              </span>
              <span>dp[i − c] + 1</span>
            </div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 14 }}>Base case and answer</div>
            <div className="mono mt-1" style={{ fontSize: 16.5 }}>dp[0] = 0, answer dp[x]</div>
          </div>
          <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.55 }}>
            Why it's correct: if an optimal way to make i ends with coin c, the other coins make i − c. They must be an optimal way to make i − c, or we could swap in a better one. That is optimal substructure.
          </p>
        </div>
        <div className="panel p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>{"coins = {1, 3, 4}. Click any sum i."}</span>
            <span className="mono muted" style={{ fontSize: 14 }}>i = {sel}</span>
          </div>
          <ArraySVG values={dp.slice(0, X + 1).map(String)} cls={cls} arcs={arcs} cw={52} ch={46} top={82} onCell={setSel} />
          <div className="mono flex flex-col gap-2" style={{ fontSize: 16 }}>
            {sel === 0 ? (
              <div className="muted">dp[0] = 0 is the base case: zero coins make the sum 0.</div>
            ) : (
              cands.map((q) => ("skip" in q ? (
                <div key={q.c} className="muted">{`coin ${q.c}: larger than ${sel}, can't be the last coin`}</div>
              ) : (
                <div key={q.c} className={q.val === best ? "good" : "acc"} style={{ fontWeight: q.val === best ? 700 : 400 }}>
                  {`coin ${q.c}: dp[${q.from}] + 1 = ${dp[q.from]} + 1 = ${q.val}${q.val === best ? "   minimum" : ""}`}
                </div>
              )))
            )}
          </div>
          <Note>{sel === 0 ? "Pick a sum above 0 to see its candidates." : `dp[${sel}] = ${dp[sel]}. Each arrow is one choice of last coin; the green ones reach the minimum.`}</Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.3 Coin change: the recursive solution (top-down with memoization)
   ========================================================================== */
const COIN_REC = [
  "int go(int x) {",
  "    if (x == 0) return 0;            // base case",
  "    if (dp[x] != -1) return dp[x];   // already computed",
  "",
  "    int best = INF;",
  "    for (int coin : c)",
  "        if (coin <= x)             // can be the last coin",
  "            best = min(best, go(x - coin) + 1);",
  "",
  "    return dp[x] = best;           // save before returning",
  "}",
];
const COIN_REC_PRESETS = [
  { value: "a", label: "{1, 3, 4}, x = 6", coins: [1, 3, 4], x: 6 },
  { value: "b", label: "{1, 5, 7}, x = 8", coins: [1, 5, 7], x: 8 },
  { value: "c", label: "{2, 3}, x = 7", coins: [2, 3], x: 7 },
];

function simulateCoinRec(coins: number[], x: number): KnapTreeSim & { hits: number[] } {
  const nodes: TreeNode[] = [];
  const js: number[] = [];
  const steps: (KnapTreeStep & { hits: number })[] = [];
  const status: Record<number, string> = {};
  const vals: Record<number, number> = {};
  const memo: Record<number, number> = {};
  let calls = 0;
  let hits = 0;
  const g = (s: number) => `go(${s})`;
  const show = (v: number) => (v === Infinity ? "INF" : String(v));
  const snap = (line: number, active: number | null, note: string, extra?: Partial<KnapTreeStep>) =>
    steps.push({ line, active, note, status: { ...status }, vals: { ...vals }, visible: nodes.length, calls, hits, ...(extra || {}) });
  snap(-1, null, `coins = {${coins.join(", ")}}, x = ${x}. dp starts filled with −1, meaning "not computed". Press Play or ↓ to evaluate ${g(x)}.`);
  const call = (s: number, parent: number | null, depth: number): number => {
    const id = nodes.length;
    nodes.push({ id, n: s, parent, depth, children: [] });
    js.push(s);
    if (parent !== null) nodes[parent].children.push(id);
    calls += 1;
    status[id] = "active";
    if (s === 0) {
      vals[id] = 0;
      snap(1, id, "Call go(0): zero coins make the sum 0. Base case, return 0.");
      status[id] = "base";
      return 0;
    }
    if (memo[s] !== undefined) {
      hits += 1;
      vals[id] = memo[s];
      snap(2, id, `dp[${s}] = ${show(memo[s])} is already computed. Cache hit: return it without recursing.`);
      status[id] = "hit";
      return memo[s];
    }
    snap(2, id, `dp[${s}] = −1: not computed yet, so ${g(s)} has to do the work.`);
    snap(5, id, `Try every coin as the last coin.`);
    let best = Infinity;
    coins.forEach((c) => {
      if (c > s) {
        snap(6, id, `coin ${c} is larger than ${s}, so it can't be the last coin. Skip it.`);
        return;
      }
      snap(7, id, `coin ${c} fits. The rest is ${g(s - c)}, so call it and wait.`);
      status[id] = "waiting";
      const r = call(s - c, id, depth + 1);
      status[id] = "active";
      const cand = r + 1;
      const old = best;
      best = Math.min(best, cand);
      snap(7, id, r === Infinity
        ? `${g(s - c)} is INF: this coin leads nowhere. best stays ${show(old)}.`
        : `${g(s - c)} + 1 = ${cand}. best = min(${show(old)}, ${cand}) = ${best}.`);
    });
    memo[s] = best;
    if (best !== Infinity) vals[id] = best;
    snap(9, id, best === Infinity ? `No coin worked. Save dp[${s}] = INF and return it.` : `Save dp[${s}] = ${best}, then return it.`);
    status[id] = "done";
    return best;
  };
  const res = call(x, null, 0);
  const ans = res === Infinity ? "INF, so print −1" : String(res);
  snap(-1, null, `${g(x)} = ${ans}. It took ${calls} calls, and ${hits} of them were cache hits. Each sum is solved only once.`, { final: true });
  return { nodes, js, steps, result: res, hits: [] };
}

function CoinRecSlide() {
  const [pk, setPk] = useState("a");
  const p = COIN_REC_PRESETS.find((q) => q.value === pk)!;
  const sim = useMemo(() => simulateCoinRec(p.coins, p.x), [pk]);
  const layout = useMemo(() => layoutTree(sim.nodes), [sim]);
  const st = useStepper(sim.steps.length, `crec${pk}`);
  const s = sim.steps[st.i] as KnapTreeStep & { hits: number };
  const path = stackPath(sim.nodes, s.active);
  return (
    <Slide title="Coin change: top-down with memoization" lede="Try every coin as the last coin. Save each answer in dp before returning, so no sum is solved twice.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "520px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3 min-h-0">
            <CodeBlock title="minimizing_coins_memo.cpp" lines={COIN_REC} active={s.line} size={12.5} />
            <Note>{s.note}</Note>
            <div className="panel p-3 grid" style={{ gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <Stat label="Calls so far" value={s.calls} size={22} />
              <Stat label="Cache hits" value={s.hits} tone="good" size={22} />
              <Stat label="Stack depth" value={path.length} size={22} />
            </div>
          </div>
          <div className="panel p-4 flex flex-col">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>Recursion tree of go({p.x})</span>
              <Seg options={COIN_REC_PRESETS.map((q) => ({ value: q.value, label: q.label }))} value={pk} onChange={setPk} label="Example" />
            </div>
            <div className="flex-1 min-h-0 flex items-center">
              <TreeSVG
                nodes={sim.nodes}
                layout={layout}
                stateOf={(id) => treeStepState(s, id)}
                height={330}
                dx={52}
                dy={56}
                nw={52}
                label={(nd) => `go(${nd.n})`}
              />
            </div>
            <Legend items={[["active", "executing now"], ["waiting", "on the stack"], ["done", "returned"], ["hit", "cache hit"]]} />
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.4 Coin change tabulation, line-synced
   ========================================================================== */
const COIN_CODE = [
  "#include <bits/stdc++.h>",
  "using namespace std;",
  "",
  "int main() {",
  "    int n, x;  cin >> n >> x;          // n coins, target x",
  "    vector<int> c(n);",
  "    for (int &v : c) cin >> v;",
  "",
  "    const int INF = 1e9;               // \"unreachable\"",
  "    vector<int> dp(x + 1, INF);        // min coins for sum i",
  "    dp[0] = 0;                         // base case",
  "",
  "    for (int i = 1; i <= x; i++)",
  "        for (int coin : c)",
  "            if (coin <= i)",
  "                dp[i] = min(dp[i], dp[i - coin] + 1);",
  "",
  "    cout << (dp[x] == INF ? -1 : dp[x]) << '\\n';",
  "}",
];
const COIN_PRESETS = [
  { value: "a", label: "{1, 3, 4}, x = 6", coins: [1, 3, 4], x: 6 },
  { value: "b", label: "CSES sample {1, 5, 7}, x = 11", coins: [1, 5, 7], x: 11 },
  { value: "c", label: "{5, 7}, x = 9", coins: [5, 7], x: 9 },
];
const fmtInf = (v: number) => (v === Infinity ? "INF" : String(v));

function buildCoinSteps(coins: number[], x: number): CoinStep[] {
  const dp = Array(x + 1).fill(Infinity) as number[];
  const steps: CoinStep[] = [];
  const snap = (line: number, note: string, extra?: Partial<CoinStep>) => steps.push({ line, note, dp: dp.slice(), ...(extra || {}) });
  snap(-1, `coins = {${coins.join(", ")}}, x = ${x}. Press Play or ↓ to fill the table.`, { pre: true });
  snap(4, `Read n = ${coins.length} and x = ${x}, then the ${coins.length} coin values.`, { pre: true });
  snap(9, "Every dp[i] starts at INF = 1e9, meaning “no way found yet”.");
  dp[0] = 0;
  snap(10, "Base case: dp[0] = 0. Zero coins already make the sum 0.", { i: 0 });
  for (let i = 1; i <= x; i++) {
    snap(12, `Sum i = ${i}: try every coin as the last coin used.`, { i });
    coins.forEach((c) => {
      if (c > i) {
        snap(14, `coin = ${c} is larger than ${i}, so it can't be the last coin. Skip it.`, { i, coin: c, skipped: true, ctx: [12, 13] });
        return;
      }
      const old = dp[i];
      const prev = dp[i - c];
      const cand = prev + 1;
      const base: Partial<CoinStep> = { i, coin: c, read: i - c, old, cand, ctx: [12, 13, 14] };
      if (prev === Infinity) {
        snap(15, `dp[${i - c}] is INF: sum ${i - c} is unreachable, so coin ${c} can't help. dp[${i}] stays ${fmtInf(old)}.`, { ...base, improved: false });
      } else if (cand < old) {
        dp[i] = cand;
        snap(15, `dp[${i - c}] + 1 = ${cand} beats ${fmtInf(old)}. Update dp[${i}] = ${cand}.`, { ...base, improved: true });
      } else {
        snap(15, `dp[${i - c}] + 1 = ${cand} is not better than ${fmtInf(old)}. Keep dp[${i}] = ${fmtInf(old)}.`, { ...base, improved: false });
      }
    });
  }
  const out = dp[x] === Infinity ? -1 : dp[x];
  snap(17, out === -1 ? `dp[${x}] is still INF: no combination makes ${x}. Print −1.` : `dp[${x}] = ${out}. Print ${out}.`, { final: true, out });
  return steps;
}

function CoinTabSlide() {
  const [coins, setCoins] = useState([1, 3, 4]);
  const [x, setX] = useState(6);
  const [coinText, setCoinText] = useState("1 3 4");
  const [xText, setXText] = useState("6");
  const [err, setErr] = useState("");
  const steps = useMemo(() => buildCoinSteps(coins, x), [coins, x]);
  const st = useStepper(steps.length, `${coins.join(",")}|${x}`);
  const s = steps[st.i];
  const matched = COIN_PRESETS.find((p) => p.coins.join(",") === coins.join(",") && p.x === x);
  const choosePreset = (v: string) => {
    const p = COIN_PRESETS.find((q) => q.value === v)!;
    setCoins(p.coins);
    setX(p.x);
    setCoinText(p.coins.join(" "));
    setXText(String(p.x));
    setErr("");
  };
  const load = () => {
    const cs = coinText.split(/[\s,]+/).filter(Boolean).map(Number);
    const xv = Number(xText);
    const bad = !cs.length || cs.length > 6 || cs.some((v) => !Number.isInteger(v) || v < 1 || v > 50) || !Number.isInteger(xv) || xv < 1 || xv > 15;
    if (bad) {
      setErr("Enter 1 to 6 whole coin values from 1 to 50, and a target x from 1 to 15.");
      return;
    }
    setErr("");
    setCoins(Array.from(new Set(cs)));
    setX(xv);
  };
  const values = s.dp.map((v) => (s.pre ? "" : v === Infinity ? "∞" : String(v)));
  const cls = (k: number) => {
    if (s.pre) return "empty";
    if (s.final) return k === x ? (s.out === -1 ? "bad" : "good") : s.dp[k] === Infinity ? "empty" : "filled";
    if (s.read === k) return "read";
    if (s.i === k) return "cur";
    return s.dp[k] === Infinity ? "empty" : "filled";
  };
  const arcs: ArrayArc[] = s.read !== undefined ? [{ from: s.read, to: s.i!, kind: s.improved ? "good" : "acc", label: `+${s.coin}` }] : [];
  let readout = "";
  if (s.read !== undefined) readout = `dp[${s.i}] = min(${fmtInf(s.old!)}, dp[${s.read}] + 1) = min(${fmtInf(s.old!)}, ${fmtInf(s.cand!)})`;
  else if (s.skipped) readout = `coin ${s.coin} > ${s.i}: skipped`;
  else if (s.final) readout = `Output: ${s.out}`;
  return (
    <Slide title="Tabulation in C++" lede="Outer loop over sums, inner loop over coins, one min per pair. O(n · x) time.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "530px 1fr", gap: 24 }}>
          <CodeBlock title="minimizing_coins.cpp" lines={COIN_CODE} active={s.line} ctx={s.ctx || []} size={12.5} />
          <div className="flex flex-col gap-3 min-h-0">
            <Seg options={COIN_PRESETS.map((p) => ({ value: p.value, label: p.label }))} value={matched ? matched.value : ""} onChange={choosePreset} label="Example input" />
            <div className="flex items-center gap-2">
              <label className="muted" style={{ fontSize: 14 }} htmlFor="coin-input">Coins</label>
              <input id="coin-input" className="field mono" style={{ width: 150 }} value={coinText} onChange={(e) => setCoinText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") load(); }} />
              <label className="muted" style={{ fontSize: 14 }} htmlFor="x-input">x</label>
              <input id="x-input" className="field mono" style={{ width: 64 }} value={xText} onChange={(e) => setXText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") load(); }} />
              <button type="button" className="btn" onClick={load}>Load input</button>
            </div>
            {err ? <div className="bad" style={{ fontSize: 14 }}>{err}</div> : null}
            <div className="panel p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className="muted" style={{ fontSize: 14, width: 48 }}>coins</span>
                {coins.map((c) => (
                  <span key={c} className={`chip mono ${s.coin === c ? (s.skipped ? "cur skip" : "cur") : ""}`}>{c}</span>
                ))}
                <span className="mono ml-auto" style={{ fontSize: 15 }}>i = {s.i === undefined ? "–" : s.i}</span>
              </div>
              <ArraySVG values={values} cls={cls} arcs={arcs} cw={x > 11 ? 34 : 40} ch={40} gap={5} top={56} />
              <div className="mono" style={{ fontSize: 14.5, minHeight: 22 }}>{readout}</div>
            </div>
            <Note>{s.note}</Note>
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.5 Unreachable sums and choosing INF
   ========================================================================== */
const INF_MODES = [
  { value: "1e9", label: "INF = 1e9" },
  { value: "x1", label: "INF = x + 1" },
  { value: "max", label: "INF = INT_MAX" },
];
const UNREACH_PRESETS = [
  { value: "57", label: "{5, 7}", coins: [5, 7] },
  { value: "46", label: "{4, 6}", coins: [4, 6] },
  { value: "35", label: "{3, 5}", coins: [3, 5] },
];
const INF_EXPLAIN: Record<string, string> = {
  "1e9": "1e9 + 1 still fits in an int, so the + 1 never overflows. Any sum still at INF after the loops is unreachable, and we print −1.",
  x1: "Every coin is at least 1, so no answer needs more than x coins. x + 1 already means impossible and can't overflow. Test it with dp[x] > x.",
  max: "INT_MAX + 1 is signed overflow: undefined behavior, and on real hardware it wraps to −2³¹. min() picks the garbage and it spreads, even into reachable sums. Use a smaller INF, or guard with if (dp[i − coin] != INF).",
};

function coinDP(coins: number[], x: number, mode: string): { dp: number[]; out: number } {
  const INT_MAX = 2147483647;
  const INF = mode === "1e9" ? 1e9 : mode === "x1" ? x + 1 : INT_MAX;
  const dp = Array(x + 1).fill(INF) as number[];
  dp[0] = 0;
  for (let i = 1; i <= x; i++) {
    coins.forEach((c) => {
      if (c <= i) {
        const cand = mode === "max" ? (dp[i - c] + 1) | 0 : dp[i - c] + 1;
        dp[i] = Math.min(dp[i], cand);
      }
    });
  }
  const unreachable = mode === "x1" ? dp[x] > x : dp[x] === INF;
  return { dp, out: unreachable ? -1 : dp[x] };
}

function UnreachableSlide() {
  const [pk, setPk] = useState("57");
  const [mode, setMode] = useState("1e9");
  const [x, setX] = useState(13);
  const coins = UNREACH_PRESETS.find((p) => p.value === pk)!.coins;
  const run = useMemo(() => coinDP(coins, x, mode), [pk, x, mode]);
  const truth = useMemo(() => coinDP(coins, x, "1e9"), [pk, x]);
  const ok = run.out === truth.out;
  const show = (v: number) => {
    if (mode === "max") {
      if (v === 2147483647) return "∞";
      if (v < 0) return "−2³¹";
      return String(v);
    }
    if (mode === "x1") return v > x ? "∞" : String(v);
    return v >= 1e9 ? "∞" : String(v);
  };
  const cls = (i: number) => {
    if (i === x) return "cur";
    if (mode === "max" && run.dp[i] < 0) return "bad";
    return show(run.dp[i]) === "∞" ? "empty" : "filled";
  };
  const infLine =
    mode === "1e9" ? "const int INF = 1e9;         // far above any real answer"
      : mode === "x1" ? "const int INF = x + 1;       // no answer needs more than x coins"
        : "const int INF = INT_MAX;     // looks safe. It isn't.";
  const check = mode === "x1" ? "dp[x] > x" : "dp[x] == INF";
  const lines = [
    infLine,
    "vector<int> dp(x + 1, INF);",
    "dp[0] = 0;",
    "for (int i = 1; i <= x; i++)",
    "    for (int coin : c)",
    "        if (coin <= i)",
    "            dp[i] = min(dp[i], dp[i - coin] + 1);",
    "",
    `cout << (${check} ? -1 : dp[x]) << '\\n';`,
  ];
  const unreachableCount = truth.dp.filter((v) => v >= 1e9).length;
  return (
    <Slide title="Unreachable sums and choosing INF" lede="Sums that no combination can reach stay at INF. Choose that INF carefully.">
      <div className="flex flex-col h-full gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2"><span className="muted" style={{ fontSize: 14 }}>Coins</span><Seg options={UNREACH_PRESETS.map((p) => ({ value: p.value, label: p.label }))} value={pk} onChange={setPk} label="Coins" /></div>
          <div className="flex items-center gap-2"><span className="muted" style={{ fontSize: 14 }}>Sentinel</span><Seg options={INF_MODES.map((m) => ({ value: m.value, label: m.label }))} value={mode} onChange={setMode} label="INF choice" /></div>
          <div className="flex items-center gap-2 flex-1">
            <span className="muted mono" style={{ fontSize: 14 }}>x</span>
            <input type="range" min={1} max={20} value={x} onChange={(e) => setX(Number(e.target.value))} className="flex-1" aria-label="Target x" />
            <span className="mono" style={{ width: 28, textAlign: "right", fontWeight: 700 }}>{x}</span>
          </div>
        </div>
        <div className="panel px-4 pt-3 pb-2">
          <ArraySVG values={run.dp.map(show)} cls={cls} cw={50} ch={44} gap={6} top={8} maxWidth={1150} />
          <div className="muted mt-1" style={{ fontSize: 13.5 }}>
            {`dp[0..${x}] after both loops. ${unreachableCount} of these sums are unreachable with coins {${coins.join(", ")}}.`}
            {mode === "max" ? " Red cells hold wrapped garbage near −2³¹." : ""}
          </div>
        </div>
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "620px 1fr", gap: 24 }}>
          <CodeBlock title="sentinel.cpp" lines={lines} active={0} bad={mode === "max" ? [6] : []} ctx={[8]} size={13.5} />
          <div className="panel p-5 flex flex-col gap-3">
            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <Stat label="Correct answer" value={minus(truth.out)} />
              <Stat label="Program prints" value={minus(run.out)} tone={ok ? "" : "bad"} />
            </div>
            <div><span className={`verdict ${ok ? "good" : "bad"}`}>{ok ? "Accepted" : "Wrong Answer"}</span></div>
            <p className="muted" style={{ fontSize: 15, lineHeight: 1.5 }}>{INF_EXPLAIN[mode]}</p>
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   Knapsack helpers: 2D table, greedy baseline, and a 2D version of ArraySVG
   ========================================================================== */
function knapTable(items: KnapItem[], x: number): number[][] {
  const dp: number[][] = [Array(x + 1).fill(0) as number[]];
  items.forEach((it, k) => {
    const prev = dp[k];
    dp.push(prev.map((skip, j) => (it.w <= j ? Math.max(skip, prev[j - it.w] + it.v) : skip)));
  });
  return dp;
}
function knapPicks(items: KnapItem[], x: number): number[] {
  const dp = knapTable(items, x);
  const picks: number[] = [];
  let j = x;
  for (let i = items.length; i >= 1; i--) {
    if (dp[i][j] !== dp[i - 1][j]) { picks.push(i - 1); j -= items[i - 1].w; }
  }
  return picks.reverse();
}
const ratioOrder = (items: KnapItem[]): number[] =>
  items.map((_, k) => k).sort((a, b) => items[b].v / items[b].w - items[a].v / items[a].w);
function greedyKnap(items: KnapItem[], x: number): number[] {
  let rem = x;
  const picks: number[] = [];
  ratioOrder(items).forEach((k) => {
    if (items[k].w <= rem) { picks.push(k); rem -= items[k].w; }
  });
  return picks;
}
const knapRowLabels = (items: KnapItem[]) => ["0 · none", ...items.map((it, k) => `${k + 1} · w${it.w} v${it.v}`)];

function GridSVG({ rows, cls = () => "", arcs = [], rowLabels = [], rowCls = () => "", cw = 40, ch = 30, gap = 5, rgap = 14, lw = 0, onCell, maxWidth }: GridSVGProps) {
  const uid = useMemo(() => "g" + Math.random().toString(36).slice(2, 9), []);
  const R = rows.length;
  const C = R ? rows[0].length : 0;
  const TH = 18;
  const W = lw + C * cw + Math.max(C - 1, 0) * gap + 4;
  const H = TH + R * ch + Math.max(R - 1, 0) * rgap + 2;
  const cx = (c: number) => lw + 2 + c * (cw + gap) + cw / 2;
  const top = (r: number) => TH + r * (ch + rgap);
  const byTo: Record<string, number> = {};
  arcs.forEach((a) => { const k = `${a.tr},${a.tc}`; byTo[k] = (byTo[k] || 0) + 1; });
  const seen: Record<string, number> = {};
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", maxWidth: maxWidth || W, margin: "0 auto" }} role="img" aria-label="DP table">
      <defs>
        {["acc", "good", "mut", "bad"].map((k) => (
          <marker key={k} id={`${uid}-${k}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className={`mk-${k}`} />
          </marker>
        ))}
      </defs>
      {lw ? <text className="axis" x={lw - 8} y={12} textAnchor="end">j</text> : null}
      {Array.from({ length: C }, (_, c) => (
        <text key={`h${c}`} className="axis" x={cx(c)} y={12} textAnchor="middle">{c}</text>
      ))}
      {rowLabels.map((l, r) => (
        <text key={`l${r}`} className={`axis ${rowCls(r)}`} x={lw - 8} y={top(r) + ch / 2 + 4} textAnchor="end">{l}</text>
      ))}
      {rows.map((row, r) => row.map((v, c) => (
        <g key={`${r}-${c}`} className={`ac ${cls(r, c)}`} onClick={onCell ? () => onCell(r, c) : undefined} style={{ cursor: onCell ? "pointer" : "default" }}>
          <rect x={cx(c) - cw / 2} y={top(r)} width={cw} height={ch} rx="5" />
          <text className="v" x={cx(c)} y={top(r) + ch / 2 + 5} textAnchor="middle">{v}</text>
        </g>
      )))}
      {arcs.map((a, k) => {
        const kind = a.kind || "acc";
        const key = `${a.tr},${a.tc}`;
        const m = byTo[key];
        seen[key] = (seen[key] || 0) + 1;
        const off = (seen[key] - 1 - (m - 1) / 2) * Math.min(12, cw / (m + 1));
        const x1 = cx(a.fc);
        const y1 = top(a.fr) + ch + 1;
        const x2 = cx(a.tc) + off;
        const y2 = top(a.tr) - 1;
        return (
          <g key={`arc${k}`}>
            <path d={`M ${x1} ${y1} L ${x2} ${y2}`} className={`arc ${kind}`} markerEnd={`url(#${uid}-${kind})`} />
            {a.label ? (
              <text className={`arclbl ${kind}`} x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 4} textAnchor="middle">{a.label}</text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/* ============================================================================
   5.1 0/1 knapsack: the problem and why greedy fails
   ========================================================================== */
const CSES_BOOKS: KnapItem[] = [{ w: 4, v: 5 }, { w: 8, v: 12 }, { w: 5, v: 8 }, { w: 3, v: 1 }];
const KNAP_GREEDY_PRESETS = [
  { value: "a", label: "x = 7", items: [{ w: 3, v: 4 }, { w: 4, v: 5 }, { w: 5, v: 7 }], x: 7 },
  { value: "b", label: "x = 10", items: [{ w: 6, v: 30 }, { w: 5, v: 20 }, { w: 5, v: 20 }], x: 10 },
  { value: "c", label: "x = 10, 4 items", items: CSES_BOOKS, x: 10 },
];

function KnapRow({ title, items, picks, x, tone }: { title: string; items: KnapItem[]; picks: number[]; x: number; tone: string }) {
  const used = picks.reduce((a, k) => a + items[k].w, 0);
  const value = picks.reduce((a, k) => a + items[k].v, 0);
  return (
    <div>
      <div className="flex justify-between" style={{ fontSize: 15.5 }}>
        <span style={{ fontWeight: 700 }}>{title}</span>
        <span className="mono">value {value}</span>
      </div>
      <div className="flex mt-2" style={{ gap: 3, height: 42 }}>
        {picks.map((k) => (
          <div key={k} className={`coinseg ${tone}`} style={{ flexGrow: items[k].w, flexBasis: 0, fontSize: 13.5 }}>{`w${items[k].w} v${items[k].v}`}</div>
        ))}
        {used < x ? (
          <div className="coinseg faint" style={{ flexGrow: x - used, flexBasis: 0, border: "1.5px dashed var(--rule)", fontSize: 13, fontWeight: 400 }}>{x - used} free</div>
        ) : null}
      </div>
      <div className="mono muted mt-1" style={{ fontSize: 13.5 }}>
        {`weight ${picks.map((k) => items[k].w).join(" + ")} = ${used} of ${x}, value ${picks.map((k) => items[k].v).join(" + ")} = ${value}`}
      </div>
    </div>
  );
}

function KnapProblemSlide() {
  const [pk, setPk] = useState("a");
  const [reveal, setReveal] = useState(false);
  useEffect(() => { setReveal(false); }, [pk]);
  const p = KNAP_GREEDY_PRESETS.find((q) => q.value === pk)!;
  const g = greedyKnap(p.items, p.x);
  const o = knapPicks(p.items, p.x);
  const gv = g.reduce((a, k) => a + p.items[k].v, 0);
  const ov = o.reduce((a, k) => a + p.items[k].v, 0);
  const order = ratioOrder(p.items).map((k) => `w${p.items[k].w} v${p.items[k].v} (${(p.items[k].v / p.items[k].w).toFixed(2)})`).join(", ");
  let note = "Ask the room first: is greedy's answer optimal here?";
  if (reveal) {
    note = gv < ov
      ? `Greedy gets ${gv}, the optimum is ${ov}. The best-ratio item leaves space nothing else fits. We must try both choices for every item.`
      : `Here greedy happens to find ${ov}, the optimum. One lucky example proves nothing: the other two break it.`;
  }
  return (
    <Slide title="The 0/1 knapsack problem" lede="Coin change with two twists: we maximize a value, and every item can be used at most once.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 1fr", gap: 28 }}>
        <div className="panel p-6 flex flex-col gap-4">
          <span style={{ fontWeight: 700, fontSize: 22 }}>The classic statement</span>
          <p style={{ fontSize: 17.5, lineHeight: 1.6 }}>
            There are n items. Item i has weight wᵢ and value vᵢ. Choose a subset whose total weight is at most x, the capacity of the knapsack (often called W), and whose total value is as large as possible.
          </p>
          <p style={{ fontSize: 17.5, lineHeight: 1.6 }}>
            Each item is taken whole, either 0 or 1 times. That is where the name comes from.
          </p>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <div className="muted" style={{ fontSize: 13.5 }}>Items (w, v), capacity x</div>
              <pre className="mono sample">{"(3, 4)  (4, 5)  (5, 7)\nx = 7"}</pre>
            </div>
            <div>
              <div className="muted" style={{ fontSize: 13.5 }}>Best value</div>
              <pre className="mono sample">{"9\nitems 1 + 2, weight 7"}</pre>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.5 }}>Brute force tries all 2ⁿ subsets. Fine for n = 20, hopeless for n = 100.</p>
          <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.5 }}>Greedy by ratio is optimal for the fractional knapsack, where you may take part of an item. The 0/1 rule is what breaks it.</p>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div style={{ fontWeight: 700, fontSize: 19 }}>Does greedy work?</div>
          <Seg options={KNAP_GREEDY_PRESETS.map((q) => ({ value: q.value, label: q.label }))} value={pk} onChange={setPk} label="Example" />
          <p className="muted" style={{ fontSize: 15.5 }}>
            Greedy: best value per weight first. <span className="mono ink" style={{ fontSize: 13.5 }}>{order}</span>
          </p>
          <KnapRow title="Greedy" items={p.items} picks={g} x={p.x} tone="acc" />
          {reveal ? (
            <KnapRow title="Optimal" items={p.items} picks={o} x={p.x} tone="good" />
          ) : (
            <div>
              <button type="button" className="btn on" onClick={() => setReveal(true)}>Show the optimal answer</button>
            </div>
          )}
          <Note>{note}</Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   5.2 The recursive solution of the classic knapsack
   ========================================================================== */
const KNAP_ITEMS: KnapItem[] = [{ w: 3, v: 4 }, { w: 4, v: 5 }, { w: 5, v: 7 }];
const KNAP_REC = [
  "// go(i, cap): best value, items 1..i, capacity cap",
  "int go(int i, int cap) {",
  "    if (i == 0) return 0;                // no items left",
  "    int best = go(i - 1, cap);           // skip item i",
  "    if (w[i] <= cap)                     // fits? take it",
  "        best = max(best, go(i - 1, cap - w[i]) + v[i]);",
  "    return best;",
  "}",
];
const KNAP_REC_PRESETS = [
  { value: "a", label: "3 items, x = 7", items: KNAP_ITEMS, x: 7 },
  { value: "b", label: "4 items, x = 4", items: [{ w: 2, v: 3 }, { w: 1, v: 2 }, { w: 1, v: 4 }, { w: 1, v: 2 }], x: 4 },
];

function simulateKnapRec(items: KnapItem[], x: number): KnapTreeSim {
  const nodes: TreeNode[] = [];
  const js: number[] = [];
  const steps: KnapTreeStep[] = [];
  const status: Record<number, string> = {};
  const vals: Record<number, number> = {};
  let calls = 0;
  const f = (i: number, j: number) => `go(${i}, ${j})`;
  const snap = (line: number, active: number | null, note: string, extra?: Partial<KnapTreeStep>) =>
    steps.push({ line, active, note, status: { ...status }, vals: { ...vals }, visible: nodes.length, calls, ...(extra || {}) });
  snap(-1, null, `Items (w, v): ${items.map((it) => `(${it.w}, ${it.v})`).join(" ")}, capacity ${x}. Press Play or ↓ to evaluate ${f(items.length, x)}.`);
  const call = (i: number, j: number, parent: number | null, depth: number): number => {
    const id = nodes.length;
    nodes.push({ id, n: i, parent, depth, children: [] });
    js.push(j);
    if (parent !== null) nodes[parent].children.push(id);
    calls += 1;
    status[id] = "active";
    if (i === 0) {
      vals[id] = 0;
      snap(2, id, `Call ${f(0, j)}: no items left, so the best value is 0.`);
      status[id] = "base";
      return 0;
    }
    snap(3, id, `Call ${f(i, j)}. First option: skip item ${i}, so call ${f(i - 1, j)} and wait.`);
    status[id] = "waiting";
    const a = call(i - 1, j, id, depth + 1);
    status[id] = "active";
    const { w, v } = items[i - 1];
    let best = a;
    if (w > j) {
      snap(4, id, `Skipping gives ${a}. Item ${i} weighs ${w} > ${j}, so taking it is not an option.`);
    } else {
      snap(4, id, `Skipping gives ${a}. Item ${i} weighs ${w} ≤ ${j}: also try taking it, with ${f(i - 1, j - w)}.`);
      status[id] = "waiting";
      const b = call(i - 1, j - w, id, depth + 1);
      status[id] = "active";
      best = Math.max(a, b + v);
      snap(5, id, `Taking gives ${b} + ${v} = ${b + v}. best = max(${a}, ${b + v}) = ${best}.`);
    }
    vals[id] = best;
    snap(6, id, `Return ${best} from ${f(i, j)}.`);
    status[id] = "done";
    return best;
  };
  const res = call(items.length, x, null, 0);
  const seen = new Set<string>();
  let repeats = 0;
  nodes.forEach((nd) => {
    const key = `${nd.n},${js[nd.id]}`;
    if (seen.has(key) && nd.n > 0) { status[nd.id] = "dup"; repeats += 1; }
    seen.add(key);
  });
  snap(-1, null, repeats
    ? `${f(items.length, x)} = ${res}: ${calls} calls for only ${seen.size} distinct states (i, j). Each red node solves a state a second time, subtree and all.`
    : `${f(items.length, x)} = ${res} in ${calls} calls. No state repeats here, but every item can double the calls: up to 2ⁿ in the worst case.`,
  { final: true });
  return { nodes, js, steps, result: res };
}

function KnapRecursionSlide() {
  const [pk, setPk] = useState("a");
  const p = KNAP_REC_PRESETS.find((q) => q.value === pk)!;
  const sim = useMemo(() => simulateKnapRec(p.items, p.x), [pk]);
  const layout = useMemo(() => layoutTree(sim.nodes), [sim]);
  const st = useStepper(sim.steps.length, `krec${pk}`);
  const s = sim.steps[st.i];
  const path = stackPath(sim.nodes, s.active);
  const distinct = new Set(sim.nodes.slice(0, s.visible).map((nd) => `${nd.n},${sim.js[nd.id]}`)).size;
  return (
    <Slide title="The recursive solution" lede="Look at the last item: either skip it or take it. Both choices leave a smaller knapsack problem.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "520px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="knapsack_rec.cpp" lines={KNAP_REC} active={s.line} size={14} />
            <Note>{s.note}</Note>
            <div className="panel p-4 grid" style={{ gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <Stat label="Calls so far" value={s.calls} />
              <Stat label="Distinct states" value={distinct} tone="acc" />
              <Stat label="Stack depth" value={path.length} />
            </div>
          </div>
          <div className="panel p-4 flex flex-col">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>Recursion tree of go({p.items.length}, {p.x})</span>
              <Seg options={KNAP_REC_PRESETS.map((q) => ({ value: q.value, label: q.label }))} value={pk} onChange={setPk} label="Items (w, v)" />
            </div>
            <div className="flex-1 min-h-0 flex items-center">
              <TreeSVG
                nodes={sim.nodes}
                layout={layout}
                stateOf={(id) => treeStepState(s, id)}
                height={330}
                dx={52}
                dy={56}
                nw={58}
                label={(nd) => `go(${nd.n},${sim.js[nd.id]})`}
              />
            </div>
            <Legend items={[["active", "executing now"], ["waiting", "on the stack"], ["done", "returned"], ["dup", "repeated state"]]} />
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   5.3 Knapsack state and recurrence
   ========================================================================== */
function KnapRecurrenceSlide() {
  const X = 7;
  const dp = useMemo(() => knapTable(KNAP_ITEMS, X), []);
  const [sel, setSel] = useState<[number, number]>([2, 7]);
  const [r, c] = sel;
  const it = KNAP_ITEMS[r - 1];
  const skip = dp[r - 1][c];
  const canTake = it.w <= c;
  const take = canTake ? dp[r - 1][c - it.w] + it.v : -1;
  const best = dp[r][c];
  const arcs: GridArc[] = [{ fr: r - 1, fc: c, tr: r, tc: c, kind: skip === best ? "good" : "acc" }];
  if (canTake) arcs.push({ fr: r - 1, fc: c - it.w, tr: r, tc: c, kind: take === best ? "good" : "acc", label: `+${it.v}` });
  const cls = (rr: number, cc: number) => {
    if (rr === r && cc === c) return "cur";
    if (rr === r - 1 && cc === c) return skip === best ? "good" : "read";
    if (canTake && rr === r - 1 && cc === c - it.w) return take === best ? "good" : "read";
    return "filled";
  };
  return (
    <Slide title="Knapsack: state and recurrence" lede="Look at the last item. Either it stays out, or it goes in exactly once.">
      <div className="grid h-full" style={{ gridTemplateColumns: "470px 1fr", gap: 28 }}>
        <div className="panel p-6 flex flex-col gap-5">
          <div>
            <div className="muted" style={{ fontSize: 14 }}>State</div>
            <div className="mono mt-1" style={{ fontSize: 16 }}>dp[i][j] = best value using items 1..i with total weight ≤ j</div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 14 }}>Transition</div>
            <div className="mono mt-2" style={{ fontSize: 16, lineHeight: 1.7 }}>
              <div>dp[i][j] = max( dp[i − 1][j],</div>
              <div style={{ paddingLeft: "15ch" }}>dp[i − 1][j − wᵢ] + vᵢ )</div>
            </div>
            <div className="muted mt-1" style={{ fontSize: 14 }}>skip item i, or take it (only if wᵢ ≤ j)</div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 14 }}>Base case and answer</div>
            <div className="mono mt-1" style={{ fontSize: 16 }}>dp[0][j] = 0, answer dp[n][x]</div>
          </div>
          <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.55 }}>
            In coin change, dp[i − c] came from the same table, so a coin could be used again. Here both options read row i − 1, where item i isn't allowed yet. That is what stops it from being used twice.
          </p>
        </div>
        <div className="panel p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Items (w, v) = (3, 4), (4, 5), (5, 7), x = 7. Click a cell.</span>
            <span className="mono muted" style={{ fontSize: 14 }}>i = {r}, j = {c}</span>
          </div>
          <GridSVG
            rows={dp.map((row) => row.map(String))}
            cls={cls}
            arcs={arcs}
            rowLabels={knapRowLabels(KNAP_ITEMS)}
            rowCls={(rr) => (rr === r ? "on" : "")}
            cw={46}
            ch={36}
            rgap={18}
            lw={84}
            onCell={(rr, cc) => { if (rr >= 1) setSel([rr, cc]); }}
          />
          <div className="mono flex flex-col gap-2" style={{ fontSize: 15.5 }}>
            <div className={skip === best ? "good" : "acc"} style={{ fontWeight: skip === best ? 700 : 400 }}>
              {`skip item ${r}: dp[${r - 1}][${c}] = ${skip}${skip === best ? "   maximum" : ""}`}
            </div>
            {canTake ? (
              <div className={take === best ? "good" : "acc"} style={{ fontWeight: take === best ? 700 : 400 }}>
                {`take item ${r}: dp[${r - 1}][${c - it.w}] + ${it.v} = ${dp[r - 1][c - it.w]} + ${it.v} = ${take}${take === best ? "   maximum" : ""}`}
              </div>
            ) : (
              <div className="muted">{`take item ${r}: weight ${it.w} > ${c}, it doesn't fit`}</div>
            )}
          </div>
          <Note>{`dp[${r}][${c}] = ${best}. Both arrows start in row ${r - 1}: item ${r} is either left out or used exactly once. Weight ≤ j, not exactly j, so no INF is needed.`}</Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   5.4 Book Shop, top-down: recursion plus a memo, line-synced
   ========================================================================== */
const BOOK_MEMO_CODE = [
  "#include <bits/stdc++.h>",
  "using namespace std;",
  "int n, x;  vector<int> h, s;              // price, pages",
  "vector<vector<int>> memo;                 // -1 = not computed",
  "int best(int i, int j) {                  // books 1..i, budget j",
  "    if (i == 0) return 0;                 // no books left",
  "    int &m = memo[i][j];",
  "    if (m != -1) return m;                // solved before",
  "    m = best(i - 1, j);                   // skip book i",
  "    if (h[i] <= j)                        // buy it, if affordable",
  "        m = max(m, best(i - 1, j - h[i]) + s[i]);",
  "    return m;",
  "}",
  "int main() {",
  "    cin >> n >> x;  h.resize(n + 1);  s.resize(n + 1);",
  "    for (int i = 1; i <= n; i++) cin >> h[i];",
  "    for (int i = 1; i <= n; i++) cin >> s[i];",
  "    memo.assign(n + 1, vector<int>(x + 1, -1));",
  "    cout << best(n, x) << '\\n';",
  "}",
];

function simulateBookMemo(items: KnapItem[], x: number): MemoStep[] {
  const n = items.length;
  const memo = Array.from({ length: n + 1 }, () => Array(x + 1).fill(-1) as number[]);
  const stack: [number, number][] = [];
  const steps: MemoStep[] = [];
  let calls = 0;
  let hits = 0;
  const b = (i: number, j: number) => `best(${i}, ${j})`;
  const snap = (line: number, note: string, extra?: Partial<MemoStep>) =>
    steps.push({ line, note, memo: memo.map((row) => row.slice()), stack: stack.map((f) => [f[0], f[1]] as [number, number]), calls, hits, ...(extra || {}) });
  snap(-1, `The CSES sample: ${n} books, budget x = ${x}. Press Play or ↓ to run the program.`, { pre: true });
  snap(14, `Read n = ${n}, x = ${x}, the prices h and the page counts s.`, { pre: true });
  snap(17, "memo starts at −1 everywhere: no state has been solved yet.");
  const rec = (i: number, j: number): number => {
    calls += 1;
    stack.push([i, j]);
    if (i === 0) {
      snap(5, `Call ${b(0, j)}: no books left, return 0. Base cases never touch the memo.`);
      stack.pop();
      return 0;
    }
    if (memo[i][j] !== -1) {
      hits += 1;
      snap(7, `Call ${b(i, j)}: memo[${i}][${j}] = ${memo[i][j]}, solved before. Cache hit: return it, no recursion.`, { hit: true });
      stack.pop();
      return memo[i][j];
    }
    const { w: h, v: sv } = items[i - 1];
    snap(8, `Call ${b(i, j)}: memo[${i}][${j}] = −1, not solved yet. First skip book ${i}: call ${b(i - 1, j)}.`);
    const a = rec(i - 1, j);
    memo[i][j] = a;
    if (h > j) {
      snap(9, `${b(i - 1, j)} returned ${a}, so m = ${a}. Book ${i} costs ${h} > ${j}: it can't be bought.`);
    } else {
      snap(9, `${b(i - 1, j)} returned ${a}, so m = ${a}. Book ${i} costs ${h} ≤ ${j}: try buying it with ${b(i - 1, j - h)}.`);
      const c = rec(i - 1, j - h) + sv;
      memo[i][j] = Math.max(a, c);
      snap(10, `Buying gives ${c - sv} + ${sv} = ${c} pages. m = max(${a}, ${c}) = ${memo[i][j]}.`);
    }
    snap(11, `Return memo[${i}][${j}] = ${memo[i][j]}. This state will never be expanded again.`);
    stack.pop();
    return memo[i][j];
  };
  snap(18, `main calls ${b(n, x)}.`);
  const out = rec(n, x);
  const used = memo.flat().filter((v) => v !== -1).length;
  snap(18, `Print ${out}. ${calls} calls, ${hits} cache hit${hits === 1 ? "" : "s"}, and only ${used} of the ${n * (x + 1)} memo cells were ever needed.`, { final: true, out });
  return steps;
}

function BookShopMemoSlide() {
  const items = CSES_BOOKS;
  const x = 10;
  const n = items.length;
  const steps = useMemo(() => simulateBookMemo(items, x), []);
  const st = useStepper(steps.length, "bookmemo");
  const s = steps[st.i];
  const top = s.stack.length ? s.stack[s.stack.length - 1] : null;
  const onStack = (r: number, c: number) => s.stack.some(([a, b]) => a === r && b === c);
  const rows = s.memo.map((row) => row.map((v) => (v === -1 ? "" : String(v))));
  const cls = (r: number, c: number) => {
    if (r === 0) return "dim";
    if (s.final) return r === n && c === x ? "good" : s.memo[r][c] === -1 ? "empty" : "filled";
    if (top && top[0] === r && top[1] === c) return s.hit ? "good" : "cur";
    if (onStack(r, c)) return "read";
    return s.memo[r][c] === -1 ? "empty" : "filled";
  };
  const frames = s.stack.map(([a, b]) => `best(${a},${b})`);
  const stackText = frames.length > 4 ? `… › ${frames.slice(-4).join(" › ")}` : frames.join(" › ");
  return (
    <Slide title="Book Shop, top-down" lede="Same recurrence, written as a recursive function with a memo. Only the states the answer needs are computed.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "590px 1fr", gap: 24 }}>
          <CodeBlock title="book_shop.cpp" lines={BOOK_MEMO_CODE} active={s.line} ctx={s.line >= 5 && s.line <= 11 ? [4] : []} size={12} />
          <div className="flex flex-col gap-3 min-h-0">
            <div className="panel p-4">
              <div className="flex items-baseline justify-between">
                <span style={{ fontWeight: 700, fontSize: 17 }}>Book Shop</span>
                <a className="link flex items-center gap-1" href="https://cses.fi/problemset/task/1158" target="_blank" rel="noreferrer" style={{ fontSize: 14 }}>
                  CSES 1158 <ExternalLink size={13} />
                </a>
              </div>
              <p className="muted mt-1" style={{ fontSize: 14.5, lineHeight: 1.45 }}>
                Book i costs hᵢ and has sᵢ pages. With budget x, buy each book at most once and maximize the pages: a 0/1 knapsack where weight = price and value = pages.
              </p>
            </div>
            <div className="panel p-4 flex flex-col gap-3">
              <GridSVG
                rows={rows}
                cls={cls}
                rowLabels={["0 · base", ...items.map((it, k) => `${k + 1} · h${it.w} s${it.v}`)]}
                rowCls={(r) => (top && top[0] === r ? "on" : "")}
                cw={38}
                ch={24}
                rgap={8}
                lw={78}
              />
              <div className="mono muted flex justify-between" style={{ fontSize: 13, minHeight: 20 }}>
                <span>{stackText ? `stack: ${stackText}` : "stack: main()"}</span>
                <span>calls {s.calls} · hits {s.hits}</span>
              </div>
            </div>
            <Note>
              {s.final
                ? `${s.note} At the real limits that is up to 10⁸ states: about 400 MB of memo and 10⁸ calls, risky on CSES. 5.5 shows the loop that fits.`
                : s.note}
            </Note>
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   5.5 One row: why the capacity loop runs backwards
   ========================================================================== */
const ONE_ROW_PRESETS = [
  { value: "a", label: "one item, w2 v3, x = 6", items: [{ w: 2, v: 3 }], x: 6 },
  { value: "b", label: "{w1 v15, w3 v20, w4 v30}, x = 4", items: [{ w: 1, v: 15 }, { w: 3, v: 20 }, { w: 4, v: 30 }], x: 4 },
  { value: "c", label: "{w2 v3, w3 v4}, x = 6", items: [{ w: 2, v: 3 }, { w: 3, v: 4 }], x: 6 },
];
const oneRowCode = (dir: string): string[] => [
  "vector<int> dp(x + 1, 0);              // one row for all items",
  "for (int i = 1; i <= n; i++)",
  dir === "back"
    ? "    for (int j = x; j >= w[i]; j--)     // right to left"
    : "    for (int j = w[i]; j <= x; j++)     // left to right",
  "        dp[j] = max(dp[j], dp[j - w[i]] + v[i]);",
  "",
  "cout << dp[x] << '\\n';",
];

function buildKnap1DSteps(items: KnapItem[], x: number, dir: string): Knap1DStep[] {
  const dp = Array(x + 1).fill(0) as number[];
  const steps: Knap1DStep[] = [];
  const snap = (line: number, note: string, extra?: Partial<Knap1DStep>) => steps.push({ line, note, dp: dp.slice(), ...(extra || {}) });
  snap(-1, "One array, overwritten item by item. Before item i, dp[j] holds row i − 1 of the 2D table. Press Play or ↓.");
  snap(0, "dp starts at 0 everywhere: that is row 0, no items yet.");
  items.forEach(({ w, v }, k) => {
    const i = k + 1;
    const touched: number[] = [];
    const changed = new Set<number>();
    snap(1, `Item ${i}: weight ${w}, value ${v}. Faint cells still hold row ${i - 1}.`, { i, touched: [] });
    const js: number[] = [];
    if (dir === "back") for (let j = x; j >= w; j--) js.push(j);
    else for (let j = w; j <= x; j++) js.push(j);
    js.forEach((j) => {
      const r = j - w;
      const reused = changed.has(r);
      const old = dp[j];
      const cand = dp[r] + v;
      const improved = cand > old;
      if (improved) { dp[j] = cand; changed.add(j); }
      touched.push(j);
      const note = reused
        ? `j = ${j}: dp[${r}] = ${dp[r]} was already updated for item ${i}, so it includes item ${i}. max(${old}, ${cand}) uses item ${i} a second time.`
        : `j = ${j}: dp[${j}] = max(${old}, dp[${r}] + ${v}) = max(${old}, ${cand}) = ${dp[j]}. dp[${r}] still holds row ${i - 1}.`;
      snap(3, note, { i, j, read: r, reused, improved, touched: touched.slice(), ctx: [1, 2] });
    });
  });
  const correct = knapTable(items, x)[items.length][x];
  const out = dp[x];
  snap(5, out === correct
    ? `dp[${x}] = ${out}, the correct answer. Right to left, every read hits a cell this item hasn't touched yet.`
    : `Prints ${out}, but the answer is ${correct}. Left to right, an item's value got added more than once.`,
  { final: true, out });
  return steps;
}

function KnapOneRowSlide() {
  const [pk, setPk] = useState("a");
  const [dir, setDir] = useState("back");
  const p = ONE_ROW_PRESETS.find((q) => q.value === pk)!;
  const steps = useMemo(() => buildKnap1DSteps(p.items, p.x, dir), [pk, dir]);
  const st = useStepper(steps.length, `${pk}|${dir}`);
  const s = steps[st.i];
  const correct = useMemo(() => knapTable(p.items, p.x)[p.items.length][p.x], [pk]);
  const ok = s.out === correct;
  const cls = (k: number) => {
    if (s.final) return k === p.x ? (ok ? "good" : "bad") : "filled";
    if (k === s.j) return "cur";
    if (k === s.read) return s.reused ? "bad" : "read";
    if (s.touched) return s.touched.includes(k) ? "filled" : "empty";
    return "filled";
  };
  const arcs: ArrayArc[] = s.read !== undefined && s.j !== undefined
    ? [{ from: s.read, to: s.j, kind: s.reused ? "bad" : s.improved ? "good" : "acc", label: `+${p.items[s.i! - 1].v}` }]
    : [];
  return (
    <Slide title="One row: why j goes backwards" lede="Row i only reads row i − 1, so one array is enough. The loop direction decides whether an item can be reused.">
      <div className="flex flex-col h-full gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2"><span className="muted" style={{ fontSize: 14 }}>Items</span><Seg options={ONE_ROW_PRESETS.map((q) => ({ value: q.value, label: q.label }))} value={pk} onChange={setPk} label="Items" /></div>
          <div className="flex items-center gap-2"><span className="muted" style={{ fontSize: 14 }}>Inner loop</span><Seg options={[{ value: "back", label: "j = x down to wᵢ" }, { value: "fwd", label: "j = wᵢ up to x" }]} value={dir} onChange={setDir} label="Loop direction" /></div>
        </div>
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "590px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="knapsack_1d.cpp" lines={oneRowCode(dir)} active={s.line} ctx={s.ctx || []} bad={dir === "fwd" ? [2] : []} size={13.5} />
            <Note>{s.note}</Note>
            <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.5 }}>
              Left to right is the unbounded knapsack: each item can be taken again and again. That is exactly the coin change loop from 4.4, where reusing a coin was the point.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <div className="panel p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <span className="muted" style={{ fontSize: 14, width: 48 }}>items</span>
                {p.items.map((it, k) => (
                  <span key={k} className={`chip mono ${s.i === k + 1 ? "cur" : ""}`}>{`w${it.w} v${it.v}`}</span>
                ))}
                <span className="mono ml-auto" style={{ fontSize: 15 }}>j = {s.j === undefined ? "–" : s.j}</span>
              </div>
              <ArraySVG values={s.dp.map(String)} cls={cls} arcs={arcs} cw={46} ch={42} top={58} />
              <div className="muted" style={{ fontSize: 13 }}>Faint: still row i − 1. Solid: already row i. Red: a read of a cell this item already changed.</div>
            </div>
            <div className="panel p-4 flex flex-col gap-3">
              <div className="grid items-end" style={{ gridTemplateColumns: "1fr 1fr 1.2fr", gap: 16 }}>
                <Stat label="Correct answer" value={correct} />
                <Stat label="Program prints" value={s.final ? s.out! : "–"} tone={s.final && !ok ? "bad" : ""} />
                {s.final ? <span className={`verdict ${ok ? "good" : "bad"}`} style={{ justifySelf: "start" }}>{ok ? "Accepted" : "Wrong Answer"}</span> : <span />}
              </div>
              <p className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
                Why bother: for n = 1000 and x = 10⁵, a 2D int table has 10⁸ entries, about 400 MB. One row is 400 KB.
              </p>
            </div>
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   6.1 The DP checklist
   ========================================================================== */
const CHECK_STEPS = [
  { q: "Define the state", d: "What does dp[i] mean? Say it in one sentence." },
  { q: "Set the base cases", d: "Which states are answered without a transition?" },
  { q: "Find the transition", d: "Which smaller states build dp[i]? Think about the last choice." },
  { q: "Choose the direction", d: "Top-down with a memo, or a bottom-up loop in dependency order?" },
];
const CHECK_EXAMPLES: Record<string, { label: string; rows: string[]; cost: string }> = {
  fib: {
    label: "Fibonacci",
    rows: ["dp[i] = the i-th Fibonacci number", "dp[0] = 0,  dp[1] = 1", "dp[i] = dp[i − 1] + dp[i − 2]", "Bottom-up, i = 2 … n"],
    cost: "n states × O(1) per transition = O(n)",
  },
  coin: {
    label: "Coin change",
    rows: ["dp[i] = fewest coins with sum exactly i", "dp[0] = 0, every other dp[i] = INF", "dp[i] = min(dp[i], dp[i − c] + 1) for each coin c ≤ i", "Bottom-up, i = 1 … x, trying every coin"],
    cost: "x states × n coins per transition = O(n · x)",
  },
  dice: {
    label: "Dice Combinations",
    rows: ["dp[i] = number of ways to roll dice summing to i", "dp[0] = 1: rolling nothing makes 0", "dp[i] = Σ dp[i − k] for k = 1 … 6, mod 10⁹ + 7", "Bottom-up, i = 1 … n"],
    cost: "n states × 6 per transition = O(n)",
  },
  knap: {
    label: "0/1 knapsack",
    rows: ["dp[i][j] = best value from items 1..i with weight ≤ j", "dp[0][j] = 0: no items, no value", "dp[i][j] = max(dp[i − 1][j], dp[i − 1][j − wᵢ] + vᵢ)", "Bottom-up by item; one row, j from x down to wᵢ"],
    cost: "n items × (x + 1) capacities = O(n · x)",
  },
};

function ChecklistSlide() {
  const [ex, setEx] = useState("coin");
  const E = CHECK_EXAMPLES[ex];
  return (
    <Slide title="The DP checklist" lede="Four questions that turn a problem statement into a DP.">
      <div className="flex flex-col h-full gap-3">
        <div className="flex items-center justify-between">
          <span className="muted" style={{ fontSize: 15 }}>Applied to</span>
          <Seg options={Object.keys(CHECK_EXAMPLES).map((k) => ({ value: k, label: CHECK_EXAMPLES[k].label }))} value={ex} onChange={setEx} label="Example problem" />
        </div>
        <div className="panel px-5 py-2">
          {CHECK_STEPS.map((c, i) => (
            <div key={c.q} className="grid rule-b items-center" style={{ gridTemplateColumns: "44px 440px 1fr", gap: 18, padding: "11px 0" }}>
              <span className="mono acc" style={{ fontSize: 24, fontWeight: 700 }}>{i + 1}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 18.5 }}>{c.q}</div>
                <div className="muted" style={{ fontSize: 14.5, lineHeight: 1.45, marginTop: 2 }}>{c.d}</div>
              </div>
              <div className="mono" style={{ fontSize: 16, background: "var(--sheet2)", borderRadius: 6, padding: "10px 14px" }}>{E.rows[i]}</div>
            </div>
          ))}
          <div className="grid items-center" style={{ gridTemplateColumns: "44px 440px 1fr", gap: 18, padding: "11px 0" }}>
            <span />
            <div>
              <div style={{ fontWeight: 700, fontSize: 18.5 }}>Then check the cost</div>
              <div className="muted" style={{ fontSize: 14.5, marginTop: 2 }}>Number of states × cost of one transition.</div>
            </div>
            <div className="mono good" style={{ fontSize: 16, padding: "10px 14px" }}>{E.cost}</div>
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   6.2 Practice and next steps
   ========================================================================== */
const CSES_LIST = [
  { id: 1633, name: "Dice Combinations", why: "Count ways: add over the last move instead of taking a min." },
  { id: 1634, name: "Minimizing Coins", why: "Today's problem. Submit the code from 4.4." },
  { id: 1635, name: "Coin Combinations I", why: "Count ordered ways. Same loops, sum instead of min." },
  { id: 1636, name: "Coin Combinations II", why: "Count unordered ways. Swap the loops and explain why that works." },
  { id: 1637, name: "Removing Digits", why: "Transitions come from the digits of i." },
  { id: 1638, name: "Grid Paths", why: "Your first 2D state: dp[r][c]." },
  { id: 1158, name: "Book Shop", why: "Today's 0/1 knapsack. Submit the one-row version from 5.5." },
];
const LEETCODE_LIST = [
  { id: 509, name: "Fibonacci Number", slug: "fibonacci-number" },
  { id: 70, name: "Climbing Stairs", slug: "climbing-stairs" },
  { id: 198, name: "House Robber", slug: "house-robber" },
  { id: 322, name: "Coin Change", slug: "coin-change" },
];

function PracticeSlide() {
  return (
    <Slide title="Practice and next steps" lede="Solve these in order. Each one adds exactly one new idea.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1.35fr 1fr", gap: 24 }}>
        <div className="panel p-5 flex flex-col">
          <div className="flex items-baseline justify-between rule-b pb-2">
            <span style={{ fontWeight: 700, fontSize: 18 }}>CSES Problem Set, Dynamic Programming</span>
            <a className="link flex items-center gap-1" href="https://cses.fi/problemset/" target="_blank" rel="noreferrer" style={{ fontSize: 14 }}>cses.fi <ExternalLink size={13} /></a>
          </div>
          {CSES_LIST.map((p, i) => (
            <div key={p.id} className="grid rule-b items-baseline" style={{ gridTemplateColumns: "28px 230px 1fr", gap: 12, padding: "10px 0" }}>
              <span className="mono acc" style={{ fontWeight: 700 }}>{i + 1}</span>
              <a className="link" href={`https://cses.fi/problemset/task/${p.id}`} target="_blank" rel="noreferrer" style={{ fontSize: 16 }}>{p.name}</a>
              <span className="muted" style={{ fontSize: 14.5, lineHeight: 1.4 }}>{p.why}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-4">
          <div className="panel p-5">
            <div style={{ fontWeight: 700, fontSize: 18 }}>LeetCode warm-ups</div>
            <div className="flex flex-col gap-2 mt-3">
              {LEETCODE_LIST.map((p) => (
                <a key={p.id} className="link" href={`https://leetcode.com/problems/${p.slug}/`} target="_blank" rel="noreferrer" style={{ fontSize: 16, alignSelf: "flex-start" }}>
                  {p.id}. {p.name}
                </a>
              ))}
            </div>
          </div>
          <div className="panel p-5">
            <div style={{ fontWeight: 700, fontSize: 18 }}>Codeforces</div>
            <p className="muted mt-2" style={{ fontSize: 15, lineHeight: 1.5 }}>
              Filter the problemset by the dp tag at rating 800 to 1300, sort by number solved, and work down the list.
            </p>
            <a className="link flex items-center gap-1 mt-2" href="https://codeforces.com/problemset?tags=dp,800-1300" target="_blank" rel="noreferrer" style={{ fontSize: 15, width: "fit-content" }}>
              Open the filtered problemset <ExternalLink size={13} />
            </a>
          </div>
          <div className="note">
            Before next class: solve 1633, 1634 and 1636. Next lecture moves to 2D states, grids and knapsack variants.
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   Slide registry
   ========================================================================== */
type AnySlideProps = { jumpSection?: (sid: number) => void };

// anim: the slide has a step animation (Play / ↓ / Space); the top rail marks it.
const SLIDES: Array<{ s: number; code: string; C: React.ComponentType<AnySlideProps>; anim?: boolean }> = [
  { s: 0, code: "", C: TitleSlide as React.ComponentType<AnySlideProps> },
  { s: 1, code: "1.1", C: AnatomySlide },
  { s: 1, code: "1.2", C: CallStackSlide, anim: true },
  { s: 1, code: "1.3", C: NaiveFibSlide, anim: true },
  { s: 1, code: "1.4", C: OverlapSlide },
  { s: 1, code: "1.5", C: BlowupSlide },
  { s: 2, code: "2.1", C: CoreIdeasSlide },
  { s: 2, code: "2.2", C: CacheSetupSlide },
  { s: 2, code: "2.3", C: MemoFibSlide, anim: true },
  { s: 2, code: "2.4", C: PruneSlide },
  { s: 3, code: "3.1", C: WhyBottomUpSlide },
  { s: 3, code: "3.2", C: StateSlide },
  { s: 3, code: "3.3", C: TabulationSlide, anim: true },
  { s: 3, code: "3.4", C: CompareSlide },
  { s: 4, code: "4.1", C: CoinProblemSlide },
  { s: 4, code: "4.2", C: RecurrenceSlide },
  { s: 4, code: "4.3", C: CoinRecSlide, anim: true },
  { s: 4, code: "4.4", C: CoinTabSlide, anim: true },
  { s: 4, code: "4.5", C: UnreachableSlide },
  { s: 5, code: "5.1", C: KnapProblemSlide },
  { s: 5, code: "5.2", C: KnapRecursionSlide, anim: true },
  { s: 5, code: "5.3", C: KnapRecurrenceSlide },
  { s: 5, code: "5.4", C: BookShopMemoSlide, anim: true },
  { s: 5, code: "5.5", C: KnapOneRowSlide, anim: true },
  { s: 6, code: "6.1", C: ChecklistSlide },
  { s: 6, code: "6.2", C: PracticeSlide },
];

/* ============================================================================
   Deck chrome
   ========================================================================== */
function TopRail({ idx, played, jumpSection }: { idx: number; played: boolean; jumpSection: (sid: number) => void }) {
  return (
    <div className="flex gap-3 px-12 pt-4" style={{ height: 50 }}>
      {SECTIONS.map((sec) => {
        const own = SLIDES.map((x, i) => ({ ...x, i })).filter((x) => x.s === sec.id);
        const first = own[0].i;
        const last = own[own.length - 1].i;
        const done = idx > last ? 1 : idx < first ? 0 : (idx - first + 1) / own.length;
        const here = idx >= first && idx <= last;
        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => jumpSection(sec.id)}
            aria-label={`Section ${sec.id}: ${sec.name}, ${sec.minutes} minutes${here && SLIDES[idx].anim ? ", current slide has an animation" : ""}`}
            style={{ flexGrow: sec.minutes, flexBasis: 0, minWidth: 140, whiteSpace: "nowrap", background: "none", border: 0, padding: 0, cursor: "pointer", textAlign: "left", color: "inherit" }}
          >
            <span className="flex justify-between" style={{ fontSize: 12.5 }}>
              <span className={here ? "ink" : "muted"} style={{ fontWeight: here ? 700 : 400 }}>{sec.id}. {sec.short}</span>
              <span className="faint">{sec.minutes} min</span>
            </span>
            <span className="rail-wrap" style={{ marginTop: 5 }}>
              <span className="rail-track">
                <span className="rail-fill" style={{ width: `${done * 100}%` }} />
              </span>
              {own.filter((x) => x.anim).map((x) => (
                <span
                  key={x.i}
                  className={`rail-dot ${x.i === idx ? "here" : ""} ${x.i === idx && played ? "played" : ""}`}
                  style={{ left: `${((x.i - first + 1) / own.length) * 100}%` }}
                />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function DynamicProgrammingDeck() {
  const [idx, setIdx] = useState(0);
  const [played, setPlayed] = useState(false);
  useEffect(() => { setPlayed(false); }, [idx]);
  const markPlayed = useCallback(() => setPlayed(true), []);
  const [dark, setDark] = useState(() => {
    try {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch (e) {
      return false;
    }
  });
  const [scale, setScale] = useState(1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const stepReg = useRef<StepHandle | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const fit = () => {
      const r = el.getBoundingClientRect();
      if (r.width && r.height) setScale(Math.min(r.width / STAGE_W, r.height / STAGE_H));
    };
    fit();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(fit);
      ro.observe(el);
    }
    window.addEventListener("resize", fit);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  const go = useCallback((d: number) => setIdx((i) => Math.max(0, Math.min(SLIDES.length - 1, i + d))), []);
  const jumpSection = useCallback((sid: number) => {
    const i = SLIDES.findIndex((x) => x.s === sid);
    if (i >= 0) setIdx(i);
  }, []);
  const toggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        const el = rootRef.current;
        if (el && el.requestFullscreen) {
          el.requestFullscreen().catch(() => {});
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (e) {
      /* fullscreen not allowed in this frame */
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target && (e.target as HTMLElement).tagName ? (e.target as HTMLElement).tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key;
      if (k === "ArrowRight" || k === "PageDown") { e.preventDefault(); go(1); }
      else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); go(-1); }
      else if (k === "Home") { e.preventDefault(); setIdx(0); }
      else if (k === "End") { e.preventDefault(); setIdx(SLIDES.length - 1); }
      else if (k === "ArrowDown" && stepReg.current) { e.preventDefault(); stepReg.current.next(); }
      else if (k === "ArrowUp" && stepReg.current) { e.preventDefault(); stepReg.current.prev(); }
      else if (k === " " && stepReg.current) {
        e.preventDefault();
        if (tag === "BUTTON" && (e.target as HTMLElement).blur) (e.target as HTMLElement).blur();
        stepReg.current.toggle();
      } else if (k === "t" || k === "T") setDark((d) => !d);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const Cur = SLIDES[idx].C;
  return (
    <div ref={rootRef} className={`deck ${dark ? "dark" : ""}`} style={{ width: "100%", height: "100vh" }}>
      <style>{CSS}</style>
      <div ref={wrapRef} className="w-full h-full flex items-center justify-center overflow-hidden">
        <div className="stage flex flex-col" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, flexShrink: 0 }}>
          <TopRail idx={idx} played={played} jumpSection={jumpSection} />
          <main className="flex-1 min-h-0 px-12" style={{ paddingTop: 20, paddingBottom: 12 }}>
            <div key={idx} className="slide-enter h-full">
              <StepCtx.Provider value={stepReg}>
                <PlayedCtx.Provider value={markPlayed}>
                  <Cur jumpSection={jumpSection} />
                </PlayedCtx.Provider>
              </StepCtx.Provider>
            </div>
          </main>
          <div className="flex items-center justify-between px-12" style={{ height: 50 }}>
            <div className="flex items-center gap-3 muted" style={{ fontSize: 13 }}>
              {SLIDES[idx].code ? <span className="mono ink" style={{ fontWeight: 700 }}>{SLIDES[idx].code}</span> : null}
              <span>
                <span className="kbd">←</span> <span className="kbd">→</span> slides &nbsp; <span className="kbd">↑</span> <span className="kbd">↓</span> steps &nbsp; <span className="kbd">Space</span> play &nbsp; <span className="kbd">T</span> theme
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="btn icon" onClick={() => go(-1)} disabled={idx === 0} aria-label="Previous slide">
                <ChevronLeft size={18} />
              </button>
              <span className="mono muted" style={{ fontSize: 13, minWidth: 60, textAlign: "center" }}>{idx + 1} / {SLIDES.length}</span>
              <button type="button" className="btn icon" onClick={() => go(1)} disabled={idx === SLIDES.length - 1} aria-label="Next slide">
                <ChevronRight size={18} />
              </button>
              <button type="button" className="btn icon" onClick={() => setDark((d) => !d)} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
                {dark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <button type="button" className="btn icon" onClick={toggleFullscreen} aria-label="Full screen">
                <Maximize2 size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
