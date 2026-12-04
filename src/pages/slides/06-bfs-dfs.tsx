/**
 * Graph traversal: BFS and DFS
 * Interactive lecture slides for a university competitive programming course.
 *
 * Built from skills/slides-maker/assets/deck-template.tsx. Everything above the
 * "EXAMPLE SLIDES" banner is the shared deck chassis copied verbatim from
 * src/pages/slides/07-dynamic-programming.tsx: keep it as is. Everything below
 * the banner is placeholder content: replace it with the slides for your topic.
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
   Course structure
   ========================================================================== */
const SECTIONS: Section[] = [
  { id: 1, name: "Graphs and how to store them", short: "Representation", minutes: 20 },
  { id: 2, name: "BFS and shortest paths", short: "BFS", minutes: 30 },
  { id: 3, name: "DFS and connected components", short: "DFS", minutes: 25 },
  { id: 4, name: "Grids and flood fill", short: "Grids", minutes: 15 },
  { id: 5, name: "Summary and practice", short: "Summary", minutes: 10 },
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
const LIBNAMES = new Set(["vector", "map", "string", "std", "size_t", "INT_MAX", "cin", "cout", "queue", "pair"]);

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
   Graph visual (topic-specific): vertices are round .tn nodes, edges are .te
   lines. Vertices are numbered 1..n, as in contest input.
   ========================================================================== */
interface GraphDef { n: number; pos: [number, number][]; edges: [number, number][]; w: number; h: number; }
interface GraphSVGProps {
  g: GraphDef; edges?: [number, number][];
  nodeCls?: (v: number) => string; edgeCls?: (a: number, b: number) => string;
  sub?: (v: number) => string | null; directed?: boolean;
  onNode?: (v: number) => void; height?: number; r?: number; label?: string;
}

function GraphSVG({ g, edges, nodeCls = () => "", edgeCls = () => "", sub = () => null, directed = false, onNode, height = 260, r = 17, label = "Graph" }: GraphSVGProps) {
  const uid = useMemo(() => "e" + Math.random().toString(36).slice(2, 9), []);
  const P = (v: number) => g.pos[v - 1];
  const list = edges || g.edges;
  return (
    <svg viewBox={`0 0 ${g.w} ${g.h}`} width="100%" height={height} preserveAspectRatio="xMidYMid meet" role="img" aria-label={label} style={{ display: "block" }}>
      {directed ? (
        <defs>
          {["mut", "acc"].map((k) => (
            <marker key={k} id={`${uid}-${k}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" className={`mk-${k}`} />
            </marker>
          ))}
        </defs>
      ) : null}
      {list.map(([a, b], k) => {
        const [x1, y1] = P(a);
        const [x2, y2] = P(b);
        const cls = edgeCls(a, b);
        const L = Math.hypot(x2 - x1, y2 - y1) || 1;
        const cut = directed ? r + 3 : 0;
        return (
          <line
            key={`e${k}`}
            className={`te ${cls}`}
            x1={x1}
            y1={y1}
            x2={x2 - ((x2 - x1) * cut) / L}
            y2={y2 - ((y2 - y1) * cut) / L}
            markerEnd={directed ? `url(#${uid}-${cls.includes("live") ? "acc" : "mut"})` : undefined}
          />
        );
      })}
      {Array.from({ length: g.n }, (_, i) => i + 1).map((v) => {
        const [x, y] = P(v);
        const s = sub(v);
        return (
          <g key={`v${v}`} className={`tn ${nodeCls(v)}`} onClick={onNode ? () => onNode(v) : undefined} style={{ cursor: onNode ? "pointer" : "default" }}>
            <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={r} />
            <text x={x} y={y + 4.5} textAnchor="middle">{v}</text>
            {s !== null ? <text className="val" x={x} y={y + r + 13} textAnchor="middle">{s}</text> : null}
          </g>
        );
      })}
    </svg>
  );
}

/* ############################################################################
   SLIDES: BFS and DFS
   ######################################################################### */

/* ============================================================================
   Shared graphs and reference algorithms (used by several slides)
   ========================================================================== */
// Graph A: connected, 8 vertices, 10 edges. BFS layers from 1: {1} {2,3} {4,5} {6,7} {8}.
const G_A: GraphDef = {
  n: 8, w: 560, h: 300,
  pos: [[45, 150], [155, 60], [155, 240], [285, 120], [285, 250], [410, 60], [410, 200], [520, 130]],
  edges: [[1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 6], [4, 7], [5, 7], [6, 8], [7, 8]],
};
// Graph B: 10 vertices in 4 components {1,3,6,9} {2,5} {4,7,8} {10}.
const G_B: GraphDef = {
  n: 10, w: 560, h: 300,
  pos: [[60, 80], [290, 60], [170, 60], [290, 200], [400, 60], [60, 220], [380, 260], [420, 160], [170, 200], [510, 220]],
  edges: [[1, 3], [2, 5], [1, 6], [4, 7], [3, 9], [7, 8], [4, 8]],
};
// Graph C: a ladder of triangles. Same-layer edges (2-3, 4-5) break "mark on pop".
const G_C: GraphDef = {
  n: 6, w: 560, h: 300,
  pos: [[60, 150], [190, 70], [190, 230], [340, 70], [340, 230], [480, 150]],
  edges: [[1, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5], [4, 6], [5, 6]],
};
// A path: the deepest possible recursion for its size.
const G_P: GraphDef = {
  n: 6, w: 560, h: 300,
  pos: [[50, 110], [142, 200], [234, 110], [326, 200], [418, 110], [510, 200]],
  edges: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
};
// No edges at all: every vertex is its own component.
const G_E: GraphDef = {
  n: 5, w: 560, h: 300,
  pos: [[70, 150], [175, 150], [280, 150], [385, 150], [490, 150]],
  edges: [],
};

function adjOf(g: GraphDef): number[][] {
  const adj = Array.from({ length: g.n + 1 }, () => [] as number[]);
  g.edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  return adj;
}

function bfs(g: GraphDef, s: number): { dist: number[]; par: number[] } {
  const adj = adjOf(g);
  const dist = Array(g.n + 1).fill(-1) as number[];
  const par = Array(g.n + 1).fill(0) as number[];
  const q = [s];
  dist[s] = 0;
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    adj[u].forEach((v) => {
      if (dist[v] === -1) { dist[v] = dist[u] + 1; par[v] = u; q.push(v); }
    });
  }
  return { dist, par };
}

function dfsParents(g: GraphDef, s: number): number[] {
  const adj = adjOf(g);
  const vis = Array(g.n + 1).fill(false) as boolean[];
  const par = Array(g.n + 1).fill(0) as number[];
  const rec = (u: number) => {
    vis[u] = true;
    adj[u].forEach((v) => { if (!vis[v]) { par[v] = u; rec(v); } });
  };
  rec(s);
  return par;
}

// Walks par[] back from t; empty when t was never reached.
function pathTo(par: number[], s: number, t: number): number[] {
  if (t !== s && par[t] === 0) return [];
  const p = [t];
  for (let v = t; v !== s; v = par[v]) p.push(par[v]);
  return p.reverse();
}

const onPath = (path: number[], a: number, b: number): boolean =>
  path.some((v, i) => i > 0 && ((path[i - 1] === a && v === b) || (path[i - 1] === b && v === a)));

const showDist = (d: number): string => minus(d);

/* ============================================================================
   Slide 0: title (BFS layers expanding on Graph A)
   ========================================================================== */
const TITLE_BFS = bfs(G_A, 1);
const TITLE_MAXD = Math.max(...TITLE_BFS.dist.slice(1));

function TitleSlide({ jumpSection }: TitleSlideProps) {
  const reduced = useReducedMotion();
  const [k, setK] = useState(0);
  useEffect(() => {
    if (reduced) {
      setK(TITLE_MAXD + 1);
      return undefined;
    }
    const t = setInterval(() => setK((v) => (v >= TITLE_MAXD + 2 ? 0 : v + 1)), 900);
    return () => clearInterval(t);
  }, [reduced]);
  const d = (v: number) => TITLE_BFS.dist[v];
  const p = TITLE_BFS.par;
  return (
    <div className="h-full grid" style={{ gridTemplateColumns: "1.5fr 1fr", gap: 64 }}>
      <div className="flex flex-col justify-center">
        <h1 style={{ fontSize: 78, lineHeight: 1.0, fontWeight: 700, letterSpacing: "-0.025em" }}>
          BFS and
          <br />
          DFS
        </h1>
        <p className="muted" style={{ fontSize: 21, lineHeight: 1.45, marginTop: 22, maxWidth: 620 }}>
          Walk a graph layer by layer to get shortest paths, or deep first to find everything you can reach.
        </p>
        <div className="panel mt-6 px-5 pt-2 pb-3" style={{ maxWidth: 720 }}>
          <GraphSVG
            g={G_A}
            height={200}
            label="Breadth-first search expanding one layer at a time"
            nodeCls={(v) => (d(v) < k ? "done" : d(v) === k ? "active" : "")}
            edgeCls={(a, b) => ((p[b] === a || p[a] === b) && Math.max(d(a), d(b)) <= k ? "live" : "")}
            sub={(v) => (d(v) <= k ? String(d(v)) : null)}
          />
          <div className="flex items-baseline justify-between mt-1">
            <span className="mono" style={{ fontSize: 18 }}>dist[v] = dist[u] + 1</span>
            <span className="mono muted" style={{ fontSize: 14 }}>layer {Math.min(k, TITLE_MAXD)}</span>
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
   1.1 Vertices, edges and the input format
   ========================================================================== */
const SAMPLE_A = `${G_A.n} ${G_A.edges.length}\n` + G_A.edges.map(([a, b]) => `${a} ${b}`).join("\n");
const ADJ_A = adjOf(G_A);

function GraphsSlide() {
  const [sel, setSel] = useState(4);
  const [directed, setDirected] = useState(false);
  const nb = directed ? G_A.edges.filter(([a]) => a === sel).map(([, b]) => b) : ADJ_A[sel];
  const touches = (a: number, b: number) => (directed ? a === sel : a === sel || b === sel);
  return (
    <Slide title="Vertices, edges and the input" lede="A graph is n vertices and m edges. Click a vertex to list its neighbors.">
      <div className="grid h-full" style={{ gridTemplateColumns: "0.85fr 1.15fr", gap: 28 }}>
        <div className="flex flex-col gap-5">
          <div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>Vertices and edges</div>
            <p className="muted mt-2" style={{ fontSize: 16, lineHeight: 1.5 }}>
              Vertices are numbered 1 to n. Each edge is a pair a b. Cities and roads, computers and cables, cells and their shared sides: all graphs.
            </p>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>Undirected or directed</div>
            <p className="muted mt-2" style={{ fontSize: 16, lineHeight: 1.5 }}>
              An undirected edge works both ways, so b is a neighbor of a and a is a neighbor of b. A directed edge a → b only lets you go from a to b.
            </p>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 17 }}>Typical input: n m, then m lines</div>
            <div className="sample mono" style={{ columnCount: 4, columnGap: 20 }}>{SAMPLE_A}</div>
          </div>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Graph A</span>
            <Seg options={[{ value: false, label: "Undirected" }, { value: true, label: "Directed" }]} value={directed} onChange={setDirected} label="Edge type" />
          </div>
          <GraphSVG
            g={G_A}
            height={250}
            directed={directed}
            onNode={setSel}
            label="Graph A. Click a vertex to select it."
            nodeCls={(v) => (v === sel ? "active now" : nb.includes(v) ? "waiting" : "")}
            edgeCls={(a, b) => (touches(a, b) ? "live" : "")}
          />
          <div className="grid" style={{ gridTemplateColumns: "1fr 1.4fr", gap: 16 }}>
            <Stat label={directed ? "Out-degree" : "Degree"} value={nb.length} tone="acc" />
            <Stat label={`Neighbors of ${sel}`} value={nb.length ? `{${nb.join(", ")}}` : "{ }"} />
          </div>
          <Note>
            {directed
              ? `Directed: from ${sel} you can only follow edges that start at ${sel}. ${nb.length === 0 ? `Vertex ${sel} has no outgoing edges: a dead end.` : `That gives ${nb.length} way${nb.length > 1 ? "s" : ""} out.`}`
              : `Undirected: vertex ${sel} touches ${nb.length} edge${nb.length === 1 ? "" : "s"}. Summed over all vertices the degrees give 2m = ${2 * G_A.edges.length}, because each edge has two ends.`}
          </Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   1.2 Building the adjacency list from the input (animated)
   ========================================================================== */
const BUILD_CODE = [
  "int n, m;",
  "cin >> n >> m;",
  "vector<vector<int>> adj(n + 1);",
  "for (int i = 0; i < m; i++) {",
  "    int a, b;",
  "    cin >> a >> b;",
  "    adj[a].push_back(b);   // a sees b",
  "    adj[b].push_back(a);   // b sees a (undirected)",
  "}",
];
const BUILD_PRESETS: { label: string; g: GraphDef }[] = [
  { label: "n = 4, m = 4", g: { n: 4, w: 400, h: 200, pos: [[60, 45], [60, 160], [200, 100], [340, 100]], edges: [[1, 2], [2, 3], [3, 1], [3, 4]] } },
  { label: "n = 5, m = 6", g: { n: 5, w: 400, h: 200, pos: [[50, 100], [160, 40], [160, 165], [270, 100], [360, 40]], edges: [[1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [2, 5]] } },
  { label: "n = 6, m = 3", g: { n: 6, w: 400, h: 200, pos: [[50, 45], [50, 160], [160, 160], [160, 45], [330, 160], [270, 45]], edges: [[1, 4], [4, 6], [2, 3]] } },
];

interface BuildStep { line: number; note: string; adj: number[][]; shown: number; e?: number; row?: number; final?: boolean; }

function buildAdjSteps(g: GraphDef): BuildStep[] {
  const m = g.edges.length;
  const steps: BuildStep[] = [];
  const adj = Array.from({ length: g.n + 1 }, () => [] as number[]);
  const snap = (line: number, note: string, extra?: Partial<BuildStep>) =>
    steps.push({ line, note, adj: adj.map((r) => r.slice()), shown: 0, ...(extra || {}) });
  snap(-1, "Press Play or ↓ to read the edges one by one.");
  snap(1, `Read n = ${g.n} vertices and m = ${m} edges.`);
  snap(2, `adj gets n + 1 = ${g.n + 1} empty lists. adj[0] stays unused, so vertex v lives at adj[v].`);
  g.edges.forEach(([a, b], i) => {
    snap(5, `Edge ${i + 1} of ${m}: a = ${a}, b = ${b}.`, { shown: i + 1, e: i });
    adj[a].push(b);
    snap(6, `adj[${a}].push_back(${b}). Now adj[${a}] = {${adj[a].join(", ")}}.`, { shown: i + 1, e: i, row: a });
    adj[b].push(a);
    snap(7, `adj[${b}].push_back(${a}). Now adj[${b}] = {${adj[b].join(", ")}}.`, { shown: i + 1, e: i, row: b });
  });
  const total = adj.reduce((s, r) => s + r.length, 0);
  const iso = adj.map((r, v) => (v > 0 && r.length === 0 ? v : 0)).filter((v) => v > 0);
  snap(-1, `Done. ${m} edges became ${total} list entries: each undirected edge is stored twice, so memory is O(n + m).${iso.length ? ` Vertex ${iso.join(", ")} has an empty list: it is isolated.` : ""}`, { shown: m, final: true });
  return steps;
}

function BuildAdjSlide() {
  const [k, setK] = useState(1);
  const g = BUILD_PRESETS[k].g;
  const steps = useMemo(() => buildAdjSteps(g), [g]);
  const st = useStepper(steps.length, k);
  const s = steps[st.i];
  const cur = s.e !== undefined ? g.edges[s.e] : null;
  const shown = g.edges.slice(0, s.shown);
  const mat = Array.from({ length: g.n + 1 }, (_, r) => Array.from({ length: g.n + 1 }, (_, c) => {
    if (r === 0 || c === 0) return "·";
    return shown.some(([a, b]) => (a === r && b === c) || (a === c && b === r)) ? "1" : "0";
  }));
  const matCls = (r: number, c: number) => {
    if (r === 0 || c === 0) return "dim";
    if (cur && ((cur[0] === r && cur[1] === c) || (cur[0] === c && cur[1] === r))) return "cur";
    return mat[r][c] === "1" ? "filled" : "";
  };
  return (
    <Slide title="Building the adjacency list" lede="Read each edge once and append it to both endpoints. Step through it.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "500px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="read_graph.cpp" lines={BUILD_CODE} active={s.line} ctx={s.line >= 4 ? [3] : []} size={14.5} />
            <Note>{s.note}</Note>
          </div>
          <div className="panel p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>Edges read: {s.shown} of {g.edges.length}</span>
              <Seg options={BUILD_PRESETS.map((x, j) => ({ value: j, label: x.label }))} value={k} onChange={setK} label="Input graph" />
            </div>
            <GraphSVG
              g={g}
              edges={shown}
              height={140}
              r={16}
              label="Graph built so far"
              nodeCls={(v) => (s.row === v ? "active" : cur && (cur[0] === v || cur[1] === v) ? "waiting" : "")}
              edgeCls={(a, b) => (cur && a === cur[0] && b === cur[1] ? "live" : "")}
            />
            <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "1fr 1fr", gap: 18 }}>
              <div>
                <div className="muted" style={{ fontSize: 13.5, marginBottom: 4 }}>Adjacency list (the code)</div>
                {s.adj.map((row, v) => (v === 0 ? null : (
                  <div key={v} className="mono flex gap-3" style={{ fontSize: 14.5, lineHeight: "25px", padding: "0 8px", borderRadius: 4, background: s.row === v ? "var(--hl)" : "transparent" }}>
                    <span className="muted">adj[{v}]</span>
                    <span>{`{${row.join(", ")}}`}</span>
                  </div>
                )))}
              </div>
              <div>
                <div className="muted" style={{ fontSize: 13.5, marginBottom: 4 }}>Same edges as a matrix g[a][b]</div>
                <GridSVG rows={mat} cls={matCls} rowLabels={mat.map((_, r) => String(r))} cw={24} ch={20} gap={3} rgap={3} lw={18} maxWidth={230} />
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
   1.3 List or matrix: find the memory cliff
   ========================================================================== */
const LM_N = [1000, 5000, 10000, 50000, 100000, 200000];
const LM_M = 200000;
const MEM_LIMIT = 256 * 1024 * 1024;
const OPS_PER_SEC = 5e8;
const LM_ROWS: [string, string, string][] = [
  ["Memory", "O(n²): 4n² bytes", "O(n + m)"],
  ["Is a–b an edge?", "O(1): g[a][b]", "O(deg a): scan adj[a]"],
  ["Neighbors of u", "O(n): scan the whole row", "O(deg u)"],
  ["Full BFS or DFS", "O(n²)", "O(n + m)"],
  ["Use it when", "n ≤ about 2000, or you need O(1) edge checks", "Almost always"],
];

function fmtSci(x: number): string {
  if (x < 1e4) return x.toLocaleString("en-US");
  const e = Math.floor(Math.log10(x));
  return `${(x / Math.pow(10, e)).toFixed(1)} × 10${sup(e)}`;
}

function fmtBytes(b: number): string {
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(1)} MB`;
  return `${(b / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

function ListVsMatrixSlide() {
  const [i, setI] = useState(2);
  const n = LM_N[i];
  const m = Math.min(LM_M, (n * (n - 1)) / 2);
  const matMem = 4 * n * n;
  const listMem = 24 * (n + 1) + 4 * 2 * m;
  const matOps = n * n;
  const listOps = n + 2 * m;
  const matVerdict = matMem > MEM_LIMIT ? "Memory Limit Exceeded" : matOps > OPS_PER_SEC ? "Time Limit Exceeded" : "Accepted";
  return (
    <Slide title="List or matrix: find the cliff" lede="Drag n with m = 2 · 10⁵ edges. The matrix pays for every pair of vertices, edge or not.">
      <div className="grid h-full" style={{ gridTemplateColumns: "430px 1fr", gap: 24 }}>
        <div className="panel p-5 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="muted mono">n</span>
            <input type="range" min={0} max={LM_N.length - 1} value={i} onChange={(e) => setI(Number(e.target.value))} className="flex-1" aria-label="Number of vertices" />
            <span className="mono" style={{ width: 80, textAlign: "right", fontWeight: 700 }}>{n.toLocaleString("en-US")}</span>
          </div>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Stat label="Matrix memory" value={fmtBytes(matMem)} tone={matMem > MEM_LIMIT ? "bad" : ""} size={23} />
            <Stat label="List memory" value={fmtBytes(listMem)} tone="good" size={23} />
            <Stat label="Matrix BFS steps" value={fmtSci(matOps)} tone={matOps > OPS_PER_SEC ? "bad" : ""} size={23} />
            <Stat label="List BFS steps" value={fmtSci(listOps)} tone="good" size={23} />
          </div>
          <div className="rule-t pt-3 flex flex-col gap-2">
            <div className="muted" style={{ fontSize: 14 }}>Matrix verdict (256 MB, 1 s)</div>
            <div><span className={`verdict ${matVerdict === "Accepted" ? "good" : "bad"}`}>{matVerdict}</span></div>
            <div className="muted mt-1" style={{ fontSize: 14 }}>List verdict</div>
            <div><span className="verdict good">Accepted</span></div>
          </div>
        </div>
        <div className="panel p-5 flex flex-col">
          <div className="tbl-row" style={{ fontWeight: 700, paddingTop: 0, gridTemplateColumns: "150px 1fr 1fr" }}>
            <span />
            <span>Matrix int g[n][n]</span>
            <span>List vector&lt;vector&lt;int&gt;&gt;</span>
          </div>
          {LM_ROWS.map(([x, y, z]) => (
            <div key={x} className="tbl-row" style={{ gridTemplateColumns: "150px 1fr 1fr" }}>
              <span className="muted">{x}</span>
              <span>{y}</span>
              <span>{z}</span>
            </div>
          ))}
          <p className="mt-4" style={{ fontSize: 15.5, lineHeight: 1.5 }}>
            Rule of thumb: read the limits first. With n up to 10⁵ the matrix needs 40 GB, so use the list. Contest graphs are almost always sparse.
          </p>
          <p className="muted mt-2" style={{ fontSize: 14.5, lineHeight: 1.5 }}>
            Estimates assume 4 bytes per int, 24 bytes per empty vector, and 5 · 10⁸ simple steps per second.
          </p>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.1 Shortest path without weights: Message Route, and why DFS is not enough
   ========================================================================== */
const MR_BFS_PATH = pathTo(bfs(G_A, 1).par, 1, 8);
const MR_DFS_PATH = pathTo(dfsParents(G_A, 1), 1, 8);

function ShortestProblemSlide() {
  const [mode, setMode] = useState<"dfs" | "bfs">("dfs");
  const path = mode === "bfs" ? MR_BFS_PATH : MR_DFS_PATH;
  const good = mode === "bfs";
  return (
    <Slide title="Shortest paths without weights" lede="Every edge costs 1, so the shortest route is the one with the fewest edges.">
      <div className="grid h-full" style={{ gridTemplateColumns: "0.9fr 1.1fr", gap: 24 }}>
        <div className="panel p-5 flex flex-col gap-3">
          <div style={{ fontWeight: 700, fontSize: 19 }}>Message Route (CSES 1667)</div>
          <p style={{ fontSize: 16, lineHeight: 1.5 }}>
            There are n computers and m two-way connections. Send a message from computer 1 to computer n through as few computers as possible. Print their number and the route, or IMPOSSIBLE.
          </p>
          <div className="grid" style={{ gridTemplateColumns: "1.5fr 1fr", gap: 12 }}>
            <div>
              <div className="muted" style={{ fontSize: 13.5 }}>Input</div>
              <div className="sample mono" style={{ columnCount: 3, columnGap: 16 }}>{SAMPLE_A}</div>
            </div>
            <div>
              <div className="muted" style={{ fontSize: 13.5 }}>Output</div>
              <div className="sample mono">{`${MR_BFS_PATH.length}\n${MR_BFS_PATH.join(" ")}`}</div>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.5 }}>
            Any search finds some route. Only one that explores by distance guarantees the shortest.
          </p>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Route from 1 to 8</span>
            <Seg options={[{ value: "dfs" as const, label: "First path DFS finds" }, { value: "bfs" as const, label: "BFS path" }]} value={mode} onChange={setMode} label="Search" />
          </div>
          <GraphSVG
            g={G_A}
            height={250}
            label="Graph A with a route from 1 to 8"
            nodeCls={(v) => (path.includes(v) ? (good ? "hit" : "dup") : "")}
            edgeCls={(a, b) => (onPath(path, a, b) ? "live" : "")}
          />
          <div className="flex items-center gap-6">
            <Stat label="Computers on the route" value={path.length} tone={good ? "good" : "bad"} />
            <Stat label="Edges" value={path.length - 1} />
            <span className={`verdict ${good ? "good" : "bad"}`}>{good ? "Accepted" : "Wrong Answer"}</span>
          </div>
          <Note>
            {good
              ? `BFS: ${path.join(" → ")}. ${path.length} computers, and no route can use fewer.`
              : `DFS dives along the first neighbor each time: ${path.join(" → ")}. It reaches 8, but with ${path.length} computers instead of ${MR_BFS_PATH.length}.`}
          </Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.2 BFS explores in layers
   ========================================================================== */
function LayersSlide() {
  const [src, setSrc] = useState(1);
  const [k, setK] = useState(1);
  const { dist } = useMemo(() => bfs(G_A, src), [src]);
  const maxD = Math.max(...dist.slice(1));
  const layer = Math.min(k, maxD);
  const inLayer = (d: number) => dist.map((x, v) => (v > 0 && x === d ? v : 0)).filter((v) => v > 0);
  return (
    <Slide title="BFS explores in layers" lede="Click any vertex to make it the source, then walk through the layers.">
      <div className="grid h-full" style={{ gridTemplateColumns: "0.85fr 1.15fr", gap: 32 }}>
        <div className="flex flex-col gap-6 justify-center">
          <div>
            <div style={{ fontWeight: 700, fontSize: 21 }}>Layer by layer</div>
            <p className="muted mt-2" style={{ fontSize: 17, lineHeight: 1.55 }}>
              Layer 0 is the source. Layer d + 1 is every unseen neighbor of layer d. A vertex's layer is its distance.
            </p>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 21 }}>Why a queue</div>
            <p className="muted mt-2" style={{ fontSize: 17, lineHeight: 1.55 }}>
              First in, first out. While BFS pops layer d, it pushes layer d + 1 behind it, so the queue never holds more than two layers and the first time you see a vertex is via a shortest path.
            </p>
          </div>
          <p className="mantra"><span>The queue hands out vertices in order of distance.</span></p>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Source {src}</span>
            <Seg options={Array.from({ length: maxD + 1 }, (_, d) => ({ value: d, label: `Layer ${d}` }))} value={layer} onChange={setK} label="Layer" />
          </div>
          <GraphSVG
            g={G_A}
            height={260}
            onNode={setSrc}
            label="Graph A with BFS layers. Click a vertex to make it the source."
            nodeCls={(v) => (dist[v] < layer ? "done" : dist[v] === layer ? "active" : dist[v] === layer + 1 ? "waiting" : "") + (v === src ? " now" : "")}
            sub={(v) => (dist[v] <= layer + 1 ? `d = ${dist[v]}` : null)}
          />
          <Legend items={[["done", "earlier layers"], ["active", `layer ${layer}: being popped`], ["waiting", `layer ${layer + 1}: in the queue`]]} />
          <Note>
            {`Layer ${layer} = {${inLayer(layer).join(", ")}}. ${layer < maxD ? `Their unseen neighbors {${inLayer(layer + 1).join(", ")}} form layer ${layer + 1}.` : `This is the last layer: the farthest vertices are ${layer} edges from ${src}.`}`}
          </Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.3 BFS with a queue (animated)
   ========================================================================== */
const BFS_CODE = [
  "vector<int> dist(n + 1, -1);",
  "queue<int> q;",
  "dist[s] = 0;",
  "q.push(s);",
  "while (!q.empty()) {",
  "    int u = q.front(); q.pop();",
  "    for (int v : adj[u]) {",
  "        if (dist[v] != -1) continue;   // seen",
  "        dist[v] = dist[u] + 1;",
  "        q.push(v);",
  "    }",
  "}",
];
const BFS_PRESETS: { label: string; g: GraphDef; s: number }[] = [
  { label: "A, s = 1", g: G_A, s: 1 },
  { label: "A, s = 5", g: G_A, s: 5 },
  { label: "B, s = 1", g: G_B, s: 1 },
];

interface BfsStep { line: number; note: string; dist: number[]; q: number[]; done: boolean[]; u?: number; v?: number; pushed?: number; final?: boolean; }

function buildBfsSteps(g: GraphDef, s: number): BfsStep[] {
  const adj = adjOf(g);
  const dist = Array(g.n + 1).fill(-1) as number[];
  const done = Array(g.n + 1).fill(false) as boolean[];
  const q: number[] = [];
  const steps: BfsStep[] = [];
  const snap = (line: number, note: string, extra?: Partial<BfsStep>) =>
    steps.push({ line, note, dist: dist.slice(), q: q.slice(), done: done.slice(), ...(extra || {}) });
  snap(-1, `Press Play or ↓ to run BFS from s = ${s}.`);
  snap(0, "dist starts at −1 everywhere. −1 means not seen yet, so dist doubles as the visited array.");
  dist[s] = 0;
  snap(2, `dist[${s}] = 0: the source is 0 edges away from itself.`);
  q.push(s);
  snap(3, `Push ${s}. The queue holds only the source.`, { pushed: s });
  while (q.length) {
    const u = q.shift() as number;
    snap(5, `Pop u = ${u} from the front (dist ${dist[u]}). Scan adj[${u}] = {${adj[u].join(", ")}}.`, { u });
    for (const v of adj[u]) {
      if (dist[v] !== -1) {
        snap(7, `v = ${v}: dist[${v}] = ${dist[v]}, already seen. Skip it.`, { u, v });
        continue;
      }
      dist[v] = dist[u] + 1;
      snap(8, `v = ${v} is new: dist[${v}] = dist[${u}] + 1 = ${dist[v]}.`, { u, v });
      q.push(v);
      snap(9, `Push ${v} to the back. Queue: ${q.join(", ")}.`, { u, v, pushed: v });
    }
    done[u] = true;
  }
  const lost = dist.map((d, v) => (v > 0 && d === -1 ? v : 0)).filter((v) => v > 0);
  const maxD = Math.max(...dist);
  snap(-1, lost.length
    ? `Done. Vertices ${lost.join(", ")} keep dist = −1: they are unreachable from ${s}. Each reached vertex was pushed once: O(n + m).`
    : `Done. Every vertex was pushed once and every list scanned once: O(n + m). The farthest vertex is ${maxD} edges away.`, { final: true });
  return steps;
}

function BfsTraceSlide() {
  const [k, setK] = useState(0);
  const { g, s: src } = BFS_PRESETS[k];
  const steps = useMemo(() => buildBfsSteps(g, src), [g, src]);
  const st = useStepper(steps.length, k);
  const s = steps[st.i];
  const nodeCls = (v: number) => {
    if (v === s.u) return "active now";
    const base = s.done[v] ? "done" : s.q.includes(v) ? "waiting" : "";
    return v === s.v ? `${base} now` : base;
  };
  const distCls = (i: number) => {
    if (i === 0) return "dim";
    if (s.line === 8 && i === s.v) return "cur";
    if (i === s.u) return "read";
    return s.dist[i] === -1 ? "empty" : "filled";
  };
  return (
    <Slide title="BFS with a queue" lede="Pop the front, push every unseen neighbor to the back. Watch dist fill layer by layer.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "500px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="bfs.cpp" lines={BFS_CODE} active={s.line} ctx={s.line >= 6 && s.line <= 9 ? [6] : []} size={13.5} />
            <Note>{s.note}</Note>
          </div>
          <div className="panel p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>Graph {g === G_A ? "A" : "B"}, source {src}</span>
              <Seg options={BFS_PRESETS.map((x, j) => ({ value: j, label: x.label }))} value={k} onChange={setK} label="Graph and source" />
            </div>
            <GraphSVG
              g={g}
              height={190}
              label="BFS state on the graph"
              nodeCls={nodeCls}
              edgeCls={(a, b) => (s.u !== undefined && s.v !== undefined && ((a === s.u && b === s.v) || (a === s.v && b === s.u)) ? "live" : "")}
              sub={(v) => (s.dist[v] >= 0 ? String(s.dist[v]) : null)}
            />
            <div className="flex items-center gap-2" style={{ minHeight: 34 }}>
              <span className="muted" style={{ fontSize: 13.5, width: 112 }}>queue, front →</span>
              {s.q.length ? s.q.map((v, j) => (
                <span key={`${v}-${j}`} className={`chip mono ${v === s.pushed && j === s.q.length - 1 ? "cur" : ""}`}>{v}</span>
              )) : <span className="muted" style={{ fontSize: 14 }}>empty</span>}
            </div>
            <div className="muted mono" style={{ fontSize: 13 }}>dist</div>
            <ArraySVG values={s.dist.map((d, i) => (i === 0 ? "·" : showDist(d)))} cls={distCls} cw={40} ch={34} top={6} />
            <Legend items={[["active", "u, popped now"], ["waiting", "in the queue"], ["done", "finished"]]} />
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.4 Recovering the path with a parent array
   ========================================================================== */
const PATH_CODE = [
  "// in BFS, when v is seen for the first time:",
  "dist[v] = dist[u] + 1;",
  "par[v] = u;                         // who found v",
  "",
  "if (dist[t] == -1) { cout << \"IMPOSSIBLE\\n\"; return 0; }",
  "vector<int> path;",
  "for (int v = t; v != s; v = par[v])",
  "    path.push_back(v);",
  "path.push_back(s);",
  "reverse(path.begin(), path.end());",
];
const PATH_GRAPHS: { label: string; g: GraphDef }[] = [
  { label: "Graph A", g: G_A },
  { label: "Graph B", g: G_B },
];

function PathSlide() {
  const [gk, setGk] = useState(0);
  const [t, setT] = useState(8);
  const g = PATH_GRAPHS[gk].g;
  const tt = Math.min(t, g.n);
  const { dist, par } = useMemo(() => bfs(g, 1), [g]);
  const path = pathTo(par, 1, tt);
  const reach = dist[tt] !== -1;
  const walk = path.slice(1).reverse().map((v) => `par[${v}] = ${par[v]}`).join(", ");
  return (
    <Slide title="Recovering the path" lede="Store who discovered each vertex. Then walk back from the target. Click any target.">
      <div className="grid h-full" style={{ gridTemplateColumns: "540px 1fr", gap: 24 }}>
        <div className="flex flex-col gap-3">
          <CodeBlock title="route.cpp" lines={PATH_CODE} active={reach ? 2 : 4} ctx={reach ? [6, 7, 8, 9] : []} size={13.5} />
          <Note>
            {!reach
              ? `dist[${tt}] = −1: BFS from 1 never reached ${tt}. Print IMPOSSIBLE.`
              : tt === 1
                ? "The target is the source: the path is just 1."
                : `${walk}. Reversed: ${path.join(" → ")}, ${path.length - 1} edges.`}
          </Note>
          <p className="muted" style={{ fontSize: 15, lineHeight: 1.5 }}>
            Each vertex gets its parent once, so the par edges form a tree: the BFS tree. Every root-to-vertex path in it is a shortest path.
          </p>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Source 1, target {tt}</span>
            <Seg options={PATH_GRAPHS.map((x, j) => ({ value: j, label: x.label }))} value={gk} onChange={(j) => { setGk(j); setT(PATH_GRAPHS[j].g.n === 10 ? 4 : 8); }} label="Graph" />
          </div>
          <GraphSVG
            g={g}
            height={240}
            onNode={setT}
            label="BFS tree. Click a vertex to choose the target."
            nodeCls={(v) => (v === tt ? (reach ? "hit now" : "dup now") : path.includes(v) ? "hit" : dist[v] === -1 ? "done" : "")}
            edgeCls={(a, b) => (onPath(path, a, b) ? "live" : "")}
            sub={(v) => (dist[v] > 0 ? `par ${par[v]}` : v === 1 ? "source" : null)}
          />
          <div className="muted mono" style={{ fontSize: 13 }}>par</div>
          <ArraySVG
            values={par.map((p, i) => (i === 0 ? "·" : i === 1 || dist[i] === -1 ? "−" : String(p)))}
            cls={(i) => (i === 0 ? "dim" : path.includes(i) && i !== 1 ? "read" : dist[i] === -1 || i === 1 ? "empty" : "filled")}
            cw={40}
            ch={34}
            top={6}
          />
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   2.5 Pitfall: mark a vertex when you push it, not when you pop it
   ========================================================================== */
type MarkMode = "push" | "pop" | "never";
const MARK_CODE: Record<MarkMode, string[]> = {
  push: [
    "dist[s] = 0; q.push(s);",
    "while (!q.empty()) {",
    "    int u = q.front(); q.pop();",
    "    for (int v : adj[u])",
    "        if (dist[v] == -1) {         // unseen",
    "            dist[v] = dist[u] + 1;   // mark now",
    "            q.push(v);",
    "        }",
    "}",
  ],
  pop: [
    "dist[s] = 0; q.push(s);",
    "while (!q.empty()) {",
    "    int u = q.front(); q.pop();",
    "    seen[u] = true;                  // marked too late",
    "    for (int v : adj[u])",
    "        if (!seen[v]) {",
    "            dist[v] = dist[u] + 1;   // may overwrite",
    "            q.push(v);",
    "        }",
    "}",
  ],
  never: [
    "dist[s] = 0; q.push(s);",
    "while (!q.empty()) {",
    "    int u = q.front(); q.pop();",
    "    for (int v : adj[u]) {           // no check at all",
    "        dist[v] = dist[u] + 1;",
    "        q.push(v);",
    "    }",
    "}",
  ],
};
const MARK_BAD: Record<MarkMode, number[]> = { push: [], pop: [3, 6], never: [3] };
const MARK_EXPLAIN: Record<MarkMode, string> = {
  push: "A vertex is marked the moment it enters the queue, so it enters exactly once and its dist is final. n pushes, O(n + m) time.",
  pop: "Until v is popped, every neighbor that pops first pushes v again and overwrites dist[v]. If that neighbor is in the same layer, dist[v] ends one too large.",
  never: "Without a check, the source pushes its neighbors, they push the source back, and so on. The queue never empties.",
};
const MARK_CAP = 150;

function runMark(g: GraphDef, s: number, mode: MarkMode): { dist: number[]; pushes: number; capped: boolean } {
  const adj = adjOf(g);
  const dist = Array(g.n + 1).fill(-1) as number[];
  const seen = Array(g.n + 1).fill(false) as boolean[];
  const q = [s];
  let pushes = 1;
  dist[s] = 0;
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    if (mode === "pop") seen[u] = true;
    for (const v of adj[u]) {
      const ok = mode === "push" ? dist[v] === -1 : mode === "pop" ? !seen[v] : true;
      if (!ok) continue;
      dist[v] = dist[u] + 1;
      q.push(v);
      pushes++;
      if (pushes >= MARK_CAP) return { dist, pushes, capped: true };
    }
  }
  return { dist, pushes, capped: false };
}

function MarkPitfallSlide() {
  const [gk, setGk] = useState<"A" | "C">("C");
  const [mode, setMode] = useState<MarkMode>("pop");
  const g = gk === "A" ? G_A : G_C;
  const truth = useMemo(() => bfs(g, 1).dist, [g]);
  const run = useMemo(() => runMark(g, 1, mode), [g, mode]);
  const wrong = run.dist.some((d, i) => i > 0 && d !== truth[i]);
  const verdict = run.capped ? "Time Limit Exceeded" : wrong ? "Wrong Answer" : "Accepted";
  return (
    <Slide title="Mark when you push, not when you pop" lede="Three places to mark a vertex as seen. Only one is right on every graph. Try both graphs.">
      <div className="flex flex-col h-full gap-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2"><span className="muted" style={{ fontSize: 14 }}>Mark</span><Seg options={[{ value: "push" as MarkMode, label: "On push" }, { value: "pop" as MarkMode, label: "On pop" }, { value: "never" as MarkMode, label: "Never" }]} value={mode} onChange={setMode} label="When to mark" /></div>
          <div className="flex items-center gap-2"><span className="muted" style={{ fontSize: 14 }}>Graph</span><Seg options={[{ value: "A" as const, label: "Graph A" }, { value: "C" as const, label: "Graph C (triangles)" }]} value={gk} onChange={setGk} label="Graph" /></div>
        </div>
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "540px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="bfs_mark.cpp" lines={MARK_CODE[mode]} bad={MARK_BAD[mode]} size={13.5} />
            <p className="muted" style={{ fontSize: 15, lineHeight: 1.5 }}>{MARK_EXPLAIN[mode]}</p>
          </div>
          <div className="panel p-4 flex flex-col gap-2">
            <GraphSVG g={g} height={130} label={`Graph ${gk}`} nodeCls={(v) => (v === 1 ? "active" : run.dist[v] !== truth[v] ? "dup" : "")} />
            <div className="muted mono" style={{ fontSize: 13 }}>correct dist</div>
            <ArraySVG values={truth.map((d, i) => (i === 0 ? "·" : showDist(d)))} cls={(i) => (i === 0 ? "dim" : "filled")} cw={40} ch={32} top={6} maxWidth={400} />
            <div className="muted mono" style={{ fontSize: 13 }}>{run.capped ? `program's dist after ${MARK_CAP} pushes` : "program's dist"}</div>
            <ArraySVG values={run.dist.map((d, i) => (i === 0 ? "·" : showDist(d)))} cls={(i) => (i === 0 ? "dim" : run.dist[i] !== truth[i] ? "bad" : "good")} cw={40} ch={32} top={6} maxWidth={400} />
            <div className="flex items-center gap-6 mt-1">
              <Stat label="Pushes" value={run.capped ? `${MARK_CAP}+` : run.pushes} tone={run.pushes > g.n ? "bad" : "good"} size={24} />
              <Stat label="Vertices" value={g.n} size={24} />
              <span className={`verdict ${verdict === "Accepted" ? "good" : "bad"}`}>{verdict}</span>
            </div>
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.1 Recursive DFS with its call stack (animated)
   ========================================================================== */
const DFS_CODE = [
  "vector<vector<int>> adj;",
  "vector<bool> vis;",
  "",
  "void dfs(int u) {",
  "    vis[u] = true;                 // mark on entry",
  "    for (int v : adj[u])",
  "        if (!vis[v])",
  "            dfs(v);                // go deeper first",
  "}                                  // u is finished",
];
const DFS_PRESETS: { label: string; g: GraphDef; s: number; name: string }[] = [
  { label: "A, s = 1", g: G_A, s: 1, name: "Graph A" },
  { label: "A, s = 8", g: G_A, s: 8, name: "Graph A" },
  { label: "Path, s = 1", g: G_P, s: 1, name: "A path" },
];

interface DfsStep { line: number; note: string; stack: number[]; done: boolean[]; order: number[]; v?: number; final?: boolean; }

function buildDfsSteps(g: GraphDef, s: number): DfsStep[] {
  const adj = adjOf(g);
  const vis = Array(g.n + 1).fill(false) as boolean[];
  const done = Array(g.n + 1).fill(false) as boolean[];
  const stack: number[] = [];
  const order: number[] = [];
  const steps: DfsStep[] = [];
  let maxDepth = 0;
  const snap = (line: number, note: string, extra?: Partial<DfsStep>) =>
    steps.push({ line, note, stack: stack.slice(), done: done.slice(), order: order.slice(), ...(extra || {}) });
  snap(-1, `Press Play or ↓ to call dfs(${s}).`);
  const rec = (u: number) => {
    stack.push(u);
    maxDepth = Math.max(maxDepth, stack.length);
    vis[u] = true;
    order.push(u);
    snap(4, `Enter dfs(${u}): vis[${u}] = true. ${stack.length > 1 ? `dfs(${stack[stack.length - 2]}) waits below it.` : "It is the first call."} Depth ${stack.length}.`);
    for (const v of adj[u]) {
      if (vis[v]) {
        snap(6, `In dfs(${u}): v = ${v} is already visited. Skip it.`, { v });
        continue;
      }
      snap(7, `In dfs(${u}): v = ${v} is unvisited. Call dfs(${v}) right away, before the other neighbors.`, { v });
      rec(v);
    }
    done[u] = true;
    stack.pop();
    snap(8, `dfs(${u}) has tried every neighbor and returns.${stack.length ? ` Back in dfs(${stack[stack.length - 1]}).` : ""}`);
  };
  rec(s);
  snap(-1, `Done. Visit order ${order.join(", ")}. Maximum depth ${maxDepth}: stack memory grows with the longest chain of calls.`, { final: true });
  return steps;
}

function DfsTraceSlide() {
  const [k, setK] = useState(0);
  const { g, s: src, name } = DFS_PRESETS[k];
  const steps = useMemo(() => buildDfsSteps(g, src), [g, src]);
  const st = useStepper(steps.length, k);
  const s = steps[st.i];
  const top = s.stack.length ? s.stack[s.stack.length - 1] : -1;
  const nodeCls = (v: number) => {
    const base = v === top ? "active" : s.stack.includes(v) ? "waiting" : s.done[v] ? "done" : "";
    return v === s.v || v === top ? `${base} now` : base;
  };
  const edgeLive = (a: number, b: number) => {
    const i = s.stack.indexOf(a);
    const j = s.stack.indexOf(b);
    if (i >= 0 && j >= 0 && Math.abs(i - j) === 1) return true;
    return s.v !== undefined && ((a === top && b === s.v) || (a === s.v && b === top));
  };
  return (
    <Slide title="Recursive DFS" lede="Go as deep as you can, then back up. The call stack remembers the way back.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "490px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="dfs.cpp" lines={DFS_CODE} active={s.line} ctx={s.line === 6 || s.line === 7 ? [5] : []} size={14.5} />
            <Note>{s.note}</Note>
            <div className="flex items-center gap-6">
              <Stat label="Visited" value={s.order.length} size={24} />
              <Stat label="Depth" value={s.stack.length} tone="acc" size={24} />
            </div>
          </div>
          <div className="panel p-4 grid" style={{ gridTemplateColumns: "1fr 160px", gap: 16 }}>
            <div className="flex flex-col gap-2 min-h-0">
              <div className="flex items-center justify-between">
                <span style={{ fontWeight: 700, fontSize: 17 }}>{name}</span>
                <Seg options={DFS_PRESETS.map((x, j) => ({ value: j, label: x.label }))} value={k} onChange={setK} label="Graph and start" />
              </div>
              <GraphSVG
                g={g}
                height={250}
                label="DFS state on the graph"
                nodeCls={nodeCls}
                edgeCls={(a, b) => (edgeLive(a, b) ? "live" : "")}
                sub={(v) => (s.order.includes(v) ? `#${s.order.indexOf(v) + 1}` : null)}
              />
              <Legend items={[["active", "running"], ["waiting", "on the stack"], ["done", "returned"]]} />
            </div>
            <div className="flex flex-col">
              <div style={{ fontWeight: 700, fontSize: 15 }}>Call stack</div>
              <div className="flex-1 flex flex-col justify-end gap-1 mt-2">
                {s.stack.slice().reverse().map((v, j) => (
                  <div key={v} className={`frame ${j === 0 ? "run" : "wait"}`} style={{ height: 32 }}>
                    <span className="mono" style={{ fontSize: 13.5, fontWeight: 700 }}>dfs({v})</span>
                  </div>
                ))}
                <div className="frame main" style={{ height: 32 }}>
                  <span className="mono" style={{ fontSize: 13.5 }}>main()</span>
                </div>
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
   3.2 Counting connected components (animated)
   ========================================================================== */
const COMP_CODE = [
  "int comps = 0;",
  "for (int u = 1; u <= n; u++) {",
  "    if (vis[u]) continue;      // already in a component",
  "    comps++;                   // u starts a new one",
  "    dfs(u);                    // marks all of it",
  "}",
  "cout << comps << '\\n';",
];
const COMP_PRESETS: { label: string; g: GraphDef }[] = [
  { label: "Graph B", g: G_B },
  { label: "Graph A", g: G_A },
  { label: "No edges", g: G_E },
];

interface CompStep { line: number; note: string; comp: number[]; comps: number; u?: number; w?: number; final?: boolean; }

function buildCompSteps(g: GraphDef): CompStep[] {
  const adj = adjOf(g);
  const comp = Array(g.n + 1).fill(0) as number[];
  const steps: CompStep[] = [];
  let comps = 0;
  const snap = (line: number, note: string, extra?: Partial<CompStep>) =>
    steps.push({ line, note, comp: comp.slice(), comps, ...(extra || {}) });
  snap(-1, "Press Play or ↓ to scan the vertices 1 to n.");
  snap(0, "comps = 0. vis is all false, so no vertex belongs to a component yet.");
  for (let u = 1; u <= g.n; u++) {
    if (comp[u]) {
      snap(2, `u = ${u}: already visited, part of component ${comp[u]}. Skip it.`, { u });
      continue;
    }
    snap(2, `u = ${u}: not visited. Nothing found so far can reach it.`, { u });
    comps++;
    snap(3, `comps = ${comps}. Vertex ${u} opens component ${comps}.`, { u });
    const rec = (x: number) => {
      comp[x] = comps;
      snap(4, x === u ? `dfs(${u}) marks ${u}.` : `dfs(${u}) reaches ${x}: same component ${comps}.`, { u, w: x });
      adj[x].forEach((y) => { if (!comp[y]) rec(y); });
    };
    rec(u);
  }
  snap(6, `Print ${comps}.`);
  snap(-1, `Done: ${comps} component${comps === 1 ? "" : "s"}. Every vertex entered dfs exactly once, so the whole loop is O(n + m). Building Roads asks for comps − 1 = ${comps - 1} new roads.`, { final: true });
  return steps;
}

function ComponentsSlide() {
  const [k, setK] = useState(0);
  const g = COMP_PRESETS[k].g;
  const steps = useMemo(() => buildCompSteps(g), [g]);
  const st = useStepper(steps.length, k);
  const s = steps[st.i];
  const nodeCls = (v: number) => {
    if (v === s.w) return "active now";
    if (s.comp[v] && s.comp[v] === s.comps && !s.final) return "waiting";
    if (s.comp[v]) return "done";
    return v === s.u ? "now" : "";
  };
  return (
    <Slide title="Counting connected components" lede="Start a DFS from every vertex nobody has reached yet. Each start is a new component.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "500px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="components.cpp" lines={COMP_CODE} active={s.line} ctx={s.u !== undefined && s.line >= 2 && s.line <= 4 ? [1] : []} size={13.5} />
            <Note>{s.note}</Note>
            <div className="flex items-center gap-6">
              <Stat label="comps" value={s.comps} tone="acc" />
              <Stat label="u" value={s.u !== undefined ? s.u : "–"} />
            </div>
          </div>
          <div className="panel p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>{COMP_PRESETS[k].label}: n = {g.n}, m = {g.edges.length}</span>
              <Seg options={COMP_PRESETS.map((x, j) => ({ value: j, label: x.label }))} value={k} onChange={setK} label="Graph" />
            </div>
            <GraphSVG g={g} height={215} label="Components found so far" nodeCls={nodeCls} sub={(v) => (s.comp[v] ? `C${s.comp[v]}` : null)} />
            <div className="muted mono" style={{ fontSize: 13 }}>component of each vertex</div>
            <ArraySVG
              values={s.comp.map((c, i) => (i === 0 ? "·" : c ? String(c) : "·"))}
              cls={(i) => (i === 0 ? "dim" : i === s.w ? "cur" : i === s.u ? "read" : s.comp[i] ? "filled" : "empty")}
              cw={40}
              ch={34}
              top={6}
            />
            <Legend items={[["active", "just reached"], ["waiting", "current component"], ["done", "earlier components"]]} />
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.3 Pitfall: recursion depth and the stack limit
   ========================================================================== */
const DEPTH_N = [1000, 10000, 100000, 200000, 1000000];
const FRAME_BYTES = 64;
const STACK_OPTS = [
  { value: 8, label: "8 MB" },
  { value: 64, label: "64 MB" },
  { value: 256, label: "256 MB" },
];
const ITER_CODE = [
  "void dfs(int s) {                  // explicit stack",
  "    vector<int> st = {s};",
  "    vis[s] = true;",
  "    while (!st.empty()) {",
  "        int u = st.back(); st.pop_back();",
  "        for (int v : adj[u])",
  "            if (!vis[v]) {",
  "                vis[v] = true;",
  "                st.push_back(v);",
  "            }",
  "    }",
  "}",
];

function StackDepthSlide() {
  const [i, setI] = useState(2);
  const [limit, setLimit] = useState(8);
  const [impl, setImpl] = useState<"rec" | "iter">("rec");
  const n = DEPTH_N[i];
  const need = n * FRAME_BYTES;
  const cap = limit * 1024 * 1024;
  const overflow = impl === "rec" && need > cap;
  const pct = impl === "rec" ? Math.min(100, (need / cap) * 100) : 0;
  return (
    <Slide title="Deep recursion and the stack limit" lede="On a path of n vertices, recursive DFS is n calls deep. Drag n and find where the stack runs out.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div className="panel p-5 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="muted mono">n</span>
            <input type="range" min={0} max={DEPTH_N.length - 1} value={i} onChange={(e) => setI(Number(e.target.value))} className="flex-1" aria-label="Path length n" />
            <span className="mono" style={{ width: 92, textAlign: "right", fontWeight: 700 }}>{n.toLocaleString("en-US")}</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="muted" style={{ fontSize: 14 }}>Stack limit</span>
            <Seg options={STACK_OPTS} value={limit} onChange={setLimit} label="Stack limit" />
            <Seg options={[{ value: "rec" as const, label: "Recursive" }, { value: "iter" as const, label: "Explicit stack" }]} value={impl} onChange={setImpl} label="Implementation" />
          </div>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Stat label="Call depth" value={impl === "rec" ? n.toLocaleString("en-US") : "1"} />
            <Stat label="Call stack needed" value={impl === "rec" ? fmtBytes(need) : "64 B"} tone={overflow ? "bad" : ""} />
          </div>
          <div>
            <div className="flex justify-between muted" style={{ fontSize: 13 }}>
              <span>stack used</span>
              <span className="mono">{impl === "rec" ? `${Math.round((need / cap) * 100)}%` : "≈ 0%"} of {limit} MB</span>
            </div>
            <span className="gauge mt-1">
              <span style={{ width: `${pct}%`, background: overflow ? "var(--bad)" : "var(--good)" }} />
            </span>
          </div>
          <div><span className={`verdict ${overflow ? "bad" : "good"}`}>{overflow ? "Runtime Error (stack overflow)" : "Accepted"}</span></div>
          <p className="muted" style={{ fontSize: 14.5, lineHeight: 1.5 }}>
            Assumes about {FRAME_BYTES} bytes per dfs frame; the real size depends on the compiler. Judges differ: some give the stack the whole memory limit, others keep a small default such as 8 MB. Check before you rely on it.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {impl === "rec" ? (
            <CodeBlock title="dfs.cpp" lines={DFS_CODE.slice(3)} active={overflow ? 4 : -1} bad={overflow ? [4] : []} size={14.5} />
          ) : (
            <CodeBlock title="dfs_iterative.cpp" lines={ITER_CODE} ctx={[1, 4, 8]} size={14} />
          )}
          <Note>
            {impl === "rec"
              ? overflow
                ? `Each of the ${n.toLocaleString("en-US")} nested calls keeps a frame alive, about ${fmtBytes(need)} in total. That exceeds ${limit} MB and the program crashes.`
                : `${n.toLocaleString("en-US")} frames take about ${fmtBytes(need)}, which fits in ${limit} MB.`
              : "The vertices wait in a vector on the heap, so depth is not limited by the stack. The visit order differs from recursive DFS, but it marks exactly the same vertices: enough for components and flood fill."}
          </Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   3.4 BFS or DFS: comparison and rule of thumb
   ========================================================================== */
const BVD_ROWS: [string, string, string][] = [
  ["Data structure", "queue (FIFO)", "call stack, or a vector as a stack"],
  ["Visit order", "by distance from the source", "as deep as possible, then back up"],
  ["Shortest path, unit edges", "Yes: dist[] is exact", "No: finds some path"],
  ["Extra memory", "the queue, up to n", "the stack, up to the depth n"],
  ["Classic bug", "marking on pop", "stack overflow on deep graphs"],
];
const BVD_TASKS = [
  { value: "path", label: "Fewest moves", pick: "BFS", why: "Distances in an unweighted graph or grid are exactly what BFS computes. DFS can return a longer route." },
  { value: "comps", label: "Count components", pick: "Either", why: "Only reachability matters. Recursive DFS is shortest to type when n ≤ about 10⁵ and the stack is large." },
  { value: "grid", label: "Fill a 1000 × 1000 grid", pick: "BFS", why: "Up to 10⁶ cells means up to 10⁶ nested calls. BFS, or DFS with an explicit stack, avoids the stack limit." },
  { value: "cycle", label: "Find a cycle", pick: "DFS", why: "A cycle shows up as an edge back to a vertex still on the call stack. The stack is the evidence." },
];

function BfsVsDfsSlide() {
  const [task, setTask] = useState("path");
  const t = BVD_TASKS.find((x) => x.value === task) || BVD_TASKS[0];
  return (
    <Slide title="BFS or DFS" lede="Both visit every reachable vertex in O(n + m). They differ in order, and order is what the problem asks about.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1.3fr 1fr", gap: 24 }}>
        <div className="panel p-5 flex flex-col">
          <div className="tbl-row" style={{ fontWeight: 700, paddingTop: 0, gridTemplateColumns: "170px 1fr 1fr" }}>
            <span />
            <span className={t.pick !== "DFS" ? "acc" : ""}>BFS</span>
            <span className={t.pick !== "BFS" ? "acc" : ""}>DFS</span>
          </div>
          {BVD_ROWS.map(([x, y, z]) => (
            <div key={x} className="tbl-row" style={{ gridTemplateColumns: "170px 1fr 1fr" }}>
              <span className="muted">{x}</span>
              <span>{y}</span>
              <span>{z}</span>
            </div>
          ))}
          <p className="mt-4" style={{ fontSize: 15.5, lineHeight: 1.5 }}>
            Rule of thumb: the problem says shortest, fewest or minimum moves, so use BFS. It only asks what is reachable, so use whichever you type fastest that fits the limits.
          </p>
        </div>
        <div className="panel p-5 flex flex-col gap-4">
          <div style={{ fontWeight: 700, fontSize: 17 }}>Pick one for the task</div>
          <div className="flex flex-col gap-2">
            {BVD_TASKS.map((x) => (
              <button key={x.value} type="button" className={`btn ${x.value === task ? "on" : ""}`} style={{ justifyContent: "flex-start" }} onClick={() => setTask(x.value)} aria-pressed={x.value === task}>
                {x.label}
              </button>
            ))}
          </div>
          <div className="rule-t pt-3">
            <div className="muted" style={{ fontSize: 14 }}>Use</div>
            <div className="mono acc" style={{ fontSize: 28, fontWeight: 700 }}>{t.pick}</div>
          </div>
          <Note>{t.why}</Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.1 A grid is a graph: neighbors on the fly
   ========================================================================== */
const MAP_ONE = ["........", ".##.###.", ".#....#.", "...##...", "#......#"];
const D4: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const D8: [number, number][] = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const NB_CODE: Record<4 | 8, string[]> = {
  4: [
    "int dr[] = {-1, 1, 0, 0};          // up, down, left, right",
    "int dc[] = {0, 0, -1, 1};",
    "for (int k = 0; k < 4; k++) {",
    "    int nr = r + dr[k], nc = c + dc[k];",
    "    if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;",
    "    if (g[nr][nc] == '#') continue;  // wall",
    "    // (nr, nc) is a neighbor of (r, c)",
    "}",
  ],
  8: [
    "int dr[] = {-1, -1, -1, 0, 0, 1, 1, 1};",
    "int dc[] = {-1, 0, 1, -1, 1, -1, 0, 1};",
    "for (int k = 0; k < 8; k++) {",
    "    int nr = r + dr[k], nc = c + dc[k];",
    "    if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;",
    "    if (g[nr][nc] == '#') continue;  // wall",
    "    // (nr, nc) is a neighbor of (r, c)",
    "}",
  ],
};

function GridGraphSlide() {
  const [cell, setCell] = useState<[number, number]>([2, 3]);
  const [dirs, setDirs] = useState<4 | 8>(4);
  const R = MAP_ONE.length;
  const C = MAP_ONE[0].length;
  const [r, c] = cell;
  const cand = (dirs === 4 ? D4 : D8).map(([dr, dc]) => [r + dr, c + dc] as [number, number]);
  const off = cand.filter(([a, b]) => a < 0 || a >= R || b < 0 || b >= C).length;
  const inside = cand.filter(([a, b]) => a >= 0 && a < R && b >= 0 && b < C);
  const walls = inside.filter(([a, b]) => MAP_ONE[a][b] === "#");
  const nbs = inside.filter(([a, b]) => MAP_ONE[a][b] === ".");
  const has = (list: [number, number][], a: number, b: number) => list.some(([x, y]) => x === a && y === b);
  const cls = (a: number, b: number) => {
    if (a === r && b === c) return "cur";
    if (has(nbs, a, b)) return "read";
    if (has(walls, a, b)) return "bad";
    return MAP_ONE[a][b] === "#" ? "filled" : "";
  };
  return (
    <Slide title="A grid is a graph" lede="Each floor cell is a vertex; cells that share a side are adjacent. Click any floor cell.">
      <div className="grid h-full" style={{ gridTemplateColumns: "560px 1fr", gap: 24 }}>
        <div className="flex flex-col gap-3">
          <CodeBlock title="neighbors.cpp" lines={NB_CODE[dirs]} ctx={[4, 5]} size={13.5} />
          <p className="muted" style={{ fontSize: 15.5, lineHeight: 1.5 }}>
            You never build adj for a grid. The neighbors of (r, c) come from dr and dc on the fly, and the bounds check comes first so g is never read out of range.
          </p>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>R = {R}, C = {C}, cell ({r}, {c})</span>
            <Seg options={[{ value: 4 as const, label: "4 directions" }, { value: 8 as const, label: "8 directions" }]} value={dirs} onChange={setDirs} label="Directions" />
          </div>
          <GridSVG
            rows={MAP_ONE.map((row) => row.split(""))}
            cls={cls}
            rowLabels={MAP_ONE.map((_, i) => String(i))}
            cw={50}
            ch={40}
            gap={4}
            rgap={4}
            lw={22}
            onCell={(a, b) => { if (MAP_ONE[a][b] === ".") setCell([a, b]); }}
          />
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <Stat label="Neighbors" value={nbs.length} tone="acc" />
            <Stat label="Walls" value={walls.length} tone={walls.length ? "bad" : ""} />
            <Stat label="Off the grid" value={off} />
          </div>
          <Note>
            {`(${r}, ${c}) has ${dirs} candidates: ${off} off the grid, ${walls.length} wall${walls.length === 1 ? "" : "s"}, ${nbs.length} real neighbor${nbs.length === 1 ? "" : "s"}. Read the statement to know if diagonal moves count.`}
          </Note>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.2 Flood fill: counting rooms (animated)
   ========================================================================== */
const FILL_CODE = [
  "void fill(int sr, int sc) {          // BFS over one room",
  "    queue<pair<int, int>> q;",
  "    q.push({sr, sc}); vis[sr][sc] = true;",
  "    while (!q.empty()) {",
  "        auto [r, c] = q.front(); q.pop();",
  "        for (int k = 0; k < 4; k++) {",
  "            int nr = r + dr[k], nc = c + dc[k];",
  "            if (ok(nr, nc)) {        // inside, '.', unseen",
  "                vis[nr][nc] = true;",
  "                q.push({nr, nc});",
  "            }",
  "        }",
  "    }",
  "}",
  "// main: each cell with ok(r, c) -> rooms++, fill(r, c)",
];
const FILL_PRESETS: { label: string; map: string[] }[] = [
  { label: "CSES sample", map: ["########", "#..#...#", "####.#.#", "#..#...#", "########"] },
  { label: "Diagonals", map: ["##.#####", "#..#..##", "###.#..#", "#..#.#.#", "##..####"] },
  { label: "One big room", map: MAP_ONE },
];

interface FillStep { line: number; note: string; room: number[][]; q: [number, number][]; rooms: number; cur?: [number, number]; pushed?: [number, number][]; final?: boolean; }

function buildFillSteps(map: string[]): FillStep[] {
  const R = map.length;
  const C = map[0].length;
  const room = map.map((row) => Array(row.length).fill(0) as number[]);
  const steps: FillStep[] = [];
  let q: [number, number][] = [];
  let rooms = 0;
  const snap = (line: number, note: string, extra?: Partial<FillStep>) =>
    steps.push({ line, note, room: room.map((row) => row.slice()), q: q.slice(), rooms, ...(extra || {}) });
  const ok = (r: number, c: number) => r >= 0 && r < R && c >= 0 && c < C && map[r][c] === "." && room[r][c] === 0;
  snap(-1, "Press Play or ↓ to scan the grid row by row.");
  for (let sr = 0; sr < R; sr++) {
    for (let sc = 0; sc < C; sc++) {
      if (!ok(sr, sc)) continue;
      rooms++;
      q = [];
      snap(14, `(${sr}, ${sc}) is floor and unseen, so room ${rooms} starts here. Call fill(${sr}, ${sc}).`, { cur: [sr, sc] });
      room[sr][sc] = rooms;
      q.push([sr, sc]);
      snap(2, `Push (${sr}, ${sc}) and mark it.`, { pushed: [[sr, sc]] });
      let size = 0;
      while (q.length) {
        const [r, c] = q.shift() as [number, number];
        size++;
        snap(4, `Pop (${r}, ${c}). Try its 4 neighbors.`, { cur: [r, c] });
        const pushed: [number, number][] = [];
        D4.forEach(([dr, dc]) => {
          const nr = r + dr;
          const nc = c + dc;
          if (ok(nr, nc)) { room[nr][nc] = rooms; q.push([nr, nc]); pushed.push([nr, nc]); }
        });
        if (pushed.length) snap(9, `Push ${pushed.map(([a, b]) => `(${a}, ${b})`).join(", ")}: inside, floor, unseen.`, { cur: [r, c], pushed });
      }
      snap(13, `Queue empty: room ${rooms} has ${size} cell${size === 1 ? "" : "s"}. Back to the scan.`);
    }
  }
  snap(-1, `Done: ${rooms} room${rooms === 1 ? "" : "s"}. Each floor cell was pushed once and checks 4 neighbors: O(R · C).`, { final: true });
  return steps;
}

function FloodFillSlide() {
  const [k, setK] = useState(0);
  const map = FILL_PRESETS[k].map;
  const steps = useMemo(() => buildFillSteps(map), [map]);
  const st = useStepper(steps.length, k);
  const s = steps[st.i];
  const inQ = (a: number, b: number) => s.q.some(([x, y]) => x === a && y === b);
  const cls = (a: number, b: number) => {
    if (map[a][b] === "#") return "dim";
    if (s.cur && s.cur[0] === a && s.cur[1] === b) return "cur";
    if (inQ(a, b)) return "read";
    if (s.room[a][b] && s.room[a][b] < s.rooms) return "filled";
    if (s.room[a][b] && s.final) return "filled";
    return s.room[a][b] ? "" : "empty";
  };
  return (
    <Slide title="Flood fill: counting rooms" lede="Scan every cell. Each unseen floor cell starts a new room, and BFS paints all of it.">
      <div className="flex flex-col h-full gap-4">
        <div className="grid flex-1 min-h-0" style={{ gridTemplateColumns: "560px 1fr", gap: 24 }}>
          <div className="flex flex-col gap-3">
            <CodeBlock title="rooms.cpp" lines={FILL_CODE} active={s.line} ctx={s.line === 4 || s.line === 9 ? [3] : []} size={12.5} />
            <Note>{s.note}</Note>
          </div>
          <div className="panel p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 700, fontSize: 17 }}>CSES 1192</span>
              <Seg options={FILL_PRESETS.map((x, j) => ({ value: j, label: x.label }))} value={k} onChange={setK} label="Map" />
            </div>
            <GridSVG
              rows={map.map((row, a) => row.split("").map((ch, b) => (ch === "#" ? "#" : s.room[a][b] ? String(s.room[a][b]) : ".")))}
              cls={cls}
              rowLabels={map.map((_, i) => String(i))}
              cw={46}
              ch={38}
              gap={4}
              rgap={4}
              lw={22}
            />
            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Stat label="rooms" value={s.rooms} tone="acc" />
              <Stat label="queue" value={s.q.length ? s.q.slice(0, 4).map(([a, b]) => `${a},${b}`).join("  ") + (s.q.length > 4 ? " …" : "") : "empty"} size={16} />
            </div>
            <Legend items={[["active", "popped now"], ["waiting", "in the queue"], ["done", "earlier rooms"]]} />
          </div>
        </div>
        <StepControls st={st} />
      </div>
    </Slide>
  );
}

/* ============================================================================
   4.3 Shortest path in a grid (Labyrinth): BFS distances from a chosen start
   ========================================================================== */
const MAZE_CODE = [
  "vector<vector<int>> dist(R, vector<int>(C, -1));",
  "dist[sr][sc] = 0; q.push({sr, sc});",
  "while (!q.empty()) {",
  "    auto [r, c] = q.front(); q.pop();",
  "    for (int k = 0; k < 4; k++) {",
  "        int nr = r + dr[k], nc = c + dc[k];",
  "        if (!inside(nr, nc) || g[nr][nc] == '#') continue;",
  "        if (dist[nr][nc] != -1) continue;",
  "        dist[nr][nc] = dist[r][c] + 1;",
  "        how[nr][nc] = k;           // move used: U D L R",
  "        q.push({nr, nc});",
  "    }",
  "}",
];
const MAZES: { label: string; map: string[]; start: [number, number]; target: [number, number] }[] = [
  { label: "Maze 1", map: ["..#.....", ".##.##.#", "...#...#", "#.##.#..", "#....#.."], start: [0, 0], target: [4, 7] },
  { label: "Maze 2", map: ["....#...", ".##.#.#.", ".#..#.#.", ".#.##.#.", "...#####"], start: [0, 0], target: [3, 5] },
];

function gridBfs(map: string[], sr: number, sc: number): { dist: number[][]; how: number[][] } {
  const R = map.length;
  const C = map[0].length;
  const dist = map.map((row) => Array(row.length).fill(-1) as number[]);
  const how = map.map((row) => Array(row.length).fill(-1) as number[]);
  const q: [number, number][] = [[sr, sc]];
  dist[sr][sc] = 0;
  for (let h = 0; h < q.length; h++) {
    const [r, c] = q[h];
    D4.forEach(([dr, dc], k) => {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= R || nc < 0 || nc >= C || map[nr][nc] === "#" || dist[nr][nc] !== -1) return;
      dist[nr][nc] = dist[r][c] + 1;
      how[nr][nc] = k;
      q.push([nr, nc]);
    });
  }
  return { dist, how };
}

function GridShortestSlide() {
  const [mk, setMk] = useState(0);
  const maze = MAZES[mk];
  const [start, setStart] = useState<[number, number]>(maze.start);
  const [sr, sc] = start;
  const [tr, tc] = maze.target;
  const { dist, how } = useMemo(() => gridBfs(maze.map, sr, sc), [maze, sr, sc]);
  const reach = dist[tr][tc] !== -1;
  const path: [number, number][] = [];
  let moves = "";
  if (reach) {
    let r = tr;
    let c = tc;
    while (r !== sr || c !== sc) {
      path.push([r, c]);
      const k = how[r][c];
      moves = "UDLR"[k] + moves;
      r -= D4[k][0];
      c -= D4[k][1];
    }
  }
  const onP = (a: number, b: number) => path.some(([x, y]) => x === a && y === b);
  const reached = dist.reduce((s, row) => s + row.filter((d) => d >= 0).length, 0);
  const cls = (a: number, b: number) => {
    if (maze.map[a][b] === "#") return "dim";
    if (a === sr && b === sc) return "cur";
    if (a === tr && b === tc) return reach ? "good" : "bad";
    if (onP(a, b)) return "good";
    return dist[a][b] === -1 ? "empty" : "";
  };
  const val = (a: number, b: number) => {
    if (maze.map[a][b] === "#") return "#";
    if (a === sr && b === sc) return "A";
    if (a === tr && b === tc) return "B";
    return dist[a][b] === -1 ? "·" : String(dist[a][b]);
  };
  return (
    <Slide title="Shortest path in a grid" lede="Same BFS, cells instead of vertices. Click any floor cell to move the start A.">
      <div className="grid h-full" style={{ gridTemplateColumns: "560px 1fr", gap: 24 }}>
        <div className="flex flex-col gap-3">
          <CodeBlock title="labyrinth.cpp" lines={MAZE_CODE} ctx={[8, 9]} size={13} />
          <Note>
            {reach
              ? `B is ${dist[tr][tc]} moves from A. Following how[][] back from B and reversing gives ${moves}. BFS reached ${reached} cells.`
              : `dist at B stays −1: walls cut B off from A. Labyrinth prints NO. BFS reached only ${reached} cells.`}
          </Note>
        </div>
        <div className="panel p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span style={{ fontWeight: 700, fontSize: 17 }}>Labyrinth (CSES 1193)</span>
            <Seg options={MAZES.map((x, j) => ({ value: j, label: x.label }))} value={mk} onChange={(j) => { setMk(j); setStart(MAZES[j].start); }} label="Maze" />
          </div>
          <GridSVG
            rows={maze.map.map((row, a) => row.split("").map((_, b) => val(a, b)))}
            cls={cls}
            rowLabels={maze.map.map((_, i) => String(i))}
            cw={50}
            ch={40}
            gap={4}
            rgap={4}
            lw={22}
            onCell={(a, b) => { if (maze.map[a][b] === "." && !(a === tr && b === tc)) setStart([a, b]); }}
          />
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Stat label="Moves to B" value={reach ? dist[tr][tc] : "NO"} tone={reach ? "good" : "bad"} />
            <Stat label="Path" value={reach ? moves || "–" : "–"} size={18} />
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================================
   5.1 The graph traversal checklist
   ========================================================================== */
const CHECK_QS = [
  { q: "What are the vertices and edges?", d: "Name them before coding. On a grid, cells are vertices." },
  { q: "Distances, or only reachability?", d: "Fewest edges or moves means BFS. Reachability allows either." },
  { q: "List, matrix, or implicit grid?", d: "Read n and m. A matrix needs n² cells." },
  { q: "How deep can recursion go?", d: "Up to n calls. Past about 10⁵, use BFS or an explicit stack." },
  { q: "What if nothing is reachable?", d: "dist stays −1. Print exactly what the statement asks." },
];
const CHECK_EX: { value: string; label: string; ex: string[] }[] = [
  { value: "mr", label: "Message Route", ex: ["computers; connections", "distances: BFS from 1, par[] for the route", "list: n ≤ 10⁵, m ≤ 2 · 10⁵", "BFS has no recursion", "print IMPOSSIBLE"] },
  { value: "br", label: "Building Roads", ex: ["cities; roads", "reachability: count components", "list: n ≤ 10⁵, m ≤ 2 · 10⁵", "recursive DFS up to 10⁵ deep: check the judge", "always solvable: comps − 1 roads"] },
  { value: "cr", label: "Counting Rooms", ex: ["floor cells; shared sides", "reachability: flood fill", "implicit grid, n, m ≤ 1000", "10⁶ cells: use BFS", "a map with no floor has 0 rooms"] },
  { value: "lb", label: "Labyrinth", ex: ["floor cells; 4 moves", "distances: BFS from A, how[][] for moves", "implicit grid, n, m ≤ 1000", "BFS has no recursion", "print NO"] },
];

function ChecklistSlide() {
  const [k, setK] = useState("mr");
  const ex = (CHECK_EX.find((x) => x.value === k) || CHECK_EX[0]).ex;
  return (
    <Slide title="The graph traversal checklist" lede="Five questions turn a statement into BFS or DFS code. Pick a problem to see the answers.">
      <div className="flex flex-col h-full gap-3">
        <div className="flex items-center gap-2">
          <span className="muted" style={{ fontSize: 14 }}>Problem</span>
          <Seg options={CHECK_EX.map((x) => ({ value: x.value, label: x.label }))} value={k} onChange={setK} label="Example problem" />
        </div>
        <div className="panel px-5 py-1">
          {CHECK_QS.map((c, i) => (
            <div key={c.q} className="grid rule-b items-center" style={{ gridTemplateColumns: "44px 440px 1fr", gap: 18, padding: "9px 0" }}>
              <span className="mono acc" style={{ fontSize: 24, fontWeight: 700 }}>{i + 1}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 18 }}>{c.q}</div>
                <div className="muted" style={{ fontSize: 14.5, lineHeight: 1.4, marginTop: 2 }}>{c.d}</div>
              </div>
              <div className="mono" style={{ fontSize: 15, background: "var(--sheet2)", borderRadius: 6, padding: "9px 14px" }}>{ex[i]}</div>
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
  { id: 1192, name: "Counting Rooms", why: "Flood fill from 4.2. BFS, since the grid has up to 10⁶ cells." },
  { id: 1666, name: "Building Roads", why: "Count components, then join them with comps − 1 roads." },
  { id: 1667, name: "Message Route", why: "BFS plus par[] from 2.3 and 2.4." },
  { id: 1193, name: "Labyrinth", why: "BFS on a grid, then rebuild the moves as U, D, L, R." },
  { id: 1668, name: "Building Teams", why: "Same traversal, now giving neighbors opposite teams." },
];
const LEETCODE_LIST = [
  { id: 733, name: "Flood Fill", slug: "flood-fill" },
  { id: 200, name: "Number of Islands", slug: "number-of-islands" },
  { id: 1971, name: "Find if Path Exists in Graph", slug: "find-if-path-exists-in-graph" },
  { id: 994, name: "Rotting Oranges", slug: "rotting-oranges" },
];

function PracticeSlide() {
  return (
    <Slide title="Practice and next steps" lede="Solve these in order. Each one adds exactly one new idea.">
      <div className="grid h-full" style={{ gridTemplateColumns: "1.35fr 1fr", gap: 24 }}>
        <div className="panel p-5 flex flex-col">
          <div className="flex items-baseline justify-between rule-b pb-2">
            <span style={{ fontWeight: 700, fontSize: 18 }}>CSES Problem Set, Graph Algorithms</span>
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
                <a key={p.id} className="link" href={`https://leetcode.com/problems/${p.slug}/`} target="_blank" rel="noreferrer" style={{ fontSize: 16, alignSelf: "flex-start" }}>
                  {p.id}. {p.name}
                </a>
              ))}
            </div>
          </div>
          <div className="panel p-5">
            <div style={{ fontWeight: 700, fontSize: 18 }}>Codeforces</div>
            <p className="muted mt-2" style={{ fontSize: 15, lineHeight: 1.5 }}>
              Filter by the tag "dfs and similar" at rating 800 to 1300, sort by number solved, and work down the list.
            </p>
            <a className="link flex items-center gap-1 mt-2" href="https://codeforces.com/problemset?tags=dfs%20and%20similar,800-1300" target="_blank" rel="noreferrer" style={{ fontSize: 15, width: "fit-content" }}>
              Open the filtered problemset <ExternalLink size={13} />
            </a>
          </div>
          <div className="note">
            Before next class: solve Counting Rooms and Message Route. Next lecture: dynamic programming, from recursion to tabulation.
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
  { s: 1, code: "1.1", C: GraphsSlide },
  { s: 1, code: "1.2", C: BuildAdjSlide, anim: true },
  { s: 1, code: "1.3", C: ListVsMatrixSlide },
  { s: 2, code: "2.1", C: ShortestProblemSlide },
  { s: 2, code: "2.2", C: LayersSlide },
  { s: 2, code: "2.3", C: BfsTraceSlide, anim: true },
  { s: 2, code: "2.4", C: PathSlide },
  { s: 2, code: "2.5", C: MarkPitfallSlide },
  { s: 3, code: "3.1", C: DfsTraceSlide, anim: true },
  { s: 3, code: "3.2", C: ComponentsSlide, anim: true },
  { s: 3, code: "3.3", C: StackDepthSlide },
  { s: 3, code: "3.4", C: BfsVsDfsSlide },
  { s: 4, code: "4.1", C: GridGraphSlide },
  { s: 4, code: "4.2", C: FloodFillSlide, anim: true },
  { s: 4, code: "4.3", C: GridShortestSlide },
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

export default function BfsDfsDeck() {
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
