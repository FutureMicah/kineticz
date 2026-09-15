import type { Customer } from "@/lib/store";

export type ShippingQuote = {
  cost: number;
  zone: string;
  eta: string;
};

const US_NAMES = ["united states", "usa", "us", "u.s.", "u.s.a.", "america"];

const WEST = ["CA", "OR", "WA", "NV", "AZ", "UT", "ID", "MT", "WY", "CO", "NM"];
const REMOTE = ["AK", "HI", "PR", "GU", "VI"];

const NEAR = ["canada", "ca", "mexico", "mx"];

function normalize(value: string) {
  return value.trim().toLowerCase();
}

/** Shipping is quoted from the delivery address; free once the basket passes $200. */
export function quoteShipping(subtotal: number, customer: Customer, itemCount: number): ShippingQuote {
  if (itemCount === 0) return { cost: 0, zone: "No items", eta: "—" };

  const country = normalize(customer.country);
  const state = customer.state.trim().toUpperCase();

  if (!country) {
    return { cost: 9.99, zone: "Estimated — add your address", eta: "3–7 business days" };
  }

  let quote: ShippingQuote;

  if (US_NAMES.includes(country)) {
    if (REMOTE.includes(state)) {
      quote = { cost: 18.99, zone: `US remote (${state})`, eta: "5–8 business days" };
    } else if (WEST.includes(state)) {
      quote = { cost: 5.99, zone: `US West (${state || "domestic"})`, eta: "2–3 business days" };
    } else {
      quote = { cost: 8.99, zone: `US domestic${state ? ` (${state})` : ""}`, eta: "3–5 business days" };
    }
  } else if (NEAR.includes(country)) {
    quote = { cost: 21.99, zone: "North America", eta: "5–9 business days" };
  } else {
    quote = { cost: 34.99, zone: "International", eta: "7–14 business days" };
  }

  if (subtotal > 200) return { ...quote, cost: 0 };
  return quote;
}
