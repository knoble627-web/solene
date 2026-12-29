"use client";

/**
 * The bag, shared by every section on the page: what is in it, the notice
 * that confirms an add, the bag drawer (quantities, remove, total, order on
 * WhatsApp) and the phone menu. The bag is remembered in the browser, so a
 * refresh does not empty it.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { BRAND, SITE, money } from "../data/looks";

export type BagLine = { id: string; title: string; size: string; price: number; image: string; qty: number };
type Bag = {
  lines: BagLine[];
  count: number;
  total: number;
  add: (lines: Omit<BagLine, "qty">[], say: string) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
  openMenu: () => void;
  closeMenu: () => void;
};

const noop = () => {};
const Ctx = createContext<Bag>({
  lines: [], count: 0, total: 0,
  add: noop, setQty: noop, remove: noop, clear: noop,
  openCart: noop, closeCart: noop, openMenu: noop, closeMenu: noop,
});
export const useBag = () => useContext(Ctx);

const KEY = "vindex-bag-v1";

/** the order as a WhatsApp message */
function orderLink(lines: BagLine[], total: number) {
  const rows = lines.map((l) => `• ${l.title} (${l.size}) × ${l.qty} — ${money(l.price * l.qty)}`);
  const text = [
    `Hello ${BRAND}, I would like to order:`,
    "",
    ...rows,
    "",
    `Total: ${money(total)}`,
    "",
    "My name:",
    "Delivery area:",
  ].join("\n");
  const number = SITE.whatsapp.replace(/\D/g, "");
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + l.qty * l.price, 0);

  /* remember the bag */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) setLines(saved.filter((l) => l && typeof l.id === "string" && l.qty > 0));
    } catch { /* an unreadable bag is simply an empty one */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* private browsing: the bag still works this visit */ }
  }, [lines, loaded]);

  const add = useCallback<Bag["add"]>((items, say) => {
    if (!items.length) { setToast({ text: "Sorry, that is sold out in the chosen size", key: Date.now() }); return; }
    setLines((b) => {
      const next = b.map((l) => ({ ...l }));
      for (const it of items) {
        const hit = next.find((l) => l.id === it.id);
        if (hit) hit.qty += 1;
        else next.push({ ...it, qty: 1 });
      }
      return next;
    });
    setToast({ text: say, key: Date.now() });
  }, []);
  const setQty = useCallback((lineId: string, qty: number) => {
    setLines((b) => b.flatMap((l) => (l.id !== lineId ? [l] : qty > 0 ? [{ ...l, qty: Math.min(qty, 20) }] : [])));
  }, []);
  const remove = useCallback((lineId: string) => setLines((b) => b.filter((l) => l.id !== lineId)), []);
  const clear = useCallback(() => setLines([]), []);

  const openCart = useCallback(() => { setMenuOpen(false); setToast(null); setCartOpen(true); }, []);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  /* while a drawer or the menu is open: Escape closes it and the page behind does not scroll */
  useEffect(() => {
    if (!cartOpen && !menuOpen) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setCartOpen(false); setMenuOpen(false); } };
    window.addEventListener("keydown", esc);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); document.documentElement.style.overflow = prev; };
  }, [cartOpen, menuOpen]);

  const value = useMemo(
    () => ({ lines, count, total, add, setQty, remove, clear, openCart, closeCart, openMenu, closeMenu }),
    [lines, count, total, add, setQty, remove, clear, openCart, closeCart, openMenu, closeMenu],
  );

  return (
    <Ctx.Provider value={value}>
      {children}

      <div className="rw-toast" role="status" aria-live="polite">
        {toast ? (
          <p key={toast.key}>
            <span>{toast.text}</span>
            {count > 0 ? <button type="button" onClick={openCart}>View bag ({count})</button> : null}
          </p>
        ) : null}
      </div>

      {/* the bag */}
      <div className={`cart${cartOpen ? " is-open" : ""}`} inert={!cartOpen}>
        <div className="cart-back" onClick={closeCart} aria-hidden="true" />
        <aside className="cart-panel" role="dialog" aria-modal="true" aria-label="Your bag" aria-hidden={!cartOpen}>
          <header className="cart-head">
            <h2>Your bag <span>({count})</span></h2>
            <button type="button" className="cart-x" onClick={closeCart} aria-label="Close the bag">
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
            </button>
          </header>

          {lines.length ? (
            <ul className="cart-lines" role="list">
              {lines.map((l) => (
                <li key={l.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.image} alt="" draggable={false} />
                  <div className="cart-what">
                    <p className="cart-title">{l.title}</p>
                    <p className="cart-meta">Size {l.size} · {money(l.price)}</p>
                    <div className="cart-qty">
                      <button type="button" onClick={() => setQty(l.id, l.qty - 1)} aria-label={`One less ${l.title}`}>−</button>
                      <span aria-live="polite">{l.qty}</span>
                      <button type="button" onClick={() => setQty(l.id, l.qty + 1)} aria-label={`One more ${l.title}`}>+</button>
                      <button type="button" className="cart-remove" onClick={() => remove(l.id)}>Remove</button>
                    </div>
                  </div>
                  <b>{money(l.price * l.qty)}</b>
                </li>
              ))}
            </ul>
          ) : (
            <div className="cart-empty">
              <p>Your bag is empty.</p>
              <button type="button" onClick={closeCart}>Keep looking</button>
            </div>
          )}

          <footer className="cart-foot">
            <p className="cart-total"><span>Total</span><b>{money(total)}</b></p>
            {lines.length ? (
              <>
                <a className="cart-order" href={orderLink(lines, total)} target="_blank" rel="noopener noreferrer">
                  <span>Order on WhatsApp</span>
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
                </a>
                <button type="button" className="cart-clear" onClick={clear}>Empty the bag</button>
              </>
            ) : (
              <span className="cart-order is-off" aria-disabled="true">Order on WhatsApp</span>
            )}
            <p className="cart-note">Your order opens in WhatsApp, ready to send. We confirm sizes, delivery and payment with you there.</p>
          </footer>
        </aside>
      </div>

      {/* the phone menu */}
      <div className={`menu${menuOpen ? " is-open" : ""}`} inert={!menuOpen} aria-hidden={!menuOpen}>
        <button type="button" className="menu-x" onClick={closeMenu} aria-label="Close the menu">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
        </button>
        <p className="menu-brand">{BRAND}</p>
        <nav aria-label="Menu">
          {SITE.nav.map((n) => <a key={n.href} href={n.href} onClick={closeMenu}>{n.label}</a>)}
          <button type="button" onClick={openCart}>Bag ({count})</button>
        </nav>
        <p className="menu-city">{SITE.city}</p>
      </div>
    </Ctx.Provider>
  );
}
