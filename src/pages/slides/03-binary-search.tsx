/**
 * Sorting and binary search
 * Interactive lecture slides for a university competitive programming course.
 *
 * Built from skills/slides-maker/assets/deck-template.tsx. Everything above the
 * "SLIDES" banner is the shared deck chassis copied verbatim from
 * src/pages/slides/07-dynamic-programming.tsx, plus the PointerArraySVG visual.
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
   TypeScript types (chassis). Add topic-specific step types next to their slide.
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
interface GridArc { fr: number; fc: number; tr: number; tc: number; kind?: string; label?: string; }
interface GridSVGProps {
  rows: string[][]; cls?: (r: number, c: number) => string; arcs?: GridArc[];
  rowLabels?: string[]; rowCls?: (r: number) => string;
  cw?: number; ch?: number; gap?: number; rgap?: number; lw?: number;
  onCell?: (r: number, c: number) => void; maxWidth?: number;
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
   Course structure: one entry per teaching block, in lecture order. `short`
   labels the top rail; minutes size the rail segments (total 95).
   ========================================================================== */
const SECTIONS: Section[] = [
  { id: 1, name: "Sorting and custom comparators", short: "Sorting", minutes: 25 },
  { id: 2, name: "Binary search on a sorted array", short: "Search", minutes: 25 },
  { id: 3, name: "lower_bound and upper_bound", short: "Bounds", minutes: 15 },
  { id: 4, name: "Binary search on the answer", short: "Answer", minutes: 25 },
  { id: 5, name: "Summary and practice", short: "Summary", minutes: 5 },
];

/* ============================================================================
   Small helpers
   ========================================================================== */
const SUP: Record<string, string> = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻" };
const sup = (s: string | number): string => String(s).split("").map((ch) => SUP[ch] || ch).join("");
const minus = (s: string | number): string => String(s).replace(/-/g, "−");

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
const LIBNAMES = new Set(["vector", "map", "string", "std", "size_t", "INT_MAX", "cin", "cout", "pair", "set", "multiset"]);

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
   Tree visual (recursion trees, search trees): layout + rendering.
   Your simulation builds TreeNode[] and a stateOf(id) -> { visible, cls, val, edge }.
   ========================================================================== */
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

function stackPath(nodes: TreeNode[], active: number | null): number[] {
  const p: number[] = [];
  let v: number | null = active;
  while (v !== null && v !== undefined) {
    p.push(v);
    v = nodes[v].parent;
  }
  return p.reverse();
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
   2D table visual (grids, 2D dp) with dependency arrows
   ========================================================================== */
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
   Array visual with pointers (lo / mid / hi, iterators) under the cells.
   endSlot adds a dashed "end" cell at index n for one-past-the-end pointers.
   ========================================================================== */
interface ArrayPointer { i: number; label: string; kind?: string; }
interface PointerArraySVGProps {
  values: string[]; cls?: (i: number) => string; pointers?: ArrayPointer[];
  cw?: number; ch?: number; gap?: number; endSlot?: boolean; maxWidth?: number;
  onCell?: (i: number) => void; label?: string;
}

function PointerArraySVG({ values, cls = () => "", pointers = [], cw = 52, ch = 44, gap = 6, endSlot = false, maxWidth, onCell, label = "Array" }: PointerArraySVGProps) {
  const n = values.length;
  const slots = n + (endSlot ? 1 : 0);
  const top = 4;
  const W = slots * cw + Math.max(slots - 1, 0) * gap + 4;
  const H = top + ch + 18 + 30;
  const cx = (i: number) => 2 + i * (cw + gap) + cw / 2;
  const groups: { i: number; label: string; kind: string }[] = [];
  pointers.forEach((p) => {
    const g = groups.find((q) => q.i === p.i);
    if (g) g.label += " " + p.label;
    else groups.push({ i: p.i, label: p.label, kind: p.kind || "acc" });
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", maxWidth: maxWidth || W * 1.25, margin: "0 auto" }} role="img" aria-label={label}>
      {values.map((v, i) => (
        <g key={i} className={`ac ${cls(i)}`} onClick={onCell ? () => onCell(i) : undefined} style={{ cursor: onCell ? "pointer" : "default" }}>
          <rect x={cx(i) - cw / 2} y={top} width={cw} height={ch} rx="5" />
          <text className="v" x={cx(i)} y={top + ch / 2 + 5} textAnchor="middle">{v}</text>
          <text className="i" x={cx(i)} y={top + ch + 15} textAnchor="middle">{i}</text>
        </g>
      ))}
      {endSlot ? (
        <g className="ac empty">
          <rect x={cx(n) - cw / 2} y={top} width={cw} height={ch} rx="5" style={{ strokeDasharray: "4 3" }} />
          <text className="i" x={cx(n)} y={top + ch / 2 + 4} textAnchor="middle">end</text>
          <text className="i" x={cx(n)} y={top + ch + 15} textAnchor="middle">{n}</text>
        </g>
      ) : null}
      {groups.map((g) => {
        const x = cx(g.i);
        const y = top + ch + 20;
        return (
          <g key={`p${g.i}`}>
            <path d={`M ${x} ${y} l -5 8 h 10 z`} className={`mk-${g.kind}`} />
            <text className={`arclbl ${g.kind}`} x={x} y={y + 21} textAnchor="middle">{g.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ############################################################################
   SLIDES: Sorting and binary search
   ######################################################################### */

/* ============================================================================
   Shared helpers: the sorted array used in sections 2 and 3, and the
   hand-written lower_bound simulation (title motif and slide 2.3)
   ========================================================================== */
const BS_A = [1, 3, 3, 5, 8, 8, 8, 12, 15, 20];
const lowerIdx = (a: number[], x: number): number => { let i = 0; while (i < a.length && a[i] < x) i++; return i; };
const upperIdx = (a: number[], x: number): number => { let i = 0; while (i < a.length && a[i] <= x) i++; return i; };
const RATE = 5e8;

function fmtSci(x: number): string {
  if (x < 1e4) return String(Math.round(x));
  const e = Math.floor(Math.log10(x));
  return `${(x / Math.pow(10, e)).toFixed(1)} × 10${sup(e)}`;
}

const LB_CODE = [
  "int first_geq(const vector<int>& a, int x) {",
  "    int lo = 0, hi = a.size();         // answer in [lo, hi]",
  "    while (lo < hi) {",
  "        int mid = lo + (hi - lo) / 2;",
  "        if (a[mid] >= x) hi = mid;     // mid may be the answer",
  "        else lo = mid + 1;             // answer is right of mid",
  "    }",
  "    return lo;                         // first a[i] >= x, or n",
  "}",
];

interface BsStep { line: number; note: string; lo: number; hi: number; mid?: number; cmp: number; found?: boolean; final?: boolean; }

function buildLowerSteps(a: number[], x: number): BsStep[] {
  const steps: BsStep[] = [];
  let lo = 0;
  let hi = a.length;
  let cmp = 0;
  const snap = (line: number, note: string, extra?: Partial<BsStep>) => steps.push({ line, note, lo, hi, cmp, ...(extra || {}) });
  snap(-1, `Press Play or ↓ to search for the first a[i] ≥ ${x}.`);
  snap(1, `lo = 0, hi = n = ${a.length}. The answer is some index in [0, ${a.length}]; ${a.length} would mean "no such element".`);
  while (lo < hi) {
    snap(2, `lo = ${lo} < hi = ${hi}: ${hi - lo} candidate${hi - lo === 1 ? "" : "s"} left in [${lo}, ${hi}).`);
    const mid = lo + Math.floor((hi - lo) / 2);
    snap(3, `mid = ${lo} + (${hi} − ${lo}) / 2 = ${mid}.`, { mid });
    cmp += 1;
    if (a[mid] >= x) {
      hi = mid;
      snap(4, `a[${mid}] = ${a[mid]} ≥ ${x}: mid may be the answer, and nothing to its right comes earlier. hi = ${mid}.`, { mid });
    } else {
      snap(4, `a[${mid}] = ${a[mid]} < ${x}: the condition is false, go to the else branch.`, { mid });
      lo = mid + 1;
      snap(5, `mid and everything left of it are smaller than ${x}. lo = ${mid + 1}.`, { mid });
    }
  }
  snap(2, `lo = hi = ${lo}: the range is empty and the loop stops.`);
  snap(7, lo < a.length ? `return ${lo}: a[${lo}] = ${a[lo]} is the first value ≥ ${x}.` : `return ${lo} = n: every value is smaller than ${x}.`, { found: true });
  snap(-1, `Done: ${cmp} comparisons for n = ${a.length}. A linear scan needs up to ${a.length}. For n = 10⁶, binary search needs 20.`, { found: true, final: true });
  return steps;
}

function bsCls(s: BsStep) {
  return (i: number) => {
    if (s.found) return i === s.lo ? "good" : "dim";
    if (i === s.mid && s.line >= 3) return "cur";
    return i >= s.lo && i < s.hi ? "read" : "dim";
  };
}

function bsPointers(s: BsStep, n: number): ArrayPointer[] {
  if (s.found) return [{ i: s.lo, label: s.lo < n ? "answer" : "answer = n", kind: "good" }];
  const p: ArrayPointer[] = [{ i: s.lo, label: "lo" }, { i: s.hi, label: "hi" }];
  if (s.mid !== undefined && s.line >= 3) p.push({ i: s.mid, label: "mid", kind: "mut" });
  return p;
}

/* ============================================================================
   Slide 0: title
   ========================================================================== */
const TITLE_A = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91];
const TITLE_X = 23;

function TitleSlide({ jumpSection }: TitleSlideProps) {
  const reduced = useReducedMotion();
  const steps = useMemo(() => buildLowerSteps(TITLE_A, TITLE_X).filter((s) => s.line >= 3 && !s.final), []);
  const [k, setK] = useState(0);
  useEffect(() => {
    if (reduced) {
      setK(steps.length - 1);
      return undefined;
    }
    const t = setInterval(() => setK((v) => (v >= steps.length + 1 ? 0 : v + 1)), 900);
    return () => clearInterval(t);
  }, [reduced, steps.length]);
  const s = steps[Math.min(k, steps.length - 1)];
  return (
    <div className="h-full grid" style={{ gridTemplateColumns: "1.5fr 1fr", gap: 64 }}>
      <div className="flex flex-col justify-center">
        <h1 style={{ fontSize: 78, lineHeight: 1.0, fontWeight: 700, letterSpacing: "-0.025em" }}>
          Sorting and
          <br />
          binary search
        </h1>
        <p className="muted" style={{ fontSize: 21, lineHeight: 1.45, marginTop: 22, maxWidth: 620 }}>
          Sort once, then answer each question in O(log n), and search over the answer itself when the array is not even given.
        </p>
        <div className="panel mt-8 px-5 pt-4 pb-3" style={{ maxWidth: 720 }}>
          <PointerArraySVG values={TITLE_A.map(String)} cls={bsCls(s)} pointers={bsPointers(s, TITLE_A.length)} cw={48} ch={42} label="Binary search for 23" />
          <div className="mono mt-1" style={{ fontSize: 18 }}>
            x = {TITLE_X} &nbsp; mid = lo + (hi − lo) / 2
          </div>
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
   1.1 Sort, then scan neighbours (CSES 1621, Distinct Numbers)
   ========================================================================== */
const DISTINCT_CODE = [
  "sort(a.begin(), a.end());              // equal values become neighbours",
  "int distinct = 0;",
  "for (int i = 0; i < n; i++)",
  "    if (i == 0 || a[i] != a[i - 1])    // a new value starts here",
  "        distinct++;",
  "cout << distinct << '\\n';",
];
const DISTINCT_PRESETS: { label: string; a: number[] }[] = [
  { label: "2 3 2 2 3", a: [2, 3, 2, 2, 3] },
  { label: "5 1 4 1 5 9 2 6 5", a: [5, 1, 4, 1, 5, 9, 2, 6, 5] },
  { label: "7 7 7 7 7", a: [7, 7, 7, 7, 7] },
];

interface DistinctStep { line: number; note: string; a: number[]; sorted: boolean; cnt: number; firsts: number[]; i?: number; final?: boolean; }

function buildDistinctSteps(input: number[]): DistinctStep[] {
  const steps: DistinctStep[] = [];
  let a = input.slice();
  let sorted = false;
  let cnt = 0;
  const firsts: number[] = [];
  const snap = (line: number, note: string, extra?: Partial<DistinctStep>) =>
    steps.push({ line, note, a: a.slice(), sorted, cnt, firsts: firsts.slice(), ...(extra || {}) });
  snap(-1, `Press Play or ↓. Count the distinct values in {${input.join(", ")}}.`);
  a = a.slice().sort((x, y) => x - y);
  sorted = true;
  snap(0, `After sort: {${a.join(", ")}}. Copies of the same value now sit next to each other.`);
  snap(1, "distinct = 0.");
  for (let i = 0; i < a.length; i++) {
    const isNew = i === 0 || a[i] !== a[i - 1];
    snap(3, i === 0
      ? "i = 0: the first element always starts a new value."
      : `i = ${i}: a[${i}] = ${a[i]} vs a[${i - 1}] = ${a[i - 1]}: ${isNew ? "different, a new value starts" : "equal, a copy we already counted"}.`, { i });
    if (isNew) {
      cnt += 1;
      firsts.push(i);
      snap(4, `distinct = ${cnt}.`, { i });
    }
  }
  snap(5, `Print ${cnt}.`);
  snap(-1, `Done: ${cnt} distinct value${cnt === 1 ? "" : "s"} with one sort and one pass, O(n log n). Comparing every pair is O(n²): 2 · 10¹⁰ checks for n = 2 · 10⁵.`, { final: true });
  return steps;
}

function DistinctSlide() {
  const [k, setK] = useState(0);
  const input = DISTINCT_PRESETS[k].a;
  const steps = useMemo(() => buildDistinctSteps(input), [input]);
  const st = useStepper(steps.length, k);
  const s = steps[st.i];
  const cls = (j: number) => {
    if (!s.sorted) return "";
    if (s.i !== undefined && j === s.i && !s.final) return "cur";
    if (s.i !== undefined && j === s.i - 1 && s.line === 3) return "read";
    if (s.firsts.includes(j)) return "good";
    if (s.i !== undefined && j < s.i) return "filled";
    return "";
  };
  return (
    <Slide title="Sort first, then look at neighbours" lede="After sorting, equal values sit next to each other, so one pass counts the distinct ones. CSES 1621, Distinct Numbers.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "540px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="distinct.cpp" lines={DISTINCT_CODE} active={s.line} size={14} />
            <Note>{s.note}</Note>
          </div>
          <div className="panel p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>Input</span>
              <Seg options={DISTINCT_PRESETS.map((x, j) => ({ value: j, label: x.label }))} value={k} onChange={setK} label="Input" />
            </div>
            <ArraySVG values={input.map(String)} cls={() => (s.sorted ? "dim" : "")} top={8} cw={46} ch={40} maxWidth={560} />
            <div className="muted mono" style={{ fontSize: 13 }}>{s.sorted ? "a after sort" : "a (not sorted yet)"}</div>
            <ArraySVG values={s.a.map(String)} cls={cls} top={8} cw={46} ch={40} maxWidth={560} />
            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Stat label="distinct" value={s.cnt} tone="good" />
              <Stat label="i" value={s.i === undefined ? "·" : s.i} />
            </div>
            <Legend items={[["active", "a[i], checked now"], ["waiting", "a[i − 1]"], ["hit", "first copy, counted"]]} />
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   1.2 Custom comparators: one question, several keys
   ========================================================================== */
type Pair = [number, number];
const CMP_PAIRS: Pair[] = [[3, 5], [1, 4], [5, 9], [0, 6], [5, 7], [3, 9]];
const lexLess = (a: Pair, b: Pair): boolean => (a[0] !== b[0] ? a[0] < b[0] : a[1] < b[1]);
const CMP_MODES: { value: string; label: string; lines: string[]; less: (a: Pair, b: Pair) => boolean; text: string }[] = [
  {
    value: "def",
    label: "Default",
    lines: ["sort(v.begin(), v.end());    // pairs: by first, ties by second"],
    less: lexLess,
    text: "Pairs and tuples already compare lexicographically: first component, then second. You need no comparator for this order.",
  },
  {
    value: "end",
    label: "By end",
    lines: [
      "sort(v.begin(), v.end(), [](const auto& a, const auto& b) {",
      "    return a.second < b.second;     // earlier end first",
      "});",
    ],
    less: (a, b) => a[1] < b[1],
    text: "The lambda answers one question: must a come strictly before b? Only the end matters here, so (5, 9) and (3, 9) are tied.",
  },
  {
    value: "tie",
    label: "End, then start",
    lines: [
      "sort(v.begin(), v.end(), [](const auto& a, const auto& b) {",
      "    if (a.second != b.second) return a.second < b.second;",
      "    return a.first < b.first;       // tie-break: earlier start",
      "});",
    ],
    less: (a, b) => (a[1] !== b[1] ? a[1] < b[1] : a[0] < b[0]),
    text: "Compare the main key first. Only when it is equal, fall through to the next key. Now no two intervals are tied.",
  },
  {
    value: "len",
    label: "Longest first",
    lines: [
      "sort(v.begin(), v.end(), [](const auto& a, const auto& b) {",
      "    int la = a.second - a.first, lb = b.second - b.first;",
      "    if (la != lb) return la > lb;   // descending: use >",
      "    return a < b;                   // tie-break: the whole pair",
      "});",
    ],
    less: (a, b) => {
      const la = a[1] - a[0];
      const lb = b[1] - b[0];
      return la !== lb ? la > lb : lexLess(a, b);
    },
    text: "Descending order on a key means > on that key. The tie-break reuses the built-in pair comparison.",
  },
];

function ComparatorSlide() {
  const [mode, setMode] = useState("end");
  const m = CMP_MODES.find((x) => x.value === mode) || CMP_MODES[0];
  const sorted = CMP_PAIRS.slice().sort((a, b) => (m.less(a, b) ? -1 : m.less(b, a) ? 1 : 0));
  const tied = sorted.map((p, i) => {
    const eq = (q: Pair) => !m.less(p, q) && !m.less(q, p);
    return (i > 0 && eq(sorted[i - 1])) || (i < sorted.length - 1 && eq(sorted[i + 1]));
  });
  const X = (t: number) => 84 + t * 42;
  return (
    <Slide title="Custom comparators" lede="A comparator answers one question: must a come strictly before b? Pick an order and watch the intervals move.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 1fr", gap: 28 }}>
        <div className="flex flex-col gap-4">
          <Seg options={CMP_MODES.map((x) => ({ value: x.value, label: x.label }))} value={mode} onChange={setMode} label="Sort order" />
          <CodeBlock title="intervals.cpp" lines={["vector<pair<int, int>> v;   // the six intervals on the right", ...m.lines]} ctx={m.lines.length === 1 ? [1] : m.lines.slice(1, -1).map((_, j) => j + 2)} size={13} />
          <div className="panel p-4">
            <p style={{ fontSize: 16, lineHeight: 1.5 }}>{m.text}</p>
            <p className="muted mt-2" style={{ fontSize: 14.5, lineHeight: 1.5 }}>
              sort calls the comparator O(n log n) times, so keep it O(1): no copies, pass by const reference.
            </p>
          </div>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>v after sort, top to bottom</span>
            <span className="mono muted" style={{ fontSize: 13 }}>time 0 to 10</span>
          </div>
          <svg viewBox="0 0 520 262" width="100%" role="img" aria-label="Sorted intervals as bars on a time axis">
            {Array.from({ length: 11 }, (_, t) => (
              <g key={t}>
                <line className="gridline" x1={X(t)} y1={0} x2={X(t)} y2={236} />
                <text className="axis" x={X(t)} y={254} textAnchor="middle">{t}</text>
              </g>
            ))}
            {sorted.map((p, i) => (
              <g key={`${p[0]}-${p[1]}`} className={`ac ${tied[i] ? "read" : "filled"}`} style={{ transform: `translate(0px, ${i * 39}px)`, transition: "transform .35s" }}>
                <text className="v" x={4} y={24}>({p[0]}, {p[1]})</text>
                <rect x={X(p[0])} y={8} width={X(p[1]) - X(p[0])} height={22} rx="5" />
              </g>
            ))}
          </svg>
          <p className={tied.some(Boolean) ? "acc" : "muted"} style={{ fontSize: 15, lineHeight: 1.45 }}>
            {tied.some(Boolean)
              ? "Blue rows are tied under this comparator. std::sort is not stable, so it may output them in either order."
              : "No ties: the output order is fully determined."}
          </p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   1.3 Pitfall: strict weak ordering (<= crashes, missing tie-break is WA)
   ========================================================================== */
interface Student { name: string; score: number; }
const STUDENTS: Student[] = [
  { name: "dee", score: 75 }, { name: "ana", score: 90 }, { name: "eve", score: 90 },
  { name: "bo", score: 75 }, { name: "cy", score: 90 }, { name: "fay", score: 60 },
];
const fullLess = (a: Student, b: Student): boolean => (a.score !== b.score ? a.score > b.score : a.name < b.name);
const SWO_MODES: { value: string; label: string; body: string[]; less: (a: Student, b: Student) => boolean; verdict: string; text: string }[] = [
  {
    value: "geq",
    label: "a.score >= b.score",
    body: ["    return a.score >= b.score;            // comp(a, a) is true"],
    less: (a, b) => a.score >= b.score,
    verdict: "Runtime Error",
    text: "comp(a, a) must be false. sort trusts that to stop its inner loops, so with many equal scores (try 100 copies) it walks past the end of the array: a crash or silent garbage.",
  },
  {
    value: "gt",
    label: "a.score > b.score",
    body: ["    return a.score > b.score;             // ties left open"],
    less: (a, b) => a.score > b.score,
    verdict: "Wrong Answer",
    text: "This is a valid comparator, but ana, cy and eve are tied. std::sort may print them in any order, and the judge wants ties by name. It passes the sample and fails later.",
  },
  {
    value: "full",
    label: "score, then name",
    body: [
      "    if (a.score != b.score) return a.score > b.score;",
      "    return a.name < b.name;               // tie-break",
    ],
    less: fullLess,
    verdict: "Accepted",
    text: "Strict on every key, and no two students are equivalent. The output is the same on every compiler and every run.",
  },
];

function StrictOrderSlide() {
  const [mode, setMode] = useState("geq");
  const m = SWO_MODES.find((x) => x.value === mode) || SWO_MODES[0];
  const irreflexive = STUDENTS.every((s) => !m.less(s, s));
  const asym = STUDENTS.every((a) => STUDENTS.every((b) => a === b || !(m.less(a, b) && m.less(b, a))));
  let ties = 0;
  STUDENTS.forEach((a, i) => STUDENTS.forEach((b, j) => { if (i < j && !m.less(a, b) && !m.less(b, a)) ties += 1; }));
  const expected = STUDENTS.slice().sort((a, b) => (fullLess(a, b) ? -1 : 1));
  // A legal std::sort output for the ties-open comparator: ties in reverse name order.
  const shown = mode === "gt" ? STUDENTS.slice().sort((a, b) => (a.score !== b.score ? b.score - a.score : a.name < b.name ? 1 : -1)) : expected;
  const ok = m.verdict === "Accepted";
  const lines = [
    "struct Student { string name; int score; };",
    "sort(v.begin(), v.end(), [](const Student& a, const Student& b) {",
    ...m.body,
    "});",
  ];
  const rules: [string, boolean, string][] = [
    ["Irreflexive", irreflexive, irreflexive ? "comp(a, a) is false for every a." : "comp(a, a) is true: ana is before ana."],
    ["Asymmetric", asym, asym ? "comp(a, b) and comp(b, a) are never both true." : "ana before cy and cy before ana, at the same time."],
    ["Ties broken", ties === 0, ties === 0 ? "No two students are equivalent." : `${ties} pairs are equivalent. Fine only if their order does not matter.`],
  ];
  return (
    <Slide title="Strict weak ordering" lede="Sort students by score, high to low, ties by name. Two of these comparators fail on the judge.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1.1fr 0.9fr", gap: 24 }}>
        <div className="flex flex-col gap-3">
          <Seg options={SWO_MODES.map((x) => ({ value: x.value, label: x.label }))} value={mode} onChange={setMode} label="Comparator" />
          <CodeBlock title="ranking.cpp" lines={lines} active={-1} bad={ok ? [] : [2]} ctx={ok ? [2, 3] : []} size={13.5} />
          <div className="panel px-4 py-1">
            {rules.map(([name, good, why]) => (
              <div key={name} className="grid rule-b items-baseline" style={{ gridTemplateColumns: "118px 74px 1fr", gap: 10, padding: "8px 0", fontSize: 14.5 }}>
                <span style={{ fontWeight: 700 }}>{name}</span>
                <span className={good ? "good" : "bad"} style={{ fontWeight: 700 }}>{good ? "holds" : "broken"}</span>
                <span className="muted">{why}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 14, fontSize: 14 }}>
            <span className="muted">Judge expects</span>
            <span className="muted">Your program</span>
          </div>
          {expected.map((e, i) => {
            const got = shown[i];
            const same = got.name === e.name;
            return (
              <div key={e.name} className="grid mono" style={{ gridTemplateColumns: "1fr 1fr", gap: 14, fontSize: 15 }}>
                <span>{e.name} {e.score}</span>
                {mode === "geq" ? (
                  <span className="faint">{i === 0 ? "crashed" : "·"}</span>
                ) : (
                  <span className={same ? "" : "bad"} style={{ fontWeight: same ? 400 : 700 }}>{got.name} {got.score}{same ? "" : "  ✗"}</span>
                )}
              </div>
            );
          })}
          <div><span className={`verdict ${ok ? "good" : "bad"}`}>{m.verdict}</span></div>
          <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.5 }}>{m.text}</p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.1 Limits: n · q linear scans vs. q · log n binary searches
   ========================================================================== */
function SearchLimitsSlide() {
  const [e, setE] = useState(5);
  const n = Math.pow(10, e);
  const lg = Math.ceil(Math.log2(n));
  const linear = n * n;
  const binary = n * lg + n * lg;
  const tleLin = linear / RATE > 1;
  const tleBin = binary / RATE > 1;
  return (
    <Slide title="From n · q to q · log n" lede={`n = q = 10${sup(e)}: a linear scan per query against one sort plus a binary search per query. Drag n and find the cliff.`}>
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 390px", gap: 24 }}>
        <div className="panel p-5 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="muted mono">n = q = 10^</span>
            <input type="range" min={2} max={7} value={e} onChange={(ev) => setE(Number(ev.target.value))} className="flex-1" aria-label="Exponent of n" />
            <span className="mono" style={{ width: 36, textAlign: "right", fontWeight: 700 }}>{e}</span>
          </div>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <Stat label="Linear scans: n · q" value={fmtSci(linear)} tone={tleLin ? "bad" : ""} />
            <Stat label="Sort + binary search: (n + q) · log₂ n" value={fmtSci(binary)} tone={tleBin ? "bad" : "good"} />
          </div>
          <div>
            <div className="muted" style={{ fontSize: 14 }}>Halvings per query: ⌈log₂ 10{sup(e)}⌉ = {lg}</div>
            <div className="flex flex-wrap gap-1 mt-2" aria-hidden="true">
              {Array.from({ length: 30 }, (_, i) => (
                <span key={i} className={`dot ${i < lg ? "on" : ""}`} />
              ))}
            </div>
            <div className="faint mono mt-1" style={{ fontSize: 12 }}>30 dots = log₂ 10⁹</div>
          </div>
          <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.5 }}>
            Budget about 5 · 10⁸ simple operations per second. Each halving throws away half the candidates, so 10⁹ values need only 30 comparisons.
          </p>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="muted" style={{ fontSize: 14 }}>Linear scan per query</div>
          <div><span className={`verdict ${tleLin ? "bad" : "good"}`}>{tleLin ? "Time Limit Exceeded" : "Accepted"}</span></div>
          <div className="muted mt-2" style={{ fontSize: 14 }}>Sort once, binary search per query</div>
          <div><span className={`verdict ${tleBin ? "bad" : "good"}`}>{tleBin ? "Time Limit Exceeded" : "Accepted"}</span></div>
          <p className="muted mt-2" style={{ fontSize: 14.5, lineHeight: 1.5 }}>
            Typical limits are n, q ≤ 2 · 10⁵. The linear scan fails from 10⁵ on; the binary search is fine even at 10⁷.
          </p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.2 The monotone predicate: F … F T … T, find the first T
   ========================================================================== */
function PredicateSlide() {
  const [x, setX] = useState(8);
  const [strict, setStrict] = useState(false);
  const pred = BS_A.map((v) => (strict ? v > x : v >= x));
  const first = pred.indexOf(true) === -1 ? BS_A.length : pred.indexOf(true);
  return (
    <Slide title="Binary search finds a boundary" lede="On a sorted array, a[i] ≥ x is false, then true, and never flips back. Binary search finds where it turns true.">
      <div className="grid h-full" style={{ gridTemplateColumns: "0.85fr 1.15fr", gap: 32 }}>
        <div className="flex flex-col gap-5 justify-center">
          <div>
            <div style={{ fontWeight: 700, fontSize: 21 }}>A monotone predicate</div>
            <p className="muted mt-2" style={{ fontSize: 16.5, lineHeight: 1.55 }}>
              p(i) = (a[i] ≥ x) reads F F F … T T T on a sorted array. Any yes/no question with this shape can be binary searched.
            </p>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 21 }}>The invariant</div>
            <p className="muted mt-2" style={{ fontSize: 16.5, lineHeight: 1.55 }}>
              Keep p false everywhere left of lo and true from hi on. The first true index is always in [lo, hi]. Each step halves that range.
            </p>
          </div>
          <p className="mantra"><span>Search for the first true, not for x.</span></p>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <Seg options={[8, 4, 1, 21].map((v) => ({ value: v, label: `x = ${v}` }))} value={x} onChange={setX} label="Value x" />
            <Seg options={[{ value: false, label: "a[i] ≥ x" }, { value: true, label: "a[i] > x" }]} value={strict} onChange={setStrict} label="Predicate" />
          </div>
          <div className="muted mono" style={{ fontSize: 13 }}>a (sorted)</div>
          <ArraySVG values={BS_A.map(String)} cls={(i) => (i === first ? "cur" : "")} top={8} cw={46} ch={40} />
          <div className="muted mono" style={{ fontSize: 13 }}>p(i) = a[i] {strict ? ">" : "≥"} {x}</div>
          <PointerArraySVG
            values={pred.map((b) => (b ? "T" : "F"))}
            cls={(i) => (pred[i] ? "good" : "filled")}
            pointers={[{ i: first, label: "first true", kind: "good" }]}
            endSlot
            cw={46}
            ch={40}
            label="Predicate values"
          />
          <Note>
            {first < BS_A.length
              ? `The first true is at index ${first} (a[${first}] = ${BS_A[first]}). ${strict ? "This is upper_bound." : "This is lower_bound."} Everything before it is false.`
              : `p is false everywhere, so the answer is n = ${BS_A.length}: one past the end. Your code must handle this case.`}
          </Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.3 Animated: the lo / mid / hi loop (hand-written lower_bound)
   ========================================================================== */
const LB_PRESETS = [8, 4, 21, 1];

function LowerBoundSlide() {
  const [x, setX] = useState(8);
  const steps = useMemo(() => buildLowerSteps(BS_A, x), [x]);
  const st = useStepper(steps.length, x);
  const s = steps[st.i];
  return (
    <Slide title="The loop, step by step" lede="Half-open range [lo, hi). Each comparison throws away half of the candidates and keeps the invariant.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "540px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="first_geq.cpp" lines={LB_CODE} active={s.line} ctx={s.line >= 3 && s.line <= 5 ? [2] : []} size={13.5} />
            <Note>{s.note}</Note>
          </div>
          <div className="panel p-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>a, searching for x</span>
              <Seg options={LB_PRESETS.map((v) => ({ value: v, label: `x = ${v}` }))} value={x} onChange={setX} label="Value x" />
            </div>
            <PointerArraySVG values={BS_A.map(String)} cls={bsCls(s)} pointers={bsPointers(s, BS_A.length)} endSlot cw={46} ch={42} label="Array with lo, mid and hi" />
            <div className="grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
              <Stat label="lo" value={s.lo} tone="acc" />
              <Stat label="hi" value={s.hi} tone="acc" />
              <Stat label="Candidates" value={s.hi - s.lo} />
              <Stat label="Comparisons" value={s.cmp} />
            </div>
            <Legend items={[["active", "mid, compared now"], ["waiting", "still in [lo, hi)"], ["done", "discarded"], ["hit", "answer"]]} />
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.4 Pitfall: three one-character bugs (TLE, WA, RE)
   ========================================================================== */
const BUG_MODES: { value: string; label: string; bad: number }[] = [
  { value: "ok", label: "Correct", bad: -1 },
  { value: "loMid", label: "lo = mid", bad: 5 },
  { value: "hiMinus", label: "hi = mid − 1", bad: 4 },
  { value: "leq", label: "lo <= hi", bad: 2 },
];
interface BugRun { rows: { lo: number; hi: number; mid: number; v: string }[]; out: string; verdict: string; }

function runBug(a: number[], x: number, mode: string): BugRun {
  const rows: BugRun["rows"] = [];
  let lo = 0;
  let hi = a.length;
  while (mode === "leq" ? lo <= hi : lo < hi) {
    if (rows.length >= 12) return { rows, out: "never returns", verdict: "Time Limit Exceeded" };
    const mid = lo + Math.floor((hi - lo) / 2);
    if (mid >= a.length) {
      rows.push({ lo, hi, mid, v: "a[10] is out of bounds" });
      return { rows, out: "crashed", verdict: "Runtime Error" };
    }
    if (a[mid] >= x) hi = mode === "hiMinus" ? mid - 1 : mid;
    else lo = mode === "loMid" ? mid : mid + 1;
    rows.push({ lo, hi, mid, v: `a[${mid}] = ${a[mid]} ${a[mid] >= x ? "≥" : "<"} ${x}` });
  }
  const truth = lowerIdx(a, x);
  return { rows, out: String(lo), verdict: lo === truth ? "Accepted" : "Wrong Answer" };
}

function BugsSlide() {
  const [mode, setMode] = useState("loMid");
  const [x, setX] = useState(8);
  const run = useMemo(() => runBug(BS_A, x, mode), [x, mode]);
  const bad = BUG_MODES.find((b) => b.value === mode) || BUG_MODES[0];
  const lines = LB_CODE.slice();
  if (mode === "loMid") lines[5] = "        else lo = mid;                 // forgot the + 1";
  if (mode === "hiMinus") lines[4] = "        if (a[mid] >= x) hi = mid - 1; // drops the answer";
  if (mode === "leq") lines[2] = "    while (lo <= hi) {                 // closed-range habit";
  const ok = run.verdict === "Accepted";
  return (
    <Slide title="One character, three verdicts" lede="Each bug passes some tests. Switch the bug and the query, and read the trace.">
      <div className="grid h-full" style={{ gridTemplateColumns: "540px 1fr", gap: 24 }}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Seg options={BUG_MODES.map((b) => ({ value: b.value, label: b.label }))} value={mode} onChange={setMode} label="Bug" />
          </div>
          <CodeBlock title="first_geq.cpp" lines={lines} bad={bad.bad >= 0 ? [bad.bad] : []} size={13.5} />
          <div className="panel p-4" style={{ fontSize: 14.5, lineHeight: 1.5 }}>
            <span className="muted">Also watch </span>
            <span className="mono">mid = (lo + hi) / 2</span>
            <span className="muted">: with lo, hi near 2 · 10⁹ the sum overflows int. </span>
            <span className="mono">lo + (hi − lo) / 2</span>
            <span className="muted"> never does.</span>
          </div>
        </div>
        <div className="panel p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Trace on a = {"{"}{BS_A.join(", ")}{"}"}</span>
            <Seg options={[1, 8, 15, 21].map((v) => ({ value: v, label: `x = ${v}` }))} value={x} onChange={setX} label="Value x" />
          </div>
          <div className="mono" style={{ fontSize: 13.5 }}>
            <div className="grid muted rule-b" style={{ gridTemplateColumns: "48px 76px 76px 1fr", padding: "3px 0" }}>
              <span>mid</span><span>lo after</span><span>hi after</span><span>comparison</span>
            </div>
            {run.rows.slice(0, 8).map((r, i) => (
              <div key={i} className="grid rule-b" style={{ gridTemplateColumns: "48px 76px 76px 1fr", padding: "3px 0" }}>
                <span>{r.mid}</span><span>{minus(r.lo)}</span><span>{minus(r.hi)}</span><span className={r.v.includes("bounds") ? "bad" : "muted"}>{r.v}</span>
              </div>
            ))}
            {run.rows.length > 8 ? <div className="bad" style={{ padding: "3px 0" }}>… the same row repeats forever</div> : null}
          </div>
          <div className="flex items-center gap-4 mt-auto">
            <Stat label="Expected" value={lowerIdx(BS_A, x)} size={22} />
            <Stat label="Program returns" value={run.out} tone={ok ? "" : "bad"} size={22} />
            <span className={`verdict ${ok ? "good" : "bad"}`}>{run.verdict}</span>
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.1 lower_bound and upper_bound on an array with duplicates
   ========================================================================== */
const BOUNDS_CODE = [
  "vector<int> a = {1, 3, 3, 5, 8, 8, 8, 12, 15, 20};   // sorted",
  "auto lb = lower_bound(a.begin(), a.end(), x);       // first >= x",
  "auto ub = upper_bound(a.begin(), a.end(), x);       // first >  x",
  "int i = lb - a.begin();                             // iterator to index",
  "int copies = ub - lb;                               // how many x",
];

function BoundsSlide() {
  const [x, setX] = useState(8);
  const lb = lowerIdx(BS_A, x);
  const ub = upperIdx(BS_A, x);
  const n = BS_A.length;
  const note =
    lb === ub
      ? `${x} is not in a. Both iterators stop at index ${lb}${lb === n ? " = a.end(): every value is smaller" : `, where ${x} would be inserted to keep a sorted`}. copies = 0.`
      : `lower_bound stops at the first ${x} (index ${lb}); upper_bound stops just after the last one (index ${ub}). [${lb}, ${ub}) holds exactly the ${ub - lb} cop${ub - lb === 1 ? "y" : "ies"} of ${x}.`;
  return (
    <Slide title="lower_bound and upper_bound" lede="Both run the loop from 2.3 for you. They differ only in ≥ versus >, and that difference counts duplicates.">
      <div className="grid h-full" style={{ gridTemplateColumns: "600px 1fr", gap: 24 }}>
        <div className="flex flex-col gap-4">
          <CodeBlock title="bounds.cpp" lines={BOUNDS_CODE} ctx={[1, 2]} size={13} />
          <div className="panel p-4 flex flex-col gap-2" style={{ fontSize: 15.5, lineHeight: 1.5 }}>
            <p><span className="mono acc" style={{ fontWeight: 700 }}>lower_bound</span>: the first element ≥ x.</p>
            <p><span className="mono good" style={{ fontWeight: 700 }}>upper_bound</span>: the first element &gt; x.</p>
            <p className="muted">Both return iterators, and both return a.end() when no element qualifies. The array must be sorted by the same order you search with.</p>
          </div>
        </div>
        <div className="panel p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Pick x</span>
            <Seg options={[8, 3, 6, 0, 25].map((v) => ({ value: v, label: `x = ${v}` }))} value={x} onChange={setX} label="Value x" />
          </div>
          <PointerArraySVG
            values={BS_A.map(String)}
            cls={(i) => (i >= lb && i < ub ? "good" : "")}
            pointers={[{ i: lb, label: "lb", kind: "acc" }, { i: ub, label: "ub", kind: "good" }]}
            endSlot
            cw={40}
            ch={40}
            label="lower_bound and upper_bound positions"
          />
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <Stat label="lb − a.begin()" value={lb} tone="acc" />
            <Stat label="ub − a.begin()" value={ub} tone="good" />
            <Stat label="copies = ub − lb" value={ub - lb} />
          </div>
          <Note>{note}</Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.2 Four recipes, each with its boundary check
   ========================================================================== */
const RECIPES: { value: string; label: string; lines: string[] }[] = [
  {
    value: "has",
    label: "Is x present?",
    lines: [
      "auto it = lower_bound(a.begin(), a.end(), x);",
      "bool found = it != a.end() && *it == x;    // check end() first",
    ],
  },
  {
    value: "geq",
    label: "Smallest ≥ x",
    lines: [
      "auto it = lower_bound(a.begin(), a.end(), x);",
      "if (it == a.end()) cout << -1;             // every value < x",
      "else cout << *it;",
    ],
  },
  {
    value: "leq",
    label: "Largest ≤ x",
    lines: [
      "auto it = upper_bound(a.begin(), a.end(), x);",
      "if (it == a.begin()) cout << -1;           // every value > x",
      "else cout << *prev(it);                    // step back one",
    ],
  },
  {
    value: "less",
    label: "Count < x",
    lines: [
      "int cnt = lower_bound(a.begin(), a.end(), x) - a.begin();",
    ],
  },
];

function RecipesSlide() {
  const [r, setR] = useState("leq");
  const [x, setX] = useState(10);
  const recipe = RECIPES.find((q) => q.value === r) || RECIPES[0];
  const n = BS_A.length;
  const lb = lowerIdx(BS_A, x);
  const ub = upperIdx(BS_A, x);
  let active = 0;
  let out = "";
  let note = "";
  let target = -1;
  let ptrs: ArrayPointer[] = [];
  if (r === "has") {
    const found = lb < n && BS_A[lb] === x;
    active = 1;
    out = found ? "true" : "false";
    target = found ? lb : -1;
    ptrs = [{ i: lb, label: "it" }];
    note = lb === n ? `it == a.end(), so found is false. Reading *it here would be undefined behavior.` : `*it = ${BS_A[lb]} ${found ? "equals" : "is not"} ${x}, so found is ${out}.`;
  } else if (r === "geq") {
    active = lb === n ? 1 : 2;
    out = lb === n ? "-1" : String(BS_A[lb]);
    target = lb === n ? -1 : lb;
    ptrs = [{ i: lb, label: "it" }];
    note = lb === n ? `Every value is smaller than ${x}: it == a.end(). Print −1 instead of reading past the end.` : `The first value ≥ ${x} is a[${lb}] = ${BS_A[lb]}.`;
  } else if (r === "leq") {
    active = ub === 0 ? 1 : 2;
    out = ub === 0 ? "-1" : String(BS_A[ub - 1]);
    target = ub - 1;
    ptrs = ub === 0 ? [{ i: 0, label: "it", kind: "bad" }] : [{ i: ub, label: "it" }, { i: ub - 1, label: "prev(it)", kind: "good" }];
    note = ub === 0 ? `Every value is greater than ${x}: it == a.begin(), and prev(it) would point before the array. Print −1.` : `upper_bound finds the first value > ${x} at index ${ub}. One step back, a[${ub - 1}] = ${BS_A[ub - 1]} is the largest value ≤ ${x}.`;
  } else {
    active = 0;
    out = String(lb);
    ptrs = [{ i: lb, label: "lower_bound" }];
    note = lb === 0 ? `No value is smaller than ${x}: lower_bound returns a.begin(), so the count is 0.` : `Indices 0 to ${lb - 1} hold the values < ${x}. Their count is the index of lower_bound: ${lb}.`;
  }
  const cls = (i: number) => {
    if (r === "less") return i < lb ? "read" : "";
    return i === target ? "good" : "";
  };
  return (
    <Slide title="Four recipes and their edge cases" lede="Every recipe has one boundary to check: end() before *it, begin() before prev(it). Slide x past both ends.">
      <div className="grid h-full" style={{ gridTemplateColumns: "580px 1fr", gap: 24 }}>
        <div className="flex flex-col gap-4">
          <Seg options={RECIPES.map((q) => ({ value: q.value, label: q.label }))} value={r} onChange={setR} label="Recipe" />
          <CodeBlock title="recipes.cpp" lines={recipe.lines} active={active} size={14} />
          <Note>{note}</Note>
        </div>
        <div className="panel p-4 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="muted mono">x</span>
            <input type="range" min={0} max={22} value={x} onChange={(e) => setX(Number(e.target.value))} className="flex-1" aria-label="Value x" />
            <span className="mono" style={{ width: 28, textAlign: "right", fontWeight: 700 }}>{x}</span>
          </div>
          <PointerArraySVG values={BS_A.map(String)} cls={cls} pointers={ptrs} endSlot cw={40} ch={40} label="Array with the recipe's iterator" />
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Stat label="Output" value={minus(out)} tone={out === "-1" || out === "false" ? "bad" : "good"} />
            <Stat label="Cost" value="O(log n)" />
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.3 Containers: s.lower_bound(x) vs. std::lower_bound on a set
   ========================================================================== */
const CONT_MODES: { value: string; label: string; lines: string[]; bad: boolean }[] = [
  { value: "vec", label: "sorted vector", lines: ["sort(a.begin(), a.end());", "auto it = lower_bound(a.begin(), a.end(), x);   // O(log n)"], bad: false },
  { value: "mem", label: "set, member", lines: ["set<int> s;", "auto it = s.lower_bound(x);                      // O(log n)"], bad: false },
  { value: "std", label: "set, std::", lines: ["set<int> s;", "auto it = lower_bound(s.begin(), s.end(), x);   // O(n) !"], bad: true },
];
const CONT_ROWS: [string, string, string, string][] = [
  ["Per query", "O(log n)", "O(log n)", "O(n): iterators move one step at a time"],
  ["Insert / erase", "O(n): shifts elements", "O(log n)", "O(log n)"],
  ["Random access a[i]", "Yes", "No", "No"],
];

function ContainersSlide() {
  const [mode, setMode] = useState("std");
  const [e, setE] = useState(5);
  const n = 2 * Math.pow(10, e);
  const lg = Math.ceil(Math.log2(n));
  const col = CONT_MODES.findIndex((c) => c.value === mode);
  const m = CONT_MODES[col];
  const ops = m.bad ? n * n : n * lg;
  const tle = ops / RATE > 1;
  const cell = (k: number): React.CSSProperties => (k === col ? { background: "var(--accent-soft)", borderRadius: 4, padding: "0 6px" } : { padding: "0 6px" });
  return (
    <Slide title="lower_bound on a set" lede="A set keeps its values sorted, but its iterators cannot jump. Call the member function, never std::lower_bound on it.">
      <div className="flex flex-col h-full gap-4">
        <div className="panel px-5 py-3">
          <div className="grid" style={{ gridTemplateColumns: "170px 1fr 1fr 1.4fr", gap: 12, fontWeight: 700, fontSize: 15, paddingBottom: 6 }}>
            <span />
            {CONT_MODES.map((c, k) => <span key={c.value} className="mono" style={cell(k)}>{c.label}</span>)}
          </div>
          {CONT_ROWS.map((row) => (
            <div key={row[0]} className="grid rule-t" style={{ gridTemplateColumns: "170px 1fr 1fr 1.4fr", gap: 12, fontSize: 14.5, padding: "7px 0" }}>
              <span className="muted">{row[0]}</span>
              {row.slice(1).map((v, k) => <span key={k} style={cell(k)} className={k === 2 && row[0] === "Per query" ? "bad" : ""}>{v}</span>)}
            </div>
          ))}
        </div>
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "1fr 390px", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <Seg options={CONT_MODES.map((c) => ({ value: c.value, label: c.label }))} value={mode} onChange={setMode} label="Container and call" />
            <CodeBlock title="queries.cpp" lines={m.lines} bad={m.bad ? [1] : []} active={m.bad ? -1 : 1} size={14} />
            <p className="muted" style={{ fontSize: 15, lineHeight: 1.5 }}>
              Rule of thumb: static data, use a sorted vector. Inserts or erases between queries, use set or multiset and call s.lower_bound(x).
            </p>
          </div>
          <div className="panel p-5 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="muted mono" style={{ fontSize: 14 }}>n = q = 2 · 10^</span>
              <input type="range" min={3} max={6} value={e} onChange={(ev) => setE(Number(ev.target.value))} className="flex-1" aria-label="Size of n and q" />
              <span className="mono" style={{ fontWeight: 700 }}>{e}</span>
            </div>
            <Stat label="Iterator steps, all queries" value={fmtSci(ops)} tone={tle ? "bad" : "good"} />
            <div><span className={`verdict ${tle ? "bad" : "good"}`}>{tle ? "Time Limit Exceeded" : "Accepted"}</span></div>
            <p className="muted" style={{ fontSize: 14, lineHeight: 1.45 }}>
              std::lower_bound still makes O(log n) comparisons on a set, but each jump of k positions costs k increments.
            </p>
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.1 The problem: CSES 1620, Factory Machines, and its monotone predicate
   ========================================================================== */
const FACTORY_PRESETS: { label: string; k: number[]; t: number }[] = [
  { label: "k = 3 2 5, t = 7", k: [3, 2, 5], t: 7 },
  { label: "k = 4 6, t = 5", k: [4, 6], t: 5 },
  { label: "k = 5, t = 3", k: [5], t: 3 },
];
const madeBy = (k: number[], T: number): number => k.reduce((acc, ki) => acc + Math.floor(T / ki), 0);

function FactoryProblemSlide() {
  const [p, setP] = useState(0);
  const [sel, setSel] = useState(8);
  const { k, t } = FACTORY_PRESETS[p];
  const hi = Math.min(...k) * t;
  const Ts = Array.from({ length: hi + 1 }, (_, T) => T);
  const made = Ts.map((T) => madeBy(k, T));
  const answer = made.findIndex((v) => v >= t);
  const T = Math.min(sel, hi);
  const parts = k.map((ki) => Math.floor(T / ki));
  const pick = (j: number) => { setP(j); setSel(Math.min(sel, Math.min(...FACTORY_PRESETS[j].k) * FACTORY_PRESETS[j].t)); };
  return (
    <Slide title="Search the answer, not the array" lede="There is no sorted array here. Ask a yes/no question about each candidate answer, and the yes/no row is monotone.">
      <div className="grid h-full" style={{ gridTemplateColumns: "430px 1fr", gap: 24 }}>
        <div className="panel p-5 flex flex-col gap-3">
          <div style={{ fontWeight: 700, fontSize: 18 }}>CSES 1620, Factory Machines</div>
          <p style={{ fontSize: 15.5, lineHeight: 1.5 }}>
            n machines work in parallel. Machine i makes one product every kᵢ seconds. What is the shortest time to make t products?
          </p>
          <p className="muted mono" style={{ fontSize: 13.5 }}>n ≤ 2 · 10⁵, kᵢ, t ≤ 10⁹</p>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><div className="muted" style={{ fontSize: 13 }}>Input</div><div className="sample mono">{"3 7\n3 2 5"}</div></div>
            <div><div className="muted" style={{ fontSize: 13 }}>Output</div><div className="sample mono">8</div></div>
          </div>
          <p className="muted" style={{ fontSize: 15, lineHeight: 1.5 }}>
            Simulating second by second can take 10¹⁸ steps. Instead ask: can we finish by time T? With more time you never make fewer products.
          </p>
        </div>
        <div className="panel p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Click a time T</span>
            <Seg options={FACTORY_PRESETS.map((x, j) => ({ value: j, label: x.label }))} value={p} onChange={pick} label="Input" />
          </div>
          <div className="muted mono" style={{ fontSize: 13 }}>made(T) = Σ ⌊T / kᵢ⌋, for T = 0 … {hi}</div>
          <ArraySVG values={made.map(String)} cls={(i) => (i === T ? "cur" : made[i] >= t ? "good" : "filled")} onCell={setSel} top={8} cw={34} ch={36} gap={4} maxWidth={620} />
          <div className="muted mono" style={{ fontSize: 13 }}>check(T) = made(T) ≥ {t}</div>
          <PointerArraySVG
            values={made.map((v) => (v >= t ? "T" : "F"))}
            cls={(i) => (made[i] >= t ? "good" : "filled")}
            pointers={[{ i: answer, label: `answer = ${answer}`, kind: "good" }]}
            onCell={setSel}
            cw={34}
            ch={36}
            gap={4}
            maxWidth={620}
            label="check(T) for every T"
          />
          <Note>
            {`made(${T}) = ${k.map((ki) => `⌊${T}/${ki}⌋`).join(" + ")} = ${parts.join(" + ")} = ${made[T]}, which is ${made[T] >= t ? "≥" : "<"} t = ${t}. `}
            {made[T] >= t ? `${T} seconds are enough.` : `${T} seconds are not enough.`}
          </Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.2 Animated: binary search on the time T, with check(mid) live
   ========================================================================== */
const FACTORY_CODE = [
  "bool check(long long T) {              // t products by time T?",
  "    long long made = 0;",
  "    for (int i = 0; i < n; i++) {",
  "        made += T / k[i];",
  "        if (made >= t) return true;    // stop early: no overflow",
  "    }",
  "    return false;",
  "}",
  "",
  "long long lo = 0, hi = (long long) kmin * t;   // check(hi) is true",
  "while (lo < hi) {",
  "    long long mid = lo + (hi - lo) / 2;",
  "    if (check(mid)) hi = mid;          // mid works: answer <= mid",
  "    else lo = mid + 1;                 // mid fails: answer > mid",
  "}",
  "cout << lo << '\\n';",
];

interface FactoryStep { line: number; note: string; lo: number; hi: number; mid?: number; checked: (boolean | null)[]; calls: number; done?: boolean; final?: boolean; }

function buildFactorySteps(k: number[], t: number): FactoryStep[] {
  const steps: FactoryStep[] = [];
  const kmin = Math.min(...k);
  let lo = 0;
  let hi = kmin * t;
  let calls = 0;
  const checked: (boolean | null)[] = Array(hi + 1).fill(null);
  const snap = (line: number, note: string, extra?: Partial<FactoryStep>) => steps.push({ line, note, lo, hi, calls, checked: checked.slice(), ...(extra || {}) });
  snap(-1, `Press Play or ↓ to binary search the time T for k = {${k.join(", ")}}, t = ${t}.`);
  snap(9, `lo = 0, hi = min(k) · t = ${kmin} · ${t} = ${hi}. The fastest machine alone makes t products by then, so check(hi) is true.`);
  while (lo < hi) {
    snap(10, `lo = ${lo} < hi = ${hi}: the answer is somewhere in [${lo}, ${hi}].`);
    const mid = lo + Math.floor((hi - lo) / 2);
    snap(11, `mid = ${lo} + (${hi} − ${lo}) / 2 = ${mid}.`, { mid });
    const terms: string[] = [];
    const vals: number[] = [];
    let made = 0;
    for (const ki of k) {
      const q = Math.floor(mid / ki);
      made += q;
      terms.push(`⌊${mid}/${ki}⌋`);
      vals.push(q);
      if (made >= t) break;
    }
    const ok = made >= t;
    const early = ok && vals.length < k.length;
    calls += 1;
    checked[mid] = ok;
    snap(12, `check(${mid}): ${terms.join(" + ")} = ${vals.join(" + ")} = ${made} ${ok ? "≥" : "<"} ${t}${early ? ", stopped early" : ""}. ${ok ? "true" : "false"}.`, { mid });
    if (ok) {
      hi = mid;
      snap(12, `${mid} seconds are enough, so the answer is at most ${mid}. hi = ${mid}.`, { mid });
    } else {
      lo = mid + 1;
      snap(13, `${mid} seconds are not enough, so the answer is more than ${mid}. lo = ${mid + 1}.`, { mid });
    }
  }
  snap(10, `lo = hi = ${lo}: one candidate left, the loop stops.`, { done: true });
  snap(15, `Print ${lo}.`, { done: true });
  snap(-1, `Done: answer ${lo} after ${calls} calls to check. With hi up to 10¹⁸ it is about 60 calls of O(n) each.`, { done: true, final: true });
  return steps;
}

function FactorySearchSlide() {
  const [p, setP] = useState(0);
  const { k, t } = FACTORY_PRESETS[p];
  const steps = useMemo(() => buildFactorySteps(k, t), [k, t]);
  const st = useStepper(steps.length, p);
  const s = steps[st.i];
  const hiMax = s.checked.length - 1;
  const cls = (T: number) => {
    if (s.done && T === s.lo) return "good";
    if (T === s.mid && !s.done) return "cur";
    if (s.checked[T] === true) return T >= s.lo && T <= s.hi ? "good" : "good dim";
    if (s.checked[T] === false) return "filled dim";
    return T >= s.lo && T <= s.hi ? "read" : "dim";
  };
  const values = s.checked.map((c, T) => (c === null ? "·" : String(madeBy(k, T))));
  const ptrs: ArrayPointer[] = s.done
    ? [{ i: s.lo, label: "answer", kind: "good" }]
    : [{ i: s.lo, label: "lo" }, { i: s.hi, label: "hi" }, ...(s.mid !== undefined ? [{ i: s.mid, label: "mid", kind: "mut" }] : [])];
  return (
    <Slide title="Binary search over time" lede="The same loop as 2.3, but the array is implicit: check(mid) computes each cell on demand.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "560px 1fr", gap: 24 }}>
          <CodeBlock title="factory.cpp" lines={FACTORY_CODE} active={s.line} ctx={s.line === 12 ? [0, 1, 2, 3, 4, 5, 6, 7] : []} size={13} />
          <div className="flex flex-col gap-3 min-h-0">
            <div className="panel p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span style={{ fontWeight: 700, fontSize: 16.5 }}>T = 0 … {hiMax}</span>
                <Seg options={FACTORY_PRESETS.map((x, j) => ({ value: j, label: x.label }))} value={p} onChange={setP} label="Input" />
              </div>
              <PointerArraySVG values={values} cls={cls} pointers={ptrs} cw={30} ch={34} gap={4} maxWidth={580} label="Candidate times with lo, mid and hi" />
              <div className="grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                <Stat label="lo" value={s.lo} tone="acc" size={22} />
                <Stat label="hi" value={s.hi} tone="acc" size={22} />
                <Stat label="check calls" value={s.calls} size={22} />
              </div>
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
   4.3 Pitfall: the hi bound and overflow inside check (64-bit simulation)
   ========================================================================== */
const OVF_TESTS: { value: string; label: string; n: number; k: number; t: number }[] = [
  { value: "slow", label: "n = 1, k = 10⁹", n: 1, k: 1e9, t: 1e9 },
  { value: "many", label: "n = 2·10⁵, k = 1", n: 200000, k: 1, t: 1e9 },
  { value: "both", label: "n = 2·10⁵, k = 10⁹", n: 200000, k: 1e9, t: 1e9 },
];
const OVF_MODES: { value: string; label: string }[] = [
  { value: "h9", label: "hi = 1e9" },
  { value: "nocap", label: "hi = 1e18, no early stop" },
  { value: "ok", label: "hi = kmin · t, early stop" },
];
const OVF_TEXT: Record<string, string> = {
  h9: "hi must be an answer that surely works. One slow machine needs k · t = 10¹⁸ seconds, far above 10⁹, so the search can only return hi and prints a wrong time.",
  nocap: "hi = 10¹⁸ is safe, but check sums n terms of up to 10¹⁸ each. 2 · 10⁵ · 5 · 10¹⁷ = 10²³ does not fit in a long long (about 9.2 · 10¹⁸): made wraps around and check lies.",
  ok: "hi = kmin · t ≤ 10¹⁸ always works. check returns as soon as made ≥ t, so made never exceeds t + 10¹⁸ and fits in a long long.",
};

function ovfRun(test: { n: number; k: number; t: number }, mode: string): { out: bigint; truth: bigint; iters: number; wrapped: bigint | null } {
  const Z = BigInt(0);
  const ONE = BigInt(1);
  const TWO = BigInt(2);
  const n = BigInt(test.n);
  const k = BigInt(test.k);
  const t = BigInt(test.t);
  const truth = ((t + n - ONE) / n) * k;
  let lo = Z;
  let hi = mode === "h9" ? BigInt(1e9) : mode === "nocap" ? BigInt(1e18) : k * t;
  let iters = 0;
  let wrapped: bigint | null = null;
  while (lo < hi) {
    const mid = lo + (hi - lo) / TWO;
    const exact = n * (mid / k);
    let made = exact;
    if (mode === "nocap") {
      made = BigInt.asIntN(64, exact);
      if (made !== exact && wrapped === null) wrapped = made;
    }
    if (made >= t) hi = mid;
    else lo = mid + ONE;
    iters += 1;
  }
  return { out: lo, truth, iters, wrapped };
}

const fmtBig = (x: bigint): string => minus(x.toLocaleString("en-US"));

function OverflowSlide() {
  const [test, setTest] = useState("many");
  const [mode, setMode] = useState("nocap");
  const tc = OVF_TESTS.find((x) => x.value === test) || OVF_TESTS[0];
  const run = useMemo(() => ovfRun(tc, mode), [tc, mode]);
  const ok = run.out === run.truth;
  const lines = [
    mode === "h9" ? "long long lo = 0, hi = 1e9;              // a guess" : mode === "nocap" ? "long long lo = 0, hi = 1e18;             // safe upper bound" : "long long lo = 0, hi = (long long) kmin * t;   // always works",
    "bool check(long long T) {",
    "    long long made = 0;",
    "    for (int i = 0; i < n; i++) {",
    "        made += T / k[i];",
    "        if (made >= t) return true;      // stop early",
    "    }",
    "    return made >= t;",
    "}",
  ];
  const bad = mode === "h9" ? [0] : mode === "nocap" ? [4] : [];
  return (
    <Slide title="Choosing hi, and overflow inside check" lede="All tests have t = 10⁹. Pick a test and a version, and the 64-bit search runs for real.">
      <div className="flex flex-col h-full gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2"><span className="muted" style={{ fontSize: 14 }}>Test</span><Seg options={OVF_TESTS.map((x) => ({ value: x.value, label: x.label }))} value={test} onChange={setTest} label="Test case" /></div>
          <div className="flex items-center gap-2"><span className="muted" style={{ fontSize: 14 }}>Version</span><Seg options={OVF_MODES} value={mode} onChange={setMode} label="Version of the code" /></div>
        </div>
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "600px 1fr", gap: 24 }}>
          <CodeBlock title="factory.cpp" lines={lines} bad={bad} strike={mode === "nocap" ? [5] : []} active={mode === "ok" ? 0 : -1} size={13.5} />
          <div className="panel p-5 flex flex-col gap-3">
            <Stat label="Correct answer" value={fmtBig(run.truth)} size={22} />
            <Stat label="Program prints" value={fmtBig(run.out)} tone={ok ? "" : "bad"} size={22} />
            <div className="flex items-center gap-3">
              <span className={`verdict ${ok ? "good" : "bad"}`}>{ok ? "Accepted" : "Wrong Answer"}</span>
              <span className="muted" style={{ fontSize: 14 }}>{run.iters} iterations</span>
            </div>
            {run.wrapped !== null ? (
              <p className="bad mono" style={{ fontSize: 13.5 }}>first wrap: made = {fmtBig(run.wrapped)}</p>
            ) : null}
            <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.5 }}>{OVF_TEXT[mode]}</p>
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.4 Recognizing the pattern: first true or last true
   ========================================================================== */
const PATTERNS: { value: string; label: string; src: string; answer: string; check: string; why: string; range: string; last: boolean }[] = [
  { value: "factory", label: "Factory", src: "CSES 1620", answer: "the time T", check: "Σ ⌊T / kᵢ⌋ ≥ t", why: "More time never makes fewer products.", range: "lo = 0, hi = kmin · t", last: false },
  { value: "division", label: "Array Division", src: "CSES 1085", answer: "the largest piece sum S", check: "cut greedily into pieces with sum ≤ S; at most k pieces", why: "A larger limit S never needs more pieces.", range: "lo = max(x), hi = Σ x", last: false },
  { value: "koko", label: "Koko Bananas", src: "LeetCode 875", answer: "the speed v", check: "Σ ⌈pᵢ / v⌉ ≤ h", why: "Eating faster never takes more hours.", range: "lo = 1, hi = max(p)", last: false },
  { value: "cows", label: "Aggressive Cows", src: "SPOJ AGGRCOW", answer: "the minimum gap d (maximize it)", check: "place cows left to right, each ≥ d after the last; at least c fit", why: "A smaller gap is always easier to achieve.", range: "lo = 0, hi = max(x) − min(x)", last: true },
];
const FIRST_TRUE = [
  "while (lo < hi) {",
  "    long long mid = lo + (hi - lo) / 2;",
  "    if (check(mid)) hi = mid;            // keep mid",
  "    else lo = mid + 1;",
  "}",
  "// lo = first value where check is true",
];
const LAST_TRUE = [
  "while (lo < hi) {",
  "    long long mid = lo + (hi - lo + 1) / 2;  // round up",
  "    if (check(mid)) lo = mid;                // keep mid",
  "    else hi = mid - 1;",
  "}",
  "// lo = last value where check is true",
];

function PatternSlide() {
  const [v, setV] = useState("factory");
  const pt = PATTERNS.find((x) => x.value === v) || PATTERNS[0];
  const strip = Array.from({ length: 12 }, (_, i) => (pt.last ? i <= 6 : i >= 5));
  const ans = pt.last ? 6 : 5;
  const rows: [string, string][] = [["Answer", pt.answer], ["check(x)", pt.check], ["Monotone because", pt.why], ["Range", pt.range]];
  return (
    <Slide title="Recognizing binary search on the answer" lede="Minimize or maximize a number, and checking one candidate is easy. Pick a problem and fill in the four blanks.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div className="flex flex-col gap-3">
          <Seg options={PATTERNS.map((x) => ({ value: x.value, label: x.label }))} value={v} onChange={setV} label="Problem" />
          <div className="panel px-5 py-2">
            <div className="muted mono rule-b" style={{ fontSize: 13, padding: "6px 0" }}>{pt.src}</div>
            {rows.map(([a, b]) => (
              <div key={a} className="grid rule-b" style={{ gridTemplateColumns: "150px 1fr", gap: 12, padding: "9px 0", fontSize: 15.5, lineHeight: 1.45 }}>
                <span className="muted">{a}</span>
                <span className={a === "check(x)" || a === "Range" ? "mono" : ""} style={{ fontSize: a === "check(x)" || a === "Range" ? 14 : 15.5 }}>{b}</span>
              </div>
            ))}
          </div>
          <p className="mantra" style={{ fontSize: 24 }}><span>If x works, does every larger x work?</span></p>
        </div>
        <div className="panel p-4 flex flex-col gap-3">
          <span style={{ fontWeight: 700, fontSize: 17 }}>{pt.last ? "T … T F … F: find the last true" : "F … F T … T: find the first true"}</span>
          <PointerArraySVG values={strip.map((b) => (b ? "T" : "F"))} cls={(i) => (strip[i] ? "good" : "filled")} pointers={[{ i: ans, label: "answer", kind: "good" }]} cw={40} ch={36} label="Shape of check over candidate answers" />
          <CodeBlock title={pt.last ? "last_true.cpp" : "first_true.cpp"} lines={pt.last ? LAST_TRUE : FIRST_TRUE} ctx={[1, 2]} size={13.5} />
          <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.5 }}>
            {pt.last
              ? "Round mid up. With lo = mid and mid rounded down, lo = 4, hi = 5 gives mid = 4 forever."
              : "Minimize: a working mid stays a candidate, so hi = mid. A failing mid is out, so lo = mid + 1."}
          </p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   5.1 Checklist, applied to a chosen problem
   ========================================================================== */
const CHECK_EXAMPLES = [
  { value: "array", label: "lower_bound by hand" },
  { value: "factory", label: "Factory Machines" },
  { value: "division", label: "Array Division" },
];
const CHECK_STEPS: { q: string; d: string; ex: Record<string, string> }[] = [
  { q: "Is the predicate monotone?", d: "If x works, every larger x must work too (or every smaller).", ex: { array: "a sorted, so a[i] ≥ x stays true", factory: "more time, never fewer products", division: "larger S, never more pieces" } },
  { q: "Pick lo and hi", d: "The answer must lie in [lo, hi], and hi must surely work.", ex: { array: "lo = 0, hi = n (n means none)", factory: "lo = 0, hi = kmin · t", division: "lo = max(x), hi = Σ x" } },
  { q: "Write check(x) in O(n)", d: "Usually one pass: a sum or a greedy.", ex: { array: "a[mid] >= x, O(1)", factory: "Σ T / kᵢ ≥ t, stop early", division: "greedy cuts, count ≤ k" } },
  { q: "First true or last true?", d: "Minimize: hi = mid. Maximize: lo = mid and round mid up.", ex: { array: "first true: hi = mid", factory: "first true: hi = mid", division: "first true: hi = mid" } },
  { q: "Guard against overflow", d: "long long, lo + (hi − lo) / 2, and stop sums early.", ex: { array: "int is enough for indices", factory: "made stops at t; hi ≤ 10¹⁸", division: "Σ x ≤ 2 · 10¹⁴: long long" } },
];

function ChecklistSlide() {
  const [ex, setEx] = useState("factory");
  return (
    <Slide title="The binary search checklist" lede="Five questions before you write the loop. Pick a problem to see the answers.">
      <div className="flex flex-col gap-3 h-full">
        <Seg options={CHECK_EXAMPLES} value={ex} onChange={setEx} label="Example problem" />
        <div className="panel px-5 py-1">
          {CHECK_STEPS.map((c, i) => (
            <div key={c.q} className="grid rule-b items-center" style={{ gridTemplateColumns: "44px 440px 1fr", gap: 18, padding: "8px 0" }}>
              <span className="mono acc" style={{ fontSize: 24, fontWeight: 700 }}>{i + 1}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 18 }}>{c.q}</div>
                <div className="muted" style={{ fontSize: 14.5, lineHeight: 1.4, marginTop: 2 }}>{c.d}</div>
              </div>
              <div className="mono" style={{ fontSize: 15, background: "var(--sheet2)", borderRadius: 6, padding: "9px 14px" }}>{c.ex[ex]}</div>
            </div>
          ))}
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   5.2 Practice and next steps (always the last slide)
   ========================================================================== */
const CSES_LIST = [
  { id: 1621, name: "Distinct Numbers", why: "Sort, then compare neighbours (1.1)." },
  { id: 1084, name: "Apartments", why: "Sort both lists, then match them in one pass." },
  { id: 1091, name: "Concert Tickets", why: "multiset, upper_bound, then step back with prev." },
  { id: 1620, name: "Factory Machines", why: "Today's search on the answer (4.2). Mind the overflow." },
  { id: 1085, name: "Array Division", why: "Same loop, a greedy check." },
];
const LEETCODE_LIST = [
  { id: 704, name: "Binary Search", slug: "binary-search" },
  { id: 34, name: "Find First and Last Position of Element in Sorted Array", slug: "find-first-and-last-position-of-element-in-sorted-array" },
  { id: 875, name: "Koko Eating Bananas", slug: "koko-eating-bananas" },
];

function PracticeSlide() {
  return (
    <Slide title="Practice and next steps" lede="Solve these in order. Each one adds exactly one new idea.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1.35fr 1fr", gap: 24 }}>
        <div className="panel p-5 flex flex-col">
          <div className="flex items-baseline justify-between rule-b pb-2">
            <span style={{ fontWeight: 700, fontSize: 18 }}>CSES Problem Set, Sorting and Searching</span>
            <a className="link flex items-center gap-1" href="https://cses.fi/problemset/" target="_blank" rel="noreferrer" style={{ fontSize: 14 }}>cses.fi <ExternalLink size={13} /></a>
          </div>
          {CSES_LIST.map((p, i) => (
            <div key={p.id} className="grid rule-b items-baseline" style={{ gridTemplateColumns: "28px 190px 1fr", gap: 12, padding: "10px 0" }}>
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
                <a key={p.id} className="link" href={`https://leetcode.com/problems/${p.slug}/`} target="_blank" rel="noreferrer" style={{ fontSize: 15, alignSelf: "flex-start", lineHeight: 1.4 }}>
                  {p.id}. {p.name}
                </a>
              ))}
            </div>
          </div>
          <div className="panel p-5">
            <div style={{ fontWeight: 700, fontSize: 18 }}>Codeforces</div>
            <p className="muted mt-2" style={{ fontSize: 15, lineHeight: 1.5 }}>
              Filter by the binary search tag at rating 800 to 1300, sort by number solved, and work down the list.
            </p>
            <a className="link flex items-center gap-1 mt-2" href="https://codeforces.com/problemset?tags=binary%20search,800-1300" target="_blank" rel="noreferrer" style={{ fontSize: 15, width: "fit-content" }}>
              Open the filtered problemset <ExternalLink size={13} />
            </a>
          </div>
          <div className="note">
            Before next class: solve 1621, 1620 and 1085. Next lecture: prefix sums and two pointers.
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   Slide registry: one row per slide, in order. s = section id (0 = title),
   code = "section.k" shown in the footer, anim = has a step animation.
   ========================================================================== */
type AnySlideProps = { jumpSection?: (sid: number) => void };

// anim: the slide has a step animation (Play / ↓ / Space); the top rail marks it.
const SLIDES: Array<{ s: number; code: string; C: React.ComponentType<AnySlideProps>; anim?: boolean }> = [
  { s: 0, code: "", C: TitleSlide as React.ComponentType<AnySlideProps> },
  { s: 1, code: "1.1", C: DistinctSlide, anim: true },
  { s: 1, code: "1.2", C: ComparatorSlide },
  { s: 1, code: "1.3", C: StrictOrderSlide },
  { s: 2, code: "2.1", C: SearchLimitsSlide },
  { s: 2, code: "2.2", C: PredicateSlide },
  { s: 2, code: "2.3", C: LowerBoundSlide, anim: true },
  { s: 2, code: "2.4", C: BugsSlide },
  { s: 3, code: "3.1", C: BoundsSlide },
  { s: 3, code: "3.2", C: RecipesSlide },
  { s: 3, code: "3.3", C: ContainersSlide },
  { s: 4, code: "4.1", C: FactoryProblemSlide },
  { s: 4, code: "4.2", C: FactorySearchSlide, anim: true },
  { s: 4, code: "4.3", C: OverflowSlide },
  { s: 4, code: "4.4", C: PatternSlide },
  { s: 5, code: "5.1", C: ChecklistSlide },
  { s: 5, code: "5.2", C: PracticeSlide },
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

export default function BinarySearchDeck() {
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
