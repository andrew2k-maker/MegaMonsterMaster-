export type BattleAction = 'strike' | 'guard' | 'bond' | 'pulse' | 'salve';

export interface Combatant {
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  atb: number;
}

export interface BattleState {
  player: Combatant;
  enemy: Combatant;
  turn: 'charging' | 'player' | 'enemy' | 'won' | 'lost';
  message: string;
  guardNextHit: boolean;
  bondUsed: boolean;
  pulseReady: boolean;
}

export function createTrainingBattle(companionName: string, companion: 'dog' | 'cat'): BattleState {
  return {
    player: { name: companionName, hp: 42, maxHp: 42, attack: companion === 'dog' ? 12 : 10, defense: companion === 'dog' ? 5 : 6, speed: companion === 'dog' ? 26 : 34, atb: 0 },
    enemy: { name: 'Meridian-Trainingsdrohne', hp: 56, maxHp: 56, attack: 9, defense: 3, speed: 23, atb: 0 },
    turn: 'charging',
    message: 'Die Arena ist aktiviert. Die ATB-Leiste füllt sich – bleib aufmerksam!',
    guardNextHit: false,
    bondUsed: false,
    pulseReady: true,
  };
}

export function advanceBattleTime(state: BattleState, deltaSeconds: number): BattleState {
  if (state.turn !== 'charging' && state.turn !== 'enemy') return state;
  const next = structuredClone(state);
  if (next.turn === 'charging') {
    next.player.atb = Math.min(100, next.player.atb + deltaSeconds * next.player.speed);
    if (next.player.atb >= 100) {
      next.turn = 'player';
      next.message = 'Dein Begleiter ist bereit! Wähle eine Aktion.';
    }
    return next;
  }
  next.enemy.atb = Math.min(100, next.enemy.atb + deltaSeconds * next.enemy.speed);
  if (next.enemy.atb >= 100) {
    const rawDamage = Math.max(1, next.enemy.attack - next.player.defense + 2);
    const damage = next.guardNextHit ? Math.max(1, Math.ceil(rawDamage * 0.4)) : rawDamage;
    next.player.hp = Math.max(0, next.player.hp - damage);
    next.guardNextHit = false;
    next.enemy.atb = 0;
    if (next.player.hp <= 0) {
      next.turn = 'lost';
      next.message = `Die Drohne trifft für ${damage} Schaden. Dein Begleiter braucht eine Pause. Das Training ist verloren.`;
    } else {
      next.turn = 'charging';
      next.player.atb = 0;
      next.message = `Die Drohne kontert für ${damage} Schaden. Deine ATB-Leiste lädt erneut.`;
    }
  }
  return next;
}

export function performPlayerAction(state: BattleState, action: BattleAction): BattleState {
  if (state.turn !== 'player') return state;
  const next: BattleState = structuredClone(state);
  if (action === 'strike') {
    const damage = Math.max(1, next.player.attack - next.enemy.defense + 3);
    next.enemy.hp = Math.max(0, next.enemy.hp - damage);
    next.message = `${next.player.name} setzt Pfotenstoß ein und verursacht ${damage} Schaden!`;
  } else if (action === 'guard') {
    next.guardNextHit = true;
    next.message = `${next.player.name} geht in Deckung. Der nächste Treffer wird abgeschwächt.`;
  } else if (action === 'bond') {
    if (next.bondUsed) return state;
    next.bondUsed = true;
    next.player.hp = Math.min(next.player.maxHp, next.player.hp + 10);
    next.message = 'Du stärkst eure Bindung. 10 Trefferpunkte regeneriert.';
  } else if (action === 'salve') {
    if (next.player.hp >= next.player.maxHp) return state;
    const restored = Math.min(24, next.player.maxHp - next.player.hp);
    next.player.hp += restored;
    next.message = `Heilsalbe angewendet: ${restored} Trefferpunkte regeneriert.`;
  } else {
    if (!next.pulseReady) return state;
    next.pulseReady = false;
    const damage = Math.max(1, next.player.attack + 9 - next.enemy.defense);
    next.enemy.hp = Math.max(0, next.enemy.hp - damage);
    next.message = `Bindungsimpuls! Ein koordinierter Energiestoß verursacht ${damage} Schaden.`;
  }
  next.player.atb = 0;
  if (next.enemy.hp <= 0) {
    next.turn = 'won';
    next.message += ' Die Drohne schaltet ab – Sieg!';
    return next;
  }
  next.turn = 'enemy';
  next.enemy.atb = 0;
  return next;
}
