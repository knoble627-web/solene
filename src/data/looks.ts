/**
 * The shop's content: five looks. Shaped like a Shopify store so it ports
 * later:
 *   a Look    → one outfit
 *   a Piece   → one product (title, price, variants)
 *   a Variant → one size of that product
 * Prices are whole Kenya shillings. Pictures are loaded from smartduke.studio (the Solène demo).
 */
export type Variant = { id: number; title: string; available: boolean };
export type Piece = {
  handle: string;
  title: string;
  price: number;
  compareAt?: number;
  image: string;
  /** one line about the piece */
  detail?: string;
  /** where the piece sits on the model's picture, in % from the left and the top */
  spot: [number, number];
  variants: Variant[];
};
export type Look = {
  name: string;
  /** the look's name as a headline, e.g. "The Westlands suit" */
  heading: string;
  line: string;
  /** the page takes this colour while the look is in front */
  tone: string;
  /** colour of the big word behind the model on the hero */
  ink: string;
  model: string;
  /** the model picture's width when its height is 1400px (keeps the hero layout steady while it loads) */
  w: number;
  alt: string;
  pieces: Piece[];
};

let id = 4000;
const sizes = (list: string[], out: string[] = []): Variant[] =>
  list.map((title) => ({ id: ++id, title, available: !out.includes(title) }));
const CLOTHES = ["XS", "S", "M", "L"];
const SHOES = ["37", "38", "39", "40", "41"];
const ONE = ["One size"];
const img = (file: string) => `https://smartduke.studio/demo/solene-wardrobe/img/${file}.webp`;

/** the shop: its name, where it is, and how orders reach it */
export const BRAND = "Vindex Wear";
export const SITE = {
  city: "Nairobi, Kenya",
  season: "Resort 2027",
  line: "Five looks for long days, sold as whole sets or piece by piece.",
  /**
   * The WhatsApp number orders are sent to, in international format with no
   * plus or spaces, e.g. "254712345678". While this is empty, "Order on
   * WhatsApp" opens WhatsApp and lets the customer pick a chat.
   */
  whatsapp: "",
  nav: [
    { label: "Lookbook", href: "#home" },
    { label: "Runway", href: "#runway" },
    { label: "The edit", href: "#edit" },
    { label: "Contact", href: "#contact" },
  ],
};

export const COLLECTION = { season: "Resort 2027", title: "Made for Kenya,\nmade for long days." };

export const LOOKS: Look[] = [
  {
    name: "Sand",
    heading: "The Sand set",
    line: "A loose linen suit worn with nothing underneath but a tank and the sun.",
    tone: "#e9dfd0",
    ink: "#3a3128",
    model: img("look1-model"),
    w: 933,
    alt: "Model in a sand linen blazer and wide trousers",
    pieces: [
      { handle: "linen-blazer", title: "Oversized linen blazer", detail: "Linen, soft shoulder, patch pockets", price: 8500, image: img("look1-a"), spot: [22, 30], variants: sizes(CLOTHES) },
      { handle: "linen-trousers", title: "Wide linen trousers", detail: "Linen, high waist, wide leg", price: 5500, image: img("look1-b"), spot: [62, 70], variants: sizes(CLOTHES, ["L"]) },
      { handle: "leather-sandals", title: "Tan leather sandals", detail: "Flat, two wide straps", price: 3800, image: img("look1-c"), spot: [66, 97], variants: sizes(SHOES) },
    ],
  },
  {
    name: "Terracotta",
    heading: "The Terracotta set",
    line: "One knitted dress in the colour of roof tiles, and a bag big enough for the market.",
    tone: "#e6cdbd",
    ink: "#a3452a",
    model: img("look2-model"),
    w: 933,
    alt: "Model in a terracotta knit dress with a raffia tote",
    pieces: [
      { handle: "knit-dress", title: "Ribbed knit midi dress", detail: "Cotton and viscose rib, high neck", price: 6800, image: img("look2-a"), spot: [54, 38], variants: sizes(CLOTHES) },
      { handle: "raffia-tote", title: "Woven raffia tote", detail: "Hand-woven natural raffia", price: 4200, image: img("look2-b"), spot: [24, 70], variants: sizes(ONE) },
      { handle: "suede-mules", title: "Flat suede mules", detail: "Suede, closed toe, open back", price: 3600, image: img("look2-c"), spot: [64, 97], variants: sizes(SHOES, ["37"]) },
    ],
  },
  {
    name: "Ink",
    heading: "The Ink set",
    line: "Evening tailoring with the jacket left at home: a waistcoat, a long trouser, a flat shoe.",
    tone: "#d5d3d0",
    ink: "#22201e",
    model: img("look3-model"),
    w: 933,
    alt: "Model in a black waistcoat and wide trousers",
    pieces: [
      { handle: "tailored-waistcoat", title: "Tailored waistcoat", detail: "Deep V, five covered buttons", price: 6500, image: img("look3-a"), spot: [36, 30], variants: sizes(CLOTHES) },
      { handle: "column-trousers", title: "Column trousers", detail: "High waist, single crease", price: 6200, image: img("look3-b"), spot: [66, 68], variants: sizes(CLOTHES) },
      { handle: "leather-loafers", title: "Soft leather loafers", detail: "Penny loafer, polished leather", price: 5800, image: img("look3-c"), spot: [66, 96], variants: sizes(SHOES) },
    ],
  },
  {
    name: "Sky",
    heading: "The Sky set",
    line: "A shirt two sizes up, white denim and a small bag worn across the body.",
    tone: "#d3dee6",
    ink: "#1f3a5f",
    model: img("look4-model"),
    w: 933,
    alt: "Model in a pale blue shirt and white jeans",
    pieces: [
      { handle: "poplin-shirt", title: "Oversized poplin shirt", detail: "Cotton poplin, dropped shoulder", price: 4500, image: img("look4-a"), spot: [72, 25], variants: sizes(CLOTHES) },
      { handle: "white-jeans", title: "Wide white jeans", detail: "White denim, wide leg", price: 4800, image: img("look4-b"), spot: [62, 70], variants: sizes(CLOTHES) },
      { handle: "belt-bag", title: "Leather belt bag", detail: "Leather, brass turn-lock", price: 4900, image: img("look4-c"), spot: [35, 36], variants: sizes(ONE) },
    ],
  },
  {
    name: "Butter",
    heading: "The Butter set",
    line: "A slip dress the colour of butter, with a soft cardigan thrown over it for the walk home.",
    tone: "#ece2bd",
    ink: "#8a6d1f",
    model: img("look5-model"),
    w: 933,
    alt: "Model in a butter slip dress with a cream cardigan",
    pieces: [
      { handle: "slip-dress", title: "Bias-cut slip dress", detail: "Washed satin, cowl neck", price: 6500, image: img("look5-a"), spot: [50, 62], variants: sizes(CLOTHES, ["XS"]) },
      { handle: "cotton-cardigan", title: "Fine cotton cardigan", detail: "Fine cotton knit, shell buttons", price: 4500, image: img("look5-b"), spot: [20, 36], variants: sizes(CLOTHES) },
      { handle: "shoulder-bag", title: "Small shoulder bag", detail: "Smooth leather, fixed strap", price: 6800, image: img("look5-c"), spot: [86, 37], variants: sizes(ONE) },
    ],
  },
];

/** the ring: the same looks, standing on a circle seen from above */
export const RING = { eyebrow: "Vol. 02 · The edit", title: "Five ways\nto wear Kenya." };

/** the size chosen until the customer picks one: the middle size that is in stock */
export const defaultVariant = (p: Piece): Variant => {
  const inStock = p.variants.filter((v) => v.available);
  return inStock[Math.ceil((inStock.length - 1) / 2)] ?? p.variants[0];
};

export const money = (kes: number) => "KES " + kes.toLocaleString("en-KE");
