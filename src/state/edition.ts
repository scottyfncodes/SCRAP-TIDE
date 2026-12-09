// The demo and the full game (the $10 pass, Phase 4).
//
// The Drift is free: its islands, wrecks, the First Voyage, the Daily Tide, the Wave Runner and the Balloon. The open
// swell beyond it (the Sunken Reach, Rig Helios, the Stormwall, the Last Summit) and the boats that cross it are the
// full game. A voyage records which it is in `SaveData.edition`; every save made before the demo existed is 'full'
// (grandfathered in the store's migration), so nobody loses water they could already sail.
//
// Buying is a hook only. `PURCHASE.unlock()` is where a real store goes (an app store's in-app purchase, a web
// checkout); this build ships a placeholder that takes no payment and can't unlock anything, except on a link with
// `?unlock=test`, which says plainly that it is a test.

export type Edition = 'demo' | 'full';

export const DEMO = {
  /** what the full game costs, shown on the unlock screen (one place to change it) */
  price: '$9.99',
  /** the free zone, by name */
  zone: 'The Drift',
};

/** What the full game adds, for the unlock screen. Every line is in the game. */
export const FULL_GAME = [
  'The Sunken Reach, Rig Helios and the raider Graveyard',
  'Three more boats: the Scrap Trimaran, the Salt Brig, the Ironwake',
  'The Stormwall, the Meridian Spire and its ending',
  'The Last Summit: the eyewall, the Iron Queen and the true ending',
  'The whole Captain’s Log and the whole Discovery Catalog',
];

export type PurchaseResult = 'purchased' | 'unavailable' | 'cancelled';

export interface PurchaseProvider {
  /** shown on the unlock screen under the button */
  readonly note: string;
  /** true when this provider never takes money (the placeholder) */
  readonly test: boolean;
  unlock(): Promise<PurchaseResult>;
}

/** A link with `?unlock=test`: the placeholder's one way through, for testing the funnel. */
export function testUnlockLink(search: string = typeof location !== 'undefined' ? location.search : ''): boolean {
  return new URLSearchParams(search).get('unlock') === 'test';
}

/** The placeholder: no payment code, nothing to buy yet. */
export const PLACEHOLDER: PurchaseProvider = {
  get test() {
    return true;
  },
  get note() {
    return testUnlockLink() ? 'TEST UNLOCK · no payment is taken' : 'The store isn’t open yet.';
  },
  async unlock() {
    return testUnlockLink() ? 'purchased' : 'unavailable';
  },
};

/** The purchase hook the game calls. Swap the provider for a real store. */
export const PURCHASE: { provider: PurchaseProvider } = { provider: PLACEHOLDER };
