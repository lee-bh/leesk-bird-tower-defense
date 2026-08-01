import { mountCurrencyBar } from './ui/components/CurrencyBar';
import { mountStageSelectScreen } from './ui/screens/StageSelectScreen';
import { mountBattleHUD } from './ui/screens/BattleHUD';
import { mountShopScreen } from './ui/screens/ShopScreen';
import { mountFarmScreen } from './ui/screens/FarmScreen';
import { mountCraftingScreen } from './ui/screens/CraftingScreen';
import { mountCodexScreen } from './ui/screens/CodexScreen';
import { mountRosterScreen } from './ui/screens/RosterScreen';
import { navigate, type ScreenId } from './ui/router';
import { delegate } from './ui/dom';

const NAV_ITEMS: { id: ScreenId; label: string }[] = [
  { id: 'stageSelect', label: '전투' },
  { id: 'roster', label: '로스터' },
  { id: 'shop', label: '상점' },
  { id: 'farm', label: '농장' },
  { id: 'crafting', label: '제작' },
  { id: 'codex', label: '도감' },
];

export function bootApp(root: HTMLElement) {
  root.innerHTML = `
    <div class="topbar">
      <div class="nav-buttons" id="nav-buttons"></div>
      <div class="currency-bar" id="currency-bar"></div>
    </div>
    <div class="screen" data-screen="stageSelect"><div class="screen-body" id="screen-stageSelect"></div></div>
    <div class="screen" data-screen="battle" id="screen-battle"></div>
    <div class="screen" data-screen="roster"><div class="screen-body" id="screen-roster"></div></div>
    <div class="screen" data-screen="shop"><div class="screen-body" id="screen-shop"></div></div>
    <div class="screen" data-screen="farm"><div class="screen-body" id="screen-farm"></div></div>
    <div class="screen" data-screen="crafting"><div class="screen-body" id="screen-crafting"></div></div>
    <div class="screen" data-screen="codex"><div class="screen-body" id="screen-codex"></div></div>
  `;

  const navButtons = root.querySelector('#nav-buttons')!;
  navButtons.innerHTML = NAV_ITEMS.map((n) => `<button data-action="nav" data-id="${n.id}">${n.label}</button>`).join('');
  delegate(navButtons as HTMLElement, 'click', {
    nav: (el) => navigate(el.dataset.id as ScreenId),
  });

  mountCurrencyBar(root.querySelector('#currency-bar')!);
  mountStageSelectScreen(root.querySelector('#screen-stageSelect')!);
  mountBattleHUD(root.querySelector('#screen-battle')!);
  mountRosterScreen(root.querySelector('#screen-roster')!);
  mountShopScreen(root.querySelector('#screen-shop')!);
  mountFarmScreen(root.querySelector('#screen-farm')!);
  mountCraftingScreen(root.querySelector('#screen-crafting')!);
  mountCodexScreen(root.querySelector('#screen-codex')!);

  navigate('stageSelect');
}
