/* Bird Tower Defense - State Management */

// 등급 정의
export const GRADES = {
  NORMAL: 'normal',
  ADVANCED: 'advanced', // 고급 등급 추가
  RARE: 'rare',
  EPIC: 'epic',
  LEGENDARY: 'legendary',
  MYTHIC: 'mythic'     // 신화 등급 추가
};

// 새 기본 정의 및 스탯
export const BIRD_TEMPLATES = {
  sparrow: {
    id: 'sparrow',
    name: '참새',
    grade: GRADES.NORMAL,
    role: '딜러형',
    baseDmg: 10,
    baseSpeed: 0.8, // 공격 간격 (초)
    baseRange: 130,
    desc: '매우 빠르게 단일 적의 엉덩이를 쪼아 높은 DPS를 보여주는 참새입니다.',
    bulletType: 'seed_bullet',
    upgradeCostMult: 1.0
  },
  cuckoo: {
    id: 'cuckoo',
    name: '뻐꾸기',
    grade: GRADES.NORMAL,
    role: '방해형',
    baseDmg: 8,
    baseSpeed: 1.5,
    baseRange: 110,
    desc: '갑작스러운 뻐꾸기 소리로 15% 확률로 적을 0.8초간 기절시킵니다.',
    bulletType: 'sonic_bullet',
    upgradeCostMult: 1.0
  },
  woodpecker: {
    id: 'woodpecker',
    name: '딱따구리',
    grade: GRADES.ADVANCED,
    role: '딜러형',
    baseDmg: 15,
    baseSpeed: 0.6, // 매우 빠름
    baseRange: 100,
    desc: '단단한 나무를 쪼개듯 초고속 속사로 적을 벌집으로 만드는 딱따구리입니다.',
    bulletType: 'wood_bullet',
    upgradeCostMult: 1.1
  },
  magpie: {
    id: 'magpie',
    name: '까치',
    grade: GRADES.ADVANCED,
    role: '지원형',
    baseDmg: 12,
    baseSpeed: 1.3,
    baseRange: 130,
    desc: '길조로 여겨지는 영리한 까치입니다. 아군 새들의 사거리를 15% 증가시킵니다.',
    bulletType: 'leaf_bullet',
    upgradeCostMult: 1.2
  },
  pigeon: {
    id: 'pigeon',
    name: '비둘기',
    grade: GRADES.RARE,
    role: '지원형',
    baseDmg: 12,
    baseSpeed: 1.2,
    baseRange: 140,
    desc: '평화의 날갯짓으로 주변 타워(새)들의 공격 속도를 20% 상승시킵니다.',
    bulletType: 'feather_bullet',
    upgradeCostMult: 1.3
  },
  seagull: {
    id: 'seagull',
    name: '갈매기',
    grade: GRADES.RARE,
    role: '광역형',
    baseDmg: 20,
    baseSpeed: 1.8,
    baseRange: 130,
    desc: '감자튀김 조각을 투척하여 피격 지점에 80 범위 광역 피해를 줍니다.',
    bulletType: 'potato_bullet',
    upgradeCostMult: 1.3
  },
  penguin: {
    id: 'penguin',
    name: '펭귄',
    grade: GRADES.EPIC,
    role: '방해형',
    baseDmg: 25,
    baseSpeed: 1.4,
    baseRange: 120,
    desc: '눈덩이를 발사하여 피격된 적의 이동 속도를 3초 동안 40% 감소시킵니다.',
    bulletType: 'snow_bullet',
    upgradeCostMult: 1.6
  },
  crane: {
    id: 'crane',
    name: '두루미',
    grade: GRADES.EPIC,
    role: '지원형',
    baseDmg: 30,
    baseSpeed: 1.5,
    baseRange: 160,
    desc: '우아한 기품으로 주변 아군 타워들의 공격력을 25% 상승시킵니다.',
    bulletType: 'wind_bullet',
    upgradeCostMult: 1.7
  },
  owl: {
    id: 'owl',
    name: '부엉이',
    grade: GRADES.LEGENDARY,
    role: '광역형',
    baseDmg: 75,
    baseSpeed: 2.2,
    baseRange: 180,
    desc: '지혜의 마법 구체를 발사하여 대규모 폭발(120 범위)을 일으키고 적을 몰살합니다.',
    bulletType: 'magic_bullet',
    upgradeCostMult: 2.0
  },
  falcon: {
    id: 'falcon',
    name: '매',
    grade: GRADES.LEGENDARY,
    role: '딜러형',
    baseDmg: 95,
    baseSpeed: 0.9,
    baseRange: 220,
    desc: '하늘의 포식자답게 엄청난 사거리와 관통 데미지로 적을 쓰러뜨립니다.',
    bulletType: 'slash_bullet',
    upgradeCostMult: 2.2
  },
  phoenix: {
    id: 'phoenix',
    name: '피닉스',
    grade: GRADES.MYTHIC,
    role: '광역형',
    baseDmg: 160,
    baseSpeed: 1.8,
    baseRange: 200,
    desc: '불사의 피닉스입니다. 땅으로 거대한 화염 폭풍(160 범위)을 내리꽂아 압도적인 광역 데미지를 줍니다.',
    bulletType: 'fire_bullet',
    upgradeCostMult: 2.8
  },
  crow: {
    id: 'crow',
    name: '까마귀',
    grade: GRADES.MYTHIC,
    role: '방해형',
    baseDmg: 130,
    baseSpeed: 1.2,
    baseRange: 180,
    desc: '죽음의 까마귀입니다. 25% 확률로 1.5초 기절 및 주변 적들에게 이동 속도 50% 슬로우를 부여합니다.',
    bulletType: 'dark_bullet',
    upgradeCostMult: 3.0
  }
};

// 알 확률 테이블 개편 (일반 < 고급 < 레어 < 에픽/영웅 < 전설 < 신화)
export const EGG_PROBABILITIES = {
  normal: {
    [GRADES.NORMAL]: 0.65,
    [GRADES.ADVANCED]: 0.25,
    [GRADES.RARE]: 0.095,
    [GRADES.EPIC]: 0.005,
    [GRADES.LEGENDARY]: 0.0,
    [GRADES.MYTHIC]: 0.0
  },
  advanced: {
    [GRADES.NORMAL]: 0.0,
    [GRADES.ADVANCED]: 0.70,
    [GRADES.RARE]: 0.22,
    [GRADES.EPIC]: 0.075,
    [GRADES.LEGENDARY]: 0.005,
    [GRADES.MYTHIC]: 0.0
  },
  rare: {
    [GRADES.NORMAL]: 0.0,
    [GRADES.ADVANCED]: 0.0,
    [GRADES.RARE]: 0.75,
    [GRADES.EPIC]: 0.21,
    [GRADES.LEGENDARY]: 0.04,
    [GRADES.MYTHIC]: 0.0
  },
  epic: {
    [GRADES.NORMAL]: 0.0,
    [GRADES.ADVANCED]: 0.0,
    [GRADES.RARE]: 0.30,
    [GRADES.EPIC]: 0.60,
    [GRADES.LEGENDARY]: 0.095,
    [GRADES.MYTHIC]: 0.005
  },
  legendary: {
    [GRADES.NORMAL]: 0.0,
    [GRADES.ADVANCED]: 0.0,
    [GRADES.RARE]: 0.0,
    [GRADES.EPIC]: 0.60,
    [GRADES.LEGENDARY]: 0.35,
    [GRADES.MYTHIC]: 0.05
  },
  mythic: {
    [GRADES.NORMAL]: 0.0,
    [GRADES.ADVANCED]: 0.0,
    [GRADES.RARE]: 0.0,
    [GRADES.EPIC]: 0.0,
    [GRADES.LEGENDARY]: 0.50,
    [GRADES.MYTHIC]: 0.50
  }
};

// 알 부화 소요 시간 (초)
export const EGG_TIMES = {
  normal: 10,
  advanced: 15,
  rare: 30,
  epic: 120,
  legendary: 300,
  mythic: 600
};

// 씨앗 사양
export const SEED_TEMPLATES = {
  basic: {
    id: 'basic',
    name: '기본 씨앗',
    costType: 'coin',
    cost: 20,
    duration: 10, // 초
    rewardMinCoins: 40,
    rewardMaxCoins: 60,
    rewardGems: 0,
    rewardEggChance: 0.0,
    rewardEggType: null,
    icon: '🌱'
  },
  advanced: {
    id: 'advanced',
    name: '고급 씨앗',
    costType: 'coin',
    cost: 100,
    duration: 30, // 초
    rewardMinCoins: 200,
    rewardMaxCoins: 300,
    rewardGems: 0,
    rewardEggChance: 0.20, // 20% 확률로 일반 또는 고급 알 획득
    rewardEggType: 'advanced', // 고급 알 지급
    icon: '🌿'
  },
  premium: {
    id: 'premium',
    name: '프리미엄 씨앗',
    costType: 'gem',
    cost: 10,
    duration: 120, // 초
    rewardMinCoins: 600,
    rewardMaxCoins: 900,
    rewardGems: 12,
    rewardEggChance: 0.20,
    rewardEggType: 'rare',
    icon: '🌸'
  }
};

// 기본 게임 상태
const DEFAULT_STATE = {
  coins: 1000,
  gems: 100,
  level: 1,
  exp: 0,
  ownedBirds: [
    { type: 'sparrow', level: 1, count: 1 } // 기본 참새 1마리
  ],
  deck: ['sparrow'], // 덱
  inventory: {
    eggs: {
      normal: 2,
      advanced: 0, // 고급알 리스트 추가
      rare: 0,
      epic: 0,
      legendary: 0,
      mythic: 0    // 신화알 리스트 추가
    },
    seeds: {
      basic: 3,
      advanced: 0,
      premium: 0
    }
  },
  farmPlots: [
    { status: 'empty', seedId: null, plantTime: null, duration: null, unlockCost: 0 },
    { status: 'empty', seedId: null, plantTime: null, duration: null, unlockCost: 0 },
    { status: 'empty', seedId: null, plantTime: null, duration: null, unlockCost: 0 },
    { status: 'empty', seedId: null, plantTime: null, duration: null, unlockCost: 0 },
    { status: 'locked', seedId: null, plantTime: null, duration: null, unlockCost: 10 },
    { status: 'locked', seedId: null, plantTime: null, duration: null, unlockCost: 20 },
    { status: 'locked', seedId: null, plantTime: null, duration: null, unlockCost: 30 },
    { status: 'locked', seedId: null, plantTime: null, duration: null, unlockCost: 50 }
  ],
  incubators: [
    { status: 'empty', eggId: null, startTime: null, duration: null },
    { status: 'empty', eggId: null, startTime: null, duration: null },
    { status: 'empty', eggId: null, startTime: null, duration: null }
  ],
  highWave: 0
};

export class StateManager {
  constructor() {
    this.state = { ...DEFAULT_STATE };
    this.listeners = [];
  }

  subscribe(listener) {
    this.listeners.push(listener);
  }

  notify() {
    this.listeners.forEach(fn => fn(this.state));
    this.save();
  }

  load() {
    const saved = localStorage.getItem('bird_tower_defense_save');
    if (saved) {
      try {
        const loadedState = JSON.parse(saved);
        
        // 딥 머지 필요: 로컬 스토리지 데이터에 신규 알 카테고리가 누락된 경우 복원
        const mergedInventory = {
          eggs: { ...DEFAULT_STATE.inventory.eggs, ...(loadedState.inventory?.eggs || {}) },
          seeds: { ...DEFAULT_STATE.inventory.seeds, ...(loadedState.inventory?.seeds || {}) }
        };
        
        this.state = { 
          ...DEFAULT_STATE, 
          ...loadedState,
          inventory: mergedInventory
        };
        
        this.processOfflineProgress();
      } catch (e) {
        console.error("저장 데이터 파싱 실패: ", e);
        this.state = { ...DEFAULT_STATE };
      }
    } else {
      this.state = { ...DEFAULT_STATE };
    }
    this.notify();
  }

  save() {
    localStorage.setItem('bird_tower_defense_save', JSON.stringify(this.state));
  }

  reset() {
    localStorage.removeItem('bird_tower_defense_save');
    this.state = JSON.parse(JSON.stringify(DEFAULT_STATE));
    this.notify();
  }

  processOfflineProgress() {
    const now = Date.now();
    let change = false;

    this.state.farmPlots.forEach(plot => {
      if (plot.status === 'growing' && plot.plantTime && plot.duration) {
        const elapsed = (now - plot.plantTime) / 1000;
        if (elapsed >= plot.duration) {
          plot.status = 'ready';
          change = true;
        }
      }
    });

    this.state.incubators.forEach(inc => {
      if (inc.status === 'hatching' && inc.startTime && inc.duration) {
        const elapsed = (now - inc.startTime) / 1000;
        if (elapsed >= inc.duration) {
          inc.status = 'ready';
          change = true;
        }
      }
    });

    if (change) {
      this.save();
    }
  }

  addCoins(amount) {
    this.state.coins = Math.max(0, this.state.coins + amount);
    this.notify();
  }

  spendCoins(amount) {
    if (this.state.coins >= amount) {
      this.state.coins -= amount;
      this.notify();
      return true;
    }
    return false;
  }

  addGems(amount) {
    this.state.gems = Math.max(0, this.state.gems + amount);
    this.notify();
  }

  spendGems(amount) {
    if (this.state.gems >= amount) {
      this.state.gems -= amount;
      this.notify();
      return true;
    }
    return false;
  }

  addExp(amount) {
    this.state.exp += amount;
    const needed = this.state.level * 100;
    if (this.state.exp >= needed) {
      this.state.exp -= needed;
      this.state.level++;
      this.addGems(10);
      this.addCoins(200);
    }
    this.notify();
  }

  addEgg(type, count = 1) {
    if (this.state.inventory.eggs[type] !== undefined) {
      this.state.inventory.eggs[type] += count;
      this.notify();
    }
  }

  spendEgg(type, count = 1) {
    if (this.state.inventory.eggs[type] >= count) {
      this.state.inventory.eggs[type] -= count;
      this.notify();
      return true;
    }
    return false;
  }

  addSeed(type, count = 1) {
    if (this.state.inventory.seeds[type] !== undefined) {
      this.state.inventory.seeds[type] += count;
      this.notify();
    }
  }

  spendSeed(type, count = 1) {
    if (this.state.inventory.seeds[type] >= count) {
      this.state.inventory.seeds[type] -= count;
      this.notify();
      return true;
    }
    return false;
  }

  addBird(type) {
    const existing = this.state.ownedBirds.find(b => b.type === type);
    if (existing) {
      existing.count++;
    } else {
      this.state.ownedBirds.push({ type, level: 1, count: 1 });
    }
    this.notify();
  }

  toggleEquip(birdType) {
    const hasBird = this.state.ownedBirds.some(b => b.type === birdType);
    if (!hasBird) return false;

    const idx = this.state.deck.indexOf(birdType);
    if (idx !== -1) {
      if (this.state.deck.length <= 1) return false;
      this.state.deck.splice(idx, 1);
    } else {
      if (this.state.deck.length >= 6) {
        return false;
      }
      this.state.deck.push(birdType);
    }
    this.notify();
    return true;
  }

  levelUpBird(birdType) {
    const bird = this.state.ownedBirds.find(b => b.type === birdType);
    if (!bird) return false;

    const template = BIRD_TEMPLATES[birdType];
    const cost = Math.floor(bird.level * 100 * template.upgradeCostMult);
    const neededDuplicates = bird.level;

    if (bird.count >= neededDuplicates && this.state.coins >= cost) {
      this.state.coins -= cost;
      bird.count -= neededDuplicates;
      bird.level++;
      this.notify();
      return true;
    }
    return false;
  }

  unlockPlot(plotIndex) {
    const plot = this.state.farmPlots[plotIndex];
    if (plot && plot.status === 'locked' && this.state.gems >= plot.unlockCost) {
      this.state.gems -= plot.unlockCost;
      plot.status = 'empty';
      plot.unlockCost = 0;
      this.notify();
      return true;
    }
    return false;
  }
}

export const stateManager = new StateManager();
