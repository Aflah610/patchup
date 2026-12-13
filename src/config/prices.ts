/**
 * Local prices by buyer country (ISO 3166-1 alpha-2). Every country not listed pays USD 19.99.
 * Richer markets get a rounded local equivalent of USD 19.99; lower-income markets get a
 * purchasing-power price, like India's ₹499. Rates used: 12 Dec 2026.
 *
 * Each entry MUST match a "country price" override on the live Dodo product, otherwise the
 * page shows one price and Dodo charges another. `minor` is in the currency's minor unit
 * (cents, paise, fils...), as Dodo expects. Dodo has no KWD, BHD, OMR, PKR, COP, JOD, KES or GHS,
 * so those countries get a lower USD price (or, for Kuwait, Bahrain and Oman, the USD 19.99 default).
 */
export type LocalPrice = { currency: string; minor: number; label: string };

const p = (currency: string, minor: number, label: string): LocalPrice => ({ currency, minor, label });

const EUR = p("EUR", 1899, "€18.99");
const EUROZONE = ["AT", "BE", "HR", "CY", "EE", "FI", "FR", "DE", "GR", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES"];

export const LOCAL_PRICES: Record<string, LocalPrice> = {
  // Richer markets, about USD 19.99
  GB: p("GBP", 1599, "£15.99"),
  ...Object.fromEntries(EUROZONE.map((c) => [c, EUR])),
  CA: p("CAD", 2899, "CA$28.99"),
  AU: p("AUD", 2999, "A$29.99"),
  NZ: p("NZD", 3699, "NZ$36.99"),
  CH: p("CHF", 1790, "CHF 17.90"),
  SE: p("SEK", 20900, "209 kr"),
  NO: p("NOK", 19900, "199 kr"),
  DK: p("DKK", 13900, "139 kr"),
  SG: p("SGD", 2590, "S$25.90"),
  JP: p("JPY", 3200, "¥3,200"),
  // Gulf, about USD 19.99
  AE: p("AED", 7300, "73 AED"),
  SA: p("SAR", 7500, "75 SAR"),
  QA: p("QAR", 7300, "73 QAR"),
  // Purchasing-power prices
  IN: p("INR", 49900, "₹499"),
  PK: p("USD", 599, "$5.99"),
  BD: p("BDT", 69900, "৳699"),
  LK: p("LKR", 199900, "Rs 1,999"),
  NP: p("NPR", 79900, "Rs 799"),
  ID: p("IDR", 9900000, "Rp 99,000"),
  PH: p("PHP", 39900, "₱399"),
  VN: p("VND", 149000, "149,000₫"),
  MY: p("MYR", 3990, "RM 39.90"),
  TH: p("THB", 29900, "฿299"),
  BR: p("BRL", 4990, "R$ 49.90"),
  MX: p("MXN", 17900, "MX$179"),
  CO: p("USD", 899, "$8.99"),
  TR: p("TRY", 39900, "₺399"),
  JO: p("USD", 999, "$9.99"),
  EG: p("EGP", 49900, "499 EGP"),
  MA: p("MAD", 9900, "99 MAD"),
  ZA: p("ZAR", 19900, "R199"),
  NG: p("NGN", 999900, "₦9,999"),
  KE: p("USD", 799, "$7.99"),
  GH: p("USD", 799, "$7.99"),
};
