export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  children: (Node | string)[] = []
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) node.append(c);
  return node;
}

export function delegate(
  root: HTMLElement,
  eventName: string,
  actions: Record<string, (target: HTMLElement, ev: Event) => void>
) {
  root.addEventListener(eventName, (ev) => {
    const target = ev.target as HTMLElement;
    const actionEl = target.closest<HTMLElement>('[data-action]');
    if (!actionEl || !root.contains(actionEl)) return;
    const action = actionEl.dataset.action!;
    const handler = actions[action];
    if (handler) handler(actionEl, ev);
  });
}

export function fmt(n: number): string {
  return Math.floor(n).toLocaleString('ko-KR');
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}
