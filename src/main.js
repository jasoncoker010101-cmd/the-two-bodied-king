import * as THREE from 'three';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';

const $ = (id) => document.getElementById(id);
const TOTAL = 93;
const chapters = [
  { at: 0, name: 'THE LAST MORNING', kicker: 'A STORY BETWEEN TWO WORLDS', world: 'city' },
  { at: 9, name: 'FINALLY', kicker: 'THE GOVERNMENT BUILDING', world: 'office' },
  { at: 22, name: 'THE RETIREMENT', kicker: 'A ROOM FULL OF GOODBYES', world: 'ceremony' },
  { at: 39, name: 'THE FINAL WALK', kicker: 'TOMORROW, SOMEONE ELSE', world: 'corridor' },
  { at: 50, name: 'ALL HAIL THE KING', kicker: 'EARTH \u00b7 THE LAST MOMENTS', world: 'street' },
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
    uniform s