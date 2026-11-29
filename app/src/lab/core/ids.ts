let n = 0;
export function newId(): string {
  n = (n + 1) % 1e6;
  return `${Date.now().toString(36)}${n.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}
