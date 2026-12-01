// Exact money math on DECIMAL(18,4) strings, using 1/10000 units.
const SCALE = 10_000n;

export function toUnits(value: string | number | null | undefined): bigint {
	if (value == null || value === "") return 0n;
	const s = String(value).trim();
	const negative = s.startsWith("-");
	const [int, frac = ""] = s.replace(/^[-+]/, "").split(".");
	const units = BigInt(int || "0") * SCALE + BigInt((frac + "0000").slice(0, 4));
	return negative ? -units : units;
}

// Same as the legacy VB `Format(x, "currency")`: $1,234.56, negatives as ($1,234.56).
const usd = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	currencySign: "accounting",
});

export function formatCurrency(units: bigint): string {
	return usd.format(Number(units) / Number(SCALE));
}
