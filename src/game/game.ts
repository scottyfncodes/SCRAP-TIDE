// SCRAP TIDE core: rendering loop, sailing and motoring, weather and hull, salvage, crew, raiders,
// settlements, going ashore, digging, treasure, the first voyage and the Captain's Log.
import { heroize, updateHeroLight, inkScale } from '../world/hero';
import { releaseDetached } from '../world/lifecycle';
import { gradeUniforms, groundUniforms } from '../world/materials';
import { OUTLINE } from '../world/style';
import * as THREE from 'three';
import { Store } from '../state/store';
import { UI, type GameAPI, type Action } from '../ui/ui';
import { Ocean } from '../world/ocean';
import { Sky } from '../world/sky';
import { Atmosphere } from '../world/atmosphere';
import { DrownedWorld } from '../world/drowned';
import { loadModels, loadModelFiles, modelRequested, modelFailed, loadCrew, model, loadReport, characterModel, gltfOf, CAPTAIN_FILE } from '../world/assets';
import { oceanState, crestHeight, rogue, rogueHeight } from '../world/ocean';
import { Salvage } from './salvage';
import { Raiders, ZONES as RAIDER_ZONE_LIST } from './raiders';
import { Environment } from '../world/environment';
import { heightAt, isReef, swellFactor, findShore, nearestIsland } from '../world/terrain';
import { canWalk, deckAt, groundAt, WADE_DEPTH } from '../world/decks';
import { swayUniforms } from '../world/materials';
import { Company, type DeckState } from './company';
import { pagePreviewShip, pagePreviewUpgrades, pagePreviewCast } from '../state/preview';
import { pageExperiments, pageFresh } from '../state/experiments';
import { buildShip, animateShip, sloopUpgradeFiles, gearFiles, type ShipParts, TRIMARAN_FILE, BARGE_FILE, IRONWAKE_FILE } from '../ship/shipModel';
import { Captain } from '../player/captain';
import { helmTargets, tillerAngle, newTargets } from '../player/helm';
import { audio } from '../audio/audio';
import { pack, VOICE_LINES, type VoiceId } from '../audio/pack';
import { FlipFX } from './flipfx';
import { EngineSmoke } from '../world/engineSmoke';
import { goalTarget, spares } from './goalHelp';
import { clearLanding, pitchOver } from './followCam';
import { Particles, pickupMesh, bottleMesh, chestMesh, crateFindMesh, digHole, crabMesh, plantFindMesh } from './fx';
import { ISLANDS, ISLAND_MAP, WORLD, TREASURE_MAPS, TREASURE_MAP_MAP, FRAGMENT_MAP, BEACH_POOL, DIG_POOL, REGIONS, SETTLEMENTS, SETTLEMENT_MAP, dockReach, SALVAGE_SITES, CASTAWAYS, POIS, STRUCTURES, RAIDER_ZONES, OUTPOSTS, SEA_MARKS, STORMWALL, stormwallLee, CACHE_POOL, type IslandDef, type ScriptedFind, type SettlementDef } from '../data/world';
import { item, RARITY_ORDER, LIVING_GREEN, isLiving, CATALOG_ITEMS, SUN_GOLD } from '../data/items';
import { UPGRADE_MAP, VESSELS, COSMETIC_MAP, type VesselId } from '../data/ship';
import { steerStep, STEER_SPIN_UP } from './steering';
import { RECIPE_MAP } from '../data/crafting';
import { CREW_MAP, ROLE_INFO, type CrewRole } from '../data/crew';
import { pickLine, type LineTrigger } from '../data/characters';
import { RUMOUR_MAP } from '../data/rumours';
import { A_WORD, portBeat, seaBeat, type ArcBeat, type ArcCtx } from '../data/arcs';
import { CHARACTER_MAP } from '../data/characters';
import { shelfAt, shelfPrice, tasteAt } from '../data/market';
import { CONTRACT_MAP, MAX_ACTIVE, contractReady, GARDEN_POINTS, gardenStage, freshFood, standingRank, type PortId } from '../data/contracts';
import { RENOWN, renownTitle, refitStage } from '../data/renown';
import { sideLead, type Lead } from './leads';
import { GOALS } from '../data/progress';
import { windEff, offWind, luffAmount, pointOfSail, bearAwaySide, luffLine, drawingLine, LUFF_WARN_AFTER, LUFF_WARN_COOLDOWN, NO_GO } from './pointOfSail';
import { WindStreaks } from '../world/windStreaks';
import { angleDiff, clamp, lerp, RNG, smoothstep } from '../core/noise';
import { Wrecks, type Wreck } from './wrecks';
import { SeaEvents } from './seaEvents';
import { Strangers, strangerFor } from './strangers';
import type { PortraitId } from '../ui/portraits';
import { TalkShot, solids, talkerOf, type Talker } from './talk';
import { facesOf, osricAtSinking } from '../data/strangers';
import { loadDrift } from '../world/drift';
import { Traders } from '../world/ports';
import { Vehicles } from './vehicles';
import { RaiderRun } from './raiderRun';
import { Narrator, SPEAKERS } from './narration';
import { pagePreviewVehicle } from '../state/preview';
import { dailyPlan, dayKey, scoreDaily, nextStreak, shareText, type SeaEventKind } from './daily';
import { Summit } from './summit';
import { Hunt } from './hunt';
import { Street } from '../world/street';
import { Dive } from './dive';
import { Pictures, PICTURES_SHOT, PICTURES_SHOT_S } from '../world/pictures';
import { DIVE, STREET, fromStreet, toStreet } from '../data/street';
import { SUMMIT, EYEWALL_CHART, inEye } from '../data/summit';
import { CHART_HOME, TIDEBREAKER_FOUND, endingScript, type EndingId } from '../data/endings';
import { SUMMIT_SITES, TB_PAGES } from '../data/progress';
import { HONOUR_MAP } from '../data/achievements';
import { progressJobs, claimJobs, type JobEvent } from './dockJobs';
import { completedSets, bonusText, TIER_LABEL, tierOf } from '../data/loot';
import { clockRate } from './trip';

/** The sea camera's starting pitch (radians above the boat). */
export const SEA_PITCH = 0.15;
/** How far from a beach she can lie and still land a shore party: GO ASHORE is offered inside this (it was 30). */
export const SHORE_REACH = 60;
import type { CrewId } from '../data/strangers';
import { DEMO_LOG_DONE, demoLogDone } from '../state/edition';
import { tripLength, squallLevel, squallDamage, tripLeft, tripPhase, holdValue, keepsOnSink, bestOfHold, SQUALL_WARN, type TripPhase } from './trip';
import { DEV, measuring } from '../state/dev';
import { TOLL, jawboat } from '../world/jury';
import { guardFrame } from '../core/crashGuard';
import { initRenderOpt, renderOptPlan, applyStartOpts, setOpt, optState, lightVariantMismatches, type Opt } from '../world/renderOpt';

type Mode = 'sail' | 'foot';

interface Pickup { id: string; obj: THREE.Object3D; x: number; z: number }
/** An ending's camera: a slow turn round a point. */
interface Shot { x: number; y: number; z: number; dist: number; pitch: number; yaw?: number; /** Wren may still speak over it */ talk?: boolean }
const STREET_WATER = new THREE.Color();
/** Tied up with the last chair aboard (world/firstTower.ts): the end of the pier from the water, Sprat and the row in it. */
const PIER_SHOT: Shot = { x: 2.1, y: 1.6, z: WORLD.harborDock.endZ + 1, dist: 7.8, pitch: 0.17, yaw: 0.12, talk: true }, PIER_SHOT_S = 6.8;
interface FindObj { def: ScriptedFind; isl: IslandDef; obj: THREE.Object3D; lid?: THREE.Object3D; x: number; z: number }

function weighted<T extends { w: number }>(rng: () => number, list: T[]): T {
  const total = list.reduce((a, b) => a + b.w, 0);
  let r = rng() * total;
  for (const e of list) {
    r -= e.w;
    if (r <= 0) return e;
  }
  return list[list.length - 1];
}

/** The most way she can carry and still drop a hook, a line or the anchor (m/s): over it, the tap heaves her to first. */
const HEAVE_SPEED = 3;
/** Seconds a swamped boat takes to go under before the tow (game time). */
const FOUNDER_S = 1.6;
/** Degrees the lens opens at full speed. */
const RUSH_FOV = 7;
/** The hour the sun is up over the horizon and still gold (Atmosphere.time). */
const DAWN = 0.275;
/** Radians off the bow the camera holds the Iron Queen at: beside the mast, not behind it. */
const FOE_SIDE = 0.2;
/** World size of a wake puff on a wide screen (it was 0.7, shared with every other splash). */
const WAKE_PUFF = 0.55;
/** spray is salt-scum bone like the shader's foam, never paper white */
const SPRAY = '#e6e1d3';
// on foot (world m/s, m/s²): a brisk run tops out where the procedural Run's stride and cadence put it
const FOOT_MIN = 0.7, FOOT_MAX = 5.0, FOOT_ACCEL = 9, FOOT_DECEL = 14;

const _white = new THREE.Color(1, 1, 1);
const _shade = new THREE.Color();

/** iPhone / iPad (iPadOS reports itself as a Mac, but with touch): the only screens with iOS's unpaintable strips. */
const APPLE_TOUCH = typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/** Log goals after which the game asks for a backup (the $10 pass, Phase 2), with the card's kicker. */
const BACKUP_AFTER: Record<string, string> = {
  g_trimaran: 'Your first real boat',
  g_brig: 'The Salt Barge is yours',
  g_ironwake: 'The Ironwake is yours',
  g_spire: 'The Stormwall is broken',
  g_eyewall: 'The way through is charted',
};

/** What each boat's reflection is made of (Ocean.setReflection): share of her length, height above the water, side colour. */
const MIRROR: Record<string, { len: number; height: number; tint: string }> = {
  dinghy: { len: 0.8, height: 1.9, tint: '#4d6a66' },
  sloop: { len: 0.82, height: 3.4, tint: '#c47f12' },
  brig: { len: 0.85, height: 3.2, tint: '#6b5236' },
  ironwake: { len: 0.85, height: 3.0, tint: '#565a55' },
};


export class Game implements GameAPI {
  store = new Store({ preview: pagePreviewShip(), upgrades: pagePreviewUpgrades(), experiments: pageExperiments(), fresh: pageFresh(), dev: DEV, castCrew: pagePreviewCast() });
  ui: UI;
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  sunLight: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  /** Low-light fill on the player's boat from the camera side, so hull and sail stay readable at dusk and night. */
  shipFill: THREE.PointLight;
  atmo = new Atmosphere();
  ocean!: Ocean;
  sky!: Sky;
  env!: Environment;
  drowned!: DrownedWorld;
  salvage!: Salvage;
  raiders!: Raiders;
  wrecks!: Wrecks;
  events!: SeaEvents;
  strangers!: Strangers;
  vehicles!: Vehicles;
  raiderRun!: RaiderRun;
  /** the Last Summit at sea: the eyewall's lightning and the Iron Queen (the $10 pass, Phase 1) */
  summit!: Summit;
  hunt!: Hunt;
  /** the drowned street between the pier and the Sunken Tower */
  street!: Street;
  dive!: Dive;
  /** the film from down there, on at Driftholm once it has been brought home */
  private pictures: Pictures | null = null;
  /** an ending's slow turn round a place (the $10 pass, Phase 1); null in play */
  private cine: Shot | null = null;
  /** seconds left of PIER_SHOT */
  private pierShot = 0;
  private eyewallBolt = -10;
  /** the edge of the Drift has opened the unlock screen this session (the $10 pass, Phase 4) */
  private demoEdgeShown = false;
  /** Old Wren on the radio: context and how-to-play, voiced and captioned (game/narration.ts) */
  narr = new Narrator(this);
  /** Phase 4 hook: the raider wave-runner event. */
  raiderEvent?: (a: any) => void;
  /** The last big hit was taken by the armour's once-a-trip shield. */
  shieldBlockedLast = false;
  private jumpY = 0;
  private jumpV = 0;
  /** Phase 3 sea events hook: a surfacing wreck went under before you hauled it. */
  onWreckLost?: (w: Wreck) => void;
  /** Armour plating's one big hit a trip (loop pass Phase 2). */
  shieldUsed = false;
  engineOn = false;
  private fishTimer = 0;
  private castawayObjs = new Map<string, THREE.Object3D>();
  private caches: { obj: THREE.Object3D; x: number; z: number; region: string; shallow?: boolean }[] = [];
  private cacheTimer = 0;
  private lastHullWarn = 0;
  private goalTimer = 0;
  private stormSaid = false;
  private stormWarned = false; // the lookout has called the storm ahead
  foam!: Particles;
  /** Wake puffs behind the boat: their own system so they can stay small and short-lived on narrow screens. */
  wakeFoam!: Particles;
  flip!: FlipFX;
  /** World position of the engine exhaust while motoring, for the smoke plume (null otherwise). */
  private exhaust: THREE.Vector3 | null = null;
  private engineSmoke!: EngineSmoke;
  sparkle!: Particles;
  dirt!: Particles;

  ship!: ShipParts;
  shipRoot = new THREE.Group();
  boat = { x: 0, z: 0, heading: 0, speed: 0, yawRate: 0, anchored: false, docked: true, dockedAt: 'driftholm', anchorDepth: 0, busy: false };
  captain = new Captain();
  mode: Mode = 'sail';
  foot = { x: 0, z: 0, heading: 0, landX: 0, landZ: 0, island: ISLANDS[0] as IslandDef, speed: 0, vel: 0 };

  camYaw = Math.PI;
  /** At sea the camera sits low behind the boat, so the horizon and what is on it stay clear below the HUD plates (it was
   * 0.42: the horizon ran behind the status plate, the objective and the radar). Drag to change it, as before. */
  camPitch = SEA_PITCH;
  camDist = 15;
  zoom = 1;
  /** How far the camera is lifted over heavy seas (eased: see updateCamera). */
  private seaLift = 0;
  private lastDrag = -10;
  private t = 0;
  started = false;
  get renderT() {
    return this.t;
  }
  showcase = false;

  private pickups: Pickup[] = [];
  private finds: FindObj[] = [];
  private holes: { x: number; z: number; obj: THREE.Object3D }[] = [];
  private spawnedThisTrip = new Set<string>();
  private digsThisVisit = 0;
  private digBusy = 0;
  private crabs: { obj: THREE.Object3D; vx: number; vz: number; life: number }[] = [];
  anims: ((dt: number) => boolean)[] = [];
  private msgCooldown: Record<string, number> = {};
  private barkRecent: string[] = [];
  private barkAt = -99;
  private nightSaid = false;
  private voyageTowerPassed = false;
  private side: Lead | null = null;
  private beatTimer = 3;
  private sideTimer = 0;
  private steerTime = 0;
  private shoreCache: { x: number; z: number } | null = null;
  /** Replaced ships, released after the next frame is drawn (rebuildShip). */
  private traders!: Traders;
  private retired: THREE.Object3D[] = [];
  private shoreTimer = 0;
  private islandTimer = 0;
  private saveTimer = 0;
  private currentRegion = 'harbor';
  private wpTarget: { x: number; z: number } | null = null;
  private rng = new RNG(Date.now() & 0xffff);
  private shake = 0;
  private proxTimer = 0;
  // upwind sailing (#5): presentation only, never read by the physics
  private luff = 0; // 0..1, how hard the sails are luffing this frame
  private luffTime = 0; // s the sail has luffed under sail without a break
  private luffWarned = false; // a luff warning is showing; say so once the sail fills again
  private luffTips = 0; // warnings shown this session (the first explains the WIND dial)
  private flapTimer = 0;
  private windStreaks = new WindStreaks();
  private titleYawSet = false;
  /** Hit-stop: real seconds left of a near-freeze after a big catch (loop pass Phase 1). */
  private hitStopT = 0;
  private tripSaid: TripPhase = 'calm';

  constructor(private canvas: HTMLCanvasElement, private progress: (p: number, msg: string) => Promise<void>) {
    // D10 render optimizations (src/world/renderOpt.ts): before anything compiles; a visit without `?opt=` is untouched
    initRenderOpt();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.3, 4000);
    this.scene.fog = new THREE.Fog(0x9fa89f, 150, 860);
    this.scene.background = new THREE.Color(0xadb4aa);

    this.hemi = new THREE.HemisphereLight(0xc2cac2, 0x877357, 1.45);
    this.scene.add(this.hemi);
    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const sc = this.sunLight.shadow.camera;
    sc.left = sc.bottom = -40;
    sc.right = sc.top = 40;
    sc.near = 1;
    sc.far = 220;
    this.sunLight.shadow.bias = -0.0008;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight, this.sunLight.target);
    this.shipFill = new THREE.PointLight(0xffe2c0, 0, 40, 1);
    this.scene.add(this.shipFill);

    this.ui = new UI(this);
    this.ui.onAction = (id) => this.action(id);
    this.store.on(() => {});
    audio.setVolumes(this.store.data.settings.sfx, this.store.data.settings.music);
    pack.setTape(this.store.data.settings.tape ?? 'auto');
    window.addEventListener('resize', () => this.resize());
    // iOS changes the large viewport without always firing resize (toolbars, Home Screen launch): watch the canvas too
    if ('ResizeObserver' in window) new ResizeObserver(() => this.resize()).observe(this.renderer.domElement);
    this.resize();
    this.bindCameraGestures();
  }

  async init() {
    this.atmo.time = this.store.data.timeOfDay;
    await this.progress(0.05, 'Hauling salvage out of the deep…');
    // upgrade models load lazily: only the ones this save already shows (see rebuildShip / ensureUpgradeModels)
    await loadModels((k) => void this.progress(0.05 + k * 0.3, 'Hauling salvage out of the deep…'), this.upgradeModelsNeeded());
    await this.progress(0.38, 'Flooding the world…');
    this.ocean = new Ocean(this.scene);
    this.ocean.shadowsFrom(this.sunLight);
    await this.progress(0.5, 'Raising the last high ground…');
    this.env = new Environment(this.scene);
    await this.progress(0.62, 'Drowning the cities…');
    this.drowned = new DrownedWorld(this.scene);
    this.traders = new Traders(this.scene);
    this.drowned.sea = (x, z) => this.ocean.sample(x, z, this.renderT);
    this.ocean.hazardLines(this.drowned.hazards.list, this.scene);
    // measurement hooks (scripts/jury-shots.mjs, jury-measure.mjs, jury-profile.mjs): `?dev=measure` visits only
    if (measuring()) (window as unknown as { __probe: unknown }).__probe = { THREE, assets: { characterModel, model, gltfOf }, grade: gradeUniforms, jury: { jawboat } };
    // the Rustfang Toll's two drum rafts are solid (src/world/jury.ts tollGate, rafts at local x = ±6)
    for (const sx of [-1, 1]) this.drowned.addSolidCircle(TOLL.x + sx * 6 * Math.cos(TOLL.ry), TOLL.z - sx * 6 * Math.sin(TOLL.ry), 2.4);
    await this.progress(0.74, 'Brewing storms…');
    this.sky = new Sky(this.scene, this.atmo);
    if (renderOptPlan().switchable) {
      applyStartOpts(this);
      // switching hooks for the B3 test and scripts/render-opt-check.mjs (`?opt=` visits only)
      (window as unknown as { __renderOpt: unknown }).__renderOpt = { state: optState, set: (o: Opt, on: boolean) => setOpt(this, o, on), mismatches: () => lightVariantMismatches(this.scene), THREE };
    }
    this.atmo.onThunder = (d) => setTimeout(() => audio.thunder(1 - d * 0.6), d * 1400);
    this.salvage = new Salvage(this);
    this.wrecks = new Wrecks(this);
    this.events = new SeaEvents(this);
    this.strangers = new Strangers(this);
    this.vehicles = new Vehicles(this);
    this.raiderRun = new RaiderRun(this);
    this.summit = new Summit(this);
    this.hunt = new Hunt(this);
    this.street = new Street(this.scene);
    this.dive = new Dive(this);
    this.hangPictures();
    this.onWreckLost = (w) => this.events.wreckLost(w);
    this.raiders = new Raiders(this);
    this.placeCastaways();
    this.placeSeaMarks();
    this.buildGrowth();
    this.foam = new Particles(this.scene, 500, 0.7);
    this.wakeFoam = new Particles(this.scene, 300, WAKE_PUFF);
    this.wakeFoam.fade = 1.6;
    this.flip = new FlipFX(this.scene);
    this.engineSmoke = new EngineSmoke(this.scene);
    this.scene.add(this.windStreaks.mesh);
    this.sky.onStrike = (p) => this.flip.burst('lightning', p.clone().setY(120), 70, 240, 0.9);
    this.resize();
    this.sparkle = new Particles(this.scene, 300, 0.6, true);
    this.dirt = new Particles(this.scene, 200, 0.35);
    await this.progress(0.85, 'Patching the skiff…');
    this.scene.add(this.shipRoot);
    this.rebuildShip();
    this.scene.add(this.captain.root);
    this.restoreState();
    this.placeFinds();
    await this.progress(1, 'Ready');
    loadCrew().then(() => {
      if (this.store.data.crew.length) this.rebuildShip();
      this.onCharacters();
    });
    this.renderer.compile(this.scene, this.camera);
    let last = performance.now();
    let frame = 0;
    let edgeAt = 0;
    const frameGuard = { fails: 0 };
    const loop = (now: number) => {
      if (guardFrame(() => step(now), frameGuard)) requestAnimationFrame(loop);
    };
    const step = (now: number) => {
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (this.hitStopT > 0) {
        this.hitStopT -= dt;
        dt *= 0.06;
      }
      this.update(dt);
      // behind the Maps panel the scene is only a dimmed backdrop: draw it every other frame so the map's
      // pinch and pan keep the GPU on a phone
      if (!this.ui.mapOpen || (frame++ & 1) === 0) {
        this.renderer.render(this.scene, this.camera);
        for (const o of this.retired.splice(0)) releaseDetached(o, this.scene);
        if (APPLE_TOUCH && now - edgeAt > 400) {
          edgeAt = now;
          this.matchPageEdges();
        }
      }
    };
    requestAnimationFrame(loop);
    const save = () => {
      this.persistShip();
      this.store.data.timeOfDay = this.atmo.time;
      this.store.saveNow();
    };
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && save());
    window.addEventListener('pagehide', save);
    this.ui.showTitle(this.store.isNew);
  }

  /** The scavenger cast has streamed in: the captain, the townsfolk and the raider crews come alive. */
  private onCharacters() {
    const cap = characterModel(CAPTAIN_FILE);
    if (cap) {
      this.captain.useCharacter(cap);
      heroize(cap.root, OUTLINE.captain);
      this.captain.onStep = (side, run) => this.footfall(side, run);
    }
    this.env.upgradeNpcs();
    this.raiders.onCharacters();
  }

  start() {
    this.started = true;
    this.camYaw = this.boat.heading; // play starts with the camera behind the boat, as before
    audio.unlock();
    setTimeout(() => pack.prefetch(), 4000);
    this.narr.begin(this.store.isNew);
    if (this.store.isNew) {
      this.ui.revealInfo('Driftholm · Year 61 After the Water', 'Wake up, Captain!', 'The sea took the cities, the roads and the mountains. It left you a patchwork skiff, fifteen gold and a head full of stories.<br><br>Old Wren is waiting at the end of the pier, lantern up: <i>“A bottle washed up on Turtle Atoll, the gulls say. Bring me what’s inside. Don’t read it first.” …“Read it first.”</i><br><br><b>Drag the wheel</b> at the bottom of the screen toward where you want to sail.', 'Let’s go');
      this.store.isNew = false;
      this.store.saveNow();
    } else {
      this.ui.toast('Welcome back, Captain. Your progress was restored.', { color: '#4f9a95', life: 3.5 });
      // honours arrived with this update: what an old voyage already deserves is recorded quietly, not announced
      if (!this.store.data.flags.includes('honours_seeded')) {
        this.store.checkHonours();
        this.store.data.flags.push('honours_seeded');
        this.store.commit();
      }
      // a captain who broke the Stormwall before it had an ending gets it now, once, and the road to the Summit
      // (and one who closed the game on the pier, between tying up and the last scene, gets that)
      const d = this.store.data, past = (id: string) => d.goal > GOALS.findIndex((g) => g.id === id);
      const missed = past('g_home') && !d.flags.includes('ending_home') ? 'home' : past('g_spire') && !d.flags.includes('ending_spire') ? 'spire' : null;
      if (d.quest === 'free' && missed && !this.store.sandbox) setTimeout(() => this.ending(missed, 0), 2500);
    }
    if (this.boat.docked && !pagePreviewVehicle()) setTimeout(() => this.ui.toast('Push the wheel to cast off from the pier', { life: 3.5 }), 1200);
    // ?vehicle=waverunner | balloon: start out at sea with it launched (sandboxed preview, nothing is saved)
    const pv = pagePreviewVehicle();
    if (pv && this.store.sandbox) {
      setTimeout(() => {
        Object.assign(this.boat, { x: 40, z: 112, heading: 0.6, speed: 0, yawRate: 0, docked: false, anchored: false });
        if (this.store.data.quest !== 'free') this.store.data.quest = 'free';
        this.tripStart();
        setTimeout(() => (pv === 'runner' ? this.vehicles.launchRunner() : this.vehicles.goUp()), 600);
      }, 900);
    }
  }

  /**
   * The canvas's CSS size. It fills the large viewport (behind Safari's toolbars, so no dead band at the bottom of an
   * iPhone), which can be taller than window.innerHeight; the HUD shares its top-left origin.
   */
  private viewSize() {
    const c = this.renderer.domElement;
    return { w: c.clientWidth || window.innerWidth, h: c.clientHeight || window.innerHeight };
  }

  /**
   * iOS can keep the page out of the strips above and below it (the status bar and home-indicator areas of a Home
   * Screen app, Safari's tinted bars): nothing but the page background ever paints there, however big the canvas is.
   * So that background copies the world's own top and bottom edge colours (sampled from the frame just drawn, a few
   * pixels, a couple of times a second) and the strips read as more sky and more sea instead of dead bands.
   */
  // (only on iPhone/iPad, the one place those strips exist)
  private edgeRead: { buf: WebGLBuffer; sync: WebGLSync | null; data: Uint8Array } | null = null;
  private edgeCss = '';
  /**
   * Asynchronous: the copy of six edge pixels is queued into a pixel buffer behind a fence and collected on a later
   * call once the GPU has done it, so the page never waits for the GPU (a plain readPixels blocks until every queued
   * draw has finished: ~450 ms a call on a software renderer, and a needless stall on a phone).
   */
  private matchPageEdges() {
    const gl = this.renderer.getContext();
    if (typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) return;
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    if (!W || !H) return;
    let e = this.edgeRead;
    if (!e) {
      const buf = gl.createBuffer();
      if (!buf) return;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, 24, gl.STREAM_READ);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      e = this.edgeRead = { buf, sync: null, data: new Uint8Array(24) };
    }
    if (e.sync) {
      // not done yet: look again next time rather than wait
      if (gl.clientWaitSync(e.sync, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(e.sync);
      e.sync = null;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, e.buf);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, e.data);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      this.applyPageEdges(e.data);
    }
    // queue the next copy: top row (GL rows count up from the bottom) then bottom row, three samples across each
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, e.buf);
    let o = 0;
    for (const y of [H - 2, 1]) {
      for (const fx of [0.2, 0.5, 0.8]) {
        gl.readPixels(Math.floor(W * fx), y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, o);
        o += 4;
      }
    }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    e.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }

  /** `grain`: how far the lens-grain overlay (#app::after) moves an edge toward its grey, measured against the
   *  composited screen (since the grain became dark specks only, not measurably). */
  private applyPageEdges(px: Uint8Array) {
    const avg = (from: number, grain: number) => {
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < 3; i++) {
        r += px[from + i * 4];
        g += px[from + i * 4 + 1];
        b += px[from + i * 4 + 2];
      }
      const mix = (c: number, to: number) => Math.round(c / 3 + (to - c / 3) * grain);
      return `rgb(${mix(r, 5)},${mix(g, 24)},${mix(b, 34)})`;
    };
    // neither the lens vignette (#app::after: it starts well inside the edge's middle) nor the dark-speck grain
    // measurably moves these edges (measured against the composited screen)
    const top = avg(0, 0), bottom = avg(12, 0);
    const css = `linear-gradient(${top} 50%, ${bottom} 50%) center / 100% 300% no-repeat, ${bottom}`;
    if (css === this.edgeCss) return;
    this.edgeCss = css;
    const root = document.documentElement;
    root.style.background = css;
    // the strip's own colour, faded down over the top of the screen (.edge-veil): the strip and the first rows of
    // the page are then one CSS colour, so no seam shows whatever the sky, the overlays or the colour management do
    root.style.setProperty('--edge-top', top);
  }

  private resize() {
    const { w, h } = this.viewSize();
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.baseFov = w < h ? 68 : 55;
    this.camera.fov = this.baseFov + this.rush * RUSH_FOV;
    this.camera.updateProjectionMatrix();
    // world ink: ~1.1 CSS px wide at any distance (metres of ink per metre of distance, for this screen)
    inkScale.value = (1.1 * 2 * Math.tan(THREE.MathUtils.degToRad(this.baseFov) / 2)) / Math.max(320, h);
    // points are sized against screen height, so on a tall, narrow phone the same puff covers far more of the
    // width; shrink wake puffs with the aspect ratio (desktop keeps close to the old size)
    this.ocean?.setWakeAspect(w / h);
    this.wakeFoam?.setSize(WAKE_PUFF * Math.pow(Math.min(1, Math.max(0.4, w / h)), 0.75));
  }

  private bindCameraGestures() {
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    this.canvas.addEventListener('pointerdown', (e) => {
      audio.unlock();
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.canvas.setPointerCapture(e.pointerId);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      if (pts.size === 1) {
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        this.camYaw -= dx * 0.006;
        this.camPitch = clamp(this.camPitch + dy * 0.004, 0.12, 1.2);
        this.lastDrag = this.t;
      } else if (pts.size === 2) {
        p.x = e.clientX;
        p.y = e.clientY;
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) this.zoom = clamp(this.zoom * (pinch / d), 0.55, 1.8);
        pinch = d;
        return;
      }
      p.x = e.clientX;
      p.y = e.clientY;
    });
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      pinch = 0;
    };
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
    this.canvas.addEventListener('wheel', (e) => {
      this.zoom = clamp(this.zoom * (1 + e.deltaY * 0.001), 0.55, 1.8);
    }, { passive: true });
  }

  // ───────── state ─────────
  private restoreState() {
    const s = this.store.data.ship;
    this.boat.x = s.x;
    this.boat.z = s.z;
    this.boat.heading = s.heading;
    this.boat.yawRate = 0;
    this.boat.anchored = s.anchored;
    this.boat.docked = s.docked;
    this.boat.dockedAt = s.dockedAt || 'driftholm';
    if (this.boat.docked && this.boat.dockedAt === 'driftholm') this.dockPose();
    this.camYaw = this.boat.heading;
  }

  persistShip() {
    const s = this.store.data.ship;
    s.x = this.boat.x;
    s.z = this.boat.z;
    s.heading = this.boat.heading;
    s.anchored = this.boat.anchored;
    s.docked = this.boat.docked;
    s.dockedAt = this.boat.dockedAt;
  }

  private dockPose() {
    this.boat.x = WORLD.spawn.x;
    this.boat.z = WORLD.spawn.z;
    this.boat.heading = WORLD.spawn.heading;
    this.boat.speed = 0;
    this.boat.yawRate = 0;
    this.boat.anchored = false;
    this.boat.docked = true;
    this.boat.dockedAt = 'driftholm';
  }

  rebuildShip() {
    const old = this.ship;
    if (old) this.shipRoot.remove(old.group);
    this.ship = buildShip(this.store);
    // rim light and soft form, no ink (style.ts OUTLINE: stylized, not cartoon-outlined)
    for (const c of this.ship.crew) heroize(c.root, OUTLINE.crew);
    this.company.board(this.ship.crew);
    heroize(this.ship.group, OUTLINE.hull);
    this.shipRoot.add(this.ship.group);
    // free what the old ship owned alone (D10 B1, src/world/lifecycle.ts): its own geometry, canvas textures, materials and
    // crew skeletons; cached and still-visible resources are kept. Not until the new ship has been drawn once: its
    // materials then hold the shader programs the old ones shared, so a rebuild never recompiles a shader.
    if (old) this.retired.push(old.group);
    this.ui?.setWheel(this.store.data.vessel); // the helm wheel matches the boat
    this.camDist = this.store.data.vessel === 'ironwake' ? 30 : this.store.data.vessel === 'brig' ? 27 : this.store.data.vessel === 'sloop' ? 24 : 15;
    const st = this.store.stats;
    this.store.data.hull = Math.min(this.store.data.hull, st.hullMax);
    this.store.data.fuel = Math.min(this.store.data.fuel, st.fuelCap);
    this.ensureUpgradeModels();
    this.vehicles?.ensureModels();
  }

  /**
   * Lazily loaded model files the current boat shows: the reforged Trimaran's file (her upgrades are nodes of it; the
   * older sloop's upgrade models only if her file failed and the sloop stands in), the reforged barge's and
   * Ironwake's, and the gear kit.
   */
  private upgradeModelsNeeded() {
    const v = this.store.data.vessel, owned = this.store.data.upgrades;
    const own = v === 'sloop' ? [TRIMARAN_FILE, ...(modelFailed(TRIMARAN_FILE) ? sloopUpgradeFiles(owned) : [])] : v === 'brig' ? [BARGE_FILE] : v === 'ironwake' ? [IRONWAKE_FILE] : [];
    return [...own, ...gearFiles(v, owned)];
  }

  /**
   * Fetch any upgrade model the boat now needs (an upgrade just bought, or a switch to the Trimaran). Until it
   * arrives the upgrade's code-built part is drawn, so the slot is never empty; then the ship is rebuilt with it.
   */
  private ensureUpgradeModels() {
    const need = this.upgradeModelsNeeded().filter((f) => !modelRequested(f));
    if (need.length) loadModelFiles(need).then(() => this.rebuildShip());
  }

  // ───────── GameAPI ─────────
  shipState() {
    return { x: this.boat.x, z: this.boat.z, heading: this.boat.heading };
  }
  isDocked() {
    return this.boat.docked && this.mode === 'sail';
  }
  dockedSettlement(): SettlementDef | null {
    return this.isDocked() ? SETTLEMENT_MAP[this.boat.dockedAt] ?? null : null;
  }
  setShowcase(on: boolean) {
    this.showcase = on;
  }
  setActiveMap(id: string) {
    this.store.data.activeMap = id;
    this.store.commit();
    this.ui.toast(this.store.stats.compass ? 'Your compass now points to the X' : 'Map set as your heading', { icon: 'map' });
  }
  questEvent(e: 'read_map' | 'catalog') {
    if (this.store.advanceQuest(e)) this.store.commit();
  }

  /** The whole catch in one go: everything the trader would take that nothing aboard needs (goalHelp.spares). */
  sellSpares() {
    let gold = 0, n = 0;
    for (const l of spares(this.store)) {
      gold += this.sell(l.id, l.n, true);
      n += l.n;
    }
    if (!n) return;
    audio.coins(14);
    this.ui.toast(`Sold ${n} finds for ${gold}g`, { icon: 'silver_piece', color: SUN_GOLD });
  }

  /** What the trader in this port gives for `n` of a find: Salvage Log sets add to every sale, and so does their taste. */
  salePrice(id: string, n = 1) {
    return Math.round(item(id).value * n * this.store.stats.sellMul * tasteAt(this.boat.docked ? this.boat.dockedAt : null, id));
  }

  /** One of a material off the trader's shelf, into the vault (data/market.ts). */
  buyMaterial(id: string) {
    const s = this.store, d = s.data;
    const port = this.dockedSettlement()?.id as PortId | undefined;
    if (!port) return;
    const price = shelfPrice(id, s.portDiscount(port));
    if (!shelfAt(port, d.stats.trips, d.bought).find((x) => x.id === id)?.left || d.gold < price) return audio.deny();
    if (d.bought.trip !== d.stats.trips) d.bought = { trip: d.stats.trips, n: {} };
    d.bought.n[`${port}:${id}`] = (d.bought.n[`${port}:${id}`] ?? 0) + 1;
    d.gold -= price;
    s.addTo(d.vault, id, 1);
    audio.coins(2);
    s.commit();
  }

  /** Sell from the vault first, then the hold. Returns the gold; `quiet` leaves the sound and the toast to the caller. */
  sell(id: string, n: number, quiet = false) {
    if (this.promised(id)) return 0;
    const s = this.store;
    let left = n;
    left -= s.removeFrom(s.data.vault, id, left);
    if (left > 0) left -= s.removeFrom(s.data.cargo, id, left);
    const sold = n - left;
    if (!sold) return 0;
    // if we sold the last displayed trophy, take it down
    if (s.countOwned(id) === 0) s.data.trophies = s.data.trophies.map((t) => (t === id ? null : t));
    const gold = this.salePrice(id, sold);
    s.data.gold += gold;
    s.data.stats.goldEarned += gold;
    if (!s.data.flags.includes('sold')) s.data.flags.push('sold');
    if (!quiet) {
      audio.coins(Math.min(14, 3 + sold));
      this.ui.toast(`Sold ${item(id).name}${sold > 1 ? ` ×${sold}` : ''} for ${gold}g`, { icon: id, color: SUN_GOLD });
    }
    this.haptic(15);
    s.advanceQuest('sell');
    s.commit();
    if (s.countOwned(id) === 0 && s.data.trophies.includes(id)) this.rebuildShip();
    this.checkMilestones();
    return gold;
  }

  buyUpgrade(id: string) {
    const s = this.store;
    const u = UPGRADE_MAP[id];
    if (!u || s.has(id) || (u.requires && !s.has(u.requires))) return;
    const cost = s.upgradeCost(id, this.dockedSettlement()?.id);
    if (!s.canAfford(cost)) {
      audio.deny();
      return;
    }
    s.pay(cost);
    s.data.flags = s.data.flags.filter((f) => !f.startsWith('welcome_')); // the welcome price is good for one part
    s.data.upgrades.push(id);
    s.advanceQuest('upgrade');
    s.commit();
    pack.sting('upgrade');
    this.crewCheer(900);
    if (s.hasRole('mechanic')) setTimeout(() => pack.say('juno_upgrade', 90), 1600);
    setTimeout(() => this.crewBark('upgrade', { solar: u.slot === 'power' }, { prefer: 'mechanic', cool: 20 }), 2600);
    audio.hammer();
    this.haptic(30);
    this.rebuildShip();
    this.showcase = true;
    this.sparkle.emit(new THREE.Vector3(this.boat.x, 2, this.boat.z), 50, SUN_GOLD, 4, 5, 1.4, 4, 2);
    this.ui.toast(`${u.name} installed!`, { color: '#4f9a95', life: 3 });
    const stageNow = refitStage(s.data.upgrades.length);
    if (stageNow.min === s.data.upgrades.length && stageNow.min > 0) {
      setTimeout(() => this.ui.revealInfo('Her refit', `${s.data.shipName || 'She'} is ${stageNow.name}`, `${stageNow.look} Every part you fit shows on her.`, 'Looks mean'), 1200);
    }
    if (s.data.upgrades.length === 1 && !s.data.shipName) setTimeout(() => this.nameShip(), 700);
    if (s.data.quest === 'free' && !s.data.flags.includes('voyage_finale')) setTimeout(() => this.voyageFinale(), 900);
  }

  buyVessel(id: string) {
    const s = this.store;
    const v = VESSELS[id as VesselId];
    if (!v) return;
    if (!s.data.vesselsOwned.includes(v.id)) {
      if (!s.full) return this.ui.unlockScreen('vessel'); // the boats that cross the swell are the full game
      if (!v.cost || !s.canAfford(v.cost)) {
        audio.deny();
        return;
      }
      s.pay(v.cost);
      s.data.vesselsOwned.push(v.id);
      s.data.hull = v.hull + (s.bestInSlot('hull')?.effects.hull ?? 0);
      audio.hammer();
      setTimeout(() => audio.discover(4), 500);
      setTimeout(() => pack.sting('upgrade', 0.9), 700);
      this.ui.revealInfo('New vessel commissioned', v.name, `${v.desc}<br><br>Your upgrades, paint, trophies and crew came with you.${{ ironwake: ' The Stormwall is no longer a wall.', sloop: ' The open swell is no longer a wall.' }[v.id as string] ?? ''}`, 'Hoist the sails');
    }
    s.data.vessel = v.id;
    s.commit();
    this.rebuildShip();
  }

  buyCosmetic(id: string) {
    const s = this.store;
    const c = COSMETIC_MAP[id];
    if (!c || !c.cost || s.data.cosmetics.includes(id)) return;
    if (s.data.gold < c.cost) {
      audio.deny();
      this.ui.toast(`Need ${c.cost}g`);
      return;
    }
    s.data.gold -= c.cost;
    s.data.cosmetics.push(id);
    s.data.equipped[c.slot] = id;
    audio.coins(4);
    s.commit();
    this.rebuildShip();
  }

  equip(slot: 'paint' | 'sail' | 'flag', id: string) {
    this.store.data.equipped[slot] = id;
    this.store.commit();
    audio.ui();
    this.rebuildShip();
  }

  setTrophy(slot: number, id: string | null) {
    const s = this.store;
    s.data.trophies = s.data.trophies.map((t) => (t === id ? null : t));
    s.data.trophies[slot] = id;
    s.commit();
    if (id) {
      audio.pickup();
      this.ui.toast(`${item(id).name} mounted on deck`, { icon: id });
    }
    this.rebuildShip();
  }

  jettison(id: string) {
    this.store.removeFrom(this.store.data.cargo, id, 1);
    this.store.commit();
    audio.splash();
  }

  setSail() {
    this.ui.toast('Push the wheel to cast off from the pier', { life: 3 });
  }

  resetSave() {
    this.store.reset();
    location.reload();
  }

  haptic(ms: number | number[]) {
    if (!this.store.data.settings.haptics || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try {
      navigator.vibrate(ms);
    } catch {
      /* unsupported: do nothing */
    }
  }

  /** A short near-freeze of the world on a big moment (skipped with Calm effects). */
  hitStop(ms: number) {
    if (this.store.data.settings.calm) return;
    this.hitStopT = Math.max(this.hitStopT, ms / 1000);
  }

  /** A light camera kick (0..1). */
  kick(k: number) {
    if (this.store.data.settings.calm) return;
    this.shake = Math.min(1, this.shake + k);
  }

  // ───────── trips (loop pass Phase 1, game/trip.ts) ─────────
  /** Does the squall clock run? Not on the First Voyage: that trip teaches the hold and the dock first. */
  tripClock() {
    return this.store.data.quest === 'free';
  }
  /** ...and is it running now? No squall gets into the eye of the Stormwall, and nothing drifts in there to chase. */
  tripRuns() {
    return this.tripClock() && !inEye(this.boat.x, this.boat.z);
  }
  get tripLen() {
    return tripLength(this.store.stats);
  }
  private tripStart() {
    const d = this.store.data;
    d.trip = { on: true, t: 0, hauls: 0, startGold: d.gold, marks: [] };
    this.tripSaid = 'calm';
    this.atmo.squall = 0;
    this.shieldUsed = false;
    this.wrecks?.onTripStart();
    if (this.vehicles) this.vehicles.marks = [];
    // the Daily Tide: today's fixed wrecks and events; free play: a fresh random set
    const daily = d.daily.active ? dailyPlan(d.daily.active, this.events.pool) : null;
    this.events?.onTripStart(daily?.events);
    this.strangers?.onTripStart(!!daily);
    // ?event=rogue_wave|surfacing_wreck|rival|creature|raiders (a sandboxed preview): that event, 2 s after casting off
    const ev = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('event') : null;
    if (ev === 'sunday' && this.store.sandbox) setTimeout(() => this.hunt.start(), 2000);
    else if (ev && this.store.sandbox && (this.events.pool as string[]).includes(ev)) setTimeout(() => this.events.trigger(ev as SeaEventKind), 2000);
    // ?meet=swan (likewise): run into that stranger
    const meet = typeof location !== 'undefined' ? strangerFor(new URLSearchParams(location.search).get('meet')) : null;
    if (meet && this.store.sandbox) setTimeout(() => loadDrift(facesOf(meet, d.met)).then(() => this.strangers.appear(meet)), 2000);
    if (daily) {
      d.daily.perfects = 0;
      d.daily.legendary = 0;
      const p = this.env.pierTip;
      for (const w of daily.wrecks) {
        // walk out along the bearing until the water is deep enough (the same spot for everyone: terrain is fixed)
        let dist = w.dist, x = 0, z = 0;
        for (let k = 0; k < 40; k++, dist += 12) {
          x = p.x + Math.sin(w.bearing) * dist;
          z = p.z + Math.cos(w.bearing) * dist;
          if (heightAt(x, z) < -4 && !this.drowned.colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 10)) break;
        }
        this.wrecks.spawnAt(x, z, w.tier);
      }
    }
  }

  // ───────── the Daily Tide (loop pass Phase 3, game/daily.ts) ─────────
  today() {
    return dayKey(new Date());
  }
  /** Cast off on today's Daily Tide from the dock. Free play stays open: this is just a seeded trip. */
  startDaily() {
    const d = this.store.data;
    if (!this.boat.docked) return;
    d.daily.active = this.today();
    this.ui.closePanel();
    this.boat.docked = false;
    this.tripStart();
    this.ui.stamp('DAILY TIDE', `${d.daily.active} · same sea for everyone`, SUN_GOLD);
    audio.squallWarn();
    this.store.commit();
  }
  /** A Daily Tide run ends (banked at a dock, or swamped): score it, update the streak, show the end card. */
  private endDaily(banked: number, sunk: boolean) {
    const d = this.store.data;
    const date = d.daily.active;
    if (!date) return;
    d.daily.active = null;
    const sc = scoreDaily({ banked, perfects: d.daily.perfects, events: this.events.beaten, legendary: d.daily.legendary, sunk });
    d.daily.streak = nextStreak(d.daily.last, d.daily.streak, date);
    d.daily.last = date;
    d.daily.runs++;
    const prev = d.daily.best[date] ?? 0;
    d.daily.best[date] = Math.max(prev, sc.total);
    const seen = this.events.seen as SeaEventKind[];
    const text = shareText(date, sc, d.daily.streak, seen, typeof location !== 'undefined' ? `${location.origin}/` : undefined);
    this.store.commit();
    setTimeout(() => this.ui.dailyEnd(date, sc, d.daily.streak, text, sc.total > prev && prev > 0), sunk ? 900 : 2600);
  }
  /** A small hop: riding over a wave crest (and, in Phase 4, the Wave Runner's jumps). */
  jump(k = 1) {
    this.jumpV = Math.max(this.jumpV, 5.5 * k);
    this.haptic([20, 30, 60]);
    audio.splash(true);
  }
  /** Can this boat work the water at a spot (the open swell needs the Trimaran, the Stormwall the Ironwake)? */
  crossOk(x: number, z: number) {
    const st = this.store.stats;
    if (!this.store.full && swellFactor(x, z) > 0.55) return false; // the free demo is the Drift
    if (this.atmo.wallAt(x, z) > 0.5) return st.crossStorm;
    if (swellFactor(x, z) > 0.55) return st.crossSwell;
    return true;
  }

  // ───────── dock contracts and the Salvage Log (loop pass Phase 2) ─────────
  /** Progress the dock board. Finished jobs are paid the next time you dock. */
  jobEvent(e: JobEvent) {
    const fin = progressJobs(this.store.data.jobs.board, e);
    for (const j of fin) {
      this.ui.toast(`Dock job done! ${j.reward}g waiting at the next dock`, { color: SUN_GOLD, life: 3 });
      audio.perfect();
    }
    if (fin.length) this.store.commit();
  }
  private claimDockJobs() {
    const d = this.store.data;
    const level = d.vesselsOwned.length - 1 + Math.floor(d.upgrades.length / 4);
    const st = this.store.stats;
    // nothing that needs gear she hasn't got
    const cant = [st.harpoon ? '' : 'harpoon', st.fishing || this.store.hasRole('fisher') ? '' : 'fish'].filter(Boolean);
    const r = claimJobs(d.jobs.board, d.jobs.seed, d.jobs.serial, level, cant);
    d.jobs = { ...d.jobs, board: r.board, serial: r.serial, done: d.jobs.done + r.claimed.length };
    if (!r.claimed.length) return;
    d.gold += r.paid;
    d.stats.goldEarned += r.paid;
    setTimeout(() => {
      this.ui.stamp(`+${r.paid}g`, `${r.claimed.length} dock job${r.claimed.length > 1 ? 's' : ''} paid · new jobs posted`, SUN_GOLD);
      audio.coins(10);
    }, 2300);
  }
  /** Announce Salvage Log sets completed by a new find (once each). */
  private checkSets() {
    const d = this.store.data;
    for (const set of completedSets((id) => !!d.discoveries[id])) {
      if (d.setsDone.includes(set.id)) continue;
      d.setsDone.push(set.id);
      audio.discover(4);
      this.crewCheer(400);
      this.ui.revealInfo('Salvage Log', `Set complete: ${set.name}`, `${set.blurb}<br><br><b>Permanent bonus: ${bonusText(set.bonus)}.</b>`, 'Nice');
      this.store.commit();
    }
  }
  /** Dock anywhere: the hold is banked into the vault. Returns what it was worth. */
  private bankHold(where: string) {
    const s = this.store, d = s.data;
    const value = holdValue(d.cargo);
    const items = d.cargo.map((c) => ({ id: c.id, n: c.n }));
    const n = s.unloadToVault();
    if (n) this.jobEvent({ kind: 'bank', value, items });
    this.claimDockJobs();
    this.events?.clear();
    this.vehicles?.reset();
    this.raiderRun?.clear();
    if (d.daily.active) {
      d.daily.legendary += items.filter((i) => tierOf(i.id) === 'legendary').reduce((a, b) => a + b.n, 0);
      this.endDaily(value, false);
    }
    const wasOn = d.trip.on;
    d.trip.on = false;
    d.trip.t = 0;
    this.atmo.squall = 0;
    this.tripSaid = 'calm';
    if (wasOn) d.loop.tripsBanked++;
    if (n) {
      d.loop.banked += value;
      d.loop.bestHold = Math.max(d.loop.bestHold, value);
      audio.bank(value);
      this.haptic([30, 40, 60]);
      setTimeout(() => this.ui.stamp('BANKED', `${n} item${n > 1 ? 's' : ''} · worth ${value}g · ${where}`), 500);
      this.sparkle.emit(new THREE.Vector3(this.boat.x, 2, this.boat.z), 36, SUN_GOLD, 3, 4, 1.2, 4, 1);
    }
    return { n, value };
  }
  private updateTrip(dt: number) {
    const d = this.store.data, b = this.boat;
    if (!d.trip.on || b.docked) {
      this.atmo.squall = Math.max(0, this.atmo.squall - dt * 0.5);
      return;
    }
    const L = this.tripLen;
    const runs = this.tripRuns();
    if (runs && this.mode === 'sail' && !this.ui.panelOpen && !b.busy) d.trip.t += dt * clockRate(this.atmo.night, this.store.stats.nightOk);
    const lvl = runs ? squallLevel(d.trip.t, L) : 0;
    this.atmo.squall = lvl;
    if (lvl > 0 && this.mode === 'sail') this.damage(squallDamage(lvl, d.trip.t, L) * dt, null);
    const ph = runs ? tripPhase(d.trip.t, L) : 'calm';
    if (ph !== this.tripSaid) {
      this.tripSaid = ph;
      if (ph === 'warn') {
        audio.squallWarn();
        this.haptic([40, 60, 40]);
        this.ui.toast(`Squall in ${SQUALL_WARN}s! Dock anywhere to bank your hold.`, { color: '#f0a050', life: 3.5 });
      } else if (ph === 'squall') {
        audio.squallWarn();
        audio.thunder(1);
        this.kick(0.5);
        this.haptic([80, 40, 120]);
        this.ui.stamp('SQUALL!', 'It eats your hull. Dock to save the hold.', '#ff7a5c');
      }
    }
  }
  /** Nearest dock for the trip strip: distance and a camera-relative bearing. */
  private nearestDock() {
    const b = this.boat;
    let best = { x: this.env.pierTip.x, z: this.env.pierTip.z, d: Math.hypot(b.x - this.env.pierTip.x, b.z - this.env.pierTip.z) };
    for (const st of SETTLEMENTS) {
      if (st.id === 'driftholm') continue;
      const dd = Math.hypot(b.x - st.x, b.z - st.z) - dockReach(st);
      if (dd < best.d) best = { x: st.x, z: st.z, d: Math.max(0, dd) };
    }
    const ang = Math.atan2(best.x - b.x, best.z - b.z);
    return { d: best.d, angle: -angleDiff(this.camYaw, ang) };
  }

  /**
   * A crew member says something about what just happened (src/data/characters.ts). One remark at a time: a short
   * gap between any two barks and a cooldown per trigger, so the crew comments without chattering. Returns whether
   * anyone spoke.
   */
  crewBark(trigger: LineTrigger, ctx: Record<string, boolean> = {}, opts: { prefer?: CrewRole; cool?: number; specificOnly?: boolean; force?: boolean } = {}): boolean {
    const s = this.store;
    if (!s.data.crew.length) return false;
    if (!opts.force && (this.t - this.barkAt < 7 || (this.msgCooldown[`bark_${trigger}`] ?? 0) > this.t)) return false;
    const recent = new Set(this.barkRecent);
    const aboard = s.data.crew.map((id) => CREW_MAP[id]).filter(Boolean);
    const order = [...aboard].sort(() => Math.random() - 0.5).sort((a, b) => Number(b.role === opts.prefer) - Number(a.role === opts.prefer));
    for (const c of order) {
      const text = pickLine(c.id, trigger, ctx, { recent, specificOnly: opts.specificOnly });
      if (!text) continue;
      this.barkAt = this.t;
      this.msgCooldown[`bark_${trigger}`] = this.t + (opts.cool ?? 30);
      this.barkRecent = [...this.barkRecent, text].slice(-12);
      this.ui.crewSays(c.id as CrewId, c.name.split(' ')[0], text, ROLE_INFO[c.role].color);
      this.company.speak(c.id);
      return true;
    }
    return false;
  }

  say(key: string, text: string, cool = 4, opts: { icon?: string; color?: string; life?: number } = {}) {
    if ((this.msgCooldown[key] ?? 0) > this.t) return;
    this.msgCooldown[key] = this.t + cool;
    this.ui.toast(text, opts);
  }

  // ───────── world objects ─────────
  private placeFinds() {
    for (const isl of ISLANDS) {
      for (const f of isl.finds) {
        const x = isl.x + f.x, z = isl.z + f.z;
        const y = heightAt(x, z);
        const opened = this.store.data.findsOpened.includes(f.id);
        if (f.kind === 'plant') {
          if (opened) continue; // taken aboard: it lives on your boat now
          const obj = plantFindMesh(f.plant ?? 'flora_potted');
          obj.position.set(x, y - 0.03, z);
          obj.rotation.y = Math.atan2(isl.x - x, isl.z - z);
          this.scene.add(obj);
          this.finds.push({ def: f, isl, obj, x, z });
        } else if (f.kind === 'bottle') {
          if (opened) continue;
          const obj = bottleMesh();
          obj.position.set(x, Math.max(y, 0.1), z);
          obj.rotation.y = 0.7;
          this.scene.add(obj);
          this.finds.push({ def: f, isl, obj, x, z });
        } else {
          const { root, lid } = crateFindMesh(f.kind === 'drawer' ? 'drawer' : 'crate');
          root.position.set(x, y - 0.05, z);
          root.rotation.y = Math.atan2(isl.x - x, isl.z - z) + Math.PI;
          if (opened) lid.rotation.x = -1.9;
          if (f.requiresUpgrade) {
            // a cave find sits in the dark of the mouth, facing out, and only shows once a spotlight can reach it
            root.rotation.y = Math.atan2(x - isl.x, z - isl.z) + Math.PI;
            root.userData.needs = f.requiresUpgrade;
            root.visible = opened || this.store.has(f.requiresUpgrade);
          }
          // the Tidebreaker's log pages aren't there until Wren has read the Summit chart
          if (f.showFlag) root.userData.showFlag = f.showFlag, root.visible = opened || this.store.data.flags.includes(f.showFlag);
          this.scene.add(root);
          this.finds.push({ def: f, isl, obj: root, lid, x, z });
        }
      }
    }
    // dug-up treasure sites stay dug
    for (const id of this.store.data.mapsCompleted) {
      const m = TREASURE_MAP_MAP[id];
      const isl = ISLAND_MAP[m.island];
      const x = isl.x + m.x, z = isl.z + m.z;
      const y = heightAt(x, z);
      const hole = digHole();
      hole.position.set(x, y, z);
      this.scene.add(hole);
      const c = chestMesh(m.chestTier);
      c.lid.rotation.x = -1.9;
      c.root.position.set(x + 1.2, y - 0.25, z);
      c.root.rotation.y = 0.6;
      this.scene.add(c.root);
    }
  }

  private spawnPickups(isl: IslandDef) {
    if (this.spawnedThisTrip.has(isl.id) || !isl.shells) return;
    this.spawnedThisTrip.add(isl.id);
    const pool = BEACH_POOL[isl.region];
    let placed = 0;
    for (let t = 0; t < 200 && placed < isl.shells; t++) {
      const a = this.rng.range(0, Math.PI * 2);
      const d = isl.r * this.rng.range(0.7, 1.15);
      const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
      const h = heightAt(x, z);
      if (h < 0.4 || h > 1.6) continue;
      if (this.env.colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.6)) continue;
      const id = weighted(() => this.rng.next(), pool).id;
      const obj = pickupMesh(id);
      obj.position.set(x, h, z);
      obj.rotation.y = this.rng.range(0, 6);
      this.scene.add(obj);
      this.pickups.push({ id, obj, x, z });
      placed++;
    }
  }

  private clearPickups() {
    for (const p of this.pickups) this.scene.remove(p.obj);
    this.pickups = [];
    for (const h of this.holes) this.scene.remove(h.obj);
    this.holes = [];
    this.spawnedThisTrip.clear();
  }

  /** Give items to the player. force = ignore cargo capacity (story finds / chests). */
  gain(id: string, n: number, where: string, opts: { force?: boolean; reveal?: 'card' | 'toast' | 'none' } = {}): number {
    const s = this.store;
    let got: number;
    if (opts.force) {
      s.addTo(s.data.cargo, id, n);
      got = n;
    } else got = s.addCargo(id, n);
    if (!got) return 0;
    const d = item(id);
    if (d.category !== 'resource' || !s.data.discoveries[id]) {
      const isNew = d.category !== 'resource' ? s.discover(id, where, got) : (s.discover(id, where, got), false);
      if (isNew) setTimeout(() => this.checkSets(), 1500);
      const mode = opts.reveal ?? 'toast';
      if (isNew && mode === 'card') this.ui.revealItem(id, got, true);
      else if (isNew && mode === 'toast') {
        this.ui.toast(isLiving(id) ? `Something alive: ${d.name}!` : `New discovery: ${d.name}!`, { icon: id, color: isLiving(id) ? LIVING_GREEN : SUN_GOLD, life: 3.2 });
        if (isLiving(id)) setTimeout(() => this.crewBark('green', {}, { cool: 60 }), 2200);
        if (!s.data.flags.includes('catalog_hint')) {
          // the First Voyage no longer has a "look at your Catalog" step: teach it here, once
          s.data.flags.push('catalog_hint');
          setTimeout(() => this.ui.toast('Logged in your CATALOG. Every find stays on record, even after you trade it away.', { icon: 'map', color: '#c9b48a', life: 4 }), 3600);
        }
        audio.discover(RARITY_ORDER.indexOf(d.rarity));
      } else if (mode !== 'none') {
        this.ui.toast(`+${got} ${d.name}`, { icon: id, color: '#c9b48a', life: 1.8 });
        audio.pickup();
      }
    } else {
      s.discover(id, where, got);
      if (opts.reveal !== 'none') {
        this.ui.toast(`+${got} ${d.name}`, { icon: id, color: '#c9b48a', life: 1.8 });
        audio.pickup();
      }
    }
    return got;
  }

  // ───────── the Wren's Bottle (design bible PR 2.1): the First Voyage as a story with two choices ─────────
  /** The chest is up: two letters on its lid, and (if Kai is still adrift) the first choice of the game. */
  private voyageAfterDig() {
    const s = this.store;
    this.ui.revealInfo('Scratched into the lid', 'R.F.', 'Two letters, cut deep with a knife, a long time ago. Old Wren will want to see this.', 'Take it to Wren');
    const kai = CASTAWAYS.find((c) => c.crew === 'kai');
    if (!kai || s.data.castaways.includes(kai.id)) return;
    this.ui.revealChoice('On the radar', 'A raft, north of here', 'A ragged flag and someone waving both arms. It’s a detour on the way home, and the sea won’t wait for them forever. Probably.', [
      { label: 'Go to the raft', sub: 'A minute out of your way', pick: () => { s.data.flags.push('voyage_kai'); s.commit(); } },
      { label: 'Later', sub: 'Home first. The Captain’s Log will remember', pick: () => {} },
    ]);
  }

  /** Home from the first voyage: Marlo offers one starter part at a welcome price, your pick. */
  private voyageStarterOffer() {
    const s = this.store;
    if (s.data.quest !== 'upgrade' || s.data.flags.includes('starter_offer')) return;
    s.data.flags.push('starter_offer');
    const pick = (id: string) => () => {
      s.data.flags.push(`welcome_${id}`);
      s.commit();
      this.ui.toast(`Marlo will fit the ${UPGRADE_MAP[id].name} at half the gold. Sell to Pip, then see him.`, { color: SUN_GOLD, life: 4 });
    };
    const opt = (id: string, sub: string) => ({ label: `${UPGRADE_MAP[id].name} · ${Math.ceil(UPGRADE_MAP[id].cost.gold / 2)}g`, sub, pick: pick(id) });
    this.ui.revealChoice('Marlo Keelhart · Shipwright', 'One part, at a welcome price', '“Came back in one piece. That earns you a discount on one thing. One. Choose.”', [
      opt('sail_canvas', 'Faster everywhere: more sea for your time'),
      opt('rudder_ash', 'Turns sharp: easier to work wrecks and reefs'),
      opt('cargo_crate', '+4 cargo: more salvage per trip home'),
    ], this.person('marlo'));
  }

  /** The voyage is done: Wren reads the letters, pays for the lid, and the Log opens on two roads. `delay` ms before her card. */
  private voyageFinale(delay = 0) {
    const s = this.store;
    if (s.data.flags.includes('voyage_finale')) return;
    s.data.flags.push('voyage_finale');
    if (RUMOUR_MAP.r_wren && !s.data.pinned.includes('r_wren')) s.data.pinned = ['r_wren', ...s.data.pinned];
    // the first page of the Log was done on the voyage: she settles it now, not on a card of its own
    const paid = GOALS[s.data.goal]?.id === 'g_salvage' && s.data.hauls > 0 ? s.completeGoal('g_salvage') : 0;
    this.beatTimer = this.t + 8; // hers first; anybody else with something to say can wait
    s.commit();
    setTimeout(() => this.ui.revealInfo('Old Wren · Driftholm', '“R.F. Redfinch.”', `“So he did come this way.” She turns the lid in her hands for a long time. “He had a trawler once. The Wren. She went down inside the reef ring north of here.”${paid ? ` She pays you <b>${paid} gold</b> for the lid, and won’t say why.` : ''}<br><br>Your <b>Captain’s Log</b> now shows two roads: the main goal, and a side lead (the wreck of the Wren). Tap the side lead to follow it. Every part you fit shows on your boat.`, 'Fair winds', false, 'wren', this.person('wren')), delay);
  }

  // ───────── contracts, standing and the Green Choice (design bible PR 2.2) ─────────
  acceptContract(id: string) {
    const s = this.store.data;
    const c = CONTRACT_MAP[id];
    if (!c || s.contracts.done.includes(id) || s.contracts.active.some((a) => a.id === id)) return;
    if (s.contracts.active.length >= MAX_ACTIVE) return this.ui.toast(`You can carry ${MAX_ACTIVE} jobs at once. Finish one first.`, { color: '#ff6b4a' });
    s.contracts.active.push({ id, at: this.store.seaNow(), base: s.raidersRepelled });
    audio.ui();
    this.ui.toast(`Job taken: ${c.title}`, { color: SUN_GOLD, life: 2.5 });
    this.updateSide(true);
    this.store.commit();
  }

  /** Hand in a finished job where it was posted: goods change hands, gold and standing come back. */
  completeContract(id: string) {
    const st = this.store;
    const s = st.data;
    const c = CONTRACT_MAP[id];
    const a = s.contracts.active.find((x) => x.id === id);
    const sett = this.dockedSettlement();
    if (!c || !a || sett?.id !== c.port || !contractReady(c, a, s, st)) return;
    if (c.kind === 'deliver') st.consume(c.need.item!, c.need.n ?? 1);
    s.contracts.active = s.contracts.active.filter((x) => x.id !== id);
    s.contracts.done.push(id);
    const r = c.reward;
    if (r.gold) {
      s.gold += r.gold;
      s.stats.goldEarned += r.gold;
    }
    for (const m of r.mats ?? []) st.addTo(s.vault, m.id, m.n);
    if (r.cosmetic && !s.cosmetics.includes(r.cosmetic)) s.cosmetics.push(r.cosmetic);
    this.addStanding(c.port, r.standing);
    if (r.growth && !s.flags.includes(`growth_${r.growth}`)) s.flags.push(`growth_${r.growth}`);
    audio.coins(8);
    pack.sting('discovery', 0.6);
    this.crewCheer(300);
    const got = [r.gold ? `${r.gold} gold` : '', ...(r.mats ?? []).map((m) => `${m.n} ${item(m.id).name}`), r.cosmetic ? COSMETIC_MAP[r.cosmetic].name : ''].filter(Boolean).join(' · ');
    this.ui.revealInfo(`Job done · ${SETTLEMENT_MAP[c.port].name}`, c.title, `${got ? `<b>${got}</b><br>` : ''}${r.growth ? 'Something new is going up in port. Look for it on your way out.<br>' : ''}Standing here: <b>${standingRank(s.standing[c.port] ?? 0).name}</b>.`, 'Good work');
    this.buildGrowth();
    st.commit();
    this.checkMilestones();
  }

  addStanding(port: PortId, n: number) {
    const s = this.store.data;
    const before = standingRank(s.standing[port] ?? 0);
    s.standing[port] = (s.standing[port] ?? 0) + n;
    const after = standingRank(s.standing[port]!);
    if (after.name !== before.name) setTimeout(() => this.ui.revealInfo(`Standing · ${SETTLEMENT_MAP[port].name}`, `You are ${after.name}`, after.perk || 'People here know your boat.', 'Earned'), 600);
  }

  /** The Green Choice: plant something alive in a port garden instead of selling it. */
  plantGreen(id: string) {
    const st = this.store;
    const s = st.data;
    const sett = this.dockedSettlement();
    const port = sett?.id as PortId | undefined;
    if (!port || (port !== 'driftholm' && port !== 'hollow') || !isLiving(id) || this.promised(id) || !st.consume(id, 1)) return;
    const pts = GARDEN_POINTS[item(id).rarity];
    const stage0 = gardenStage(s.garden[port] ?? 0);
    s.garden[port] = (s.garden[port] ?? 0) + pts;
    this.addStanding(port, Math.max(1, Math.round(pts / 2)));
    const stage1 = gardenStage(s.garden[port]!);
    if (s.trophies.includes(id) && st.countOwned(id) === 0) s.trophies = s.trophies.map((t) => (t === id ? null : t));
    audio.discover(3);
    this.crewCheer(300);
    if (stage1 > stage0) {
      this.ui.revealInfo(port === 'hollow' ? 'The Roof Garden' : 'The Pier Garden', `It’s growing (${stage1}/3)`, `Green, where there was none. People stop to look at it.<br><br><b>Fresh food:</b> your crew catch and repair ${Math.round((freshFood(s) - 1) * 100)}% better at sea.`, 'Keep it alive');
      this.buildGrowth();
    } else this.ui.toast(`Planted: ${item(id).name}. The garden takes it.`, { color: LIVING_GREEN, life: 3 });
    st.commit();
    this.rebuildShip();
  }

  /** Things that grow in port because of you: the gardens, Nori's deck, Dace's second flare. Rebuilt on change. */
  private growth: THREE.Object3D[] = [];
  buildGrowth() {
    for (const o of this.growth) this.scene.remove(o);
    this.growth = [];
    const s = this.store.data;
    const add = (o: THREE.Object3D | null) => {
      if (!o) return;
      this.scene.add(o);
      this.growth.push(o);
    };
    const kit = (file: string, node: string, x: number, y: number, z: number, ry = 0, sc = 1) => {
      const o = model(file, node, { shadows: true });
      if (o) {
        o.position.set(x, y, z);
        o.rotation.y = ry;
        o.scale.setScalar(sc);
      }
      return o;
    };
    const planters = (x: number, y: number, z: number, ry: number, stage: number) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = ry;
      g.scale.setScalar(1.5); // big enough to read from the water: the point is that people can see it
      const box = (bx: number, bz: number) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.9), new THREE.MeshToonMaterial({ color: 0x6b4a33 }));
        m.position.set(bx, 0.25, bz);
        g.add(m);
        const soil = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.75), new THREE.MeshToonMaterial({ color: 0x3a2a1c }));
        soil.position.set(bx, 0.5, bz);
        g.add(soil);
      };
      const plant = (node: string, px: number, pz: number, sc: number) => {
        const p = model('tb_flora_kit', node, { shadows: true });
        if (!p) return;
        p.position.set(px, 0.5, pz);
        p.scale.setScalar(sc);
        g.add(p);
      };
      box(-1, 0); box(1, 0);
      if (stage >= 1) { plant('flora_seedling', -1.3, 0, 1.3); plant('flora_moss', -0.6, 0.1, 1.2); plant('flora_seedling', 0.8, -0.1, 1.2); }
      if (stage >= 2) { box(-1, 1.3); box(1, 1.3); plant('flora_potted', -1, 1.3, 1.3); plant('flora_flowering', 1, 1.3, 1.3); plant('flora_fruit', 1.4, 0.1, 1.2); }
      if (stage >= 3) { box(0, -1.3); plant('flora_sapling', 0, -1.3, 1.6); }
      return g;
    };
    // Driftholm: a planter raft off the pier
    const dh = gardenStage(s.garden.driftholm ?? 0);
    if (dh > 0) {
      add(kit('tb_outpost_kit', 'pontoon', 14, 0, 182, 0.2, 1.1));
      add(planters(14, 0.9, 182, 0.2, dh));
    }
    // Rooftop Hollow: up among the forty, on the roof
    const ho = gardenStage(s.garden.hollow ?? 0);
    if (ho > 0) add(planters(-238.5, this.drowned.hollowTop - 0.75, -73, 0.5, ho));
    // Nori's new raft deck, lashed beside the Hollow's dock
    if (s.flags.includes('growth_hollow_deck')) {
      add(kit('tb_outpost_kit', 'pontoon', -246, 0, -38, 0.5, 1.2));
      add(kit('tb_outpost_kit', 'net_tower', -246, 0.6, -38, 0.5, 0.9));
    }
    // the tree off the Last Summit, on top of the water tank: the first thing you see of Driftholm from the sea
    if (s.flags.includes('summit_tree')) {
      const t = this.env.tankTop;
      add(kit('tb_flora_kit', 'flora_sapling', t.x, t.y, t.z, 0.6, 2.2));
      add(kit('tb_flora_kit', 'flora_moss', t.x + 0.9, t.y, t.z + 0.4, 0, 2));
    }
    // Pip's museum: a stall on its own pontoon by the pier, full of the things the sea gave back
    if (s.flags.includes('growth_museum')) {
      add(kit('tb_outpost_kit', 'pontoon', -16, 0, 179, -0.3, 1.1));
      add(kit('tb_outpost_kit', 'market_stall', -16, 0.9, 179, -0.3 + Math.PI, 1));
    }
    // Dace's second flare: a burning stack on a pontoon off the rig
    if (s.flags.includes('growth_helios_flare')) {
      add(kit('tb_outpost_kit', 'pontoon', -566, 0, 196, 0.6, 1.2));
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 11, 8), new THREE.MeshToonMaterial({ color: 0x5c5a54 }));
      stack.position.set(-566, 6, 196);
      add(stack);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 8), new THREE.MeshBasicMaterial({ color: 0xffa23a }));
      flame.position.set(-566, 13, 196);
      add(flame);
      this.drowned.animators.push((t) => flame.scale.set(1 + Math.sin(t * 9) * 0.12, 1 + Math.sin(t * 6.3) * 0.2, 1 + Math.cos(t * 8) * 0.12));
    }
  }

  // ───────── character arcs (design bible PR 2.3) ─────────
  private arcCtx(): ArcCtx {
    const st = this.store, d = st.data;
    return {
      aboard: (id) => d.crew.includes(id),
      port: this.boat.docked ? this.boat.dockedAt : null,
      flags: d.flags,
      has: (u) => st.has(u),
      owns: (v) => d.vesselsOwned.includes(v as VesselId),
      regions: d.regionsSeen,
      done: d.contracts.done,
      discoveries: st.discoveryCount,
      standing: d.standing,
      items: (id) => st.countOwned(id),
      mapsDone: d.mapsCompleted,
      met: d.met,
    };
  }
  /** Which of the crew is waiting for a quiet minute with you, and who has already said so. */
  private word: ArcBeat | null = null;
  private asked = new Set<string>();
  /** Nobody starts a story with a wave over the rail, a raider astern or somebody else waiting to be hailed. */
  /** Over Harbour Street, or down in it: what Wren may say about it. */
  private overStreet(): 'over' | 'down' | null {
    if (this.dive.on) return 'down';
    if (this.mode !== 'sail' || this.boat.docked) return null;
    const { u, v } = toStreet(this.boat.x, this.boat.z);
    return u > 2 && u < STREET.len - 4 && Math.abs(v) < 11 ? 'over' : null;
  }
  private quiet() {
    return !this.hunt.on && this.quietSea();
  }
  quietSea(heaving = false) {
    const b = this.boat;
    return this.mode === 'sail' && !b.docked && !b.busy && !this.swamping && (heaving || !this.heaveFor) && !this.ui.modalOpen && !this.vehicles.active && !this.summit.queen
      && !this.raiders.danger && !this.raiderRun.active && !this.events.active.length && !(this.strangers.now && !this.strangers.now.done)
      && (!this.tripRuns() || tripPhase(this.store.data.trip.t, this.tripLen) === 'calm');
  }
  private checkBeats() {
    const d = this.store.data;
    this.word = d.quest === 'free' && this.quiet() ? seaBeat(d.beats, this.arcCtx(), this.boat.x, this.boat.z) : null;
    const w = this.word;
    if (!w || this.asked.has(w.id)) return;
    this.asked.add(w.id);
    const c = CREW_MAP[w.who];
    this.ui.crewSays(c.id as CrewId, c.name.split(' ')[0], A_WORD[c.id], ROLE_INFO[c.role].color);
    this.company.speak(c.id);
  }

  /** What there is to hear at this trader's counter, and from whom (the harbour's list says so). */
  wordAt(npc: string): string | null {
    if (this.store.data.quest !== 'free') return null;
    const b = portBeat(this.store.data.beats, this.arcCtx(), npc);
    return b && `${b.who === npc ? 'Wants' : `${CHARACTER_MAP[b.who].name.split(' ')[0]} wants`} a word`;
  }
  /** Hear it. */
  hearAt(npc: string) {
    const b = portBeat(this.store.data.beats, this.arcCtx(), npc);
    if (b) this.playBeat(b);
  }

  private playBeat(b: ArcBeat) {
    const st = this.store;
    const d = st.data;
    d.beats.push(b.id);
    this.word = null;
    this.beatTimer = this.t + 150; // one story at a time: let that one settle
    st.commit();
    const who = CHARACTER_MAP[b.who], seen = this.person(b.see ?? b.who);
    const kicker = `${who?.name ?? b.who} · ${who?.role ?? ''}`;
    switch (b.effect) {
      case 'cache_going_under':
        this.gain('clay_whistle', 1, 'Going Under', { force: true, reveal: 'none' });
        this.gain('rope', 3, 'Going Under', { force: true, reveal: 'none' });
        break;
      case 'mara_survey':
        this.gain('polaroid', 1, 'Old Meridian', { force: true, reveal: 'none' });
        break;
      case 'juno_plate':
        if (!d.flags.includes('juno_plate')) d.flags.push('juno_plate');
        break;
      case 'tidebreaker_colours':
        if (!d.cosmetics.includes('flag_tidebreaker')) d.cosmetics.push('flag_tidebreaker');
        break;
      case 'hold_way':
        if (!d.flags.includes('hold_way')) d.flags.push('hold_way');
        break;
      case 'museum':
        if (!d.flags.includes('growth_museum')) d.flags.push('growth_museum');
        this.buildGrowth();
        break;
    }
    if (b.effect === 'ledger_choice') {
      this.ui.revealInfo(kicker, b.title, b.text, 'Put it on the table', false, 'dace', seen);
      this.ui.revealChoice('Foreman Dace · Rig Trader', '“Rig rules.”', 'Dace looks at the ledger for a long time. “Fifteen years. They’d have burned the rig without it. You going to tell everyone, or are we going to come to an arrangement?”', [
        { label: 'Read it out on the flare deck', sub: 'Helios stops paying. The rig arms itself and Rustfang pulls out of Old Meridian. Prices here go up 10%.', pick: () => {
          d.flags.push('ledger_confront');
          st.consume('dace_ledger', 1);
          st.commit();
          this.ui.toast('The rig goes quiet, then loud. By dusk the Meridian skiffs are gone.', { color: SUN_GOLD, life: 4.5 });
        } },
        { label: 'Hand it back', sub: 'Dace owes you for life: 15% off everything at Rig Helios, and his trust.', pick: () => {
          d.flags.push('ledger_secret');
          st.consume('dace_ledger', 1);
          d.standing.helios = (d.standing.helios ?? 0) + 3;
          st.commit();
          this.ui.toast('Dace pockets the ledger. “Rustfang excepted,” he says, and almost smiles.', { color: SUN_GOLD, life: 4.5 });
        } },
      ], this.person('dace'));
    } else if (b.effect === 'vik_choice') {
      this.ui.revealInfo(kicker, b.title, b.text, 'Find Vik', false, 'juno', seen);
      // the first choice an NPC asks of you: price, or principle
      this.ui.revealChoice('Vik Ashby · Rig Mechanic', '“It was drifting.”', '“It was drifting. It was. I told myself it was.” Vik can’t look at Juno. “Take the diesels at cost. Least I can do.” Juno says nothing at all.', [
        { label: 'Take them at cost', sub: 'Twin Diesel Drive for half the gold. Juno never mentions it again.', pick: () => {
          d.flags.push('twin_at_cost');
          d.standing.helios = (d.standing.helios ?? 0) + 2;
          st.commit();
          this.ui.toast('Juno: “Fine. They’re still Dad’s.”', { color: ROLE_INFO.mechanic.color, life: 4 });
        } },
        { label: 'Let Juno build her own', sub: 'She can fit a twin diesel at Driftholm, and her engines drink less.', pick: () => {
          d.flags.push('juno_diesel');
          st.commit();
          this.ui.toast('Juno: “Keep them, Vik. I’ll build better.” She means it.', { color: ROLE_INFO.mechanic.color, life: 4 });
        } },
      ], this.person('vik'));
    } else this.ui.revealInfo(kicker, b.title, b.text, 'Go on', false, (b.see ?? b.who) as PortraitId, seen);
  }

  /** Name (or rename) the boat: painted on her stern, and people call her by it. */
  nameShip() {
    const s = this.store;
    this.ui.promptShipName(s.data.shipName, (name) => {
      s.data.shipName = name;
      s.data.sunday.bare = false;
      s.commit();
      this.rebuildShip();
      this.crewCheer(200);
      this.ui.toast(`The ${name}. It suits her.`, { color: SUN_GOLD, life: 3 });
      if (this.ui.panelOpen) this.ui.openPanel('ship');
    });
  }

  checkMilestones() {
    // renown: what the Drift calls you, announced once per title
    const d = this.store.data;
    const title = renownTitle(d);
    if (RENOWN.findIndex((r) => r.id === title.id) > RENOWN.findIndex((r) => r.id === d.renown)) {
      d.renown = title.id;
      this.store.commit();
      this.crewCheer(600);
      this.ui.earned('The Drift talks', `They call you ${title.title}`);
    }
    const done = this.store.checkMilestones();
    for (const m of done) {
      const reward = [m.reward.gold ? `${m.reward.gold} gold` : '', m.reward.cosmetic ? `${COSMETIC_MAP[m.reward.cosmetic].name} (${COSMETIC_MAP[m.reward.cosmetic].slot})` : ''].filter(Boolean).join(' + ');
      this.ui.earned('Milestone', m.name, reward);
    }
    if (done.length) this.store.commit();
    // honours from the Salvage Log: a short gold toast each (the Salvage Log's Honours tab has the full list)
    const hon = this.store.checkHonours();
    for (const id of hon) this.ui.earned('Honour earned', HONOUR_MAP[id].name);
    if (hon.length) this.store.commit();
  }

  // ───────── actions ─────────
  private action(id: string) {
    // tapped with way on: she heaves to by herself and then does it (updateHeave), rather than telling the player off
    if (this.mode === 'sail' && this.boat.speed > HEAVE_SPEED && !this.boat.docked && /^(salvage$|anchor$|rescue:|mark:|hail$|dive$)/.test(id)) {
      if (this.heaveFor !== id) audio.sailFlap(0.9);
      this.heaveFor = id;
      this.haptic(15);
      return;
    }
    switch (id) {
      case 'harbor':
        this.ui.openPanel('harbor');
        break;
      case 'listen':
        if (this.word) this.playBeat(this.word);
        break;
      case 'dock':
        this.dock();
        break;
      case 'dive':
        void this.dive.start();
        break;
      case 'dive_up':
        this.dive.up();
        break;
      case 'anchor': {
        const depth = -heightAt(this.boat.x, this.boat.z);
        if (this.boat.speed > 3.2) return this.say('slow', 'Too fast! Ease off the wheel to slow down first.');
        if (depth > 10) return this.say('deep', 'Too deep to anchor. Get closer to an island’s turquoise shallows.');
        this.boat.anchored = true;
        this.boat.speed = 0;
        this.boat.anchorDepth = depth;
        audio.anchor(true);
        this.haptic(40);
        this.store.advanceQuest('anchor');
        this.persistShip();
        this.store.commit();
        break;
      }
      case 'raise':
        this.boat.anchored = false;
        audio.anchor(false);
        this.persistShip();
        this.store.commit();
        break;
      case 'ashore':
        this.goAshore();
        break;
      case 'board':
        this.board();
        break;
      case 'dig':
        this.dig();
        break;
      case 'search':
        this.search();
        break;
      case 'nofit':
        this.say('nofit', 'The swell is too rough for this boat.');
        break;
      case 'salvage':
        this.salvage.begin();
        break;
      case 'harpoon':
        this.harpoonShot();
        break;
      case 'launch_runner':
        this.vehicles.launchRunner();
        break;
      case 'return_runner':
        this.vehicles.returnRunner();
        break;
      case 'respawn':
        this.vehicles.respawn();
        break;
      case 'boost':
        this.vehicles.boost();
        break;
      case 'runner_haul':
        this.salvage.runnerHaul();
        break;
      case 'go_up':
        this.vehicles.goUp();
        break;
      case 'land':
        this.vehicles.land();
        break;
      case 'winch':
        this.vehicles.winchLift();
        break;
      default:
        if (id.startsWith('dock:')) this.dockAt(id.slice(5));
        else if (id === 'hail') this.strangers.hail();
        else if (id.startsWith('rescue:')) this.rescue(id.slice(7));
        else if (id.startsWith('mark:')) this.investigate(id.slice(5));
    }
  }

  // ───────── drowned world systems ─────────
  private applyAtmosphere() {
    const a = this.atmo;
    this.sunLight.color.copy(a.sunColor);
    this.sunLight.intensity = a.sunIntensity;
    this.hemi.color.copy(a.hemiSky);
    this.hemi.groundColor.copy(a.hemiGround);
    // the sky fills the shade a little less than before: shapes model in the sun instead of flattening to pastel
    this.hemi.intensity = a.hemiIntensity * 0.84;
    // shared light response (materials.ts): sun-warm lit faces, sky-cool shade; eased off at night and in storms
    const lumOf = (c: THREE.Color) => Math.max(0.05, c.r * 0.3 + c.g * 0.55 + c.b * 0.15);
    gradeUniforms.uLightTint.value.copy(a.sunColor).multiplyScalar(1 / lumOf(a.sunColor)).lerp(_white, 0.78);
    // shade takes the sky fill's hue: cool blue by day, warm at golden hour and sunset (not the zenith, which stays
    // blue at sunset and turned backlit towns cold grey)
    _shade.copy(a.skyTop).lerp(a.hemiSky, 0.65);
    gradeUniforms.uShadeTint.value.copy(_shade).multiplyScalar(0.94 / lumOf(_shade)).lerp(_white, 0.8);
    gradeUniforms.uShadeK.value = (1 - a.night * 0.7) * (1 - a.storm * 0.5);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(a.fogColor);
    fog.near = a.fogNear;
    fog.far = a.fogFar;
    (this.scene.background as THREE.Color).copy(a.skyHorizon);
    const u = this.ocean.uniforms;
    u.uSunDir.value.copy(a.sunDir);
    // the moon keeps a visible glint on the water at night (it was a fifth of the noon sun's and the sea went flat)
    u.uSunColor.value.copy(a.sunColor).multiplyScalar(Math.max(Math.min(1.2, a.sunIntensity / 2), 0.62 * a.night));
    u.uFogColor.value.copy(a.fogColor);
    u.uFogNear.value = a.fogNear;
    u.uFogFar.value = a.fogFar;
    u.uSkyColor.value.copy(a.skyHorizon);
    groundUniforms.uSkyWet.value.copy(a.skyHorizon).lerp(a.skyTop, 0.35).multiplyScalar(0.8);
    u.uSkyTop.value.copy(a.skyTop);
    u.uStorm.value = a.storm;
    u.uNight.value = a.night;
    a.calm = !!this.store.data.settings.calm;
    const amb = 0.42 + 0.58 * (1 - a.night) * (1 - a.storm * 0.45) + a.flash * 0.5;
    u.uAmbient.value.setRGB(amb * 0.9, amb * 0.97, amb);
    oceanState.storm = a.storm;
    if (this.ship.lamp) this.ship.lamp.intensity = a.night * 3 + a.storm * 1.2;
    updateHeroLight(a.sunColor, a.sunIntensity, a.night, a.sunDir, this.camera);
  }

  /** Dusk, night and storms flatten the boat into the dark sea (the sun is low or gone, and the ocean shader lights
   *  the water separately). A warm fill from the camera side, above the boat, fades in as the sun's light drops and
   *  only reaches about four boat-lengths, so the boat reads without brightening the world. Off in daylight.
   *  Ashore the same light is the captain's work lamp: a small warm pool round the captain and the ground at their
   *  feet, so the path ahead reads at dusk and night without lifting the whole island. */
  private updateShipFill() {
    const f = this.shipFill;
    const low = clamp((1.6 - this.atmo.sunIntensity) / 1.0, 0, 1);
    if (low <= 0) {
      f.intensity = 0;
      return;
    }
    if (this.talk.who) {
      // you hold the lamp up to see who it is
      f.position.copy(this.talk.at).add(new THREE.Vector3(0, 1.1, 0));
      f.distance = 15;
      f.color.setRGB(1, 0.84, 0.64);
      f.intensity = low * 7;
      return;
    }
    if (this.mode === 'foot') {
      const fx = this.foot.x, fz = this.foot.z;
      const gy = heightAt(fx, fz);
      const to = new THREE.Vector3(this.camera.position.x - fx, 0, this.camera.position.z - fz);
      if (to.lengthSq() < 1e-6) to.set(0, 0, 1);
      to.normalize();
      f.position.set(fx + to.x * 1.6, gy + 3.2, fz + to.z * 1.6);
      f.distance = 16;
      f.color.setRGB(1, 0.86, 0.68).lerp(new THREE.Color(0.85, 0.9, 1), this.atmo.night * 0.35);
      f.intensity = low * 5.5;
      return;
    }
    if (this.mode !== 'sail') {
      f.intensity = 0;
      return;
    }
    const L = this.ship.length;
    const p = this.shipRoot.position;
    const to = new THREE.Vector3(this.camera.position.x - p.x, 0, this.camera.position.z - p.z);
    if (to.lengthSq() < 1e-6) to.set(0, 0, 1);
    to.normalize();
    f.position.set(p.x + to.x * L * 0.8, p.y + L * 0.9 + 1.5, p.z + to.z * L * 0.8);
    f.distance = L * 4 + 6;
    f.color.setRGB(1, 0.89, 0.76).lerp(new THREE.Color(0.75, 0.85, 1), this.atmo.night);
    f.intensity = low * (L + 4) * 0.55;
  }

  /** Visual check (scripts/visual-check.mjs): of the live wake/spray puffs, how many are drawn over the boat, i.e. the
   *  ray from the camera through the puff's centre or its sprite's edge hits the ship or captain behind the puff, above
   *  the water. */
  wakeOverlap() {
    const ray = new THREE.Raycaster();
    const targets = [this.shipRoot, this.captain.root];
    const cam = this.camera.position;
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);
    const r = (this.wakeFoam.points.material as THREE.PointsMaterial).size * 0.35; // the bright core of the puff
    const pts = this.wakeFoam.live();
    const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));
    let over = 0;
    for (const p of pts) {
      const d = p.distanceTo(cam);
      const hit = [p, p.clone().addScaledVector(right, r), p.clone().addScaledVector(right, -r), p.clone().addScaledVector(up, r), p.clone().addScaledVector(up, -r)].some((q) => {
        ray.set(cam, q.clone().sub(cam).normalize());
        ray.far = d * 3;
        const h = ray.intersectObjects(targets, true).find((x) => shown(x.object)); // raycasts also hit hidden meshes
        // a hit under the water surface shows water, not hull (the ocean isn't in the raycast)
        return !!h && h.distance > d && h.point.y > this.ocean.sample(h.point.x, h.point.z, this.t).y;
      });
      if (hit) over++;
    }
    return { live: pts.length, over };
  }

  /** Storms batter the hull; a Mechanic patches it at sea. */
  /** the hull is in contact with drowned steel (and for how much longer a touch counts as the same one) */
  private touchT = 0;
  private hullC = { depth: 0, nx: 0, nz: 0 };

  /**
   * Where the hull is, in the boat's own frame (a: metres forward, l: metres to starboard): circles down the
   * waterline (bow, middle, stern; each float of a twin hull) the size of the hull you see, plus small ones out
   * where fenders, floats or outriggers stand proud of it. Measured from the model once per refit.
   */
  private hullShape: { of: unknown; pts: { a: number; l: number; r: number }[] } | null = null;
  hullSamples() {
    if (this.hullShape?.of === this.ship) return this.hullShape.pts;
    const wl = this.ship.waterline;
    const r = Math.max(0.45, wl.halfBeam);
    const reach = Math.max(0, wl.halfLen - r * 0.9);
    const n = Math.max(1, Math.ceil(reach / (r * 0.9)));
    const lat = wl.twin ? [-wl.twin, wl.twin] : [0];
    const pts: { a: number; l: number; r: number }[] = [];
    for (let i = -n; i <= n; i++) for (const l of lat) pts.push({ a: (reach * i) / n, l, r });
    // the waterline's real half-width, slice by slice, from the boat's own geometry near the water
    const g = this.ship.group;
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert();
    const v = new THREE.Vector3(), m = new THREE.Matrix4();
    const width = new Map<number, number>();
    g.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || (o as THREE.SkinnedMesh).isSkinnedMesh || !mesh.geometry?.attributes.position) return;
      const p = mesh.geometry.attributes.position as THREE.BufferAttribute;
      m.multiplyMatrices(inv, mesh.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m);
        if (v.y < -0.3 || v.y > 0.6) continue;
        const k = Math.round(v.z * 2);
        width.set(k, Math.max(width.get(k) ?? 0, Math.abs(v.x)));
      }
    });
    const main = (wl.twin || 0) + r;
    const fr = 0.35;
    for (const [k, w] of width) {
      if (w < main + 0.15) continue;
      for (const sx of [-1, 1]) pts.push({ a: k / 2, l: sx * (w - fr), r: fr });
    }
    this.hullShape = { of: this.ship, pts };
    return pts;
  }

  /**
   * Hitting what you can see. Drowned steel is solid exactly where its outline meets the water
   * (src/world/hazards.ts). Running into it pushes the hull back out along the surface, so you slide along it; only
   * the part of your speed aimed straight at it counts: a glancing scrape costs nothing, a square-on hit at speed
   * cracks planks.
   */
  private hullAgainstSteel(dt: number, px: number, pz: number, blocked: (x: number, z: number) => string | null) {
    const b = this.boat;
    const fx = Math.sin(b.heading), fz = Math.cos(b.heading);
    const pts = this.hullSamples();
    const c = this.hullC;
    let hit = false, hx = 0, hz = 0, square = -1;
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (const { a, l, r } of pts) {
        const sx = b.x + fx * a + fz * l, sz = b.z + fz * a - fx * l;
        if (!this.drowned.hazards.overlap(sx, sz, r, c)) continue;
        b.x += c.nx * c.depth;
        b.z += c.nz * c.depth;
        moved = true;
        hit = true;
        const sq = -(fx * c.nx + fz * c.nz);
        if (sq > square) {
          square = sq;
          hx = sx - c.nx * r;
          hz = sz - c.nz * r;
        }
      }
      if (!moved) break;
    }
    // pushed somewhere else that is closed (land, the pier): stay where she was
    if (hit && blocked(b.x, b.z)) {
      b.x = px;
      b.z = pz;
    }
    if (!hit) {
      this.touchT = Math.max(0, this.touchT - dt);
      return;
    }
    const sq = clamp(square, 0, 1);
    const into = b.speed * sq; // the speed aimed straight at the steel, m/s
    const fresh = this.touchT <= 0;
    this.touchT = 0.5;
    if (fresh && into > 2.4) {
      this.damage((into - 1.4) * 1.8, 'Crunch! You hit drowned steel.');
      audio.clunk();
      this.foam.emit(new THREE.Vector3(hx, 0.4, hz), 20, '#ffffff', 2, 3, 1, 6, 0.8);
      this.haptic(40);
      b.speed *= 0.35;
    } else if (fresh && b.speed > 1.2) {
      audio.creak();
      this.foam.emit(new THREE.Vector3(hx, 0.3, hz), 8, '#ffffff', 1.2, 2, 0.8, 4, 0.6);
      this.haptic(12);
      this.say('scrape', 'Just a scrape: glancing blows slide off. Only a square-on hit at speed cracks planks.', 900); // taught once a session, not every brush
    }
    // grinding straight into it stops you; brushing along it keeps most of your way on
    b.speed *= Math.exp(-dt * 9 * sq);
  }

  private updateHull(dt: number) {
    const s = this.store.data, st = this.store.stats;
    const b = this.boat;
    if (b.docked || this.mode !== 'sail') return;
    const storm = this.atmo.storm;
    if (storm > 0.4) {
      const inWall = this.atmo.wall > 0.5;
      const lee = inWall && st.crossStorm ? stormwallLee(b.x, b.z) : 0;
      const wallMul = inWall ? (st.crossStorm ? STORMWALL.hullMul + (STORMWALL.leeMul - STORMWALL.hullMul) * lee : 2) : 1;
      this.damage((storm - 0.4) * 1.6 * wallMul * dt, null);
      if (!this.stormSaid) {
        this.stormSaid = true;
        if (inWall && st.crossStorm && lee < 0.5) this.ui.toast(`The Stormwall! A gale holds her back. Push through: ${this.store.data.flags.includes('summit_home') ? 'it can’t follow you into the eye' : 'the Spire’s lee is calmer'}.`, { color: '#9aa9b4', life: 3.5 });
        else if (!this.crewBark('storm', {}, { prefer: 'lookout', force: true, cool: 40 })) this.ui.toast('Storm! Waves are battering the hull.', { color: '#9aa9b4', life: 3.5 });
        if (this.store.hasRole('lookout')) pack.say('kai_storm', 40);
        audio.discover(0);
      }
    } else if (storm < 0.2) this.stormSaid = false;
    // nightfall: someone on deck says something (once a night)
    if (this.atmo.night > 0.75 && !this.nightSaid) {
      if (this.crewBark('night', { lights: this.store.has('deck_lights') }, { cool: 200 })) this.nightSaid = true;
    } else if (this.atmo.night < 0.3) this.nightSaid = false;
    if (this.store.hasRole('mechanic') && s.hull < st.hullMax && storm < 0.4) s.hull = Math.min(st.hullMax, s.hull + dt * 0.35 * freshFood(s)); // the gardens feed the crew
    // Juno's plate from her father's tug: her repairs keep going inside the Stormwall, twice as fast
    if (this.store.hasRole('mechanic') && s.flags.includes('juno_plate') && this.atmo.wall > 0.5 && s.hull < st.hullMax) s.hull = Math.min(st.hullMax, s.hull + dt * 0.7);
    // Lookout: early warning of a storm cell ahead
    if (this.store.hasRole('lookout')) {
      const ax = b.x + Math.sin(b.heading) * 160, az = b.z + Math.cos(b.heading) * 160;
      const ahead = this.atmo.stormAt(ax, az);
      if (ahead < 0.2) this.stormWarned = false;
      if (ahead > 0.5 && storm < 0.2) {
        // once a storm: said every 25 s beside the same one, it was a nag
        if (!this.stormWarned && !inEye(b.x, b.z) && (this.msgCooldown.lookout_storm ?? 0) <= this.t) {
          this.stormWarned = true;
          this.msgCooldown.lookout_storm = this.t + 25;
          this.ui.toast('Kai: “Storm ahead, Captain. Go round, or brace.”', { color: ROLE_INFO.lookout.color, life: 3.5 });
          pack.say('kai_storm', 40);
        }
      }
    }
    // Fishing: rods and/or a Fisher bring in Silverfin while under way
    const rate = st.fishing + (this.store.hasRole('fisher') ? (st.fishing ? 2 : 1) : 0);
    if (rate && b.speed > 1.2) {
      this.fishTimer += dt * rate * freshFood(this.store.data);
      if (this.fishTimer > 40) {
        this.fishTimer = 0;
        const got = this.gain('fish', 1, 'the open sea', { reveal: 'none' });
        if (got) {
          this.ui.toast('+1 Silverfin', { icon: 'fish', color: '#9ec5e8', life: 1.6 });
          audio.splash();
          if (this.store.hasRole('fisher')) {
            pack.say('tomas_catch', 180);
            this.crewBark('fish', {}, { prefer: 'fisher', cool: 240 });
          }
          this.store.commit();
        }
      }
    }
  }

  /** The crew on deck throw an arm up once (their own 'Cheer' clips), then go back to what they were at (game/company.ts). */
  crewCheer(delay = 0) {
    setTimeout(() => this.company.cheer(), delay);
  }

  /** A new hand comes aboard: the crew stinger, then their own first words. */
  private crewJoined(id: string) {
    pack.sting('crew');
    this.crewCheer(600);
    const line = `${id}_joined`;
    if (line in VOICE_LINES) setTimeout(() => {
      pack.say(line as VoiceId, 1e9);
      this.company.speak(id, 4);
    }, 1400);
  }

  /** The Driftholm dockhand: a hail the first time home, after that a word about wherever you're headed next. */
  private dockhandHail() {
    const s = this.store.data;
    const key = 'vo_dockhand_hail';
    if (!s.flags.includes(key)) {
      s.flags.push(key);
      return setTimeout(() => pack.say('dockhand_hail', 1e9), 900);
    }
    const line: VoiceId = s.vesselsOwned.includes('ironwake') && !s.regionsSeen.includes('stormwall')
      ? 'dockhand_stormwall'
      : s.vesselsOwned.includes('sloop') && !s.regionsSeen.includes('emerald')
        ? 'dockhand_reach'
        : 'dockhand_return';
    setTimeout(() => pack.say(line, 240), 900);
  }

  damage(n: number, msg: string | null) {
    if (this.cine || this.swamping) return; // nothing hurts her while an ending plays, or once she is already lost
    const s = this.store.data, st = this.store.stats;
    // armour plating shrugs off the first big hit of a trip (a ram, a rock, a rogue wave)
    if (st.shield && !this.shieldUsed && n >= 8 && this.mode === 'sail') {
      this.shieldUsed = true;
      this.kick(0.2);
      audio.clunk();
      this.haptic(50);
      this.say('shield', 'The armour plating took it! (once a trip)', 2, { color: '#9fd0c8' });
      this.shieldBlockedLast = true;
      return;
    }
    if (n >= 8) this.shieldBlockedLast = false;
    const dmg = n * (1 - st.armor);
    s.hull = Math.max(0, s.hull - dmg);
    if (msg && dmg > 0.5) this.say('dmg', `${msg} −${Math.round(dmg)} hull`, 2, { color: '#ff6b4a' });
    // a real strike (not the slow grind of a storm): feel it
    if (dmg >= 1.5) {
      this.shake = Math.min(1, this.shake + 0.25 + dmg / 14);
      this.ui.hit();
      audio.hullHit(Math.min(1, dmg / 12));
      pack.layer('hull', 0.35 + Math.min(0.5, dmg / 24));
      if (this.store.hasRole('mechanic') && s.hull < this.store.stats.hullMax * 0.35) {
        pack.say('juno_hull', 60);
        this.crewBark('hull', {}, { prefer: 'mechanic', cool: 60 });
      }
      this.haptic(Math.min(80, 20 + dmg * 4));
    }
    if (s.hull < st.hullMax * 0.25 && this.t - this.lastHullWarn > 20) {
      this.lastHullWarn = this.t;
      this.ui.toast('Hull critical! Patch it from the SHIP screen or head for a settlement.', { color: '#ff6b4a', life: 4 });
      audio.creak();
      this.haptic(60);
    }
    if (s.hull <= 0) this.swamped();
  }

  /** A swamping is under way (its tow has not landed yet): more damage must not start a second tow home. */
  private swamping = false;
  private swamped() {
    if (this.swamping) return;
    this.swamping = true;
    const s = this.store;
    this.engineOn = false;
    this.founders(() => this.ui.fade(() => {
      this.swamping = false;
      this.foundering = 0;
      this.engineOn = false; // the winch, cut short, hands the engine back
      this.shipRoot.rotation.set(0, this.boat.heading, 0); // level again behind the dark, not righting herself at the pier
      this.summit.reset();
      this.hunt.clear();
      this.dive.clear();
      // push-your-luck (loop pass Phase 1): the whole hold goes over the side, except one-of-a-kind story finds.
      // Gold, upgrades, vessels and everything already banked in the vault are never touched.
      const value = holdValue(s.data.cargo);
      // Osric, the once: he goes in after the best of it, or he doesn't stop
      const osric = s.data.daily.active || s.data.flags.includes('osric_sinking') ? null : osricAtSinking(s.data.met);
      if (osric) s.data.flags.push('osric_sinking');
      const saved = osric === 'tows' ? bestOfHold(s.data.cargo) : null;
      const gone = s.loseHold((id) => keepsOnSink(id) || id === saved);
      const lost = gone.reduce((a, b) => a + b.n, 0);
      const lostValue = value - holdValue(s.data.cargo);
      if (s.data.trip.on) s.data.loop.tripsLost++;
      this.events.clear();
      this.strangers.clear();
      this.vehicles.reset();
      this.raiderRun.clear();
      if (s.data.daily.active) this.endDaily(0, true);
      s.data.trip.on = false;
      s.data.trip.t = 0;
      this.atmo.squall = 0;
      this.mode = 'sail';
      this.dockPose();
      s.data.hull = Math.round(s.stats.hullMax * 0.4);
      s.data.stats.trips++;
      s.arriveHome();
      this.clearPickups();
      this.persistShip();
      s.commit();
      const tow = osric === 'tows'
        ? `The last thing you hear is a radio, loudly. Osric Pell tows you all the way in behind a hatchback, one arm out of the window${saved ? `. He went in twice after the <b>${item(saved).name}</b>. “You’d have done it for me.”` : '.'}`
        : `The sea came over the rails. ${osric === 'passes' ? 'A hatchback slowed down beside you, very quiet, had a good look, and drove on. Hours later a' : 'A'} Driftholm tug found you and towed you home.`;
      this.ui.revealInfo('Swamped', 'Towed home to Driftholm', `${tow}${lost ? ` The hold went over the side: <b>${lost} item${lost > 1 ? 's' : ''}, ${lostValue}g</b>.` : ''} Your gold, your boat and your vault are safe.<br><br>Dock before the squall to bank your hold.`, 'Never again', true);
    }));
  }
  /** 0 afloat .. 1 gone under: how far the sea has her (updateBoat settles, tips and heels her by it). */
  private foundering = 0;
  private foundered: (() => void) | null = null;
  /** The sea takes her while you watch: stern down, water over the rails, the hold washing out; then `after`. */
  private founders(after: () => void) {
    if (this.mode !== 'sail' || this.vehicles.active) return after(); // lost while you were ashore, aloft or on the runner: nothing to see
    this.foundered = after;
    this.ui.cutLine();
    this.narr.cutShort();
    this.ui.stamp('SWAMPED', this.store.data.cargo.length ? 'The sea takes the hold' : '', '#ff6b4a');
    audio.groan();
    audio.splash(true);
    this.kick(0.5);
    this.haptic([120, 60, 200]);
  }
  private updateFounder(dt: number) {
    if (!this.foundered) return;
    this.foundering = Math.min(1, this.foundering + dt / FOUNDER_S);
    const wl = this.ship.waterline, b = this.boat, s = Math.sin(b.heading), c = Math.cos(b.heading);
    if (dt > 0) {
      const al = (Math.random() * 2 - 1) * wl.halfLen, ac = (Math.random() < 0.5 ? -1 : 1) * (wl.halfBeam + wl.twin);
      const p = new THREE.Vector3(b.x + s * al + c * ac, 0, b.z + c * al - s * ac);
      p.y = this.ocean.sample(p.x, p.z, this.t).y + 0.2;
      this.foam.emit(p, 4, '#ffffff', 1.6, 2.4, 1, 6, 1.4);
      if (this.store.data.cargo.length) this.dirt.emit(p, 1, '#6b4a33', 2, 2.6, 1.1, 7, 0.5);
    }
    if (this.foundering < 1 && this.mode === 'sail') return;
    const after = this.foundered;
    this.foundered = null;
    audio.splash(true);
    after();
  }

  /** The sea marks of the north-west (data/world.ts SEA_MARKS), built from the GITCRAFT kits. */
  private placeSeaMarks() {
    for (const m of SEA_MARKS) {
      const g = new THREE.Group();
      const kit = (file: string, node: string, x = 0, z = 0, ry = 0, sc = 1) => {
        const o = model(file, node, { shadows: true });
        if (!o) return;
        o.position.set(x, 0, z);
        o.rotation.y = ry;
        o.scale.setScalar(sc);
        g.add(o);
      };
      if (m.kind === 'bell') {
        kit('tb_flotsam_kit', 'bell_buoy', 0, 0, 0.4, 1.25);
        kit('tb_flotsam_kit', 'hull_shard', 4.5, 2, 1.1);
      } else if (m.kind === 'shrine') {
        kit('tb_outpost_kit', 'pontoon', 0, 0, 0.3);
        kit('tb_outpost_kit', 'dead_tree', 0, 0, 0.9, 0.8);
        kit('tb_debris_kit', 'oil_drum', 2.2, 1.4, 0.2);
        kit('tb_debris_kit', 'oil_drum', -2, 1.6, 1.3);
        kit('tb_debris_kit', 'oil_drum', 1.4, -2.2, 2.2);
      } else {
        const bb = billboardMesh();
        bb.scale.setScalar(0.8);
        g.add(bb);
        kit('tb_flotsam_kit', 'barrel_raft', -1.5, 2.5, 0.6);
      }
      g.position.set(m.x, 0, m.z);
      // face the Drift, so the first look from the usual routes is the front
      g.rotation.y = m.kind === 'billboard' ? Math.atan2(0 - m.x, 100 - m.z) : (m.x * 0.013) % 6.28;
      this.scene.add(g);
      const ph = m.x * 0.02;
      this.drowned.animators.push((t) => {
        g.position.y = Math.sin(t * 0.9 + ph) * 0.18 - 0.1;
        g.rotation.z = Math.sin(t * 0.7 + ph) * 0.03;
      });
    }
  }

  /** Sail up to a sea mark and look it over: its find comes aboard, and its story with it. */
  private investigate(id: string) {
    const m = SEA_MARKS.find((x) => x.id === id);
    const s = this.store;
    if (!m || s.data.flags.includes(`found_${m.id}`)) return;
    if (this.boat.speed > 3) return this.say('slow', 'Ease off to come alongside.');
    s.data.flags.push(`found_${m.id}`);
    for (const l of m.loot) this.gain(l.id, l.n, m.name, { force: true, reveal: 'none' });
    this.ui.revealChest(m.name, m.loot, m.lore);
    audio.discover(2);
    this.haptic(25);
    s.commit();
    this.checkMilestones();
  }

  /** The Captain's Log side lead (leads.ts), refreshed twice a second. */
  sideLead(): Lead | null {
    return this.side;
  }

  toggleFollowSide() {
    const s = this.store.data;
    s.followSide = !s.followSide && !!this.side;
    this.store.commit();
  }

  /** Pin (or unpin) one of Old Wren's rumours: a pinned rumour becomes the side lead. */
  pinRumour(id: string) {
    const s = this.store.data;
    if (!RUMOUR_MAP[id]) return;
    if (s.pinned.includes(id)) s.pinned = s.pinned.filter((x) => x !== id);
    else {
      s.pinned = [id, ...s.pinned];
      s.followSide = true; // you pinned it because you mean to go
    }
    this.updateSide(true);
    this.store.commit();
  }

  private updateSide(force = false) {
    const s = this.store;
    if (s.data.quest !== 'free') {
      this.side = null;
      return;
    }
    const st = s.stats;
    const g = GOALS[s.data.goal];
    const prev = this.side?.id;
    const reach = { crossSwell: st.crossSwell, crossStorm: st.crossStorm, heavy: !!st.salvage };
    const jobs: Lead[] = [];
    for (const a of s.data.contracts.active) {
      const c = CONTRACT_MAP[a.id];
      if (!c) continue;
      const ready = contractReady(c, a, s.data, s);
      const home = SETTLEMENT_MAP[c.port];
      const p = ready || !c.target ? home : c.target;
      if (!ready && c.target && Math.hypot(c.target.x, c.target.z - 30) > 365 && !reach.crossSwell) continue;
      jobs.push({ id: c.id, kind: 'contract', label: ready ? `Paid at ${home.name}: ${c.title}` : `Job: ${c.title}`, x: p.x, z: p.z });
    }
    this.side = sideLead(s.data, reach, { x: this.boat.x, z: this.boat.z }, g?.target ?? null, jobs);
    if (!this.side && s.data.followSide) s.data.followSide = false;
    if (force || prev !== this.side?.id) this.ui.refreshHUD();
  }

  private placeCastaways() {
    for (const cw of CASTAWAYS) {
      if (this.store.data.castaways.includes(cw.id)) continue;
      const o = model('tb_debris_kit', 'castaway_raft', { shadows: true }) ?? new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 2), new THREE.MeshToonMaterial({ color: 0x8a5a34 }));
      o.position.set(cw.x, 0, cw.z);
      o.rotation.y = cw.x * 0.1;
      this.scene.add(o);
      this.castawayObjs.set(cw.id, o);
    }
  }

  private rescue(id: string) {
    const cw = CASTAWAYS.find((c) => c.id === id);
    const s = this.store;
    if (!cw || s.data.castaways.includes(id)) return;
    if (this.boat.speed > 3) return this.say('slow', 'Slow down to bring them aboard.');
    const def = CREW_MAP[cw.crew];
    s.data.castaways.push(id);
    const obj = this.castawayObjs.get(id);
    if (obj) this.scene.remove(obj);
    this.castawayObjs.delete(id);
    this.sparkle.emit(new THREE.Vector3(cw.x, 1, cw.z), 40, '#bff7e6', 2, 4, 1, 4, 0.6);
    audio.discover(2);
    this.crewJoined(cw.crew);
    this.haptic(40);
    if (s.data.crew.length < s.stats.berths) {
      s.data.crew.push(def.id);
      this.beatTimer = this.t + 60; // they have only just sat down
      // once they are standing on your deck, so that you can see who it is
      loadCrew().then(() => {
        this.rebuildShip();
        this.ui.revealInfo(`Rescued · ${ROLE_INFO[def.role].label}`, def.name, `${def.pitch}<br><br><b>${ROLE_INFO[def.role].perk}</b>`, 'Welcome aboard', false, def.id as CrewId, this.person(def.id));
      });
    } else {
      this.ui.revealInfo('Rescued', def.name, `${def.pitch}<br><br>No berth free aboard, so ${def.name.split(' ')[0]} will wait for you at Driftholm. Recruit them from the Crew board once you have room (a Container Cabin adds berths).`, 'Understood');
    }
    s.commit();
  }

  recruit(id: string) {
    const s = this.store;
    const def = CREW_MAP[id];
    if (!def || s.data.crew.includes(id)) return;
    if (s.data.crew.length >= s.stats.berths) {
      audio.deny();
      return this.ui.toast('No free berth. Commission a bigger boat or fit a Container Cabin.', { color: '#ff6b4a' });
    }
    if (def.cost && s.data.gold < def.cost) {
      audio.deny();
      return this.ui.toast(`${def.name} wants ${def.cost}g to sign on.`);
    }
    if (def.cost) s.data.gold -= def.cost;
    s.data.crew.push(id);
    audio.discover(2);
    this.crewJoined(id);
    this.ui.crewSays(id as CrewId, def.name.split(' ')[0], `joined your crew. ${ROLE_INFO[def.role].perk}`, '#4f9a95');
    s.commit();
    loadCrew().then(() => this.rebuildShip());
  }

  dismiss(id: string) {
    const s = this.store;
    s.data.crew = s.data.crew.filter((c) => c !== id);
    if (!s.data.castaways.length || CREW_MAP[id].home !== 'castaway') void 0;
    s.commit();
    this.rebuildShip();
  }

  /**
   * The demo's last Log goal is the first boat that crosses the swell: the end of the free Drift, said once. Not on
   * the card that finished the Log, but the next time they come in, after a trip with whatever they had just won.
   */
  private demoEnd() {
    const s = this.store, d = s.data;
    if (!demoLogDone(s.full, d.quest, GOALS[d.goal]?.id) || d.flags.includes('demo_end')) return;
    d.flags.push('demo_end');
    setTimeout(() => this.ui.unlockScreen('log'), 200); // before the harbour opens, which waits under it
  }

  private dockAt(id: string) {
    const sett = SETTLEMENT_MAP[id];
    if (!sett) return;
    if (this.boat.speed > 3.2) return this.say('slow', 'Too fast! Ease off to come alongside.');
    this.boat.docked = true;
    this.boat.dockedAt = id;
    this.boat.speed = 0;
    this.engineOn = false;
    const s = this.store.data;
    this.bankHold(sett.name); // docking anywhere banks the hold (loop pass Phase 1)
    s.stats.trips++;
    if (!s.settlementsVisited.includes(id)) s.settlementsVisited.push(id);
    const flag = `docked_${id}`;
    if (!s.flags.includes(flag)) s.flags.push(flag);
    audio.anchor(true);
    audio.phrase('harbor');
    this.persistShip();
    this.store.commit();
    this.checkMilestones();
    setTimeout(() => this.crewBark('dock', { [id]: true }, { specificOnly: true, cool: 120 }), 900);
    this.demoEnd();
    setTimeout(() => this.ui.openPanel('harbor'), 250);
  }

  toggleEngine() {
    const st = this.store.stats;
    if (!st.engine) return this.ui.toast('No engine yet. Marlo can fit a Salvaged Outboard.', { life: 3 });
    if (!this.engineOn && this.store.data.fuel <= 0) {
      audio.deny();
      return this.ui.toast('Tank is empty.', { color: '#ff6b4a' });
    }
    this.engineOn = !this.engineOn;
    audio.engineStart(this.engineOn);
    this.haptic(20);
  }

  craft(id: string) {
    const r = RECIPE_MAP[id];
    const s = this.store;
    if (!r || !s.canAfford({ gold: 0, mats: r.needs })) return audio.deny();
    s.pay({ gold: 0, mats: r.needs });
    s.addTo(this.boat.docked ? s.data.vault : s.data.cargo, r.makes.id, r.makes.n);
    s.discover(r.makes.id, 'your workbench', r.makes.n);
    audio.hammer();
    this.ui.toast(`Crafted ${item(r.makes.id).name} ×${r.makes.n}`, { icon: r.makes.id, color: '#4f9a95' });
    s.commit();
  }

  /** Use fuel cans from cargo/vault to fill the tank. */
  refuel() {
    const s = this.store, st = s.stats;
    let used = 0;
    while (s.data.fuel < st.fuelCap - 2 && s.countOwned('fuel_can') > 0) {
      s.consume('fuel_can', 1);
      s.data.fuel = Math.min(st.fuelCap, s.data.fuel + 20);
      used++;
    }
    if (!used) return audio.deny();
    audio.splash();
    this.ui.toast(`Poured ${used} fuel can${used > 1 ? 's' : ''} into the tank`, { icon: 'fuel_can', color: SUN_GOLD });
    s.commit();
  }

  buyFuel() {
    const s = this.store, st = s.stats;
    const sett = this.dockedSettlement();
    const price = (sett?.fuelPrice ?? 3) * (sett ? s.portDiscount(sett.id) : 1);
    const want = Math.floor(st.fuelCap - s.data.fuel);
    const n = Math.min(want, Math.floor(s.data.gold / price));
    if (n <= 0) return audio.deny();
    const paid = Math.ceil(n * price);
    s.data.gold -= paid;
    s.data.fuel += n;
    audio.coins(4);
    this.ui.toast(`Filled ${n} fuel for ${paid}g`, { color: SUN_GOLD });
    s.commit();
  }

  /** Repair at a settlement for gold, or at sea with a patch kit. */
  repair(withKit: boolean) {
    const s = this.store, st = s.stats;
    const miss = st.hullMax - s.data.hull;
    if (miss < 1) return;
    if (withKit) {
      if (!s.consume('hull_patch', 1)) return audio.deny();
      s.data.hull = Math.min(st.hullMax, s.data.hull + 35);
    } else {
      const sett = this.dockedSettlement();
      const cost = Math.ceil(miss * 0.6 * (sett ? s.portDiscount(sett.id) : 1));
      if (s.data.gold < cost) return audio.deny();
      s.data.gold -= cost;
      s.data.hull = st.hullMax;
    }
    audio.hammer();
    s.commit();
  }

  private updateCaches(dt: number) {
    if (!this.started || this.mode !== 'sail') return;
    const b = this.boat;
    // pick over flotsam: ease through it slowly and the crew hooks out whatever is worth keeping
    for (const f of this.drowned.flotsam) {
      if (f.picked || Math.abs(f.x - b.x) > 12 || Math.abs(f.z - b.z) > 12) continue;
      if (Math.hypot(f.x - b.x, f.z - b.z) > this.ship.beam + 3) continue;
      if (b.speed > 4.5) {
        this.say('flotsam_fast', 'Too fast to hook anything. Ease off to pick through the flotsam.', 6);
        continue;
      }
      f.picked = true;
      const table: Record<string, [string, number][]> = {
        barrel_raft: [['crude_oil', 1], ['scrap_metal', 2], ['rope', 1]],
        net_tangle: [['rope', 2], ['plastic', 2], ['fish', 1]],
        hull_shard: [['driftwood', 2], ['iron_nails', 2], ['canvas', 1]],
        algae_mat: [['algae_mat', 3], ['sea_lettuce', 2]],
      };
      if (f.kind === 'net_tangle' && this.rng.next() < 0.4) table.net_tangle = [...table.net_tangle, ['sea_lettuce', 1]];
      const got: string[] = [];
      for (const [id, n] of table[f.kind] ?? table.hull_shard) {
        if (this.rng.next() < 0.35) continue;
        const k = 1 + Math.floor(this.rng.next() * n);
        const fit = this.gain(id, k, 'flotsam', { reveal: 'none' });
        if (fit) got.push(`+${fit} ${item(id).name}`);
      }
      audio.splash();
      audio.pickup();
      this.foam.emit(new THREE.Vector3(f.x, 0.3, f.z), 14, '#b8b2a0', 1.5, 2, 1, 4, 0.6);
      const what = f.kind === 'barrel_raft' ? 'a barrel raft' : f.kind === 'net_tangle' ? 'a ghost net' : f.kind === 'algae_mat' ? 'a drifting algae mat' : 'a capsized hull';
      const green = f.kind === 'algae_mat';
      if (green) this.sparkle.emit(new THREE.Vector3(f.x, 0.5, f.z), 18, LIVING_GREEN, 1.2, 2, 1.2, 2, 1);
      this.ui.toast(got.length ? `Picked over ${what}: ${got.join(', ')}` : 'Picked clean long ago. Nothing worth keeping.', { icon: got.length ? (green ? 'algae_mat' : 'rope') : undefined, color: green ? LIVING_GREEN : '#9a8a5a', life: 2.8 });
      this.store.commit();
      setTimeout(() => (f.picked = false), 240000); // the sea brings more
    }
    // pick up
    for (let i = this.caches.length - 1; i >= 0; i--) {
      const c = this.caches[i];
      const w = this.ocean.sample(c.x, c.z, this.t);
      c.obj.position.y = w.y - 0.15;
      c.obj.rotation.z = w.dx * 0.5;
      c.obj.rotation.x = w.dz * 0.5;
      const d = Math.hypot(c.x - b.x, c.z - b.z);
      if (d < this.ship.beam + 3.2) {
        this.scene.remove(c.obj);
        this.caches.splice(i, 1);
        this.salvage.openCache(c.region as 'shallows');
      } else if (d > 420) {
        this.scene.remove(c.obj);
        this.caches.splice(i, 1);
      }
    }
    // spawn ahead and around, in open water
    this.cacheTimer -= dt;
    const max = 3 + (this.store.hasRole('lookout') ? 2 : 0) + (this.store.stats.radar ? 1 : 0);
    if (this.cacheTimer <= 0 && this.caches.length < max) {
      this.cacheTimer = 6;
      for (let tries = 0; tries < 8; tries++) {
        const a = b.heading + this.rng.range(-1.3, 1.3);
        const d = this.rng.range(90, 260);
        const x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d;
        if (heightAt(x, z) > -3 || Math.hypot(x, z) > WORLD.size / 2 - 80) continue;
        if (this.drowned.colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 6)) continue;
        const obj = model('tb_debris_kit', 'cache_crate', { shadows: true });
        if (!obj) return;
        obj.position.set(x, 0, z);
        obj.rotation.y = this.rng.range(0, 6);
        this.scene.add(obj);
        const region = this.atmo.wallAt(x, z) > 0.5 ? 'stormwall' : swellFactor(x, z) > 0.5 ? 'emerald' : 'shallows';
        this.caches.push({ obj, x, z, region });
        break;
      }
    }
  }

  /** The action column while a vehicle is out: RETURN/LAND first (bottom, under the thumb), then the rest. */
  private vehicleActions(): Action[] {
    const v = this.vehicles;
    const acts: Action[] = [];
    if (v.active === 'runner') {
      if (v.thrown > 0) return [{ id: 'respawn', icon: 'back', label: 'RESPAWN AT BOAT', glow: true }];
      // the column grows upward from the thumb: RETURN at the bottom, then BOOST, then GRAB
      acts.push({ id: 'return_runner', icon: 'back', label: `RETURN${v.carried.length ? ` · ${v.carried.length}/${v.runner.cargo}` : ''}`, glow: v.carried.length >= v.runner.cargo });
      if (v.runner.boost) acts.push({ id: 'boost', icon: 'bolt', label: v.boostCool > 0 ? 'BOOST…' : 'BOOST', disabled: v.boostCool > 0 });
      const near = this.salvage.runnerSite();
      if (near) acts.push({ id: 'runner_haul', icon: 'hook', label: `GRAB ${near.name.replace(/^(Rare|Legendary) Wreck: /, '').toUpperCase()}`, glow: v.room() > 0, disabled: v.room() <= 0 || v.rSpeed > 6 });
      // the boat's turret still harpoons raiders closing on her
      if (this.store.stats.harpoon && !this.harpoonBusy && this.raiderRun.nearest(this.store.stats.harpoon * 1.4)) acts.push({ id: 'harpoon', icon: 'harpoon', label: 'HARPOON RAIDER' });
    } else if (v.active === 'balloon') {
      acts.push({ id: 'land', icon: 'down', label: v.lifting ? 'LAND (bring her in)' : 'LAND' });
      if (v.winchTarget()) acts.push({ id: 'winch', icon: 'hook', label: 'WINCH LIFT', glow: true });
    }
    return acts;
  }

  /** The Wave Runner rides over a drifting cache: one load (loop pass Phase 4). Shallow caches only it can reach. */
  runnerPickups(x: number, z: number, dt = 1 / 30) {
    for (let i = this.caches.length - 1; i >= 0; i--) {
      const c = this.caches[i];
      if (Math.hypot(c.x - x, c.z - z) > 2.6) continue;
      const pool = CACHE_POOL[(c.region as 'shallows') ?? 'shallows'] ?? CACHE_POOL.shallows;
      const r = weighted(() => this.rng.next(), pool.filter((p) => p.id !== 'fuel_can'));
      if (!this.vehicles.take({ id: r.id, n: r.n[0] })) return;
      this.scene.remove(c.obj);
      this.caches.splice(i, 1);
      audio.pickup();
      this.ui.toast(`On the runner: ${item(r.id).name}${r.n[0] > 1 ? ` ×${r.n[0]}` : ''}`, { icon: r.id, color: '#9fd0c8', life: 2 });
    }
    // the shallows: caches wash into water too thin for any hull, only the runner gets there
    this.shallowTimer -= dt;
    if (this.shallowTimer > 0 || this.caches.filter((c) => c.shallow).length >= 2) return;
    this.shallowTimer = 6;
    for (let k = 0; k < 20; k++) {
      const a = this.rng.range(0, Math.PI * 2), d = this.rng.range(40, 170);
      const cx = x + Math.sin(a) * d, cz = z + Math.cos(a) * d;
      const h = heightAt(cx, cz);
      if (h < -1.0 || h > -0.4) continue;
      const obj = model('tb_debris_kit', 'cache_crate', { shadows: true });
      if (!obj) return;
      obj.position.set(cx, 0, cz);
      this.scene.add(obj);
      this.caches.push({ obj, x: cx, z: cz, region: 'shallows', shallow: true });
      break;
    }
  }
  private shallowTimer = 0;

  private harpoonBusy = false;
  /** Harpoon reach for drifting caches: twice the hook's, a bit more with the Trimaran's beam-mounted turret. */
  harpoonReach() {
    return this.store.stats.harpoon ? 44 : 0;
  }
  private harpoonCache() {
    const b = this.boat, R = this.harpoonReach();
    if (!R) return null;
    let best: (typeof this.caches)[number] | null = null, bd = Infinity;
    for (const c of this.caches) {
      const d = Math.hypot(c.x - b.x, c.z - b.z);
      if (d < R && d > this.ship.beam + 3.2 && d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  }
  /** The Queen, if she is the shot: any time she wallows, otherwise only with none of her riders closer to hand. */
  private aimAtQueen() {
    const q = this.summit.queenInReach();
    return q && (this.summit.queenExposed || !this.raiderRun.nearest(this.store.stats.harpoon * 1.4)) ? q : null;
  }
  private harpoonShot() {
    if (this.harpoonBusy) return;
    if (this.hunt.inReach()) {
      this.harpoonBusy = true;
      audio.ui();
      this.ui.harpoonRing('SUNDAY').then((grade) => {
        this.harpoonBusy = false;
        if (grade === 'miss') {
          audio.splash();
          this.haptic([10, 30, 10]);
          return this.say('hmiss', 'Missed! He tips his hat.', 1.5, { color: '#c9b48a' });
        }
        audio.harpoon();
        this.haptic(grade === 'perfect' ? [30, 30, 70] : 40);
        this.jobEvent({ kind: 'harpoon' });
        this.hunt.harpooned(grade);
      });
      return;
    }
    if (this.aimAtQueen()) {
      this.harpoonBusy = true;
      audio.ui();
      this.ui.harpoonRing('THE QUEEN').then((grade) => {
        this.harpoonBusy = false;
        if (grade === 'miss') {
          audio.splash();
          this.haptic([10, 30, 10]);
          return this.say('hmiss', 'Missed! Reel in and try again.', 1.5, { color: '#c9b48a' });
        }
        audio.harpoon();
        this.haptic(grade === 'perfect' ? [30, 30, 70] : 40);
        this.jobEvent({ kind: 'harpoon' });
        this.summit.harpoonQueen(grade);
      });
      return;
    }
    const raider = this.raiders.inRange();
    const rider = raider ? null : this.raiderRun.nearest((this.store.stats.harpoon || 0) * 1.4);
    const cache = raider || rider ? null : this.harpoonCache();
    if (!raider && !rider && !cache) return;
    this.harpoonBusy = true;
    audio.ui();
    this.ui.harpoonRing(raider || rider ? 'RAIDER' : 'CACHE').then((grade) => {
      this.harpoonBusy = false;
      if (grade === 'miss') {
        audio.splash();
        this.haptic([10, 30, 10]);
        return this.say('hmiss', 'Missed! Reel in and try again.', 1.5, { color: '#c9b48a' });
      }
      audio.harpoon();
      this.haptic(grade === 'perfect' ? [30, 30, 70] : 40);
      this.jobEvent({ kind: 'harpoon' });
      if (raider) return this.raiders.shoot(raider, grade);
      if (rider) return this.raiderRun.knockOut(rider, grade === 'perfect' ? 'Perfect harpoon' : 'Harpooned');
      if (!cache || !this.caches.includes(cache)) return;
      this.scene.remove(cache.obj);
      this.caches.splice(this.caches.indexOf(cache), 1);
      this.foam.emit(new THREE.Vector3(cache.x, 0.4, cache.z), 18, '#ffffff', 2, 3, 1, 6, 0.6);
      this.salvage.openCache(cache.region as 'shallows', grade === 'perfect' ? 1 : 0);
      if (grade === 'perfect') {
        this.ui.stamp('PERFECT SHOT!', '+1 bonus find');
        this.kick(0.12);
      }
    });
  }

  private nextPage() {
    const d = this.store.data;
    let best: { x: number; z: number } | null = null, bd = Infinity;
    for (const f of this.finds) {
      if (f.def.showFlag !== 'summit_home' || d.findsOpened.includes(f.def.id)) continue;
      const dd = Math.hypot(f.x - this.boat.x, f.z - this.boat.z);
      if (dd < bd) (bd = dd), (best = { x: f.x, z: f.z });
    }
    return best;
  }

  /** The purchase went through (the unlock screen has saved it): say what's open now. */
  fullUnlocked() {
    this.ui.revealInfo('Full game', 'The whole sea is open', 'The open swell, the Sunken Reach, the Stormwall and everything past it. Marlo can build the <b>Scrap Trimaran</b> now: it is the first boat that crosses the swell.', 'Onward');
  }

  buyEyewallChart() {
    const s = this.store;
    if (s.data.flags.includes('eyewall_chart') || !TB_PAGES.every((id) => !!s.data.discoveries[id])) return;
    if (!s.canAfford(EYEWALL_CHART)) {
      audio.clunk();
      return this.ui.toast('Not enough to pay Wren yet', { color: '#c9b48a' });
    }
    s.pay(EYEWALL_CHART);
    s.data.flags.push('eyewall_chart');
    s.commit();
    audio.discover(3);
    this.ui.stamp('EYEWALL CHARTED', 'Sail north-east to the Last Summit');
    this.ui.closePanel();
  }

  chartExtras() {
    const d = this.store.data;
    return {
      flags: d.flags,
      sites: SALVAGE_SITES.map((s) => ({ x: s.x, z: s.z, name: s.name, ready: this.salvage.ready(s), region: s.region })),
      settlements: SETTLEMENTS.map((s) => ({ x: s.x, z: s.z, name: s.name, visited: d.settlementsVisited.includes(s.id) })),
      castaways: CASTAWAYS.filter((c) => !d.castaways.includes(c.id) && (this.store.hasRole('navigator') || this.store.stats.radar > 0)).map((c) => ({ x: c.x, z: c.z })),
      structures: STRUCTURES.map((s) => ({ x: s.x, z: s.z, kind: s.kind })),
      raiders: RAIDER_ZONE_LIST.map((r) => ({ x: r.x, z: r.z, r: r.r, name: r.name })),
      // the Summit stays off the chart until Wren has read the Spire chart
      pois: POIS.filter((p) => p.id !== 'summit' || d.flags.includes('summit_home') || d.flags.includes('summit_eye')),
      pins: d.pinned.map((id) => RUMOUR_MAP[id]).filter(Boolean).map((r) => ({ x: r.x, z: r.z, name: r.label })),
    };
  }

  cacheList() {
    return this.caches.map((c) => ({ x: c.x, z: c.z }));
  }

  private updateGoals(dt: number) {
    this.goalTimer -= dt;
    if (this.goalTimer > 0) return;
    this.goalTimer = 0.5;
    const s = this.store;
    if (s.data.quest !== 'free') return;
    const g = GOALS[s.data.goal];
    if (!g) return;
    const d = s.data;
    // the crane brings up the Tidebreaker, and there is somebody on the radio who has waited to hear it
    if (d.firstHauls.includes('sv_tidebreaker') && !d.flags.includes('tb_found')) {
      d.flags.push('tb_found');
      if (!d.flags.includes('summit_land')) this.ui.revealInfo('Old Wren · on the radio', TIDEBREAKER_FOUND.title, TIDEBREAKER_FOUND.text, 'Look up', false, 'wren');
    }
    const done: Record<string, () => boolean> = {
      g_salvage: () => d.firstHauls.includes('sv_stump') || d.hauls > 0,
      g_engine: () => s.has('engine_outboard'),
      g_crew: () => d.crew.length > 0,
      g_hollow: () => d.settlementsVisited.includes('hollow'),
      g_trimaran: () => d.vesselsOwned.includes('sloop'),
      g_helios: () => d.flags.includes('docked_helios'),
      g_meridian: () => d.firstHauls.some((h) => h.startsWith('sv_meridian')),
      g_raiders: () => d.raidersRepelled > 0,
      g_brig: () => d.vesselsOwned.includes('brig') || d.vesselsOwned.includes('ironwake'),
      g_ironwake: () => d.vesselsOwned.includes('ironwake'),
      g_spire: () => d.firstHauls.includes('sv_spire'),
      g_chart_home: () => d.flags.includes('summit_home'),
      g_pages: () => TB_PAGES.every((id) => !!d.discoveries[id]),
      g_eyewall: () => d.flags.includes('eyewall_chart'),
      g_eye: () => d.flags.includes('summit_eye'),
      g_summit_wrecks: () => SUMMIT_SITES.every((id) => d.firstHauls.includes(id)),
      g_queen: () => d.flags.includes('queen_sunk'),
      g_summit: () => d.flags.includes('summit_land'),
      g_home: () => this.boat.docked && this.boat.dockedAt === 'driftholm',
    };
    if (done[g.id]?.()) {
      const reward = s.completeGoal(g.id);
      const next = GOALS[s.data.goal];
      audio.discover(3);
      s.commit();
      // the two big beats get a proper ending instead of a Log card
      if (g.id === 'g_spire') this.ending('spire', reward);
      else if (g.id === 'g_summit') this.ending('summit', reward);
      else if (g.id === 'g_home') setTimeout(() => this.ending('home', reward), 1900); // once she is tied up and the hold is banked
      else {
        if (g.id === 'g_chart_home') this.ui.revealInfo('Old Wren · Driftholm', CHART_HOME.title, CHART_HOME.text, 'I’ll find it', false, 'wren', this.person('wren'));
        const shown = demoLogDone(s.full, d.quest, next?.id) ? DEMO_LOG_DONE : next;
        this.ui.revealInfo('Captain’s Log', `✔ ${g.text}`, `${reward ? `<b>+${reward} gold.</b><br><br>` : ''}Next: <b>${shown.text}</b><br>${shown.hint}`, 'Onward');
      }
      // after a milestone worth losing sleep over: back up (unless they did in the last half hour)
      const why = BACKUP_AFTER[g.id];
      if (why && this.backupDue()) this.ui.backupPrompt(why);
    }
  }

  /** Nobody has backed this save up in the last half hour. */
  private backupDue() {
    return Date.now() - this.store.data.backupAt > 30 * 60_000;
  }

  /**
   * The big beats, letterboxed (data/endings.ts): the chart off the Spire, morning on the Last Summit, and the voyage's
   * end, when the seedling comes home and is planted on Driftholm's water tank.
   */
  private ending(which: EndingId, reward: number) {
    const d = this.store.data;
    const hrs = d.stats.playSec / 3600;
    const time = hrs >= 1 ? `${Math.floor(hrs)}h ${Math.round((hrs % 1) * 60)}m` : `${Math.max(1, Math.round(d.stats.playSec / 60))}m`;
    const stats: [string, string][] = [
      ['Discoveries', `${this.store.discoveryCount}/${CATALOG_ITEMS.length}`],
      ['Hauls', `${d.hauls}`],
      ['Gold earned', `${d.stats.goldEarned.toLocaleString()}`],
      ['Meters sailed', `${Math.round(d.stats.distance).toLocaleString()}`],
      ['Raiders repelled', `${d.raidersRepelled}`],
    ];
    if (d.stats.playSec > 600) stats.push(['Time at sea', time]);
    const next = GOALS[d.goal];
    const b = this.boat, f = this.foot, tree = this.env.tankTop;
    // the camera circles the place; a captain replaying the Spire's at home (an old save) watches their own boat
    const own = { x: b.x, y: 3, z: b.z, dist: 26, pitch: 0.18 };
    const shots: Record<EndingId, Shot[]> = {
      spire: [Math.hypot(b.x + 210, b.z + 1040) < 400 ? { x: -210, y: 47, z: -1040, dist: 175, pitch: 0.02, yaw: 0 } : own],
      summit: [{ x: f.x, y: groundAt(this.env.decks, f.x, f.z) + 2.2, z: f.z, dist: 15, pitch: 0.2 }],
      home: [own, { x: tree.x, y: tree.y + 1, z: tree.z, dist: 24, pitch: 0.16 }],
    };
    const script = endingScript(which, { crew: d.crew, met: d.met, reward, next: next?.text });
    this.ui.ending({
      ...script,
      lines: script.lines.map((l) => ({ ...l, onShow: l.cut ? () => this.plantSummitTree(shots[which][1]) : undefined })),
      stats: which === 'summit' ? [] : stats,
      credits: which === 'home',
      onStart: () => {
        this.narr.cutShort(); // nobody talks over this
        this.cut(shots[which][0]);
        // the sun comes up on the last two, whatever hour it was
        if (which !== 'spire') this.atmo.time = DAWN;
        audio.phrase('harbor');
      },
      onEnd: () => {
        // seen only now: a captain who closes the game half-way through gets it again (start())
        const flag = `ending_${which}`;
        if (!d.flags.includes(flag)) d.flags.push(flag);
        this.store.commit();
        if (which === 'home') this.plantSummitTree(); // skipped before she got there
        this.cine = null;
        this.camYaw = this.mode === 'sail' ? b.heading : f.heading;
        this.checkMilestones();
        if (which !== 'home' && next) this.ui.revealInfo('Captain’s Log', `Next: ${next.text}`, next.hint, 'Onward');
        else if (b.docked) this.ui.openPanel('harbor');
        if (which === 'home' && this.backupDue()) this.ui.backupPrompt('The voyage is complete');
      },
    });
  }
  /** Cut the ending's camera to a shot: at once, not a flight across the map. */
  private cut(s: Shot) {
    this.cine = s;
    if (s.yaw !== undefined) this.camYaw = s.yaw;
    this.camera.position.set(s.x - Math.sin(this.camYaw) * Math.cos(s.pitch) * s.dist, s.y + Math.sin(s.pitch) * s.dist, s.z - Math.cos(this.camYaw) * Math.cos(s.pitch) * s.dist);
  }
  /** The Summit's seedling goes in on top of the water tank (buildGrowth), for good. */
  private plantSummitTree(shot?: Shot) {
    const s = this.store;
    if (shot) this.cut(shot);
    if (s.data.flags.includes('summit_tree')) return;
    s.data.flags.push('summit_tree');
    if (s.countOwned('wild_seedling') > 0) s.consume('wild_seedling', 1);
    s.data.trophies = s.data.trophies.map((t) => (t === 'wild_seedling' && s.countOwned(t) === 0 ? null : t));
    this.buildGrowth();
    this.rebuildShip();
    const t = this.env.tankTop;
    this.sparkle.emit(new THREE.Vector3(t.x, t.y + 1.2, t.z), 60, LIVING_GREEN, 2.4, 4.2, 1.8, 2, 0.8);
    audio.discover(4);
    this.crewCheer(400);
    s.commit();
  }
  /** The Summit's seedling is spoken for until it is planted: not for sale, and not for anybody else's garden. */
  private promised(id: string) {
    if (id !== 'wild_seedling' || this.store.data.flags.includes('summit_tree')) return false;
    audio.clunk();
    this.ui.toast('Not this one. This one’s going home to Driftholm.', { icon: id, color: LIVING_GREEN, life: 3 });
    return true;
  }

  private updateHUD() {
    const s = this.store.data, st = this.store.stats;
    const lbl = this.atmo.label();
    this.ui.setStatus({
      fuel: s.fuel, fuelCap: st.fuelCap, hull: s.hull, hullMax: st.hullMax,
      clock: lbl.clock, phase: lbl.phase, weather: lbl.weather, engine: st.engine > 0, engineOn: this.engineOn, sailing: this.mode === 'sail',
    });
    const veh = this.vehicles.active === 'runner' ? { x: this.vehicles.rx, z: this.vehicles.rz } : this.vehicles.active === 'balloon' ? { x: this.vehicles.bx, z: this.vehicles.bz } : null;
    const px = veh ? veh.x : this.mode === 'sail' ? this.boat.x : this.foot.x, pz = veh ? veh.z : this.mode === 'sail' ? this.boat.z : this.foot.z;
    const range = st.radar || 160;
    const blips: { x: number; z: number; kind: string }[] = [];
    for (const site of SALVAGE_SITES) if (Math.hypot(site.x - px, site.z - pz) < range * 1.4) blips.push({ x: site.x - px, z: site.z - pz, kind: this.salvage.ready(site) ? 'site' : 'site_done' });
    // balloon marks stay on the radar after you land (loop pass Phase 4), at any distance
    for (const m of this.vehicles.marks) blips.push({ x: m.x - px, z: m.z - pz, kind: m.kind.startsWith('wreck') ? m.kind : `mark_${m.kind}` });
    if (veh) blips.push({ x: this.boat.x - px, z: this.boat.z - pz, kind: 'boat' });
    for (const r of this.raiderRun.riders) if (r.state !== 'out') blips.push({ x: r.x - px, z: r.z - pz, kind: 'raider' });
    // drifting wrecks: the Salvage Radar shows Rare and Legendary ones in colour, at full radar range
    for (const w of this.wrecks.list) {
      if (w.hauled || w.taken) continue;
      const d = Math.hypot(w.site.x - px, w.site.z - pz);
      if (st.radar && w.tier !== 'common') blips.push({ x: w.site.x - px, z: w.site.z - pz, kind: `wreck_${w.tier}` });
      else if (d < range * 1.2) blips.push({ x: w.site.x - px, z: w.site.z - pz, kind: 'wreck' });
    }
    for (const st2 of SETTLEMENTS) if (Math.hypot(st2.x - px, st2.z - pz) < range * 1.4) blips.push({ x: st2.x - px, z: st2.z - pz, kind: 'town' });
    // anything still growing shows up green: the one blip every captain turns toward
    for (const f of this.finds) if (f.def.kind === 'plant' && Math.hypot(f.x - px, f.z - pz) < range * 1.2) blips.push({ x: f.x - px, z: f.z - pz, kind: 'plant' });
    if (st.radar || this.store.hasRole('lookout')) {
      for (const c of this.caches) blips.push({ x: c.x - px, z: c.z - pz, kind: 'cache' });
      for (const r of this.raiders.positions()) blips.push({ x: r.x - px, z: r.z - pz, kind: 'raider' });
    }
    for (const cw of CASTAWAYS) if (!s.castaways.includes(cw.id) && Math.hypot(cw.x - px, cw.z - pz) < range * 1.4) blips.push({ x: cw.x - px, z: cw.z - pz, kind: 'castaway' });
    if (this.hunt.threat(400)) blips.push({ x: this.hunt.x - px, z: this.hunt.z - pz, kind: 'raider' });
    const stranger = this.strangers.now;
    if (stranger && !stranger.done) blips.push({ x: stranger.x - px, z: stranger.z - pz, kind: 'stranger' });
    this.ui.setRadar(blips, range, this.mode === 'sail' ? this.boat.heading : this.foot.heading, this.camYaw, !!st.radar);
    this.ui.setCritical(this.mode === 'sail' && s.hull < st.hullMax * 0.25);
    if (!this.dive.on) this.ui.setAfoot(this.mode === 'foot', s.quest !== 'free');
    const atSea = this.mode === 'sail' && !this.boat.docked;
    if (atSea) {
      const dock = this.nearestDock();
      const clock = this.tripRuns() && s.trip.on;
      const L = this.tripLen;
      this.ui.setTrip({ show: true, hold: holdValue(s.cargo), dock: dock.d, dockAngle: dock.angle, left: clock ? tripLeft(s.trip.t, L) : null, frac: s.trip.t / L, phase: clock ? tripPhase(s.trip.t, L) : 'calm' });
    } else this.ui.setTrip({ show: this.mode === 'foot', hold: holdValue(s.cargo), dock: null, dockAngle: 0, left: null, frac: 0, phase: 'calm' });
  }

  /** The reel is home: the sail goes up, the row of chairs has something to look at. True while there is a first showing to give. */
  private premiere(): boolean {
    const f = this.store.data.flags;
    if (!f.includes('reel') || f.includes('pictures')) return false;
    f.push('pictures');
    this.hangPictures();
    this.pictures!.premiere();
    this.cut(PICTURES_SHOT);
    this.ui.setTalking(true); // the lights go down
    this.pierShot = PICTURES_SHOT_S;
    this.narr.once('wren_pictures', 4.4);
    if (!this.narr.on) this.ui.caption(SPEAKERS.wren, VOICE_LINES.wren_pictures, 5);
    this.store.commit();
    return true;
  }
  private hangPictures() {
    if (!this.pictures && this.store.data.flags.includes('pictures')) this.pictures = new Pictures(this.scene, this.env.deckColliders);
  }

  /** a dock is under way: DOCK stays on screen through the fade, and a second tap must not dock (and bank) twice */
  private docking = false;
  private dock() {
    if (this.docking || this.boat.docked) return;
    this.docking = true;
    // the last homecoming: the pier is the scene, not the shops (they open after it)
    const last = this.store.data.quest === 'free' && GOALS[this.store.data.goal]?.id === 'g_home';
    void this.ui.fade(() => {
      this.dockPose();
      // the last chair goes up to Sprat first; the shops, the news, and anyone with something to say, wait for that
      const f = this.store.data.flags, film = !last && f.includes('reel') && !f.includes('pictures');
      const chair = !last && !!this.drowned.firstTower?.carrying, gift = chair || film, wait = ((chair ? PIER_SHOT_S : 0) + (film ? PICTURES_SHOT_S : 0)) * 1000;
      if (gift) this.ui.holdNews(true);
      const { n } = this.bankHold('Driftholm');
      this.store.data.stats.trips++;
      this.clearPickups();
      if (this.store.advanceQuest('return_harbor')) this.voyageFinale(900); // the voyage ends on the pier
      this.store.arriveHome();
      this.persistShip();
      this.store.commit();
      this.camYaw = 0.35; // look back at the town
      if (gift && !chair) this.premiere();
      else if (gift) {
        this.cut(PIER_SHOT);
        this.pierShot = PIER_SHOT_S;
      }
      if (n) this.ui.toast(`Unloaded ${n} item${n > 1 ? 's' : ''} into your harbor vault`, { color: '#4f9a95', life: 3 });
      this.store.advanceQuest('bank_haul');
      audio.phrase('harbor');
      if (gift) setTimeout(() => this.dockhandHail(), wait);
      else this.dockhandHail();
      setTimeout(() => this.crewBark('dock', { driftholm: true }, { specificOnly: true, cool: 120 }), 1400 + wait);
      setTimeout(() => this.voyageStarterOffer(), 700 + wait);
      this.demoEnd();
      if (!last && !gift) setTimeout(() => this.ui.openPanel('harbor'), 300);
    }).finally(() => (this.docking = false));
  }

  private goAshore() {
    const beach = findShore(this.boat.x, this.boat.z, SHORE_REACH);
    if (!beach) return this.say('noshore', 'No beach close enough. Sail nearer the shore.');
    // one tap: she drops her own anchor where she lies (no need to creep in, find the depth and anchor first)
    if (!this.boat.anchored) {
      this.boat.anchored = true;
      this.boat.speed = 0;
      this.boat.anchorDepth = -heightAt(this.boat.x, this.boat.z);
      audio.anchor(true);
      this.haptic(40);
      this.store.advanceQuest('anchor');
      this.persistShip();
    }
    const isl = nearestIsland(beach.x, beach.z).isl;
    const shore = clearLanding(this.env.colliders, beach, Math.atan2(isl.x - beach.x, isl.z - beach.z));
    this.ui.fade(() => {
      this.mode = 'foot';
      this.foot.x = shore.x;
      this.foot.z = shore.z;
      this.foot.landX = shore.x;
      this.foot.landZ = shore.z;
      this.foot.island = isl;
      this.foot.heading = Math.atan2(isl.x - shore.x, isl.z - shore.z);
      this.foot.vel = this.foot.speed = 0;
      this.camYaw = this.foot.heading;
      this.digsThisVisit = 0;
      this.spawnPickups(isl);
      audio.splash();
      this.store.advanceQuest('ashore');
      this.store.commit();
      if (isl.id === 'harbor') this.say('harborwalk', 'Driftholm: dock at the raft pier to visit the traders.', 5);
    });
  }

  private board() {
    this.ui.fade(() => {
      this.mode = 'sail';
      this.camYaw = this.boat.heading;
      audio.splash();
    });
  }

  private nearestFind(): FindObj | null {
    let best: FindObj | null = null;
    let bd = 3.4;
    for (const f of this.finds) {
      if (this.store.data.findsOpened.includes(f.def.id)) continue;
      if (f.def.showFlag && !this.store.data.flags.includes(f.def.showFlag)) continue;
      const d = Math.hypot(f.x - this.foot.x, f.z - this.foot.z);
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    return best;
  }

  private search() {
    const f = this.nearestFind();
    if (!f) return;
    const s = this.store;
    if (f.def.requiresUpgrade && !s.has(f.def.requiresUpgrade)) {
      audio.clunk();
      this.ui.revealInfo('Too dark', f.isl.name, f.def.requiresText ?? 'You can’t see a thing.', 'Come back with a light');
      return;
    }
    if (f.def.requiresFlag && !s.data.flags.includes(f.def.requiresFlag)) {
      audio.clunk();
      this.ui.revealInfo('Not yet', f.def.label.replace(/^\w+ the /, ''), f.def.requiresText ?? 'Not yet.', 'Hmm…');
      return;
    }
    if (f.def.requiresItem && s.countOwned(f.def.requiresItem) === 0) {
      audio.clunk();
      this.ui.revealInfo('Locked', f.def.label.replace(/^\w+ the /, ''), f.def.requiresText ?? 'It won’t budge.', 'Hmm…');
      return;
    }
    s.data.findsOpened.push(f.def.id);
    this.captain.dig();
    const where = f.isl.name;
    const pos = new THREE.Vector3(f.x, heightAt(f.x, f.z) + 0.8, f.z);
    if (f.def.kind === 'plant') {
      // lift it gently: a burst of green motes, the halo collapses, the plant comes aboard
      this.sparkle.emit(pos, 60, LIVING_GREEN, 2.4, 4.2, 1.6, 2.5, 0.8);
      this.sparkle.emit(pos, 20, '#f6e7a0', 1.5, 3, 1.2, 2, 0.5);
      audio.discover(4);
      this.scene.remove(f.obj);
      for (const l of f.def.loot) this.gain(l.id, l.n, f.isl.name, { force: true, reveal: 'none' });
      this.ui.revealLiving(f.def.loot, f.isl.name);
      if (f.isl.id === 'summit' && !s.data.flags.includes('summit_land')) s.data.flags.push('summit_land');
      s.commit();
      this.checkMilestones();
      this.haptic(40);
      return;
    }
    if (f.def.kind === 'bottle') {
      audio.splash();
      this.sparkle.emit(pos, 30, '#bff7e6', 2, 3, 1, 3, 0.5);
      this.scene.remove(f.obj);
    } else {
      if (f.def.requiresItem) {
        audio.clunk();
        this.ui.toast(`The ${item(f.def.requiresItem).name} fits!`, { icon: f.def.requiresItem });
      }
      const lid = f.lid!;
      let k = 0;
      this.anims.push((dt) => {
        k = Math.min(1, k + dt * 2);
        lid.rotation.x = -1.9 * (1 - Math.pow(1 - k, 3));
        return k < 1;
      });
      this.sparkle.emit(pos, 40, SUN_GOLD, 3, 4, 1.2, 5, 0.6);
      audio.chestOpen();
    }
    // loot: story finds always come aboard
    if (f.def.loot.length) {
      for (const l of f.def.loot) this.gain(l.id, l.n, where, { force: true, reveal: 'none' });
      this.ui.revealChest(f.def.kind === 'bottle' ? 'Message in a bottle' : f.def.label.replace(/^(Search|Open|Pry loose|Dig through) the /i, '').replace(/^./, (c) => c.toUpperCase()), f.def.loot, `Found on ${where}`);
    }
    if (f.def.fragment) {
      const frag = FRAGMENT_MAP[f.def.fragment];
      if (!s.data.fragments.includes(frag.id)) s.data.fragments.push(frag.id);
      const m = TREASURE_MAP_MAP[frag.mapId];
      const complete = m.fragments.every((x) => s.data.fragments.includes(x));
      if (complete) s.data.activeMap = m.id;
      this.ui.revealFragment(frag.id, complete);
      s.advanceQuest('find_bottle');
    }
    s.commit();
    this.checkMilestones();
    this.haptic(30);
  }

  private dig() {
    if (this.digBusy > 0) return;
    if (deckAt(this.env.decks, this.foot.x, this.foot.z)) return this.say('deck', 'Planks underfoot. Dig on the sand.');
    const h0 = heightAt(this.foot.x, this.foot.z);
    if (h0 < 0.25) return this.say('wet', 'Too wet to dig here. Try drier sand.');
    this.digBusy = 0.75;
    this.captain.dig();
    const fx = this.foot.x + Math.sin(this.foot.heading) * 0.9;
    const fz = this.foot.z + Math.cos(this.foot.heading) * 0.9;
    const s = this.store;
    s.data.stats.digs++;
    setTimeout(() => {
      audio.dig();
      this.haptic(12);
      const y = heightAt(fx, fz);
      this.dirt.emit(new THREE.Vector3(fx, y + 0.3, fz), 18, '#c9a46a', 2.2, 4, 0.8, 12, 0.4);
    }, 330);
    setTimeout(() => {
      const y = heightAt(fx, fz);
      if (this.holes.some((h) => Math.hypot(h.x - fx, h.z - fz) < 1.4)) {
        this.say('dug', 'You already dug here.', 2);
        return;
      }
      const hole = digHole();
      hole.position.set(fx, y, fz);
      hole.rotation.y = this.foot.heading;
      this.scene.add(hole);
      this.holes.push({ x: fx, z: fz, obj: hole });
      const isl = this.foot.island;
      // treasure maps
      for (const m of TREASURE_MAPS) {
        if (m.island !== isl.id || s.data.mapsCompleted.includes(m.id)) continue;
        const tx = isl.x + m.x, tz = isl.z + m.z;
        if (Math.hypot(tx - fx, tz - fz) < 2.8) {
          if (!m.fragments.every((f) => s.data.fragments.includes(f))) {
            // dug it up without the map — still yours, but you don't know what it is
          }
          this.treasure(m.id, fx, y, fz);
          return;
        }
      }
      // hidden caches
      for (const c of isl.caches) {
        if (s.data.cachesFound.includes(c.id)) continue;
        if (Math.hypot(isl.x + c.x - fx, isl.z + c.z - fz) < 2.6) {
          s.data.cachesFound.push(c.id);
          audio.clunk();
          this.sparkle.emit(new THREE.Vector3(fx, y + 0.5, fz), 30, SUN_GOLD, 2, 4, 1, 6, 0.4);
          setTimeout(() => {
            for (const l of c.loot) this.gain(l.id, l.n, isl.name, { force: true, reveal: 'card' });
            s.commit();
            this.checkMilestones();
          }, 250);
          return;
        }
      }
      // random sand finds
      const chance = 0.4 * Math.pow(0.75, this.digsThisVisit);
      this.digsThisVisit++;
      if (this.rng.next() < chance) {
        const id = weighted(() => this.rng.next(), DIG_POOL).id;
        const got = this.gain(id, 1, isl.name, { reveal: 'toast' });
        if (!got) this.say('full', 'Cargo full! Toss something or head home.', 3);
        s.commit();
        this.checkMilestones();
      } else if (this.rng.next() < 0.3) {
        this.spawnCrab(fx, y, fz);
        this.say('crab', 'Just a very annoyed crab.', 2);
      } else {
        this.say('sand', this.rng.pick(['Just sand.', 'Sand. Classic.', 'Nothing but sand and regret.', 'A pebble. You put it back.']), 1.5);
      }
    }, 520);
  }

  private spawnCrab(x: number, y: number, z: number) {
    const obj = crabMesh();
    obj.position.set(x, y, z);
    this.scene.add(obj);
    const a = this.rng.range(0, Math.PI * 2);
    this.crabs.push({ obj, vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, life: 3 });
  }

  private treasure(mapId: string, x: number, y: number, z: number) {
    const s = this.store;
    const m = TREASURE_MAP_MAP[mapId];
    const voyage = mapId === 'turtle_map' && s.data.quest === 'dig_x'; // asked now: the quest moves on while the chest is still rising
    s.data.mapsCompleted.push(mapId);
    if (s.data.activeMap === mapId) s.data.activeMap = null;
    s.data.chestsOpened++;
    const c = chestMesh(m.chestTier);
    // rise a little ahead of the captain, who steps back to admire it
    x += Math.sin(this.foot.heading) * 1.2;
    z += Math.cos(this.foot.heading) * 1.2;
    y = heightAt(x, z);
    this.foot.x -= Math.sin(this.foot.heading) * 0.8;
    this.foot.z -= Math.cos(this.foot.heading) * 0.8;
    c.root.position.set(x, y - 1.6, z);
    c.root.rotation.y = this.foot.heading + Math.PI;
    // swing the camera to a side-on view so the chest isn't hidden behind the captain
    this.camYaw = this.foot.heading + 1.1;
    this.camPitch = 0.35;
    this.lastDrag = this.t + 3;
    this.scene.add(c.root);
    audio.clunk();
    this.haptic(60);
    let k = 0;
    let phase = 0;
    this.anims.push((dt) => {
      k += dt;
      if (phase === 0) {
        const p = Math.min(1, k / 1.1);
        c.root.position.y = y - 1.6 + 1.45 * (1 - Math.pow(1 - p, 3));
        c.root.rotation.z = Math.sin(k * 30) * 0.03 * (1 - p);
        if (Math.random() < 0.5) this.dirt.emit(new THREE.Vector3(x, y + 0.2, z), 2, '#c9a46a', 2.5, 4, 0.7, 12, 0.8);
        if (p >= 1) {
          phase = 1;
          k = 0;
          audio.chestOpen();
          this.captain.pose = 'cheer';
        }
        return true;
      }
      const p = Math.min(1, k / 0.6);
      c.lid.rotation.x = -1.9 * (1 - Math.pow(1 - p, 3));
      c.glow.intensity = 6 * p;
      if (Math.random() < 0.6) this.sparkle.emit(new THREE.Vector3(x, y + 0.8, z), 3, SUN_GOLD, 1.5, 5, 1.2, 4, 0.5);
      if (k > 2.4) {
        c.glow.intensity = 2;
        if (this.captain.pose === 'cheer') this.captain.pose = 'idle';
        return false;
      }
      return true;
    });
    setTimeout(() => {
      for (const l of m.loot) this.gain(l.id, l.n, ISLAND_MAP[m.island].name, { force: true, reveal: 'none' });
      this.ui.revealChest(m.name, m.loot, m.chestTier === 'grand' ? 'A GRAND CACHE!' : 'Buried cache!');
      if (voyage) this.voyageAfterDig();
      s.advanceQuest('dig_x');
      s.commit();
      this.checkMilestones();
    }, 1900);
  }

  // ───────── update ─────────
  private update(dt: number) {
    this.t += dt;
    swayUniforms.uTime.value = this.t;
    // the camera's yaw settles first: steering is camera-relative, so the boat and the camera must agree on this
    // frame's yaw (see followYaw)
    this.followYaw(dt);
    this.updateFounder(dt);
    if (this.mode === 'sail') this.updateSail(dt);
    else this.updateFoot(dt);
    this.updateCamera(dt);
    const focus = this.camera.position;
    const pxz = this.mode === 'sail' ? this.boat : this.foot;
    if (this.started) this.updateTrip(dt);
    this.atmo.update(dt * (this.ui.panelOpen ? 0.25 : 1), pxz.x, pxz.z);
    this.applyAtmosphere();
    this.ocean.update(this.t, dt, focus);
    const day = this.ocean.uniforms.uAmbient.value as THREE.Color;
    const over = this.dive.on ? fromStreet(this.dive.u, this.dive.v) : pxz;
    this.ocean.look(this.street.update(this.t, dt, over.x, over.z, { night: this.atmo.night, storm: this.atmo.storm, day, water: STREET_WATER.set(0x0f5a5c).multiply(day), sun: this.atmo.sunDir }));
    this.dive.update(dt);
    this.sky.update(this.t, dt, focus);
    this.env.update(this.t, dt);
    this.drowned.focus.copy(focus);
    this.drowned.update(this.t, dt, this.atmo.night);
    const beat = this.drowned.firstTower?.update(this.t, dt, this.atmo.night, this.store.data.firstHauls.includes('sv_stump'), !this.ui.modalOpen, focus, this.boat, this.store.data.vessel === 'dinghy' ? this.shipRoot : null);
    if (this.drowned.firstTower) this.env.seat('sprat', this.drowned.firstTower.seat);
    this.pictures?.update(dt, this.atmo.night, this.camera.position);
    if (this.pierShot > 0) {
      // over when it has been seen, or as soon as she wants to get on
      const left = !this.boat.docked, busy = this.ui.panelOpen;
      this.pierShot = left || busy ? 0 : this.pierShot - dt;
      if (this.pierShot <= 0 && (left || busy || !this.premiere())) {
        this.pierShot = 0;
        this.cine = null;
        this.ui.setTalking(false);
        this.ui.holdNews(false);
        this.camYaw = left ? this.boat.heading : 0.35;
        if (!left && !busy) this.ui.openPanel('harbor');
      }
    }
    if (beat === 'chair') this.narr.once('wren_chair');
    // (with Wren's radio off, the same two facts in a line of text)
    if (beat && !this.narr.on) this.ui.toast(beat === 'chair' ? 'The last chair! Sprat, on the pier, has only a crate. Bring it home.' : 'Sprat has a chair at last.', { life: 5 });
    if (beat === 'row') {
      this.narr.once('wren_row', 0.2);
      this.env.delight('sprat');
    }
    if (this.started) this.traders.update(dt, this.boat.x, this.boat.z, this.talk.who && this.boat.docked ? this.talk.at : null);
    // wind you can see: faint streaks drifting downwind round the boat (fainter at night, stronger in a storm)
    this.windStreaks.update(this.t, pxz.x, pxz.z, WORLD.wind.dir, this.started ? (1 - this.atmo.night * 0.6) * (1 + this.atmo.storm * 0.8) : 0, this.camera.position);
    this.salvage.update(dt);
    if (this.started) {
      this.wrecks.update(dt);
      this.events.update(dt);
      this.strangers.update(dt);
      this.vehicles.update(dt);
      if (!this.cine) this.hunt.update(dt);
      if (!this.cine) this.summit.update(dt); // no lightning or Queen while an ending plays
      if (!this.ui.panelOpen) this.store.data.stats.playSec += dt;
    }
    if (!this.dive.on) this.raiders.update(dt);
    const street = this.overStreet();
    if (street === 'over' && !this.ui.panelOpen && this.boat.speed > 0.6) this.narr.once(this.dive.offered ? 'wren_dive' : 'wren_street', 0.3);
    if ((!this.cine || this.cine.talk) && !this.talk.who) this.narr.update(dt, { luff: this.luff, region: this.currentRegion, night: this.atmo.night, storm: this.atmo.storm, danger: this.raiders.danger, winch: this.ui.winchOpen, wave: rogue.h > 0 || this.swamping || this.salvage.swinging, helm: Math.hypot(this.ui.joy.x, this.ui.joy.y) > 0.3, engine: this.engineOn, gift: this.pierShot > 0, street, hunt: this.hunt.state });
    this.updateCompany(dt);
    for (const [id, o] of this.castawayObjs) {
      const cw = CASTAWAYS.find((c) => c.id === id)!;
      const w = this.ocean.sample(cw.x, cw.z, this.t);
      o.position.y = w.y - 0.1;
      o.rotation.z = w.dx * 0.4;
    }
    this.updateCaches(dt);
    this.foam.update(dt);
    this.flip.update(dt, this.camera, this.atmo.storm);
    this.engineSmoke.update(dt, this.mode === 'sail' && !this.boat.docked ? this.exhaust : null, Math.min(1, this.boat.speed / 9));
    this.wakeFoam.update(dt);
    this.sparkle.update(dt);
    this.dirt.update(dt);
    this.anims = this.anims.filter((a) => a(dt));
    for (const c of this.crabs) {
      c.life -= dt;
      c.obj.position.x += c.vx * dt;
      c.obj.position.z += c.vz * dt;
      c.obj.position.y = heightAt(c.obj.position.x, c.obj.position.z) + Math.abs(Math.sin(this.t * 20)) * 0.05;
      c.obj.rotation.y = Math.atan2(c.vx, c.vz) + Math.PI / 2;
      const legs = c.obj.userData.legs as THREE.Object3D | undefined;
      if (legs) legs.rotation.x = Math.sin(this.t * 28) * 0.22; // scuttle
      if (c.life <= 0) this.scene.remove(c.obj);
    }
    this.crabs = this.crabs.filter((c) => c.life > 0);
    for (const p of this.pickups) {
      p.obj.children[1].scale.setScalar(0.6 + Math.abs(Math.sin(this.t * 3 + p.x)) * 0.6);
      p.obj.rotation.y += dt * 0.5;
    }
    for (const f of this.finds) {
      if (f.obj.userData.needs && !f.obj.visible && this.store.has(f.obj.userData.needs)) f.obj.visible = true;
      if (f.obj.userData.showFlag && !f.obj.visible && this.store.data.flags.includes(f.obj.userData.showFlag)) f.obj.visible = true;
      const sp = f.obj.children.find((c) => c.userData.sparkle);
      if (sp) sp.scale.setScalar(1 + Math.abs(Math.sin(this.t * 2.5)) * 1.2);
      if (f.obj.userData.living) {
        const vx = this.mode === 'sail' ? this.boat.x : this.foot.x, vz = this.mode === 'sail' ? this.boat.z : this.foot.z;
        f.obj.visible = Math.abs(f.x - vx) < 380 && Math.abs(f.z - vz) < 380; // past this the haze has it anyway
        if (!f.obj.visible) continue;
        // a slow green heartbeat; the light shaft fades as you walk up so it never hides the plant
        const beat = 0.5 + 0.5 * Math.sin(this.t * 2.2 + f.x);
        for (const c of f.obj.children) {
          if (c.userData.halo) {
            c.scale.setScalar(1 + beat * 0.35);
            ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 + beat * 0.35;
          } else if (c.userData.shaft) {
            const px = this.mode === 'sail' ? this.boat.x : this.foot.x, pz = this.mode === 'sail' ? this.boat.z : this.foot.z;
            const near = clamp((Math.hypot(px - f.x, pz - f.z) - 4) / 26, 0, 1);
            ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (0.12 + beat * 0.2) * near;
          }
        }
        if (this.rng.next() < dt * 1.5) this.sparkle.emit(new THREE.Vector3(f.x, heightAt(f.x, f.z) + 0.4, f.z), 1, LIVING_GREEN, 0.3, 1.2, 1.6, -0.2, 1.4);
      }
    }
    // sun & shadows follow the action
    const fp = this.mode === 'sail' ? new THREE.Vector3(this.boat.x, 0, this.boat.z) : new THREE.Vector3(this.foot.x, 0, this.foot.z);
    this.sunLight.position.copy(fp).addScaledVector(this.atmo.sunDir, 100);
    this.sunLight.target.position.copy(fp);
    this.updateShipFill();
    if (this.started) {
      this.updateIslands(dt);
      this.updateQuest();
      this.updateGoals(dt);
      this.updateGuidance();
      this.updateHUD();
      this.saveTimer += dt;
      if (this.saveTimer > 8) {
        this.saveTimer = 0;
        this.persistShip();
        this.store.data.timeOfDay = this.atmo.time;
        this.store.saveNow();
      }
    }
  }

  // ── people move with the boat (HUD facelift pass): nobody stands like a post on a rolling deck ──
  private sway = { y: 0, vy: 0, heading: 0, turn: 0, speed: 0, accel: 0 };
  private helmSteer = 0;
  private helmNow = newTargets();
  /** what the crew on deck do with themselves, and how they keep their feet (game/company.ts, player/life.ts) */
  private company = new Company();
  private deck: DeckState = { rough: 0, threat: null, captain: new THREE.Vector3(), wind: new THREE.Vector3(), near: true, amount: 1 };
  private threatAt = new THREE.Vector3();
  private lookAt = new THREE.Vector3();

  /** The crew aboard and everyone ashore: what is going on around them this frame. */
  private updateCompany(dt: number) {
    if (dt <= 0) return;
    const d = this.deck, sw = this.sway, root = this.shipRoot;
    const afoot = this.mode === 'foot';
    // the wind over the deck; in a blow it carries more
    const blow = 2.4 + this.atmo.storm * 4;
    d.wind.set(Math.sin(WORLD.wind.dir) * blow, 0, Math.cos(WORLD.wind.dir) * blow);
    d.amount = this.store.data.settings.calm ? 0.5 : 1;
    this.captain.root.getWorldPosition(d.captain);
    d.captain.y += 1.6;
    d.near = !afoot || Math.hypot(d.captain.x - this.boat.x, d.captain.z - this.boat.z) < 45;
    // how hard she is throwing them about: heave, heel, a storm, or being swamped
    const hard = afoot ? 0 : clamp(Math.abs(sw.vy) * 0.32 + Math.hypot(root.rotation.x, root.rotation.z) * 1.5 + this.atmo.storm * 0.25, 0, 1);
    d.rough += (hard - d.rough) * (1 - Math.exp(-dt * (hard > d.rough ? 5 : 1.2)));
    if (this.talk.who?.hand) d.captain.copy(this.talk.at); // face to face with one of them: they talk to you, not to the wheel
    const foe = afoot ? null : this.hunt.threat(80) ?? this.raiders.threat(70);
    d.threat = foe ? this.threatAt.set(foe.x, 1.6, foe.z) : null;
    this.company.update(dt, d);
    // (whoever you are talking to in port has you standing in front of them)
    const met = !!this.talk.who && this.boat.docked;
    this.env.visitor = this.started ? (this.visitor ??= { at: d.captain, ashore: false }) : null;
    if (this.visitor) this.visitor = Object.assign(this.visitor, { at: met ? this.talk.at : d.captain, ashore: afoot || met });
    this.captain.wind = d.wind;
    if (!afoot) this.captain.look = d.threat;
  }
  private visitor: { at: THREE.Vector3; ashore: boolean } | null = null;

  /**
   * The captain at the helm rides the boat's motion like someone keeping their balance (player/ride.ts); this measures
   * what she is doing.
   */
  private swayAboard(dt: number) {
    if (dt <= 0) return;
    const sw = this.sway, root = this.shipRoot, b = this.boat;
    const k = 1 - Math.exp(-dt * 5);
    const vy = (root.position.y - sw.y) / dt;
    sw.y = root.position.y;
    sw.vy += (clamp(vy, -6, 6) - sw.vy) * k;
    const turn = angleDiff(sw.heading, b.heading) / dt;
    sw.heading = b.heading;
    sw.turn += (clamp(turn, -1.5, 1.5) - sw.turn) * k;
    const accel = (b.speed - sw.speed) / dt;
    sw.speed = b.speed;
    sw.accel += (clamp(accel, -4, 4) - sw.accel) * k;
    const roll = root.rotation.z, pitch = root.rotation.x, t = this.t;
    const calm = this.store.data.settings.calm ? 0.5 : 1;
    const cap = this.captain.root;
    cap.rotation.order = 'YXZ';
    if (this.captain.rides) {
      // the hips ride the seat exactly (she carries him through all her motion); his spine, neck and head balance
      // on top of it (player/ride.ts): lagging, swaying through and settling, the head steadying toward level
      cap.rotation.x = pitch;
      cap.rotation.z = roll;
      const seat = (this.captain.seat ??= { roll: 0, pitch: 0, heaveV: 0, turn: 0, surge: 0, speed: 0 });
      Object.assign(seat, { roll, pitch, heaveV: sw.vy, turn: sw.turn, surge: sw.accel, speed: b.speed });
      this.captain.seatAmount = calm;
      return;
    }
    // the stand-in: braced a little against the boat as one piece
    cap.rotation.x = (pitch * 0.55 + Math.sin(t * 0.8) * 0.02 - sw.accel * 0.01) * calm;
    cap.rotation.z = (roll * 0.55 + Math.sin(t * 1.1 + 1.3) * 0.03 + sw.turn * 0.08) * calm;
    cap.position.y += clamp(-sw.vy * 0.02, -0.05, 0.05) * calm;
  }

  /** Heaving to for an action tapped at speed: once she is slow enough, do it if it is still in reach. */
  private updateHeave() {
    if (this.boat.docked) this.heaveFor = null;
    if (!this.heaveFor || this.boat.speed > HEAVE_SPEED * 0.95) return;
    const id = this.heaveFor;
    this.heaveFor = null;
    if (!this.offered.has(id)) return this.say('overshot', 'Overshot. Come round for another pass.', 3);
    // a thumb still on the wheel would weigh the anchor again the moment it bites
    if (id === 'anchor') this.wheelHeld = true;
    this.action(id);
  }
  /** the action she is heaving to for, and the ones on offer this frame (disabled ones left out) */
  private heaveFor: string | null = null;
  private offered = new Set<string>();
  /** the wheel is still held from before the anchor went down: it means nothing until the thumb lifts */
  private wheelHeld = false;

  /** A weight on the line, or a knock: she leans to it and rights herself. */
  heel(rad: number) {
    this.heelKick = clamp(this.heelKick + rad * (this.store.data.settings.calm ? 0.4 : 1), -0.3, 0.3);
  }
  private heelKick = 0;
  /** A point in the boat's own frame, in the world (it moves with her roll and pitch). */
  shipPoint(local: THREE.Vector3) {
    return this.shipRoot.localToWorld(local);
  }

  /** Sail speed for a heading: unchanged, see pointOfSail.windEff. */
  private windEff(heading: number) {
    return windEff(heading, WORLD.wind.dir);
  }

  /**
   * Upwind sailing, Option A: pointing inside the no-go cone luffs the sails (visual + a flogging sound), and after a
   * few seconds the crew (or the sail itself, with no crew aboard) says so; bearing away gets a word that she's drawing
   * again. Reads the boat; changes nothing the physics uses, and uses no Math.random (the bot's seeded run is unchanged).
   */
  private updateLuff(dt: number, throttle: number, motoring: boolean) {
    const b = this.boat;
    const free = !b.docked && !b.anchored && !b.busy;
    const off = offWind(b.heading, WORLD.wind.dir);
    const target = free && this.hunt.back < 0.4 ? luffAmount(off) : 0;
    this.luff += (target - this.luff) * (1 - Math.exp(-dt * 5));
    const underSail = this.started && free && throttle > 0.05 && !motoring && !this.ui.panelOpen;
    if (underSail && target > 0.5 && !this.hunt.on) this.luffTime += dt; // (no sailing lessons while a church bell tolls)
    else this.luffTime = 0;
    if (this.luffTime > LUFF_WARN_AFTER && (this.msgCooldown.luff ?? 0) <= this.t) {
      const line = luffLine(this.store.data.crew, bearAwaySide(b.heading, WORLD.wind.dir), this.luffTips === 0);
      this.say('luff', line.text, LUFF_WARN_COOLDOWN, { color: line.color, life: this.luffTips === 0 ? 6 : 4 });
      this.luffTips++;
      this.luffWarned = true;
    }
    if (this.hunt.busy) this.luffWarned = false; // she is running before the bell, whichever way she points
    if (this.luffWarned && underSail && off > NO_GO + 0.17) {
      const line = drawingLine(this.store.data.crew);
      this.say('luff_ok', line.text, 12, { color: line.color, life: 3 });
      this.luffWarned = false;
    }
    if (!free) this.luffWarned = false;
    // the canvas flogs: short slaps while the sail luffs, quicker the harder it shakes (jitter from game time, not RNG)
    this.flapTimer -= dt;
    if (this.started && this.luff > 0.35 && this.flapTimer <= 0) {
      audio.sailFlap(this.luff);
      this.flapTimer = 0.42 - this.luff * 0.16 + (Math.sin(this.t * 7.3) * 0.5 + 0.5) * 0.18;
    }
  }

  private updateSail(dt: number) {
    const b = this.boat;
    const st = this.store.stats;
    const j = this.ui.joy;
    const mag = Math.min(1, Math.hypot(j.x, j.y));
    let throttle = 0;
    let target = b.heading;
    const canInput = this.started && !this.ui.panelOpen && !this.vehicles?.active && !this.dive.on; // a vehicle out: the boat holds position
    if (mag <= 0.18) this.wheelHeld = false;
    if (canInput && mag > 0.18 && !this.wheelHeld) {
      if (b.docked) {
        b.docked = false;
        this.tripStart();
        this.ui.toast('Cast off!', { life: 1.6 });
        audio.splash();
      }
      if (b.anchored) {
        // pushing the wheel means "go": weigh anchor instead of telling the player to find a button
        b.anchored = false;
        audio.anchor(false);
        this.ui.toast('Anchor up.', { life: 1.4 });
        this.persistShip();
      }
      {
        const F = { x: Math.sin(this.camYaw), z: Math.cos(this.camYaw) };
        const R = { x: -Math.cos(this.camYaw), z: Math.sin(this.camYaw) };
        const wx = F.x * j.y + R.x * j.x;
        const wz = F.z * j.y + R.z * j.x;
        target = Math.atan2(wx, wz);
        throttle = mag;
        this.steerTime += dt;
      }
    }
    if (b.docked && b.dockedAt === 'driftholm') this.dockPose();
    if (b.docked || b.busy || this.heaveFor || this.swamping) throttle = 0;
    const diff = angleDiff(b.heading, target);
    // her turn rate: slower at low speed, as before; the helm then pulls toward the wheel's heading and the turn builds
    // up and eases off with her weight (src/game/steering.ts)
    const turnRate = st.turn * (0.45 + 0.55 * Math.min(1, b.speed / (Math.max(st.speed, st.engine) * 0.5)));
    b.yawRate = steerStep(b.yawRate, diff, turnRate, STEER_SPIN_UP[this.store.data.vessel] ?? 0.2, dt);
    b.heading += b.yawRate * dt;
    // the bell brings a wind with it, whichever way you are running
    const eff = Math.max(this.windEff(b.heading), this.hunt.back * 0.88);
    const gust = 1 + this.atmo.storm * 0.25;
    let targetSpeed = throttle * st.speed * eff * gust * (Math.abs(diff) > 1.4 ? 0.55 : 1);
    // engine: wind-independent, burns fuel
    const s = this.store.data;
    const motoring = this.engineOn && st.engine > 0 && s.fuel > 0 && throttle > 0.05 && !b.anchored;
    if (motoring) {
      targetSpeed = Math.max(targetSpeed, throttle * st.engine * (Math.abs(diff) > 1.4 ? 0.7 : 1));
      s.fuel = Math.max(0, s.fuel - st.fuelUse * throttle * dt);
      if (s.fuel <= 0) {
        this.engineOn = false;
        this.say('nofuel', 'Out of fuel! The engine sputters out. Salvage fuel cans, refine crude, or trade for fuel.', 6, { color: '#ff6b4a' });
        audio.deny();
      }
    }
    if (this.engineOn && st.engine <= 0) this.engineOn = false;
    audio.engine(motoring ? 0.35 + throttle * 0.65 : 0, st.engine > 12);
    this.updateLuff(dt, throttle, motoring);
    // power upgrades trickle fuel back into the tank
    if (st.solar && s.fuel < st.fuelCap) s.fuel = Math.min(st.fuelCap, s.fuel + (st.solar / 60) * dt * (1 - this.atmo.night * 0.6 + this.atmo.storm * 0.5));
    // the Stormwall's gale: the deeper in, the slower (not in the Spire's lee)
    if (st.crossStorm && this.atmo.wall > 0) targetSpeed *= 1 - (1 - STORMWALL.speedMul) * this.atmo.wall * (1 - stormwallLee(b.x, b.z));
    if (this.hunt.drag) targetSpeed *= 1 - this.hunt.drag; // on Captain Sunday's chain
    const k = targetSpeed > b.speed ? 0.7 : 0.9;
    b.speed += (targetSpeed - b.speed) * (1 - Math.exp(-dt * k));
    if (b.anchored || b.busy || this.swamping) b.speed *= Math.exp(-dt * 4);
    else if (this.heaveFor) b.speed *= Math.exp(-dt * 1.6);
    this.updateHeave();
    this.updateHull(dt);

    const fx = Math.sin(b.heading), fz = Math.cos(b.heading);
    const nx = b.x + fx * b.speed * dt;
    const nz = b.z + fz * b.speed * dt;
    const draft = this.store.data.vessel === 'sloop' || this.store.data.vessel === 'brig' ? 1.2 : 0.65;
    const blocked = (x: number, z: number): string | null => {
      const h = heightAt(x, z);
      if (isReef(x, z) && h < 0.2) {
        if (!st.reef) return 'reef';
      } else if (h > -draft) return 'land';
      if (!this.store.full && swellFactor(x, z) > 0.55) return 'demo';
      if (!st.crossSwell && swellFactor(x, z) > 0.55) return 'swell';
      if (!st.crossStorm && this.atmo.wallAt(x, z) > 0.55) return 'wall';
      // the eyewall round the Last Summit: no way in without Wren's chart (moving out is always allowed)
      if (!this.store.data.flags.includes('eyewall_chart') && Math.hypot(x - SUMMIT.x, z - SUMMIT.z) < SUMMIT.eyewall && Math.hypot(x - SUMMIT.x, z - SUMMIT.z) < Math.hypot(b.x - SUMMIT.x, b.z - SUMMIT.z)) return 'eyewall';
      if (Math.hypot(x, z) > WORLD.size / 2 - 40) return 'edge';
      for (const r of this.env.boatRects) if (x > r.x0 - 0.8 && x < r.x1 + 0.8 && z > r.z0 - 0.8 && z < r.z1 + 0.8) return 'pier';
      return null;
    };
    if (!b.docked) {
      const why = blocked(nx, nz);
      if (!why) {
        this.store.data.stats.distance += Math.hypot(nx - b.x, nz - b.z);
        const px = b.x, pz = b.z;
        b.x = nx;
        b.z = nz;
        this.hullAgainstSteel(dt, px, pz, blocked);
      } else {
        // try sliding along the obstacle
        if (!blocked(nx, b.z)) b.x = nx;
        else if (!blocked(b.x, nz)) b.z = nz;
        if (b.speed > 1.5) {
          if (why === 'reef') {
            this.say('reef', 'Breakers! The reef would tear your hull apart. Marlo sells a Copper-Banded Hull…', 6);
            audio.splash(true);
            this.foam.emit(new THREE.Vector3(nx, 0.3, nz), 30, '#ffffff', 3, 4, 1, 9, 1);
          } else if (why === 'demo') {
            this.say('demo', 'The free demo ends at the edge of the Drift. The open sea is the full game.', 6, { color: SUN_GOLD });
            audio.splash(true);
            // the funnel: once a session, the edge of the Drift opens the unlock screen
            if (!this.demoEdgeShown) {
              this.demoEdgeShown = true;
              this.ui.unlockScreen('edge');
            }
          } else if (why === 'swell') {
            this.say('swell', 'The open swell is far too rough for this boat. The Scrap Trimaran could cross it.', 6);
            audio.splash(true);
          } else if (why === 'edge') {
            this.say('edge', 'Uncharted waters. Wren hasn\u2019t drawn this part of the world yet.', 6);
          } else if (why === 'land') {
            this.say('land', 'Aground! Steer back toward deeper water.', 4);
            audio.creak();
          } else if (why === 'wall') {
            this.say('wall', 'The Stormwall throws you back. Only the Ironwake Expedition Cat can survive inside it.', 6, { color: '#ff6b4a' });
            if (this.store.hasRole('mechanic')) pack.say('juno_hull', 60);
            audio.splash(true);
          } else if (why === 'eyewall') {
            const d = this.store.data;
            this.say('eyewall', d.flags.includes('summit_home') ? 'Lightning walks the water ahead. Nothing gets through without a way charted: Wren can draw one.' : 'Lightning walks the water ahead, ring after ring. Nothing gets through that blind.', 6, { color: '#f6f0c8' });
            if (this.t - this.eyewallBolt > 2.5) {
              // the wall answers: a bolt on the water ahead
              this.eyewallBolt = this.t;
              this.sky.strike(new THREE.Vector3(b.x + Math.sin(b.heading) * 30, 0, b.z + Math.cos(b.heading) * 30));
              audio.thunder(1);
            }
          }
          this.haptic(25);
        }
        b.speed *= why === 'swell' || why === 'demo' || why === 'wall' || why === 'eyewall' ? 0.2 : 0.4;
        if (why === 'eyewall') {
          // the gale off the eyewall pushes her back out
          const a = Math.atan2(b.x - SUMMIT.x, b.z - SUMMIT.z);
          b.x += Math.sin(a) * 20 * dt;
          b.z += Math.cos(a) * 20 * dt;
        }
        if (why === 'swell' || why === 'demo' || why === 'wall') {
          // push back toward the shallows
          const c = WORLD.shallowsCenter;
          const a = Math.atan2(c.x - b.x, c.z - b.z);
          b.x += Math.sin(a) * 2 * dt * 10;
          b.z += Math.cos(a) * 2 * dt * 10;
        }
      }
    }

    // float on the waves
    const w = this.ocean.sample(b.x, b.z, this.t);
    const L = this.ship.length;
    const fwdSlope = (w.dx * fx + w.dz * fz);
    const sideSlope = (w.dx * fz - w.dz * fx);
    if (this.jumpV > 0 || this.jumpY > 0) {
      this.jumpY += this.jumpV * dt;
      this.jumpV -= 16 * dt;
      if (this.jumpY <= 0) {
        if (this.jumpV < -3) this.foam.emit(new THREE.Vector3(b.x, w.y + 0.3, b.z), 30, '#ffffff', 3, 4, 1.1, 8, 1.5);
        this.jumpY = 0;
        this.jumpV = 0;
      }
    }
    const sunk = smoothstep(0, 1, this.foundering);
    this.shipRoot.position.set(b.x, w.y + 0.05 + this.jumpY - sunk * (0.8 + L * 0.16), b.z);
    this.shipRoot.rotation.order = 'YXZ';
    this.shipRoot.rotation.y = b.heading;
    // pitch and roll ease toward the wave slope (and the heel into a turn) at a rate in time, not per frame: the
    // old fixed 10 %/frame stepped unevenly on uneven frames and ran twice as stiff on 120 Hz screens. 6.32/s is
    // exactly the old 10 %/frame at 60 fps.
    const ease = 1 - Math.exp(-dt * 6.32);
    this.shipRoot.rotation.x = lerp(this.shipRoot.rotation.x, -fwdSlope * (8 / L) * 0.6 - sunk * 0.34, ease);
    this.shipRoot.rotation.z = lerp(this.shipRoot.rotation.z, sideSlope * (8 / L) * 0.6 + clamp(diff, -0.5, 0.5) * 0.12 * Math.min(1, b.speed / 4) + this.heelKick + sunk * 0.3, ease);
    this.heelKick *= Math.exp(-dt * 2.6);

    // sails swing with the wind
    const rel = angleDiff(b.heading, WORLD.wind.dir);
    const swing = clamp(-Math.sin(rel) * 0.9, -1.0, 1.0);
    const sailEase = 1 - Math.exp(-dt * 3.08); // the old 5 %/frame at 60 fps, in time
    // a luffing sail flogs: it swings from side to side round the mast, visible from the stern camera (from #47)
    const flog = this.luff * Math.sin(this.t * 3.4) * 0.32;
    // (`rest`: a sail that sets athwartships at rest, as the barge's sign gantries do, like a yard)
    for (const sail of this.ship.sails) sail.rotation.y = lerp(sail.rotation.y, Math.PI / 2 + (sail.userData.rest ?? 0) + swing + flog, sailEase);
    animateShip(this.ship, this.t, b.anchored || b.docked ? 0.15 : clamp(b.speed / st.speed, 0, 1) * eff, this.luff, rel);

    // anchor visuals
    const a = this.ship.anchor;
    const targetY = b.anchored ? -Math.min(4, b.anchorDepth) : this.ship.anchor.userData.restY ?? (this.ship.anchor.userData.restY = a.position.y);
    a.position.y = lerp(a.position.y, targetY, dt * 3);
    this.ship.rope.visible = b.anchored;
    if (b.anchored) {
      const rest = a.userData.restY as number;
      this.ship.rope.position.set(a.position.x, (rest + a.position.y) / 2 + 0.3, a.position.z);
      this.ship.rope.scale.y = Math.max(0.1, rest - a.position.y + 0.3);
    }

    // captain in the boat
    this.captain.pose = 'sit';
    const seat = this.ship.seat.clone();
    this.shipRoot.localToWorld(seat);
    this.captain.root.position.copy(seat);
    this.captain.root.rotation.y = b.heading;
    this.swayAboard(dt); // sets how the seat moves before the captain balances on it
    // hands on the helm: the tiller (or the hands on the wheel rim) follows the turn she is making
    const steer = clamp(this.sway.turn / 0.55, -1, 1);
    this.helmSteer += (steer - this.helmSteer) * (1 - Math.exp(-dt * 7));
    if (this.ship.tiller) this.ship.tiller.rotation.y = tillerAngle(this.ship.helm, this.helmSteer);
    if (this.ship.wheel) this.ship.wheel.rotation.z = -this.helmSteer * (this.ship.helm.wheel?.turn ?? 0);
    this.captain.helm = helmTargets(this.ship.helm, this.helmSteer, this.captain.root.scale.x, this.helmNow, this.shipRoot.rotation.z, this.sway.vy, this.t);
    this.captain.update(dt, 0);

    const wl = this.ship.waterline;
    const dry = Math.max(0.01, 1 - sunk * 1.3); // the water the hull keeps out closes over her as she goes
    this.ocean.setHull(b.x, b.z, b.heading, wl.halfLen * dry, wl.halfBeam * dry, wl.twin, clamp(b.speed / 9, 0, 1));
    const rf = MIRROR[this.store.data.vessel] ?? MIRROR.dinghy;
    this.ocean.setReflection(wl.halfLen * rf.len, wl.halfBeam + wl.twin, rf.height, 1 - this.atmo.storm * 0.6, rf.tint);

    // wake trail in the water + foam spray
    if (b.speed > 1.2) {
      const stern = this.ship.wake.clone();
      this.shipRoot.localToWorld(stern);
      this.ocean.addWake(stern.x, stern.z, Math.min(1, b.speed / 9), dt);
    }
    // Spray and wake puffs are camera-facing sprites drawn at their centre's depth, so a puff that starts on the hull
    // (or that the hull sails into) paints over it. Every puff starts clear of the hull by more than half a sprite and
    // moves away from it: stern foam spawns behind the transom and drifts aft, bow spray leaves each side of the bow
    // carrying the boat's speed so the hull doesn't overtake it.
    const clear = WAKE_PUFF * 0.6;
    const vel = new THREE.Vector3(fx * b.speed, 0, fz * b.speed);
    if (motoring) this.exhaust = this.shipRoot.localToWorld(this.ship.wake.clone().add(new THREE.Vector3(0.25, 0.95, 0.1)));
    else this.exhaust = null;
    if (motoring && Math.random() < 0.5) {
      const ex = this.ship.wake.clone().add(new THREE.Vector3(0, 0.4, -0.35 - clear));
      this.shipRoot.localToWorld(ex);
      this.wakeFoam.emitVel(ex, 1, SPRAY, new THREE.Vector3(-fx * 0.8, 0.9, -fz * 0.8), 0.4, 0.45, 2, 0.2);
    }
    // wake foam
    if (b.speed > 1) {
      const stern = this.ship.wake.clone().add(new THREE.Vector3(0, 0, -clear - 0.35)); // past the rudder blade too
      this.shipRoot.localToWorld(stern);
      if (Math.random() < b.speed * 0.25)
        // churn kicked up at the transom only: short-lived, so it never lies on the water as a string of white pearls
        // (the trail itself is the ocean shader's foam ribbon)
        this.wakeFoam.emitVel(new THREE.Vector3(stern.x, w.y + 0.1, stern.z), 1, SPRAY, new THREE.Vector3(-fx * 0.6, 0.6, -fz * 0.6), 0.35, 0.32, 1, 0.4);
      if (Math.random() < b.speed * 0.15) {
        // one side of the bow at a time, thrown outward; on the Ironwake, the outer side of a hull
        const side = Math.random() < 0.5 ? -1 : 1;
        const halfW = this.store.data.vessel === 'ironwake' ? 1.15 : this.ship.beam;
        // (a blunt bow, the barge's, throws it from ahead of the headlog instead: `bowSpray`)
        const bs = this.ship.bowSpray;
        const x = (bs ? bs[0] : this.ship.beam - halfW + halfW * 0.45 + clear) * side;
        const bow = new THREE.Vector3(x, 0, bs ? bs[1] : L * 0.4);
        this.shipRoot.localToWorld(bow);
        const out = new THREE.Vector3(side, 0, 0).applyQuaternion(this.shipRoot.quaternion).setY(0).normalize(); // outward, world
        this.wakeFoam.emitVel(new THREE.Vector3(bow.x, w.y + 0.2, bow.z), 1, SPRAY, vel.clone().multiplyScalar(0.9).addScaledVector(out, 1.4).setY(1), 0.25, 0.6, 4, 0.2);
      }
      // bow slamming into a swell at speed: a flipbook sheet of spray thrown off one side, well clear of the hull
      const swell = Math.max(swellFactor(b.x, b.z), this.atmo.storm);
      if (this.flip.quality === 'high' && b.speed > 5 && swell > 0.3 && Math.random() < dt * swell * 1.2) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const p = this.shipRoot.localToWorld(new THREE.Vector3((this.ship.beam + 1.6) * side, 0, L * 0.38));
        this.flip.burst('splash', p.setY(w.y + 0.9), 2.4, 2.4, 0.75);
      }
    }

    this.proxTimer -= dt;
    if (this.proxTimer <= 0) {
      this.proxTimer = 0.5;
      let bell = Infinity, wreck = Infinity;
      for (const p of this.drowned.bells) bell = Math.min(bell, Math.hypot(p.x - b.x, p.z - b.z));
      wreck = this.drowned.hazards.clearance(b.x, b.z, 40);
      audio.proximity(bell, wreck);
    }
    audio.ambience(dt, b.speed, false, Math.max(swellFactor(b.x, b.z), this.atmo.storm), this.currentRegion, this.atmo.storm);
    pack.music(this.currentRegion, Math.max(this.raiders.danger, this.raiderRun.active ? 0.8 : 0, pack.hunted ? 1 : 0), this.atmo.night, this.atmo.storm);
    this.ui.setSpeed(this.started ? b.speed * 1.4 : null, -angleDiff(this.camYaw, WORLD.wind.dir), eff, motoring, {
      heading: -angleDiff(this.camYaw, b.heading),
      point: pointOfSail(this.hunt.back > 0.4 ? Math.PI * 0.75 : offWind(b.heading, WORLD.wind.dir)),
      luff: this.luff,
      still: b.docked ? 'moored' : b.anchored ? 'at anchor' : b.busy || this.heaveFor ? 'hove to' : throttle < 0.05 && b.speed < 0.35 ? 'adrift' : null,
    });
    this.ui.setDigMeter(null);

    // contextual actions
    if (!this.started || this.swamping) return this.ui.setActions([]);
    const acts: Action[] = [];
    if (this.vehicles.active) return this.ui.setActions(this.vehicleActions());
    if (this.dive.on) return this.ui.setActions(this.dive.state === 'swim' ? [{ id: 'dive_up', icon: 'dive', label: 'HAUL UP', glow: this.dive.air < DIVE.low, quiet: this.dive.air >= DIVE.low }] : []);
    const q = this.store.data.quest;
    if (b.docked) {
      const sett = SETTLEMENT_MAP[b.dockedAt];
      acts.push({ id: 'harbor', icon: 'anchor', label: `${sett && sett.id !== 'driftholm' ? sett.name.toUpperCase() : 'HARBOR'}`, glow: ['upgrade', 'return_harbor', 'bank_haul'].includes(q) });
    } else {
      const pierD = Math.hypot(b.x - this.env.pierTip.x, b.z - this.env.pierTip.z);
      if (pierD < 18 && !this.hunt.last) acts.push({ id: 'dock', icon: 'anchor', label: 'DOCK', glow: true });
      for (const st2 of SETTLEMENTS) {
        if (st2.id === 'driftholm') continue;
        if (Math.hypot(b.x - st2.x, b.z - st2.z) < dockReach(st2) + this.ship.beam) acts.push({ id: `dock:${st2.id}`, icon: 'anchor', label: `DOCK AT ${st2.name.toUpperCase()}`, glow: true });
      }
      // the harpoon (loop pass Phase 1): a timing ring at a chasing raider, or a drifting cache out of hook reach
      const riderNear = this.raiderRun.nearest(st.harpoon * 1.4);
      if (!this.harpoonBusy && this.hunt.inReach()) acts.push({ id: 'harpoon', icon: 'harpoon', label: 'HARPOON SUNDAY', glow: true });
      else if (st.harpoon && !this.harpoonBusy && this.aimAtQueen()) acts.push({ id: 'harpoon', icon: 'harpoon', label: 'HARPOON THE QUEEN', glow: this.summit.queenExposed });
      else if (st.harpoon && !this.harpoonBusy && (this.raiders.inRange() || riderNear || this.harpoonCache())) acts.push({ id: 'harpoon', icon: 'harpoon', label: this.raiders.inRange() || riderNear ? 'HARPOON RAIDER' : 'HARPOON CACHE', glow: true });
      const site = this.salvage.siteInReach();
      if (site && !b.anchored) {
        const ready = this.salvage.ready(site);
        const heavyBlocked = (site.heavy && !st.salvage) || (!!site.requiresFlag && !this.store.data.flags.includes(site.requiresFlag));
        const note = !ready ? `Empty · back\u00a0in\u00a0${Math.max(1, Math.ceil(this.salvage.cooldown(site) / 60))}m`
          : site.heavy && !st.salvage ? 'Needs a Salvage Crane'
          : heavyBlocked ? 'Can’t get at it yet'
          : this.heaveFor === 'salvage' ? 'Heaving to…' : site.name;
        acts.push({ id: 'salvage', icon: 'hook', label: 'SALVAGE', note, glow: ready && !heavyBlocked, disabled: !ready || heavyBlocked });
      }
      for (const cw of CASTAWAYS) {
        if (this.store.data.castaways.includes(cw.id)) continue;
        if (Math.hypot(b.x - cw.x, b.z - cw.z) < 12 + this.ship.beam) acts.push({ id: `rescue:${cw.id}`, icon: 'ring', label: 'RESCUE', glow: true });
      }
      if (this.dive.offered) acts.push({ id: 'dive', icon: 'dive', label: 'DIVE', note: this.heaveFor === 'dive' ? 'Heaving to…' : 'Harbour Street', glow: true });
      if (this.strangers.inReach()) acts.push({ id: 'hail', icon: 'crew', label: 'HAIL', glow: true });
      for (const m of SEA_MARKS) {
        if (this.store.data.flags.includes(`found_${m.id}`)) continue;
        if (Math.hypot(b.x - m.x, b.z - m.z) < 24 + this.ship.beam) acts.push({ id: `mark:${m.id}`, icon: 'lens', label: 'INVESTIGATE', glow: true });
      }
      this.shoreTimer -= dt;
      if (this.shoreTimer <= 0) {
        this.shoreTimer = 0.4;
        this.shoreCache = findShore(b.x, b.z, SHORE_REACH);
      }
      const depth = -heightAt(b.x, b.z);
      if (b.anchored) {
        if (this.shoreCache) acts.push({ id: 'ashore', icon: 'shore', label: 'GO ASHORE', glow: q === 'ashore' && b.anchored });
        acts.push({ id: 'raise', icon: 'anchor', label: 'RAISE ANCHOR', quiet: true });
      } else if (pierD >= 18 && (this.shoreCache || depth < 10)) {
        // a beach in reach: one tap lands you (she anchors herself). ANCHOR alone is still there to hold her at sea.
        if (this.shoreCache && !this.hunt.busy) acts.push({ id: 'ashore', icon: 'shore', label: 'GO ASHORE', glow: true });
        if (depth <= 10 && !this.hunt.busy) acts.push({ id: 'anchor', icon: 'anchor', label: 'ANCHOR', glow: q === 'ashore', quiet: q !== 'ashore', note: this.heaveFor === 'anchor' ? 'Heaving to…' : undefined });
      }
      if (this.word) acts.push({ id: 'listen', icon: 'crew', label: `HEAR ${CREW_MAP[this.word.who].name.split(' ')[0].toUpperCase()}`, quiet: true });
      // what is in reach right now comes first, under the thumb; the vehicles and the anchor wait their turn above it
      if (!b.anchored) {
        const idle = acts.findIndex((a) => a.id === 'anchor');
        const veh: Action[] = [];
        // the vehicles (loop pass Phase 4): one button out, one button back
        if (this.vehicles.canLaunchRunner()) veh.push({ id: 'launch_runner', icon: 'runner', label: 'LAUNCH RUNNER', quiet: true });
        if (this.vehicles.canLaunchBalloon()) veh.push({ id: 'go_up', icon: 'balloon', label: 'GO UP', quiet: true });
        acts.splice(idle < 0 || acts[idle].glow ? acts.length : idle, 0, ...veh);
      }
    }
    this.offered = new Set(acts.filter((a) => !a.disabled).map((a) => a.id));
    this.ui.setActions(acts);
  }

  /** A heel strike from the gait: the sound of the ground underfoot, and a splash when wading in the shallows. */
  private footfall(side: 1 | -1, run: number) {
    if (this.mode !== 'foot') return;
    const f = this.foot;
    // the striking foot, a little ahead of the body and to its side
    const fx = f.x + Math.sin(f.heading) * 0.25 + Math.cos(f.heading) * 0.09 * side;
    const fz = f.z + Math.cos(f.heading) * 0.25 - Math.sin(f.heading) * 0.09 * side;
    const h = heightAt(fx, fz);
    const wet = h < 0.12;
    audio.footstep(wet ? 'wet' : 'sand', run);
    if (wet) this.foam.emit(new THREE.Vector3(fx, Math.max(h, 0) + 0.05, fz), 3 + Math.round(run * 5), '#e8efe9', 1 + run * 1.5, 1.6 + run, 0.5, 7, 0.25);
  }

  private updateFoot(dt: number) {
    const f = this.foot;
    const j = this.ui.joy;
    const mag = Math.min(1, Math.hypot(j.x, j.y));
    // Momentum: the stick sets a target speed and direction; the captain accelerates, decelerates and turns at
    // human rates and always moves the way they face (no sideways gliding while the body catches up).
    let target = 0, want = f.heading;
    if (mag > 0.15 && this.digBusy <= 0 && !this.ui.panelOpen) {
      const F = { x: Math.sin(this.camYaw), z: Math.cos(this.camYaw) };
      const R = { x: -Math.cos(this.camYaw), z: Math.sin(this.camYaw) };
      const wx = F.x * j.y + R.x * j.x;
      const wz = F.z * j.y + R.z * j.x;
      const dir = (want = Math.atan2(wx, wz));
      const m = (mag - 0.15) / 0.85;
      target = FOOT_MIN + (FOOT_MAX - FOOT_MIN) * Math.pow(m, 1.5);
      const off = angleDiff(f.heading, dir);
      // a hard reversal at speed: plant and pivot rather than spinning on the spot
      if (Math.abs(off) > 2.2 && f.vel > 2) target *= 0.25;
      const maxTurn = (15 - 7 * Math.min(1, f.vel / FOOT_MAX)) * dt;
      f.heading += clamp(off, -maxTurn, maxTurn);
    }
    f.vel += clamp(target - f.vel, -FOOT_DECEL * dt, FOOT_ACCEL * dt);
    if (f.vel < 0.02 && target === 0) f.vel = 0;
    const ox = f.x, oz = f.z;
    if (f.vel > 0) {
      let nx = f.x + Math.sin(f.heading) * f.vel * dt;
      let nz = f.z + Math.cos(f.heading) * f.vel * dt;
      // stay out of deep water, and on the pier's planks once aboard them: its edges hold, and it is boarded from the
      // beach at its root, never climbed out of the sea (world/decks.ts)
      const decks = this.env.decks;
      const ok = (x: number, z: number) => canWalk(decks, f.x, f.z, x, z);
      if (!ok(nx, nz)) {
        if (ok(nx, f.z)) nz = f.z;
        else if (ok(f.x, nz)) nx = f.x;
        else {
          const deep = !deckAt(decks, nx, nz) && heightAt(nx, nz) < -WADE_DEPTH;
          nx = f.x;
          nz = f.z;
          if (target > 0 && deep) this.say('water', 'Too deep to wade. Head back to your boat to sail.', 4);
        }
      }
      // rocks, walls and huts push back, and on the pier its barrels, crates, bollards and people
      const onDeck = !!deckAt(decks, nx, nz);
      for (const list of [this.env.colliders, this.env.deckColliders]) {
        if (list === this.env.deckColliders && !onDeck) break;
        for (const c of list) {
          const dx = nx - c.x, dz = nz - c.z;
          const d = Math.hypot(dx, dz);
          const min = c.r + 0.45;
          if (d < min && d > 0.0001) {
            nx = c.x + (dx / d) * min;
            nz = c.z + (dz / d) * min;
          }
        }
      }
      // a push never shoves the captain off the pier's edge or into deep water
      if (!ok(nx, nz)) {
        nx = f.x;
        nz = f.z;
      }
      f.x = nx;
      f.z = nz;
    }
    // the legs animate at the speed actually covered, so pushing against a rock doesn't run on the spot
    const covered = dt > 0 ? Math.hypot(f.x - ox, f.z - oz) / dt : 0;
    f.vel = Math.min(f.vel, covered + FOOT_ACCEL * dt * 2);
    f.speed += (covered - f.speed) * (1 - Math.exp(-dt * 20));
    const moving = f.speed > 0.15;
    this.digBusy -= dt;
    // the feet on the planks over the pier (not the sand under it), else on the ground
    const h = groundAt(this.env.decks, f.x, f.z);
    this.captain.root.position.set(f.x, Math.max(h, -0.75) - 0.02, f.z);
    this.captain.root.rotation.set(0, f.heading, 0); // on land: no boat motion to ride
    // eyes go first: to whoever is there to talk to, else the way the stick points, before the body has come round
    const face = this.env.company(f.x, f.z);
    if (face) this.captain.look = this.lookAt.copy(face);
    else if (mag > 0.15 && this.digBusy <= 0) this.captain.look = this.lookAt.set(f.x + Math.sin(want) * 9, this.captain.root.position.y + 1.5, f.z + Math.cos(want) * 9);
    else this.captain.look = null;
    if (this.captain.pose !== 'dig' && this.captain.pose !== 'cheer') this.captain.pose = moving ? 'walk' : 'idle';
    if (moving && this.captain.pose === 'cheer') this.captain.pose = 'walk';
    this.captain.update(dt, f.speed);

    // boat keeps bobbing at anchor
    const b = this.boat;
    const w = this.ocean.sample(b.x, b.z, this.t);
    this.shipRoot.position.set(b.x, w.y + 0.05, b.z);
    animateShip(this.ship, this.t, 0.15);

    // pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      if (Math.hypot(p.x - f.x, p.z - f.z) < 1.6) {
        const got = this.gain(p.id, 1, f.island.name, { reveal: this.store.data.discoveries[p.id] ? 'toast' : 'toast' });
        if (got) {
          this.sparkle.emit(p.obj.position.clone().setY(p.obj.position.y + 0.4), 16, '#fff3b0', 1.5, 3, 0.8, 4, 0.3);
          this.scene.remove(p.obj);
          this.pickups.splice(i, 1);
          this.store.commit();
          this.checkMilestones();
          this.haptic(10);
        } else this.say('full', 'Cargo full! Toss something in CARGO, or head home to unload.', 4);
      }
    }

    // shovel sense
    const isl = f.island;
    let best = Infinity;
    for (const m of TREASURE_MAPS) {
      if (m.island !== isl.id || this.store.data.mapsCompleted.includes(m.id)) continue;
      best = Math.min(best, Math.hypot(isl.x + m.x - f.x, isl.z + m.z - f.z));
    }
    for (const c of isl.caches) {
      if (this.store.data.cachesFound.includes(c.id)) continue;
      best = Math.min(best, Math.hypot(isl.x + c.x - f.x, isl.z + c.z - f.z));
    }
    if (best < 13) {
      const heat = 1 - best / 13;
      this.ui.setDigMeter(heat, best < 2.6 ? 'Your shovel is twitching! DIG!' : best < 6 ? 'The sand feels loose here…' : 'Something’s buried nearby…');
    } else this.ui.setDigMeter(null);

    audio.ambience(dt, 0, true, 0, this.currentRegion);
    pack.music(this.currentRegion, 0);
    this.ui.setSpeed(null, 0, 1);

    const acts: Action[] = [];
    const find = this.nearestFind();
    const q = this.store.data.quest;
    if (find) acts.push({ id: 'search', label: find.def.kind === 'plant' ? 'TAKE IT ABOARD' : find.def.requiresUpgrade ? (this.store.has(find.def.requiresUpgrade) ? 'LIGHT IT UP' : 'LOOK INSIDE') : find.def.kind === 'bottle' ? 'OPEN BOTTLE' : 'SEARCH', icon: find.def.kind === 'plant' ? 'sprout' : find.def.requiresUpgrade ? 'torch' : 'lens', glow: true });
    acts.push({ id: 'dig', icon: 'shovel', label: 'DIG', glow: q === 'dig_x' && best < 2.6, quiet: q === 'find_bottle' });
    // the way back aboard is always one tap, as going ashore is: beside the landing it is BOARD, further off the
    // captain is rowed back to her (the marker shows the landing, where she lies off the beach)
    const boatD = Math.hypot(f.landX - f.x, f.landZ - f.z);
    acts.push({ id: 'board', icon: 'sail', label: boatD < 7 ? 'BOARD' : 'BACK TO BOAT', glow: q === 'return_harbor' });
    this.ui.setActions(acts);
  }

  /**
   * The follow camera swings round behind the boat (or the captain on foot). This runs at the START of the frame,
   * before steering: the stick is read relative to camYaw, and the heading is then rate-limited toward that target.
   * When the yaw was updated after steering (in updateCamera), each frame's heading moved by the camera's swing of
   * the PREVIOUS frame while the clock moved by this frame's dt, so on uneven frame times (every phone) a turning
   * boat stuttered against a smoothly turning camera. Same follow rates as before.
   */
  private followYaw(dt: number) {
    if (!this.started || this.showcase || this.t - this.lastDrag <= 1.5) return;
    if (this.mode === 'sail') {
      // the Iron Queen: the camera holds her past the bow, a little to one side of the mast, so her charge is something
      // you see coming. The wheel is read against the camera, so pushing it sideways runs across her lane.
      const foe = this.summit.queen;
      if (foe) {
        const want = angleDiff(this.camYaw, Math.atan2(foe.x - this.boat.x, foe.z - this.boat.z) + FOE_SIDE);
        const most = (foe.state === 'charge' ? 0.5 : 1.5) * dt; // she goes by faster than anyone would turn their head
        this.camYaw += clamp(want * (1 - Math.exp(-dt * 2.6)), -most, most);
      } else if (this.boat.speed > 0.8) this.camYaw += angleDiff(this.camYaw, this.boat.heading) * Math.min(1, dt * 0.9);
    } else if (this.foot.speed > 0.5) {
      this.camYaw += angleDiff(this.camYaw, this.foot.heading) * Math.min(1, dt * 0.6);
    }
  }

  /** Where the camera stands when it isn't on the captain (`?audition`, game/audition.ts). */
  stage: ((camera: THREE.PerspectiveCamera, dt: number) => void) | null = null;

  // ───────── face to face (game/talk.ts) ─────────
  readonly talk = new TalkShot();
  /** The view goes to whoever is talking to you, and she lies hove to while they do; `null`: back to the wheel. */
  face(who: Talker | null) {
    if (who === this.talk.who) return;
    const was = !!this.talk.who, b = this.boat;
    if (!who) {
      this.talk.close(this.camera);
      this.camCut = true;
      if (!b.docked) b.busy = false;
    } else {
      this.talk.open(who, this.ui.talkFree(), this.baseFov, this.camera.aspect, this.atmo.sunDir);
      if (!was) {
        if (!b.docked) b.busy = true;
        this.narr.cutShort(); // the radio can wait
      }
    }
    if (who?.hand) this.company.speak(who.hand, Infinity);
    else this.company.hush();
    this.ui.setTalking(!!who);
  }
  /**
   * Whoever this is, where they are now: one of the crew on deck, or somebody at their counter in the port you are lying
   * in. Undefined if there is nobody to look at (still on their way, or it is somebody else's port): then it is a card.
   */
  person(id: string): Talker | undefined {
    if (this.mode !== 'sail') return;
    const hand = this.company.hands.find((h) => h.id === id);
    if (hand) return talkerOf(hand.p, {
      hand: id, span: [1.45, 1.8], drop: 0.34, on: this.shipRoot, walls: () => solids(this.ship.group),
      heads: () => [...this.company.hands.filter((h) => h !== hand).map((h) => h.p.eyes(new THREE.Vector3())), this.captain.root.getWorldPosition(new THREE.Vector3()).setY(this.captain.root.position.y + 1.5)],
    });
    const p = this.boat.docked && (this.env.resident(id) ?? this.traders.resident(id));
    if (p) return talkerOf(p, { span: [1.45, 1.8], drop: 0.34 });
  }
  /** Somebody else has the camera for a moment (`null`: back to the captain, at once). */
  shot(by: ((camera: THREE.PerspectiveCamera, dt: number) => void) | null) {
    this.stage = by;
    if (!by) this.camCut = true;
  }
  /** the next frame's camera goes straight to where it belongs, rather than flying there */
  camCut = false;

  private updateCamera(dt: number) {
    if (this.stage) return this.stage(this.camera, dt);
    if (this.talk.who) return this.talk.camera(this.camera, dt, this.ui.talkFree(), this.baseFov, (x, z) => this.ocean.sample(x, z, this.t).y);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const target = new THREE.Vector3();
    let dist: number, pitch: number;
    let footLook = false;
    if (this.dive.on) {
      this.dive.camera(this.camera, dt, this.camCut);
      this.camCut = false;
      return;
    }
    if (!this.started) {
      // title orbit: opens on Driftholm (the scrap atoll behind the pier), then drifts round to the open sea
      if (!this.titleYawSet) {
        this.titleYawSet = true;
        this.camYaw = 0.25;
      }
      this.camYaw += dt * 0.05;
      // low and close, so your own boat rides on the water above the wordmark with the harbour behind her
      dist = 13 + this.ship.length;
      target.set(this.boat.x, 3.4, this.boat.z);
      pitch = this.camera.aspect < 1 ? 0.13 : 0.08;
    } else if (this.cine) {
      // an ending: a slow turn round the place, from well out and up
      this.camYaw += dt * (this.cine.talk ? 0.012 : 0.09);
      target.set(this.cine.x, this.cine.y, this.cine.z);
      dist = this.cine.dist;
      pitch = this.cine.pitch;
    } else if (this.showcase) {
      this.camYaw += dt * 0.22;
      target.set(this.boat.x, this.store.data.vessel === 'sloop' || this.store.data.vessel === 'brig' ? 3 : 1.2, this.boat.z);
      dist = this.ship.length * 2.1 + 4;
      pitch = 0.36;
      // drop the look-at point so the ship sits above the half-height sheet
      target.y -= dist * 0.3;
    } else if (this.mode === 'sail' && this.vehicles?.camera()) {
      const c = this.vehicles.camera()!;
      target.set(c.x, c.y, c.z);
      dist = c.dist;
      pitch = c.pitch;
    } else if (this.mode === 'sail') {
      this.foeCam += ((this.summit.queen ? 1 : this.hunt.back * 0.62) - this.foeCam) * (1 - Math.exp(-dt * 1.6));
      // Captain Sunday: she keeps to one side of the picture, and he has the other
      const lean = this.hunt.lean * (3 + this.hunt.half * 0.35);
      target.set(this.boat.x + Math.cos(this.camYaw) * lean, 1.5 + this.foeCam * 2.5, this.boat.z - Math.sin(this.camYaw) * lean);
      dist = this.camDist * this.zoom * (1 + this.foeCam * 0.3);
      pitch = this.camPitch + this.foeCam * 0.2; // over the deck, to where she is
      if (this.foeCam > 0.5) pitch = pitchOver(this.env.colliders, target, this.camYaw, pitch, dist);
    } else {
      // on foot (art-direction pass): a lower, closer camera than at sea. The old 0.42 rad pitch at 10 m filled the
      // lower half of a portrait screen with bare sand; now the captain sits in the lower third and the look-at point
      // rides ahead of and above them, so the horizon and the next point of interest stay in frame.
      target.set(this.foot.x, groundAt(this.env.decks, this.foot.x, this.foot.z) + 1.4, this.foot.z);
      pitch = clamp(this.camPitch * 0.68, 0.22, 0.8);
      dist = 8.6 * this.zoom;
      // a boulder, a hut or a hull behind the captain: look over it rather than film its back
      const over = pitchOver(this.env.colliders, target, this.camYaw, pitch, dist) - pitch;
      this.footLift += (over - this.footLift) * (1 - Math.exp(-dt * 4));
      pitch += this.footLift;
      footLook = true;
    }
    const cx = target.x - Math.sin(this.camYaw) * Math.cos(pitch) * dist;
    const cz = target.z - Math.cos(this.camYaw) * Math.cos(pitch) * dist;
    let cy = target.y + Math.sin(pitch) * dist;
    // Heavy seas: the low sea camera (about 6 m up behind the Ironwake) sat under the Stormwall's crests, which stand
    // up to ~10 m: the screen filled with the inside of a wave, or a crest stood between the camera and a boat down in
    // the trough. Lift the camera over the tallest crest the sea can raise where it is (an envelope, so it does not bob
    // with each wave) and over any crest in the line to the boat (as the foot camera rises over a dune), and the
    // look-at point by half as much, so the boat stays framed. Quick to rise, slow to settle. In the Drift's ordinary
    // seas neither reaches the camera and nothing moves.
    let lift = Math.max(0, crestHeight(cx, cz) + 0.6 - cy);
    if (this.started && !this.showcase && !this.cine && this.mode === 'sail') {
      const by = this.ocean.sample(target.x, target.z, this.t).y + 1;
      for (let i = 1; i <= 5; i++) {
        const k = i / 6;
        const sea = this.ocean.sample(cx + (target.x - cx) * k, cz + (target.z - cz) * k, this.t).y + 0.5;
        const lineY = cy + (by - cy) * k;
        if (sea > lineY) lift = Math.max(lift, (sea - lineY) / (1 - k));
      }
    }
    this.seaLift += (lift - this.seaLift) * (1 - Math.exp(-dt * (lift > this.seaLift ? 5 : 0.6)));
    cy += this.seaLift;
    target.y += this.seaLift * 0.5;
    if (this.mode === 'sail') target.y += Math.max(0, rogueHeight(target.x, target.z, 20)) * 0.75; // look up as a rogue wave lifts her
    cy = Math.max(cy, heightAt(cx, cz) + 1.5, 1.2);
    if (this.started && !this.showcase && (this.mode === 'foot' || this.foeCam > 0.5)) {
      // keep the captain (or the boat, with the Queen across the island from her) in sight: if a dune or hillside rises into the line from the camera to the captain,
      // lift the camera just enough to see over it
      for (let i = 1; i <= 6; i++) {
        const k = i / 7;
        const ground = heightAt(cx + (target.x - cx) * k, cz + (target.z - cz) * k) + 0.6;
        const lineY = cy + (target.y - cy) * k;
        if (ground > lineY) cy += (ground - lineY) / (1 - k);
      }
    }
    const desired = new THREE.Vector3(cx, cy, cz);
    this.camera.position.lerp(desired, this.camCut ? 1 : 1 - Math.exp(-dt * 6));
    this.camCut = false;
    if (this.shake > 0.001 && !this.store.data.settings.calm) {
      const k = this.shake * this.shake * 0.6;
      this.camera.position.x += (Math.random() - 0.5) * k;
      this.camera.position.y += (Math.random() - 0.5) * k;
      target.x += (Math.random() - 0.5) * k * 0.4;
    }
    if (footLook) {
      // look past the captain: ahead along the camera's heading and up, so they sit low in the frame (steady: the
      // offset follows camYaw, which is already smoothed, not the captain's turning)
      // (less so while it stands high to see over something: from up there the same offset would push them under the pad)
      const ahead = 1 - Math.min(this.footLift * 1.8, 0.85);
      target.x += Math.sin(this.camYaw) * 3.2 * ahead;
      target.z += Math.cos(this.camYaw) * 3.2 * ahead;
      target.y += 1.15 * ahead;
    }
    // the winch panel takes the bottom of the screen: look lower, so the boat and the catch coming up beside her ride
    // above it
    this.winchCam += ((this.ui.winchOpen ? 1 : 0) - this.winchCam) * (1 - Math.exp(-dt * 4));
    target.y -= dist * this.winchCam * (this.camera.aspect < 1 ? 0.22 : innerHeight > 500 ? 0.12 : 0);
    if (!this.started) {
      // the title's lettering has the lower half; on a phone on its side it has the whole middle, so she stands left of it
      const side = this.camera.aspect > 1 && innerHeight <= 500 ? dist * 0.62 : 0;
      target.x -= Math.cos(this.camYaw) * side;
      target.z += Math.sin(this.camYaw) * side;
      target.y -= dist * (side ? 0.06 : this.camera.aspect < 1 ? 0.24 : 0.22);
    }
    this.camera.lookAt(target);
    // speed you can feel: the lens opens a little as she gets going, and eases back when she slows (off with Calm effects)
    const rush = this.started && this.mode === 'sail' && !this.showcase && !this.cine && !this.vehicles?.active && !this.store.data.settings.calm ? Math.max(smoothstep(5, 18, this.boat.speed), this.hunt.back * 0.7) : 0;
    this.rush += (rush - this.rush) * (1 - Math.exp(-dt * 1.4));
    const fov = this.baseFov + this.rush * RUSH_FOV;
    if (Math.abs(fov - this.camera.fov) > 0.02) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }
  private rush = 0;
  private foeCam = 0;
  private winchCam = 0;
  private footLift = 0;
  private baseFov = 55;

  private updateIslands(dt: number) {
    this.islandTimer -= dt;
    if (this.islandTimer > 0) return;
    this.islandTimer = 0.5;
    const px = this.mode === 'sail' ? this.boat.x : this.foot.x;
    const pz = this.mode === 'sail' ? this.boat.z : this.foot.z;
    const { isl, d } = nearestIsland(px, pz);
    const s = this.store;
    if (d < 45 && !s.data.islandsVisited.includes(isl.id)) {
      s.data.islandsVisited.push(isl.id);
      this.ui.banner(isl.name, isl.blurb);
      audio.discover(1);
      s.commit();
    }
    const wall = this.atmo.wallAt(px, pz) > 0.5;
    const region = wall ? 'stormwall' : isl.id === 'harbor' && d < 60 ? 'harbor' : d < 150 ? isl.region : swellFactor(px, pz) > 0.5 ? 'emerald' : 'shallows';
    if (region !== this.currentRegion) {
      this.currentRegion = region;
      if ((region === 'emerald' || region === 'stormwall') && !s.data.regionsSeen.includes(region)) {
        s.data.regionsSeen.push(region);
        this.ui.banner(REGIONS[region].name, REGIONS[region].blurb);
        setTimeout(() => this.crewBark('region', { [region]: true }, { specificOnly: true, force: true }), 3500);
        s.commit();
        this.checkMilestones();
      }
    }
    // named places announce themselves the first time
    for (const poi of POIS) {
      const key = `seen_${poi.id}`;
      if (!s.data.flags.includes(key) && Math.hypot(px - poi.x, pz - poi.z) < 140) {
        s.data.flags.push(key);
        this.ui.banner(poi.name, poi.blurb ?? SETTLEMENT_MAP[poi.id]?.blurb ?? SALVAGE_SITES.find((x) => Math.hypot(x.x - poi.x, x.z - poi.z) < 60)?.blurb ?? '');
        audio.discover(2);
        if (poi.id === 'spire' && !s.data.flags.includes('reached_spire')) s.data.flags.push('reached_spire');
        setTimeout(() => this.crewBark('poi', { [poi.id]: true }, { specificOnly: true, force: true }), 3200);
        s.commit();
        this.checkMilestones();
      }
    }
    // Kai knows the sinking platform called Going Under: it was home
    const sinking = OUTPOSTS.find((o) => o.kind === 'sinking');
    if (sinking && s.hasRole('lookout') && !s.data.flags.includes('kai_going_under') && Math.hypot(px - sinking.x, pz - sinking.z) < 70) {
      s.data.flags.push('kai_going_under');
      this.crewBark('poi', { sinking: true }, { prefer: 'lookout', specificOnly: true, force: true });
    }
  }

  private updateQuest() {
    const s = this.store;
    const turtle = ISLAND_MAP.turtle;
    let changed = false;
    for (let guard = 0; guard < 4; guard++) {
      const q = s.data.quest;
      let ok = false;
      switch (q) {
        case 'leave_dock':
          ok = Math.hypot(this.boat.x - this.env.pierTip.x, this.boat.z - this.env.pierTip.z) > 35 || s.data.hauls > 0;
          break;
        case 'first_haul':
          ok = s.data.hauls > 0;
          break;
        case 'bank_haul':
          ok = this.boat.docked && this.mode === 'sail' && s.data.cargo.length === 0;
          break;
        // a save from before the loop pass may already have the bottle and the dig behind it
        case 'reach_turtle':
          ok = Math.hypot(this.boat.x - turtle.x, this.boat.z - turtle.z) < turtle.r + 60 || s.data.fragments.includes('turtle_scrap') || s.data.mapsCompleted.includes('turtle_map');
          break;
        case 'ashore':
          ok = (this.mode === 'foot' && this.foot.island.id === 'turtle') || s.data.fragments.includes('turtle_scrap') || s.data.mapsCompleted.includes('turtle_map');
          break;
        case 'find_bottle':
          ok = s.data.fragments.includes('turtle_scrap');
          break;
        case 'dig_x':
          ok = s.data.mapsCompleted.includes('turtle_map');
          break;
        case 'return_harbor':
          ok = this.boat.docked && this.mode === 'sail' && s.data.mapsCompleted.includes('turtle_map');
          break;
        case 'upgrade':
          ok = s.data.upgrades.length > 0;
          break;
      }
      if (!ok) break;
      s.advanceQuest(q);
      changed = true;
      if (s.data.quest === 'free' && !s.data.flags.includes('voyage_finale')) setTimeout(() => this.voyageFinale(), 1200);
      if (s.data.quest === 'bank_haul') setTimeout(() => this.ui.toast('It only counts once you dock. Bank it at the pier!', { color: SUN_GOLD, life: 3.5 }), 1800);
    }
    if (changed) s.commit();
  }

  private updateGuidance() {
    const s = this.store;
    const q = s.data.quest;
    const turtle = ISLAND_MAP.turtle;
    let target: { x: number; z: number; y?: number } | null = null;
    switch (q) {
      case 'leave_dock':
      case 'first_haul': {
        const tower = SALVAGE_SITES.find((x) => x.id === 'sv_stump')!;
        target = { x: tower.x, z: tower.z, y: 8 };
        break;
      }
      case 'bank_haul':
        target = this.mode === 'sail' && !this.boat.docked ? { x: this.env.pierTip.x, z: this.env.pierTip.z, y: 3 } : null;
        break;
      case 'reach_turtle':
        target = { x: turtle.x, z: turtle.z, y: 10 };
        break;
      case 'ashore':
        target = this.mode === 'sail' && !this.boat.anchored ? { x: turtle.x + 6, z: turtle.z + turtle.r + 14 } : null;
        break;
      case 'find_bottle': {
        const b = turtle.finds[0];
        target = this.mode === 'foot' ? { x: turtle.x + b.x, z: turtle.z + b.z, y: 1.5 } : { x: turtle.x, z: turtle.z, y: 10 };
        break;
      }
      case 'dig_x':
        target = this.mode === 'foot' ? null : { x: turtle.x, z: turtle.z, y: 10 };
        break;
      case 'return_harbor': {
        // home by way of the Sunken Tower: the first SALVAGE is taught on the voyage. Skip past it and the marker
        // simply moves on to the pier.
        const tower = SALVAGE_SITES.find((x) => x.id === 'sv_stump')!;
        if (this.mode === 'foot') target = { x: this.foot.landX, z: this.foot.landZ, y: 1 };
        else {
          if (Math.hypot(this.boat.x - tower.x, this.boat.z - tower.z) < 45) this.voyageTowerPassed = true;
          const kai = CASTAWAYS.find((c) => c.crew === 'kai' && !s.data.castaways.includes(c.id));
          target = kai && s.data.flags.includes('voyage_kai') ? { x: kai.x, z: kai.z, y: 4 }
            : s.data.hauls === 0 && !this.voyageTowerPassed ? { x: tower.x, z: tower.z, y: 8 } : { x: this.env.pierTip.x, z: this.env.pierTip.z, y: 3 };
        }
        break;
      }
    }
    // character arcs: one beat at a time, when its moment comes (data/arcs.ts)
    // (timed on game time, not frames: right at any frame rate)
    if (this.t >= this.beatTimer) {
      this.beatTimer = this.t + 2;
      this.checkBeats();
    }
    if (this.t >= this.sideTimer) {
      this.sideTimer = this.t + 0.5;
      this.updateSide();
    }
    if (q === 'free' && s.data.followSide && this.side && this.mode === 'sail') target = { x: this.side.x, z: this.side.z, y: 8 };
    if (q === 'free' && !target && this.mode === 'sail') {
      // the demo's Log ends at the boat it can't build: no marker to materials for her
      const g = demoLogDone(s.full, q, GOALS[s.data.goal]?.id) ? undefined : GOALS[s.data.goal];
      // build goals: the nearest salvage site with a missing material, then home to Marlo
      const build = g && goalTarget(s, g.id, this.boat, { x: this.env.pierTip.x, z: this.env.pierTip.z }, (site) => this.salvage.usable(site), (site) => this.salvage.refillIn(site));
      // first crew member: Kai's raft is free and close (the hint names him), so point there until he's aboard
      const kai = g?.id === 'g_crew' ? CASTAWAYS.find((c) => c.crew === 'kai' && !s.data.castaways.includes(c.id)) : undefined;
      // the Tidebreaker's pages: the nearest island whose page is still out there
      const page = g?.id === 'g_pages' ? this.nextPage() : null;
      if (build) target = { x: build.x, z: build.z, y: build.site ? 8 : 3 };
      else if (page) target = { x: page.x, z: page.z, y: 6 };
      else if (kai) target = { x: kai.x, z: kai.z, y: 4 };
      else if (g?.target) target = { x: g.target.x, z: g.target.z, y: 12 };
      else if (this.store.hasRole('navigator')) {
        const near = this.salvage.nearestReady(this.boat.x, this.boat.z);
        if (near) target = { x: near.x, z: near.z, y: 8 };
      }
    }
    // ashore, the marker shows the way back to the boat (where the captain landed), unless the quest has something to
    // find on this island: the bottle, or the X (the shovel's sense leads there, and a marker would mislead)
    if (this.mode === 'foot' && q !== 'find_bottle' && q !== 'dig_x') target = { x: this.foot.landX, z: this.foot.landZ, y: 1 };
    // she is the only thing in the eye worth pointing at
    const foe = this.summit.queen;
    if (foe && this.mode === 'sail') target = { x: foe.x, z: foe.z, y: 11 };
    if (this.showcase || this.ui.panelOpen) target = null;
    this.wpTarget = target;
    if (target) {
      const v = new THREE.Vector3(target.x, target.y ?? 2, target.z);
      const px = this.mode === 'sail' ? this.boat.x : this.foot.x;
      const pz = this.mode === 'sail' ? this.boat.z : this.foot.z;
      const dist = Math.hypot(target.x - px, target.z - pz);
      const ndc = v.clone().project(this.camera);
      const { w, h } = this.viewSize();
      const behind = ndc.z > 1;
      let x = (ndc.x * 0.5 + 0.5) * w;
      let y = (-ndc.y * 0.5 + 0.5) * h;
      // the marker lives in the open sea between the top HUD and the bottom controls: never on a panel
      const r = this.ui.playRect();
      const on = !behind && x > r.l && x < r.r && y - 30 > r.t && y - 30 < r.b;
      let angle = Math.PI; // pointing down at target
      if (!on) {
        const cx = (r.l + r.r) / 2, cy = (r.t + r.b) / 2;
        let dx = x - cx, dy = y - cy;
        if (behind) {
          dx = -dx;
          dy = -dy;
        }
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) dy = 1;
        const sc = Math.min((r.r - r.l) / 2 / Math.abs(dx || 0.001), (r.b - r.t) / 2 / Math.abs(dy || 0.001));
        x = cx + dx * sc;
        y = cy + dy * sc;
        angle = Math.atan2(dy, dx) + Math.PI / 2;
      } else y -= 30;
      this.ui.setWaypoint({ x, y, angle, onScreen: on }, dist);
    } else this.ui.setWaypoint(null);

    // Brass compass: points to the X of the active map
    const am = s.data.activeMap ? TREASURE_MAP_MAP[s.data.activeMap] : null;
    if (s.stats.compass && am && am.fragments.every((f) => s.data.fragments.includes(f)) && !s.data.mapsCompleted.includes(am.id) && !this.ui.panelOpen) {
      const isl = ISLAND_MAP[am.island];
      const px = this.mode === 'sail' ? this.boat.x : this.foot.x;
      const pz = this.mode === 'sail' ? this.boat.z : this.foot.z;
      const ang = Math.atan2(isl.x + am.x - px, isl.z + am.z - pz);
      const d = Math.hypot(isl.x + am.x - px, isl.z + am.z - pz);
      this.ui.setCompass(-angleDiff(this.camYaw, ang), `${am.name.split(' ').slice(-1)[0]} · ${Math.round(d)}m`);
    } else this.ui.setCompass(null);
  }
}

/** The Smiling Family: half a billboard out of the swell, its lawn bleached khaki and LIAR painted across it. */
function billboardMesh(): THREE.Object3D {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#b9c3c4'; // washed-out sky
  x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#8f8a62'; // the lawn, bleached to khaki (green is only for living things)
  x.fillRect(0, 78, 256, 50);
  x.fillStyle = '#c9a98a';
  for (const [px, h] of [[70, 46], [100, 38], [128, 30], [156, 40]]) {
    x.fillRect(px - 8, 82 - h, 16, h); // four smiling figures, reduced to silhouettes by the sun
    x.beginPath();
    x.arc(px, 74 - h, 9, 0, Math.PI * 2);
    x.fill();
  }
  x.fillStyle = '#e8e2cf';
  x.font = 'bold 20px sans-serif';
  x.fillText('A HOME FOR EVERY FAMILY', 14, 24);
  x.save();
  x.translate(128, 76);
  x.rotate(-0.12);
  x.fillStyle = '#b3341f';
  x.font = 'bold 54px sans-serif';
  x.textAlign = 'center';
  x.fillText('LIAR', 0, 18);
  x.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 0.3), [
    ...Array(4).fill(new THREE.MeshToonMaterial({ color: 0x5c5a54 })),
    new THREE.MeshToonMaterial({ map: tex }),
    new THREE.MeshToonMaterial({ color: 0x4a4740 }),
  ]);
  panel.position.y = 4.2;
  panel.rotation.z = 0.08;
  panel.castShadow = true;
  g.add(panel);
  for (const px of [-3, 3]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 6, 6), new THREE.MeshToonMaterial({ color: 0x6b4a33 }));
    post.position.set(px, 1.5, -0.3);
    g.add(post);
  }
  return g;
}
