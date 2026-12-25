/* global React, ReactDOM, HeroHelix, SpineHelix, useTweaks, TweaksPanel, TweakSection, TweakRadio, TweakToggle, useT, useLang, setLang, SUPPORTED_LANGS */
const { useState, useEffect, useRef, useCallback } = React;

const CALENDLY_URL = "https://calendly.com/"; // user can swap
// Set this once the recognition film cut is ready in videos/.
const RECOGNITION_VIDEO_SRC = "videos/endgame.mp4";

// ─── Lightbox context ─────────────────────────────────────────────
// One shared opener lets every clickable image/video tile request a
// fullscreen view + ←/→ keyboard nav + click-to-close. items is a list
// of { type: 'image'|'video', src } and index is the starting position.
const LightboxContext = React.createContext(() => {});

// ─── Lightbox ─────────────────────────────────────────────────────
function Lightbox({ items, startIndex, onClose }) {
  const [idx, setIdx] = useState(startIndex || 0);
  const total = items.length;

  // Keyboard nav + body scroll lock
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") setIdx((i) => (i - 1 + total) % total);
      else if (e.key === "ArrowRight") setIdx((i) => (i + 1) % total);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [total, onClose]);

  const prev = (e) => { e && e.stopPropagation(); setIdx((i) => (i - 1 + total) % total); };
  const next = (e) => { e && e.stopPropagation(); setIdx((i) => (i + 1) % total); };
  const cur = items[idx];

  return (
    <div className="lb" role="dialog" aria-modal="true" onClick={onClose}>
      <button className="lb__close" onClick={(e) => { e.stopPropagation(); onClose(); }} aria-label="Close">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M5 5 L19 19 M19 5 L5 19" />
        </svg>
      </button>
      {total > 1 && (
        <button className="lb__nav lb__nav--prev" onClick={prev} aria-label="Previous">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5 L8 12 L15 19" />
          </svg>
        </button>
      )}
      {total > 1 && (
        <button className="lb__nav lb__nav--next" onClick={next} aria-label="Next">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 5 L16 12 L9 19" />
          </svg>
        </button>
      )}
      <div className="lb__stage" onClick={(e) => e.stopPropagation()}>
        {cur.type === "video" ? (
          <video
            key={cur.src}
            className="lb__media"
            src={cur.src}
            controls
            autoPlay
            loop
            playsInline
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <img
            key={cur.src}
            className="lb__media"
            src={cur.src}
            alt=""
            onClick={onClose}
          />
        )}
      </div>
      {cur.caption && (
        <div className="lb__caption" onClick={(e) => e.stopPropagation()}>
          {cur.tag && <span className="lb__caption-tag">{cur.tag}</span>}
          <span className="lb__caption-title">{cur.caption}</span>
          {cur.link && (
            <a className="lb__caption-link" href={cur.link} target="_blank" rel="noopener noreferrer">
              <XMark /> {cur.linkLabel}
            </a>
          )}
        </div>
      )}
      {total > 1 && (
        <div className="lb__counter">
          {String(idx + 1).padStart(2, "0")} <span>/</span> {String(total).padStart(2, "0")}
        </div>
      )}
    </div>
  );
}

// ─── Sentence-break helper ────────────────────────────────────────
// and renders each sentence on its own line via <br/>. Conversational
// rhythm — every sentence breathes.
function br(text) {
  if (!text) return null;
  const parts = String(text).split(/(?<=[.!?])\s+(?=\S)/);
  return parts.map((p, i) => (
    <React.Fragment key={i}>
      {i > 0 && <br />}
      {p}
    </React.Fragment>
  ));
}

// ─── Hook: scroll progress ─────────────────────────────────────────
function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? window.scrollY / max : 0);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return p;
}

// ─── Hook: reveal-on-scroll ────────────────────────────────────────
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll("[data-reveal]");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-revealed");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

// ─── Flag icons ───────────────────────────────────────────────────
function Flag({ code }) {
  // Compact 60×40 (3:2) SVG flags. Drawn at the size of the wrapper.
  const sw = 60, sh = 40;
  if (code === "en") {
    // Union Jack — simplified but recognizable
    return (
      <svg viewBox={`0 0 ${sw} ${sh}`} className="flag__svg" aria-hidden="true">
        <rect width={sw} height={sh} fill="#012169" />
        {/* White diagonals */}
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" strokeWidth="8" />
        {/* Red diagonals — split via clip so only half visible per cross */}
        <path d="M0,0 L60,40" stroke="#C8102E" strokeWidth="3" clipPath="inset(0 50% 0 0)" />
        <path d="M60,0 L0,40"  stroke="#C8102E" strokeWidth="3" clipPath="inset(0 0 0 50%)" />
        {/* White cross */}
        <rect x="0" y="15" width={sw} height="10" fill="#fff" />
        <rect x="25" y="0" width="10" height={sh} fill="#fff" />
        {/* Red cross */}
        <rect x="0" y="17" width={sw} height="6" fill="#C8102E" />
        <rect x="27" y="0" width="6" height={sh} fill="#C8102E" />
      </svg>
    );
  }
  if (code === "de") {
    return (
      <svg viewBox={`0 0 ${sw} ${sh}`} className="flag__svg" aria-hidden="true">
        <rect width={sw} height={sh / 3}             y="0"          fill="#000" />
        <rect width={sw} height={sh / 3}             y={sh / 3}     fill="#DD0000" />
        <rect width={sw} height={sh - (sh / 3) * 2}  y={(sh / 3) * 2} fill="#FFCE00" />
      </svg>
    );
  }
  if (code === "ru") {
    return (
      <svg viewBox={`0 0 ${sw} ${sh}`} className="flag__svg" aria-hidden="true">
        <rect width={sw} height={sh / 3}             y="0"          fill="#FFFFFF" />
        <rect width={sw} height={sh / 3}             y={sh / 3}     fill="#0039A6" />
        <rect width={sw} height={sh - (sh / 3) * 2}  y={(sh / 3) * 2} fill="#D52B1E" />
      </svg>
    );
  }
  return null;
}

// ─── Language picker ──────────────────────────────────────────────
function LanguagePicker() {
  const [lang, setLng] = useLang();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const langs = [
    { code: "en", label: "English" },
    { code: "de", label: "Deutsch" },
    { code: "ru", label: "Русский" },
  ];
  const active = langs.find((l) => l.code === lang) || langs[0];

  // Close the mobile dropdown on outside click + Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!wrapRef.current || !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="lang" ref={wrapRef} aria-label="Language">
      {/* Inline three-flag picker — desktop. */}
      <div className="lang__inline" role="group" aria-label="Language">
        {langs.map((l) => (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={lang === l.code}
            aria-label={l.label}
            title={l.label}
            className={`lang__flag ${lang === l.code ? "is-active" : ""}`}
            onClick={() => setLng(l.code)}
          >
            <Flag code={l.code} />
          </button>
        ))}
      </div>

      {/* Compact dropdown — mobile. */}
      <button
        type="button"
        className={`lang__trigger ${open ? "is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Language: ${active.label}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="lang__trigger-flag" aria-hidden="true"><Flag code={active.code} /></span>
        <span className="lang__chevron" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9 L12 15 L18 9" />
          </svg>
        </span>
      </button>
      {open && (
        <ul className="lang__menu" role="listbox" aria-label="Language">
          {langs.map((l) => (
            <li key={l.code} role="option" aria-selected={lang === l.code}>
              <button
                type="button"
                className={`lang__menu-item ${lang === l.code ? "is-active" : ""}`}
                onClick={() => { setLng(l.code); setOpen(false); }}
              >
                <span className="lang__menu-flag" aria-hidden="true"><Flag code={l.code} /></span>
                <span className="lang__menu-label">{l.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Section rail ─────────────────────────────────────────────────
// Left-margin table of contents from 1280px up: a dot and a coined word
// per section, always visible, the current one gold. The words are
// brand vocabulary (same in every language) and each is the link to its
// section; the plain section name lives in the link's aria-label. Same
// 35% scroll horizon as the mobile dropdown. CSS widens the gutter just
// enough that the content column never runs under the rail.
const RAIL_STOPS = [
  { id: "top",          word: "Firstlight",  key: "rail.top" },
  { id: "services",     word: "Storycraft",  key: "nav.services" },
  { id: "work",         word: "Proofreel",   key: "nav.work" },
  { id: "approach",     word: "Heartwiring", key: "nav.approach" },
  { id: "testimonials", word: "Afterwords",  key: "nav.voices" },
  { id: "tools",        word: "Framesmithy", key: "nav.tools" },
  { id: "builder",      word: "Chainworks",  key: "rail.builder" },
  { id: "contact",      word: "Openline",    key: "rail.contact" },
];

function SectionRail() {
  const t = useT();
  const [active, setActive] = useState(RAIL_STOPS[0].id);
  useEffect(() => {
    const els = RAIL_STOPS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!els.length) return;
    // Eight rect reads per scroll event — cheap enough to run inline;
    // nothing to coalesce.
    const compute = () => {
      const horizon = window.innerHeight * 0.35;
      let current = els[0].id;
      for (const el of els) {
        if (el.getBoundingClientRect().top <= horizon) current = el.id;
      }
      setActive(current);
    };
    compute();
    window.addEventListener("scroll", compute, { passive: true });
    window.addEventListener("resize", compute);
    return () => {
      window.removeEventListener("scroll", compute);
      window.removeEventListener("resize", compute);
    };
  }, []);
  return (
    <nav className="srail" aria-label={t("rail.label")}>
      <ol className="srail__list">
        {RAIL_STOPS.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id} className={`srail__stop ${on ? "is-active" : ""}`}>
              <a href={`#${s.id}`} aria-current={on ? "location" : undefined} aria-label={`${s.word} — ${t(s.key)}`}>
                <span className="srail__dot" aria-hidden="true" />
                <span className="srail__word" aria-hidden="true">{s.word}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ─── Top nav ───────────────────────────────────────────────────────
// SectionDropdown — mobile-only compact dropdown that shows the current
// in-view section and lets the user jump to others. The active section
// is tracked via IntersectionObserver so the label updates as the user
// scrolls. On desktop the regular .nav__links shows instead.
function SectionDropdown() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("services");
  const wrapRef = useRef(null);

  // Re-evaluate the active section as the user scrolls. We use a
  // "horizon" of 35% from the top of the viewport: whichever section
  // crosses that horizon most recently is treated as current.
  useEffect(() => {
    const sections = ["services", "work", "approach", "testimonials", "tools"];
    const els = sections.map((id) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return;
    const compute = () => {
      const horizon = window.innerHeight * 0.35;
      let current = "services";
      for (const el of els) {
        if (el.getBoundingClientRect().top <= horizon) current = el.id;
      }
      setActive(current);
    };
    compute();
    window.addEventListener("scroll", compute, { passive: true });
    window.addEventListener("resize", compute);
    return () => {
      window.removeEventListener("scroll", compute);
      window.removeEventListener("resize", compute);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!wrapRef.current || !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const sectionItems = [
    { id: "services", label: t("nav.services") },
    { id: "work", label: t("nav.work") },
    { id: "approach", label: t("nav.approach") },
    { id: "testimonials", label: t("nav.voices") },
    { id: "tools", label: t("nav.tools") },
  ];
  const activeItem = sectionItems.find((s) => s.id === active) || sectionItems[0];

  return (
    <div className="section-dd" ref={wrapRef}>
      <button
        type="button"
        className={`section-dd__trigger ${open ? "is-open" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Section: ${activeItem.label}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="section-dd__label">{activeItem.label}</span>
        <span className="section-dd__chevron" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9 L12 15 L18 9" />
          </svg>
        </span>
      </button>
      {open && (
        <ul className="section-dd__menu" role="menu">
          {sectionItems.map((s) => (
            <li key={s.id} role="none">
              <a
                href={`#${s.id}`}
                role="menuitem"
                className={`section-dd__item ${s.id === active ? "is-active" : ""}`}
                onClick={() => setOpen(false)}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Nav({ onChat }) {
  const t = useT();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <nav className={`nav ${scrolled ? "nav--scrolled" : ""}`}>
      <a href="#top" className="nav__logo" data-comment-anchor="logo">
        <span className="nav__logo-mark">
          <img src="logos/kev-mark.webp" alt="" />
        </span>
        <span className="nav__logo-text">Kevin Germin</span>
      </a>
      <ul className="nav__links">
        <li><a href="#services">{t("nav.services")}</a></li>
        <li><a href="#work">{t("nav.work")}</a></li>
        <li><a href="#approach">{t("nav.approach")}</a></li>
        <li><a href="#testimonials">{t("nav.voices")}</a></li>
        <li><a href="#tools">{t("nav.tools")}</a></li>
      </ul>
      <SectionDropdown />
      <div className="nav__right">
        <LanguagePicker />
        <button className="btn btn--ghost" onClick={onChat}>
          {t("nav.cta")} <span className="btn__arrow">→</span>
        </button>
      </div>
    </nav>
  );
}

// ─── Hero ──────────────────────────────────────────────────────────
function Hero({ progress, onChat }) {
  const t = useT();
  const headline = t("hero.headline");
  const [textVisible, setTextVisible] = useState(true);
  const bgRef = useRef(null);

  // Defensive mute lock — if anything (browser autoplay heuristics, an
  // extension, a stray fullscreen handoff) flips the hero's muted flag,
  // snap it back. The hero is ambient atmosphere; it must never speak.
  useEffect(() => {
    const el = bgRef.current;
    if (!el) return;
    // defaultMuted is the property the browser checks before autoplay; React
    // doesn't accept it as a JSX prop, so we set it imperatively here.
    el.defaultMuted = true;
    const lock = () => {
      if (!el.muted) el.muted = true;
      if (el.volume !== 0) el.volume = 0;
    };
    lock();
    el.addEventListener("play", lock);
    el.addEventListener("volumechange", lock);
    return () => {
      el.removeEventListener("play", lock);
      el.removeEventListener("volumechange", lock);
    };
  }, []);

  return (
    <header className={`hero ${textVisible ? "" : "hero--text-hidden"}`} id="top" data-screen-label="01 Hero">
      <div className="hero__media">
        <video
          ref={bgRef}
          className="hero__bg-video"
          src="videos/hero-bg.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
        />
        <div className="hero__veil" />
        <div className="hero__vignette" />
      </div>

      <div className="hero__helix">
        <HeroHelix progress={progress} />
      </div>

      <div className="hero__inner">
        <div className="hero__title-row">
          <h1 className="hero__title" key={headline /* re-trigger word-fade on lang switch */}>
            {headline.split(" ").map((w, i) => (
              <span key={i} className="hero__word" style={{ animationDelay: `${0.4 + i * 0.08}s` }}>{w}</span>
            ))}
          </h1>
          <button
            type="button"
            className="hero__toggle"
            onClick={() => setTextVisible((v) => !v)}
            aria-label={textVisible ? "Hide overlay text" : "Show overlay text"}
            title={textVisible ? "Hide text" : "Show text"}
          >
            {textVisible ? (
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12 C5 7, 9 5, 12 5 S19 7, 21 12 C19 17, 15 19, 12 19 S5 17, 3 12 Z" />
                <circle cx="12" cy="12" r="2.5" />
                <path d="M4 4 L20 20" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12 C5 7, 9 5, 12 5 S19 7, 21 12 C19 17, 15 19, 12 19 S5 17, 3 12 Z" />
                <circle cx="12" cy="12" r="2.5" />
              </svg>
            )}
          </button>
        </div>

        <p className="hero__sub">{br(t("hero.sub"))}</p>

        <div className="hero__portrait hero__portrait--inline">
          <image-slot id="hero-portrait-mobile" shape="circle" placeholder="Portrait" src="images/portrait.webp"></image-slot>
          <div className="hero__portrait-ring" />
          <div className="hero__portrait-meta">
            <div className="hero__portrait-name">{t("hero.portraitName")}</div>
            <div className="hero__portrait-role">{t("hero.portraitRole")}</div>
          </div>
        </div>

        <div className="hero__row">
          <button className="btn btn--solid" onClick={onChat}>
            {t("hero.cta")} <span className="btn__arrow">→</span>
          </button>
          <a className="btn btn--link" href="#work">{t("hero.seeWork")}</a>
        </div>
      </div>

      <div className="hero__portrait hero__portrait--floating">
        <image-slot id="hero-portrait" shape="circle" placeholder="Portrait" src="images/portrait.webp"></image-slot>
        <div className="hero__portrait-ring" />
        <div className="hero__portrait-meta">
          <div className="hero__portrait-name">{t("hero.portraitName")}</div>
          <div className="hero__portrait-role">{t("hero.portraitRole")}</div>
        </div>
      </div>
    </header>
  );
}

// ─── Worked for ────────────────────────────────────────────────────
function WorkedFor() {
  const t = useT();
  const sectionRef = useRef(null);
  // Hold the marquee at its start (Superteam first) until the section
  // scrolls into view, then let it roll — once.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          el.classList.add("is-inview");
          io.unobserve(el);
        }
      });
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const logos = [
    { name: "Superteam Germany", href: "https://x.com/SuperteamDE/status/2065521385057767707", src: "logos/superteam.webp", h: 34 },
    { name: "Accenture",        href: "https://www.accenture.com/",          src: "logos/accenture.webp",         h: 30 },
    { name: "Siemens",          href: "https://www.siemens.com/",            src: "logos/siemens.webp",           h: 27 },
    { name: "VW Kraftwerk",     href: "https://www.vw-kraftwerk.de/",        src: "logos/vw-kraftwerk.webp",      h: 32 },
    { name: "ETAS",             href: "https://www.etas.com/",               src: "logos/etas.webp",              h: 24 },
    { name: "BWS Consulting",   href: "https://bws-group.de/",               src: "logos/bws.webp",               h: 34 },
    { name: "Koramis · telent", href: "https://www.telent.de/de/",           src: "logos/koramis.webp",           h: 27 },
    { name: "Tokiphy",          href: "https://www.tokiphy.com/",            src: "logos/tokiphy.webp",           h: 30 },
    { name: "Responsive Fashion Institute", href: "https://www.responsivefashion.institute/", src: "logos/responsive-fashion.webp", h: 28 },
  ];
  const renderRow = (prefix) => logos.map((l) => (
    <li key={`${prefix}-${l.name}`} className="worked__logo">
      <a href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.name} title={l.name}>
        <img src={`${l.src}?v=5`} alt={l.name} style={{ height: `${l.h}px` }} />
      </a>
    </li>
  ));
  return (
    <section className="worked" ref={sectionRef} aria-label={t("worked.label")}>
      <div className="worked__head">
        <h2 className="worked__title">{t("worked.label")}</h2>
        <div className="worked__rule" />
      </div>
      <div className="worked__marquee">
        <ul className="worked__track">{renderRow("a")}</ul>
        <ul className="worked__track" aria-hidden="true">{renderRow("b")}</ul>
      </div>
    </section>
  );
}

// VideoPlayer — lazy-load video with a play overlay and custom controls.
// By default the <video> element is NOT mounted until the user clicks
// the play button — no bytes hit the wire until they opt in. Once
// activated, the clip plays end-to-end with sound, two controls show
// (play/pause and maximize), and the seek bar is intentionally hidden
// so visitors can't scrub past the privacy-protected cuts.
//
// preview={true} opts into a different mode: the video mounts in the
// background and silently loops the first PREVIEW_SECS seconds, muted,
// behind the play overlay. Click play → switches to full activated
// playback (unmuted, no time cap). The element doesn't reload; we just
// swap mute/loop state on the same element.
const PREVIEW_SECS = 10;

function VideoPlayer({ src, poster, t, preview = false, playLabelKey = "work.playFull" }) {
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  // Where the wrap normally lives so we can return it after pseudo-fs.
  const originRef = useRef(null);
  const [activated, setActivated] = useState(false);
  const [paused, setPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Tracks whether we entered the JS-driven pseudo-fullscreen fallback
  // (used when the real Fullscreen API is blocked, e.g. in iframes
  // without allow="fullscreen"). Distinct from isFullscreen so we know
  // which exit path to take.
  const pseudoFsRef = useRef(false);
  const showVideo = activated || preview;

  // Mirror the browser's REAL fullscreen state into local React state so
  // the maximize icon flips correctly (enter ↔ exit) when the user uses
  // the native API. Pseudo-fullscreen state is set imperatively below.
  useEffect(() => {
    const sync = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement || null;
      const onUs = fsEl === wrapRef.current;
      if (onUs) setIsFullscreen(true);
      else if (!pseudoFsRef.current) setIsFullscreen(false);
    };
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  useEffect(() => {
    if (!showVideo) return;
    const el = videoRef.current;
    if (!el) return;

    const onPlay = () => setPaused(false);
    const onPause = () => setPaused(true);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);

    // Cap playback to PREVIEW_SECS while still in preview mode (i.e.
    // before activation). Once activated we let the full clip run.
    const onTime = () => {
      if (preview && !activated && el.currentTime >= PREVIEW_SECS) {
        el.currentTime = 0;
      }
    };
    el.addEventListener("timeupdate", onTime);

    // Audio safety: pause when scrolled out of view (unless we're in
    // any flavor of fullscreen — the tile is necessarily off-viewport
    // in that mode and we want to keep playing).
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const anyFs = !!(document.fullscreenElement || document.webkitFullscreenElement) || pseudoFsRef.current;
        if (e.isIntersecting && preview && !activated && !anyFs) {
          el.play().catch(() => {});
        } else if (!e.isIntersecting && !anyFs) {
          el.pause();
        }
      });
    }, { threshold: 0.25 });
    io.observe(el);

    return () => {
      io.disconnect();
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("timeupdate", onTime);
    };
  }, [showVideo, preview, activated]);

  // Escape key exits pseudo-fullscreen (the real Fullscreen API handles
  // Escape itself).
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e) => {
      if (e.key === "Escape" && pseudoFsRef.current) {
        exitPseudoFs();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isFullscreen]);

  // Enter pseudo-fullscreen: imperatively move the wrap to document.body
  // and apply inline position:fixed styles. The SAME <video> stays
  // playing (it's a child of the wrap we're moving). React doesn't
  // re-render the wrap during the move because its JSX doesn't change.
  const enterPseudoFs = () => {
    const wrap = wrapRef.current;
    if (!wrap || pseudoFsRef.current) return;
    originRef.current = wrap.parentElement;
    document.body.appendChild(wrap);
    wrap.classList.add("media-wrap--pseudo-fs");
    pseudoFsRef.current = true;
    setIsFullscreen(true);
    document.body.style.overflow = "hidden";
  };

  const exitPseudoFs = () => {
    const wrap = wrapRef.current;
    if (!wrap || !pseudoFsRef.current) return;
    wrap.classList.remove("media-wrap--pseudo-fs");
    if (originRef.current) originRef.current.appendChild(wrap);
    pseudoFsRef.current = false;
    setIsFullscreen(false);
    document.body.style.overflow = "";
  };

  const activate = (e) => {
    if (e) e.stopPropagation();
    const el = videoRef.current;
    // Preview-mode element already exists; flip it to full-playback in
    // place so we don't reload bytes. Non-preview mode mounts the
    // element fresh via the activated guard in the JSX below.
    if (el && preview) {
      el.currentTime = 0;
      el.muted = false;
      el.play().catch(() => {});
    }
    setActivated(true);
  };

  const togglePlay = (e) => {
    if (e) e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  // Fullscreen toggle. We try the real Fullscreen API first (cleanest
  // UX, native exit affordances). If the request rejects — typical in
  // iframes without allow="fullscreen" — we fall back to a JS-driven
  // pseudo-fullscreen that moves the wrap to <body> and pins it.
  const maximize = (e) => {
    if (e) e.stopPropagation();
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (isFullscreen) {
      if (pseudoFsRef.current) {
        exitPseudoFs();
        return;
      }
      const exit = document.exitFullscreen
        || document.webkitExitFullscreen
        || document.msExitFullscreen;
      if (exit) {
        Promise.resolve(exit.call(document)).catch(() => {});
      }
    } else {
      const req = wrap.requestFullscreen
        || wrap.webkitRequestFullscreen
        || wrap.msRequestFullscreen;
      if (!req) {
        enterPseudoFs();
        return;
      }
      try {
        Promise.resolve(req.call(wrap)).catch(() => {
          // Real API rejected (commonly: iframe without allow="fullscreen")
          // — fall back to the JS-driven pseudo-fullscreen.
          enterPseudoFs();
        });
      } catch (_) {
        enterPseudoFs();
      }
    }
  };

  return (
    <div ref={wrapRef} className="media-wrap">
      {showVideo ? (
        <video
          ref={videoRef}
          className="media__video"
          src={src}
          poster={poster || undefined}
          autoPlay
          loop
          muted={preview && !activated}
          playsInline
          preload={preview ? "auto" : "metadata"}
        />
      ) : (
        poster ? <img className="media__poster" src={poster} alt="" /> : null
      )}
      {!activated && (
        <button
          type="button"
          className="media__play"
          onClick={activate}
          aria-label={(t && t(playLabelKey)) || "Play video"}
        >
          <span className="media__play-circle" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
              <path d="M8 5 L19 12 L8 19 Z" />
            </svg>
          </span>
        </button>
      )}
      {activated && (
        <div className="media__controls" aria-label="Video controls">
          <button
            type="button"
            className="media__ctrl media__ctrl--play"
            onClick={togglePlay}
            aria-label={paused ? ((t && t("work.play")) || "Play") : ((t && t("work.pause")) || "Pause")}
          >
            {paused ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                <path d="M8 5 L19 12 L8 19 Z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" />
                <rect x="14" y="5" width="4" height="14" />
              </svg>
            )}
          </button>
          <button
            type="button"
            className="media__ctrl media__ctrl--max"
            onClick={maximize}
            aria-label={isFullscreen ? ((t && t("work.exitFullscreen")) || "Exit fullscreen") : ((t && t("work.fullscreen")) || "Fullscreen")}
          >
            {isFullscreen ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 4 V9 H4 M15 4 V9 H20 M9 20 V15 H4 M15 20 V15 H20" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9 V4 H9 M20 9 V4 H15 M4 15 V20 H9 M20 15 V20 H15" />
              </svg>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Work — the reel (data-driven) ────────────────────────────────
// One portfolio section, one data source. Every piece lives in
// work.json (one entry per clip) and renders newest-first in the
// editorial grid: media on top, tag / title / body underneath — the
// same read as the original hand-built reel, just additive. Both pages show the full reel.
// Three audiences — brand / community / private — drive the filter
// chips and the Services audience strip. Clips that share a `series` key (retainer /
// running brand content) collapse into ONE tile with a clip count, so
// ongoing work never floods the page; opening it plays the whole
// series in the lightbox, oldest → newest.
//
// Entry shape (work.json):
//   { id, date: "YYYY-MM-DD", kind: "brand"|"community"|"private", src,
//     aspect: "16/9", title, tag?, client?, body?, poster?, link?,
//     series?, seriesTitle?, ongoing? }
// title / tag / client / body / seriesTitle accept a plain string or
// { en, de, ru }. `tag` is the small line above the title; when absent
// it is composed as "Kind · Client · Month". `link` is the post the clip
// went out as (shown in the lightbox). `src` may be a relative path or a full URL — host
// videos off-repo. `poster` (WebP still) is what makes a tile paint
// instantly; without one the browser has to fetch enough of the video
// to decode a frame.
const REEL_MANIFEST = "work.json";
// Bump whenever work.json changes — index.html bumps the scripts, this bumps the data.
const REEL_MANIFEST_V = 13;
const REEL_KINDS = ["all", "ads", "brand", "ugc", "animation", "community", "private"];

// Localised field: string, or { en, de, ru } → current language, EN fallback.
function L(v, lang) {
  if (v == null) return "";
  if (typeof v !== "object") return String(v);
  return v[lang] || v.en || Object.values(v)[0] || "";
}

// Cross-component filter: the Services cards deep-link into the reel
// pre-filtered ("For Brands" → brand). Tiny module store — only one
// reel mounts per page, so no context needed.
const reelFilter = {
  value: "all",
  listeners: new Set(),
  set(v) {
    if (!REEL_KINDS.includes(v) || v === this.value) return;
    this.value = v;
    this.listeners.forEach((l) => l(v));
  },
};

function useReelFilter() {
  const [f, setF] = useState(reelFilter.value);
  useEffect(() => {
    reelFilter.listeners.add(setF);
    return () => reelFilter.listeners.delete(setF);
  }, []);
  return [f, (v) => reelFilter.set(v)];
}

// Fetch + group + sort. Returns null while loading, [] on error/empty.
function useReelEntries() {
  const [entries, setEntries] = useState(null);
  useEffect(() => {
    let dead = false;
    fetch(`${REEL_MANIFEST}?v=${REEL_MANIFEST_V}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((items) => {
        if (dead) return;
        const groups = new Map();
        for (const it of Array.isArray(items) ? items : []) {
          if (!it || !it.src || !it.date) continue;
          const key = it.series || it.id || it.src;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(it);
        }
        const out = [];
        for (const [key, clips] of groups) {
          // Same-day clips fall back to id order so a series stays in
          // story order no matter how the manifest was edited.
          clips.sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
          const last = clips[clips.length - 1];
          const isSeries = clips.length > 1 || !!last.series;
          // The clip that names the series also carries its copy.
          const lead = clips.find((c) => c.seriesTitle) || last;
          out.push({
            key,
            clips,
            date: last.date,
            featured: lead.featured,
            credit: lead.credit,
            filters: lead.filters || [],
            kind: REEL_KINDS.includes(last.kind) && last.kind !== "all" ? last.kind : "private",
            client: last.client || null,
            tag: (isSeries ? lead.tag : last.tag) || null,
            // A series tile wears part one — the cover, not the latest frame.
            aspect: lead.aspect || "16/9",
            poster: lead.poster || null,
            src: lead.src,
            title: isSeries ? lead.seriesTitle || lead.client || lead.title : last.title,
            body: isSeries ? lead.body : last.body,
            series: isSeries,
            ongoing: clips.some((c) => c.ongoing),
          });
        }
        out.sort((a, b) => b.date.localeCompare(a.date));
        setEntries(out);
      })
      .catch(() => { if (!dead) setEntries([]); });
    return () => { dead = true; };
  }, []);
  return entries;
}

function fmtMonth(date, lang) {
  const d = new Date(`${date}T00:00:00`);
  if (isNaN(d)) return date;
  try { return d.toLocaleDateString(lang, { month: "short", year: "numeric" }); }
  catch (_) { return date; }
}

// Editorial 12-column layout: every row sums to 12. Landscape wants 6,
// square 4, portrait 3; a row closes when the next piece wouldn't fit,
// and whatever is left over is spread across that row's pieces so
// nothing leaves a hole (single-piece rows are capped instead).
// Returns one span per entry.
function reelSpans(entries) {
  const weight = (ar) => {
    const [w, h] = String(ar).split("/").map(Number);
    const r = w && h ? w / h : 16 / 9;
    return r > 1.15 ? 6 : r < 0.87 ? 3 : 4;
  };
  const spans = new Array(entries.length);
  let row = [], sum = 0;
  // A piece alone in its row is capped instead of stretched to 12 —
  // a full-bleed 16:9 or a 4-column-wide portrait would dwarf the rest.
  const cap = { 6: 8, 4: 6, 3: 4 };
  const close = () => {
    if (row.length === 1) {
      spans[row[0]] = cap[spans[row[0]]];
    } else {
      let extra = 12 - sum;
      for (let i = 0; extra > 0; i = (i + 1) % row.length, extra--) spans[row[i]] += 1;
    }
    row = []; sum = 0;
  };
  entries.forEach((e, i) => {
    const w = weight(e.aspect);
    if (sum + w > 12) close();
    spans[i] = w; row.push(i); sum += w;
  });
  if (row.length) close();
  return spans;
}

// One tile. Hover (desktop) plays a muted preview in place; click opens
// the lightbox. `armed` gates mounting the <video> until the reel is
// near the viewport; the poster paints regardless.
function XMark() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.9 2H22l-7.5 8.6L23.3 22h-6.9L11 14.9 4.8 22H1.7l7.8-8.9L1 2h7.1l4.9 6.5L18.9 2Zm-1.1 18h1.9L7.1 3.9h-2L17.8 20Z" />
    </svg>
  );
}

function ReelTile({ e, featured, span, armed, onOpen, t, lang }) {
  const vRef = useRef(null);
  const play = () => { const v = vRef.current; if (v) v.play().catch(() => {}); };
  const stop = () => { const v = vRef.current; if (v) { v.pause(); try { v.currentTime = 0; } catch (_) {} } };
  const kind = t(`reel.kind.${e.kind}`);
  const meta = e.tag
    ? L(e.tag, lang)
    : [kind, e.client && !e.series ? L(e.client, lang) : null, fmtMonth(e.date, lang)].filter(Boolean).join(" · ");
  const title = L(e.title, lang);
  const body = L(e.body, lang);
  return (
    <figure className={`rtile ${e.series ? "rtile--series" : ""}`} style={{ "--span": span }}>
      <button
        type="button"
        className={featured ? "rtile__media rtile__media--featured" : "rtile__media"}
        style={{ aspectRatio: featured ? "16/9" : e.aspect }}
        onClick={onOpen}
        onMouseEnter={play}
        onMouseLeave={stop}
        onFocus={play}
        onBlur={stop}
        aria-label={`${title} — ${meta}`}
      >
        {e.poster && <img className="rtile__poster" src={e.poster} alt="" loading="lazy" />}
        {armed && (
          <video
            ref={vRef}
            className="rtile__video"
            src={e.poster ? e.src : `${e.src}#t=0.001`}
            poster={e.poster || undefined}
            preload={e.poster ? "none" : "metadata"}
            muted
            loop
            playsInline
            tabIndex={-1}
          />
        )}
        {e.series && (
          <span className="rtile__stack">
            <span className="rtile__stack-n">{e.clips.length}</span> {t("reel.clips")}
            {e.ongoing && <> · {t("reel.ongoing")}</>}
          </span>
        )}
        <span className="rtile__play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5 L19 12 L8 19 Z" /></svg>
        </span>
      </button>
      <figcaption className="rtile__cap">
        <span className="rtile__tag" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {meta}
          {!e.series && e.clips[0].link && (
            <a href={e.clips[0].link} target="_blank" rel="noopener noreferrer"
              aria-label={title + " — " + t("reel.onX")}
              style={{ display: "inline-flex", padding: 6, color: "inherit" }}>
              <XMark />
            </a>
          )}
        </span>
        <h3 className="rtile__title">{title}</h3>
        {e.credit && <p className="rtile__credit">{L(e.credit, lang)}</p>}
        {body && <p className="rtile__body">{br(body)}</p>}
      </figcaption>
    </figure>
  );
}

// Both pages share the same filters and complete grid.
function ReelBody() {
  const t = useT();
  const [lang] = useLang();
  const openLightbox = React.useContext(LightboxContext);
  const entries = useReelEntries();
  const [filter, setFilter] = useReelFilter();
  const gridRef = useRef(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => {
      if (es.some((x) => x.isIntersecting)) { setArmed(true); io.disconnect(); }
    }, { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [entries]);

  const visible = (entries || []).filter((e) => filter === "all" || e.kind === filter || e.filters.includes(filter));
  const featured = filter === "all"
    ? visible.filter(e => e.featured).sort((a, b) => a.featured - b.featured)
    : [];
  const rest = featured.length ? visible.filter(e => !e.featured) : visible;
  const spans = reelSpans(rest);

  const open = (e) => {
    const items = e.clips.map((c) => ({
      type: "video",
      src: c.src,
      caption: L(c.title, lang),
      tag: c.tag ? L(c.tag, lang) : [t(`reel.kind.${e.kind}`), L(c.client || e.client, lang), fmtMonth(c.date, lang)].filter(Boolean).join(" · "),
      link: c.link || null,
      linkLabel: t("reel.onX"),
    }));
    // A series is a story: start at part one.
    openLightbox(items, 0);
  };

  return (
    <>
      <div className="reel__bar" data-reveal>
        <div className="reel__filters" role="radiogroup" aria-label="Filter">
          {REEL_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={filter === k}
              className={`reel__chip ${filter === k ? "is-active" : ""}`}
              onClick={() => setFilter(k)}
            >
              {t(`reel.filter.${k}`)}
            </button>
          ))}
        </div>
      </div>

      <div ref={gridRef} className="reel__grid">
        {featured.map(e => (
          <ReelTile key={e.key} e={e} featured span={4} armed={armed} onOpen={() => open(e)} t={t} lang={lang} />
        ))}
        {rest.map((e, i) => (
          <ReelTile key={e.key} e={e} span={spans[i]} armed={armed} onOpen={() => open(e)} t={t} lang={lang} />
        ))}
        {entries && !visible.length && <p className="reel__empty">{t("reel.empty")}</p>}
      </div>
    </>
  );
}

function Work() {
  // The fragment target is created after the browser's initial anchor lookup.
  useEffect(() => {
    if (window.location.hash === "#work") {
      document.getElementById("work")?.scrollIntoView({ behavior: "instant", block: "start" });
    }
  }, []);

  const t = useT();
  return (
    <section className="work reel" id="work" data-screen-label="02 Work">
      <div className="section-head section-head--row" data-reveal>
        <div>
          <span className="eyebrow"><span className="eyebrow__dot"/> {t("work.eyebrow")}</span>
          <h2 className="display">{t("work.title")}</h2>
        </div>
      </div>
      <div className="work__intro">
        <p className="work__disclaimer" data-reveal>
          <span className="work__disclaimer-mark" aria-hidden="true" />
          <span>{br(t("work.disclaimer"))}</span>
        </p>
      </div>
      <ReelBody />
    </section>
  );
}

// ─── Approach ─────────────────────────────────────────────────────
function Approach() {
  const t = useT();
  return (
    <section className="approach" id="approach" data-screen-label="03 Approach">
      <div className="section-head" data-reveal>
        <span className="eyebrow"><span className="eyebrow__dot"/> {t("approach.eyebrow")}</span>
        <h2 className="display">
          {t("approach.title.a")}<em>{t("approach.title.laugh")}</em>{t("approach.title.and")}<em>{t("approach.title.cry")}</em>{t("approach.title.dot")}
        </h2>
        <p className="lede">{br(t("approach.lede"))}</p>
      </div>
      <ol className="approach__grid">
        {[1, 2, 3, 4].map((n, i) => (
          <li key={n} className="approach__step" data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
            <div className="approach__num">{String(n).padStart(2, "0")}</div>
            <h3 className="approach__title">{t(`approach.${n}.title`)}</h3>
            <p className="approach__body">{br(t(`approach.${n}.body`))}</p>
          </li>
        ))}
      </ol>
      <p className="approach__coda" data-reveal>{br(t("approach.coda"))}</p>
    </section>
  );
}

// ─── Services ─────────────────────────────────────────────────────
// Four crafts, one sentence and three bullets each. The audience strip
// under the headline is the same axis the reel filters on, so every
// audience is a deep link into #work, pre-filtered.
const SERVICE_AUDIENCES = ["brand", "community", "private"];
// Cards whose proof lives elsewhere get an outbound link under the bullets.
const SERVICE_LINKS = {
  1: "https://drive.google.com/drive/folders/1wRIJ8gFzgDEBlqoBthSPcMIu72YIwXWR",
};

function Services() {
  const t = useT();
  // Bullets b1..b4; a key the dictionary lacks comes back as the key
  // itself, so it is dropped rather than rendered.
  const bullet = (n, b) => { const k = `services.${n}.b${b}`; const v = t(k); return v === k ? "" : v; };
  const cards = [1, 2, 3].map((n) => ({
    n,
    title: t(`services.${n}.title`),
    lede: t(`services.${n}.lede`),
    bullets: [1, 2, 3, 4].map((b) => bullet(n, b)),
  }));
  const roman = ["I.", "II.", "III."];
  return (
    <section className="services" id="services" data-screen-label="04 Services">
      <div className="section-head" data-reveal>
        <span className="eyebrow"><span className="eyebrow__dot"/> {t("services.eyebrow")}</span>
        <h2 className="display">{t("services.title")}</h2>
      </div>

      <div className="services__audiences" data-reveal>
        <span className="services__audiences-label">{t("services.for")}</span>
        {SERVICE_AUDIENCES.map((k, i) => (
          <React.Fragment key={k}>
            {i > 0 && <span className="services__audiences-sep" aria-hidden="true">·</span>}
            <a className="services__audience" href="#work" onClick={() => reelFilter.set(k)}>
              {t(`services.aud.${k}`)}
            </a>
          </React.Fragment>
        ))}
      </div>

      <div className="services__grid">
        {cards.map((c, i) => (
          <article key={c.n} className="service" data-reveal style={{ transitionDelay: `${i * 100}ms` }}>
            <header className="service__head">
              <span className="service__index">{roman[i]}</span>
              <h3 className="service__title">{c.title}</h3>
            </header>
            <p className="service__lede">{br(c.lede)}</p>
            <ul className="service__list">
              {c.bullets.filter((b) => b && b.trim()).map((b, j) => <li key={j}>{b}</li>)}
            </ul>
            {SERVICE_LINKS[c.n] && (
              <a className="service__link" href={SERVICE_LINKS[c.n]} target="_blank" rel="noopener noreferrer">
                {t(`services.${c.n}.link`)} <span aria-hidden="true">↗</span>
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

// Shared panel body — renders the media, bars, headline, body. Used by
// both the inline accordion panel (mobile) and the aside panel (desktop).
function ToolPanelInner({ tool, visibleEx, exampleIdx, setExampleIdx, openLightbox, t }) {
  const isVideo = !!visibleEx.videoSrc;
  // Image examples still open in the lightbox gallery on click. Video
  // examples use the VideoPlayer (lazy-load + custom controls) so we drop
  // the outer click so the play button can take the tap.
  const openGallery = isVideo
    ? undefined
    : () => {
        const items = tool.examples
          .map((e) => {
            if (e.videoSrc) return { type: "video", src: e.videoSrc };
            if (e.src) return { type: "image", src: e.src };
            return null;
          })
          .filter(Boolean);
        if (items.length) openLightbox(items, Math.min(exampleIdx, items.length - 1));
      };
  const total = tool.examples.length;
  const goPrev = (ev) => {
    if (ev) ev.stopPropagation();
    setExampleIdx((idx) => (idx - 1 + total) % total);
  };
  const goNext = (ev) => {
    if (ev) ev.stopPropagation();
    setExampleIdx((idx) => (idx + 1) % total);
  };
  return (
    <>
      <div
        className="tools__panel-media"
        key={`${tool.key}-${visibleEx.id}`}
        onClick={openGallery}
        style={openGallery ? { cursor: "zoom-in" } : undefined}
      >
        {isVideo ? (
          <VideoPlayer src={visibleEx.videoSrc} t={t} preview />
        ) : (
          <image-slot
            id={`tool-${tool.key}-${visibleEx.id}`}
            shape="rounded"
            radius="4"
            fit="contain"
            placeholder={`${tool.name}`}
            {...(visibleEx.src ? { src: visibleEx.src } : {})}
          ></image-slot>
        )}
        <span className="tools__panel-tag">{t(`tools.${tool.key}.role`)}</span>
        {total > 1 && (
          <>
            <button
              type="button"
              className="tools__nav tools__nav--prev"
              onClick={goPrev}
              aria-label="Previous example"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 5 L8 12 L15 19" />
              </svg>
            </button>
            <button
              type="button"
              className="tools__nav tools__nav--next"
              onClick={goNext}
              aria-label="Next example"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 5 L16 12 L9 19" />
              </svg>
            </button>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="tools__thumbs" role="tablist" aria-label="Examples">
          {tool.examples.map((e, j) => {
            const on = j === exampleIdx;
            const isExVideo = !!e.videoSrc;
            return (
              <button
                key={e.id}
                type="button"
                role="tab"
                aria-selected={on}
                className={`tools__thumb ${on ? "is-active" : ""}`}
                onClick={(ev) => { ev.stopPropagation(); setExampleIdx(j); }}
                aria-label={`Example ${j + 1} of ${total}`}
              >
                {isExVideo ? (
                  <span className="tools__thumb-video" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                      <path d="M8 5 L19 12 L8 19 Z" />
                    </svg>
                  </span>
                ) : e.src ? (
                  <img src={e.src} alt="" loading="lazy" />
                ) : (
                  <span className="tools__thumb-empty" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="tools__panel-copy">
        <h3 className="tools__panel-title">{t(`tools.${tool.key}.headline`)}</h3>
        <p className="tools__panel-body">{br(t(`tools.${tool.key}.body`))}</p>
      </div>
    </>
  );
}

// ─── Tools ─────────────────────────────────────────────────────────
function Tools() {
  const t = useT();
  const openLightbox = React.useContext(LightboxContext);
  const TOOL_DEFS = [
    { key: "nano-banana",  name: "Nano Banana & Flux",   examples: [
      { id: "nano-01", src: "images/nb-01.webp" },
      { id: "nano-02", src: "images/nb-02.webp" },
      { id: "nano-03", src: "images/nb-03.webp" },
      { id: "nano-04", src: "images/nb-04.webp" },
      { id: "nano-05", src: "images/nb-05.webp" },
      { id: "nano-06", src: "images/nb-06.webp" },
      { id: "nano-07", src: "images/nb-07.webp" },
      { id: "flux-01", src: "images/nb-08.webp" },
      { id: "flux-02", src: "images/nb-09.webp" },
      { id: "flux-03", src: "images/nb-10.webp" },
    ] },
    { key: "chatgpt-img",  name: "ChatGPT Image 2",      examples: [
      { id: "gpt-01", src: "images/gpt-01.webp" },
      { id: "gpt-02", src: "images/gpt-02.webp" },
      { id: "gpt-03", src: "images/gpt-03.webp" },
      { id: "gpt-04", src: "images/gpt-04.webp" },
      { id: "gpt-05", src: "images/gpt-05.webp" },
      { id: "gpt-06", src: "images/gpt-06.webp" },
      { id: "gpt-07", src: "images/gpt-07.webp" },
      { id: "gpt-08", src: "images/gpt-08.webp" },
      { id: "gpt-09", src: "images/gpt-09.webp" },
    ] },
    { key: "kling",        name: "Kling",                examples: [{ id: "kling-01", videoSrc: "videos/kling.mp4" }] },
    { key: "seedance",     name: "Seedance",             examples: [{ id: "seedance-01", videoSrc: "videos/seedance.mp4" }] },
    { key: "elevenlabs",   name: "ElevenLabs",           examples: [{ id: "11-01", videoSrc: "videos/elevenlabs.mp4" }] },
    { key: "comfyui",      name: "ComfyUI",              examples: [{ id: "comfy-01", src: "logos/comfyui-mark.webp" }] },
    { key: "n8n",          name: "Automations",          examples: [{ id: "n8n-01", src: "logos/n8n.webp" }] },
    { key: "agents",       name: "Custom AI Assistants", examples: [{ id: "agents-01", src: "logos/nous-research.webp" }] },
  ];
  const [active, setActive] = useState(0);
  const [exampleIdx, setExampleIdx] = useState(0);
  const cur = TOOL_DEFS[active];
  const ex = cur.examples[Math.min(exampleIdx, cur.examples.length - 1)];

  const selectTool = (i) => { setActive(i); setExampleIdx(0); };

  return (
    <section className="tools" id="tools" data-screen-label="05 Tools">
      <div className="tools__head" data-reveal>
        <span className="eyebrow"><span className="eyebrow__dot"/> {t("tools.eyebrow")}</span>
        <h2 className="display tools__display">{t("tools.title")}</h2>
        <p className="lede">{br(t("tools.lede"))}</p>
      </div>

      <div className="tools__layout">
        <ol className="tools__accordion" role="tablist">
          {TOOL_DEFS.map((tool, i) => {
            const on = i === active;
            const visibleEx = on ? tool.examples[Math.min(exampleIdx, tool.examples.length - 1)] : null;
            return (
              <li key={tool.key} className={`tools__item ${on ? "is-open" : ""}`}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={on}
                  className={`tools__row ${on ? "is-active" : ""}`}
                  onClick={() => selectTool(i)}
                >
                  <span className="tools__row-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="tools__row-name">{tool.name}</span>
                  <span className="tools__row-role">{t(`tools.${tool.key}.role`)}</span>
                  <span className="tools__row-toggle" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                      <path d="M6 9 L12 15 L18 9" />
                    </svg>
                  </span>
                </button>

                {on && visibleEx && (
                  <div className="tools__panel tools__panel--inline" role="tabpanel">
                    <ToolPanelInner tool={tool} visibleEx={visibleEx} exampleIdx={exampleIdx} setExampleIdx={setExampleIdx} openLightbox={openLightbox} t={t} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <aside className="tools__panel tools__panel--aside" role="tabpanel">
          <ToolPanelInner tool={cur} visibleEx={ex} exampleIdx={exampleIdx} setExampleIdx={setExampleIdx} openLightbox={openLightbox} t={t} />
        </aside>
      </div>
    </section>
  );
}

// ─── Builder ───────────────────────────────────────────────────────
function Builder() {
  const t = useT();
  const openLightbox = React.useContext(LightboxContext);
  const ENKI_IMG = "images/enki-marketplace.webp";
  return (
    <section className="builder" id="builder" data-screen-label="06 Builder">
      <div className="builder__grid">
        <div className="builder__left" data-reveal>
          <div className="builder__copy">
            <span className="eyebrow"><span className="eyebrow__dot"/> {t("builder.eyebrow")}</span>
            <h2 className="display">
              {t("builder.title.a")}<em>{t("builder.title.em")}</em>
            </h2>
            <p className="lede">{br(t("builder.lede1"))}</p>
            <p className="lede">{br(t("builder.lede2"))}</p>
          </div>
          <div className="builder__rails">
            <div className="builder__rails-label">{t("builder.railsLabel")}</div>
            <div className="builder__rails-list">
              {[1, 2, 3, 4].map((n, i) => (
                <div className="rail" key={n} style={{ transitionDelay: `${i * 70}ms` }}>
                  <span className="rail__k">{t(`builder.rail${n}.k`)}</span>
                  <span className="rail__dots" />
                  <span className="rail__v">{t(`builder.rail${n}.v`)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <figure className="builder__media" data-reveal>
          <img
            className="builder__media-img"
            src={ENKI_IMG}
            alt={t("builder.showcase.placeholder")}
          />
          <figcaption className="builder__media-cap">{t("builder.showcase.caption")}</figcaption>
          <div className="builder__chains" aria-label="Launching on">
            <span className="builder__chains-label">{t("builder.chainsLabel")}</span>
            <ul className="builder__chains-list">
              {/* Each chip is the brand's own lockup (mark + wordmark
                  in the brand's typeface). No website-font wordmark
                  labels — the brand asset speaks for itself. */}
              <li className="builder__chain" title="Solana">
                <span className="builder__chain-lockup builder__chain-lockup--image builder__chain-lockup--mono" aria-label="Solana">
                  <img src="logos/solana.svg" alt="" />
                </span>
              </li>
              <li className="builder__chain" title="Base">
                <span className="builder__chain-lockup builder__chain-lockup--image" aria-label="Base">
                  <img src="logos/base.webp" alt="" />
                </span>
              </li>
              <li className="builder__chain" title="LUKSO">
                <span className="builder__chain-lockup builder__chain-lockup--image builder__chain-lockup--mono" aria-label="LUKSO">
                  <img src="logos/lukso.png" alt="" />
                </span>
              </li>
            </ul>
          </div>
        </figure>
      </div>
    </section>
  );
}

// ─── Testimonials + Award ─────────────────────────────────────────
function Testimonials() {
  const t = useT();
  const openLightbox = React.useContext(LightboxContext);
  const quotes = [
    { q: t("voices.q1"), a: "Accenture · Industry X" },
    { q: t("voices.q2"), a: "ETAS", r: "industry leader in automotive cyber security" },
    { q: t("voices.q3"), a: "Natasha L. Fawn", r: "LUKSO" },
    { q: t("voices.q4"), a: "Natalie Rodic Marsan", r: "CMO Alvara Protocol" },
  ];
  return (
    <section className="quotes" id="testimonials" data-screen-label="07 Voices">
      <div className="section-head" data-reveal>
        <span className="eyebrow"><span className="eyebrow__dot"/> {t("voices.eyebrow")}</span>
        <h2 className="display">{t("voices.title")}</h2>
      </div>

      <div className="quotes__grid">
        {quotes.map((q, i) => (
          <figure key={i} className="quote" data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
            <span className="quote__mark" aria-hidden="true">&ldquo;</span>
            <blockquote className="quote__body">{br(q.q)}</blockquote>
            <figcaption className="quote__cite">
              <span className="quote__name">{q.a}</span>
              {q.r && <span className="quote__role">— {q.r}</span>}
            </figcaption>
          </figure>
        ))}
      </div>

      <article className="award" data-reveal style={{ transitionDelay: "320ms" }}>
        <div className="award__main">
          <div className="award__rank">
            <span className="award__rank-num">10%</span>
            <span className="award__rank-of">{t("award.of")}</span>
          </div>
          <div className="award__copy">
            <span className="award__eyebrow">
              <span className="eyebrow__dot" /> {t("award.eyebrow")}
            </span>
            <h3 className="award__title">{t("award.title")}</h3>
            <p className="award__body">{br(t("award.body"))}</p>
            <p className="award__handle">{t("award.handle")}</p>
            <a
              className="award__cta"
              href="https://x.com/PsyopAnime/status/2032348791093776736"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="award__x" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M17.53 3H20.5l-6.5 7.43L21.5 21h-6.06l-4.74-6.2L5.3 21H2.34l6.96-7.96L2.5 3h6.2l4.28 5.66L17.53 3Zm-1.06 16.2h1.66L7.6 4.7H5.83l10.64 14.5Z"/>
                </svg>
              </span>
              <span className="award__cta-text">{t("award.cta")}</span>
              <span className="award__cta-arrow">→</span>
            </a>
          </div>
        </div>
        <figure className="award__video">
          {RECOGNITION_VIDEO_SRC ? (
            <VideoPlayer src={RECOGNITION_VIDEO_SRC} t={t} preview />
          ) : (
            <div className="award__video-empty">
              <span className="award__video-icon" aria-hidden="true">
                <svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.2">
                  <circle cx="24" cy="24" r="22" />
                  <path d="M20 16 L34 24 L20 32 Z" fill="currentColor" stroke="none" />
                </svg>
              </span>
              <span className="award__video-label">{t("award.videoLabel")}</span>
              <span className="award__video-hint">{t("award.videoPlaceholder")}</span>
            </div>
          )}
        </figure>
      </article>
    </section>
  );
}

// ─── Final CTA ────────────────────────────────────────────────────
function CTA({ onChat }) {
  const t = useT();
  return (
    <section className="cta" id="contact" data-screen-label="08 Contact">
      <div className="cta__inner" data-reveal>
        <span className="eyebrow eyebrow--center"><span className="eyebrow__dot"/> {t("cta.eyebrow")}</span>
        <h2 className="cta__title">
          {t("cta.title.a")}<em>{t("cta.title.em")}</em>
        </h2>
        <p className="cta__priceNote">{br(t("cta.priceNote"))}</p>
        <button className="btn btn--solid btn--lg" onClick={onChat}>
          {t("cta.button")} <span className="btn__arrow">→</span>
        </button>
        <div className="cta__meta">
          <span>{t("cta.meta2")}</span>
        </div>
      </div>
    </section>
  );
}

// ─── Project brief (modal) ────────────────────────────────────────
// Opened by every "Let's chat" button. Branched intake form: pick
// a topic, answer 1–2 specifics, optional budget/email/handle,
// mandatory description. Posts to /api/brief, which sends a real
// email via Resend. If the API call fails, the modal exposes a
// mailto: fallback so the visitor still has a path to the inbox.

const BRIEF_SERVICES = ["animations", "copywriting", "automations", "defi"];

const BRIEF_QUESTIONS = {
  animations: [
    { id: "type", type: "select", options: 4 },
    { id: "duration", type: "select", options: 4 },
  ],
  automations: [
    { id: "type", type: "select", options: 5 },
    { id: "tools", type: "text" },
  ],
  defi: [
    { id: "need", type: "select", options: 5 },
    { id: "audience", type: "select", options: 4 },
  ],
  copywriting: [
    { id: "format", type: "select", options: 6 },
  ],
};

const BRIEF_EMAIL = "kirikev4d@gmail.com";

function ProjectBriefModal({ open, onClose, calendlyUrl }) {
  const t = useT();
  const [lang] = useLang();
  const [service, setService] = useState(null);
  const [form, setForm] = useState({});
  // 'idle' | 'sending' | 'sent' | 'error'
  const [status, setStatus] = useState("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const dialogRef = useRef(null);
  const setField = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  // Lock body scroll + Esc-to-close while the modal is open. Reset
  // state when it closes so the next open starts fresh.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      // Defer reset so closing transitions don't flash content.
      const id = setTimeout(() => {
        setService(null);
        setForm({});
        setStatus("idle");
        setErrorMessage("");
      }, 200);
      return () => clearTimeout(id);
    }
  }, [open]);

  const buildPayload = () => {
    const qList = BRIEF_QUESTIONS[service] || [];
    const answers = {};
    for (const q of qList) {
      answers[t(`brief.${service}.${q.id}.label`)] = form[q.id] || "";
    }
    const contactMethod = form.contactMethod || "email";
    const contactValue = (form.contactValue || "").trim();
    return {
      service: t(`brief.service.${service}`),
      answers,
      budget: form.budget || "",
      contactMethod,
      contactValue,
      // Keep `email` populated when the chosen method is email so the
      // server can set Reply-To. Otherwise leave it empty.
      email: contactMethod === "email" ? contactValue : "",
      description: form.description || "",
      website: form.website || "", // honeypot — bots fill this, humans don't see it
      lang,
    };
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!service) return;
    if (!form.description || !form.description.trim()) return;
    if (!form.contactValue || !form.contactValue.trim()) return;
    setStatus("sending");
    setErrorMessage("");
    try {
      const r = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      if (r.ok) {
        setStatus("sent");
      } else {
        const j = await r.json().catch(() => null);
        // Show the upstream detail when present — extremely helpful
        // during initial setup to spot Resend account/domain issues.
        const parts = [j?.error, j?.upstream || j?.detail].filter(Boolean);
        setErrorMessage(parts.join(" · "));
        setStatus("error");
      }
    } catch (err) {
      setErrorMessage(String(err && err.message ? err.message : err));
      setStatus("error");
    }
  };

  // Fallback for when the API isn't reachable yet (e.g. local
  // http-server without `vercel dev` running, or the env var
  // hasn't been set). Opens the user's mail client with the same
  // structured brief.
  const fallbackToMailto = () => {
    const payload = buildPayload();
    const contactLabel = {
      email: "Email",
      x: "X",
      telegram: "Telegram",
    }[payload.contactMethod] || "Contact";
    const lines = [
      `Service: ${payload.service}`,
      ...Object.entries(payload.answers).map(([k, v]) => `${k}: ${v || "—"}`),
      `Budget: ${payload.budget || "—"}`,
      `${contactLabel}: ${payload.contactValue || "—"}`,
      "",
      "Description:",
      payload.description,
    ];
    const subject = encodeURIComponent(`Kevin Germin brief — ${payload.service}`);
    const body = encodeURIComponent(lines.join("\n"));
    window.location.href = `mailto:${BRIEF_EMAIL}?subject=${subject}&body=${body}`;
  };

  if (!open) return null;

  return ReactDOM.createPortal(
    <div
      className="brief-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brief-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="brief-modal__dialog" ref={dialogRef} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="brief-modal__close"
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          aria-label={t("brief.close")}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M5 5 L19 19 M19 5 L5 19" />
          </svg>
        </button>

        <header className="brief-modal__head">
          {status !== "sent" && (
            <span className="eyebrow"><span className="eyebrow__dot" /> {t("brief.eyebrow")}</span>
          )}
          <h2 id="brief-modal-title" className="brief-modal__title">
            {status === "sent"
              ? t("brief.sent.title")
              : (<>{t("brief.title.a")}<em>{t("brief.title.em")}</em></>)}
          </h2>
        </header>

        <form className="brief__form" onSubmit={onSubmit}>
          {status !== "sent" && (
            <div className="brief__field">
              <label className="brief__label">{t("brief.service.label")}</label>
              <div className="brief__choices">
                {BRIEF_SERVICES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`brief__choice ${service === s ? "is-active" : ""}`}
                    onClick={() => { setService(s); setForm({}); }}
                  >
                    {t(`brief.service.${s}`)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {service && status !== "sent" && (
            <div className="brief__panel" key={service}>
              {(BRIEF_QUESTIONS[service] || []).map((q) => {
                const labelKey = `brief.${service}.${q.id}.label`;
                const fieldId = `brief-${service}-${q.id}`;
                if (q.type === "text") {
                  return (
                    <div className="brief__field" key={q.id}>
                      <label className="brief__label" htmlFor={fieldId}>{t(labelKey)}</label>
                      <input
                        id={fieldId}
                        className="brief__input"
                        type="text"
                        placeholder={t(`brief.${service}.${q.id}.placeholder`)}
                        value={form[q.id] || ""}
                        onChange={(e) => setField(q.id, e.target.value)}
                      />
                    </div>
                  );
                }
                return (
                  <div className="brief__field" key={q.id}>
                    <label className="brief__label" htmlFor={fieldId}>{t(labelKey)}</label>
                    <select
                      id={fieldId}
                      className="brief__input brief__input--select"
                      value={form[q.id] || ""}
                      onChange={(e) => setField(q.id, e.target.value)}
                    >
                      <option value="">{t("brief.choose")}</option>
                      {[...Array(q.options)].map((_, i) => {
                        const label = t(`brief.${service}.${q.id}.o${i + 1}`);
                        return <option key={i} value={label}>{label}</option>;
                      })}
                    </select>
                  </div>
                );
              })}

              <div className="brief__field">
                <label className="brief__label" htmlFor="brief-budget">
                  {t("brief.budget.label")} <span className="brief__optional">{t("brief.optional")}</span>
                </label>
                <select
                  id="brief-budget"
                  className="brief__input brief__input--select"
                  value={form.budget || ""}
                  onChange={(e) => setField("budget", e.target.value)}
                >
                  <option value="">{t("brief.budget.placeholder")}</option>
                  {[1, 2, 3].map((i) => {
                    const label = t(`brief.budget.o${i}`);
                    return <option key={i} value={label}>{label}</option>;
                  })}
                </select>
              </div>

              <div className="brief__row">
                <div className="brief__field">
                  <label className="brief__label" htmlFor="brief-contact-method">
                    {t("brief.contact.methodLabel")} <span className="brief__required">{t("brief.required")}</span>
                  </label>
                  <select
                    id="brief-contact-method"
                    className="brief__input brief__input--select"
                    value={form.contactMethod || "email"}
                    onChange={(e) => setField("contactMethod", e.target.value)}
                  >
                    <option value="email">{t("brief.contact.email")}</option>
                    <option value="x">{t("brief.contact.x")}</option>
                    <option value="telegram">{t("brief.contact.telegram")}</option>
                  </select>
                </div>
                <div className="brief__field">
                  <label className="brief__label" htmlFor="brief-contact-value">
                    {t("brief.contact.valueLabel")} <span className="brief__required">{t("brief.required")}</span>
                  </label>
                  <input
                    id="brief-contact-value"
                    className="brief__input"
                    type={(form.contactMethod || "email") === "email" ? "email" : "text"}
                    required
                    placeholder={t(`brief.contact.placeholder.${form.contactMethod || "email"}`)}
                    value={form.contactValue || ""}
                    onChange={(e) => setField("contactValue", e.target.value)}
                  />
                </div>
              </div>

              <div className="brief__field">
                <label className="brief__label" htmlFor="brief-description">
                  {t("brief.description.label")} <span className="brief__required">{t("brief.required")}</span>
                </label>
                <textarea
                  id="brief-description"
                  className="brief__input brief__input--textarea"
                  rows={5}
                  required
                  placeholder={t("brief.description.placeholder")}
                  value={form.description || ""}
                  onChange={(e) => setField("description", e.target.value)}
                />
              </div>

              {/* Honeypot — visually hidden, bots fill it, humans don't. */}
              <div className="brief__honeypot" aria-hidden="true">
                <label htmlFor="brief-website">Website (leave empty)</label>
                <input
                  id="brief-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website || ""}
                  onChange={(e) => setField("website", e.target.value)}
                />
              </div>

              <div className="brief-modal__actions">
                <button
                  type="submit"
                  className="btn btn--solid btn--lg brief__submit"
                  disabled={status === "sending"}
                >
                  {status === "sending"
                    ? t("brief.sending")
                    : t("brief.submit")}{" "}
                  <span className="btn__arrow">→</span>
                </button>
                {status === "error" && (
                  <div className="brief-modal__error" role="alert">
                    <strong>{t("brief.error")}</strong>
                    {errorMessage && (
                      <span className="brief-modal__error-detail">{errorMessage}</span>
                    )}
                    <button
                      type="button"
                      className="brief-modal__alt"
                      onClick={fallbackToMailto}
                    >
                      {t("brief.fallback")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {status === "sent" && (
            <div className="brief-modal__success" role="status">
              <span className="brief-modal__success-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 12 L10 18 L20 6" />
                </svg>
              </span>
              <p className="brief-modal__success-body">{t("brief.sent.body")}</p>
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                {t("brief.close")}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>,
    document.body
  );
}

// ─── Footer ───────────────────────────────────────────────────────
function Footer() {
  const t = useT();
  const socials = [
    {
      name: "Instagram", href: "https://www.instagram.com/kiri.biz/",
      svg: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5"/>
          <circle cx="12" cy="12" r="4"/>
          <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none"/>
        </svg>
      ),
    },
    {
      name: "X", href: "https://x.com/0xkirikev",
      svg: (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M17.53 3H20.5l-6.5 7.43L21.5 21h-6.06l-4.74-6.2L5.3 21H2.34l6.96-7.96L2.5 3h6.2l4.28 5.66L17.53 3Zm-1.06 16.2h1.66L7.6 4.7H5.83l10.64 14.5Z"/>
        </svg>
      ),
    },
    {
      name: "Telegram", href: "https://t.me/kev4ik",
      svg: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42Z"/>
        </svg>
      ),
    },
    {
      name: "LinkedIn", href: "https://www.linkedin.com/in/kevingermin/",
      svg: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M5 2h14a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3ZM6.7 5a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4ZM5.25 9.7V19h2.9V9.7Zm4.8 0V19h2.9v-4.6c0-1.3.25-2.45 1.8-2.45 1.5 0 1.55 1.35 1.55 2.55V19h2.9v-5.1c0-2.5-.55-4.45-3.48-4.45-1.4 0-2.34.77-2.72 1.5h-.04V9.7Z"/>
        </svg>
      ),
    },
    {
      name: "Email", href: "mailto:kgermin@tuta.io",
      svg: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2"/>
          <path d="m3.5 6.5 8.5 6 8.5-6"/>
        </svg>
      ),
    },
  ];
  return (
    <footer className="footer">
      <div className="footer__row">
        <div className="footer__brand">
          <span className="footer__mark"><img src="logos/kev-mark.webp" alt="" /></span>
          <div className="footer__brand-text">
            <span className="footer__name">{t("footer.name")}</span>
            <span className="footer__role">{t("footer.role")}</span>
          </div>
        </div>
        <ul className="footer__socials">
          {socials.map((s) => (
            <li key={s.name}>
              <a href={s.href} aria-label={s.name} title={s.name} target="_blank" rel="noopener noreferrer">
                {s.svg}
              </a>
            </li>
          ))}
        </ul>
        <div className="footer__year">© {new Date().getFullYear()}</div>
      </div>
    </footer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────
function Page() {
  const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
    "palette": "teal-gold",
    "showSpine": true,
    "grain": true
  }/*EDITMODE-END*/;

  const [tw, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const progress = useScrollProgress();
  useReveal();

  // Lightbox state — shared across the page via context
  const [lb, setLb] = useState(null); // { items, startIndex } | null
  const openLightbox = useCallback((items, startIndex = 0) => {
    setLb({ items, startIndex });
  }, []);
  const closeLightbox = useCallback(() => setLb(null), []);

  useEffect(() => {
    const root = document.documentElement;
    if (tw.palette === "teal-gold") {
      root.style.setProperty("--teal", "#0d4d4a");
      root.style.setProperty("--teal-glow", "#5fb3aa");
      root.style.setProperty("--gold", "#c9a35c");
      root.style.setProperty("--gold-glow", "#e7c885");
      root.style.setProperty("--ink", "#070d0c");
      root.style.setProperty("--ink-2", "#0c1614");
      root.style.setProperty("--cream", "#f3ead8");
      root.style.setProperty("--cream-dim", "#bcb29c");
    } else if (tw.palette === "obsidian") {
      root.style.setProperty("--teal", "#1f3f3c");
      root.style.setProperty("--teal-glow", "#8fd1c7");
      root.style.setProperty("--gold", "#b88a3f");
      root.style.setProperty("--gold-glow", "#e0b465");
      root.style.setProperty("--ink", "#040605");
      root.style.setProperty("--ink-2", "#080d0c");
      root.style.setProperty("--cream", "#ede4d0");
      root.style.setProperty("--cream-dim", "#9b9381");
    } else if (tw.palette === "moss") {
      root.style.setProperty("--teal", "#2a5450");
      root.style.setProperty("--teal-glow", "#7bc4b8");
      root.style.setProperty("--gold", "#d4b06a");
      root.style.setProperty("--gold-glow", "#f1d295");
      root.style.setProperty("--ink", "#0a1110");
      root.style.setProperty("--ink-2", "#101a18");
      root.style.setProperty("--cream", "#f6efdd");
      root.style.setProperty("--cream-dim", "#c2b89f");
    }
  }, [tw.palette]);

  // "Let's chat" now opens the project-brief modal instead of jumping
  // out to Calendly directly. The Calendly URL stays as a secondary
  // option exposed inside the modal for visitors who'd rather book a
  // call up front.
  const [briefOpen, setBriefOpen] = useState(false);
  const openBrief = useCallback(() => setBriefOpen(true), []);
  const closeBrief = useCallback(() => setBriefOpen(false), []);

  return (
    <LightboxContext.Provider value={openLightbox}>
      {tw.showSpine && (
        <div className="spine-wrap" aria-hidden="true">
          <SpineHelix progress={progress} />
        </div>
      )}
      {tw.grain && <div className="grain" aria-hidden="true" />}

      <Nav onChat={openBrief} />
      <SectionRail />
      <main>
        <Hero progress={progress} onChat={openBrief} />
        <WorkedFor />
        <Services />
        <Work />
        <Approach />
        <Testimonials />
        <Tools />
        <Builder />
        <CTA onChat={openBrief} />
      </main>
      <Footer />

      <ProjectBriefModal open={briefOpen} onClose={closeBrief} calendlyUrl={CALENDLY_URL} />

      {lb && <Lightbox items={lb.items} startIndex={lb.startIndex} onClose={closeLightbox} />}

      <TweaksPanel title="Tweaks">
        <TweakSection label="Look">
          <TweakRadio
            label="Palette"
            value={tw.palette}
            options={[
              { value: "teal-gold", label: "Teal·Gold" },
              { value: "obsidian", label: "Obsidian" },
              { value: "moss", label: "Moss" },
            ]}
            onChange={(v) => setTweak("palette", v)}
          />
          <TweakToggle label="Helix spine" value={tw.showSpine} onChange={(v) => setTweak("showSpine", v)} />
          <TweakToggle label="Film grain" value={tw.grain} onChange={(v) => setTweak("grain", v)} />
        </TweakSection>
      </TweaksPanel>
    </LightboxContext.Provider>
  );
}

// ─── Archive page (work.html) ─────────────────────────────────────
// Same manifest, every entry, justified grid. Slim nav — the home nav's
// section anchors don't exist here.
function ArchivePage() {
  const t = useT();
  useReveal();
  const [lb, setLb] = useState(null);
  const openLightbox = useCallback((items, startIndex = 0) => setLb({ items, startIndex }), []);
  const closeLightbox = useCallback(() => setLb(null), []);
  return (
    <LightboxContext.Provider value={openLightbox}>
      <div className="grain" aria-hidden="true" />
      <nav className="nav nav--scrolled">
        <a href="index.html" className="nav__logo">
          <span className="nav__logo-mark"><img src="logos/kev-mark.webp" alt="" /></span>
          <span className="nav__logo-text">Kevin Germin</span>
        </a>
        <div className="nav__right">
          <LanguagePicker />
          <a className="btn btn--ghost" href="index.html#work">← {t("archive.back")}</a>
        </div>
      </nav>
      <main>
        <section className="reel reel--archive" id="work">
          <div className="section-head section-head--row" data-reveal>
            <div>
              <span className="eyebrow"><span className="eyebrow__dot"/> {t("archive.eyebrow")}</span>
              <h2 className="display">{t("archive.title")}</h2>
            </div>
          </div>
          <ReelBody />
        </section>
      </main>
      <Footer />
      {lb && <Lightbox items={lb.items} startIndex={lb.startIndex} onClose={closeLightbox} />}
    </LightboxContext.Provider>
  );
}

const IS_ARCHIVE = document.body.dataset.page === "archive";
ReactDOM.createRoot(document.getElementById("root")).render(IS_ARCHIVE ? <ArchivePage /> : <Page />);
