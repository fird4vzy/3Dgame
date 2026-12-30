/**
 * The single source of truth for every event in the game.
 *
 * Adding an event without declaring it here is a type error, and every handler
 * is checked against its payload. Naming: `domain:pastTenseFact` for things
 * that happened, `ui:requestX` for intents travelling the other way.
 *
 * Vector payloads are plain `{x,y,z}` so this file stays renderer-agnostic —
 * core/ must not import three (enforced by eslint.config.js).
 */

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export type SurfaceType = 'grass' | 'stone' | 'wood' | 'sand' | 'metal' | 'water';
export type DeviceKind = 'keyboard' | 'gamepad' | 'touch';

export interface EventMap {
  // ── engine ──────────────────────────────────────────────────────────────
  'engine:ready': void;
  'engine:contextLost': void;
  'engine:contextRestored': void;
  'viewport:resized': { width: number; height: number; dpr: number; portrait: boolean };
  /** A cat was petted. `friend` is true from the second time onward. */
  'cat:petted': { index: number; friend: boolean };
  'quality:changed': { tier: 'low' | 'medium' | 'high'; reason: 'auto' | 'user' };

  // ── assets & scenes ─────────────────────────────────────────────────────
  'asset:progress': { loaded: number; total: number };
  'scene:willEnter': { id: string };
  'scene:entered': { id: string };
  'scene:willExit': { id: string };

  // ── input ───────────────────────────────────────────────────────────────
  'input:deviceChanged': { device: DeviceKind };

  // ── game state ──────────────────────────────────────────────────────────
  // Typed as strings rather than the GameState union because core/ sits below
  // game/ and must not import from it.
  'state:changed': { from: string; to: string };
  'game:started': { isNewRun: boolean };
  'game:paused': void;
  'game:resumed': void;

  // ── ui intents (UI → game; the only direction the UI may push) ───────────
  'ui:requestStart': { newRun: boolean };
  'ui:requestPause': void;
  'ui:requestResume': void;
  'ui:requestQuit': void;
  'ui:settingChanged': { key: string; value: unknown };
  'ui:requestDialogueAdvance': void;
  'ui:requestInteract': void;

  // ── player ──────────────────────────────────────────────────────────────
  'player:spawned': { entityId: string };
  'player:stateChanged': { from: string; to: string };
  'player:landed': { impactSpeed: number; surface: SurfaceType };
  'player:footstep': { surface: SurfaceType; position: Vec3Like };
  'player:jumped': void;
  'player:glideStarted': void;
  'player:glideEnded': { airtime: number };

  // ── delivery ────────────────────────────────────────────────────────────
  'contract:available': { id: string };
  'contract:offered': { id: string; giver: string };
  'contract:accepted': { id: string; recipient: string; title: string };
  'parcel:picked': { parcelId: string };
  'parcel:dropped': { parcelId: string; position: Vec3Like };
  'parcel:warmthChanged': { parcelId: string; warmth: number };
  'delivery:completed': {
    contractId: string;
    rating: 'bright' | 'warm' | 'cool';
    seconds: number;
  };
  'run:completed': {
    seconds: number;
    ratings: Array<'bright' | 'warm' | 'cool'>;
    shards: number;
    districtsLit: number;
  };

  // ── world ───────────────────────────────────────────────────────────────
  'district:igniting': { district: string };
  'district:lit': { district: string; litCount: number };
  'district:entered': { district: string; displayName: string };
  /** `position` is where it was picked up, so the scene can burst motes there. */
  'shard:collected': { id: string; total: number; of: number; position: Vec3Like };
  'music:stemEnabled': { stem: string };

  // ── journal & activities ────────────────────────────────────────────────
  /** Something went into the journal. `kind` is stamp, souvenir, postcard, cat, course, delivery or intro. */
  'journal:changed': { kind: string; id: string; points: number; total: number; rank: string };
  'journal:rankUp': { title: string; reward: string | null; note: string | null };
  /** A find, with the words to show for it. */
  'journal:found': { kind: string; title: string; note: string; seal?: string };
  'course:started': { id: string; name: string; gates: number };
  'course:gate': { index: number; gates: number; seconds: number };
  'course:finished': { id: string; seconds: number; medal: string | null; best: boolean };
  'course:abandoned': { id: string };
  'course:tick': { seconds: number; gate: number; gates: number };
  'photo:modeChanged': { active: boolean };
  /** What the viewfinder has in it right now, if it is something the journal wants. */
  'photo:framed': { id: string | null; title: string | null; taken: boolean };
  'photo:taken': { id: string | null; title: string | null; fresh: boolean };
  /** The last delivery is made: the festival begins. */
  'festival:started': void;
  /** A firework went off there. */
  'festival:burst': Vec3Like;
  /** She went to Bea about the letter still in the bag (docs/44). */
  'letter:asked': void;
  /** The seal is broken. */
  'letter:opened': void;
  /** A drop off a roof's edge, after rain (docs/36). */
  'weather:drip': Vec3Like;
  /** Thunder reaches her: how far the strike was, 0 near to 1 far (docs/41). */
  'weather:thunder': { distance: number };
  /** A gull cried there (docs/42). */
  'wildlife:gull': Vec3Like;
  /** A frog sang there (docs/40). */
  'wildlife:croak': Vec3Like;
  /** Something small went into the water there: a frog's dive, a koi's tail. */
  'wildlife:plop': Vec3Like;
  /** A postcard's picture, as a small data URL. */
  'photo:developed': { id: string; image: string };
  'ui:requestJournal': void;
  'ui:requestPhotoMode': void;

  // ── spells ──────────────────────────────────────────────────────────────
  // Ids are plain strings here: core/ sits below data/ and game/.
  'spell:learned': { id: string; name: string; note: string; seal: string };
  'spell:cast': { id: string };
  /** A lasting spell has worn off, or was ended. */
  'spell:ended': { id: string };
  /** A cast that did not go off, and why: unknown, busy, heavy, nowhere. */
  'spell:fizzled': { id: string; reason: string };
  /** A slot of the spell bar was tapped. */
  'ui:requestCast': { id: string };

  // ── interaction & dialogue ──────────────────────────────────────────────
  'interaction:focusChanged': { id: string | null; prompt: string | null };
  'dialogue:started': { id: string };
  'dialogue:line': { speaker: string; text: string; index: number; total: number };
  'dialogue:ended': { id: string };

  // ── persistence ─────────────────────────────────────────────────────────
  'save:written': { bytes: number };
  'save:corrupt': { backupKey: string };
}

export type EventName = keyof EventMap;
