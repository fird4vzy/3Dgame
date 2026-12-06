/**
 * The time of day: a small window on the sky with the sun or the moon on its
 * arc, and the hour beside it, in ten-minute steps.
 *
 * Above the minimap, where a phone has room between the book and pause
 * buttons and the dial. Drawn on a tiny canvas only when the hour it shows
 * changes — every few seconds — so it costs nothing per frame.
 */

/** What the dial needs from the world: the hour, how high the sun is, and the weather. */
export interface DayReading {
  /** 0–24. */
  hour: number;
  /** The sine of the sun's elevation: 1 overhead, 0 on the horizon, below 0 at night. */
  sunHeight: number;
  /** 0..1 overcast. */
  cloud?: number;
  /** 0..1 rain. */
  rain?: number;
}

const SIZE = 30;

/** Sky top and bottom, by the sun's height; blended between. */
const SKY: ReadonlyArray<readonly [height: number, top: string, bottom: string, ground: string]> = [
  [-0.3, '#0d1a3e', '#22386e', '#14201f'],
  [-0.1, '#2b3478', '#c98fa6', '#2a2833'],
  [0.12, '#7d6fb8', '#ffb877', '#5c5a32'],
  [0.42, '#3f8fe6', '#bfe3f8', '#4e8a3c'],
];

/** The hour as it is shown: 24-hour, ten-minute steps. */
export function clockLabel(hour: number): string {
  const tens = Math.floor((((hour % 24) + 24) % 24) * 6);
  const h = Math.floor(tens / 6);
  const m = (tens % 6) * 10;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function hex(colour: string): [number, number, number] {
  const n = parseInt(colour.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: string, b: string, t: number): string {
  const x = hex(a);
  const y = hex(b);
  const c = x.map((v, i) => Math.round(v + (y[i]! - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** The sky's three colours at a sun height. */
function skyAt(height: number): { top: string; bottom: string; ground: string } {
  const first = SKY[0]!;
  const last = SKY[SKY.length - 1]!;
  if (height <= first[0]) return { top: first[1], bottom: first[2], ground: first[3] };
  if (height >= last[0]) return { top: last[1], bottom: last[2], ground: last[3] };
  for (let i = 1; i < SKY.length; i++) {
    const hi = SKY[i]!;
    const lo = SKY[i - 1]!;
    if (height > hi[0]) continue;
    const t = (height - lo[0]) / (hi[0] - lo[0]);
    return { top: mix(lo[1], hi[1], t), bottom: mix(lo[2], hi[2], t), ground: mix(lo[3], hi[3], t) };
  }
  return { top: last[1], bottom: last[2], ground: last[3] };
}

export class DayDial {
  readonly element: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly label: HTMLElement;
  private shown = '';
  private visible = true;

  constructor(parent: HTMLElement) {
    this.element = document.createElement('div');
    this.element.className = 'lp-clock lp-chip';
    this.element.setAttribute('aria-hidden', 'true');

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'lp-clock-sky';
    this.canvas.width = SIZE * dpr;
    this.canvas.height = SIZE * dpr;
    this.ctx = this.canvas.getContext('2d');
    this.ctx?.scale(dpr, dpr);

    this.label = document.createElement('span');
    this.label.className = 'lp-clock-label';
    this.element.append(this.canvas, this.label);
    parent.appendChild(this.element);
  }

  setVisible(visible: boolean): void {
    if (this.visible === visible) return;
    this.visible = visible;
    this.element.dataset.hidden = String(!visible);
  }

  update(reading: DayReading): void {
    const label = clockLabel(reading.hour);
    // Redrawn when the hour shown changes, or the weather by a fifth.
    const key = `${label}|${Math.round((reading.cloud ?? 0) * 5)}|${Math.round((reading.rain ?? 0) * 5)}`;
    if (key === this.shown) return;
    this.shown = key;
    this.label.textContent = label;
    this.draw(reading);
  }

  private draw({ hour, sunHeight, cloud = 0, rain = 0 }: DayReading): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const c = SIZE / 2;
    const sky = skyAt(sunHeight);
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.clip();

    const gradient = ctx.createLinearGradient(0, 0, 0, SIZE);
    gradient.addColorStop(0, sky.top);
    gradient.addColorStop(0.72, sky.bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SIZE, SIZE);

    // A few stars once it is dark.
    const dark = Math.min(1, Math.max(0, (-sunHeight - 0.06) / 0.18));
    if (dark > 0) {
      ctx.fillStyle = `rgba(255,255,240,${(0.85 * dark).toFixed(2)})`;
      for (const [x, y] of [
        [7, 7],
        [15, 4],
        [23, 9],
        [11, 13],
        [21, 15],
      ] as const) {
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }

    // The sun by day, the moon by night, each on its arc over the hill;
    // behind the cloud when there is cloud.
    const horizon = SIZE * 0.7;
    ctx.globalAlpha = 1 - cloud * 0.75;
    const byDay = sunHeight > -0.05;
    const up = byDay ? (hour - 6) / 12 : ((((hour - 18.5) % 24) + 24) % 24) / 11;
    if (up >= 0 && up <= 1) {
      const angle = Math.PI * up;
      const x = c - Math.cos(angle) * (c - 5);
      const y = horizon - Math.sin(angle) * (horizon - 6);
      ctx.beginPath();
      ctx.arc(x, y, byDay ? 4.2 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = byDay ? '#fff0b0' : '#eef1ff';
      ctx.fill();
      if (!byDay) {
        // A crescent: the moon's shadow side in the sky's colour.
        ctx.beginPath();
        ctx.arc(x + 1.8, y - 0.8, 3.1, 0, Math.PI * 2);
        ctx.fillStyle = sky.top;
        ctx.fill();
      } else {
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#e08a2c';
        ctx.stroke();
      }
    }

    ctx.globalAlpha = 1;

    // Overcast: the window greys over, with a bank of cloud across the top.
    if (cloud > 0.05) {
      // As dark as the hour's sky is: grey by day, slate at night.
      const light = Math.min(1, Math.max(0.25, (sunHeight + 0.15) / 0.4));
      const grey = Math.round(70 + 90 * light);
      ctx.fillStyle = `rgba(${grey},${grey + 6},${grey + 16},${(cloud * 0.82).toFixed(2)})`;
      ctx.fillRect(0, 0, SIZE, SIZE);
      const bank = Math.round(110 + 110 * light);
      ctx.fillStyle = `rgba(${bank},${bank + 4},${bank + 10},${(cloud * 0.9).toFixed(2)})`;
      for (const [x, y, r] of [
        [8, 9, 5],
        [15, 7, 6],
        [22, 10, 5],
      ] as const) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Rain: a few slanting strokes under the cloud.
    if (rain > 0.05) {
      ctx.strokeStyle = `rgba(214,232,255,${Math.min(1, rain * 1.1).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (const [x, y] of [
        [6, 14],
        [11, 17],
        [16, 14],
        [21, 17],
        [25, 13],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(x + 1.6, y);
        ctx.lineTo(x - 1.2, y + 6);
        ctx.stroke();
      }
    }

    // The hill.
    ctx.beginPath();
    ctx.moveTo(0, SIZE);
    ctx.lineTo(0, horizon + 1);
    ctx.quadraticCurveTo(c * 0.7, horizon - 4, c, horizon);
    ctx.quadraticCurveTo(c * 1.5, horizon + 3, SIZE, horizon - 1);
    ctx.lineTo(SIZE, SIZE);
    ctx.closePath();
    ctx.fillStyle = sky.ground;
    ctx.fill();
    ctx.restore();
  }
}
