/* Bird Tower Defense - Shop System */

import { stateManager, SEED_TEMPLATES } from './state.js';
import { getEggSVG } from './assets.js';

export class ShopSystem {
  constructor() {
    this.shopContainer = document.querySelector('.shop-container');
    
    // 알 비용 매핑 정보
    this.eggCosts = {
      normal: { type: 'coin', amount: 200 },
      advanced: { type: 'coin', amount: 400 },
      rare: { type: 'coin', amount: 800 },
      epic: { type: 'gem', amount: 50 },
      legendary: { type: 'gem', amount: 200 },
      mythic: { type: 'gem', amount: 500 }
    };
  }

  init() {
    this.initEvents();
    this.renderShopIcons();
  }

  renderShopIcons() {
    if (!this.shopContainer) return;
    const shopItems = this.shopContainer.querySelectorAll('.shop-item');
    shopItems.forEach(item => {
      const btn = item.querySelector('.btn-buy');
      if (btn && btn.dataset.type === 'egg') {
        const eggId = btn.dataset.id;
        const iconContainer = item.querySelector('.shop-item-icon');
        if (iconContainer) {
          iconContainer.innerHTML = getEggSVG(eggId, 44);
          iconContainer.style.filter = ''; // SVG에 자체 그림자가 적용되어 있으므로 기존 필터는 제거
        }
      }
    });
  }


  initEvents() {
    if (!this.shopContainer) return;

    // 이벤트 위임
    this.shopContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-buy');
      if (!btn) return;

      const type = btn.dataset.type; // 'egg' or 'seed'
      const id = btn.dataset.id;     // 'normal', 'basic', etc.

      if (type === 'egg') {
        this.buyEgg(id);
      } else if (type === 'seed') {
        this.buySeed(id);
      }
    });
  }

  buyEgg(eggType) {
    const costSpec = this.eggCosts[eggType];
    if (!costSpec) return;

    const currency = costSpec.type;
    const amount = costSpec.amount;

    let success = false;
    if (currency === 'coin') {
      success = stateManager.spendCoins(amount);
    } else if (currency === 'gem') {
      success = stateManager.spendGems(amount);
    }

    if (success) {
      stateManager.addEgg(eggType, 1);
      alert(`🥚 [${eggType.toUpperCase()} EGG] 1개를 구매했습니다!`);
    } else {
      alert(`${currency === 'coin' ? '코인' : '젬'}이 부족합니다!`);
    }
  }

  buySeed(seedId) {
    const template = SEED_TEMPLATES[seedId];
    if (!template) return;

    const currency = template.costType;
    const amount = template.cost;

    let success = false;
    if (currency === 'coin') {
      success = stateManager.spendCoins(amount);
    } else if (currency === 'gem') {
      success = stateManager.spendGems(amount);
    }

    if (success) {
      stateManager.addSeed(seedId, 1);
      alert(`🌱 [${template.name}] 1개를 구매했습니다!`);
    } else {
      alert(`${currency === 'coin' ? '코인' : '젬'}이 부족합니다!`);
    }
  }
}
