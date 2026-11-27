/*
 * Gaussian Splatting overlay: cactus, canino and letra (title lettering).
 * Build:
 *   npx esbuild splat-main.entry.mjs --bundle --format=iife --minify=false \
 *     --legal-comments=none --outfile=splat-main.js
 * Deps: three r160 + @mkkellogg/gaussian-splats-3d 0.4.7
 */
import * as THREE from 'three';
import * as GaussianSplats3D from '@mkkellogg/gaussian-splats-3d';

const SPLATS = [
  {
    key: 'cactus',
    url: new URL('assets/models/cactus.splat', document.baseURI).href,
    mode: 'pivot',
    localPos: new THREE.Vector3(-1.35, 0.35, 0.15),
    center: new THREE.Vector3(-0.00010985136032104492, -0.0005255192518234253, 0.005509689450263977),
    scale: 1.4985,
    rotSpeed: 0.4,
    baseQuat: new THREE.Quaternion(1, 0, 0, 0)
  },
  {
    key: 'canino',
    url: new URL('assets/models/canino.splat', document.baseURI).href,
    mode: 'pivot',
    localPos: new THREE.Vector3(1.35, 0.05, -0.25),
    center: new THREE.Vector3(0.0013477355241775513, -0.0026240646839141846, 0.0047470033168792725),
    scale: 1.4097758719423952,
    rotSpeed: -0.13,
    baseQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, Math.PI, Math.PI / 4, 'XYZ'))
  },
  {
    key: 'letra',
    url: new URL('assets/models/letragomi.splat', document.baseURI).href,
    mode: 'world',
    worldPos: new THREE.Vector3(-2.196142917115401, -0.5218346363516402, 0.8),
    center: new THREE.Vector3(0.1008048951625824, -0.0004699528217315674, 0.00023099780082702637),
    scale: 1.9921972692582073,
    rotSpeed: 0,
    baseQuat: new THREE.Quaternion(0.7071067811865476, 0, 0.7071067811865476, 0)
  },
  {
    key: 'fundafruti',
    url: new URL('assets/models/fundafruti.splat', document.baseURI).href,
    mode: 'world',
    worldPos: new THREE.Vector3(-3.55, 0.45, 0.8),
    center: new THREE.Vector3(0.002618953585624695, -0.008932173252105713, -0.0004605203866958618),
    scale: 0.8,
    rotSpeed: 0.35,
    baseQuat: new THREE.Quaternion(1, 0, 0, 0)
  },
  {
    key: 'vasofruti',
    url: new URL('assets/models/vasofruti.splat', document.baseURI).href,
    mode: 'world',
    worldPos: new THREE.Vector3(-3.55, -0.4, 0.8),
    center: new THREE.Vector3(0.002767324447631836, 0.0007755458354949951, -0.008231490850448608),
    scale: 0.8,
    rotSpeed: 0.35,
    baseQuat: new THREE.Quaternion(1, 0, 0, 0)
  },
  {
    key: 'letraspecial',
    url: new URL('assets/models/letraspecial.splat', document.baseURI).href,
    mode: 'world',
    worldPos: new THREE.Vector3(-0.42534094110940757, -0.3313994335373014, 0.9250720090671906),
    screenNdc: [-0.62, -0.238],
    screenDist: 4.14,
    center: new THREE.Vector3(0.17483703792095184, -0.0007225573062896729, 0.00027507543563842773),
    scale: 1.9921972692582073,
    rotSpeed: 0,
    billboard: true,
    baseQuat: new THREE.Quaternion(0.7071067811865476, 0, 0.7071067811865476, 0)
  },
  {
    key: 'vasospecial',
    url: new URL('assets/models/vasospecial.splat', document.baseURI).href,
    mode: 'world',
    worldPos: new THREE.Vector3(-1.3371387308571379, 0.38713903077519085, 1.1505125855833045),
    screenNdc: [-0.737, 0.303],
    screenDist: 4.92,
    center: new THREE.Vector3(0.015801727771759033, -0.035003140568733215, 0.0012199878692626953),
    scale: 0.85,
    rotSpeed: 0.35,
    baseQuat: new THREE.Quaternion(1, 0, 0, 0)
  },
  {
    key: 'letrasfuti',
    url: new URL('assets/models/letrasfuti.splat', document.baseURI).href,
    mode: 'world',
    worldPos: new THREE.Vector3(0, 0, 0),
    screenNdc: [-0.62, -0.238],
    screenDist: 4.14,
    center: new THREE.Vector3(-0.0005397498607635498, -0.0015039443969726562, 0.0003121793270111084),
    scale: 1.55,
    rotSpeed: 0,
    billboard: true,
    baseQuat: new THREE.Quaternion(0.7071067811865476, 0, 0.7071067811865476, 0)
  },
  {
    key: 'platocombo',
    url: new URL('assets/models/platocombo.splat', document.baseURI).href,
    mode: 'world',
    worldPos: new THREE.Vector3(0, 0, 0),
    screenNdc: [-0.737, 0.303],
    screenDist: 4.92,
    center: new THREE.Vector3(0.00047093629837036133, 0.00553402304649353, 0.006601989269256592),
    scale: 0.85,
    rotSpeed: 0.35,
    baseQuat: new THREE.Quaternion(1, 0, 0, 0)
  }
];

const RANGES = {
  letra: [-1, 0.14],
  fundafruti: [-1, 0.14],
  vasofruti: [-1, 0.14],
  letraspecial: [0.22, 0.48],
  vasospecial: [0.22, 0.48],
  letrasfuti: [0.50, 0.74],
  platocombo: [0.50, 0.74]
};

const canvas = document.getElementById('splat-canvas');
let renderer = null;
let camera = null;
let threeScene = null;
let viewer = null;

const _camPos = new THREE.Vector3();
const _camQuat = new THREE.Quaternion();
const _pivotPos = new THREE.Vector3();
const _pivotQuat = new THREE.Quaternion();
const _spin = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _q = new THREE.Quaternion();
const _posA = new THREE.Vector3();
const _posB = new THREE.Vector3();
let _renderTick = 0;

function updateReady() {
  window.__splatReady = SPLATS.every(function (s) { return s.ready; });
}

function init() {
  if (!canvas) return;
  if (typeof window.WebGL2RenderingContext === 'undefined') return;
  if (window.matchMedia && window.matchMedia('(max-width: 860px)').matches) return;

  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0.0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    threeScene = new THREE.Scene();
  } catch (e) { console.error('[splat] renderer init failed', e); return; }

  viewer = new GaussianSplats3D.DropInViewer({
    dynamicScene: true,
    gpuAcceleratedSort: false,
    enableSIMDInSort: true,
    sharedMemoryForWorkers: false,
    integerBasedSort: true,
    halfPrecisionCovariancesOnGPU: true,
    sceneRevealMode: GaussianSplats3D.SceneRevealMode.Instant,
    sphericalHarmonicsDegree: 0,
    logLevel: GaussianSplats3D.LogLevel.None
  });
  threeScene.add(viewer);

  viewer.addSplatScenes(SPLATS.map(function (s) {
    return {
      path: s.url,
      format: GaussianSplats3D.SceneFormat.Splat,
      progressiveLoad: false,
      showLoadingUI: false,
      splatAlphaRemovalThreshold: 5
    };
  }), false).then(function () {
    for (let i = 0; i < SPLATS.length; i++) {
      const s = SPLATS[i];
      const scene = viewer.getSplatScene(i);
      if (scene) {
        scene.position.set(0, 0, 0);
        scene.quaternion.identity();
        scene.scale.setScalar(s.scale);
        s.scene = scene;
      }
      s.ready = true;
      window['__splatReady_' + s.key] = true;
    }
    updateReady();
  }).catch(function (e) {
    console.error('[splat] load failed', e);
  });

  window.addEventListener('resize', function () {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
}

window.__splatSync = function (d) {
  if (!renderer || !camera) return;

  _camPos.set(d.camPos[0], d.camPos[1], d.camPos[2]);
  _camQuat.set(d.camQuat[0], d.camQuat[1], d.camQuat[2], d.camQuat[3]);
  camera.position.copy(_camPos);
  camera.quaternion.copy(_camQuat);
  if (camera.fov !== d.fov || camera.aspect !== d.aspect) {
    camera.fov = d.fov;
    camera.aspect = d.aspect;
    camera.near = d.near;
    camera.far = d.far;
    camera.updateProjectionMatrix();
  }

  _pivotPos.set(d.pivotPos[0], d.pivotPos[1], d.pivotPos[2]);
  _pivotQuat.set(d.pivotQuat[0], d.pivotQuat[1], d.pivotQuat[2], d.pivotQuat[3]);

  for (let i = 0; i < SPLATS.length; i++) {
    const s = SPLATS[i];
    if (!s.ready || !s.scene) continue;

    if (s.mode === 'world') {
      const rg = RANGES[s.key] || [-1, 2]; if (d.scroll < rg[0] || d.scroll > rg[1]) { s.scene.visible = false; s.scene.position.set(0, 10000, 0); continue; } s.scene.visible = true;
      let basePos = s.worldPos;
      if (s.screenNdc) {
        const v = new THREE.Vector3(s.screenNdc[0], s.screenNdc[1], 0.5).unproject(camera);
        const dir = v.sub(camera.position).normalize();
        basePos = camera.position.clone().addScaledVector(dir, s.screenDist);
      }
      if (s.billboard) {
        const dx = camera.position.x - basePos.x, dz = camera.position.z - basePos.z;
        _euler.set(0, Math.atan2(dx, dz), 0);
        _spin.setFromEuler(_euler);
      } else {
        _euler.set(0, d.time * s.rotSpeed, 0);
        _spin.setFromEuler(_euler);
      }
      _q.copy(_spin).multiply(s.baseQuat);
      _posB.copy(s.center).multiplyScalar(s.scale).applyQuaternion(_q);
      s.scene.position.copy(basePos).sub(_posB);
      s.scene.quaternion.copy(_q);
      s.scene.scale.setScalar(s.scale);
      continue;
    }

    _euler.set(Math.sin(d.time * 0.4 + i * 1.6) * 0.08, d.time * s.rotSpeed, 0);
    _spin.setFromEuler(_euler);
    _q.copy(_pivotQuat).multiply(_spin).multiply(s.baseQuat);
    _posA.copy(s.localPos).applyQuaternion(_pivotQuat);
    _posB.copy(s.center).multiplyScalar(s.scale).applyQuaternion(_q);
    s.scene.position.copy(_pivotPos).add(_posA).sub(_posB);
    s.scene.quaternion.copy(_q);
    s.scene.scale.setScalar(s.scale);
  }

  _renderTick = (_renderTick + 1) % 2;
  if (_renderTick === 0) renderer.render(threeScene, camera);
};

try { init(); } catch (e) { console.error('[splat] init error', e); }



















