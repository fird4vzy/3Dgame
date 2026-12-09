import type { EventBus } from '@core/events/EventBus';
import { t, tp } from '@engine/i18n/Localization';
import type { UIScreen } from '../UIManager';
import type { Rating } from '../../data/content';

export interface RouteReport {
  seconds: number;
  ratings: Rating[];
  shards: number;
  shardTotal: number;
  districtsLit: number;
  districtTotal: number;
  bestSeconds: number | null;
  rank: string;
  journal: number;
  journalTotal: number;
}

const RATING_COLOUR: Record<Rating, string> = {
  bright: '#ffc45c',
  warm: '#f0a52e',
  cool: '#69a5d8',
};

/**
 * The festival: what the run came to, and an invitation to stay.
 *
 * There is no lose counterpart — the game has no fail state. The ending is
 * not the end either: the fireworks go on behind this card, and whatever is
 * still blank in the journal is still out there.
 */
export class RouteReportScreen implements UIScreen {
  readonly id = 'route-report';

  constructor(
    private readonly bus: EventBus,
    private readonly report: RouteReport,
  ) {}

  render(): HTMLElement {
    const root = document.createElement('div');

    const scrim = document.createElement('div');
    scrim.className = 'lp-scrim';
    // The fireworks are the point; let them through.
    scrim.style.background = 'rgba(247,240,223,.18)';
    scrim.style.backdropFilter = 'none';
    root.appendChild(scrim);

    const panel = document.createElement('div');
    panel.className = 'lp-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', t('report.festival'));

    const title = document.createElement('h2');
    title.className = 'lp-title';
    title.textContent = t('report.festival');

    const sub = document.createElement('p');
    sub.className = 'lp-sub';
    sub.textContent = t('report.festivalSub');

    const seals = document.createElement('div');
    seals.className = 'lp-report-seals';
    for (const character of ['灯', '籠', '祭']) {
      const seal = document.createElement('span');
      seal.className = 'lp-seal lp-seal--stamped';
      seal.textContent = character;
      seals.appendChild(seal);
    }

    panel.append(title, sub, seals);
    panel.append(
      this.stat(t('report.standing'), this.report.rank),
      this.stat(t('report.routeTime'), formatTime(this.report.seconds)),
      this.stat(t('report.districtsLit'), `${this.report.districtsLit} / ${this.report.districtTotal}`),
      this.stat(t('report.journal'), `${this.report.journal} / ${this.report.journalTotal}`),
      this.stat(t('report.shards'), `${this.report.shards} / ${this.report.shardTotal}`),
    );

    if (this.report.bestSeconds !== null) {
      const delta = this.report.seconds - this.report.bestSeconds;
      panel.append(
        this.stat(
          t('report.personalBest'),
          delta < 0
            ? t('report.newBest', { time: formatTime(this.report.seconds) })
            : t('report.behindBest', { time: formatTime(this.report.bestSeconds), delta: formatTime(delta) }),
        ),
      );
    }

    panel.append(this.ratingRow());

    const left = this.report.journalTotal - this.report.journal;
    const hint = document.createElement('p');
    hint.className = 'lp-hint';
    hint.textContent = left > 0 ? tp('report.blank', left) : t('report.full');

    const actions = document.createElement('div');
    actions.className = 'lp-actions';
    actions.style.marginTop = 'var(--lp-space-4)';

    const roam = document.createElement('button');
    roam.className = 'lp-btn lp-btn--primary';
    roam.type = 'button';
    roam.textContent = t('report.keepExploring');
    roam.addEventListener('click', () => this.bus.emit('ui:requestResume'));

    actions.appendChild(roam);
    panel.append(hint, actions);

    root.appendChild(panel);
    return root;
  }

  onBack(): boolean {
    this.bus.emit('ui:requestResume');
    return true;
  }

  private stat(label: string, value: string): HTMLElement {
    const row = document.createElement('div');
    row.className = 'lp-row';

    const text = document.createElement('span');
    text.className = 'lp-label';
    text.textContent = label;

    const readout = document.createElement('span');
    readout.className = 'lp-value';
    readout.textContent = value;

    row.append(text, readout);
    return row;
  }

  private ratingRow(): HTMLElement {
    const row = document.createElement('div');
    row.className = 'lp-row';

    const text = document.createElement('span');
    text.className = 'lp-label';
    text.textContent = t('report.deliveries');

    const pips = document.createElement('div');
    pips.className = 'lp-pips';

    for (const rating of this.report.ratings) {
      const pip = document.createElement('span');
      pip.className = 'lp-pip';
      pip.title = t(`rating.${rating}`);
      pip.setAttribute('aria-label', t(`rating.${rating}`));
      pip.style.background = RATING_COLOUR[rating];
      pips.appendChild(pip);
    }

    row.append(text, pips);
    return row;
  }
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
