// Storm cloud you can read from across the bay (visual evolution pass): the roaming cells are towering heads with rain
// hanging under them, and the Stormwall is one turning rampart of cloud with lightning walking inside it. Both are a
// few hundred triangles and one shader over the baked noise (skyTex.ts); they were merged toon spheres (61k vertices
// a storm, and flat facets a hundred metres wide in the sky).
import * as THREE from 'three';

export type Weather = Record<'uTime' | 'uNoise' | 'uDark' | 'uLight' | 'uFlash' | 'uFogColor' | 'uFogNear' | 'uFogFar' | 'uSunDir', THREE.IUniform>;

const HEAD = /* glsl */ `
uniform float uTime, uFlash, uFogNear, uFogFar;
uniform sampler2D uNoise;
uniform vec3 uDark, uLight, uFogColor, uSunDir;
// dissolves into whatever sky is behind it instead of painting it the flat fog colour
vec4 inHaze(vec3 c, float a, float dist) {
  float f = smoothstep(uFogNear, uFogFar, dist);
  return vec4(mix(c, uFogColor, f * 0.55), a * (1.0 - f));
}
`;

const CELL_BASE = 58, CELL_H = 290, CELL_R = 158;

/**
 * One storm cell, radius 150 m at scale 1: a towering head on a flat dark shelf, and the rain it is dropping. The mesh
 * is a plain drum; the cloud's outline is cut by the shader (by height, noise and how edge-on the drum is), so it has
 * no straight edge from any side. From inside, the sky dome's own storm ceiling takes over.
 */
export function stormCell(u: Weather, seed: number): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(CELL_R, CELL_R, CELL_H, 40, 6, true).translate(0, CELL_H / 2 - 4, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...u, uSeed: { value: seed * 0.37 } },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vL, vW; varying float vScale;
      void main() { vL = position; vScale = length(modelMatrix[0].xyz); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `${HEAD}
      uniform float uSeed; varying vec3 vL, vW; varying float vScale;
      void main() {
        float dist = distance(cameraPosition, vW);
        if (dist >= uFogFar) discard; // wholly in the haze: nothing to shade
        vec2 rn = normalize(vL.xz), toCam = cameraPosition.xz - (vW.xz - vL.xz * vScale);
        // 0 at the drum's silhouette, 1 facing you
        float face = dot(rn, normalize(cameraPosition.xz - vW.xz));
        float ang = atan(vL.z, vL.x) * 0.477465, y = vL.y; // 3 tiles round
        vec2 uv = vec2(ang, y * 0.0040) + uSeed;
        float b1 = texture2D(uNoise, uv + vec2(uTime * 0.0016, 0.0)).g;
        float b2 = texture2D(uNoise, uv * vec2(3.0, 2.9) + vec2(-uTime * 0.003, b1 * 0.18)).g;
        float b3 = texture2D(uNoise, uv * vec2(7.0, 6.7) + b2 * 0.10).a;
        float n = b1 * 0.5 + b2 * 0.36 + b3 * 0.18;
        float base = ${CELL_BASE.toFixed(1)} + (b2 - 0.5) * 16.0;
        // the head: widest at the shelf, piling up toward the middle of the face you see
        float crown = 96.0 + 150.0 * smoothstep(0.05, 0.95, face) * (0.55 + b1 * 0.75) + b2 * 34.0;
        float head = smoothstep(base - 4.0, base + 5.0, y) * (1.0 - smoothstep(crown - 16.0, crown, y + b3 * 12.0));
        // in from the drum's own edge as you see it (0 at the edge, 1 at the middle): the noise only ever bites inward, so
        // the cloud always ends in billows and never in the straight side of the drum
        float inward = 1.0 - sqrt(max(0.0, 1.0 - face * face));
        head *= smoothstep(0.0, 0.06, inward - 0.34 * max(0.0, 0.80 - n) - 0.03 * smoothstep(90.0, 200.0, y));
        float above = texture2D(uNoise, uv * vec2(3.0, 2.9) + vec2(-uTime * 0.003, 0.05 + b1 * 0.18)).g;
        float toSun = dot(rn, normalize(uSunDir.xz + 1e-4)) * 0.5 + 0.5;
        float relief = clamp((b2 - above) * 1.7 + 0.45, 0.0, 1.0);
        vec3 c = mix(uDark, uLight, clamp(smoothstep(base - 6.0, base + 120.0, y + n * 40.0) * (0.45 + 0.75 * toSun) * (0.35 + relief), 0.0, 1.0));
        c += uFlash * smoothstep(0.4, 0.8, n) * vec3(0.42, 0.5, 0.6);
        // the rain: slanting shafts, thick under the shelf, torn away near the sea
        // (a whole number of tiles round the drum for each layer, or the rain shows a seam)
        float sh = texture2D(uNoise, vec2(ang * 5.0 / 3.0 + y * 0.0016 + uSeed, y * 0.0012 + uTime * 0.02)).g;
        float fine = texture2D(uNoise, vec2(ang * 8.0 + y * 0.006, y * 0.0022 + uTime * 0.09)).a;
        float rain = smoothstep(0.26, 0.86, sh * 0.82 + fine * 0.28) * mix(0.22, 0.80, smoothstep(0.0, base, y)) * (1.0 - smoothstep(base - 6.0, base + 4.0, y));
        rain *= smoothstep(0.14, 0.5, face);
        c = mix(mix(uDark, uLight, 0.30), c, head);
        float a = max(head * 0.97, rain) * smoothstep(1.0, 1.35, length(toCam) / (vScale * ${CELL_R.toFixed(1)}));
        gl_FragColor = inHaze(c, a, dist);
        if (gl_FragColor.a < 0.004) discard;
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return m;
}

/**
 * The Stormwall: a turning rampart round the Reach, and round the Last Summit the eye's own wall, which only shows
 * where the storm is (inside the rampart's line it would stand in clear sky).
 */
export function stormWall(u: Weather, centre: { x: number; z: number }, radius: number, eye: { x: number; z: number; eyeR: number }): THREE.Mesh {
  const pos: number[] = [], wall: number[] = [], idx: number[] = [];
  // [centre x, z, radius, height, kind]; the outer shell stands behind the inner for depth
  const rings = [
    [centre.x, centre.z, radius + 165, 430, 0], [centre.x, centre.z, radius + 82, 330, 0],
    [eye.x, eye.z, eye.eyeR + 95, 360, 1],
  ];
  for (const [cx, cz, r, h, kind] of rings) {
    const n = kind ? 64 : 128, rows = 4, base = pos.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2, v = j / rows;
        const rr = r + (kind ? 1 : -1) * v * v * 46; // the top leans over you
        pos.push(cx + Math.cos(a) * rr, -8 + v * h, cz + Math.sin(a) * rr);
        wall.push(a * r, v, kind);
        if (i < n && j < rows) {
          const k = base + j * (n + 1) + i;
          idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
        }
      }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aWall', new THREE.Float32BufferAttribute(wall, 3));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...u, uEye: { value: new THREE.Vector4(eye.x, eye.z, eye.eyeR + 40, radius) }, uCentre: { value: new THREE.Vector2(centre.x, centre.z) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aWall; varying vec3 vWall; varying vec3 vW;
      void main() { vWall = aWall; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `${HEAD}
      uniform vec4 uEye; uniform vec2 uCentre;
      varying vec3 vWall, vW;
      void main() {
        float dist = distance(cameraPosition, vW);
        if (dist >= uFogFar) discard;
        // the wall turns: slowly low down, faster at the crown
        vec2 uv = vec2(vWall.x / 620.0 + uTime * (0.0022 + 0.0016 * vWall.y), vWall.y * 0.52);
        float b1 = texture2D(uNoise, uv + vWall.z * 0.31).g;
        float b2 = texture2D(uNoise, uv * vec2(2.6, 3.1) + vec2(uTime * 0.0036, -b1 * 0.20)).g;
        float b3 = texture2D(uNoise, uv * vec2(6.8, 7.4) + b2 * 0.10).a;
        float n = b1 * 0.52 + b2 * 0.36 + b3 * 0.16;
        // light from above: a billow is bright where the cloud above it is thinner than itself
        float above = texture2D(uNoise, uv * vec2(2.6, 3.1) + vec2(uTime * 0.0036, 0.055 - b1 * 0.20)).g;
        float relief = clamp((b2 - above) * 1.9 + 0.42, 0.0, 1.0);
        vec3 c = mix(uDark, uLight, relief * (0.22 + 0.78 * smoothstep(0.05, 0.95, vWall.y + n * 0.3)));
        // lightning inside it: a patch of the wall lights from within for a blink
        float cell = floor(vWall.x / 180.0), beat = floor(uTime * 0.8 + cell * 0.37);
        float fire = step(0.93, fract(sin(cell * 12.9 + beat * 78.2) * 43758.5)) * exp(-fract(uTime * 0.8 + cell * 0.37) * 9.0);
        float lx = fract(vWall.x / 180.0) - 0.5;
        c += vec3(0.42, 0.55, 0.72) * (fire * 0.55 * exp(-lx * lx * 22.0) + uFlash * 0.35) * smoothstep(0.35, 0.8, n);
        float top = 0.60 + b1 * 0.52;
        float a = (1.0 - smoothstep(top - 0.20, top, vWall.y + b3 * 0.10)) * smoothstep(0.02, 0.12, vWall.y + b2 * 0.05);
        // the eye is open sky; its own wall stands only in the storm's half
        float dEye = distance(vW.xz, uEye.xy);
        if (vWall.z < 0.5) a *= smoothstep(uEye.z, uEye.z + 90.0, dEye);
        else a *= smoothstep(uEye.w - 60.0, uEye.w + 40.0, distance(vW.xz, uCentre));
        // cloud you are already inside thins to nothing
        a *= smoothstep(30.0, 130.0, dist);
        gl_FragColor = inHaze(c, a, dist);
        if (gl_FragColor.a < 0.004) discard;
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}
