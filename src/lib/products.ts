import sneakerGrey from "@/assets/sneaker-grey.jpg";
import sneakerLime from "@/assets/sneaker-lime.jpg";
import teeBlack from "@/assets/tee-black.jpg";
import backpackGrey from "@/assets/backpack-grey.jpg";

export type Product = {
  id: string;
  name: string;
  category: "Footwear" | "Clothing" | "Bags" | "Accessories";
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

export const products: Product[] = [
  {
    id: "grey-casual-shoe",
    name: "Grey Casual Shoe",
    category: "Footwear",
    price: 120,
    oldPrice: 149.99,
    rating: 4.5,
    reviews: "32k",
    store: "Velora Store",
    sizes: ["S", "M", "L", "XL"],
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
    id: "trail-low-mono",
    name: "Trail Low Mono",
    category: "Footwear",
    price: 104,
    rating: 4.3,
    reviews: "8.4k",
    store: "Velora Store",
    sizes: ["8", "9", "10", "11"],
    colors: neutral,
    description: "Grippy outsole, water-repellent upper and a padded collar for all-weather wear.",
    image: sneakerGrey,
  },
  {
    id: "court-lime-edition",
    name: "Court Lime Edition",
    category: "Footwear",
    price: 132.5,
    oldPrice: 150,
    rating: 4.8,
    reviews: "21k",
    store: "Kinetic Official",
    sizes: ["9", "9.5", "10", "10.5", "11"],
    colors: neutral,
    description: "A court silhouette in a high-visibility lime finish with a stitched leather heel tab.",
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
    id: "oversized-tee",
    name: "Oversized Studio Tee",
    category: "Clothing",
    price: 44,
    oldPrice: 52,
    rating: 4.4,
    reviews: "3.7k",
    store: "Velora Store",
    sizes: ["M", "L", "XL"],
    colors: neutral,
    description: "Drop-shoulder cut in washed cotton. Pre-shrunk, so it fits the same after every wash.",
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
    sizes: ["One size"],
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
    sizes: ["One size"],
    colors: neutral,
    description: "Six-panel cotton twill cap with a curved brim and a metal slider strap.",
    image: teeBlack,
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
    sizes: ["One size"],
    colors: neutral,
    description: "Single-lens shield with UV400 protection and non-slip nose pads.",
    image: backpackGrey,
  },
];

export const categories = ["All", "Footwear", "Clothing", "Bags", "Accessories"] as const;

export function getProduct(id: string) {
  return products.find((p) => p.id === id);
}

export function money(value: number) {
  return `$${value.toFixed(2)}`;
}
