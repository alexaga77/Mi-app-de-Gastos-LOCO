import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTween } from '../../hooks/useTween.js';
import { eur, eurShort } from '../../lib/money.js';
import Icon from '../ui/Icon.jsx';
import Modal from '../ui/Modal.jsx';
import Minimap from './Minimap.jsx';
import { bandPath, clampWindow, linePath, niceScale, zoomWindow } from './geometry.js';

const PAD = { l: 42, r: 6, t: 10, b: 22 };

/**
 * Gráfica de tiempo táctil. Deslizar recorre los puntos, pellizcar amplía y, ampliada, deslizar la mueve.
 * points: [{ tick, title }] · series: [{ key, label, color, data: [céntimos | null], dash }]
 * type: 'bars' | 'lines' | 'stack'. onPick(i) abre el detalle del punto. win/onWin: ventana visible controlada desde fuera
 */
export default function TimeChart(props) {
  const [full, setFull] = useState(false);
  return (
    <>
      <Plot {...props} onExpand={props.expandable ? () => setFull(true) : undefined} />
      {full && (
        <Modal open size="full" title={props.label} onClose={() => setFull(false)} autoFocus={false}>
          <Plot {...props} height={Math.max(260, window.innerHeight - 330)} onPick={props.onPick && (i => { setFull(false); props.onPick(i); })} />
        </Modal>
      )}
    </>
  );
}

function Plot({ points, series, type = 'bars', height = 220, label, zoom = false, win, onWin, onPick, onExpand, refLine, format = eur, showTotal = false }) {
  const n = points.length;
  const box = useRef(null), svg = useRef(null), clip = useId();
  const [width, setWidth] = useState(0);
  const [own, setOwn] = useState(null);
  const [active, setActive] = useState(null);
  const [a, b] = clampWindow(win || own || [0, n], n);
  const span = b - a, zoomed = span < n - 0.01;

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  // Al cambiar los datos, la ventana propia y el punto marcado ya no valen
  const shape = `${n}|${points[0]?.title}|${points[n - 1]?.title}`;
  useEffect(() => { setOwn(null); setActive(null); }, [shape]);

  const live = useRef();
  live.current = { a, b, n, set: w => { const next = clampWindow(w, n); onWin ? onWin(next) : setOwn(next); } };
  const zoomBy = (f, at = 0.5) => { const { a, b, n, set } = live.current; set(zoomWindow([a, b], n, f, at)); };

  const W = Math.max(0, width - PAD.l - PAD.r), H = height - PAD.t - PAD.b, band = W / span;
  const i0 = Math.max(0, Math.floor(a) - 1), i1 = Math.min(n, Math.ceil(b) + 1);
  const x = i => PAD.l + (i + 0.5 - a) * band;

  const [lo, hi] = useMemo(() => {
    let lo = 0, hi = refLine?.value || 0;
    for (let i = Math.max(0, Math.floor(a)); i < Math.min(n, Math.ceil(b)); i++) {
      if (type === 'stack') hi = Math.max(hi, series.reduce((s, k) => s + (k.data[i] || 0), 0));
      else for (const s of series) { const v = s.data[i]; if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    }
    return [lo, hi || 100];
  }, [a, b, n, series, type, refLine]);
  const scale = niceScale(lo, hi);
  const top = useTween(scale.max), bottom = useTween(scale.min);
  const y = v => PAD.t + H - ((v - bottom) / (top - bottom || 1)) * H;

  // Etiquetas del eje: siempre las mismas posiciones al desplazar, para que no bailen
  // (en meses, contando desde enero, que es el que lleva el año)
  const { labelW, january } = useMemo(() => {
    const dated = points.map((p, i) => (p.tick.includes(' ') ? i : -1)).filter(i => i >= 0);
    return { labelW: Math.max(...points.map(p => p.tick.length)) * 6 + 12, january: dated.length && dated.length < n ? dated[0] : -1 };
  }, [points, n]);
  const step = Math.max(1, Math.ceil(span / Math.max(2, W / labelW)));
  const every = january >= 0 ? [1, 2, 3, 4, 6, 12, 24, 48].find(k => k >= step) || 48 : step;
  const origin = january >= 0 ? january % every : 0;

  // ---------- Gestos ----------
  const pointers = useRef(new Map()), gesture = useRef(null);
  const indexAt = clientX => {
    const { a, b, n } = live.current, r = svg.current.getBoundingClientRect();
    return Math.min(n - 1, Math.max(0, Math.floor(a + ((clientX - r.left - PAD.l) / W) * (b - a))));
  };
  const frac = clientX => Math.min(1, Math.max(0, (clientX - svg.current.getBoundingClientRect().left - PAD.l) / W));

  const down = e => {
    pointers.current.set(e.pointerId, e.clientX);
    if (pointers.current.size === 1) gesture.current = { x: e.clientX, moved: false, was: active };
    else gesture.current.moved = true;
    if (e.pointerType !== 'mouse' && !zoomed) setActive(indexAt(e.clientX));
  };
  const move = e => {
    const ps = pointers.current;
    if (!ps.has(e.pointerId)) { if (e.pointerType === 'mouse') setActive(indexAt(e.clientX)); return; }
    const before = [...ps.values()];
    ps.set(e.pointerId, e.clientX);
    const now = [...ps.values()], g = gesture.current;
    if (!g) return;
    if (Math.abs(e.clientX - g.x) > 6 && !g.moved) { g.moved = true; svg.current.setPointerCapture?.(e.pointerId); }
    if (ps.size === 2 && zoom) {
      const d0 = Math.abs(before[0] - before[1]) || 1, d1 = Math.abs(now[0] - now[1]) || 1;
      zoomBy(d0 / d1, frac((now[0] + now[1]) / 2));
      setActive(null);
    } else if (g.moved && zoomed) {
      const { a, b, set } = live.current, dx = ((before[0] - now[0]) / W) * (b - a);
      set([a + dx, b + dx]);
    } else if (g.moved) setActive(indexAt(e.clientX));
  };
  const up = e => {
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size) return;
    gesture.current = null;
    if (!g || g.moved || e.type === 'pointercancel') return;
    const i = indexAt(e.clientX);
    // Ratón: un clic abre. Dedo: el primer toque enseña el valor y el segundo abre
    if (onPick && (e.pointerType === 'mouse' || g.was === i)) onPick(i);
    else setActive(g.was === i ? null : i);
  };
  const leave = e => { if (e.pointerType === 'mouse' && !pointers.current.size) setActive(null); };

  // Rueda: Ctrl (o pellizco del trackpad) amplía; en horizontal, desplaza. No se roba el scroll normal
  useEffect(() => {
    const el = svg.current;
    if (!zoom || !el) return;
    const onWheel = e => {
      const { a, b, set } = live.current;
      if (e.ctrlKey) { e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.01), frac(e.clientX)); }
      else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); const d = (e.deltaX / W) * (b - a); set([a + d, b + d]); }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoom, W]); // eslint-disable-line react-hooks/exhaustive-deps

  const key = e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const i = active == null ? Math.floor(b) - 1 : Math.min(n - 1, Math.max(0, active + (e.key === 'ArrowRight' ? 1 : -1)));
      setActive(i);
      if (i < a || i >= b) live.current.set(i < a ? [i, i + span] : [i + 1 - span, i + 1]);
    } else if (e.key === 'Enter' && active != null) onPick?.(active);
    else if (zoom && e.key === '+') zoomBy(0.6);
    else if (zoom && e.key === '-') zoomBy(1.6);
  };

  const shown = active != null && active < n ? active : null;
  const bars = type !== 'lines';
  const groupW = Math.min(band * (band < 6 ? 0.9 : 0.72), type === 'stack' ? 34 : 30 * series.length);
  const barW = type === 'stack' ? groupW : groupW / series.length;
  const visible = Array.from({ length: Math.max(0, i1 - i0) }, (_, k) => i0 + k);
  const map = zoom && n > 14;

  return (
    <div ref={box} className="select-none">
      <Readout what={type === 'lines' ? 'un punto' : 'una barra'} points={points} series={series} i={shown} format={format} onPick={onPick} onExpand={onExpand} showTotal={showTotal}
        zoom={zoom && n > 6 ? { zoomed, canIn: span > 4.01, by: zoomBy, reset: () => live.current.set([0, n]) } : null} />
      <svg ref={svg} width="100%" height={height} role="img" aria-label={label} tabIndex={0} onKeyDown={key} onBlur={() => setActive(null)}
        className="block touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={leave}>
        {width > 0 && (
          <>
            <defs><clipPath id={clip}><rect x={PAD.l} y={0} width={W} height={height} /></clipPath></defs>
            {scale.ticks.map(t => (
              <g key={t}>
                <line x1={PAD.l} x2={width - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeWidth={t === 0 && lo < 0 ? 1.5 : 1} />
                <text x={PAD.l - 6} y={y(t) + 3.5} textAnchor="end" fontSize="10.5" fill="var(--chart-tick)">{eurShort(t)}</text>
              </g>
            ))}
            <g clipPath={`url(#${clip})`}>
              {shown != null && <rect x={x(shown) - band / 2} y={PAD.t} width={band} height={H} rx={Math.min(6, band / 3)} fill="var(--chart-tick)" opacity="0.13" />}
              {bars && visible.map(i => {
                let acc = 0;
                const dim = shown != null && shown !== i ? 0.45 : 1;
                return (
                  <g key={i} opacity={dim} className="transition-opacity duration-150">
                    {series.map((s, k) => {
                      const v = s.data[i];
                      if (!v) return null;
                      const left = x(i) - groupW / 2 + (type === 'stack' ? 0 : k * barW);
                      const from = type === 'stack' ? acc : 0;
                      acc += v;
                      const last = type !== 'stack' || !series.slice(k + 1).some(o => o.data[i]);
                      return <path key={s.key ?? k} d={bandPath(left + (barW > 5 ? 1 : 0), y(from), Math.max(1, barW - (barW > 5 ? 2 : 0)), y(from + v), last ? Math.min(9, barW * 0.55) : 0, type === 'stack' && from > 0 ? 1 : 0)} fill={s.color} />;
                    })}
                  </g>
                );
              })}
              {!bars && [...series].reverse().map((s, r) => {
                const main = r === series.length - 1;
                const pts = s.data.map((v, i) => (v == null || i < i0 - 1 || i > i1 ? null : [x(i), y(v)]));
                const { line, area } = linePath(pts, y(0));
                return (
                  <g key={s.key ?? r}>
                    {main && !s.dash && <path d={area} fill={s.color} opacity="0.12" />}
                    <path d={line} fill="none" stroke={s.color} strokeWidth={main ? 3 : 2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.dash ? '2 6' : undefined} />
                    {shown != null && s.data[shown] != null && <circle cx={x(shown)} cy={y(s.data[shown])} r="5" fill={s.color} stroke="var(--color-surface)" strokeWidth="2" />}
                    {shown == null && s.data.filter(v => v != null).length === 1 && s.data.map((v, i) => v != null && <circle key={i} cx={x(i)} cy={y(v)} r="4" fill={s.color} />)}
                  </g>
                );
              })}
              {refLine && (
                <g>
                  <line x1={PAD.l} x2={width - PAD.r} y1={y(refLine.value)} y2={y(refLine.value)} stroke="var(--chart-legend)" strokeWidth="1.5" strokeDasharray="5 4" />
                  <text x={width - PAD.r - 2} y={y(refLine.value) - 5} textAnchor="end" fontSize="10.5" fontWeight="700" fill="var(--chart-legend)" stroke="var(--color-surface)" strokeWidth="3" paintOrder="stroke">{refLine.label}</text>
                </g>
              )}
            </g>
            {/* Fuera del recorte y sin salirse por los lados: no se cortan nunca */}
            {visible.filter(i => (i - origin) % every === 0 && x(i) >= PAD.l && x(i) <= width - PAD.r).map(i => {
              const half = points[i].tick.length * 2.9;
              return <text key={i} x={Math.min(width - half, Math.max(half + 8, x(i)))} y={height - 6} textAnchor="middle" fontSize="10.5" fill="var(--chart-tick)">{points[i].tick}</text>;
            })}
          </>
        )}
      </svg>
      {map && width > 0 && <Minimap series={series} n={n} win={[a, b]} width={width} onWin={w => live.current.set(w)} padL={PAD.l} padR={PAD.r} />}
    </div>
  );
}

const hasMouse = () => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

// Encima de la gráfica (no la tapa el dedo): leyenda o los valores del punto marcado.
// Con varias series ocupa siempre lo mismo, para que la gráfica no salte al tocarla
function Readout({ what, points, series, i, format, onPick, onExpand, zoom, showTotal }) {
  const on = i != null, one = series.length === 1, many = series.length > 3;
  const sum = on && showTotal ? series.reduce((s, k) => s + (k.data[i] || 0), 0) : null;
  const hint = !onPick ? 'Desliza para ver cada valor' : hasMouse() ? `Haz clic en ${what} para abrir sus movimientos` : `Toca ${what} para ver su valor; otra vez para abrirlo`;
  const list = (
    <ul className={`text-xs ${many ? 'grid grid-cols-2 gap-x-4 gap-y-0.5 sm:flex sm:flex-wrap' : 'flex flex-wrap gap-x-3 gap-y-0.5'}`}>
      {(on || !one) && series.map((s, k) => (many || !on || s.data[i] != null) && (
        <li key={s.key ?? k} className="flex min-w-0 items-center gap-1.5">
          <span className="mark" style={s.dash ? { boxShadow: `inset 0 0 0 1.5px ${s.color}` } : { backgroundColor: s.color }} aria-hidden="true" />
          {!one && <span className="truncate text-slate-600">{s.label}</span>}
          {on && <b className="ml-auto tabular-nums text-slate-900 sm:ml-0">{s.data[i] == null ? '—' : format(s.data[i])}</b>}
        </li>
      ))}
      {!on && one && <li className="text-slate-500">{hint}</li>}
    </ul>
  );
  return (
    <div className="mb-1">
    <div className="flex min-h-10 items-start gap-2">
      <div className="min-w-0 flex-1">
        {on ? <div className="text-xs font-bold text-slate-900">{points[i].title}{sum != null && <span className="ml-2 tabular-nums">{format(sum)}</span>}</div>
          : many && <div className="text-xs text-slate-500">{hint}</div>}
        {!many && list}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {on && onPick && <button className="chart-btn px-2.5 text-xs font-bold sm:hidden" onPointerDown={e => e.preventDefault()} onClick={() => onPick(i)}>Ver</button>}
        {zoom && (
          <>
            {zoom.zoomed && <button className="chart-btn" onClick={zoom.reset} aria-label="Ver todo"><Icon name="fit" className="size-4" /></button>}
            <button className="chart-btn" onClick={() => zoom.by(1.7)} disabled={!zoom.zoomed} aria-label="Alejar"><Icon name="minus" className="size-4" /></button>
            <button className="chart-btn" onClick={() => zoom.by(0.6)} disabled={!zoom.canIn} aria-label="Acercar"><Icon name="plus" className="size-4" /></button>
          </>
        )}
        {onExpand && <button className="chart-btn" onClick={onExpand} aria-label="Pantalla completa"><Icon name="expand" className="size-4" /></button>}
      </div>
    </div>
    {many && list}
    </div>
  );
}
