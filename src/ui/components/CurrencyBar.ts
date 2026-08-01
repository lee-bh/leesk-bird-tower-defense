import { gameStore } from '../../state/gameStore';
import { subscribeSelector } from '../../state/store';
import { fmt } from '../dom';

export function mountCurrencyBar(container: HTMLElement) {
  const render = (currencies: { feathers: number; gems: number }) => {
    container.innerHTML = `
      <div class="currency-chip">🪶 <span>${fmt(currencies.feathers)}</span></div>
      <div class="currency-chip">💎 <span>${fmt(currencies.gems)}</span></div>
    `;
  };
  render(gameStore.getState().currencies);
  subscribeSelector(gameStore, (s) => s.currencies, render);
}
