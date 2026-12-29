import { BRAND, SITE } from "../data/looks";

export function Footer() {
  const number = SITE.whatsapp.replace(/\D/g, "");
  return (
    <footer className="sf" id="contact">
      <div>
        <p className="sf-brand">{BRAND}</p>
        <p className="sf-city">{SITE.city}</p>
        <p className="sf-line">{SITE.line}</p>
      </div>
      <nav aria-label="Footer">
        {SITE.nav.filter((n) => n.href !== "#contact").map((n) => <a key={n.href} href={n.href}>{n.label}</a>)}
        {number ? <a href={`https://wa.me/${number}`} target="_blank" rel="noopener noreferrer">WhatsApp</a> : null}
      </nav>
      <small>© 2026 {BRAND}. {SITE.city}.</small>
    </footer>
  );
}
