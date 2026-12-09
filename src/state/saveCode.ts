// Save codes (the $10 pass, Phase 2): the whole voyage as one line of text a player can copy somewhere safe, and paste
// back on this or any other device.
//
//   SCRAPTIDE.1.z.<checksum>.<payload>
//
// `z`: the save JSON, deflated (CompressionStream 'deflate-raw') then base64url. `j`: the JSON, base64url only (for a
// browser without CompressionStream). The checksum (FNV-1a of the payload, base36) catches a code that was cut short or
// mistyped before anything is parsed. A decoded save is checked field by field before the store's own migration sees
// it: this is the one place outside text enters the save.

export const CODE_PREFIX = 'SCRAPTIDE';
export const CODE_FORMAT = '1';

/** FNV-1a, 32-bit, as base36. Not security: a typo and truncation check. */
export function checksum(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

function toB64url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s: string): Uint8Array {
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b + '==='.slice((b.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

const canDeflate = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

/** The save as a code. */
export async function encodeSave(data: object): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(data));
  const z = canDeflate();
  const payload = toB64url(z ? await pipe(json, new CompressionStream('deflate-raw')) : json);
  return [CODE_PREFIX, CODE_FORMAT, z ? 'z' : 'j', checksum(payload), payload].join('.');
}

export type DecodeResult = { ok: true; data: Record<string, unknown> } | { ok: false; error: string };

/** A pasted code back to a save object, or the reason it can't be. Never throws. */
export async function decodeSave(text: string): Promise<DecodeResult> {
  const code = (text || '').replace(/\s+/g, '');
  if (!code) return { ok: false, error: 'Paste a save code first.' };
  if (code.length > 2_000_000) return { ok: false, error: 'That is far too long to be a save code.' };
  const parts = code.split('.');
  if (parts[0] !== CODE_PREFIX || parts.length !== 5) return { ok: false, error: 'That isn’t a SCRAP TIDE save code. It should start with “SCRAPTIDE.”' };
  const [, fmt, kind, sum, payload] = parts;
  if (fmt !== CODE_FORMAT) return { ok: false, error: 'That code is from a newer version of the game. Update and try again.' };
  if (kind !== 'z' && kind !== 'j') return { ok: false, error: 'That code is damaged (unknown format).' };
  if (!/^[A-Za-z0-9_-]+$/.test(payload) || checksum(payload) !== sum) return { ok: false, error: 'That code is incomplete or has a typo. Copy the whole code and try again.' };
  let raw: unknown;
  try {
    let bytes = fromB64url(payload);
    if (kind === 'z') {
      if (!canDeflate()) return { ok: false, error: 'This browser can’t read compressed codes. Try a current Safari, Chrome or Firefox.' };
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    }
    raw = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { ok: false, error: 'That code is damaged and can’t be read.' };
  }
  const why = invalidSave(raw);
  if (why) return { ok: false, error: `That code doesn’t hold a valid voyage (${why}).` };
  return { ok: true, data: raw as Record<string, unknown> };
}

const isNum = (v: unknown, min = 0, max = 1e12) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isStrArr = (v: unknown) => Array.isArray(v) && v.length < 10000 && v.every((x) => typeof x === 'string' && x.length < 200);
const isStackArr = (v: unknown) =>
  Array.isArray(v) && v.length < 2000 && v.every((s) => s && typeof s === 'object' && typeof (s as { id: unknown }).id === 'string' && isNum((s as { n: unknown }).n, 0, 1e6));

/**
 * Why a decoded object can't be a save, or null. Checks the fields the game does arithmetic or lookups on; the store's
 * migration then fills anything missing and drops unknown items, vessels and upgrades as it does for any old save.
 */
export function invalidSave(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return 'not a save';
  const r = raw as Record<string, unknown>;
  if (!isNum(r.version, 1, 999)) return 'no version';
  if (!isNum(r.gold)) return 'gold';
  if (r.goal !== undefined && !isNum(r.goal, 0, 1000)) return 'Captain’s Log';
  if (r.hull !== undefined && !isNum(r.hull, 0, 1e6)) return 'hull';
  if (r.fuel !== undefined && !isNum(r.fuel, 0, 1e6)) return 'fuel';
  for (const k of ['flags', 'upgrades', 'vesselsOwned', 'firstHauls', 'crew', 'cosmetics', 'milestones', 'findsOpened', 'fragments']) if (r[k] !== undefined && !isStrArr(r[k])) return k;
  for (const k of ['cargo', 'vault']) if (r[k] !== undefined && !isStackArr(r[k])) return k;
  if (r.vessel !== undefined && typeof r.vessel !== 'string') return 'vessel';
  if (r.quest !== undefined && typeof r.quest !== 'string') return 'quest';
  if (r.discoveries !== undefined && (typeof r.discoveries !== 'object' || r.discoveries === null || Array.isArray(r.discoveries))) return 'discoveries';
  if (r.stats !== undefined && (typeof r.stats !== 'object' || r.stats === null || Object.values(r.stats).some((v) => !isNum(v, 0, 1e15)))) return 'stats';
  if (r.ship !== undefined) {
    const sh = r.ship as Record<string, unknown> | null;
    if (!sh || typeof sh !== 'object' || !isNum(sh.x, -1e5, 1e5) || !isNum(sh.z, -1e5, 1e5) || !isNum(sh.heading, -1e3, 1e3)) return 'ship';
  }
  return null;
}
