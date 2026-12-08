/* SVG path helpers for the section drawings */
export function band(x0: number, x1: number, top: (x: number) => number, bottom: (x: number) => number, step = 6) {
  const xs: number[] = [];
  for (let x = x0; x < x1; x += step) xs.push(x);
  xs.push(x1);
  const up = xs.map((x) => `${x.toFixed(1)} ${top(x).toFixed(1)}`);
  const down = [...xs].reverse().map((x) => `${x.toFixed(1)} ${bottom(x).toFixed(1)}`);
  return `M${up.join(' L')} L${down.join(' L')} Z`;
}
export function line(x0: number, x1: number, f: (x: number) => number, step = 6) {
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += step) pts.push(`${x.toFixed(1)} ${f(x).toFixed(1)}`);
  pts.push(`${x1} ${f(x1).toFixed(1)}`);
  return 'M' + pts.join(' L');
}
