import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Zap, Leaf, Apple, Droplet, Check, X, ShoppingCart, Send,
  User as UserIcon, LogOut, Package, Star, Search, ArrowRight, Truck, CheckCircle2,
} from "lucide-react";
import { FLAVOURS, DEFAULT_FLAVOUR, applyTheme, type Flavour } from "@/lib/flavours";
import {
  auth, cartStore, orderStore, newOrderId, estimateEta, progressedStatus,
  reviewStore, type User, type CartItem, type Order, type Review,
} from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LIT UP — Clean Energy. Max You." },
      { name: "description", content: "Natural energy drink in 5 bold flavours. 100% natural. Zero artificial colours." },
    ],
  }),
  component: LitUpHome,
});

type View = "shop" | "cart" | "checkout" | "confirm" | "track" | "profile";

function LitUpHome() {
  const [active, setActive] = useState<Flavour>(DEFAULT_FLAVOUR);
  const [openFlavour, setOpenFlavour] = useState<Flavour | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<View>("shop");
  const [authOpen, setAuthOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  // Boot — always require fresh OTP login per session
  useEffect(() => {
    auth.set(null);
    setUser(null);
    setCart(cartStore.get());
  }, []);
  useEffect(() => { cartStore.set(cart); }, [cart]);
  useEffect(() => { applyTheme(active.hue, active.chroma); }, [active]);

  const addToCart = (f: Flavour, qty = 1) =>
    setCart((c) => {
      const exists = c.find((i) => i.flavourId === f.id);
      return exists
        ? c.map((i) => (i.flavourId === f.id ? { ...i, qty: i.qty + qty } : i))
        : [...c, { flavourId: f.id, qty }];
    });
  const updateQty = (id: string, qty: number) =>
    setCart((c) => (qty <= 0 ? c.filter((i) => i.flavourId !== id) : c.map((i) => i.flavourId === id ? { ...i, qty } : i)));

  const cartCount = cart.reduce((a, b) => a + b.qty, 0);

  const goCheckout = () => {
    if (!user) { setAuthOpen(true); return; }
    setView("checkout");
  };

  if (!user) {
    return <LoginGate onAuth={(u) => setUser(u)} />;
  }

  return (
    <div className="relative min-h-screen text-foreground overflow-x-hidden">
      <ThemeBackdrop flavour={active} />
      <Nav
        cartCount={cartCount}
        user={user}
        onCart={() => setView("cart")}
        onLogin={() => setAuthOpen(true)}
        onLogout={() => { auth.set(null); setUser(null); setView("shop"); }}
        onTrack={() => setView("track")}
        onHome={() => setView("shop")}
        onProfile={() => setView("profile")}
      />


      {view === "shop" && (
        <>
          <Hero flavour={active} />
          <Flavours
            onHover={setActive}
            onOpen={(f) => { setActive(f); setOpenFlavour(f); }}
            onAdd={(f) => addToCart(f)}
          />
          <Ingredients />
          <Reviews />
          <TrackTeaser onTrack={() => setView("track")} />
          <Footer />
        </>
      )}

      {view === "cart" && (
        <CartView cart={cart} onUpdate={updateQty} onCheckout={goCheckout} onBack={() => setView("shop")} />
      )}
      {view === "checkout" && user && (
        <CheckoutView
          cart={cart}
          user={user}
          onBack={() => setView("cart")}
          onPlaced={(o) => { setLastOrder(o); setCart([]); setView("confirm"); }}
        />
      )}
      {view === "confirm" && lastOrder && (
        <ConfirmView order={lastOrder} onShop={() => setView("shop")} onTrack={() => setView("track")} />
      )}
      {view === "track" && (
        <TrackView onBack={() => setView("shop")} />
      )}
      {view === "profile" && user && (
        <ProfileView
          user={user}
          onBack={() => setView("shop")}
          onTrack={() => setView("track")}
          onLogout={() => { auth.set(null); setUser(null); setView("shop"); }}
          onUpdate={(patch) => { const next = auth.update(patch); if (next) setUser(next); }}
        />
      )}

      {openFlavour && (
        <FlavourModal flavour={openFlavour} onClose={() => setOpenFlavour(null)} onAdd={(f, q) => addToCart(f, q)} />
      )}
      {authOpen && (
        <AuthModal onClose={() => setAuthOpen(false)} onAuth={(u) => { setUser(u); setAuthOpen(false); }} />
      )}

      <ChatBot open={chatOpen} setOpen={setChatOpen} />
    </div>
  );
}

/* -------- NAV -------- */
function ThemeBackdrop({ flavour }: { flavour: Flavour }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <img
        key={`bd-${flavour.id}`}
        src={flavour.lifestyle}
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-20 animate-slide-up"
        style={{ transition: "opacity 700ms ease" }}
      />
      <div
        key={`tint-${flavour.id}`}
        className="absolute inset-0 animate-slide-up"
        style={{
          background: `radial-gradient(60% 50% at 50% 20%, oklch(0.55 ${flavour.chroma} ${flavour.hue} / 0.35), transparent 70%)`,
          transition: "background 700ms ease",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/60 to-background/90" />
    </div>
  );
}

function Nav({ cartCount, user, onCart, onLogin, onLogout, onTrack, onHome, onProfile }: {

  cartCount: number; user: User | null; onCart: () => void; onLogin: () => void;
  onLogout: () => void; onTrack: () => void; onHome: () => void; onProfile: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-background/40 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        <button onClick={onHome} className="flex items-baseline gap-1.5">
          <span className="font-display text-2xl tracking-wide">LIT</span>
          <span className="font-display text-2xl tracking-wide text-accent text-glow">UP</span>
        </button>
        <nav className="hidden gap-7 text-sm font-medium text-muted-foreground md:flex">
          <button onClick={onHome} className="hover:text-foreground transition">Shop</button>
          <a href="#flavours" className="hover:text-foreground transition">Flavours</a>
          <a href="#ingredients" className="hover:text-foreground transition">Ingredients</a>
          <a href="#reviews" className="hover:text-foreground transition">Reviews</a>
          <button onClick={onTrack} className="hover:text-foreground transition">Track Order</button>
          {user && <button onClick={onProfile} className="hover:text-foreground transition">Profile</button>}
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <button onClick={onProfile} className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs hover:border-accent transition">
              <UserIcon className="h-3.5 w-3.5 text-accent" />
              <span className="hidden max-w-[120px] truncate sm:inline">{user.contact}</span>
            </button>
          ) : (
            <button onClick={onLogin} className="rounded-full border border-white/10 px-3 py-1.5 text-xs hover:border-accent">Login</button>
          )}
          <button onClick={onCart} className="relative grid h-10 w-10 place-items-center rounded-full border border-white/10 hover:border-accent transition">
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-foreground">{cartCount}</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

/* -------- HERO with Parallax -------- */
function Hero({ flavour }: { flavour: Flavour }) {
  const [y, setY] = useState(0);
  useEffect(() => {
    const onScroll = () => setY(window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section className="relative overflow-hidden">
      <img
        key={`bg-${flavour.id}`}
        src={flavour.lifestyle}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 transition-opacity duration-700 animate-slide-up"
        style={{ transform: `translateY(${y * 0.2}px) scale(1.1)`, animationDuration: "800ms" }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/30 to-transparent" />

      <div className="absolute inset-0 bg-hero-glow" style={{ transform: `translateY(${y * 0.3}px)` }} />
      <div
        className="absolute left-1/2 top-10 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl animate-pulse-glow"
        style={{ transform: `translate(-50%, ${y * 0.5}px)` }}
      />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
        <div style={{ transform: `translateY(${y * -0.15}px)` }}>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground">
            <Zap className="h-3 w-3 text-accent" /> Natural · Pure · Power
          </div>
          <h1 className="font-display text-6xl leading-none sm:text-7xl md:text-8xl">
            LIT <span className="text-accent text-glow">UP</span>
          </h1>
          <p className="mt-4 text-2xl font-semibold tracking-wide">
            Fuel your day with <span className="text-accent">natural energy</span>
          </p>
          <p className="mt-3 max-w-md text-muted-foreground">Clean energy. Real ingredients. Stay focused. Stay active. Stay Lit.</p>

          <ul className="mt-6 space-y-2 text-sm">
            {["100% Natural Ingredients","Zero Artificial Flavours","Zero Artificial Colours","Refreshing Fruit-Based Energy"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-accent text-accent-foreground"><Check className="h-3 w-3" strokeWidth={3} /></span>
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#flavours" className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-bold text-accent-foreground shadow-glow hover:scale-[1.03] transition">
              Shop Flavours <Zap className="h-4 w-4" />
            </a>
            <a href="#ingredients" className="inline-flex items-center rounded-full border border-white/15 px-6 py-3 text-sm font-bold hover:bg-white/5 transition">
              Explore Ingredients
            </a>
          </div>
        </div>

        <div
          className="relative mx-auto flex h-[500px] w-full max-w-md items-center justify-center"
          style={{ transform: `translateY(${y * 0.2}px)` }}
        >
          <div className="absolute inset-0 rounded-full bg-accent/25 blur-3xl animate-pulse-glow" />
          <img
            key={flavour.id}
            src={flavour.image}
            alt={`LIT UP ${flavour.name}`}
            className="relative h-full w-full object-contain animate-float-can drop-shadow-[0_30px_60px_var(--glow)]"
          />
        </div>
      </div>
    </section>
  );
}

/* -------- FLAVOURS -------- */
function Flavours({ onHover, onOpen, onAdd }: { onHover: (f: Flavour) => void; onOpen: (f: Flavour) => void; onAdd: (f: Flavour) => void; }) {
  return (
    <section id="flavours" className="relative border-t border-white/5 py-20">
      <div className="mx-auto max-w-7xl px-5">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 text-accent">
            <Zap className="h-5 w-5" /><span className="text-xs uppercase tracking-[0.3em]">Choose your flavour</span><Zap className="h-5 w-5" />
          </div>
          <h2 className="mt-3 font-display text-4xl md:text-5xl">Five Bold Flavours</h2>
          <p className="mt-2 text-muted-foreground">Hover to preview the vibe. Click to dive in.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-5 lg:grid-cols-5">
          {FLAVOURS.map((f) => <FlavourCard key={f.id} flavour={f} onHover={onHover} onOpen={onOpen} onAdd={onAdd} />)}
        </div>
      </div>
    </section>
  );
}

function FlavourCard({ flavour, onHover, onOpen, onAdd }: { flavour: Flavour; onHover: (f: Flavour) => void; onOpen: (f: Flavour) => void; onAdd: (f: Flavour) => void; }) {
  const accent = `oklch(0.7 ${flavour.chroma} ${flavour.hue})`;
  const glow = `oklch(0.7 ${flavour.chroma} ${flavour.hue} / 0.45)`;
  return (
    <button
      onMouseEnter={() => onHover(flavour)} onFocus={() => onHover(flavour)} onClick={() => onOpen(flavour)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-card/60 p-4 text-left transition hover:-translate-y-1.5 hover:border-white/30"
      style={{ boxShadow: `0 10px 40px -20px ${glow}` }}
    >
      <div className="absolute inset-0 opacity-0 transition group-hover:opacity-100" style={{ background: `radial-gradient(circle at 50% 30%, ${glow}, transparent 70%)` }} />
      <div className="relative aspect-[3/4] w-full overflow-hidden">
        <img src={flavour.image} alt={flavour.name} loading="lazy" className="h-full w-full object-contain transition duration-500 group-hover:scale-110 group-hover:-rotate-2" />
      </div>
      <div className="relative mt-3">
        <h3 className="font-display text-xl tracking-wide" style={{ color: accent }}>{flavour.name}</h3>
        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{flavour.taste}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-sm font-bold">₹{flavour.price}</span>
          <span onClick={(e) => { e.stopPropagation(); onAdd(flavour); }} className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-black transition hover:scale-105" style={{ background: accent }}>Add</span>
        </div>
      </div>
    </button>
  );
}

function FlavourModal({ flavour, onClose, onAdd }: { flavour: Flavour; onClose: () => void; onAdd: (f: Flavour, qty: number) => void; }) {
  const [qty, setQty] = useState(1);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm md:items-center" onClick={onClose}>
      <div className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-card shadow-glow animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute right-4 top-4 z-20 grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="h-4 w-4" /></button>
        <div className="relative h-48 w-full overflow-hidden md:h-64">
          <img src={flavour.lifestyle} alt={`${flavour.name} lifestyle`} className="h-full w-full object-cover animate-slide-up" style={{ animationDuration: "600ms" }} />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
          <div className="absolute inset-0" style={{ background: `radial-gradient(60% 80% at 50% 100%, oklch(0.6 ${flavour.chroma} ${flavour.hue} / 0.55), transparent 70%)` }} />
        </div>
        <div className="absolute inset-0 bg-hero-glow opacity-90" />
        <div className="relative grid grid-cols-1 gap-6 p-6 md:grid-cols-2 md:p-8">
          <div className="relative flex h-72 items-center justify-center md:h-96">
            <div className="absolute inset-6 rounded-full bg-accent/30 blur-3xl" />
            <img src={flavour.image} alt={flavour.name} className="relative h-full w-full object-contain animate-float-can" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-accent">{flavour.taste}</p>
            <h3 className="mt-2 font-display text-5xl text-accent text-glow">{flavour.name}</h3>
            <p className="mt-3 text-sm text-muted-foreground">{flavour.description}</p>
            <ul className="mt-5 space-y-2 text-sm">
              {["Natural Caffeine","No Artificial Flavours","No Artificial Colours","Fruit-Based Energy"].map((b) => (
                <li key={b} className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-accent text-accent-foreground"><Check className="h-3 w-3" strokeWidth={3} /></span>{b}</li>
              ))}
            </ul>
            <div className="mt-6 flex items-center justify-between gap-4">
              <div className="text-3xl font-bold">₹{flavour.price * qty}</div>
              <div className="flex items-center gap-2 rounded-full border border-white/15 px-2">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="h-8 w-8 text-lg">−</button>
                <span className="w-6 text-center font-bold">{qty}</span>
                <button onClick={() => setQty(qty + 1)} className="h-8 w-8 text-lg">+</button>
              </div>
              <button onClick={() => { onAdd(flavour, qty); onClose(); }} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-foreground shadow-glow">
                <ShoppingCart className="h-4 w-4" /> Add to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------- INGREDIENTS -------- */
function Ingredients() {
  const items = [
    { icon: Leaf, title: "Natural Caffeine", body: "From green tea & guarana — sustained energy without the jitters." },
    { icon: Apple, title: "Real Fruit Extracts", body: "Made with real fruit extracts. Refreshing taste you can trust." },
    { icon: Zap, title: "Natural Energy Blend", body: "Vitamins B3, B5, B6 & B12 to support energy metabolism & focus." },
    { icon: Droplet, title: "Pure Hydration", body: "Essential electrolytes to keep you refreshed and active." },
  ];
  return (
    <section id="ingredients" className="relative border-t border-white/5 py-20">
      <div className="mx-auto max-w-7xl px-5">
        <div className="mb-12 text-center">
          <h2 className="font-display text-4xl md:text-5xl">What's inside <span className="text-accent text-glow">LIT UP?</span></h2>
          <p className="mt-2 text-muted-foreground">Natural ingredients. Real results.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ icon: Icon, title, body }) => (
            <div key={title} className="group rounded-2xl border border-white/10 bg-card/50 p-6 transition hover:border-accent hover:-translate-y-1">
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-accent-soft text-accent transition group-hover:bg-accent group-hover:text-accent-foreground"><Icon className="h-6 w-6" /></div>
              <h3 className="font-display text-xl tracking-wide">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------- REVIEWS -------- */
function Reviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const [flavourId, setFlavourId] = useState(FLAVOURS[0].id);

  useEffect(() => { setReviews(reviewStore.list()); }, []);
  const avg = useMemo(() => reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length) : 5, [reviews]);

  const [submitting, setSubmitting] = useState(false);
  const [postStatus, setPostStatus] = useState("");
  const pendingReview = useRef<{ fingerprint: string; id: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !name.trim() || !text.trim()) return;
    setSubmitting(true);
    setPostStatus("");
    const payload = { review: text.trim(), rating, flavour: flavourId };
    const fingerprint = JSON.stringify(payload);
    if (pendingReview.current?.fingerprint !== fingerprint) {
      pendingReview.current = { fingerprint, id: crypto.randomUUID() };
    }
    const id = pendingReview.current.id;
    try {
      const response = await fetch("https://insightpulse-ai-lac.vercel.app/api/litup-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, id }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.saved !== true) {
        throw Error(result?.error || "Review syncing could not be confirmed. Try again later.");
      }
      if (!reviewStore.list().some(review => review.id === id)) {
        reviewStore.add({ id, name: name.trim(), text: payload.review, rating, flavourId, ts: Date.now() });
      }
      setReviews(reviewStore.list());
      setName(""); setText(""); setRating(5);
      pendingReview.current = null;
      setPostStatus("Review posted and sent to InsightPulse.");
    } catch (error) {
      setPostStatus(error instanceof Error ? error.message : "Review syncing could not be confirmed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="relative border-t border-white/5 py-20">
      <div className="mx-auto max-w-7xl px-5">
        <div className="mb-10 flex flex-col items-center text-center">
          <h2 className="font-display text-4xl md:text-5xl">Loved by the <span className="text-accent text-glow">LIT</span> crew</h2>
          <div className="mt-3 flex items-center gap-2">
            <StarRow value={avg} />
            <span className="text-sm text-muted-foreground">{avg.toFixed(1)} · {reviews.length} reviews</span>
          </div>
        </div>

        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 snap-x">
          {reviews.map((r) => {
            const f = FLAVOURS.find((x) => x.id === r.flavourId) ?? FLAVOURS[0];
            const color = `oklch(0.7 ${f.chroma} ${f.hue})`;
            return (
              <article key={r.id} className="min-w-[280px] max-w-[320px] snap-start rounded-2xl border border-white/10 bg-card/60 p-5">
                <StarRow value={r.rating} />
                <p className="mt-3 text-sm text-foreground/90">"{r.text}"</p>
                <div className="mt-4 flex items-center justify-between text-xs">
                  <span className="font-semibold">{r.name}</span>
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase" style={{ background: `${color}30`, color }}>{f.name}</span>
                </div>
              </article>
            );
          })}
        </div>

        <form onSubmit={submit} className="mx-auto mt-10 grid max-w-2xl gap-3 rounded-2xl border border-white/10 bg-card/40 p-5">
          <h3 className="font-display text-xl">Drop your review</h3>
          <p className="text-sm text-muted-foreground">Posting sends your review text, flavour and rating to InsightPulse for analysis. Only the summary is saved to Google Sheets. Please leave out personal details.</p>
          <div className="grid grid-cols-2 gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Your name" className="rounded-lg bg-white/5 px-3 py-2 text-sm outline-none focus:bg-white/10" />
            <select value={flavourId} onChange={(e) => setFlavourId(e.target.value)} className="rounded-lg bg-white/5 px-3 py-2 text-sm outline-none">
              {FLAVOURS.map((f) => <option key={f.id} value={f.id} className="bg-card">{f.name}</option>)}
            </select>
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={240} rows={3} placeholder="How did LIT UP fuel you?" className="rounded-lg bg-white/5 px-3 py-2 text-sm outline-none focus:bg-white/10" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              {[1,2,3,4,5].map((n) => (
                <button type="button" key={n} onClick={() => setRating(n)}>
                  <Star className={`h-5 w-5 ${n <= rating ? "fill-accent text-accent" : "text-muted-foreground"}`} />
                </button>
              ))}
            </div>
            <button type="submit" disabled={submitting} className="rounded-full bg-accent px-4 py-2 text-xs font-bold text-accent-foreground disabled:opacity-50">{submitting ? "Posting…" : "Post Review"}</button>
          </div>
          {postStatus && <p role="status" className="text-sm">{postStatus}</p>}
        </form>
      </div>
    </section>
  );
}

function StarRow({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map((n) => (
        <Star key={n} className={`h-4 w-4 ${n <= Math.round(value) ? "fill-accent text-accent" : "text-muted-foreground/40"}`} />
      ))}
    </div>
  );
}

/* -------- TRACK TEASER -------- */
function TrackTeaser({ onTrack }: { onTrack: () => void }) {
  return (
    <section className="relative border-t border-white/5 py-16">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-5 rounded-3xl border border-white/10 bg-card/40 px-8 py-12 text-center md:flex-row md:text-left">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-accent text-accent-foreground"><Truck className="h-7 w-7" /></div>
        <div className="flex-1">
          <h2 className="font-display text-2xl md:text-3xl">Already ordered? Track it live.</h2>
          <p className="mt-1 text-sm text-muted-foreground">Use your order ID to see real-time status. Or just ask LIT Bot.</p>
        </div>
        <button onClick={onTrack} className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-foreground shadow-glow">
          Track Order <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

/* -------- FOOTER -------- */
function Footer() {
  return (
    <footer id="story" className="border-t border-white/5 py-10">
      <div className="mx-auto max-w-7xl px-5 text-center text-sm text-muted-foreground">
        <div className="font-display text-2xl text-foreground">LIT <span className="text-accent">UP</span></div>
        <p className="mt-2">Clean Energy. Max You.</p>
        <p className="mt-4 text-xs">© {new Date().getFullYear()} LIT UP Beverages. All rights reserved.</p>
      </div>
    </footer>
  );
}

/* -------- AUTH (OTP) -------- */
function AuthModal({ onClose, onAuth }: { onClose: () => void; onAuth: (u: User) => void }) {
  const [step, setStep] = useState<"contact" | "otp">("contact");
  const [contact, setContact] = useState("");
  const [otpSent, setOtpSent] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  const sendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const v = contact.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    const isPhone = /^[+]?[0-9]{10,13}$/.test(v.replace(/\s/g, ""));
    if (!isEmail && !isPhone) { setErr("Enter a valid email or phone number."); return; }
    setErr("");
    const c = auth.generateOtp(v);
    setOtpSent(c);
    setStep("otp");
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    const u = auth.verifyOtp(contact.trim(), code.trim());
    if (!u) { setErr("Invalid code. Try again."); return; }
    onAuth(u);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-card p-8 shadow-glow animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="h-4 w-4" /></button>
        <div className="absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-accent/30 blur-3xl" />

        <div className="relative text-center">
          <div className="font-display text-4xl">LIT <span className="text-accent text-glow">UP</span></div>
          <p className="mt-1 text-xs uppercase tracking-[0.3em] text-muted-foreground">Natural Energy · Pure Charge</p>
        </div>

        {step === "contact" ? (
          <form onSubmit={sendOtp} className="relative mt-7 space-y-3">
            <label className="block text-xs uppercase tracking-widest text-muted-foreground">Email or Phone</label>
            <input
              value={contact} onChange={(e) => setContact(e.target.value)} autoFocus
              placeholder="you@email.com  /  9876543210"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-accent"
            />
            {err && <p className="text-xs text-destructive">{err}</p>}
            <button type="submit" className="w-full rounded-xl bg-accent py-3 text-sm font-bold text-accent-foreground shadow-glow">Continue →</button>
            <button type="button" onClick={onClose} className="w-full text-xs text-muted-foreground hover:text-foreground">Continue as guest</button>
          </form>
        ) : (
          <form onSubmit={verify} className="relative mt-7 space-y-3">
            <p className="text-sm text-muted-foreground">We sent a 4-digit code to <span className="text-foreground font-semibold">{contact}</span></p>
            <div className="rounded-lg border border-dashed border-accent/40 bg-accent/10 px-3 py-2 text-xs">
              <span className="text-muted-foreground">Demo OTP:</span> <span className="font-mono font-bold text-accent">{otpSent}</span>
            </div>
            <input
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))} autoFocus
              inputMode="numeric" placeholder="• • • •"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center font-mono text-2xl tracking-[0.6em] outline-none focus:border-accent"
            />
            {err && <p className="text-xs text-destructive">{err}</p>}
            <button type="submit" className="w-full rounded-xl bg-accent py-3 text-sm font-bold text-accent-foreground shadow-glow">Verify & Continue</button>
            <button type="button" onClick={() => setStep("contact")} className="w-full text-xs text-muted-foreground hover:text-foreground">← Change number</button>
          </form>
        )}
      </div>
    </div>
  );
}

/* -------- CART -------- */
function CartView({ cart, onUpdate, onCheckout, onBack }: { cart: CartItem[]; onUpdate: (id: string, qty: number) => void; onCheckout: () => void; onBack: () => void; }) {
  const lines = cart.map((c) => ({ ...c, flavour: FLAVOURS.find((f) => f.id === c.flavourId)! })).filter((l) => l.flavour);
  const subtotal = lines.reduce((a, l) => a + l.flavour.price * l.qty, 0);
  const delivery = subtotal > 0 && subtotal < 499 ? 49 : 0;
  const total = subtotal + delivery;

  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <button onClick={onBack} className="mb-6 text-sm text-muted-foreground hover:text-foreground">← Continue shopping</button>
      <h1 className="font-display text-4xl">Your Cart</h1>
      {lines.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-card/50 p-10 text-center">
          <ShoppingCart className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 text-muted-foreground">Your cart is empty.</p>
          <button onClick={onBack} className="mt-5 rounded-full bg-accent px-5 py-2 text-sm font-bold text-accent-foreground">Shop Flavours</button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {lines.map((l) => (
              <div key={l.flavourId} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-card/50 p-3">
                <img src={l.flavour.image} alt={l.flavour.name} className="h-20 w-20 object-contain" />
                <div className="flex-1">
                  <div className="font-display text-lg">{l.flavour.name}</div>
                  <div className="text-xs text-muted-foreground">{l.flavour.taste}</div>
                  <div className="mt-1 text-sm font-bold">₹{l.flavour.price}</div>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-white/15 px-2">
                  <button onClick={() => onUpdate(l.flavourId, l.qty - 1)} className="h-8 w-8 text-lg">−</button>
                  <span className="w-6 text-center font-bold">{l.qty}</span>
                  <button onClick={() => onUpdate(l.flavourId, l.qty + 1)} className="h-8 w-8 text-lg">+</button>
                </div>
                <button onClick={() => onUpdate(l.flavourId, 0)} className="text-muted-foreground hover:text-destructive"><X className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <aside className="h-fit rounded-2xl border border-white/10 bg-card/60 p-5">
            <h3 className="font-display text-xl">Summary</h3>
            <div className="mt-4 space-y-2 text-sm">
              <Row k="Subtotal" v={`₹${subtotal}`} />
              <Row k="Delivery" v={delivery === 0 ? "FREE" : `₹${delivery}`} />
              <div className="my-2 border-t border-white/10" />
              <Row k={<span className="font-bold">Total</span>} v={<span className="font-bold text-accent">₹{total}</span>} />
            </div>
            <button onClick={onCheckout} className="mt-5 w-full rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground shadow-glow">Checkout →</button>
            {subtotal < 499 && subtotal > 0 && <p className="mt-2 text-center text-[11px] text-muted-foreground">Add ₹{499 - subtotal} more for free delivery.</p>}
          </aside>
        </div>
      )}
    </main>
  );
}

function Row({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return <div className="flex items-center justify-between"><span className="text-muted-foreground">{k}</span><span>{v}</span></div>;
}

/* -------- CHECKOUT -------- */
function CheckoutView({ cart, user, onBack, onPlaced }: { cart: CartItem[]; user: User; onBack: () => void; onPlaced: (o: Order) => void; }) {
  const lines = cart.map((c) => ({ ...c, flavour: FLAVOURS.find((f) => f.id === c.flavourId)! })).filter((l) => l.flavour);
  const subtotal = lines.reduce((a, l) => a + l.flavour.price * l.qty, 0);
  const delivery = subtotal > 0 && subtotal < 499 ? 49 : 0;
  const total = subtotal + delivery;

  const [name, setName] = useState("");
  const [line, setLine] = useState("");
  const [city, setCity] = useState("");
  const [pin, setPin] = useState("");
  const [phone, setPhone] = useState(user.type === "phone" ? user.contact : "");
  const [pay, setPay] = useState<"cod" | "upi" | "card">("upi");
  const [placing, setPlacing] = useState(false);

  const place = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !line || !city || !/^\d{6}$/.test(pin) || !phone) return;
    setPlacing(true);
    setTimeout(() => {
      const order: Order = {
        id: newOrderId(),
        userId: user.id,
        items: lines.map((l) => ({ flavourId: l.flavour.id, name: l.flavour.name, qty: l.qty, price: l.flavour.price })),
        total,
        address: { name, line, city, pin, phone },
        payment: pay,
        status: "Placed",
        createdAt: Date.now(),
        eta: estimateEta(),
      };
      orderStore.add(order);
      onPlaced(order);
    }, 900);
  };

  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <button onClick={onBack} className="mb-6 text-sm text-muted-foreground hover:text-foreground">← Back to cart</button>
      <h1 className="font-display text-4xl">Checkout</h1>
      <form onSubmit={place} className="mt-6 grid gap-6 md:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title="Delivery Address">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full Name" v={name} on={setName} maxLength={60} placeholder="As per ID" />
              <Field label="Phone" v={phone} on={(s) => setPhone(s.replace(/\D/g, "").slice(0, 10))}
                type="tel" inputMode="tel" pattern="[0-9]{10}" maxLength={10}
                placeholder="10-digit mobile" title="Enter a 10-digit mobile number" />
              <div className="sm:col-span-2"><Field label="Street Address" v={line} on={setLine} maxLength={120} placeholder="House no, street, area" /></div>
              <Field label="City" v={city} on={setCity} maxLength={40} placeholder="City" />
              <Field label="PIN Code" v={pin} on={(s) => setPin(s.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric" pattern="[0-9]{6}" maxLength={6}
                placeholder="6-digit PIN" title="Enter a 6-digit PIN code" />
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">* All fields are required to place your order.</p>
          </Section>
          <Section title="Payment Method">
            <div className="grid gap-2 sm:grid-cols-3">
              {(["upi","card","cod"] as const).map((p) => (
                <button type="button" key={p} onClick={() => setPay(p)}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${pay === p ? "border-accent bg-accent/10 text-accent" : "border-white/10 hover:border-white/30"}`}>
                  {p === "upi" ? "UPI / Razorpay" : p === "card" ? "Card" : "Cash on Delivery"}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">Demo checkout — no real payment is processed.</p>
          </Section>
        </div>

        <aside className="h-fit rounded-2xl border border-white/10 bg-card/60 p-5">
          <h3 className="font-display text-xl">Order Summary</h3>
          <div className="mt-3 space-y-2">
            {lines.map((l) => (
              <div key={l.flavourId} className="flex items-center justify-between text-sm">
                <span>{l.flavour.name} × {l.qty}</span>
                <span>₹{l.flavour.price * l.qty}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-sm">
            <Row k="Subtotal" v={`₹${subtotal}`} />
            <Row k="Delivery" v={delivery === 0 ? "FREE" : `₹${delivery}`} />
            <Row k={<span className="font-bold">Total</span>} v={<span className="font-bold text-accent">₹{total}</span>} />
          </div>
          <button type="submit" disabled={placing || lines.length === 0} className="mt-5 w-full rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground shadow-glow disabled:opacity-60">
            {placing ? "Placing order…" : `Place Order · ₹${total}`}
          </button>
        </aside>
      </form>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-card/50 p-5">
      <h3 className="font-display text-xl">{title}</h3>
      <div className="mt-4">{children}</div>
    </div>
  );
}
function Field({ label, v, on, type = "text", required = true, pattern, inputMode, maxLength, placeholder, title }: {
  label: string; v: string; on: (s: string) => void;
  type?: string; required?: boolean; pattern?: string;
  inputMode?: "text" | "numeric" | "tel" | "email";
  maxLength?: number; placeholder?: string; title?: string;
}) {
  return (
    <label className="block">
      <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
        {label} {required && <span className="text-accent">*</span>}
      </span>
      <input
        value={v} onChange={(e) => on(e.target.value)}
        type={type} required={required} pattern={pattern}
        inputMode={inputMode} maxLength={maxLength}
        placeholder={placeholder} title={title}
        className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-accent invalid:border-destructive/60"
      />
    </label>
  );
}


/* -------- ORDER CONFIRMATION -------- */
function ConfirmView({ order, onShop, onTrack }: { order: Order; onShop: () => void; onTrack: () => void }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-16 text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-accent text-accent-foreground shadow-glow animate-pulse-glow">
        <CheckCircle2 className="h-10 w-10" />
      </div>
      <h1 className="mt-6 font-display text-5xl">You're <span className="text-accent text-glow">LIT</span></h1>
      <p className="mt-2 text-muted-foreground">Order placed successfully. We'll email you tracking updates.</p>
      <div className="mx-auto mt-6 inline-flex flex-col items-center rounded-2xl border border-white/10 bg-card/60 px-6 py-4">
        <span className="text-xs uppercase tracking-widest text-muted-foreground">Order ID</span>
        <span className="font-mono text-2xl font-bold text-accent">{order.id}</span>
        <span className="mt-1 text-xs text-muted-foreground">Estimated delivery: {order.eta}</span>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button onClick={onTrack} className="rounded-full bg-accent px-6 py-3 text-sm font-bold text-accent-foreground shadow-glow">Track Order</button>
        <button onClick={onShop} className="rounded-full border border-white/15 px-6 py-3 text-sm font-bold">Keep Shopping</button>
      </div>
    </main>
  );
}

/* -------- TRACK ORDER -------- */
function TrackView({ onBack }: { onBack: () => void }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Order | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => { setOrders(orderStore.list()); }, []);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);
    setFound(orderStore.find(query.trim()));
  };

  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <button onClick={onBack} className="mb-6 text-sm text-muted-foreground hover:text-foreground">← Home</button>
      <h1 className="font-display text-4xl">Track Your Order</h1>
      <p className="mt-1 text-muted-foreground">Enter your order ID or pick from your recent orders.</p>

      <form onSubmit={search} className="mt-6 flex gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. LITAB12XYZ" className="flex-1 bg-transparent py-3 text-sm outline-none" />
        </div>
        <button type="submit" className="rounded-full bg-accent px-5 text-sm font-bold text-accent-foreground">Track</button>
      </form>

      {searched && !found && <p className="mt-4 text-sm text-destructive">No order found for "{query}".</p>}
      {found && <OrderTimeline order={found} />}

      {orders.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-2xl">Your recent orders</h2>
          <div className="mt-4 space-y-3">
            {orders.map((o) => (
              <button key={o.id} onClick={() => { setFound(o); setQuery(o.id); setSearched(true); }}
                className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-card/50 p-4 text-left transition hover:border-accent">
                <div>
                  <div className="font-mono text-sm font-bold text-accent">{o.id}</div>
                  <div className="text-xs text-muted-foreground">{o.items.length} items · ₹{o.total} · {new Date(o.createdAt).toLocaleDateString()}</div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-accent/15 px-3 py-1 font-semibold text-accent">{progressedStatus(o)}</span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {orders.length === 0 && !found && (
        <div className="mt-10 rounded-2xl border border-white/10 bg-card/30 p-8 text-center">
          <Package className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">No orders yet. Place one to start tracking.</p>
        </div>
      )}
    </main>
  );
}

function OrderTimeline({ order }: { order: Order }) {
  const stages: Order["status"][] = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered"];
  const current = progressedStatus(order);
  const currentIdx = stages.indexOf(current);
  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-card/60 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Order</div>
          <div className="font-mono text-xl font-bold text-accent">{order.id}</div>
        </div>
        <div className="text-right text-sm">
          <div className="text-muted-foreground">ETA</div>
          <div className="font-bold">{order.eta}</div>
        </div>
      </div>

      <ol className="mt-6 space-y-4">
        {stages.map((s, i) => {
          const done = i <= currentIdx;
          return (
            <li key={s} className="flex items-center gap-3">
              <span className={`grid h-8 w-8 place-items-center rounded-full border ${done ? "border-accent bg-accent text-accent-foreground" : "border-white/15 text-muted-foreground"}`}>
                {done ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
              </span>
              <div className="flex-1">
                <div className={`text-sm font-semibold ${done ? "text-foreground" : "text-muted-foreground"}`}>{s}</div>
                {i === currentIdx && <div className="text-[11px] text-accent">Current status</div>}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 border-t border-white/10 pt-4 text-sm">
        <div className="text-xs uppercase tracking-widest text-muted-foreground">Items</div>
        <ul className="mt-2 space-y-1">
          {order.items.map((it) => (
            <li key={it.flavourId} className="flex justify-between"><span>{it.name} × {it.qty}</span><span>₹{it.price * it.qty}</span></li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between font-bold"><span>Total</span><span className="text-accent">₹{order.total}</span></div>
        <div className="mt-3 text-xs text-muted-foreground">Shipping to {order.address.name}, {order.address.line}, {order.address.city} - {order.address.pin}</div>
      </div>
    </div>
  );
}

/* -------- CHATBOT (with order tracking) -------- */
type ChatMsg = { from: "bot" | "user"; text: string };

function ChatBot({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const [messages, setMessages] = useState<ChatMsg[]>([
    { from: "bot", text: "Hi! I'm LIT Bot ⚡ Ask me about flavours, ingredients, or type your order ID to track it." },
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 9999 }); }, [messages]);

  const reply = (q: string): string => {
    const t = q.trim();
    // Order ID detection
    const idMatch = t.match(/\b(LIT[A-Z0-9]{5,})\b/i);
    if (idMatch) {
      const o = orderStore.find(idMatch[1]);
      if (!o) return `Hmm, I couldn't find order ${idMatch[1]}. Double-check the ID?`;
      const status = progressedStatus(o);
      return `Order ${o.id} → ${status} ⚡\nItems: ${o.items.map((i) => `${i.name}×${i.qty}`).join(", ")}\nTotal: ₹${o.total}\nETA: ${o.eta}`;
    }
    const l = t.toLowerCase();
    if (/(track|order|where|delivery|ship)/.test(l)) return "Share your order ID (starts with LIT…) and I'll check its status. You can also use the Track Order page from the menu.";
    if (/(flavour|flavor|try|recommend)/.test(l)) return "Fruity? Try Berry Sweet 🫐. Refreshing? Blue Current 🔵. Desi twist? Jamun 🍇.";
    if (/(ingredient|natural|caffeine)/.test(l)) return "Natural caffeine from green tea & guarana, real fruit extracts, B-vitamins and electrolytes. Zero artificial colours.";
    if (/(price|cost|₹|rupee)/.test(l)) return "Every flavour is ₹99 / 250ml can. Use LITUP10 for 10% off your first order.";
    if (/(coupon|discount|offer)/.test(l)) return "Use LITUP10 at checkout for 10% off ⚡";
    if (/(login|sign|otp)/.test(l)) return "Tap Login at the top. We'll send a 4-digit OTP to your email or phone.";
    return "I can help with flavour suggestions, ingredients, pricing, login, and order tracking. What's on your mind?";
  };

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setMessages((m) => [...m, { from: "user", text }]);
    setInput("");
    setTimeout(() => setMessages((m) => [...m, { from: "bot", text: reply(text) }]), 350);
  };

  return (
    <>
      <button onClick={() => setOpen(!open)} className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-accent text-accent-foreground shadow-glow animate-pulse-glow" aria-label="Open LIT Bot">
        <Zap className="h-6 w-6" strokeWidth={2.5} />
      </button>
      {open && (
        <div className="fixed bottom-24 right-5 z-40 flex h-[460px] w-[340px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-card shadow-glow animate-slide-up">
          <div className="flex items-center justify-between border-b border-white/10 bg-accent/10 px-4 py-3">
            <div className="flex items-center gap-2 font-display tracking-wide">LIT Bot <Zap className="h-4 w-4 text-accent" /></div>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
          </div>
          <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto p-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm ${m.from === "user" ? "bg-accent text-accent-foreground" : "bg-white/5 text-foreground"}`}>{m.text}</div>
              </div>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2 border-t border-white/10 p-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask anything or paste your order ID…" className="flex-1 rounded-full bg-white/5 px-4 py-2 text-sm outline-none focus:bg-white/10" />
            <button type="submit" className="grid h-9 w-9 place-items-center rounded-full bg-accent text-accent-foreground"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      )}
    </>
  );
}

/* -------- LOGIN GATE (first screen) -------- */
function LoginGate({ onAuth }: { onAuth: (u: User) => void }) {
  const [step, setStep] = useState<"contact" | "otp">("contact");
  const [contact, setContact] = useState("");
  const [otpSent, setOtpSent] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  const sendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const v = contact.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    const isPhone = /^[+]?[0-9]{10,13}$/.test(v.replace(/\s/g, ""));
    if (!isEmail && !isPhone) { setErr("Enter a valid email or phone number."); return; }
    setErr("");
    setOtpSent(auth.generateOtp(v));
    setStep("otp");
  };
  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    const u = auth.verifyOtp(contact.trim(), code.trim());
    if (!u) { setErr("Invalid code. Try again."); return; }
    onAuth(u);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="absolute inset-0 bg-hero-glow" />
      <div className="absolute left-1/2 top-1/3 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-accent/25 blur-3xl animate-pulse-glow" />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 py-12">
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          <Zap className="h-3 w-3 text-accent" /> Welcome
        </div>
        <div className="font-display text-6xl tracking-wide">LIT <span className="text-accent text-glow">UP</span></div>
        <p className="mt-2 text-center text-sm uppercase tracking-[0.25em] text-muted-foreground">
          Natural Energy. Pure Charge. Stay Lit.
        </p>

        <div className="mt-8 w-full rounded-3xl border border-white/10 bg-card/80 p-6 shadow-glow backdrop-blur">
          {step === "contact" ? (
            <form onSubmit={sendOtp} className="space-y-3">
              <label className="block text-[11px] uppercase tracking-widest text-muted-foreground">
                Email or Phone <span className="text-accent">*</span>
              </label>
              <input
                value={contact} onChange={(e) => setContact(e.target.value)} autoFocus required
                placeholder="you@email.com  /  9876543210"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-accent"
              />
              {err && <p className="text-xs text-destructive">{err}</p>}
              <button type="submit" className="w-full rounded-xl bg-accent py-3 text-sm font-bold text-accent-foreground shadow-glow">
                Continue →
              </button>
              <p className="pt-1 text-center text-[11px] text-muted-foreground">
                Login is required to shop & track your orders.
              </p>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-3">
              <p className="text-sm text-muted-foreground">
                We sent a 4-digit code to <span className="font-semibold text-foreground">{contact}</span>
              </p>
              <div className="rounded-lg border border-dashed border-accent/40 bg-accent/10 px-3 py-2 text-xs">
                <span className="text-muted-foreground">Demo OTP:</span>{" "}
                <span className="font-mono font-bold text-accent">{otpSent}</span>
              </div>
              <input
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                autoFocus required inputMode="numeric" pattern="[0-9]{4}" placeholder="• • • •"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center font-mono text-2xl tracking-[0.6em] outline-none focus:border-accent"
              />
              {err && <p className="text-xs text-destructive">{err}</p>}
              <button type="submit" className="w-full rounded-xl bg-accent py-3 text-sm font-bold text-accent-foreground shadow-glow">
                Verify & Enter
              </button>
              <button type="button" onClick={() => { setStep("contact"); setErr(""); }} className="w-full text-xs text-muted-foreground hover:text-foreground">
                ← Change email / phone
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------- PROFILE -------- */
function ProfileView({ user, onBack, onTrack, onLogout, onUpdate }: {
  user: User; onBack: () => void; onTrack: () => void; onLogout: () => void;
  onUpdate: (patch: Partial<Pick<User, "name" | "email" | "phone">>) => void;
}) {
  const allOrders = orderStore.list();
  const orders = allOrders.filter((o) => o.userId === user.id);
  const latest = orders[0];
  const defaultName = user.name ?? latest?.address.name ?? "";
  const defaultEmail = user.email ?? (user.type === "email" ? user.contact : "");
  const defaultPhone = user.phone ?? (user.type === "phone" ? user.contact : latest?.address.phone ?? "");

  type Step = "view" | "edit" | "confirm" | "verify-email" | "verify-phone" | "saving";
  const [step, setStep] = useState<Step>("view");
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState(defaultPhone);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [emailCode, setEmailCode] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [emailSent, setEmailSent] = useState<string | null>(null);
  const [phoneSent, setPhoneSent] = useState<string | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);

  const emailChanged = email.trim() !== defaultEmail.trim();
  const phoneChanged = phone.trim() !== defaultPhone.trim();

  const validate = () => {
    const n = name.trim(), e = email.trim(), p = phone.trim();
    if (!n || n.length < 2) return "Please enter your full name";
    if (n.length > 60) return "Name is too long";
    if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return "Enter a valid email address";
    if (p && !/^\+?[0-9][0-9\s\-()]{6,14}$/.test(p)) return "Enter a valid phone number";
    if (!e && !p) return "Add an email or phone so we can reach you";
    return null;
  };

  const requestSave = () => {
    const v = validate();
    if (v) { setErr(v); return; }
    setErr(null);
    setStep("confirm");
  };

  const startVerify = () => {
    if (emailChanged && !emailVerified) {
      setEmailSent(auth.sendVerifyCode(email.trim()));
      setStep("verify-email");
      return;
    }
    if (phoneChanged && !phoneVerified) {
      setPhoneSent(auth.sendVerifyCode(phone.trim()));
      setStep("verify-phone");
      return;
    }
    commit();
  };

  const commit = async () => {
    setStep("saving");
    await new Promise((r) => setTimeout(r, 700));
    onUpdate({ name: name.trim(), email: email.trim(), phone: phone.trim() });
    setStep("view");
    setToast("Profile updated");
    setTimeout(() => setToast(null), 2500);
  };

  const verifyEmail = () => {
    if (!auth.checkVerifyCode(email.trim(), emailCode.trim())) { setErr("Invalid or expired code"); return; }
    setErr(null); setEmailVerified(true); setEmailCode(""); setEmailSent(null);
    if (phoneChanged && !phoneVerified) {
      setPhoneSent(auth.sendVerifyCode(phone.trim()));
      setStep("verify-phone");
    } else { commit(); }
  };
  const verifyPhone = () => {
    if (!auth.checkVerifyCode(phone.trim(), phoneCode.trim())) { setErr("Invalid or expired code"); return; }
    setErr(null); setPhoneVerified(true); setPhoneCode(""); setPhoneSent(null);
    commit();
  };

  const cancel = () => {
    setName(defaultName); setEmail(defaultEmail); setPhone(defaultPhone);
    setErr(null); setEmailVerified(false); setPhoneVerified(false);
    setEmailCode(""); setPhoneCode(""); setEmailSent(null); setPhoneSent(null);
    setStep("view");
  };

  return (
    <section className="mx-auto max-w-4xl px-5 py-10">
      <button onClick={onBack} className="mb-6 text-sm text-muted-foreground hover:text-foreground">← Back to shop</button>
      <h1 className="font-display text-3xl tracking-wide">My Profile</h1>

      {toast && (
        <div className="mt-4 rounded-xl border border-accent/40 bg-accent/10 px-4 py-2 text-sm text-accent">
          ✓ {toast}
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-accent/20 text-accent">
            <UserIcon className="h-7 w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-display text-xl truncate">{defaultName || "Add your name"}</div>
            <div className="text-xs text-muted-foreground">Member since {new Date(user.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
          </div>
          {step === "view" && (
            <button onClick={() => setStep("edit")} className="rounded-full border border-white/10 px-4 py-2 text-xs hover:border-accent transition">
              Edit
            </button>
          )}
        </div>

        {step === "edit" && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Field label="Name" v={name} on={setName} placeholder="Your full name" maxLength={60} />
            <Field label="Email" v={email} on={(s) => { setEmail(s); setEmailVerified(false); }} placeholder="you@example.com" type="email" required={false} maxLength={120} />
            <Field label="Phone" v={phone} on={(s) => { setPhone(s); setPhoneVerified(false); }} placeholder="+91 90000 00000" type="tel" required={false} maxLength={20} />
            {err && <div className="sm:col-span-2 text-xs text-destructive">{err}</div>}
            <div className="sm:col-span-2 flex gap-2">
              <button onClick={requestSave} className="rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-foreground hover:opacity-90 transition">Save changes</button>
              <button onClick={cancel} className="rounded-full border border-white/10 px-4 py-2 text-xs hover:border-accent transition">Cancel</button>
            </div>
          </div>
        )}

        {step === "confirm" && (
          <div className="mt-5 rounded-xl border border-white/10 bg-background/40 p-4">
            <div className="text-sm font-medium">Confirm your changes</div>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              <li>Name: <span className="text-foreground">{name}</span></li>
              <li>Email: <span className="text-foreground">{email || "—"}</span>{emailChanged && <span className="ml-2 text-accent">(requires verification)</span>}</li>
              <li>Phone: <span className="text-foreground">{phone || "—"}</span>{phoneChanged && <span className="ml-2 text-accent">(requires verification)</span>}</li>
            </ul>
            <div className="mt-3 flex gap-2">
              <button onClick={startVerify} className="rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-foreground hover:opacity-90 transition">
                {emailChanged || phoneChanged ? "Continue to verify" : "Confirm & save"}
              </button>
              <button onClick={() => setStep("edit")} className="rounded-full border border-white/10 px-4 py-2 text-xs hover:border-accent transition">Back</button>
            </div>
          </div>
        )}

        {step === "verify-email" && (
          <VerifyBlock label="email" target={email} sentCode={emailSent} code={emailCode} setCode={setEmailCode} err={err}
            onResend={() => setEmailSent(auth.sendVerifyCode(email.trim()))}
            onSubmit={verifyEmail} onCancel={cancel} />
        )}
        {step === "verify-phone" && (
          <VerifyBlock label="phone" target={phone} sentCode={phoneSent} code={phoneCode} setCode={setPhoneCode} err={err}
            onResend={() => setPhoneSent(auth.sendVerifyCode(phone.trim()))}
            onSubmit={verifyPhone} onCancel={cancel} />
        )}

        {step === "saving" && (
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-white/10 bg-background/40 px-4 py-3 text-sm">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            Saving your profile…
          </div>
        )}

        {step === "view" && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Detail label="Email" value={defaultEmail || "—"} />
            <Detail label="Phone" value={defaultPhone || "—"} />
          </div>
        )}

        <button
          onClick={onLogout}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs hover:border-accent transition"
        >
          <LogOut className="h-3.5 w-3.5" /> Log out
        </button>
      </div>




      <div className="mt-8 flex items-center justify-between">
        <h2 className="font-display text-2xl tracking-wide">Order history</h2>
        <button onClick={onTrack} className="text-xs text-accent hover:underline">Track an order →</button>
      </div>

      {orders.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-muted-foreground">
          No orders yet. Once you place one, it'll show up here.
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {orders.map((o) => {
            const status = progressedStatus(o);
            return (
              <li key={o.id} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-accent" />
                      <span className="font-mono text-sm">{o.id}</span>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {new Date(o.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-lg">₹{o.total}</div>
                    <div className="text-xs text-accent">{status}</div>
                  </div>
                </div>
                <div className="mt-3 text-xs text-muted-foreground">
                  {o.items.map((it) => `${it.name} ×${it.qty}`).join(" · ")}
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  Shipping to {o.address.name}, {o.address.city} — {o.address.pin} · ETA {o.eta}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function VerifyBlock({ label, target, sentCode, code, setCode, err, onResend, onSubmit, onCancel }: {
  label: string; target: string; sentCode: string | null; code: string; setCode: (s: string) => void;
  err: string | null; onResend: () => void; onSubmit: () => void; onCancel: () => void;
}) {
  return (
    <div className="mt-5 rounded-xl border border-white/10 bg-background/40 p-4">
      <div className="text-sm font-medium">Verify your {label}</div>
      <div className="mt-1 text-xs text-muted-foreground">
        We sent a 4-digit code to <span className="text-foreground">{target}</span>.
        {sentCode && <span className="ml-1 text-accent">(demo code: {sentCode})</span>}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric" placeholder="••••"
          className="w-28 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-center font-mono text-base tracking-[0.4em] outline-none focus:border-accent"
        />
        <button onClick={onSubmit} disabled={code.length !== 4}
          className="rounded-full bg-accent px-4 py-2 text-xs font-medium text-accent-foreground hover:opacity-90 disabled:opacity-40 transition">
          Verify & save
        </button>
        <button onClick={onResend} className="rounded-full border border-white/10 px-4 py-2 text-xs hover:border-accent transition">Resend</button>
        <button onClick={onCancel} className="rounded-full border border-white/10 px-4 py-2 text-xs hover:border-accent transition">Cancel</button>
      </div>
      {err && <div className="mt-2 text-xs text-destructive">{err}</div>}
    </div>
  );
}


function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-background/40 px-4 py-3">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 truncate text-sm">{value}</div>
    </div>
  );
}
