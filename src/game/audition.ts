// `?audition=1`: the people of the Drift beside whoever played the part before them, on one raft, in the game's own sea, light
// and weathering (STYLE-GUIDE §14). Its own chunk, fetched on that link alone; the voyage is not started, so nothing is saved.
import * as THREE from 'three';
import type { Game } from './game';
import { characterModel, loadCrew, model, type Character } from '../world/assets';
import { driftFile, loadDrift, STAND_IN, type DriftId } from '../world/drift';
import { heroize } from '../world/hero';
import { releaseBoat } from '../world/crewBatch';
import { Person } from '../player/person';
import './audition.css';

/** `was`: who they looked like. `now`: what makes them themselves. `see`: the link that meets them in play. */
const PARTS: { id: DriftId; name: string; was: string; now: string; see?: string }[] = [
  { id: 'bett', name: 'Bett Crick', was: 'The net-mender off the Driftholm pier', now: 'Lifejacket on, pedalling the swan herself', see: 'swan' },
  { id: 'osric', name: 'Osric Pell', was: 'The Driftholm docker', now: 'His car radio on his back, aerial up', see: 'osric' },
  { id: 'hal', name: 'Hal Dunmore', was: 'The same docker, again', now: 'A lifebuoy, in case he finds her', see: 'hal' },
  { id: 'nib', name: 'Nib', was: 'Sprat, from the pier', now: 'Armbands, wellies and a gas mask. Salutes', see: 'nib' },
  { id: 'vetch', name: 'Vetch', was: 'A Rustfang raider, unchanged', now: 'The colours torn off, one shoulder plate left', see: 'vetch' },
  { id: 'isobar', name: 'Mother Isobar', was: 'The net-mender, again', now: 'Wears the barometer. Taps it', see: 'glass' },
  { id: 'tam', name: 'Honest Tam', was: 'The Driftholm hawker', now: 'A sealed crate on his back. No looking', see: 'crates' },
  { id: 'quill', name: 'Dr Quill', was: 'The hawker, again', now: 'Rubber gloves, a fuel-hose stethoscope', see: 'clinic' },
  { id: 'brother', name: 'The raft brother', was: 'The docker, a third time', now: 'Oilskin dungarees, arms ready to argue', see: 'halves' },
  { id: 'post', name: 'The post', was: 'The hawker, a third time', now: 'Everything anybody sent you, on her back', see: 'word_kind' },
  { id: 'sal', name: 'Old Sal', was: 'Nobody. An empty stall', now: 'At her stall in Rooftop Hollow' },
  { id: 'nori', name: 'Nori Kettle', was: 'Nobody. An empty stall', now: 'Beside her, with the rope and the mallet' },
  { id: 'dace', name: 'Foreman Dace', was: 'Nobody. An empty stall', now: 'Up on a crate at Rig Helios, unimpressed' },
  { id: 'vik', name: 'Vik Ashby', was: 'Nobody. An empty stall', now: 'Proper kit: a spanner as long as his arm' },
  { id: 'butcher', name: 'The Butcher', was: 'The docker, a fourth time', now: 'The apron, and a turbine for a back plate', see: 'event=rival' },
  { id: 'bruiser', name: 'Rustfang helm', was: 'The same raider as in the bow', now: 'Tyre, plate and a no-entry sign' },
  { id: 'queen', name: 'The Iron Queen', was: 'A boat with nobody on it', now: 'The goalie’s mask, the crown of rust' },
];
const MOVES: Record<string, string> = { Interact: 'Greets', Glad: 'Helped', Sore: 'Let down', Pedal: 'Pedals', Low: 'Looks', Attack: 'Attacks', Roar: 'Roars', Taunt: 'Taunts', Hurt: 'Hit', Fall: 'Beaten' };
const HOURS: [string, number][] = [['Noon', 0.45], ['Dusk', 0.74], ['Night', 0.95]];
/** The raft's front edge (tb_outpost_kit pontoon), and how far apart they stand. */
const DECK = 0.88, EDGE = 2.9, APART = 0.76;
/** Deep water off Driftholm, with the harbour behind them. */
const SPOT = { x: 190, z: 110, yaw: 1.15 };

export async function openAudition(g: Game) {
  await loadCrew();
  document.querySelector('.title-screen')?.remove();
  const raft = new THREE.Group(), kit = model('tb_outpost_kit', 'pontoon', { shadows: true });
  if (kit) raft.add(kit);
  heroize(raft);
  g.scene.add(raft);
  const { yaw, ...spot } = SPOT, out = (d: number, x = 0) => [spot.x + Math.sin(yaw) * d + Math.cos(yaw) * x, spot.z + Math.cos(yaw) * d - Math.sin(yaw) * x] as const;
  let at = Math.max(0, PARTS.findIndex((p) => p.id === new URLSearchParams(location.search).get('audition'))), far = false, hour = 0;
  let cast: { who: Person; x: number }[] = [];

  const ui = document.createElement('section');
  ui.className = 'audition';
  ui.setAttribute('aria-label', 'The cast, before and after');
  document.body.append(ui);
  const button = (label: string, on: () => void, cls = 'btn ghost', name = label) => {
    const b = document.createElement('button');
    b.className = cls;
    b.textContent = label;
    b.setAttribute('aria-label', name);
    b.onclick = on;
    return b;
  };

  const stand = (c: Character | null, x: number) => {
    if (!c) return;
    const who = new Person(c, x + 2);
    c.root.position.set(x, DECK, EDGE);
    c.root.rotation.y = -x * 0.25;
    heroize(c.root);
    raft.add(c.root);
    cast.push({ who, x });
  };
  const show = async (i: number) => {
    at = (i + PARTS.length) % PARTS.length;
    const p = PARTS[at], old = STAND_IN[p.id];
    await loadDrift([p.id]);
    if (PARTS[at] !== p) return; // they have already moved on
    for (const { who } of cast) {
      raft.remove(who.c.root);
      releaseBoat(who.c.root);
    }
    cast = [];
    stand(old && characterModel(old), -APART);
    stand(characterModel(driftFile(p.id)), APART);
    draw();
    loadDrift([PARTS[(at + 1) % PARTS.length].id]);
  };
  const draw = () => {
    const p = PARTS[at], now = cast.find((c) => c.x > 0)?.who, row = (cls: string, ...kids: HTMLElement[]) => {
      const d = document.createElement('div');
      d.className = cls;
      d.append(...kids);
      return d;
    }, text = (cls: string, t: string, tag = 'p') => Object.assign(document.createElement(tag), { className: cls, textContent: t });
    const see = Object.assign(document.createElement('a'), { className: 'btn', textContent: p.see ? 'Meet them at sea' : 'Set sail', href: p.see ? `?ship=sloop&${p.see.includes('=') ? '' : 'meet='}${p.see}` : '?' });
    ui.replaceChildren(
      row('au-sides', row('', text('au-tag', 'Before'), text('au-line', p.was)), row('', text('au-tag', 'Now'), text('au-line', now ? p.now : 'Not aboard: OpenGame could not be reached when this was built'))),
      row('au-who', button('‹', () => show(at - 1), 'btn ghost au-turn', 'Previous'), row('', text('au-name', p.name, 'h1'), text('au-count', `${at + 1} of ${PARTS.length}`)), button('›', () => show(at + 1), 'btn ghost au-turn', 'Next')),
      row('au-row', ...Object.keys(MOVES).filter((m) => now?.has(m)).map((m) => button(MOVES[m], () => cast.forEach(({ who }) => who.act(who.has(m) ? m : 'Interact'))))),
      row('au-row', button(far ? 'Close up' : 'From the helm', () => ((far = !far), draw())), button(HOURS[(hour + 1) % 3][0], () => ((hour = (hour + 1) % 3), draw())), see)
    );
  };

  // the raft rides the sea and the view holds still on it: head height close up, or as far off as a boat you might hail
  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  g.stage = (cam, dt) => {
    const s = g.ocean.sample(spot.x, spot.z, g.renderT), tall = cam.aspect < 1, d = far ? 26 : tall ? 4.7 : 4;
    raft.position.set(spot.x, s.y * 0.5, spot.z);
    raft.rotation.set(-s.dz * 0.12, yaw, s.dx * 0.12);
    g.atmo.time = HOURS[hour][1];
    const [ex, ez] = out(EDGE + d, far ? 5 : 0), [lx, lz] = out(EDGE);
    eye.set(ex, DECK + (far ? 5.5 : 1.55), ez);
    look.set(lx, DECK + (tall ? 0.42 : 0.62) - (far ? 1.9 : 0), lz);
    cam.position.copy(eye);
    cam.lookAt(look);
    for (const { who } of cast) who.update(dt, { look: far ? null : eye, stand: true });
  };
  await show(at);
}
