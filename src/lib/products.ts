import sneakerGrey from "@/assets/sneaker-grey.jpg";
import sneakerLime from "@/assets/sneaker-lime.jpg";
import teeBlack from "@/assets/tee-black.jpg";
import backpackGrey from "@/assets/backpack-grey.jpg";
import capBlack from "@/assets/cap-black.jpg";
import sunglassesBlack from "@/assets/sunglasses-black.jpg";
import bomberJacket from "@/assets/p-bomber-jacket.jpg";
import cargoPants from "@/assets/p-cargo-pants.jpg";
import whiteSneakers from "@/assets/p-white-sneakers.jpg";
import greyHoodie from "@/assets/p-grey-hoodie.jpg";
import leatherBelt from "@/assets/p-leather-belt.jpg";
import silverChain from "@/assets/p-silver-chain.jpg";
import wallet from "@/assets/p-wallet.jpg";
import denimJeans from "@/assets/p-denim-jeans.jpg";
import runningShorts from "@/assets/p-running-shorts.jpg";
import blackSneakers from "@/assets/p-black-sneakers.jpg";
import cropTop from "@/assets/p-crop-top.jpg";
import midiSkirt from "@/assets/p-midi-skirt.jpg";
import heeledSandals from "@/assets/p-heeled-sandals.jpg";
import hoopEarrings from "@/assets/p-hoop-earrings.jpg";
import strawBag from "@/assets/p-straw-bag.jpg";
import leggings from "@/assets/p-leggings.jpg";
import tortoiseSunglasses from "@/assets/p-tortoise-sunglasses.jpg";
import canvasSneakers from "@/assets/p-canvas-sneakers.jpg";
import pendantNecklace from "@/assets/p-pendant-necklace.jpg";
import trenchCoat from "@/assets/p-trench-coat.jpg";
import pinkTote from "@/assets/IMG_5310.jpg.asset.json";
import brownDress from "@/assets/IMG_5315.jpg.asset.json";
import waistBeads from "@/assets/IMG_5318.jpg.asset.json";
import anklet from "@/assets/IMG_5319.jpg.asset.json";
import hexWatch from "@/assets/IMG_5321.jpg.asset.json";
import goldWatch from "@/assets/IMG_5322.jpg.asset.json";
import purpleSwim from "@/assets/IMG_5325.jpg.asset.json";
import crochetSet from "@/assets/IMG_5326.jpg.asset.json";

export type Gender = "Women" | "Men" | "Unisex";

export type Product = {
  id: string;
  name: string;
  category: "Footwear" | "Clothing" | "Bags" | "Jewelry" | "Accessories";
  gender: Gender;
  price: number;
  oldPrice?: number | undefined;
  rating: number;
  reviews: string;
  store: string;
  sizes: string[];
  colors: { name: string; value: string }[];
  description: string;
  image: string;
};

const BLACK = { name: "Black", value: "oklch(0.22 0 0)" };
const WHITE = { name: "White", value: "oklch(0.96 0 0)" };
const GREY = { name: "Grey", value: "oklch(0.72 0.01 250)" };
const LIME = { name: "Lime", value: "oklch(0.86 0.19 118)" };
const GOLD = { name: "Gold", value: "oklch(0.82 0.13 88)" };
const SILVER = { name: "Silver", value: "oklch(0.86 0.01 250)" };
const SAND = { name: "Sand", value: "oklch(0.86 0.05 85)" };
const NAVY = { name: "Navy", value: "oklch(0.35 0.07 265)" };
const COCOA = { name: "Cocoa", value: "oklch(0.42 0.05 45)" };
const TAN = { name: "Tan", value: "oklch(0.68 0.09 60)" };
const OLIVE = { name: "Olive", value: "oklch(0.52 0.06 120)" };
const ROSE = { name: "Rose", value: "oklch(0.78 0.09 15)" };

const oneSize = ["One size"];
const apparel = ["S", "M", "L", "XL"];

export const products: Product[] = [
  {
    id: "grey-casual-shoe",
    name: "Grey Casual Shoe",
    category: "Footwear",
    gender: "Unisex",
    price: 92,
    oldPrice: 119.99,
    rating: 4.5,
    reviews: "32k",
    store: "Velora Store",
    sizes: ["8", "9", "10", "11"],
    colors: [GREY, BLACK, LIME],
    description:
      "A soft-knit everyday sneaker with a cushioned footbed and a low-profile rubber sole. Built for long walks and easy fits.",
    image: sneakerGrey,
  },
  {
    id: "xetic-sculpt-runner",
    name: "Xetic Sculpt Runner",
    category: "Footwear",
    gender: "Men",
    price: 89.14,
    oldPrice: 95.99,
    rating: 4.7,
    reviews: "12k",
    store: "Kinetic Official",
    sizes: ["9", "9.5", "10", "10.5"],
    colors: [LIME, GREY, BLACK],
    description:
      "Sculpted foam midsole with a breathable engineered mesh upper. Springy, light and made for daily runs.",
    image: sneakerLime,
  },
  {
    id: "essential-tee",
    name: "Essential Heavy Tee",
    category: "Clothing",
    gender: "Unisex",
    price: 38,
    rating: 4.6,
    reviews: "5.1k",
    store: "Kinetic Official",
    sizes: apparel,
    colors: [BLACK, WHITE, GREY],
    description: "260gsm combed cotton with a boxy fit and a ribbed neckline that keeps its shape.",
    image: teeBlack,
  },
  {
    id: "daily-backpack",
    name: "Daily Canvas Backpack",
    category: "Bags",
    gender: "Unisex",
    price: 76,
    rating: 4.5,
    reviews: "2.2k",
    store: "Velora Store",
    sizes: oneSize,
    colors: [GREY, BLACK, OLIVE],
    description:
      "16L canvas pack with a padded laptop sleeve, side bottle pocket and hidden back zip.",
    image: backpackGrey,
  },
  {
    id: "logo-cap",
    name: "Curved Logo Cap",
    category: "Accessories",
    gender: "Unisex",
    price: 26,
    rating: 4.2,
    reviews: "1.4k",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: [BLACK, SAND, NAVY],
    description: "Six-panel cotton twill cap with a curved brim and a metal slider strap.",
    image: capBlack,
  },
  {
    id: "sport-sunglasses",
    name: "Sport Shield Sunglasses",
    category: "Accessories",
    gender: "Men",
    price: 58,
    oldPrice: 64,
    rating: 4.1,
    reviews: "980",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: [BLACK, SILVER],
    description: "Single-lens shield with UV400 protection and non-slip nose pads.",
    image: sunglassesBlack,
  },
  {
    id: "charm-mini-tote",
    name: "Charm Mini Tote",
    category: "Bags",
    gender: "Women",
    price: 94,
    oldPrice: 99.99,
    rating: 4.8,
    reviews: "3.9k",
    store: "Velora Store",
    sizes: oneSize,
    colors: [{ name: "Pink", value: "oklch(0.85 0.08 350)" }, GOLD],
    description:
      "Structured pink mini tote with twin top handles, a detachable strap and a gold charm chain you can style your way.",
    image: pinkTote.url,
  },
  {
    id: "ruched-maxi-dress",
    name: "Ruched Maxi Dress",
    category: "Clothing",
    gender: "Women",
    price: 64,
    oldPrice: 79,
    rating: 4.6,
    reviews: "2.6k",
    store: "Velora Store",
    sizes: apparel,
    colors: [COCOA, BLACK],
    description:
      "Square-neck stretch jersey maxi with side ruching and a long column skirt. Lined bodice, soft hold.",
    image: brownDress.url,
  },
  {
    id: "pearl-waist-beads",
    name: "Pearl Waist Beads Set",
    category: "Jewelry",
    gender: "Women",
    price: 28,
    rating: 4.7,
    reviews: "1.1k",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: [GOLD, SILVER],
    description:
      "Layered glass seed-bead waist strands with freshwater pearl accents. Tie-on fit, adjustable to any waist.",
    image: waistBeads.url,
  },
  {
    id: "droplet-anklet",
    name: "Droplet Chain Anklet",
    category: "Jewelry",
    gender: "Women",
    price: 19,
    oldPrice: 24,
    rating: 4.4,
    reviews: "740",
    store: "Velora Store",
    sizes: oneSize,
    colors: [SILVER, GOLD],
    description:
      "Fine silver-tone chain anklet with a hanging crystal droplet and a lobster clasp.",
    image: anklet.url,
  },
  {
    id: "hexa-link-watch",
    name: "Hexa Link Watch",
    category: "Jewelry",
    gender: "Women",
    price: 88,
    oldPrice: 99,
    rating: 4.9,
    reviews: "1.8k",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: [{ name: "Burgundy", value: "oklch(0.38 0.11 20)" }, GOLD],
    description:
      "Hexagon case on a matching gold-tone link bracelet with a deep burgundy dial and quartz movement.",
    image: hexWatch.url,
  },
  {
    id: "classic-gold-watch",
    name: "Classic Gold Watch",
    category: "Jewelry",
    gender: "Unisex",
    price: 74,
    rating: 4.6,
    reviews: "2.4k",
    store: "Velora Store",
    sizes: oneSize,
    colors: [GOLD, SILVER],
    description:
      "Slim gold-tone case with a white dial, brushed bracelet strap and 3ATM water resistance.",
    image: goldWatch.url,
  },
  {
    id: "ruched-swimsuit",
    name: "Ruched Tie Swimsuit",
    category: "Clothing",
    gender: "Women",
    price: 46,
    oldPrice: 55,
    rating: 4.3,
    reviews: "1.5k",
    store: "Velora Store",
    sizes: apparel,
    colors: [{ name: "Plum", value: "oklch(0.42 0.12 320)" }, BLACK],
    description:
      "One-piece swimsuit with a drawstring bust, flared peplum skirt and adjustable side ties.",
    image: purpleSwim.url,
  },
  {
    id: "crochet-lounge-set",
    name: "Crochet Lounge Set",
    category: "Clothing",
    gender: "Women",
    price: 58,
    rating: 4.5,
    reviews: "890",
    store: "Kinetic Official",
    sizes: ["S", "M", "L"],
    colors: [WHITE, BLACK],
    description:
      "Open-knit crochet wide-leg trousers paired with a matte two-piece swim set. Beach to boardwalk.",
    image: crochetSet.url,
  },

  // ---- Men ----
  {
    id: "leather-bomber-jacket",
    name: "Leather Bomber Jacket",
    category: "Clothing",
    gender: "Men",
    price: 98,
    oldPrice: 129,
    rating: 4.8,
    reviews: "2.1k",
    store: "Kinetic Official",
    sizes: apparel,
    colors: [BLACK, COCOA],
    description:
      "Smooth faux-leather bomber with ribbed collar, cuffs and hem, twin snap pockets and a quilted lining.",
    image: bomberJacket,
  },
  {
    id: "utility-cargo-pants",
    name: "Utility Cargo Pants",
    category: "Clothing",
    gender: "Men",
    price: 62,
    rating: 4.4,
    reviews: "1.7k",
    store: "Velora Store",
    sizes: ["30", "32", "34", "36"],
    colors: [SAND, OLIVE, BLACK],
    description:
      "Cotton twill cargos with a relaxed straight leg, flap thigh pockets and a tonal button waist.",
    image: cargoPants,
  },
  {
    id: "cloud-chunky-sneaker",
    name: "Cloud Chunky Sneaker",
    category: "Footwear",
    gender: "Men",
    price: 87,
    oldPrice: 99,
    rating: 4.6,
    reviews: "3.3k",
    store: "Kinetic Official",
    sizes: ["8", "9", "10", "11", "12"],
    colors: [WHITE, GREY],
    description:
      "Layered chunky midsole with a mixed mesh and leather upper. Loud silhouette, quiet colourway.",
    image: whiteSneakers,
  },
  {
    id: "core-fleece-hoodie",
    name: "Core Fleece Hoodie",
    category: "Clothing",
    gender: "Men",
    price: 54,
    rating: 4.7,
    reviews: "6.4k",
    store: "Kinetic Official",
    sizes: apparel,
    colors: [GREY, BLACK, NAVY],
    description:
      "Brushed-back fleece hoodie with a double-layer hood, kangaroo pocket and dropped shoulders.",
    image: greyHoodie,
  },
  {
    id: "full-grain-belt",
    name: "Full Grain Leather Belt",
    category: "Accessories",
    gender: "Men",
    price: 34,
    rating: 4.5,
    reviews: "1.2k",
    store: "Velora Store",
    sizes: ["32", "34", "36", "38"],
    colors: [COCOA, BLACK],
    description: "Full-grain leather strap with a brushed roller buckle and hand-stitched keeper.",
    image: leatherBelt,
  },
  {
    id: "cuban-link-chain",
    name: "Cuban Link Chain",
    category: "Jewelry",
    gender: "Men",
    price: 44,
    oldPrice: 55,
    rating: 4.6,
    reviews: "2.8k",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: [SILVER, GOLD],
    description: "6mm stainless Cuban link with a tarnish-resistant finish and a secure box clasp.",
    image: silverChain,
  },
  {
    id: "bifold-wallet",
    name: "Slim Bifold Wallet",
    category: "Accessories",
    gender: "Men",
    price: 29,
    rating: 4.4,
    reviews: "930",
    store: "Velora Store",
    sizes: oneSize,
    colors: [BLACK, COCOA],
    description:
      "Low-profile leather bifold with six card slots, a full-length note pocket and RFID blocking.",
    image: wallet,
  },
  {
    id: "slim-denim-jeans",
    name: "Slim Stretch Jeans",
    category: "Clothing",
    gender: "Men",
    price: 68,
    oldPrice: 82,
    rating: 4.3,
    reviews: "4.2k",
    store: "Kinetic Official",
    sizes: ["30", "32", "34", "36"],
    colors: [NAVY, BLACK],
    description:
      "Dark rinse stretch denim cut slim through the leg with contrast stitching and a leather patch.",
    image: denimJeans,
  },
  {
    id: "train-running-shorts",
    name: 'Train 5" Running Shorts',
    category: "Clothing",
    gender: "Men",
    price: 32,
    rating: 4.5,
    reviews: "2.0k",
    store: "Kinetic Official",
    sizes: apparel,
    colors: [BLACK, GREY],
    description: "Lightweight woven shorts with a liner, zip back pocket and reflective side hits.",
    image: runningShorts,
  },
  {
    id: "court-leather-sneaker",
    name: "Court Leather Sneaker",
    category: "Footwear",
    gender: "Men",
    price: 79,
    rating: 4.7,
    reviews: "5.6k",
    store: "Velora Store",
    sizes: ["8", "9", "10", "11"],
    colors: [BLACK, WHITE],
    description: "Minimal tumbled-leather court shoe on a vulcanised sole. Dress it up or down.",
    image: blackSneakers,
  },

  // ---- Women ----
  {
    id: "ribbed-crop-top",
    name: "Ribbed Knit Crop Top",
    category: "Clothing",
    gender: "Women",
    price: 24,
    rating: 4.4,
    reviews: "1.9k",
    store: "Velora Store",
    sizes: apparel,
    colors: [WHITE, BLACK, ROSE],
    description: "Chunky ribbed knit tank with a scoop neck and a cropped, body-skimming fit.",
    image: cropTop,
  },
  {
    id: "pleated-midi-skirt",
    name: "Pleated Midi Skirt",
    category: "Clothing",
    gender: "Women",
    price: 49,
    oldPrice: 59,
    rating: 4.6,
    reviews: "2.3k",
    store: "Kinetic Official",
    sizes: apparel,
    colors: [BLACK, SAND],
    description:
      "Fine satin pleats with an elastic waist that falls straight and swings with every step.",
    image: midiSkirt,
  },
  {
    id: "block-heel-sandals",
    name: "Block Heel Sandals",
    category: "Footwear",
    gender: "Women",
    price: 72,
    oldPrice: 89,
    rating: 4.5,
    reviews: "1.6k",
    store: "Velora Store",
    sizes: ["6", "7", "8", "9"],
    colors: [TAN, BLACK],
    description:
      "Strappy sandal on a stable 3-inch block heel with a padded footbed and ankle buckle.",
    image: heeledSandals,
  },
  {
    id: "chunky-hoop-earrings",
    name: "Chunky Gold Hoops",
    category: "Jewelry",
    gender: "Women",
    price: 22,
    rating: 4.8,
    reviews: "3.1k",
    store: "Kinetic Official",
    sizes: oneSize,
    colors: [GOLD, SILVER],
    description: "Hollow 30mm hoops in 18k gold plate — bold on the ear, light enough for all day.",
    image: hoopEarrings,
  },
  {
    id: "woven-straw-bag",
    name: "Woven Straw Shoulder Bag",
    category: "Bags",
    gender: "Women",
    price: 56,
    rating: 4.5,
    reviews: "1.3k",
    store: "Velora Store",
    sizes: oneSize,
    colors: [SAND, WHITE],
    description:
      "Hand-woven raffia shoulder bag with a soft slouch, cotton lining and a magnetic top.",
    image: strawBag,
  },
  {
    id: "sculpt-leggings",
    name: "Sculpt Rib Leggings",
    category: "Clothing",
    gender: "Women",
    price: 42,
    oldPrice: 52,
    rating: 4.7,
    reviews: "7.2k",
    store: "Kinetic Official",
    sizes: apparel,
    colors: [WHITE, BLACK, OLIVE],
    description:
      "High-waist ribbed leggings with a V-back seam, squat-proof knit and a hidden waist pocket.",
    image: leggings,
  },
  {
    id: "tortoise-sunglasses",
    name: "Oversized Tortoise Sunglasses",
    category: "Accessories",
    gender: "Women",
    price: 38,
    rating: 4.3,
    reviews: "820",
    store: "Velora Store",
    sizes: oneSize,
    colors: [{ name: "Tortoise", value: "oklch(0.52 0.09 60)" }, BLACK],
    description:
      "Oversized square acetate frames with gradient brown UV400 lenses and gold rivets.",
    image: tortoiseSunglasses,
  },
  {
    id: "canvas-low-sneakers",
    name: "Canvas Low Sneakers",
    category: "Footwear",
    gender: "Women",
    price: 45,
    rating: 4.4,
    reviews: "4.8k",
    store: "Kinetic Official",
    sizes: ["5", "6", "7", "8", "9"],
    colors: [WHITE, BLACK],
    description: "Classic canvas low-top on a striped rubber sole with a cushioned cotton insole.",
    image: canvasSneakers,
  },
  {
    id: "layered-pendant-necklace",
    name: "Layered Coin Necklace",
    category: "Jewelry",
    gender: "Women",
    price: 27,
    oldPrice: 34,
    rating: 4.7,
    reviews: "2.0k",
    store: "Velora Store",
    sizes: oneSize,
    colors: [GOLD, SILVER],
    description:
      "Two-strand gold-plated chain with brushed and fluted coin pendants, plus an extender.",
    image: pendantNecklace,
  },
  {
    id: "oversized-trench-coat",
    name: "Oversized Trench Coat",
    category: "Clothing",
    gender: "Women",
    price: 96,
    oldPrice: 119,
    rating: 4.8,
    reviews: "1.4k",
    store: "Kinetic Official",
    sizes: apparel,
    colors: [SAND, BLACK],
    description:
      "Double-breasted cotton-blend trench with a storm flap, belted cuffs and deep patch pockets.",
    image: trenchCoat,
  },
];

export const categories = [
  "All",
  "Footwear",
  "Clothing",
  "Bags",
  "Jewelry",
  "Accessories",
] as const;
export const audiences = ["Everyone", "Women", "Men"] as const;

export function matchesAudience(product: Product, audience: string) {
  if (audience === "Everyone") return true;
  return product.gender === audience || product.gender === "Unisex";
}

export function getProduct(id: string) {
  return products.find((p) => p.id === id);
}

export function money(value: number) {
  return `$${value.toFixed(2)}`;
}
