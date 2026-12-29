import './ui/styles.css';
import { wordmarkSVG } from './ui/brand';
import { installCrashGuard, reportWreck } from './core/crashGuard';

installCrashGuard();

const loadTitle = document.querySelector('.load-title');
if (loadTitle) loadTitle.innerHTML = wordmarkSVG();

const fill = document.getElementById('loadFill')!;
const msg = document.getElementById('loadMsg')!;
const loading = document.getElementById('loading')!;

const progress = async (p: number, m: string) => {
  fill.style.width = `${Math.round(p * 100)}%`;
  msg.textContent = m;
  // yield so the browser can paint the progress bar between heavy steps
  await new Promise((r) => setTimeout(r, 16));
};

function fail(e: unknown) {
  reportWreck(e, 'Couldn’t set sail', 'The game hit a snag while loading. Your saved progress is safe. Reloading usually fixes it.');
}

async function boot() {
  const canvas = document.getElementById('scene') as HTMLCanvasElement;
  const gl = canvas.getContext('webgl2');
  if (!gl) {
    msg.textContent = 'SCRAP TIDE needs WebGL2. Please update your browser.';
    return;
  }
  // The engine (three.js + the game, most of the download) is its own chunk: this small entry paints the loading
  // screen and its progress bar first, and three.js sits in a vendor chunk that stays cached across game updates.
  await progress(0.02, 'Warming the valves…');
  // D10 §20 (`?dev=perf&diag=4`): meter shader compilation from before the game exists, so a cold start's cost is seen
  const boot0 = new URLSearchParams(location.search);
  const meter = boot0.get('dev')?.trim().toLowerCase() === 'perf' && boot0.get('diag') === '4' ? (await import('./game/bootMeter')).installBootMeter(gl) : undefined;
  const [{ Game }, { loadReport }, { VESSELS }] = await Promise.all([import('./game/game'), import('./world/assets'), import('./data/ship')]);
  const game = new Game(canvas, progress);
  (window as any).__game = game;
  await game.init();
  meter?.mark('init');
  (window as any).__loadReport = loadReport;
  // the cast beside whoever they replace (src/game/audition.ts): linked from nowhere, a chunk of its own
  if (boot0.has('audition')) (await import('./game/audition')).openAudition(game);
  if (game.store.dev === 'perf') {
    // the device performance baseline (src/game/perfRun.ts): starts on its own once play has begun and the cast is in
    // &diag=1: the D10 diagnostic tour (src/game/perfDiag.ts, docs/perf/D10.md) instead of the baseline tour
    // &diag=2: the D10 focused diagnostic (src/game/perfFocus.ts); its &phase=hot re-check starts on its own
    // &diag=3: the D10 B3 device A/B test of the render optimizations (src/game/perfAB.ts)
    // &diag=4: the D10 production-selection A/B/C test (perfAB.ts, §20); its &phase=cold reloads start on their own
    const qs = new URLSearchParams(location.search);
    const diag = qs.get('diag');
    const hot = diag === '2' && qs.get('phase') === 'hot';
    const cold = diag === '4' && qs.get('phase') === 'cold';
    const [{ runPerfTour }, { UPGRADES }] = await Promise.all([import('./game/perfRun'), import('./data/ship')]);
    const ready = () => game.started && !!game.captain.char;
    const run = async () => {
      const ids = UPGRADES.map((u) => u.id);
      if (diag === '1') (await import('./game/perfDiag')).runDiagTour(game, ids);
      else if (diag === '2') (await import('./game/perfFocus')).runFocusTour(game, ids, hot ? 'hot' : 'main');
      else if (diag === '3') (await import('./game/perfAB')).runABTour(game, ids);
      else if (diag === '4') (await import('./game/perfAB')).runABTour(game, ids, cold ? 'cold' : 'abc', meter);
      else runPerfTour(game, ids);
    };
    // no second tap: the title's Set Sail / Continue Voyage is pressed for you, so the re-check measures while still warm
    if (hot || cold) [...document.querySelectorAll<HTMLElement>('button.act')].find((x) => /set sail|continue voyage/i.test(x.textContent ?? ''))?.click();
    const go = () => (ready() ? void run() : setTimeout(go, 500));
    go();
    // if the press did not take (a different title screen), ask for it rather than wait silently
    if (hot || cold)
      setTimeout(() => {
        if (game.started) return;
        const note = Object.assign(document.createElement('div'), { textContent: hot ? 'STEP 2: tap Set Sail or Continue Voyage to start the re-check' : 'COLD START: tap Set Sail or Continue Voyage to continue' });
        note.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99;background:#7fd3dc;color:#10202a;font:600 14px system-ui;padding:10px 12px;border-radius:8px;pointer-events:none';
        document.body.append(note);
        const gone = () => (game.started ? note.remove() : setTimeout(gone, 300));
        gone();
      }, 4000);
  }
  if (game.store.sandbox) {
    // ?ship= preview or ?exp= experiment link: say so, so nobody mistakes it for their real save
    const { EXPERIMENTS } = await import('./state/experiments');
    const exps = game.store.experiments.map((id) => EXPERIMENTS[id].title);
    const tag = document.createElement('div');
    tag.className = 'preview-tag';
    const dev = game.store.dev === 'measure';
    tag.textContent = exps.length ? `EXPERIMENT · ${exps.join(' + ')} · NOT SAVED` : dev ? 'DEV · MEASURE · NOT SAVED' : 'PREVIEW · NOT SAVED';
    tag.title = exps.length
      ? `Phase 3 experiment preview. Nothing from this visit is saved.`
      : dev || !game.store.preview
        ? `Developer measurement visit (src/state/dev.ts). Nothing from this visit is saved.`
        : `Previewing the ${VESSELS[game.store.preview].name}. Nothing from this visit is saved.`;
    document.body.append(tag);
    document.body.classList.add('sandbox'); // the tag takes the STEER label's place under the wheel
  }
  const { renderOptPlan } = await import('./world/renderOpt');
  if (renderOptPlan().switchable && game.store.dev !== 'perf') {
    // `?opt=` (src/world/renderOpt.ts): say which rendering path this visit is on, so a side-by-side is never ambiguous;
    // on a preview visit it joins the preview tag, elsewhere it sits small in the corner
    const on = [...renderOptPlan().on];
    const label = `OPT · ${on.length === 3 ? 'ALL' : on.length ? on.join('+').toUpperCase() : 'NONE'}`;
    const preview = document.querySelector('.preview-tag');
    if (preview) preview.textContent += ` · ${label}`;
    else {
      const tag = Object.assign(document.createElement('div'), { textContent: label });
      tag.style.cssText = 'position:fixed;left:calc(env(safe-area-inset-left,0px) + 6px);bottom:calc(env(safe-area-inset-bottom,0px) + 4px);z-index:60;font:600 9px/1 system-ui;letter-spacing:.06em;color:#eee5cf;opacity:.55;pointer-events:none';
      document.body.append(tag);
    }
  }
  if (!game.store.sandbox) {
    // back from the checkout page, or a checkout left unfinished: settle the claim (src/game/purchaseFlow.ts)
    const { settleClaim } = await import('./game/purchaseFlow');
    const host = {
      get full() {
        return game.store.full;
      },
      unlock: () => {
        game.store.unlockFull('purchase');
        game.ui.celebrateUnlock();
      },
      note: (t: string) => game.ui.titleNote(t),
    };
    void settleClaim(host);
    // Safari's Back from the checkout restores this page as it was: check again then
    addEventListener('pageshow', (e) => e.persisted && void settleClaim(host));
  }
  loading.classList.add('done');
  setTimeout(() => loading.remove(), 900);
}

boot().catch(fail);

// iOS: prevent double-tap zoom & rubber-banding
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
