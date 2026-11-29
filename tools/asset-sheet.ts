// Dev-only contact sheet (npm run dev → /tools/asset-sheet.html?file=tb_flotsam_kit): every top-level node of one model
// file in a grid, each fitted to its cell and lit like a sunny noon, with its name and true size. Used to review a kit
// at a glance (docs/reforged/phase2). ?az=35&el=20 sets the view, ?skip=a,b hides nodes, ?only=a,b shows just those,
// ?tint=#a,#b paints the `__a` / `__b` parts as an item's two colours would.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const qs = new URLSearchParams(location.search);
const file = qs.get('file') ?? 'tb_flotsam_kit';
const az = (+(qs.get('az') ?? 35) * Math.PI) / 180, el = (+(qs.get('el') ?? 20) * Math.PI) / 180;
const skip = (qs.get('skip') ?? '').split(',').filter(Boolean);
const only = (qs.get('only') ?? '').split(',').filter(Boolean);
const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setPixelRatio(devicePixelRatio);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.append(renderer.domElement);
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/models/${file}.glb`);
const root = gltf.scene;
root.updateMatrixWorld(true);
// the items: the file root's children (or its single child's children, for files with one wrapper node)
let holder: THREE.Object3D = root;
while (holder.children.length === 1 && !(holder.children[0] as THREE.Mesh).isMesh) holder = holder.children[0];
const isMeshy = (o: THREE.Object3D) => { let m = false; o.traverse((c) => { if ((c as THREE.Mesh).isMesh) m = true; }); return m; };
let items = holder.children.filter((c) => isMeshy(c) && !/__[ab]$/.test(c.name) && !skip.includes(c.name) && (!only.length || only.includes(c.name)));
if (!items.length) items = [holder];
const n = items.length;
const cols = Math.ceil(Math.sqrt(n * (W / H)));
const rows = Math.ceil(n / cols);
const cw = W / cols, ch = H / rows;
renderer.setScissorTest(true);
renderer.autoClear = false;
const labels = document.getElementById('labels')!;
const mat = (src: THREE.Material) => {
  const s = src as THREE.MeshStandardMaterial;
  const glow = s.emissive && s.emissive.r + s.emissive.g + s.emissive.b > 0.05;
  return glow ? new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff }) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
};
items.forEach((item, i) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2b4c58');
  scene.add(new THREE.HemisphereLight('#f4ecd8', '#3d4f55', 1.7));
  const sun = new THREE.DirectionalLight('#fff3dc', 2.0);
  sun.position.set(-4, 8, 5);
  scene.add(sun);
  const obj = item.clone(true);
  obj.applyMatrix4(item.parent!.matrixWorld);
  obj.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) m.material = mat(m.material as THREE.Material); });
  const all = new THREE.Group();
  all.add(obj);
  // siblings `name__a` / `name__b` are the parts the game paints in an item's colours (?tint=#a,#b)
  const tint = (qs.get('tint') ?? '#c98f3c,#6b4416').split(',');
  for (const sib of holder.children) {
    const k = sib.name.startsWith(item.name + '__a') ? 0 : sib.name.startsWith(item.name + '__b') ? 1 : -1;
    if (k < 0) continue;
    const c = sib.clone(true);
    c.applyMatrix4(sib.parent!.matrixWorld);
    c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = new THREE.MeshLambertMaterial({ color: tint[k], flatShading: true, side: THREE.DoubleSide }); });
    all.add(c);
  }
  scene.add(all);
  const box = new THREE.Box3().setFromObject(all);
  const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  // a waterline disc for scale and context
  const r = Math.max(size.x, size.z) * 0.75;
  const sea = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#1d3f4c', transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(ctr.x, 0, ctr.z);
  scene.add(sea);
  const cam = new THREE.PerspectiveCamera(28, cw / ch, 0.05, 2000);
  const rad = size.length() / 2;
  const dist = rad / Math.sin((14 * Math.PI) / 180) * Math.max(1, (ch / cw) * 0.85);
  cam.position.set(ctr.x + Math.sin(az) * Math.cos(el) * dist, ctr.y + Math.sin(el) * dist, ctr.z + Math.cos(az) * Math.cos(el) * dist);
  cam.lookAt(ctr);
  const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
  renderer.setViewport(x, H - y - ch, cw, ch);
  renderer.setScissor(x, H - y - ch, cw, ch);
  renderer.render(scene, cam);
  const d = document.createElement('div');
  d.textContent = `${item.name}  ${size.x.toFixed(1)}×${size.y.toFixed(1)}×${size.z.toFixed(1)} m`;
  d.style.left = `${x + 4}px`;
  d.style.top = `${y + 4}px`;
  labels.append(d);
});
(window as unknown as { __done: boolean }).__done = true;
