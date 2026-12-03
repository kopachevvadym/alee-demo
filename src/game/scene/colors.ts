/** Lightweight colour interpolation for layered, texture-free game art. */
export function mixColor(a: string, b: string, t: number): string {
  const parse = (value: string) => {
    const hex = value.replace("#", "");
    return parseInt(hex.length === 3 ? hex.replace(/./g, "$&$&") : hex, 16);
  };
  const x = parse(a);
  const y = parse(b);
  const ratio = Math.max(0, Math.min(1, t));
  const channel = (shift: number) =>
    Math.round(((x >> shift) & 255) * (1 - ratio) + ((y >> shift) & 255) * ratio)
      .toString(16).padStart(2, "0");
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}
