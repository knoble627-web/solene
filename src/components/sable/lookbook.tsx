"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BRAND, LOOKS, SITE, defaultVariant, money, type Piece } from "../../data/looks";
import { useBag } from "../bag";

/**
 * The lookbook hero.
 *
 * The looks stand on a rail. The one in the middle is the current look: it
 * is full size, the big word behind it names it, and the page takes its
 * tint. Drag, swipe, use the arrow keys, the arrows or the numbered ticks to
 * move along the rail; left alone it walks on by itself.
 *
 * Click the middle figure (or "Shop the look") and the rail steps aside:
 * the figure moves over, its neighbours fade, and a panel opens with the
 * pieces, their sizes and an add-to-bag button.
 *
 * How it moves: `target` is where the rail should be (a look number,
 * fractional while dragging) and `pos` eases toward it every frame.
 * Each figure reads its distance from `pos` and from that alone works
 * out where it stands, how big it is and how visible. Nothing in the
 * frame loop goes through React.
 */

const N = LOOKS.length;
/** give a figure's box the same shape as its picture */
const fit = (img: HTMLImageElement) => {
  if (img.naturalWidth && img.parentElement) img.parentElement.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
};
const AUTOPLAY_MS = 4200;
const IDLE_BEFORE_AUTOPLAY_MS = 7000;

const mod = (a: number, n: number) => ((a % n) + n) % n;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function Lookbook() {
  const stage = useRef<HTMLDivElement>(null);
  const figures = useRef<(HTMLButtonElement | null)[]>([]);
  const panel = useRef<HTMLElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  // `open` / `detail`: is the detail panel open, and how far (0–1) the rail has moved aside for it
  const rail = useRef({ pos: 0, target: 0, dragging: false, lastTouch: 0, started: 0, open: false, detail: 0 });
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const [picked, setPicked] = useState<Record<string, number>>({}); // piece handle → chosen variant id
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState(-1);
  const activeRef = useRef(0);
  const { count, add, openCart, openMenu } = useBag();

  /** Move the rail to a look number (any integer; it wraps). */
  const goTo = useCallback((target: number, fromUser = true) => {
    rail.current.target = target;
    if (fromUser) rail.current.lastTouch = performance.now();
  }, []);
  const step = useCallback((by: number, fromUser = true) => goTo(Math.round(rail.current.target) + by, fromUser), [goTo]);

  /** Jump to look `i` by the shortest way round. */
  const goToLook = useCallback((i: number) => {
    const here = Math.round(rail.current.target);
    let d = mod(i - here, N);
    if (d > N / 2) d -= N;
    goTo(here + d);
  }, [goTo]);

  /* ── the frame loop ─────────────────────────────────────────────── */
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = rail.current;
    r.started = performance.now();
    r.lastTouch = r.started - IDLE_BEFORE_AUTOPLAY_MS + 2600; // first auto-step a little after the entrance
    let raf = 0;
    let lastAuto = r.started;
    let W = el.clientWidth;
    let fh = 0;
    let seen = true;
    let band = 0, panelW = 0, panelH = 0, phone = false;

    const measure = () => {
      W = el.clientWidth;
      fh = figures.current[0]?.offsetHeight ?? 0;
      const host = el.parentElement!;
      band = host.clientHeight - (el.offsetTop + el.offsetHeight);
      panelW = panel.current?.offsetWidth ?? 0;
      panelH = panel.current?.offsetHeight ?? 0;
      phone = W <= 720; // below this the panel is a sheet from the bottom, not a column on the right
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (panel.current) ro.observe(panel.current);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.05 });
    io.observe(el);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!seen || !fh) { if (!fh) measure(); return; }

      // walk on by itself when nobody has touched it for a while
      if (!reduce && !r.dragging && !r.open && !document.hidden && now - r.lastTouch > IDLE_BEFORE_AUTOPLAY_MS && now - lastAuto > AUTOPLAY_MS) {
        r.target = Math.round(r.target) + 1;
        lastAuto = now;
      }

      r.pos = reduce ? r.target : r.pos + (r.target - r.pos) * (r.dragging ? 0.3 : 0.085);
      if (Math.abs(r.target - r.pos) < 0.0004) r.pos = r.target;

      const current = mod(Math.round(r.target), N);
      if (current !== activeRef.current) {
        setPrevious(activeRef.current);
        activeRef.current = current;
        setActive(current);
      }

      // how far apart the figures stand: tied to their height, opened up on wide screens
      // (these figures are wider than a slim cut-out, so they stand a little further apart)
      const gap = Math.max(fh * 0.5, Math.min(W * 0.24, fh * 0.78));
      const intro = reduce ? 1 : clamp((now - r.started) / 1000, 0, 4);

      // the detail panel: the rail eases aside for it
      const goal = r.open ? 1 : 0;
      r.detail = reduce ? goal : r.detail + (goal - r.detail) * 0.1;
      if (Math.abs(goal - r.detail) < 0.001) r.detail = goal;
      const k = r.detail;
      // desktop: slide left to the middle of the space the panel leaves. phone: lift above the sheet and shrink to fit.
      const shiftX = phone ? 0 : -(panelW / 2) * k;
      const lift = phone ? Math.max(0, panelH - band) * k : 0;
      const fit = phone ? Math.min(1, (el.offsetHeight + band - panelH - 8) / fh) : 1.05;

      for (let i = 0; i < N; i++) {
        const node = figures.current[i];
        if (!node) continue;
        const d = mod(i - r.pos + N / 2, N) - N / 2; // signed distance from the middle, in looks
        const a = Math.abs(d);
        // a figure half-way round is invisible, so its jump from one end to the other is never seen
        const near = clamp(1 - a, 0, 1); // 1 for the middle figure, 0 for everyone else
        const scale = (1 - 0.3 * Math.min(a, 1) - 0.07 * clamp(a - 1, 0, 2)) * (1 + (fit - 1) * k * near);
        // the others fade away while the panel is open
        const fade = (1 - clamp((a - 2.2) / 0.9, 0, 1)) * (1 - k * clamp(a * 2.5, 0, 1));
        // the entrance: figures rise into place, the middle one first
        const t = clamp((intro - 0.15 - a * 0.13) / 0.9, 0, 1);
        const rise = 1 - Math.pow(1 - t, 3);
        const x = d * gap * (1 + 0.25 * k) + shiftX;
        const y = (1 - rise) * 0.07 * fh - lift;
        node.style.transform = `translate3d(${(x - (node.offsetWidth / 2)).toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        node.style.opacity = (fade * rise).toFixed(3);
        node.style.zIndex = String(100 - Math.round(a * 10));
        node.style.visibility = fade <= 0.001 ? "hidden" : "visible";
        node.tabIndex = a < 0.5 ? -1 : fade > 0.5 ? 0 : -1;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  /* ── drag / swipe ───────────────────────────────────────────────── */
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const r = rail.current;
    let startX = 0, startY = 0, startTarget = 0, moved = 0, lastX = 0, lastT = 0, speed = 0, id = -1, locked: "x" | "y" | null = null;

    const gap = () => {
      const fh = figures.current[0]?.offsetHeight ?? 400;
      return Math.max(fh * 0.5, Math.min(el.clientWidth * 0.24, fh * 0.78));
    };
    const down = (e: PointerEvent) => {
      if (r.open) return; // the rail holds still while the panel is open
      if (e.pointerType === "mouse" && e.button !== 0) return;
      id = e.pointerId; startX = lastX = e.clientX; startY = e.clientY; lastT = e.timeStamp;
      startTarget = r.target; moved = 0; speed = 0; locked = null;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (!locked) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        locked = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (locked === "x") { r.dragging = true; el.setPointerCapture(id); el.classList.add("is-dragging"); }
      }
      if (locked !== "x") return;
      moved = Math.abs(dx);
      const dt = Math.max(1, e.timeStamp - lastT);
      speed = 0.7 * speed + 0.3 * ((e.clientX - lastX) / dt);
      lastX = e.clientX; lastT = e.timeStamp;
      r.target = startTarget - dx / gap();
      r.lastTouch = performance.now();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      if (!r.dragging) return;
      r.dragging = false;
      el.classList.remove("is-dragging");
      // a flick carries on a little, then the rail settles on a look
      const fling = clamp((-speed * 180) / gap(), -1.2, 1.2);
      r.target = Math.round(r.target + fling);
      r.lastTouch = performance.now();
      // the click that follows a drag must not also pick a figure
      if (moved > 6) el.dataset.dragged = "1";
      setTimeout(() => { delete el.dataset.dragged; }, 0);
    };
    // a sideways trackpad swipe moves the rail; vertical scrolling is left alone
    let wheelAcc = 0, wheelTimer = 0;
    const wheel = (e: WheelEvent) => {
      if (r.open) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      wheelAcc += e.deltaX;
      r.lastTouch = performance.now();
      if (Math.abs(wheelAcc) > 60) { r.target = Math.round(r.target) + Math.sign(wheelAcc); wheelAcc = 0; }
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => { wheelAcc = 0; }, 180);
    };
    const key = (e: KeyboardEvent) => {
      if (r.open) return;
      if (e.key === "ArrowRight") { step(1); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); }
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("keydown", key);
      window.clearTimeout(wheelTimer);
    };
  }, [step]);

  /* ── the detail panel ───────────────────────────────────────────── */
  const stageHadFocus = useRef(false);
  useEffect(() => {
    rail.current.open = open;
    rail.current.lastTouch = performance.now();
    if (!open) { if (stageHadFocus.current) stage.current?.focus({ preventScroll: true }); return; }
    stageHadFocus.current = true;
    const t = window.setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 350);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => { window.clearTimeout(t); window.removeEventListener("keydown", esc); };
  }, [open]);

  const look = LOOKS[active];
  const total = look.pieces.reduce((s, p) => s + p.price, 0);
  const variantOf = (p: Piece) => p.variants.find((v) => v.id === picked[p.handle]) ?? defaultVariant(p);
  const line = (p: Piece) => { const v = variantOf(p); return { id: String(v.id), title: p.title, size: v.title, price: p.price, image: p.image, ok: v.available }; };
  const addLook = () => {
    add(look.pieces.map(line).filter((l) => l.ok).map(({ ok: _ok, ...l }) => l), `${look.name} added to your bag`);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };
  const addPiece = (p: Piece) => {
    const { ok, ...l } = line(p);
    add(ok ? [l] : [], `${p.title} added to your bag`);
  };

  return (
    <section
      className={`sable${open ? " is-open" : ""}`}
      style={{ ["--tint" as string]: look.tone, ["--ink-word" as string]: look.ink }}
      aria-roledescription="carousel"
      aria-label={`${BRAND} ${SITE.season} lookbook`}
    >
      <header className="sable-nav">
        <a href="#home" className="sable-brand" aria-label={`${BRAND} home`}>{BRAND}</a>
        <nav aria-label="Main">
          {SITE.nav.map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
        </nav>
        <div className="sable-end">
          <button type="button" className="sable-bag" onClick={openCart} aria-label={`Open the bag, ${count} items`}>Bag <span key={count}>{count}</span></button>
          <button type="button" className="menu-btn" onClick={openMenu}>Menu</button>
        </div>
      </header>

      <p className="sable-season"><span>{SITE.season} · {SITE.city}</span>{SITE.line}</p>

      {/* the big word behind the figures */}
      <div className="sable-words" aria-hidden>
        {LOOKS.map((l, i) => (
          <span key={l.name} className={i === active ? "is-on" : i === previous ? "is-off" : ""} style={{ ["--len" as string]: l.name.length, color: l.ink }}>
            <em>{l.name}</em>
          </span>
        ))}
      </div>

      {/* the rail */}
      <div
        className="sable-stage" ref={stage} tabIndex={0} aria-label="Looks — drag or use the arrow keys"
        onClick={(e) => { if (open && e.target === e.currentTarget) setOpen(false); }}
      >
        {LOOKS.map((l, i) => (
          <button
            key={l.name}
            type="button"
            ref={(n) => { figures.current[i] = n; }}
            className="sable-figure"
            style={{ aspectRatio: `${l.w} / 1400` }}
            onClick={(e) => {
              if (stage.current?.dataset.dragged) { e.preventDefault(); return; }
              // the middle figure opens (or closes) its details; any other one comes to the middle
              if (i === active) setOpen((o) => !o); else if (!open) goToLook(i);
            }}
            aria-label={i === active ? `Look ${String(i + 1).padStart(2, "0")}: ${l.heading} — ${open ? "close" : "view"} details` : `Look ${String(i + 1).padStart(2, "0")}: ${l.heading}`}
            aria-expanded={i === active ? open : undefined}
            aria-current={i === active}
          >
            <span className="sable-shadow" aria-hidden />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.model} alt="" width={l.w} height={1400} draggable={false} decoding="async" ref={(el) => { if (el?.complete) fit(el); }} onLoad={(e) => fit(e.currentTarget)} />
          </button>
        ))}
      </div>

      {/* what you are looking at */}
      <footer className="sable-info">
        <div className="sable-look" aria-live="polite">
          <p className="sable-count"><b>Look {String(active + 1).padStart(2, "0")}</b> / {String(N).padStart(2, "0")}</p>
          <h1 key={look.name}>{look.heading}</h1>
          <ul key={look.name + "-pieces"}>
            {look.pieces.map((p, i) => (
              <li key={p.handle} style={{ ["--i" as string]: i }}><button type="button" onClick={() => setOpen(true)}><span>{p.title}</span><span>{money(p.price)}</span></button></li>
            ))}
          </ul>
        </div>

        <div className="sable-controls">
          <button type="button" onClick={() => step(-1)} aria-label="Previous look" className="sable-arrow">←</button>
          <ol>
            {LOOKS.map((l, i) => (
              <li key={l.name}>
                <button type="button" onClick={() => goToLook(i)} aria-label={`Go to look ${i + 1}, ${l.name}`} aria-current={i === active} />
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => step(1)} aria-label="Next look" className="sable-arrow">→</button>
        </div>

        <div className="sable-buy">
          <p><span>The full look</span><b key={look.name}>{money(total)}</b></p>
          <button type="button" className="sable-cta" onClick={() => setOpen(true)}>Shop the look <i aria-hidden>→</i></button>
        </div>
      </footer>

      {/* the details of the look in the middle */}
      <aside className="sable-panel" ref={panel} aria-label={`${look.heading} — details`} aria-hidden={!open} inert={!open}>
        <button type="button" ref={closeBtn} className="sable-close" onClick={() => setOpen(false)} aria-label="Close details">
          <span aria-hidden>×</span>
        </button>
        <div className="sable-panel-in" key={look.name}>
          <p className="sable-count"><b>Look {String(active + 1).padStart(2, "0")}</b> / {String(N).padStart(2, "0")} · {SITE.season}</p>
          <h2>{look.heading}</h2>
          <p className="sable-note">{look.line}</p>

          <ul className="sable-pieces">
            {look.pieces.map((p, i) => {
              const chosen = variantOf(p);
              return (
                <li key={p.handle} style={{ ["--i" as string]: i }}>
                  <div className="sable-piece-head">
                    <span className="sable-piece-n">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{p.title}</h3>
                      <p>{p.detail}</p>
                    </div>
                    <b>{money(p.price)}</b>
                  </div>
                  <div className="sable-sizes" role="radiogroup" aria-label={`Size for ${p.title}`}>
                    {p.variants.map((v) => (
                      <button
                        key={v.id} type="button" role="radio" aria-checked={chosen.id === v.id} disabled={!v.available}
                        title={v.available ? undefined : "Sold out"}
                        onClick={() => setPicked((m) => ({ ...m, [p.handle]: v.id }))}
                      >{v.title}</button>
                    ))}
                    <button type="button" className="sable-piece-add" onClick={() => addPiece(p)}>Add</button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="sable-panel-foot">
            <p><span>The full look</span><b>{money(total)}</b></p>
            <button type="button" className="sable-cta" onClick={addLook} aria-live="polite">
              {added ? "Added to bag ✓" : <>Add the look to bag <i aria-hidden>→</i></>}
            </button>
          </div>
          <p className="sable-small">Each piece can also be bought on its own. Open your bag to send the order on WhatsApp.</p>
        </div>
      </aside>
    </section>
  );
}
