/**
 * Gameplay code asks for *actions*, never for keys. Rebinding, gamepad support
 * and touch controls then become backend concerns rather than gameplay changes.
 */
export type Axis2DAction = 'move' | 'look';
export type ButtonAction =
  | 'run'
  | 'jump'
  | 'interact'
  | 'emote'
  | 'pause'
  /** Raise or lower the postcard camera. */
  | 'camera'
  /** Open the courier's journal. */
  | 'journal'
  /** The slots of the spell bar. */
  | 'spell1'
  | 'spell2'
  | 'spell3'
  | 'spell4'
  | 'spell5';

export interface Vec2 {
  x: number;
  y: number;
}

export const DEFAULT_KEY_BINDINGS: Record<ButtonAction, string[]> = {
  run: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  interact: ['KeyE', 'KeyF'],
  emote: ['KeyQ'],
  pause: ['Escape'],
  camera: ['KeyC'],
  journal: ['Tab', 'KeyJ'],
  spell1: ['Digit1', 'Numpad1'],
  spell2: ['Digit2', 'Numpad2'],
  spell3: ['Digit3', 'Numpad3'],
  spell4: ['Digit4', 'Numpad4'],
  spell5: ['Digit5', 'Numpad5'],
};

export const MOVE_KEYS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
} as const;
