/** Bump this whenever the shape of SaveData changes, and add a migration. */
export const SAVE_VERSION = 6;

export const SAVE_KEY = 'lumenpost.save';

export interface SettingsData {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  qualityTier: 'auto' | 'low' | 'medium' | 'high';
  invertY: boolean;
  cameraSensitivity: number;
  reduceMotion: boolean;
  uiScale: number;
  /** `auto` (the browser's language, if the game has it), `en` or `ru`. */
  language: string;
  /** On a keyboard: run by default, Shift to walk. */
  alwaysRun: boolean;
  /**
   * The day turns to night and back. Off, it stays day (and, once every
   * district is lit, the festival's evening). Older saves get the default
   * from the merge in `migrateSave`; the shape of a save is otherwise the same.
   */
  dayNight: boolean;
  /** Showers, cloud and mist. Off, it is always fair. */
  weather: boolean;
}

/** The courier's journal: what she has found, stamped, photographed and won. */
export interface JournalData {
  stamps: string[];
  souvenirs: string[];
  postcards: string[];
  /** Cats petted often enough to count as friends. */
  catFriends: string[];
  /** Best time on each timed course, seconds. */
  courseBest: Record<string, number>;
  introSeen: boolean;
}

export const emptyJournal = (): JournalData => ({
  stamps: [],
  souvenirs: [],
  postcards: [],
  catFriends: [],
  courseBest: {},
  introSeen: false,
});

/** The last letter in the bag (docs/44). */
export interface LetterData {
  read: boolean;
  /** What she answered, as it said on the button, or null. */
  answer: string | null;
}

export interface ProgressData {
  completedContracts: string[];
  litDistricts: string[];
  enabledStems: string[];
  collectedShards: string[];
  currentContract: string | null;
  journal: JournalData;
  /**
   * The hour of the day she left the world at, 0–24, or null for a world
   * that has not been out in yet (it opens in the morning).
   */
  hour: number | null;
  letter: LetterData;
}

export interface StatsData {
  totalPlaySeconds: number;
  runsCompleted: number;
  bestRunSeconds: number | null;
  deliveriesMade: number;
}

export interface SaveData {
  schemaVersion: number;
  progress: ProgressData;
  settings: SettingsData;
  stats: StatsData;
  cosmetics: Record<string, string>;
  updatedAt: number;
}

export const DEFAULT_SETTINGS: SettingsData = {
  masterVolume: 0.8,
  musicVolume: 0.7,
  sfxVolume: 0.9,
  ambienceVolume: 0.6,
  qualityTier: 'auto',
  invertY: false,
  cameraSensitivity: 1,
  reduceMotion: false,
  uiScale: 1,
  language: 'auto',
  alwaysRun: true,
  dayNight: true,
  weather: true,
};

export function createDefaultSave(): SaveData {
  return {
    schemaVersion: SAVE_VERSION,
    progress: {
      completedContracts: [],
      litDistricts: [],
      enabledStems: [],
      collectedShards: [],
      currentContract: null,
      journal: emptyJournal(),
      hour: null,
      letter: { read: false, answer: null },
    },
    settings: { ...DEFAULT_SETTINGS },
    stats: {
      totalPlaySeconds: 0,
      runsCompleted: 0,
      bestRunSeconds: null,
      deliveriesMade: 0,
    },
    cosmetics: {},
    updatedAt: Date.now(),
  };
}
