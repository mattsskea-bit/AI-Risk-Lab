import type { Currency } from "@ai-risk-lab/shared";

const DISPLAY_LOCALE = "en-GB";

const moneyFormatter = new Intl.NumberFormat(DISPLAY_LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const percentageFormatter = new Intl.NumberFormat(DISPLAY_LOCALE, {
  style: "percent",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const durationFormatter = new Intl.NumberFormat(DISPLAY_LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(amountMinor: number, currency: Currency): string {
  const minor = BigInt(amountMinor);
  const whole = minor / 100n;
  const fraction = (minor % 100n).toString().padStart(2, "0");

  const amount = moneyFormatter
    .formatToParts(whole)
    .map((part) => (part.type === "fraction" ? fraction : part.value))
    .join("");

  return `${amount} ${currency}`;
}

export function formatDiscount(basisPoints: number): string {
  return percentageFormatter.format(basisPoints / 10_000);
}

export function formatDuration(durationMs: number): string {
  return `${durationFormatter.format(durationMs / 1000)} s`;
}
