import type { RunState, RunStatus } from '../../types/runtime';
import type { MonsterInstance } from '../../types/monster';
import type { StageDefinition } from '../../types/stage';
import type { RNG } from '../../utils/rng';
import { precomputePath, progressDeltaFromSpeed, pointAtProgress, type PrecomputedPath } from './pathing';
import { getSpeedMultiplier, addStatus } from './statusEffects';
import { tickStatuses } from './statusEffects';
import { isControlled } from './targeting';
import { onMonsterReachedEnd, computeStars } from './castle';
import { updateWaveSpawning, checkWaveClear } from './waveManager';
import { processBirdTick } from './abilityEngine';
import { updateProjectiles } from './projectile';
import { MONSTER_REGISTRY } from '../../data/monsters';
import { distance } from '../../utils/math';
import { randRange } from '../../utils/rng';
import { spawnMonsters, spawnSplitChildren } from './monsterSpawn';
import { tickCubicBoss } from './bossPatterns';

export function getPathCache(stage: StageDefinition): PrecomputedPath {
  return precomputePath(stage.path);
}

/**
 * TS narrows `run.status` to the literal 'battling' after the guard below and does not widen it
 * back across calls to imported functions that mutate it (e.g. onMonsterReachedEnd/advanceToNextWave
 * setting it to 'lost'/'won') — reading through this indirection avoids false "no overlap" errors.
 */
function readStatus(run: RunState): RunStatus {
  return run.status;
}

export function updateCombat(run: RunState, path: PrecomputedPath, dt: number, rng: RNG) {
  if (run.status !== 'battling' || !run.stageDef) return;
  run.elapsedSec += dt;
  const stage = run.stageDef;

  const applyDamage = (m: MonsterInstance, amount: number) => {
    if (amount <= 0 || m.currentHp <= 0) return;
    // Design doc 11 방어형: flat damage reduction, applied uniformly regardless of damage source.
    const armorPct = MONSTER_REGISTRY[m.defId]?.armorPct ?? 0;
    const reduced = amount * (1 - armorPct);
    m.currentHp = Math.max(0, m.currentHp - reduced);
  };
  const addCoins = (n: number) => {
    run.coins += n;
  };
  const addFeatherReward = (n: number) => {
    run.customFeatherEarned = (run.customFeatherEarned ?? 0) + n;
  };

  // 1) Monster movement (hijacked monsters hold position and fight for us instead of advancing)
  for (const m of run.monsters) {
    if (m.currentHp <= 0 || isControlled(m, run.elapsedSec)) continue;
    const speedMult = getSpeedMultiplier(m);
    const delta = progressDeltaFromSpeed(path, m.baseSpeed * speedMult, dt);
    m.pathProgress += delta;
  }

  // 2) Leaks: monsters that reached the castle
  for (const m of [...run.monsters]) {
    if (m.pathProgress >= 1 && m.currentHp > 0) {
      onMonsterReachedEnd(run, m);
      if (readStatus(run) === 'lost') return;
    }
  }

  // 3) Status ticks (dot/poison/infection spread)
  const tickResult = tickStatuses(run.monsters, path, dt, rng);
  for (const ev of tickResult.damageEvents) applyDamage(ev.monster, ev.amount);
  for (const m of tickResult.executions) applyDamage(m, m.currentHp);
  for (const burst of tickResult.burstAoeCenters) {
    for (const other of run.monsters) {
      if (other.currentHp <= 0) continue;
      if (distance(pointAtProgress(path, other.pathProgress), burst.position) <= 70) {
        applyDamage(other, randRange(rng, burst.damage.min, burst.damage.max));
      }
    }
  }

  // 3.5) Hijacked monsters (Hacker Bird) fight for us: periodically damage another monster while
  // controlled, then take a brief "weakened" (extra incoming damage) debuff once control lapses.
  for (const m of run.monsters) {
    if (m.currentHp <= 0) continue;
    const controlled = isControlled(m, run.elapsedSec);
    if (controlled && m.controlledDamage) {
      m.controlledTickAccumSec = (m.controlledTickAccumSec ?? 0) + dt;
      if (m.controlledTickAccumSec >= 1) {
        m.controlledTickAccumSec -= 1;
        const others = run.monsters.filter((o) => o !== m && o.currentHp > 0 && !isControlled(o, run.elapsedSec));
        if (others.length > 0) {
          const victim = others[Math.floor(rng() * others.length)];
          applyDamage(victim, m.controlledDamage);
        }
      }
    } else if (!controlled && m.controlledBy && m.weakenAfterAmp) {
      addStatus(m, { id: 'hacker_weaken', kind: 'curse', remainingSec: m.weakenAfterDurationSec ?? 5, amountPct: m.weakenAfterAmp });
      m.controlledBy = undefined;
      m.controlledDamage = undefined;
      m.weakenAfterAmp = undefined;
    }
  }

  // 3.6) Monster regen (재생형) and monster-side summons (주술사)
  for (const m of run.monsters) {
    if (m.currentHp <= 0) continue;
    const def = MONSTER_REGISTRY[m.defId];
    if (!def) continue;
    if (def.regenPerSec) {
      m.currentHp = Math.min(m.maxHp, m.currentHp + def.regenPerSec * dt);
    }
    if (def.summon) {
      m.summonTickAccumSec = (m.summonTickAccumSec ?? 0) + dt;
      if (m.summonTickAccumSec >= def.summon.intervalSec) {
        m.summonTickAccumSec -= def.summon.intervalSec;
        spawnMonsters(run, def.summon.childDefId, def.summon.count, m.pathProgress);
      }
    }
  }

  // 3.7) Chapter 1 final boss "큐빅" pattern (summon / stun-bomb / one-shot heal / enrage)
  for (const m of run.monsters) {
    if (m.currentHp <= 0) continue;
    const def = MONSTER_REGISTRY[m.defId];
    if (def?.bossPattern === 'cubic') {
      tickCubicBoss(run, m, def, path, dt, rng, applyDamage);
    }
  }

  // 4) Bird ticks (attacks + periodic abilities)
  for (const bird of [...run.birds]) {
    if ((bird.customState['despawnAt'] ?? Infinity) <= run.elapsedSec) continue;
    processBirdTick(bird, run, path, rng, run.elapsedSec, dt, applyDamage, addCoins, addFeatherReward);
  }
  run.birds = run.birds.filter((b) => (b.customState['despawnAt'] ?? Infinity) > run.elapsedSec);

  // 5) Projectiles
  updateProjectiles(run, path, dt, rng, applyDamage);

  // 6) Hazard zones (Hot Bird lava, etc.)
  for (const hz of run.hazardZones) {
    hz.remainingSec -= dt;
    hz.tickAccumSec += dt;
    if (hz.tickAccumSec >= hz.tickIntervalSec) {
      hz.tickAccumSec -= hz.tickIntervalSec;
      for (const m of run.monsters) {
        if (m.currentHp <= 0) continue;
        if (distance(pointAtProgress(path, m.pathProgress), hz.position) <= hz.radius) {
          applyDamage(m, randRange(rng, hz.damagePerTick.min, hz.damagePerTick.max));
        }
      }
    }
  }
  run.hazardZones = run.hazardZones.filter((h) => h.remainingSec > 0);

  // 7) Temp structures (Architect/Engineer placed turrets)
  for (const st of run.tempStructures) {
    st.remainingSec -= dt;
    if (st.damage) {
      st.tickAccumSec += dt;
      if (st.tickAccumSec >= st.tickIntervalSec) {
        st.tickAccumSec -= st.tickIntervalSec;
        for (const m of run.monsters) {
          if (m.currentHp <= 0) continue;
          if (distance(pointAtProgress(path, m.pathProgress), st.position) <= st.radius) {
            applyDamage(m, randRange(rng, st.damage.min, st.damage.max));
            break;
          }
        }
      }
    }
  }
  run.tempStructures = run.tempStructures.filter((s) => s.remainingSec > 0);

  // 8) Sweep dead monsters: award coins, split on death (design doc 12-5-1 분열/분열자 보스), cleanup
  const dead = run.monsters.filter((m) => m.currentHp <= 0);
  for (const m of dead) {
    const def = MONSTER_REGISTRY[m.defId];
    if (!def) continue;
    run.coins += def.coinValue;
    if (def.splitOnDeath) {
      spawnSplitChildren(run, m, def.splitOnDeath.childDefId, def.splitOnDeath.count, def.splitOnDeath.hpFraction);
    }
  }
  if (dead.length) run.monsters = run.monsters.filter((m) => m.currentHp > 0);

  // 9) Wave spawn scheduling + clear check
  updateWaveSpawning(run, stage, dt, run.elapsedSec);
  checkWaveClear(run, stage);

  if (readStatus(run) === 'won') {
    run.stars = computeStars(run.castle.hp, run.castle.maxHp);
  }
}
