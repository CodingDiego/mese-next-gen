const pad2 = (n: number) => String(n).padStart(2, '0');
const pad3 = (n: number) => String(n).padStart(3, '0');

export function log(info: string): void {
  const d = new Date();
  const stamp =
    `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ` +
    `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}.${pad3(d.getMilliseconds())}`;
  console.log(`[${stamp}] ${info}`);
}

export function logError(err: unknown): void {
  if (err instanceof Error) {
    log(err.stack || err.message);
  } else {
    log(`Error: ${err}`);
  }
}
