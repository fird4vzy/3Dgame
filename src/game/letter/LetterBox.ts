import type { StorageLike } from '@engine/save/SaveManager';
import { LETTER, type Letter } from '../../data/letter';
import { codeInHash, decodeLetter } from './letterLink';

const STORE = 'lumenpost.letter';

/** The parts of the page's address this touches, so a test can stand in for them. */
export interface AddressBar {
  hash: string;
  /** Put the address back without what was after the `#`. */
  clear(): void;
}

/**
 * The letter in the bag: the one that came in the link, kept on the device
 * from then on, or the one the game comes with.
 *
 * Read once, as the game starts. The link is taken out of the address bar
 * then: she is meant to find the letter at the end, not above the game.
 */
export class LetterBox {
  readonly letter: Letter;
  /** A letter this device had not seen before came with the page. */
  readonly arrived: boolean;

  constructor(address: AddressBar, storage: StorageLike) {
    const kept = read(storage);
    const code = codeInHash(address.hash);
    const sent = code === null ? null : decodeLetter(code);
    if (code !== null) address.clear();

    if (sent && code !== null) {
      this.letter = sent;
      this.arrived = code !== kept;
      try {
        storage.setItem(STORE, code);
      } catch {
        // No storage: the letter lasts as long as the page does.
      }
      return;
    }
    this.letter = (kept !== null && decodeLetter(kept)) || LETTER;
    this.arrived = false;
  }

  /** Whether somebody wrote this one. */
  get isPersonal(): boolean {
    return this.letter !== LETTER;
  }
}

function read(storage: StorageLike): string | null {
  try {
    return storage.getItem(STORE);
  } catch {
    return null;
  }
}

/** The page's own address bar. */
export function pageAddress(): AddressBar {
  return {
    hash: window.location.hash,
    clear: () => window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search),
  };
}
