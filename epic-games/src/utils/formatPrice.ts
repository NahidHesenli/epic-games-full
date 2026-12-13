const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

export function formatMoney(amount: number): string {
  return usdFormatter.format(amount === 0 ? 0 : amount);
}

export function formatPrice(price: number): string {
  return price === 0 ? "Free" : formatMoney(price);
}
