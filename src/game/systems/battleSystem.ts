export type BattleAction = 'strike' | 'guard' | 'bond';

export interface Combatant {
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
}

export interface BattleState {
  player: Combatant;
  enemy: Combatant;
  turn: 'player' | 'enemy' | 'won' | 'lost';
  message: string;
  guardNextHit: boolean;
  bondUsed: boolean;
}

export function createTrainingBattle(companionName: string, companion: 'dog' | 'cat'): BattleState {
  return {
    player: { name: companionName, hp: 42, maxHp: 42, attack: companion === 'dog' ? 12 : 10, defense: companion === 'dog' ? 5 : 6 },
    enemy: { name: 'Meridian-Trainingsdrohne', hp: 48, maxHp: 48, attack: 9, defense: 3 },
    turn: 'player',
    message: 'Die Trainingsdrohne aktiviert sich. Du bist am Zug.',
    guardNextHit: false,
    bondUsed: false,
  };
}

export function performPlayerAction(state: BattleState, action: BattleAction): BattleState {
  if (state.turn !== 'player') return state;
  const next: BattleState = structuredClone(state);
  if (action === 'strike') {
    const damage = Math.max(1, next.player.attack - next.enemy.defense + 3);
    next.enemy.hp = Math.max(0, next.enemy.hp - damage);
    next.message = `${next.player.name} setzt Pfotenstoß ein und verursacht ${damage} Schaden.`;
  } else if (action === 'guard') {
    next.guardNextHit = true;
    next.message = `${next.player.name} geht in Deckung. Der nächste Treffer wird abgeschwächt.`;
  } else {
    if (next.bondUsed) return state;
    next.bondUsed = true;
    next.player.hp = Math.min(next.player.maxHp, next.player.hp + 10);
    next.message = 'Du stärkst eure Bindung. 10 Trefferpunkte regeneriert.';
  }

  if (next.enemy.hp <= 0) {
    next.turn = 'won';
    next.message += ' Die Trainingsdrohne schaltet ab – Sieg!';
    return next;
  }
  next.turn = 'enemy';
  return next;
}

export function performEnemyTurn(state: BattleState): BattleState {
  if (state.turn !== 'enemy') return state;
  const next: BattleState = structuredClone(state);
  const rawDamage = Math.max(1, next.enemy.attack - next.player.defense + 2);
  const damage = next.guardNextHit ? Math.max(1, Math.ceil(rawDamage * 0.4)) : rawDamage;
  next.player.hp = Math.max(0, next.player.hp - damage);
  next.guardNextHit = false;
  if (next.player.hp <= 0) {
    next.turn = 'lost';
    next.message = `Die Drohne trifft für ${damage} Schaden. Dein Begleiter braucht eine Pause. Du hast das Training verloren.`;
  } else {
    next.turn = 'player';
    next.message = `Die Drohne trifft für ${damage} Schaden. Du bist wieder am Zug.`;
  }
  return next;
}
