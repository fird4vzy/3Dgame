import type { DialogueNode } from './content';

/**
 * The last letter in the bag.
 *
 * All day the courier carries what other people sent each other. When the
 * lighthouse is lit there turns out to be one thing left, at the bottom of
 * her own bag, with her own name on it (docs/44).
 *
 * This is the letter the game comes with. Someone who shares the game can
 * write another and send it along in the link (`game/letter/letterLink`,
 * `tools/letter.html`); that one is shown instead of this.
 */
export interface LetterAnswer {
  /** On the button. */
  label: string;
  /** What is sent, if there is somewhere to send it. */
  message: string;
}

export interface Letter {
  /** Who it is to, as written on the envelope. */
  to: string;
  /** Its paragraphs. */
  lines: string[];
  /** Who it is from. */
  from: string;
  /** The one character on the seal. */
  seal: string;
  answers: LetterAnswer[];
  /** A Telegram name the answer goes to, or empty: then the answer stays in the game. */
  telegram: string;
  /** What the fireworks make when she answers. */
  fireworks: 'round' | 'heart';
}

export const LETTER: Letter = {
  to: 'The courier',
  lines: [
    'All day you have carried other people’s light, and not once asked whether any of it was for you.',
    'This is. We wrote it this morning, all of us, while you were still on the boat, and Odd put it at the very bottom of your bag.',
    'Stay for the festival. The lanterns are lit, the kettle is on, and there is a place for you at every door on this planet.',
  ],
  from: 'Everyone in Fennwick',
  seal: '灯',
  answers: [{ label: 'I am staying', message: '' }],
  telegram: '',
  fireworks: 'round',
};

/** Bea, at the lighthouse door, when the last parcel turns out not to be the last. */
export const LETTER_SCENE: DialogueNode[] = [
  { speaker: 'Bea', text: 'Wait. That was not the last one.' },
  { speaker: 'Bea', text: 'There is a letter at the bottom of your bag. It has been there all day. Look whose name is on it.' },
];
