export interface ProgressionState {
  level: number;
  experience: number;
  totalExperience: number;
  victories: number;
}

export interface ExperienceResult {
  state: ProgressionState;
  gained: number;
  levelsGained: number;
}

export function createInitialProgression(): ProgressionState {
  return { level: 1, experience: 0, totalExperience: 0, victories: 0 };
}

export function awardVictory(state: ProgressionState, amount = 35): ExperienceResult {
  const next = { ...state, totalExperience: state.totalExperience + amount, victories: state.victories + 1 };
  next.experience += amount;
  let levelsGained = 0;
  while (next.experience >= next.level * 50) {
    next.experience -= next.level * 50;
    next.level += 1;
    levelsGained += 1;
  }
  return { state: next, gained: amount, levelsGained };
}

export function experienceToNextLevel(state: ProgressionState): number {
  return state.level * 50;
}
