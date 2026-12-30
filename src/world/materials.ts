// Shared toon materials + geometry helpers. Every toon surface in the game goes through `weather()`:
// a world-space shader pass that grades vertex colours into the drowned-world palette and layers
// grime, rust streaks, tide-line staining and salt crust on top, so nothing reads as clean plastic.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIGHT_RAMP, LIGHT_RAMP_FILTER, WEAR, BREAK, PLASTIC } from './style';
import { measuring } from '../state/dev';
import { markShared } from './lifecycle';
import { noiseTexture } from './skyTex';

let gradient: THREE.DataTexture | null = null;
export function toonGradient() {
  if (gradient) return gradient;
  // the style spec's soft, lifted ramp (src/world/style.ts): flat-shaded faces still read as facets, but shading
  // falls off like sun instead of stepping into a dark contour band at every terminator
  const data = new Uint8Array(LIGHT_RAMP.length * 4);
  LIGHT_RAMP.forEach((v, i) => data.set([v, v, v, 255], i * 4));
  gradient = new THREE.DataTexture(data, LIGHT_RAMP.length, 1, THREE.RGBAFormat);
  gradient.minFilter = LIGHT_RAMP_FILTER;
  gradient.magFilter = LIGHT_RAMP_FILTER;
  gradient.needsUpdate = true;
  markShared(gradient);
  return gradient;
}

const cache = new Map<string, THREE.Material>();

export function vcMat(opts: { emissive?: number; side?: THREE.Side; sway?: boolean; weather?: number; accent?: boolean } = {}) {
  const key = `vc-${opts.emissive ?? 0}-${opts.side ?? 0}-${opts.sway ? 1 : 0}-${opts.weather ?? 1}${opts.accent ? '-acc' : ''}`;
  let m = cache.get(key) as THREE.MeshToonMaterial | undefined;
  if (!m) {
    m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), side: opts.side ?? THREE.FrontSide });
    if (opts.emissive) m.emissive = new THREE.Color(opts.emissive);
    weather(m, opts.weather ?? 1, !!opts.sway, !!opts.accent);
    markShared(m);
    cache.set(key, m);
  }
  return m;
}

export function toonMat(color: THREE.ColorRepresentation, extra: Partial<THREE.MeshToonMaterialParameters> = {}, amount = 1) {
  return weather(new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...extra }), amount);
}

export const swayUniforms = { uTime: { value: 0 } };

/**
 * One light response for everything solid (the world, the boat, the people): the sun's warmth on lit faces, the sky's
 * cool blue in the shade, and a soft shoulder so pale salvage under a noon sun keeps its colour instead of clipping to
 * white (the renderer has no tone mapping; the ocean shader grades itself to match). Driven by the atmosphere each
 * frame (Game.applyAtmosphere).
 */
export const gradeUniforms = {
  uLightTint: { value: new THREE.Color(1.05, 1.0, 0.9) },
  uShadeTint: { value: new THREE.Color(0.8, 0.9, 1.08) },
  uShadeK: { value: 1 },
  /** measurement only (scripts/jury-shots.mjs): 1 = render accent plastic magenta and everything else black */
  uAccentMask: { value: 0 },
};
/** `ext`: the Jury-Rigged extension (plastic accents, the accent-mask pass). Off, the text is exactly the default's. */
const gradeFrag = (ext: boolean) => /* glsl */ `
{
  // how lit this fragment is, relative to its own albedo: the toon bands of sun + sky
  float wxAlb = max(dot(diffuseColor.rgb, vec3(0.3333)), 0.03);
  float wxLit = dot(outgoingLight, vec3(0.3333)) / wxAlb;
  float wxShade = 1.0 - smoothstep(0.5, 1.15, wxLit);
  outgoingLight *= mix(vec3(1.0), mix(uLightTint, uShadeTint, wxShade), uShadeK);
  // highlight shoulder: values past 0.72 roll off toward ~1.0 instead of clipping
  vec3 wxOver = max(outgoingLight - 0.72, 0.0);
  outgoingLight = min(outgoingLight, 0.72) + wxOver / (1.0 + wxOver * 2.6);${ext ? '\n  if (uAccentMask > 0.5) outgoingLight = vWxAcc > 0.5 ? vec3(1.0, 0.0, 1.0) : vec3(0.0);' : ''}
}
`;

const weatherCommon = (ext: boolean) => /* glsl */ `
varying vec3 vWxPos;
varying vec3 vWxNrm;
varying float vWxY; // height above the sea, for the tide line
uniform float uWeather;
uniform sampler2D uNoise;
#ifdef WX_BREAK
varying vec3 vWxAt; // the thing's own axes, in metres: broken paint belongs to it and never slides as it moves
varying vec3 vWxFace;
uniform float uBreak;
#endif
uniform vec3 uLightTint;
uniform vec3 uShadeTint;
uniform float uShadeK;${ext ? '\nuniform float uAccentMask;\nvarying float vWxAcc; // 1 on Jury-Rigged sun-faded plastic (style.ts PLASTIC_ACCENTS), 0 elsewhere' : ''}
float wxHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float wxNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wxHash(i), wxHash(i + vec3(1,0,0)), f.x), mix(wxHash(i + vec3(0,1,0)), wxHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(wxHash(i + vec3(0,0,1)), wxHash(i + vec3(1,0,1)), f.x), mix(wxHash(i + vec3(0,1,1)), wxHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

/**
 * The ground: sand, rock and mud with a surface, over the painted vertex colours (environment.ts terrainColor).
 * Wind ripples and shell grit on the flats, bedded strata on the steep faces, a wet band at the tide line that takes
 * the sky, and relief in the light itself. A handful of fetches of the baked noise (skyTex.ts); fine detail fades with distance.
 */
export const groundUniforms = { uSkyWet: { value: new THREE.Color(0.6, 0.7, 0.75) } };
let ground: THREE.Material | null = null;
export function groundMat() {
  if (ground) return ground;
  const m = weather(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }), 1, false, false, 0); // sand does not flake
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (shader, r) => {
    base.call(m, shader, r);
    shader.uniforms.uSkyWet = groundUniforms.uSkyWet;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSkyWet;\nfloat gSteep, gNear, gWet;\nvec2 gSlope;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec2 gp = vWxPos.xz, gdx = dFdx(gp), gdy = dFdy(gp);
          // one mip level for every read, worked out before the branch: the seabed (most of this mesh, seen through
          // metres of sea or not at all) takes no detail and pays for none
          float gl = log2(max(length(gdx), length(gdy)) * 256.0 + 1e-6);
          gSteep = gNear = gWet = 0.0; gSlope = vec2(0.0);
          if (vWxPos.y > -0.4) {
          float gd = distance(cameraPosition, vWxPos);
          gNear = 1.0 - smoothstep(14.0, 70.0, gd);
          gSteep = smoothstep(0.86, 0.66, vWxNrm.y);
          gSteep *= 1.0 - 0.8 * smoothstep(0.02, 0.12, diffuseColor.g - diffuseColor.r); // turf holds on where stone would show (the Last Summit)
          vec4 g1 = textureLod(uNoise, gp * 0.031, gl - 5.01), g2 = textureLod(uNoise, gp * 0.143 + 0.37, gl - 2.81);
          // wind ripples: crests a hand apart, bent by the ground, only where sand can lie
          float flatK = (1.0 - gSteep) * smoothstep(0.75, 1.3, vWxPos.y);
          float ripA = dot(gp, vec2(2.9, 1.3)) * 3.3 + g1.g * 17.0 + g2.a * 3.0;
          float rip = sin(ripA);
          // strata: beds of harder and softer stone, tilted a little, broken by the noise
          float bed = vWxPos.y * 1.15 + dot(gp, vec2(0.05, -0.03)) + g1.g * 2.2;
          float strata = gSteep <= 0.0 ? 0.0 : textureLod(uNoise, vec2(bed * 0.13, g1.a * 0.05 + 0.2), gl - 2.94).a * 0.6 + textureLod(uNoise, vec2(dot(gp, vec2(0.09, 0.09)), vWxPos.y * 0.21), gl - 2.25).g * 0.55;
          vec3 gc = diffuseColor.rgb;
          gc *= 0.95 + g1.g * 0.28;                        // broad drifts of paler and darker sand
          gc *= 1.0 + rip * 0.075 * flatK * gNear;
          gc = mix(gc, gc * vec3(0.60, 0.55, 0.50) + vec3(0.32, 0.27, 0.20) * smoothstep(0.45, 0.8, strata) * 0.62, gSteep * 0.85);
          // shell grit and pebbles, a hand across at most: pale chips and dark ones, gathered in drifts
          float chip = textureLod(uNoise, gp * 0.047, gl - 4.41).r, drift = smoothstep(0.40, 0.70, g2.g);
          float grit = (1.0 - gSteep) * gNear * drift;
          gc = mix(gc, vec3(0.72, 0.66, 0.54), smoothstep(0.86, 0.93, chip) * grit * 0.7);
          gc = mix(gc, vec3(0.13, 0.10, 0.075), smoothstep(0.14, 0.07, chip) * grit * 0.6);
          gc *= 0.94 + 0.12 * textureLod(uNoise, gp * 0.21, gl - 2.25).r;
          // the last tide: dark, wet, and shining
          gWet = (1.0 - smoothstep(0.40, 0.72, vWxPos.y + (g1.g - 0.5) * 0.35)) * smoothstep(-0.4, 0.0, vWxPos.y);
          gc *= mix(vec3(1.0), vec3(0.56, 0.57, 0.60), gWet);
          diffuseColor.rgb = mix(diffuseColor.rgb, gc, smoothstep(-0.4, -0.1, vWxPos.y));
          // relief: the slope of the same noise, felt by the light
          float e = 0.012;
          float hx = textureLod(uNoise, gp * 0.143 + 0.37 + vec2(e, 0.0), gl - 2.81).g - g2.g, hz = textureLod(uNoise, gp * 0.143 + 0.37 + vec2(0.0, e), gl - 2.81).g - g2.g;
          gSlope = -vec2(hx, hz) * 3.2 * mix(1.0, 1.8, gSteep) + vec2(2.9, 1.3) * cos(ripA) * 0.085 * flatK * gNear;
          gSlope *= 1.0 - gWet * 0.8;
          }
        }`
      )
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(gSlope.x, 0.0, gSlope.y, 0.0)).xyz * (1.0 - smoothstep(90.0, 320.0, vFogDepth)));')
      .replace(
        '#include <opaque_fragment>',
        `{
          float gf = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
          outgoingLight = mix(outgoingLight, uSkyWet, gWet * (0.10 + 0.55 * gf));
        }
        #include <opaque_fragment>`
      );
  };
  m.customProgramCacheKey = () => 'ground';
  markShared(m);
  return (ground = m);
}

/** a JS number as a GLSL float literal */
const glf = (n: number) => n.toFixed(3);

const weatherFrag = (ext: boolean) => /* glsl */ `
{
  vec3 c = diffuseColor.rgb;
  // living plants (saturated green, and nothing else is) are exempt: sun and salt bleach everything but them
  float living = smoothstep(0.16, 0.3, c.g - max(c.r, c.b));
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  // grade: bleach saturation the way sun and salt do, pull toward a warm grey-sienna base
  vec3 graded = ${ext ? `mix(vec3(lum), c, mix(0.62, ${glf(PLASTIC.keep)}, vWxAcc)) * mix(vec3(1.0, 0.95, 0.87), vec3(1.0, 0.98, 0.94), vWxAcc)` : 'mix(vec3(lum), c, 0.62) * vec3(1.0, 0.95, 0.87)'};
  vec3 P = vWxPos;
  float big = wxNoise(P * 0.21);
  float fine = wxNoise(P * 1.7 + 11.0);
  // grime: blotchy oily build-up, heavier in crevices facing down
  float grime = smoothstep(0.42, 0.95, big * 0.7 + fine * 0.45) * (0.55 + 0.45 * (1.0 - max(vWxNrm.y, 0.0)));
  graded = mix(graded, graded * vec3(${glf(WEAR.grimeFloor)}, ${glf(WEAR.grimeFloor * 0.92)}, ${glf(WEAR.grimeFloor * 0.8)}), grime * ${glf(WEAR.grimeMix)}${ext ? ` * mix(1.0, ${glf(PLASTIC.grime)}, vWxAcc)` : ''});
  // rust streaks: noise stretched vertically so it runs down walls; strongest on grey/neutral (metal) surfaces
  float streak = wxNoise(vec3(P.x * 2.3, P.y * 0.16, P.z * 2.3)) * 0.75 + fine * 0.25;
  float metal = 1.0 - smoothstep(0.08, 0.32, sat);
  float rust = smoothstep(0.58, 0.82, streak) * (0.35 + 0.65 * metal) * (1.0 - max(vWxNrm.y, 0.0) * 0.6);
  graded = mix(graded, vec3(0.40, 0.17, 0.07) * (0.7 + lum * 0.6), rust * 0.6${ext ? ` * mix(1.0, ${glf(PLASTIC.rust)}, vWxAcc)` : ''});
  // tide line: dark sea-green algae below (never black: style.ts WEAR), a crust of bone-white salt just above
  float y = vWxY;
  float algae = (1.0 - smoothstep(-0.2, 0.9, y)) * step(-6.0, y);
  graded = mix(graded, vec3(${WEAR.algae.map(glf).join(', ')}), algae * (${glf(WEAR.algaeMix)} + fine * 0.2));
  float salt = smoothstep(0.5, 1.0, y) * (1.0 - smoothstep(1.2, 2.6, y)) * smoothstep(0.45, 0.75, fine);
  #ifdef WX_LOCAL
  // no salt crust on moving things: the band is fixed to the sea, so as the boat bobs it would wash up and down over
  // the deck boards and the crew's bodies (it read as a shiny reflection)
  salt = 0.0;
  #endif
  graded = mix(graded, vec3(0.70, 0.67, 0.59), salt * 0.45);
  // sun-bleached tops
  graded = mix(graded, graded * 0.85 + vec3(0.11, 0.105, 0.09), smoothstep(0.75, 1.0, vWxNrm.y) * 0.35);
  diffuseColor.rgb = mix(c, graded, uWeather * (1.0 - living)) + c * living * 0.18;
  #ifdef WX_BREAK
  // Broken paint (style.ts BREAK). The grade above is a tint, and a tint has no edge: however strong, it only made
  // things dim, and they still looked new. Paint fails in flakes with a hard edge, down to rust or bare grey timber, and
  // the rust runs. It gathers where the sea reaches. Cloth, skin and sand are left out.
  {
    vec3 an = abs(vWxFace);
    vec2 q = an.y > max(an.x, an.z) ? vWxAt.xz : an.x > an.z ? vWxAt.zy : vWxAt.xy;
    float side = 1.0 - smoothstep(0.5, 0.85, an.y / max(length(vWxFace), 1e-4));
    float px = max(length(dFdx(vWxAt)), length(dFdy(vWxAt)));
    float lod = log2(px * 256.0 + 1e-6);
    float patchy = textureLod(uNoise, q * 0.16 + 0.17, lod - 2.64).g;
    float ragged = textureLod(uNoise, q * 0.42, lod - 1.25).a;
    float field = patchy * 0.6 + ragged * 0.4;
    #ifdef WX_LOCAL
    float splash = 1.0 - smoothstep(0.25, 1.15, vWxAt.y);
    #else
    float splash = 1.0 - smoothstep(0.6, 3.2, vWxY);
    #endif
    float edge = ${glf(BREAK.at)} - splash * ${glf(BREAK.splash)} - (1.0 - smoothstep(-0.6, -0.2, vWxFace.y)) * 0.03;
    float soft = 0.012 + min(px * 0.35, 0.05);
    float bare = smoothstep(edge, edge + soft, field);
    float lip = smoothstep(edge - 0.035, edge, field) * (1.0 - bare);
    // what is under the paint: timber (tan to brown) weathers grey, concrete (a warm mid grey) spalls and stains, and
    // everything else is sheet metal
    float hi = max(c.r, 1e-3);
    float timber = smoothstep(0.50, 0.58, (c.r - c.b) / hi) * smoothstep(0.36, 0.44, c.g / hi) * step(c.b, c.g);
    float stone = smoothstep(0.06, 0.14, (c.r - c.b) / hi) * (1.0 - smoothstep(0.50, 0.58, (c.r - c.b) / hi)) * (1.0 - smoothstep(0.42, 0.52, lum));
    float plastic = ${ext ? 'vWxAcc' : '0.0'};
    vec3 rusted = mix(vec3(0.085, 0.032, 0.016), vec3(0.30, 0.105, 0.032), smoothstep(0.30, 0.62, bare > 0.0 ? textureLod(uNoise, q * 1.9 + 0.5, lod + 0.93).a : 0.5));
    vec3 under = mix(rusted, vec3(0.20, 0.185, 0.165) * (0.6 + ragged * 0.7), timber);
    under = mix(under, c * vec3(0.50, 0.44, 0.38), stone);
    under = mix(under, c * 0.55 + 0.16, plastic);
    // rust that ran: narrow columns down the sides, each with its own length
    float col = side > 0.0 ? textureLod(uNoise, vec2(q.x * 0.47 + 0.31, q.y * 0.03), lod - 1.09).a : 0.0;
    float run = smoothstep(${glf(BREAK.runs)}, ${glf(BREAK.runs + 0.05)}, col * 0.75 + patchy * 0.25) * side * (1.0 - timber) * (1.0 - plastic);
    vec3 worn = diffuseColor.rgb;
    worn = mix(worn, worn * vec3(0.62, 0.36, 0.22) + vec3(0.035, 0.010, 0.002), run * 0.72);
    worn = mix(worn, worn * mix(vec3(0.60, 0.40, 0.28), vec3(0.72), max(timber, plastic)), lip * 0.6);
    worn = mix(worn, under, bare * mix(0.94, 0.6, max(plastic, stone * 0.8)));
    diffuseColor.rgb = mix(diffuseColor.rgb, worn, uBreak * (1.0 - living));
  }
  #endif
}
`;

/**
 * Drowned-world weathering for a toon material. `amount` 0..1 scales the whole effect (crew faces get less
 * than steel hulls). `breaks` is how much its paint flakes and rusts through (BREAK): nothing for people and cloth.
 * Composes with optional foliage sway.
 */
export function weather<M extends THREE.Material>(m: M, amount = 1, sway = false, accent = false, breaks = amount < 0.5 || (m as { map?: unknown }).map ? 0 : amount): M {
  const u = { value: amount }, uBreak = { value: breaks * BREAK.amount };
  if (breaks) m.defines = { ...(m.defines ?? {}), WX_BREAK: '' };
  // the Jury-Rigged extension compiles only into accent materials, and into everything on a `?dev=measure` visit (the
  // measurement mask has to black out untagged surfaces): normal play's shaders are exactly the default's
  const ext = accent || measuring();
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWeather = u;
    shader.uniforms.uBreak = uBreak;
    shader.uniforms.uNoise = { value: noiseTexture() };
    shader.uniforms.uLightTint = gradeUniforms.uLightTint;
    shader.uniforms.uShadeTint = gradeUniforms.uShadeTint;
    shader.uniforms.uShadeK = gradeUniforms.uShadeK;
    if (ext) shader.uniforms.uAccentMask = gradeUniforms.uAccentMask;
    if (sway) shader.uniforms.uTime = swayUniforms.uTime;
    let vs = shader.vertexShader.replace('#include <common>', `#include <common>\n${weatherCommon(ext)}${sway ? 'uniform float uTime;\nattribute float sway;' : ''}${accent ? '\nattribute float accent;' : ''}`);
    if (sway)
      vs = vs.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        float ph = wp.x * 0.15 + wp.z * 0.11;
        transformed.x += sin(uTime * 1.4 + ph) * 0.18 * sway;
        transformed.z += cos(uTime * 1.1 + ph * 1.3) * 0.12 * sway;
        transformed.y += sin(uTime * 2.0 + ph) * 0.05 * sway;`
      );
    vs = vs.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      {
        mat4 wxM = modelMatrix;
        #ifdef USE_INSTANCING
        wxM = modelMatrix * instanceMatrix;
        #endif
        vWxPos = (wxM * vec4(transformed, 1.0)).xyz;
        vWxY = vWxPos.y;
        #ifdef WX_LOCAL
        // things that move (the player's boat, crew, captain): the grime/rust/salt pattern is pinned to the model,
        // in metres, so it rides along instead of sliding over the boat as it sails through world-space noise
        vWxPos = transformed * length(wxM[0].xyz);
        #endif
        #ifdef WX_BREAK
        vWxAt = position * length(wxM[0].xyz);
        vWxFace = normal;
        #endif
        vWxNrm = normalize(mat3(wxM) * objectNormal);${ext ? `\n        vWxAcc = ${accent ? 'accent' : '0.0'};` : ''}
      }`
    );
    shader.vertexShader = vs;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${weatherCommon(ext)}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${weatherFrag(ext)}`)
      .replace('#include <opaque_fragment>', `${gradeFrag(ext)}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `weather-${sway ? 1 : 0}${accent ? '-acc' : ext ? '-jury' : ''}`;
  Object.assign(m.userData, { weather: u, breaks, accent });
  return m;
}

export function paint(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, jitter = 0, sway = 0): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const cols = new Float32Array(n * 3);
  const sw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const j = jitter ? 1 + (Math.random() - 0.5) * jitter : 1;
    cols[i * 3] = c.r * j;
    cols[i * 3 + 1] = c.g * j;
    cols[i * 3 + 2] = c.b * j;
    sw[i] = sway;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.setAttribute('sway', new THREE.BufferAttribute(sw, 1));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

/** Paint with a vertical gradient (bottom->top colors). */
export function paintGradient(geo: THREE.BufferGeometry, bottom: THREE.ColorRepresentation, top: THREE.ColorRepresentation, swayTop = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const a = new THREE.Color(bottom);
  const b = new THREE.Color(top);
  const n = g.attributes.position.count;
  const cols = new Float32Array(n * 3);
  const sw = new Float32Array(n);
  const tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = g.attributes.position.getY(i);
    const t = (y - bb.min.y) / Math.max(0.0001, bb.max.y - bb.min.y);
    tmp.copy(a).lerp(b, t);
    cols[i * 3] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
    sw[i] = t * swayTop;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.setAttribute('sway', new THREE.BufferAttribute(sw, 1));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

export function xf(geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
  const sc = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
  m.compose(new THREE.Vector3(x, y, z), q, sc);
  geo.applyMatrix4(m);
  return geo;
}

export function merge(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // the Jury-Rigged `accent` tag (plastic) survives a merge when any part carries it; otherwise it never appears
  const acc = geos.some((g) => g.attributes.accent);
  const clean = geos.map((g) => {
    const ng = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(ng.attributes)) if (!['position', 'normal', 'color', 'sway', ...(acc ? ['accent'] : [])].includes(k)) ng.deleteAttribute(k);
    if (!ng.attributes.sway) ng.setAttribute('sway', new THREE.BufferAttribute(new Float32Array(ng.attributes.position.count), 1));
    if (acc && !ng.attributes.accent) ng.setAttribute('accent', new THREE.BufferAttribute(new Float32Array(ng.attributes.position.count), 1));
    if (!ng.attributes.normal) ng.computeVertexNormals();
    return ng;
  });
  const out = mergeGeometries(clean, false);
  if (!out) throw new Error('merge failed');
  return out;
}

/** Canvas texture helper. */
export function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
