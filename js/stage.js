// Scene, light, camera and controls.
import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
function blob() {      // soft contact shadow
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  for (const [o, a] of [[0, .5], [.45, .42], [.6, .22], [.78, .07], [1, 0]]) r.addColorStop(o, `rgba(22,26,58,${a})`);
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}
export class Stage {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(2, devicePixelRatio)); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; el.appendChild(r.domElement);
    this.scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .62;
    this.camera = new THREE.PerspectiveCamera(30, 1, .1, 800);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    c.enableDamping = true; c.dampingFactor = .07; c.zoomToCursor = true; c.rotateSpeed = .8; c.zoomSpeed = 1.1;
    const k = this.key = new THREE.DirectionalLight('#fff1dd', 2.9); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.radius = 3;
    this.fill = new THREE.DirectionalLight('#dfe6ff', 1.0); this.rim = new THREE.DirectionalLight('#ffffff', 1.1);
    this.scene.add(k, k.target, this.fill, this.rim);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, toneMapped: false })); this.floor.rotation.x = -Math.PI / 2; this.scene.add(this.floor);
    this.inset = { right: 0, bottom: 0, top: 0 }; this.dirty = 3; this.onFrame = null;
    c.addEventListener('change', () => this.wake());
    c.addEventListener('start', () => { this.touched = true; this.fly = null; });
    new ResizeObserver(() => this.resize()).observe(el); this.resize();
    let last = performance.now();
    r.setAnimationLoop(t => {
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      if (document.hidden) return;
      if (this.onFrame && this.onFrame(dt)) this.dirty = 2;
      if (this.fly) { const f = this.fly; f.t = Math.min(1, f.t + dt / f.d); const e = 1 - (1 - f.t) ** 3; c.target.lerpVectors(f.t0, f.t1, e); const A = new THREE.Spherical().setFromVector3(f.p0.clone().sub(f.t0)), B = new THREE.Spherical().setFromVector3(f.p1.clone().sub(f.t1)); let g = B.theta - A.theta; if (g > Math.PI) g -= 2 * Math.PI; if (g < -Math.PI) g += 2 * Math.PI; A.radius += (B.radius - A.radius) * e; A.phi += (B.phi - A.phi) * e; A.theta += g * e; this.camera.position.setFromSpherical(A).add(c.target); if (f.t === 1) this.fly = null; this.dirty = 2; }
      this.fill.position.copy(this.camera.position); c.update(); if (this.dirty > 0) { this.dirty--; r.render(this.scene, this.camera); }
    });
  }
  wake() { this.dirty = 3; }
  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.wake();
    if (this.box && !this.touched) this.frame(this.box, this.dir, true);
  }
  frame(box, dir = [0.35, .18, 1], now = false, pad = 1.12) {      // fit a box from a direction
    this.box = box; this.dir = dir;
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), d = new THREE.Vector3(...dir).normalize();
    const flat = Math.hypot(d.x, d.z), W = (s.x * Math.abs(d.z) + s.z * Math.abs(d.x)) / (flat || 1), H = s.y * flat + Math.hypot(s.x, s.z) * Math.abs(d.y) * .8;
    const t = Math.tan(this.camera.fov * Math.PI / 360), dist = Math.max(H / 2 / t, W / 2 / t / this.camera.aspect) * pad + (s.x * Math.abs(d.x) + s.z * Math.abs(d.z)) / 2;
    const p1 = c.clone().addScaledVector(d, dist), R = s.length() / 2;
    this.controls.minDistance = Math.min(2.2, R); this.controls.maxDistance = dist * 3; this.camera.near = .05; this.camera.far = dist * 6; this.camera.updateProjectionMatrix();
    if (now) { this.camera.position.copy(p1); this.controls.target.copy(c); this.fly = null; } else this.fly = { t: 0, d: .9, p0: this.camera.position.clone(), p1, t0: this.controls.target.clone(), t1: c };
    this.key.position.copy(c).add(new THREE.Vector3(-.75, 1.15, .95).multiplyScalar(R * 2)); this.key.target.position.copy(c);
    const q = this.key.shadow.camera; q.left = q.bottom = -R * 1.15; q.right = q.top = R * 1.15; q.near = R * .3; q.far = R * 7; q.updateProjectionMatrix(); this.key.shadow.normalBias = .05; this.key.shadow.bias = -.0006;
    this.fill.position.copy(c).add(new THREE.Vector3(2, .3, 1.2)); this.rim.position.copy(c).add(new THREE.Vector3(.6, 1.2, -2)); this.fill.target.position.copy(c); this.rim.target.position.copy(c); this.fill.target.updateMatrixWorld(); this.rim.target.updateMatrixWorld();
    this.wake();
  }
  zoom(f) { const v = this.camera.position.clone().sub(this.controls.target); v.setLength(THREE.MathUtils.clamp(v.length() * f, this.controls.minDistance, this.controls.maxDistance)); this.touched = true; this.fly = { t: 0, d: .35, p0: this.camera.position.clone(), p1: this.controls.target.clone().add(v), t0: this.controls.target.clone(), t1: this.controls.target.clone() }; }
  ground(y, w, d = w, x = 0, z = 0) { this.floor.visible = y !== null; if (y !== null) { this.floor.position.y = y; this.floor.scale.set(w, d, 1); this.floor.position.x = x; this.floor.position.z = z; } }
}
