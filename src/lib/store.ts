// Lightweight client-side stores (localStorage). No backend.

export type User = { id: string; contact: string; type: "email" | "phone"; createdAt: number; name?: string; email?: string; phone?: string };
export type CartItem = { flavourId: string; qty: number };
export type Order = {
  id: string;
  userId: string | null;
  items: { flavourId: string; name: string; qty: number; price: number }[];
  total: number;
  address: { name: string; line: string; city: string; pin: string; phone: string };
  payment: "cod" | "upi" | "card";
  status: "Placed" | "Packed" | "Shipped" | "Out for delivery" | "Delivered";
  createdAt: number;
  eta: string;
};

const K = {
  user: "litup:user",
  cart: "litup:cart",
  orders: "litup:orders",
  otp: "litup:otp",
  reviews: "litup:reviews",
  profiles: "litup:profiles",
  vcode: "litup:vcode",
};


const read = <T,>(k: string, fallback: T): T => {
  if (typeof window === "undefined") return fallback;
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
};
const write = (k: string, v: unknown) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(k, JSON.stringify(v));
};

export const auth = {
  get: () => read<User | null>(K.user, null),
  set: (u: User | null) => (u ? write(K.user, u) : localStorage.removeItem(K.user)),
  generateOtp: (contact: string) => {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    write(K.otp, { contact, code, ts: Date.now() });
    return code;
  },
  verifyOtp: (contact: string, code: string): User | null => {
    const stored = read<{ contact: string; code: string; ts: number } | null>(K.otp, null);
    if (!stored || stored.contact !== contact || stored.code !== code) return null;
    if (Date.now() - stored.ts > 10 * 60 * 1000) return null;
    const profiles = read<Record<string, User>>(K.profiles, {});
    const existing = profiles[contact];
    const user: User = existing
      ? { ...existing, contact, type: contact.includes("@") ? "email" : "phone" }
      : {
          id: "u_" + Math.random().toString(36).slice(2, 10),
          contact,
          type: contact.includes("@") ? "email" : "phone",
          createdAt: Date.now(),
        };
    write(K.user, user);
    profiles[contact] = user;
    write(K.profiles, profiles);
    localStorage.removeItem(K.otp);
    return user;
  },
  update: (patch: Partial<Pick<User, "name" | "email" | "phone">>): User | null => {
    const cur = read<User | null>(K.user, null);
    if (!cur) return null;
    const next: User = { ...cur, ...patch };
    write(K.user, next);
    const profiles = read<Record<string, User>>(K.profiles, {});
    profiles[cur.contact] = next;
    write(K.profiles, profiles);
    return next;
  },
  // Lightweight verification (for editing email/phone) — does not create/replace user.
  sendVerifyCode: (contact: string) => {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    write(K.vcode, { contact, code, ts: Date.now() });
    return code;
  },
  checkVerifyCode: (contact: string, code: string): boolean => {
    const stored = read<{ contact: string; code: string; ts: number } | null>(K.vcode, null);
    if (!stored || stored.contact !== contact || stored.code !== code) return false;
    if (Date.now() - stored.ts > 10 * 60 * 1000) return false;
    localStorage.removeItem(K.vcode);
    return true;
  },
};


export const cartStore = {
  get: () => read<CartItem[]>(K.cart, []),
  set: (items: CartItem[]) => write(K.cart, items),
};

export const orderStore = {
  list: () => read<Order[]>(K.orders, []),
  add: (o: Order) => {
    const all = read<Order[]>(K.orders, []);
    all.unshift(o);
    write(K.orders, all);
  },
  find: (id: string) => read<Order[]>(K.orders, []).find((o) => o.id.toLowerCase() === id.toLowerCase()) ?? null,
};

export const newOrderId = () =>
  "LIT" + Math.random().toString(36).slice(2, 7).toUpperCase() + Date.now().toString(36).slice(-3).toUpperCase();

export const estimateEta = () => {
  const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
};

// Simulate progression: status advances with elapsed time since order.
export const progressedStatus = (o: Order): Order["status"] => {
  const stages: Order["status"][] = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered"];
  const hoursPerStage = 18; // demo speed
  const elapsedH = (Date.now() - o.createdAt) / (1000 * 60 * 60);
  const idx = Math.min(stages.length - 1, Math.floor(elapsedH / hoursPerStage));
  return stages[idx];
};

export type Review = { id: string; name: string; rating: number; text: string; flavourId: string; ts: number };
const seedReviews: Review[] = [
  { id: "r1", name: "Ananya R.", rating: 5, text: "Blue Current is unreal — clean buzz, no crash. My new gym fuel!", flavourId: "blue-current", ts: Date.now() - 86400000 * 3 },
  { id: "r2", name: "Karthik S.", rating: 5, text: "Jamun tastes legit Indian. Finally a desi energy drink that actually works.", flavourId: "jamun", ts: Date.now() - 86400000 * 6 },
  { id: "r3", name: "Meera P.", rating: 4, text: "Berry Sweet is so refreshing. Wish the can was bigger!", flavourId: "berry-sweet", ts: Date.now() - 86400000 * 10 },
  { id: "r4", name: "Rohan D.", rating: 5, text: "Apple flavour + post-lunch slump = problem solved. Lit up indeed ⚡", flavourId: "apple", ts: Date.now() - 86400000 * 14 },
];

export const reviewStore = {
  list: (): Review[] => {
    const stored = read<Review[] | null>(K.reviews, null);
    if (!stored) { write(K.reviews, seedReviews); return seedReviews; }
    return stored;
  },
  add: (r: Review) => {
    const all = reviewStore.list();
    all.unshift(r);
    write(K.reviews, all);
  },
};
