/**
 * The shop's content: five looks. Shaped like a Shopify store so it ports
 * later:
 *   a Look    → one outfit
 *   a Piece   → one product (title, price, variants)
 *   a Variant → one size of that product
 * Prices are whole Kenya shillings. Pictures live in /public/looks/.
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
const img = (file: string) => `/looks/${file}.webp`;

/** the shop: its name, where it is, and how orders reach it */
export const BRAND = "Vindex Wear";
export const SITE = {
  city: "Nairobi, Kenya",
  season: "Resort 2027",
  line: "Five looks for Nairobi days and coast weekends, sold as whole sets or piece by piece.",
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
    name: "Westlands",
    heading: "The Westlands suit",
    line: "The Nairobi executive: a sharp black suit with gold buttons, for the boardroom and the dinner after.",
    tone: "#e4dccd",
    ink: "#3a3128",
    model: img("westlands-model"),
    w: 591,
    alt: "Model in a black double-breasted blazer, wide trousers and a structured handbag",
    pieces: [
      { handle: "gold-button-blazer", title: "Gold-button blazer", detail: "Black, double-breasted, gold buttons", price: 9500, image: img("westlands-a"), spot: [54, 26], variants: sizes(CLOTHES) },
      { handle: "wide-trousers", title: "High-waist wide trousers", detail: "Black, high waist, wide leg", price: 5800, image: img("westlands-b"), spot: [61, 65], variants: sizes(CLOTHES, ["L"]) },
      { handle: "structured-handbag", title: "Structured top-handle bag", detail: "Black, gold clasp", price: 7200, compareAt: 9000, image: img("westlands-c"), spot: [22, 60], variants: sizes(ONE) },
    ],
  },
  {
    name: "Kilimani",
    heading: "The kitenge set",
    line: "The creative: a tied kitenge shirt, white denim and a bag cut from the same cloth.",
    tone: "#e6cdbd",
    ink: "#a3452a",
    model: img("kilimani-model"),
    w: 933,
    alt: "Model in a kitenge print shirt, white wide-leg jeans and a matching print bag",
    pieces: [
      { handle: "kitenge-tie-shirt", title: "Kitenge tie-front shirt", detail: "Kitenge print, tie front", price: 4500, image: img("kilimani-a"), spot: [54, 28], variants: sizes(CLOTHES) },
      { handle: "white-wide-jeans", title: "Wide white jeans", detail: "White denim, wide leg", price: 4800, compareAt: 6000, image: img("kilimani-b"), spot: [58, 65], variants: sizes(CLOTHES) },
      { handle: "kitenge-handbag", title: "Kitenge top-handle bag", detail: "Kitenge print, black trim", price: 5500, image: img("kilimani-c"), spot: [34, 64], variants: sizes(ONE) },
    ],
  },
  {
    name: "Diani",
    heading: "The coast wrap",
    line: "A coast weekend: a kikoy-stripe wrap dress, a straw hat and a tote for the beach.",
    tone: "#f0d9bd",
    ink: "#c2551d",
    model: img("diani-model"),
    w: 933,
    alt: "Model in a striped kikoy wrap dress, a straw hat and a woven tote",
    pieces: [
      { handle: "straw-hat", title: "Wide-brim straw hat", detail: "Straw, black band", price: 2800, image: img("diani-a"), spot: [51, 6], variants: sizes(ONE) },
      { handle: "kikoy-wrap-dress", title: "Kikoy wrap dress", detail: "Striped kikoy, halter wrap, tasselled hem", price: 6800, image: img("diani-b"), spot: [55, 52], variants: sizes(CLOTHES) },
      { handle: "sisal-tote", title: "Beaded sisal tote", detail: "Woven sisal, wooden beads", price: 4200, image: img("diani-c"), spot: [77, 66], variants: sizes(ONE) },
    ],
  },
  {
    name: "Lamu",
    heading: "The Lamu kaftan",
    line: "Long evenings by the sea: a flowing navy and gold kaftan, gold bangles and flat sandals.",
    tone: "#d3dee6",
    ink: "#1f3a5f",
    model: img("lamu-model"),
    w: 933,
    alt: "Model in a long navy and gold embroidered kaftan",
    pieces: [
      { handle: "lamu-kaftan", title: "Embroidered kaftan", detail: "Navy, gold embroidery, palm print", price: 7800, image: img("lamu-a"), spot: [51, 52], variants: sizes(CLOTHES, ["XS"]) },
      { handle: "gold-bangles", title: "Stacked gold bangles", detail: "Gold tone, set of stacked bangles", price: 2200, image: img("lamu-b"), spot: [28, 20], variants: sizes(ONE) },
      { handle: "jewelled-sandals", title: "Jewelled flat sandals", detail: "Flat, jewelled straps", price: 3600, image: img("lamu-c"), spot: [48, 96], variants: sizes(SHOES) },
    ],
  },
  {
    name: "Gala",
    heading: "The gala gown",
    line: "A night out in burgundy: a draped one-shoulder gown with a beaded shoulder and a high slit.",
    tone: "#ebd3d4",
    ink: "#7a1f33",
    model: img("gala-model"),
    w: 590,
    alt: "Model in a burgundy one-shoulder gown with a beaded shoulder and a side slit",
    pieces: [
      { handle: "burgundy-gown", title: "Draped one-shoulder gown", detail: "Burgundy, beaded shoulder, side slit", price: 14500, image: img("gala-a"), spot: [49, 52], variants: sizes(CLOTHES, ["XS"]) },
      { handle: "pearl-bracelet", title: "Crystal chain bracelet", detail: "Crystal chain, gold tone", price: 1800, image: img("gala-b"), spot: [18, 48], variants: sizes(ONE) },
      { handle: "ankle-strap-heels", title: "Ankle-strap heels", detail: "Burgundy, ankle strap", price: 5200, image: img("gala-c"), spot: [52, 93], variants: sizes(SHOES) },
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
