export type OpeningQuestStage = 'meet-mentor' | 'find-signal' | 'complete';

export interface StoryProgress {
  openingQuest: OpeningQuestStage;
  mentorDialogueSeen: boolean;
  signalShardFound: boolean;
}

export function createInitialStoryProgress(): StoryProgress {
  return { openingQuest: 'meet-mentor', mentorDialogueSeen: false, signalShardFound: false };
}

export function advanceOpeningQuest(progress: StoryProgress, action: 'talk-to-mentor' | 'find-signal'): StoryProgress {
  if (action === 'talk-to-mentor' && progress.openingQuest === 'meet-mentor') {
    return { ...progress, openingQuest: 'find-signal', mentorDialogueSeen: true };
  }
  if (action === 'find-signal' && progress.openingQuest === 'find-signal') {
    return { ...progress, openingQuest: 'complete', signalShardFound: true };
  }
  return progress;
}

export function openingQuestLabel(progress: StoryProgress): string {
  switch (progress.openingQuest) {
    case 'meet-mentor': return 'Aufgabe: Sprich mit Mira Tal in Dämmerhain.';
    case 'find-signal': return 'Aufgabe: Untersuche das Meridian-Signal im Grünen Becken.';
    case 'complete': return 'Erste Spur gesichert – die Reise hat begonnen.';
  }
}
