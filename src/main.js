import * as THREE from 'three';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';

const $ = (id) => document.getElementById(id);
const TOTAL = 93;
const chapters = [
  { at: 0, name: 'THE LAST MORNING', kicker: 'A STORY BETWEEN TWO WORLDS', world: 'city' },
  { at: 9, name: 'FINALLY', kicker: 'THE GOVERNMENT BUILDING', world: 'office' },
  { at: 22, name: 'THE RETIREMENT', kicker: 'A ROOM FULL OF GOODBYES', world: 'ceremony' },
  { at: 39, name: 'THE FINAL WALK', kicker: 'TOMORROW, SOMEONE ELSE', world: 'corridor' },
  { at: 50, name: 'ALL HAIL THE KING', kicker: 'EARTH · THE LAST MOMENTS', world: 'street' },
  { at: 72, name: 'SOMEWHERE ELSE', kicker: 'A WORLD UNKNOWN', world: 'bedroom' },
  { at: 88, name: 'THE TWO-BODIED KING', kicker: 'THE STORY HAS ONLY JUST BEGUN', world: 'bedroom' }
];

const state = {
  time: 0,
  playing: true,
  inspect: false,
  activeWorld: 'city',
  lastFrame: 0,
  currentChapter: -1,
  userSeeking: false,
  eyeGlow: 0,
  redBleed: 0,
  flash: 0
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aa6ae);
scene.fog = new THREE.FogExp2(0x9aa6ae, 0.0045);
const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 450);
camera.position.set(20, 15, 25);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
renderer.setSize($('stage').clientWidth, $('stage').clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.domElement.setAttribute('aria-label', 'Live 3D cinematic scene. Use Inspect Worlds to orbit around the sets.');
$('stage').prepend(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xc9d6e0, 0x34313a, 1.55);
scene.add(hemi);
const keyLight = new THREE.DirectionalLight(0xffe5c1, 3.0);
keyLight.position.set(-17, 24, 18);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -50;
keyLight.shadow.camera.right = 50;
keyLight.shadow.camera.top = 50;
keyLight.shadow.camera.bottom = -50;
keyLight.shadow.bias = -0.00015;
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xa9c7e7, 1.05);
fillLight.position.set(18, 12, -15);
scene.add(fillLight);
const warmFill = new THREE.PointLight(0xd9a96b, 32, 32, 2);
warmFill.position.set(1, 5, 2);
scene.add(warmFill);

const worldGroups = {};
const people = {};
const viewPresets = {
  city: { pos: [20, 15, 25], target: [0, 5, -12], distance: 6 },
  office: { pos: [5, 3.4, 8], target: [0, 1.45, -1], distance: 5 },
  ceremony: { pos: [8, 5, 12], target: [0, 2.2, -3], distance: 6 },
  corridor: { pos: [0, 2.8, 10], target: [0, 1.5, -8], distance: 6 },
  street: { pos: [5, 3, 12], target: [0, 1.7, -2], distance: 7 },
  bedroom: { pos: [0, 3.8, 7], target: [0, 1.5, 0], distance: 4 }
};

const controls = new OrbitControls(camera, renderer.domElement);
controls.enabled = false;
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2.5;
controls.maxDistance = 55;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.set(0, 1, 0);

const worldTarget = new THREE.WebGLRenderTarget(1, 1, {
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  format: THREE.RGBAFormat,
  depthBuffer: true
});
worldTarget.texture.colorSpace = THREE.SRGBColorSpace;
const postScene = new THREE.Scene();
const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMaterial = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: worldTarget.texture },
    uMono: { value: 0 },
    uRed: { value: 0 },
    uFlash: { value: 0 }
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uMono;
    uniform float uRed;
    uniform float uFlash;
    varying vec2 vUv;
    float hash(float n){ return fract(sin(n)*43758.5453); }
    void main(){
      vec4 src=texture2D(tDiffuse,vUv);
      vec3 c=src.rgb;
      float lum=dot(c,vec3(0.2126,0.7152,0.0722));
      c=mix(c,vec3(lum*1.07),uMono);
      float x=vUv.x;
      float fromTop=1.0-vUv.y;
      float wav=0.5+0.5*sin(x*31.0+sin(x*9.0)*2.4);
      float dripDepth=uRed*(0.88+0.26*wav);
      float topMask=1.0-smoothstep(dripDepth-0.025,dripDepth+0.035,fromTop);
      float edge=1.0-smoothstep(0.28,0.72,min(min(x,1.0-x),vUv.y));
      float sideMask=smoothstep(0.0,0.42,uRed)*edge*0.48;
      float streak=topMask*(0.52+0.32*wav);
      float bleed=clamp(max(streak,sideMask),0.0,0.92);
      vec3 deepRed=vec3(0.30,0.006,0.018);
      c=mix(c,deepRed,bleed);
      c*=1.0-(uRed*0.55);
      float finalBlack=smoothstep(0.78,1.0,uRed);
      c=mix(c,vec3(0.0),finalBlack);
      c=mix(c,vec3(1.0),uFlash*0.92);
      gl_FragColor=vec4(c,1.0);
    }
  `
});
const fullscreenQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMaterial);
postScene.add(fullscreenQuad);

function material(color, roughness = 0.82, metalness = 0.02, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}
const mats = {
  concrete: material(0x777a79), asphalt: material(0x282e35), paleStone: material(0xc1b7a2), stone: material(0x656b70),
  gold: material(0xb18b4c, 0.42, 0.58), glass: material(0x526b7b, 0.22, 0.24, { transparent: true, opacity: 0.72 }),
  darkGlass: material(0x263a4c, 0.18, 0.25), wood: material(0x4b3328), woodLight: material(0x806047),
  carpet: material(0x493a36), brass: material(0x9c7440, 0.34, 0.68), green: material(0x354b43), red: material(0x742f31),
  night: material(0x171c24), white: material(0xe4dfd2), black: material(0x161a20), cream: material(0xcac0ad)
};

function addBox(parent, name, pos, size, mat, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.name = name;
  mesh.position.set(...pos);
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = opts.receive !== false;
  if (opts.rotation) mesh.rotation.set(...opts.rotation);
  parent.add(mesh);
  return mesh;
}
function addPlane(parent, name, pos, size, mat, rotation = [-Math.PI / 2, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), mat);
  mesh.name = name;
  mesh.position.set(...pos);
  mesh.rotation.set(...rotation);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function addCylinder(parent, name, pos, radiusTop, radiusBottom, height, mat, radial = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radial), mat);
  mesh.name = name;
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function addSphere(parent, name, pos, scale, mat, segments = 20) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, segments, Math.max(8, Math.floor(segments * 0.65))), mat);
  mesh.name = name;
  mesh.position.set(...pos);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function addLight(parent, color, intensity, pos, distance = 20) {
  const light = new THREE.PointLight(color, intensity, distance, 2);
  light.position.set(...pos);
  parent.add(light);
  return light;
}
function setGroup(name) {
  Object.entries(worldGroups).forEach(([key, group]) => { group.visible = key === name; });
  state.activeWorld = name;
  scene.fog.color.set(name === 'bedroom' ? 0x3b414b : name === 'office' || name === 'ceremony' || name === 'corridor' ? 0x454950 : name === 'street' ? 0x96999b : 0x9aa6ae);
  scene.fog.density = name === 'bedroom' ? 0.013 : name === 'street' ? 0.003 : 0.0045;
  scene.background.set(name === 'bedroom' ? 0x2d3541 : name === 'office' || name === 'ceremony' || name === 'corridor' ? 0x252b34 : name === 'street' ? 0xa6adb1 : 0x9aa6ae);
}
function createRoot(name) {
  const group = new THREE.Group();
  group.name = `${name}-environment`;
  scene.add(group);
  worldGroups[name] = group;
  group.visible = false;
  return group;
}
function addFacadeWindow(parent, x, y, z, w, h, frameMat, glassMat, facing = 'front') {
  const depth = 0.13;
  const pane = addBox(parent, 'window-glass', [x, y, z], [w, h, 0.08], glassMat, { cast: false });
  if (facing === 'front') {
    addBox(parent, 'window-frame-top', [x, y + h / 2, z + .07], [w + .16, .12, depth], frameMat);
    addBox(parent, 'window-frame-bottom', [x, y - h / 2, z + .07], [w + .16, .12, depth], frameMat);
    addBox(parent, 'window-frame-left', [x - w / 2, y, z + .07], [.12, h, depth], frameMat);
    addBox(parent, 'window-frame-right', [x + w / 2, y, z + .07], [.12, h, depth], frameMat);
    addBox(parent, 'window-mullion', [x, y, z + .11], [.045, h, .04], frameMat);
  }
  return pane;
}
function addPlant(parent, x, z, scale = 1) {
  const pot = material(0x464b50);
  addCylinder(parent, 'stone-planter', [x, .38 * scale, z], .34 * scale, .42 * scale, .72 * scale, pot, 12);
  const trunk = material(0x59483a);
  addCylinder(parent, 'tree-trunk', [x, 1.55 * scale, z], .09 * scale, .13 * scale, 1.9 * scale, trunk, 8);
  const leaves = material(0x50645b, .95);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    addSphere(parent, 'tree-canopy', [x + Math.cos(a) * .45 * scale, 2.15 * scale + (i % 2) * .28 * scale, z + Math.sin(a) * .4 * scale], [.62 * scale, .72 * scale, .58 * scale], leaves, 12);
  }
  addSphere(parent, 'tree-crown', [x, 2.65 * scale, z], [.62 * scale, .7 * scale, .6 * scale], leaves, 12);
}

// Character construction is all real geometry; each person has a separate articulated rig.
function limbSegment(parent, a, b, radius, mat, name) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const length = start.distanceTo(end);
  concorridor' ? 0x252b34 : name === 'street' ? 0xa6adb1 : 0x9aa6ae);
}
function createRoot(name) {
  const group = new THREE.Group();
  group.name = `${name}-environment`;
  scene.add(group);
  worldGroups[name] = group;
  group.visible = false;
  return group;
}
function addFacadeWindow(parent, x, y, z, w, h, frameMat, glassMat, facing = 'front') {
  const depth = 0.13;
  const pane = addBox(parent, 'window-glass', [x, y, z], [w, h, 0.08], glassMat, { cast: false });
  if (facing === 'front') {
    addBox(parent, 'window-frame-top', [x, y + h / 2, z + .07], [w + .16, .12, depth], frameMat);
    addBox(parent, 'window-frame-bottom', [x, y - h / 2, z + .07], [w + .16, .12, depth], frameMat);
    addBox(parent, 'window-frame-left', [x - w / 2, y, z + .07], [.12, h, depth], frameMat);
    addBox(parent, 'window-frame-right', [x + w / 2, y, z + .07], [.12, h, depth], frameMat);
    addBox(parent, 'window-mullion', [x, y, z + .11], [.045, h, .04], frameMat);
  }
  return pane;
}
function addPlant(parent, x, z, scale = 1) {
  const pot = material(0x464b50);
  addCylinder(parent, 'stone-planter', [x, .38 * scale, z], .34 * scale, .42 * scale, .72 * scale, pot, 12);
  const trunk = material(0x59483a);
  addCylinder(parent, 'tree-trunk', [x, 1.55 * scale, z], .09 * scale, .13 * scale, 1.9 * scale, trunk, 8);
  const leaves = material(0x50645b, .95);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    addSphere(parent, 'tree-canopy', [x + Math.cos(a) * .45 * scale, 2.15 * scale + (i % 2) * .28 * scale, z + Math.sin(a) * .4 * scale], [.62 * scale, .72 * scale, .58 * scale], leaves, 12);
  }
  addSphere(parent, 'tree-crown', [x, 2.65 * scale, z], [.62 * scale, .7 * scale, .6 * scale], leaves, 12);
}

// Character construction is all real geometry; each person has a separate articulated rig.
function limbSegment(parent, a, b, radius, mat, name) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const length = start.distanceTo(end);
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(.01, length - radius * 2), 4, 8), mat);
  mesh.name = name;
  mesh.position.copy(start).add(end).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
  mesh.castShadow
  parent.add(mesh);
  return mesh;
}
function createPerson(parent, config = {}) {
  const root = new THREE.Group();
  root.name = config.name || 'character';
  parent.add(root);
  const suit = material(config.suit ?? 0x242c36, .72, .05);
  const shirt = material(config.shirt ?? 0xe1ddd3, .86);
  const skin = material(config.skin ?? 0xd0a184, .78);
  const hair = material(config.hair ?? 0x777a7b, .92);
  const accent = material(config.accent ?? 0x9b7645, .5, .18);
  const shoe = material(config.shoe ?? 0x171a20, .46, .12);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.37, .58, 5, 12), suit);
  body.name = 'torso'; body.position.set(0, 1.25, 0); body.castShadow = true; root.add(body);
  const shirtFront = addBox(root, 'shirt-front', [0, 1.42, .315], [.25, .62, .035], shirt);
  const tie = addBox(root, 'tie', [0, 1.34, .355], [.105, .48, .045], accent);
  tie.rotation.z = .025;
  const lapelL = addBox(root, 'left-lapel', [-.13, 1.57, .34], [.12, .38, .045], suit); lapelL.rotation.z = -.28;
  const lapelR = addBox(root, 'right-lapel', [.13, 1.57, .34], [.12, .38, .045], suit); lapelR.rotation.z = .28;

  const leftArm = new THREE.Group(); leftArm.position.set(-.39, 1.58, 0); root.add(leftArm);
  const rightArm = new THREE.Group(); rightArm.position.set(.39, 1.58, 0); root.add(rightArm);
  for (const [arm, sign] of [[leftArm, -1], [rightArm, 1]]) {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .47, 4, 8), suit);
    sleeve.position.set(sign * .06, -.34, 0); sleeve.rotation.z = sign * -.16; sleeve.castShadow = true; arm.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.105, .11, .13, 10), shirt);
    cuff.positi