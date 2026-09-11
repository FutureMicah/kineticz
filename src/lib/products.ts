import sneakerGrey from "@/assets/sneaker-grey.jpg";
import sneakerLime from "@/assets/sneaker-lime.jpg";
import teeBlack from "@/assets/tee-black.jpg";
import backpackGrey from "@/assets/backpack-grey.jpg";
import capBlack from "@/assets/cap-black.jpg";
import sunglassesBlack from "@/assets/sunglasses-black.jpg";
import pinkTote from "@/assets/IMG_5310.jpg.asset.json";
import brownDress from "@/assets/IMG_5315.jpg.asset.json";
import waistBeads from "@/assets/IMG_5318.jpg.asset.json";
import anklet from "@/assets/IMG_5319.jpg.asset.json";
import hexWatch from "@/assets/IMG_5321.jpg.asset.json";
import goldWatch from "@/assets/IMG_5322.jpg.asset.json";
import purpleSwim from "@/assets/IMG_5325.jpg.asset.json";
import crochetSet from "@/assets/IMG_5326.jpg.asset.json";

export type Product = {
  id: string;
  name: string;
  category: "Footwear" | "Clothing" | "Bags" | "Jewelry" | "Accessories";
  price: number;
  oldPrice?: number;
  rating: number;
  reviews: string;
  store: string;
  sizes: string[];
  colors: { name: string; value: string }[];
  description: string;
  image: string;
};

const neutral = [
  { name: "Grey", value: "oklch(0.72 0.01 250)" },
  { name: "Black", value: "oklch(0.22 0 0)" },
  { name: "Lime", value: "oklch(0.86 0.19 118)" },
];

const gold = [
  { name: "Gold", value: "oklch(0.82 0.13 88)" },
  { name: "Silver", value: "oklch(0.86 0.01 250)" },
];

const oneSize = ["One size"];

export const products: Product[] = [
  {
    id: "grey-casual-shoe",
    name: "Grey Casual Shoe",
    category: "Footwear",
    price: 92,
    oldPrice: 119.99,
    rating: 4.5,
    reviews: "32k",
    store: "Velora Store",
    sizes: ["8", "9", "10", "11"],
    colors: neutral,
    description:
      "A soft-knit everyday sneaker with a cushioned footbed and a low-profile rubber sole. Built for long walks and easy fits.",
    image: sneakerGrey,
  },
  {
    id: "xetic-sculpt-runner",
    name: "Xetic Sculpt Runner",
    category: "Footwear",
    price: 89.14,
    oldPrice: 95.99,
    rating: 4.7,
    reviews: "12k",
    store: "Kinetic Official",
    sizes: ["9", "9.5", "10", "10.5"],
    colors: neutral,
    description:
      "Sculpted foam midsole with a breathable engineered mesh upper. Springy, light and made for daily runs.",
    image: sneakerLime,
  },
  {
    id: "essential-tee",
    name: "Essential Heavy Tee",
    category: "Clothing",
    price: 38,
    rating: 4.6,
    reviews: "5.1k",
    store: "Kinetic Official",
    sizes: ["S", "M", "L", "XL"],
    colors: neutral,
    description: "260gsm combed cotton with a boxy fit and a ribbed neckline that keeps its shape.",
    image: teeBlack,
  },
  {
    id: "daily-backpack",
    name: "Daily Canvas Backpack",
    category: "Bags",
    price: 76,
    rating: 4.5,
    reviews: "2.2k",
    store: "Velora Store",
    sizes: oneSize,
    colors: neutral,
    description: "16L canvas pack with a padded laptop sleeve, side bottle pocket and hidden back zip.",
    image: backpackGrey,
  },
  {
    id: "logo-cap",
    name: "Curved Logo Cap",
    category: "Accessories",
    price: 26,
    rating: 4.2,
    reviews: "1.4k",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: neutral,
    description: "Six-panel cotton twill cap with a curved brim and a metal slider strap.",
    image: capBlack,
  },
  {
    id: "sport-sunglasses",
    name: "Sport Shield Sunglasses",
    category: "Accessories",
    price: 58,
    oldPrice: 64,
    rating: 4.1,
    reviews: "980",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: neutral,
    description: "Single-lens shield with UV400 protection and non-slip nose pads.",
    image: sunglassesBlack,
  },
  {
    id: "charm-mini-tote",
    name: "Charm Mini Tote",
    category: "Bags",
    price: 94,
    oldPrice: 99.99,
    rating: 4.8,
    reviews: "3.9k",
    store: "Velora Store",
    sizes: oneSize,
    colors: [
      { name: "Pink", value: "oklch(0.85 0.08 350)" },
      { name: "Gold", value: "oklch(0.82 0.13 88)" },
    ],
    description:
      "Structured pink mini tote with twin top handles, a detachable strap and a gold charm chain you can style your way.",
    image: pinkTote.url,
  },
  {
    id: "ruched-maxi-dress",
    name: "Ruched Maxi Dress",
    category: "Clothing",
    price: 64,
    oldPrice: 79,
    rating: 4.6,
    reviews: "2.6k",
    store: "Velora Store",
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Cocoa", value: "oklch(0.42 0.05 45)" },
      { name: "Black", value: "oklch(0.22 0 0)" },
    ],
    description:
      "Square-neck stretch jersey maxi with side ruching and a long column skirt. Lined bodice, soft hold.",
    image: brownDress.url,
  },
  {
    id: "pearl-waist-beads",
    name: "Pearl Waist Beads Set",
    category: "Jewelry",
    price: 28,
    rating: 4.7,
    reviews: "1.1k",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: gold,
    description:
      "Layered glass seed-bead waist strands with freshwater pearl accents. Tie-on fit, adjustable to any waist.",
    image: waistBeads.url,
  },
  {
    id: "droplet-anklet",
    name: "Droplet Chain Anklet",
    category: "Jewelry",
    price: 19,
    oldPrice: 24,
    rating: 4.4,
    reviews: "740",
    store: "Velora Store",
    sizes: oneSize,
    colors: [
      { name: "Silver", value: "oklch(0.86 0.01 250)" },
      { name: "Gold", value: "oklch(0.82 0.13 88)" },
    ],
    description: "Fine silver-tone chain anklet with a hanging crystal droplet and a lobster clasp.",
    image: anklet.url,
  },
  {
    id: "hexa-link-watch",
    name: "Hexa Link Watch",
    category: "Jewelry",
    price: 88,
    oldPrice: 99,
    rating: 4.9,
    reviews: "1.8k",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: [
      { name: "Burgundy", value: "oklch(0.38 0.11 20)" },
      { name: "Gold", value: "oklch(0.82 0.13 88)" },
    ],
    description:
      "Hexagon case on a matching gold-tone link bracelet with a deep burgundy dial and quartz movement.",
    image: hexWatch.url,
  },
  {
    id: "classic-gold-watch",
    name: "Classic Gold Watch",
    category: "Jewelry",
    price: 74,
    rating: 4.6,
    reviews: "2.4k",
    store: "Velora Store",
    sizes: oneSize,
    colors: gold,
    description:
      "Slim gold-tone case with a white dial, brushed bracelet strap and 3ATM water resistance.",
    image: goldWatch.url,
  },
  {
    id: "ruched-swimsuit",
    name: "Ruched Tie Swimsuit",
    category: "Clothing",
    price: 46,
    oldPrice: 55,
    rating: 4.3,
    reviews: "1.5k",
    store: "Velora Store",
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Plum", value: "oklch(0.42 0.12 320)" },
      { name: "Black", value: "oklch(0.22 0 0)" },
    ],
    description:
      "One-piece swimsuit with a drawstring bust, flared peplum skirt and adjustable side ties.",
    image: purpleSwim.url,
  },
  {
    id: "crochet-lounge-set",
    name: "Crochet Lounge Set",
    category: "Clothing",
    price: 58,
    rating: 4.5,
    reviews: "890",
    store: "Kinetic Official",
    sizes: ["S", "M", "L"],
    colors: [
      { name: "White", value: "oklch(0.96 0 0)" },
      { name: "Black", value: "oklch(0.22 0 0)" },
    ],
    description:
      "Open-knit crochet wide-leg trousers paired with a matte two-piece swim set. Beach to boardwalk.",
    image: crochetSet.url,
  },
];

export const categories = ["All", "Footwear", "Clothing", "Bags", "Jewelry", "Accessories"] as const;

export function getProduct(id: string) {
  return products.find((p) => p.id === id);
}

export function money(value: number) {
  return `$${value.toFixed(2)}`;
}
