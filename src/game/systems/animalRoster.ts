export const ACTIVE_ANIMAL_LIMIT = 3;

export interface AnimalRecord {
  id: string;
  species: string;
  nickname: string;
  tamedAt: number;
  bond: number;
}

export interface AnimalRoster {
  active: AnimalRecord[];
  refuge: AnimalRecord[];
}

export type RosterResult =
  | { ok: true; roster: AnimalRoster }
  | { ok: false; reason: 'already-owned' | 'team-full' | 'not-tamed' | 'not-found' };

export function createEmptyRoster(): AnimalRoster {
  return { active: [], refuge: [] };
}

/** A wild animal can only enter ownership after the leash-taming sequence succeeds. */
export function registerTamedAnimal(
  roster: AnimalRoster,
  animal: AnimalRecord,
  tamingSucceeded: boolean,
): RosterResult {
  if (!tamingSucceeded) return { ok: false, reason: 'not-tamed' };
  if ([...roster.active, ...roster.refuge].some((entry) => entry.id === animal.id)) {
    return { ok: false, reason: 'already-owned' };
  }

  const next = structuredClone(roster);
  if (next.active.length < ACTIVE_ANIMAL_LIMIT) next.active.push(animal);
  else next.refuge.push(animal);
  return { ok: true, roster: next };
}

/** Moves a named, owned animal from the refuge into an open active slot. */
export function moveFromRefuge(roster: AnimalRoster, animalId: string): RosterResult {
  if (roster.active.length >= ACTIVE_ANIMAL_LIMIT) return { ok: false, reason: 'team-full' };
  const index = roster.refuge.findIndex((animal) => animal.id === animalId);
  if (index < 0) return { ok: false, reason: 'not-found' };

  const next = structuredClone(roster);
  const [animal] = next.refuge.splice(index, 1);
  next.active.push(animal);
  return { ok: true, roster: next };
}

/** Moves an active animal into the refuge; the permanent dog/cat companion is not stored here. */
export function moveToRefuge(roster: AnimalRoster, animalId: string): RosterResult {
  const index = roster.active.findIndex((animal) => animal.id === animalId);
  if (index < 0) return { ok: false, reason: 'not-found' };

  const next = structuredClone(roster);
  const [animal] = next.active.splice(index, 1);
  next.refuge.push(animal);
  return { ok: true, roster: next };
}

/** Naming is deliberately gated behind successful taming. */
export function nameTamedAnimal(
  animal: AnimalRecord,
  proposedName: string,
  tamingSucceeded: boolean,
): AnimalRecord | null {
  const nickname = proposedName.trim().slice(0, 20);
  if (!tamingSucceeded || nickname.length < 2) return null;
  return { ...animal, nickname };
}
