export type ScreenId = 'stageSelect' | 'battle' | 'shop' | 'farm' | 'crafting' | 'codex' | 'roster';

const listeners: ((screen: ScreenId) => void)[] = [];
let current: ScreenId = 'stageSelect';

export function navigate(screen: ScreenId) {
  current = screen;
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('.screen'))) {
    el.classList.toggle('active', el.dataset.screen === screen);
  }
  listeners.forEach((l) => l(screen));
}

export function currentScreen(): ScreenId {
  return current;
}

export function onNavigate(cb: (screen: ScreenId) => void) {
  listeners.push(cb);
}
