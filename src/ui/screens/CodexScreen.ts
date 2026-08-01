import { gameStore } from '../../state/gameStore';
import { subscribeSelector } from '../../state/store';
import { BIRDS_BY_GRADE } from '../../data/birds';
import { GRADES, GRADE_LABEL_KO } from '../../types/common';

export function mountCodexScreen(container: HTMLElement) {
  const render = () => {
    const owned = gameStore.getState().ownedBirds;
    const totalOwned = Object.values(owned).filter((o) => o.count > 0).length;
    const totalBirds = GRADES.reduce((sum, g) => sum + BIRDS_BY_GRADE[g].length, 0);

    const sections = GRADES.map((grade) => {
      const cards = BIRDS_BY_GRADE[grade]
        .map((def) => {
          const isOwned = (owned[def.id]?.count ?? 0) > 0;
          return `<div class="card" style="${isOwned ? '' : 'opacity:0.4;'}">
            <div style="font-size:30px;text-align:center;">${isOwned ? def.icon : '❔'}</div>
            <div style="text-align:center;font-weight:700;">${isOwned ? def.name : '???'}</div>
            <div class="tag">${def.attackType}</div>
            <div style="font-size:12px;margin-top:4px;color:var(--color-text-dim);">${isOwned ? def.description : '아직 발견하지 못한 새입니다.'}</div>
          </div>`;
        })
        .join('');
      return `<h3>${GRADE_LABEL_KO[grade]} (${BIRDS_BY_GRADE[grade].length}종)</h3><div class="card-grid">${cards}</div>`;
    }).join('');

    container.innerHTML = `
      <h2>도감 (${totalOwned}/${totalBirds})</h2>
      ${sections}
    `;
  };
  render();
  subscribeSelector(gameStore, (s) => s.ownedBirds, render);
}
