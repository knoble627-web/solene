"use client";

/**
 * The ring. The looks stand on a circle drawn on the floor, seen from
 * above: the nearest is large and sharp, those across the circle are small
 * and soft. Drag to turn the ring, use the arrows, or click a look to bring
 * it round. Click the nearest look (or "View the look") and it walks up
 * close while the others clear the floor; its pieces are listed beside it
 * and marked on the model.
 *
 * One loop writes every figure's place straight onto its element; the look
 * of everything is plain CSS (globals.css, rg- rules).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { BRAND, LOOKS, RING, SITE, defaultVariant, money, type Piece } from "../data/looks";
import { useBag } from "./bag";

const N = LOOKS.length;
const TAU = Math.PI * 2;
const two = (n: number) => String(n).padStart(2, "0");
const mod = (n: number) => ((n % N) + N) % N;

export function Ring() {
  const [front, setFront] = useState(0); // the look standing nearest
  const [open, setOpen] = useState<number | null>(null); // the look up close
  const [wasOpen, setWasOpen] = useState<number | null>(null); // it walks back for a moment after closing
  const [inView, setInView] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hot, setHot] = useState(-1);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const { add: addToBag, openCart, openMenu, count } = useBag();
  const root = useRef<HTMLElement>(null);
  const figs = useRef<(HTMLDivElement | null)[]>([]);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const s = useRef({ rot: 0, target: 0, raf: 0, down: false, moved: false, x0: 0, rot0: 0, front: 0, timer: 0 as ReturnType<typeof setTimeout> | 0 });

  const shown = open ?? front;
  const look = LOOKS[shown];
  const total = look.pieces.reduce((sum, p) => sum + p.price, 0);

  /** put every figure where the ring's turn says it is */
  const place = useCallback(() => {
    const el = root.current, st = s.current;
    if (!el) return;
    const W = el.clientWidth, H = el.clientHeight, narrow = W < 820;
    const cx = W / 2, cy = H * (narrow ? 0.42 : 0.45), rx = W * (narrow ? 0.34 : 0.3), ry = H * (narrow ? 0.18 : 0.27);
    el.style.setProperty("--cx", `${cx.toFixed(1)}px`);
    el.style.setProperty("--cy", `${cy.toFixed(1)}px`);
    el.style.setProperty("--rx", `${rx.toFixed(1)}px`);
    el.style.setProperty("--ry", `${ry.toFixed(1)}px`);
    for (let i = 0; i < N; i++) {
      const f = figs.current[i];
      if (!f) continue;
      const a = ((i - st.rot) * TAU) / N, c = Math.cos(a), near = (c + 1) / 2;
      f.style.setProperty("--tx", `${(cx + Math.sin(a) * rx).toFixed(1)}px`);
      f.style.setProperty("--ty", `${(cy + c * ry).toFixed(1)}px`);
      f.style.setProperty("--sc", (0.5 + 0.5 * near).toFixed(3));
      f.style.setProperty("--bl", `${((1 - near) * 3).toFixed(2)}px`);
      f.style.zIndex = String(Math.round(near * 38));
    }
    const fr = mod(Math.round(st.rot));
    if (fr !== st.front) { st.front = fr; setFront(fr); }
  }, []);

  const loop = useCallback(() => {
    const st = s.current;
    st.raf = 0;
    if (!st.down) {
      const d = st.target - st.rot;
      if (Math.abs(d) < 0.0015) st.rot = st.target;
      else st.rot += d * 0.11;
    }
    place();
    if (st.down || st.rot !== st.target) st.raf = requestAnimationFrame(loop);
  }, [place]);
  const kick = useCallback(() => { if (!s.current.raf) s.current.raf = requestAnimationFrame(loop); }, [loop]);

  useEffect(() => {
    const el = root.current, st = s.current;
    if (!el) return;
    place();
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) setInView(true); }, { threshold: 0.3 });
    io.observe(el);
    const ro = new ResizeObserver(() => place());
    ro.observe(el);
    const up = () => {
      if (!st.down) return;
      st.down = false;
      if (st.moved) { st.target = Math.round(st.rot); setDragging(false); kick(); }
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      io.disconnect(); ro.disconnect();
      window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      cancelAnimationFrame(st.raf); if (st.timer) clearTimeout(st.timer);
    };
  }, [place, kick]);

  /** turn the ring by whole looks (+1: the next look comes round to the front) */
  const turn = (n: number) => { const st = s.current; st.target = Math.round(st.target) + n; kick(); };
  /** bring look `i` to the front, the short way round */
  const turnTo = (i: number) => {
    const st = s.current, base = Math.round(st.target);
    let d = mod(i - base);
    if (d > N / 2) d -= N;
    st.target = base + d;
    kick();
  };

  const openLook = () => {
    const st = s.current;
    st.target = Math.round(st.target);
    kick();
    setHot(-1);
    setOpen(mod(st.target));
    setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 700);
  };
  const closeLook = () => {
    const st = s.current, was = open;
    if (was === null) return;
    setOpen(null);
    setWasOpen(was);
    setHot(-1);
    if (st.timer) clearTimeout(st.timer);
    st.timer = setTimeout(() => setWasOpen(null), 1300);
  };

  const onDown = (e: React.PointerEvent) => {
    if (open !== null || (e.pointerType === "mouse" && e.button !== 0)) return;
    const st = s.current;
    st.down = true; st.moved = false; st.x0 = e.clientX; st.rot0 = st.rot;
    st.target = st.rot;
  };
  const onMove = (e: React.PointerEvent) => {
    const st = s.current;
    if (!st.down) return;
    const dx = e.clientX - st.x0;
    if (!st.moved) {
      if (Math.abs(dx) < 6) return;
      st.moved = true;
      setDragging(true);
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    }
    const W = root.current?.clientWidth || 1;
    st.rot = st.rot0 - dx / (W * 0.13);
    kick();
  };
  const onFigure = (i: number) => {
    if (s.current.moved || open !== null) return;
    if (i === mod(Math.round(s.current.target))) openLook();
    else turnTo(i);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { closeLook(); return; }
    if (open !== null) return;
    if (e.key === "ArrowRight") { e.preventDefault(); turn(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); turn(-1); }
    if (e.key === "Enter" && (e.target as HTMLElement).classList.contains("rg-stage")) { e.preventDefault(); openLook(); }
  };

  const variantOf = (p: Piece) => p.variants.find((v) => v.id === picked[p.handle]) ?? defaultVariant(p);
  const add = (pieces: Piece[], say: string) =>
    addToBag(pieces.map((p) => ({ p, v: variantOf(p) })).filter(({ v }) => v.available).map(({ p, v }) => ({ id: String(v.id), title: p.title, size: v.title, price: p.price, image: p.image })), say);

  return (
    <section
      ref={root}
      className={`rg${open !== null ? " is-open" : ""}`}
      data-in={inView ? "" : undefined}
      data-drag={dragging ? "" : undefined}
      style={{ "--tone": look.tone } as React.CSSProperties}
      aria-label="The edit"
      onKeyDown={onKey}
    >
      <div className="rw-grain" aria-hidden="true" />
      <header className="rg-bar">
        <a className="rg-brand" href="#home">{BRAND}</a>
        <nav className="rg-nav" aria-label="Main">
          {SITE.nav.map((n) => <a key={n.href} href={n.href} aria-current={n.href === "#edit" ? "page" : undefined}>{n.label}</a>)}
        </nav>
        <div className="rg-end">
          <button type="button" className="rg-bag" onClick={openCart} aria-label={`Open the bag, ${count} items`}>Bag <span>{count}</span></button>
          <button type="button" className="menu-btn" onClick={openMenu}>Menu</button>
        </div>
      </header>
      <div className="rg-floor" aria-hidden="true"><i /><i /></div>

      <div className="rg-head">
        <p className="rg-eyebrow">{RING.eyebrow}</p>
        <h2 className="rg-title" aria-label={RING.title.replace("\n", " ")}>
          {RING.title.split("\n").map((l) => <span key={l}><i>{l}</i></span>)}
        </h2>
      </div>

      <div
        className="rg-stage"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Looks on the ring"
        onPointerDown={onDown}
        onPointerMove={onMove}
      >
        {LOOKS.map((l, i) => (
          <div
            key={l.name}
            ref={(el) => { figs.current[i] = el; }}
            className={`rg-figure${i === front ? " is-front" : ""}${open === i ? " is-open" : ""}${wasOpen === i ? " was-open" : ""}`}
            style={{ "--i": i } as React.CSSProperties}
            aria-hidden={open !== null && open !== i}
            onClick={() => onFigure(i)}
          >
            <span className="rg-shadow" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.model} alt={i === shown ? l.alt : ""} draggable={false} />
            {open === i && l.pieces.map((p, k) => (
              <span key={p.handle} className="rg-spot" style={{ left: `${p.spot[0]}%`, top: `${p.spot[1]}%` }}>
                <button
                  type="button"
                  className={`rw-spot${hot === k ? " is-hot" : ""}${p.spot[0] > 60 ? " rw-spot--left" : ""}`}
                  style={{ "--k": k } as React.CSSProperties}
                  aria-label={`${p.title}, ${money(p.price)}`}
                  onPointerEnter={() => setHot(k)}
                  onPointerLeave={() => setHot(-1)}
                  onFocus={() => setHot(k)}
                  onBlur={() => setHot(-1)}
                  onClick={(e) => { e.stopPropagation(); setHot(k); }}
                >
                  <i />
                  <span className="rw-tag">{p.title} · {money(p.price)}</span>
                </button>
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* the look nearest you */}
      <div className="rg-near" key={`near-${front}`}>
        <p className="rg-count"><span>Look {two(front + 1)}</span><span>/ {two(N)}</span></p>
        <h3 className="rg-name"><span>{LOOKS[front].name}</span></h3>
        <button type="button" className="rg-view" onClick={openLook}>
          <span>View the look</span>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        </button>
      </div>

      <div className="rg-turn">
        <button type="button" aria-label="Previous look" onClick={() => turn(-1)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        </button>
        <span aria-hidden="true"><i />Drag to turn</span>
        <button type="button" aria-label="Next look" onClick={() => turn(1)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        </button>
      </div>

      {/* one look, up close */}
      <aside className="rg-panel" aria-hidden={open === null} aria-label={`${look.name}, in detail`}>
        <button ref={closeBtn} type="button" className="rg-close" onClick={closeLook} tabIndex={open === null ? -1 : 0}>
          <span>Close</span>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        </button>
        <div className="rg-panel-in" key={`panel-${shown}`}>
          <p className="rg-count"><span>Look {two(shown + 1)}</span><span>/ {two(N)}</span></p>
          <h3 className="rg-big"><span>{look.name}</span></h3>
          <p className="rg-line">{look.line}</p>
          <ul className="rg-pieces" role="list">
            {look.pieces.map((p, k) => {
              const v = variantOf(p);
              return (
                <li key={p.handle} className={hot === k ? "is-hot" : ""} onPointerEnter={() => setHot(k)} onPointerLeave={() => setHot(-1)}>
                  <span className="rw-thumb rg-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image} alt="" draggable={false} />
                  </span>
                  <span className="rg-what">
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{p.title}</span>
                    {p.compareAt && p.compareAt > p.price ? <s>{money(p.compareAt)}</s> : null}
                    <span style={{ display: "block", marginTop: 6 }}>
                      {p.variants.length > 1 ? (
                        <label className="rw-size">
                          <span className="rw-sr">Size of {p.title}</span>
                          <select value={v.id} tabIndex={open === null ? -1 : 0} onChange={(e) => setPicked((x) => ({ ...x, [p.handle]: Number(e.target.value) }))}>
                            {p.variants.map((x) => <option key={x.id} value={x.id} disabled={!x.available}>{x.title}{x.available ? "" : " · sold out"}</option>)}
                          </select>
                        </label>
                      ) : <span className="rw-one">{p.variants[0].title}</span>}
                    </span>
                  </span>
                  <span style={{ fontSize: 13 }}>{money(p.price)}</span>
                  <button type="button" className="rw-add" tabIndex={open === null ? -1 : 0} aria-label={`Add ${p.title} to bag`} onClick={() => add([p], `${p.title} added to your bag`)}>+</button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="rw-all rg-all" tabIndex={open === null ? -1 : 0} onClick={() => add(look.pieces, `${look.name} added to your bag`)}>
            <span>Add the look</span>
            <span>{money(total)}</span>
          </button>
        </div>
      </aside>
    </section>
  );
}
