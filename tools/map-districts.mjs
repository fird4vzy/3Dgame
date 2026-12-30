/**
 * A map of the districts from straight above, drawn from the layout alone.
 *
 *   node tools/map-districts.mjs out.png [landing,spire,...] [metres to each side]
 *
 * Needs the dev server, not the game: it imports the planners into an empty
 * page, so it takes a second or two. What stands where, what the strings of
 * lanterns cross and what a path runs through show here at a glance and hide
 * in a screenshot (docs/38, docs/43).
 */
import { chromium } from 'playwright';

const [out = 'districts.png', ids = 'landing,bramblewood,coil,tidebreak,spire', span = '24'] = process.argv.slice(2);
const port = process.env.LUMENPOST_PORT ?? '5173';

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
await page.goto(`http://localhost:${port}/tools/icon-preview.html`);

const summary = await page.evaluate(
  async ({ ids, span }) => {
    const { planWorld } = await import('/src/game/world/layout.ts');
    const { planGarlands } = await import('/src/game/world/garlands.ts');
    const { surfacePoint } = await import('/src/game/world/placement.ts');
    const { DISTRICTS, NPCS } = await import('/src/data/content.ts');
    const layout = planWorld();
    const started = performance.now();
    const strings = planGarlands(layout);
    const took = performance.now() - started;

    document.body.replaceChildren();
    document.body.style.cssText = 'margin:0;padding:0;display:block;background:#fff';
    const canvas = document.createElement('canvas');
    canvas.width = 1500;
    canvas.height = 1000;
    document.body.append(canvas);
    const g = canvas.getContext('2d');
    g.font = '11px sans-serif';

    const list = ids.split(',');
    const cols = Math.min(3, list.length);
    const rows = Math.ceil(list.length / cols);
    const W = 1500 / cols;
    const H = 1000 / rows;
    const k = Math.min(W, H) / (2 * span);

    list.forEach((id, n) => {
      const def = DISTRICTS.find((d) => d.id === id);
      const centre = id === 'spire' ? layout.lighthouse : surfacePoint(def.centre, 0);
      const up = centre.clone().normalize();
      const north = up.clone().set(0, 1, 0).projectOnPlane(up).normalize();
      // East on the right, as a map has it.
      const east = north.clone().cross(up);
      const ox = (n % cols) * W + W / 2;
      const oy = Math.floor(n / cols) * H + H / 2;
      const at = (p) => {
        const d = p.clone().normalize();
        const away = Math.acos(Math.min(1, d.dot(up))) * 60;
        const x = d.dot(east);
        const y = d.dot(north);
        const r = Math.hypot(x, y) || 1;
        return [ox + (x / r) * away * k, oy - (y / r) * away * k, away];
      };
      const dot = (p, metres, colour, label) => {
        const [x, y, away] = at(p);
        if (away > span * 1.6) return;
        g.fillStyle = colour;
        g.beginPath();
        g.arc(x, y, Math.max(1.5, metres * k), 0, Math.PI * 2);
        g.fill();
        if (label) {
          g.fillStyle = '#000';
          g.fillText(label, x + 5, y - 5);
        }
      };
      const line = (points, metres, colour) => {
        if (at(points[0])[2] > span * 1.6) return;
        g.strokeStyle = colour;
        g.lineWidth = Math.max(1, metres * k);
        g.beginPath();
        points.forEach((p, i) => (i ? g.lineTo(...at(p).slice(0, 2)) : g.moveTo(...at(p).slice(0, 2))));
        g.stroke();
      };

      g.save();
      g.beginPath();
      g.rect(ox - W / 2, oy - H / 2, W, H);
      g.clip();
      const { approach, shrine } = layout;
      line(approach.path, 1.7, '#e6d3a8');
      line([approach.branch.from, approach.branch.to], 1.3, '#e6d3a8');
      line([shrine.path.from, shrine.path.to], 2.6, '#e6d3a8');
      for (const p of layout.wilderness.trees.flat()) dot(p, 2.6, 'rgba(90,150,80,.35)');
      for (const p of [...shrine.momiji, ...shrine.sakura]) dot(p, 2.4, 'rgba(220,110,90,.35)');
      const look = {
        landing: [2.2, 'rgba(150,110,80,.8)'],
        bramblewood: [2.6, 'rgba(110,170,90,.45)'],
        coil: [0.8, 'rgba(60,150,150,.8)'],
        tidebreak: [1, 'rgba(90,130,190,.7)'],
        spire: [1.3, 'rgba(120,120,130,.8)'],
      };
      for (const [other, district] of layout.districts) {
        district.props.forEach((p) => dot(p, ...look[other]));
        district.village.forEach((p, i) => dot(p, i % 3 === 0 ? 1.4 : 0.4, i % 3 === 0 ? 'rgba(200,140,40,.8)' : '#777'));
        district.lamps.forEach((p) => dot(p, 0.35, '#d00000'));
      }
      for (const gate of shrine.gates) dot(gate.position, 0.8, '#c0392b', 'gate');
      dot(shrine.hall.position, 2.2, 'rgba(120,60,60,.8)', 'hall');
      dot(layout.lighthouse, 1.9, '#444', 'lighthouse');
      dot(layout.keeper.position, 2.1, 'rgba(120,90,160,.8)', 'keeper');
      for (const npc of NPCS) {
        dot(npc.id === 'bea' ? approach.beaHome.position : surfacePoint(npc.at, 0), 0.5, '#0040ff', npc.id);
      }
      for (const cord of strings.cords) {
        line(cord.points, 0.05, '#ff00c8');
        for (const p of cord.lanterns) dot(p, 0.16, '#ff6a00');
      }
      for (const pole of strings.poles) dot(pole.position, 0.22, '#00a000');
      g.restore();
      g.strokeStyle = '#000';
      g.lineWidth = 1;
      g.strokeRect(ox - W / 2, oy - H / 2, W, H);
      g.fillStyle = '#000';
      g.fillText(`${id}, ${2 * span} m across`, ox - W / 2 + 6, oy - H / 2 + 14);
    });
    const lanterns = strings.cords.reduce((sum, cord) => sum + cord.lanterns.length, 0);
    return `${strings.poles.length} poles, ${strings.cords.length} cords, ${lanterns} lanterns; planned in ${took.toFixed(0)} ms`;
  },
  { ids, span: Number(span) },
);

await page.screenshot({ path: out });
console.log(summary);
await browser.close();
