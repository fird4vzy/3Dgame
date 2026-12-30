import type { UIScreen } from '../UIManager';
import { t } from '@engine/i18n/Localization';
import { answerLink } from '@game/letter/letterLink';
import type { Letter, LetterAnswer } from '../../data/letter';

export interface LetterOptions {
  /** Taken out of the journal to be read again: no envelope, no ceremony. */
  again?: boolean;
  /** The label of the answer she has given already, if she has. */
  answered?: string | null;
  onOpen?(): void;
  onAnswer?(answer: LetterAnswer): void;
  /** Put away. `answered` if she answered this time. */
  onClose(answered: boolean): void;
}

function el(tag: string, className = '', text?: string): HTMLElement {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/** The bites a stamp's perforations leave along its edges, in the envelope's own paper. */
const PERFORATIONS = [
  ...Array.from({ length: 9 }, (_, i) => [2 + i * 7, 0, 2 + i * 7, 72]).flatMap(([x1, y1, x2, y2]) => [[x1, y1], [x2, y2]]),
  ...Array.from({ length: 10 }, (_, i) => [0, 4.5 + i * 7, 60, 4.5 + i * 7]).flatMap(([x1, y1, x2, y2]) => [[x1, y1], [x2, y2]]),
]
  .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1" fill="#f7f0df"/>`)
  .join('');

/** The stamp: the mountain, the sun beside it. */
const STAMP = `<svg viewBox="0 0 60 72" width="100%" height="100%" aria-hidden="true"><rect width="60" height="72" fill="#fffdf6"/>
<rect x="5" y="5" width="50" height="62" fill="#f3c9a4"/><circle cx="43" cy="22" r="7" fill="#c8402f"/>
<path d="M4 56 L25 27 L34 27 L56 56 Z" fill="#4d5f93"/><path d="M18.5 36 L25 27 L34 27 L40.5 36 L36 40 L32 35 L28.5 41 L25 36 L21 40 Z" fill="#f7f0df"/>
<path d="M4 58 Q18 52 30 58 T56 57 V67 H4 Z" fill="#7f9c74"/><path d="M0 0 H60 V72 H0 Z M5 5 V67 H55 V5 Z" fill="#fffdf6" fill-rule="evenodd"/>${PERFORATIONS}</svg>`;

/**
 * The last letter: an envelope with her name on it, and then what is inside.
 *
 * The words are drawn with `textContent` and nothing else. They may have come
 * from the address the game was opened at, and an address can say anything.
 *
 * The world goes on behind it — the lanterns, the fireworks — so the page
 * around it is dark glass rather than the interface's paper.
 */
export class LetterScreen implements UIScreen {
  readonly id = 'letter';
  private root!: HTMLElement;
  private stage!: HTMLElement;
  private sent = false;

  constructor(
    private readonly letter: Letter,
    private readonly options: LetterOptions,
  ) {}

  render(): HTMLElement {
    this.root = el('div', 'lp-letter');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', t('letter.label'));
    this.stage = el('div', 'lp-letter-stage');
    this.root.append(el('div', 'lp-letter-night'), this.stage);
    if (this.options.again) this.unfold();
    else this.sealed();
    return this.root;
  }

  /** Escape opens an envelope and puts a letter away: it never skips it. */
  onBack(): boolean {
    if (this.root.dataset.stage === 'sealed') this.unfold();
    else this.options.onClose(this.sent);
    return true;
  }

  // ── the envelope ─────────────────────────────────────────────────────────

  private sealed(): void {
    this.root.dataset.stage = 'sealed';
    const envelope = el('button', 'lp-envelope');
    (envelope as HTMLButtonElement).type = 'button';
    envelope.setAttribute('aria-label', t('letter.open'));

    const stamp = el('span', 'lp-envelope-stamp');
    stamp.innerHTML = STAMP;
    const mark = el('span', 'lp-envelope-mark');
    mark.setAttribute('aria-hidden', 'true');
    const seal = el('span', 'lp-envelope-seal', this.letter.seal);
    seal.setAttribute('aria-hidden', 'true');
    envelope.append(stamp, mark, el('span', 'lp-envelope-to', this.letter.to), seal);
    envelope.addEventListener('click', () => this.unfold());

    const open = el('span', 'lp-letter-prompt', t('letter.open'));
    this.stage.replaceChildren(envelope, open);
  }

  // ── the letter ───────────────────────────────────────────────────────────

  private unfold(): void {
    if (this.root.dataset.stage === 'open') return;
    const first = !this.options.again;
    this.root.dataset.stage = 'open';
    this.root.dataset.again = String(!first);
    this.options.onOpen?.();

    const sheet = el('article', 'lp-letter-sheet');
    const body = el('div', 'lp-letter-body');
    // Each paragraph a moment after the last, at about the pace of reading.
    let at = 0.5;
    const written = (element: HTMLElement, seconds: number): HTMLElement => {
      element.style.animationDelay = `${at.toFixed(2)}s`;
      at += seconds;
      return element;
    };
    if (this.letter.to) body.append(written(el('p', 'lp-letter-to', this.letter.to), 0.6));
    for (const line of this.letter.lines) {
      body.append(written(el('p', '', line), Math.min(2.6, 0.7 + line.length * 0.011)));
    }
    const sign = written(el('p', 'lp-letter-from'), 0.7);
    sign.append(el('span', '', this.letter.from), el('span', 'lp-seal lp-letter-seal', this.letter.seal));
    body.append(sign);

    const actions = written(el('div', 'lp-letter-actions'), 0);
    this.answers(actions);
    sheet.append(body, actions);
    this.stage.replaceChildren(sheet);
    // The keyboard and the pad start on the first answer.
    if (first) sheet.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
  }

  private answers(into: HTMLElement): void {
    const given = this.options.answered ?? null;
    into.replaceChildren();
    for (const [i, answer] of this.letter.answers.entries()) {
      const link = answerLink(this.letter, answer);
      const classes = `lp-btn${i === 0 ? ' lp-btn--primary' : ''}`;
      const button = el(link ? 'a' : 'button', classes, answer.label);
      if (given === answer.label) button.dataset.given = 'true';
      if (link) {
        const anchor = button as HTMLAnchorElement;
        anchor.href = link;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
      } else (button as HTMLButtonElement).type = 'button';
      button.addEventListener('click', () => this.answer(answer, link));
      into.append(button);
    }
    into.append(this.foldAway(t('letter.fold')));
  }

  private answer(answer: LetterAnswer, link: string | null): void {
    this.sent = true;
    this.options.onAnswer?.(answer);
    if (!link) {
      // Nowhere to send it: the answer is given by staying.
      this.options.onClose(true);
      return;
    }
    // The browser is opening Telegram; say what is waiting there, and leave a
    // way back to it in case nothing opened.
    this.root.dataset.stage = 'answered';
    const actions = this.stage.querySelector<HTMLElement>('.lp-letter-actions');
    if (!actions) return;
    const again = document.createElement('a');
    again.className = 'lp-btn lp-btn--quiet';
    again.href = link;
    again.target = '_blank';
    again.rel = 'noopener noreferrer';
    again.textContent = t('letter.again');
    const back = el('button', 'lp-btn lp-btn--primary', t('letter.back'));
    (back as HTMLButtonElement).type = 'button';
    back.addEventListener('click', () => this.options.onClose(true));
    actions.replaceChildren(el('p', 'lp-letter-note', t('letter.sent')), back, again);
    back.focus({ preventScroll: true });
  }

  private foldAway(label: string): HTMLElement {
    const wrap = el('div', 'lp-letter-fold');
    const button = el('button', 'lp-letter-quiet', label);
    (button as HTMLButtonElement).type = 'button';
    button.addEventListener('click', () => this.options.onClose(this.sent));
    wrap.append(button);
    if (!this.options.again) wrap.append(el('span', '', t('letter.kept')));
    return wrap;
  }
}
