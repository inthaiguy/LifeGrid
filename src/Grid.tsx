// The sheet view: one row per year with an age column, one cell per month, tinted by home.
// Full screen shows headlines in wide cells; otherwise a narrow overview. Hover shows the full place name.
import { useEffect, useRef, useState } from 'react';
import { EVENTS, EventMark } from './events';
import { type State, type YM, MON, ym, yOf, addM, nowYM, birthYM, lastYM, repeatsEarlier, inLife, homeAt, colorOf, inkOn, ageColor, fmt, short } from './model';

/** How far through the current month we are, and what is left of it in a few characters. */
function monthLeft(d = new Date()): { done: number; text: string } {
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
  const ms = end - d.getTime(), days = Math.floor(ms / 864e5), hours = Math.floor(ms / 36e5);
  return { done: (d.getTime() - start) / (end - start), text: days >= 1 ? `${days}d` : hours >= 1 ? `${hours}h` : `${Math.max(1, Math.ceil(ms / 6e4))}m` };
}

/** eggtimer.app reads /<label>/at/<date> (its /until/ form is a 404): a countdown to the first of next month, named as the reminder. */
function timerLink(at: YM): string {
  const label = encodeURIComponent(`Update your Life Grid for ${fmt(at)}`).replace(/%20/g, '+');
  return `https://eggtimer.app/${label}/at/${addM(at, 1)}-01`;
}


export default function Grid({ s, read, full, onCell, onClear }: { s: State; read: boolean; full?: boolean; onCell?: (at: YM) => void; onClear?: (at: YM) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // The keyboard's place in the grid. Only this cell is a Tab stop; the arrow keys move from it.
  const [cur, setCur] = useState<YM | null>(null);
  const [tip, setTip] = useState<{ at: YM; x: number; y: number } | null>(null);

  // Re-render each minute so the current month's progress and countdown stay current.
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 60_000); return () => clearInterval(id); }, []);

  // Bring the newest change into view so each answer is seen landing.
  useEffect(() => {
    const at = s.changed[0];
    if (!at) return;
    ref.current?.querySelector(`[data-ym="${at}"]`)?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
  }, [s.changed]);

  if (!s.birth) {
    return <div className="grid-empty"><p>Your life, one month per square.</p><p className="dim">Answer the first question and the grid appears here.</p></div>;
  }

  const now = s.death ? '' : nowYM(), left = monthLeft(); // someone who has died has no month in progress
  const years: number[] = [];
  for (let y = s.birth.y; y <= yOf(nowYM()); y++) years.push(y);

  const hover = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const at = (e.target as HTMLElement).closest<HTMLElement>('[data-ym]')?.dataset.ym;
    setTip(at ? { at, x: e.clientX, y: e.clientY } : null);
  };
  const tc = tip && s.cells[tip.at], th = tip && homeAt(s, tip.at);

  // Keyboard: arrows move a month (left, right) or a year (up, down); Home and End go to the ends of
  // the year, with Ctrl or Cmd to the ends of the life; Page Up and Page Down move ten years; T goes to
  // the latest month. Enter or Space opens the cell (the button's own click). Delete clears it.
  const first = birthYM(s), last = lastYM(s);
  const at0 = cur && inLife(s, cur) ? cur : last; // the cell that holds the Tab stop
  const showTip = (el: HTMLElement) => { const r = el.getBoundingClientRect(); setTip({ at: el.dataset.ym!, x: r.left + r.width / 2, y: r.bottom - 14 }); };
  const go = (to: YM) => {
    const at = to < first ? first : to > last ? last : to;
    setCur(at);
    const el = ref.current?.querySelector<HTMLElement>(`[data-ym="${at}"]`);
    if (!el) return;
    el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); showTip(el);
  };
  const keys = (e: React.KeyboardEvent) => {
    const at = (e.target as HTMLElement).closest<HTMLElement>('button[data-ym]')?.dataset.ym;
    if (!at || e.altKey) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key;
    const to = k === 'ArrowLeft' && !mod ? addM(at, -1) : k === 'ArrowRight' && !mod ? addM(at, 1)
      : k === 'ArrowUp' && !mod ? addM(at, -12) : k === 'ArrowDown' && !mod ? addM(at, 12)
      : k === 'PageUp' ? addM(at, -120) : k === 'PageDown' ? addM(at, 120)
      : k === 'Home' ? (mod ? first : ym(yOf(at), 1)) : k === 'End' ? (mod ? last : ym(yOf(at), 12))
      : (k === 't' || k === 'T') && !mod ? last : null;
    if (to) { e.preventDefault(); go(to); return; }
    if ((k === 'Delete' || k === 'Backspace') && !mod && onClear && s.cells[at]) { e.preventDefault(); onClear(at); }
  };
  const focused = (e: React.FocusEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button[data-ym]');
    if (!el) return;
    setCur(el.dataset.ym!);
    if (el.matches(':focus-visible')) showTip(el); // reached by keyboard: say what is in the cell, as hovering does
  };

  return (
    <div className={`grid ${read ? 'read' : 'map'}${full ? ' full' : ''}`} style={{ ['--n' as any]: years.length }} ref={ref} onPointerMove={hover} onPointerLeave={() => setTip(null)} onKeyDown={keys} onFocus={focused} onBlur={() => setTip(null)}>
      <div className="row head">
        <div className="yr">Year</div><div className="age">Age</div>
        {MON.map((m) => <div key={m} className="mh"><span className="m1">{m[0]}</span><span className="m3">{m}</span></div>)}
      </div>
      {years.map((y) => (
        <div className="row" key={y}>
          <div className="yr">{y}</div>{s.death && y > s.death.y
            ? <div className="age gone" title={`${y - s.death.y} year${y - s.death.y === 1 ? '' : 's'} since ${s.name || 'they'} died`}>+{y - s.death.y}</div>
            : <div className="age" style={{ ['--a' as any]: ageColor(y - s.birth!.y) }}>{y - s.birth!.y}</div>}
          {MON.map((_, i) => {
            const at = ym(y, i + 1);
            if (!inLife(s, at)) return <div key={at} className="cell off" />;
            const c = s.cells[at], col = colorOf(s, homeAt(s, at));
            const cls = `cell ${c ? (c.p ? 'ph' : 'on') : 'empty'}${s.changed.includes(at) ? ' flash' : ''}`;
            const cell = (
              <button key={at} data-ym={at} tabIndex={at === at0 ? 0 : -1} className={cls + (at === now ? ' now' : '')} style={{ ['--c' as any]: col, ['--t' as any]: inkOn(col), ['--p' as any]: at === now ? `${Math.round(left.done * 100)}%` : undefined }} onClick={onCell && (() => onCell(at))} aria-label={`${fmt(at)}${EVENTS[at] ? ` (${EVENTS[at].label})` : ''}${c ? `: ${c.t}` : ''}`} title={EVENTS[at] ? `${EVENTS[at].title}: ${EVENTS[at].label}` : undefined}>
                {read && c && !repeatsEarlier(s, at) ? <span>{c.t}</span> : null}
                <EventMark at={at} />
              </button>
            );
            if (at !== now) return cell;
            // The month still in progress: the box fills as the month passes, with a countdown that
            // opens a timer set to the month's end, labelled as a reminder to fill this cell in.
            return (
              <div key={at} className="nowcell">
                {cell}
                <a className="left" href={timerLink(at)} target="_blank" rel="noreferrer" title={`Set a timer for the end of ${fmt(at)}`} aria-label={`${left.text} left in ${fmt(at)}. Set a timer for the end of the month.`}>{left.text}</a>
              </div>
            );
          })}
        </div>
      ))}
      {tip && (
        <div className="tip" style={{ left: Math.min(tip.x + 14, innerWidth - 232), top: tip.y > innerHeight - 90 ? tip.y - 70 : tip.y + 18 }}>
          {tc && <b>{tc.t}{tc.p && <em> · to confirm</em>}</b>}
          <span><i style={{ background: colorOf(s, th || undefined) }} />{fmt(tip.at)} · age {yOf(tip.at) - s.birth.y}{th ? ` · ${th}` : ''}</span>
        </div>)}
    </div>
  );
}
