// The ship's company: what the crew on deck do with themselves while the captain sails. They go about their own jobs, stop
// for a breather, brace when she starts throwing them about, watch whoever is talking, and all turn to look at a raider.
// Only behaviour: nothing here touches the save or a stat.
import * as THREE from 'three';
import type { Character } from '../world/assets';
import { Person } from '../player/person';

export interface DeckState {
  /** how hard the deck is moving, 0 calm .. 1 hang on */
  rough: number;
  /** something dangerous close by (world), or null */
  threat: THREE.Vector3 | null;
  /** the captain's eyes (world) */
  captain: THREE.Vector3;
  wind: THREE.Vector3;
  /** close enough to the captain for more than their clips to show */
  near: boolean;
  /** the Calm effects setting */
  amount: number;
}

interface Hand {
  id: string;
  p: Person;
  /** seconds until they change what they are at, and until they next glance at the captain */
  shift: number;
  glance: number;
  /** seconds left of a glance */
  eye: number;
}

/** Above this they brace, and they stand easy again below the second (so nobody flickers in a chop). */
export const BRACE_AT = 0.62;
export const EASE_AT = 0.36;

export class Company {
  hands: Hand[] = [];
  private bracing = 0;
  private speaker: Hand | null = null;
  private speech = 0;
  private at = new THREE.Vector3();
  constructor(private rnd: () => number = Math.random) {}

  /** A new deck (a rebuilt ship, a hand joined or left). */
  board(crew: ({ id: string } & Character)[]) {
    this.speaker = null;
    this.hands = crew.map((c, i) => ({ id: c.id, p: new Person(c, i * 1.7 + 0.6), shift: 5 + this.rnd() * 9 + i * 2, glance: 4 + this.rnd() * 8, eye: 0 }));
  }

  /** Someone has something to say: they talk with their hands, the rest look round. */
  speak(id: string, seconds = 3) {
    const h = this.hands.find((x) => x.id === id);
    if (!h) return;
    h.p.act('Interact');
    this.speaker = h;
    this.speech = seconds;
  }

  /** That's said. */
  hush() {
    this.speaker = null;
    this.speech = 0;
  }

  cheer() {
    // (each a beat after the last: a crew, not a chorus line)
    this.hands.forEach((h, i) => setTimeout(() => h.p.act('Cheer', 2 + (i % 2)), i * 130 + this.rnd() * 120));
  }

  update(dt: number, d: DeckState) {
    if (d.rough > BRACE_AT) this.bracing = Math.max(this.bracing, 2.2);
    else if (d.rough < EASE_AT) this.bracing = Math.max(0, this.bracing - dt);
    if (this.speech > 0 && (this.speech -= dt) <= 0) this.speaker = null;
    for (const h of this.hands) {
      h.shift -= dt;
      if (this.bracing > 0) h.p.settle('Brace', 5.5);
      else if (h.p.doing === 'Brace') {
        h.p.settle('Idle', 2.4);
        h.shift = 3 + this.rnd() * 6;
      } else if (this.speaker === h && this.speech > 5) h.p.settle('Idle', 5); // (a proper talk: down tools)
      else if (h.shift <= 0) {
        const working = h.p.doing === 'Work';
        h.p.settle(working ? 'Idle' : 'Work', 2.6);
        h.shift = working ? 14 + this.rnd() * 16 : 11 + this.rnd() * 13;
      }
      // who they look at: danger, then whoever is talking, then the captain now and then
      let look: THREE.Vector3 | null = null;
      if (d.threat) look = d.threat;
      else if (this.speaker) look = this.speaker === h ? d.captain : this.speaker.p.eyes(this.at);
      else {
        h.glance -= dt;
        if (h.glance <= 0) {
          h.glance = 11 + this.rnd() * 14;
          h.eye = 1.6 + this.rnd() * 1.6;
        }
        if (h.eye > 0) {
          h.eye -= dt;
          if (h.p.doing !== 'Work') look = d.captain;
        }
      }
      h.p.update(dt, d.near ? { look, stand: true, wind: d.wind, amount: d.amount } : null);
    }
  }
}
