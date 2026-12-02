// 3D anatomy viewer. Renders one or more GLB packs in one shared body coordinate system,
// handles camera, picking and highlight states.
// Knows nothing about quizzes or teaching content: it only reports structure IDs.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Reads both plain GLB files and meshopt-compressed ones (the website beta ships compressed copies).
const makeLoader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

const BASE = {
  // M3 look: satin muscle and glossy tendon/fascia. Color and shine only; geometry is unchanged.
  muscle:     { color: 0xc4513f, roughness: 0.5,  metalness: 0.0, sheen: 0.6, sheenRoughness: 0.45, sheenColor: 0xffb39a, clearcoat: 0.18, clearcoatRoughness: 0.5 },
  connective: { color: 0xf0e8d8, roughness: 0.35, metalness: 0.0, clearcoat: 0.35, clearcoatRoughness: 0.35 },
  bone:       { color: 0xe9dfc8, roughness: 0.82, metalness: 0.0 },
  tooth:      { color: 0xf2efe6, roughness: 0.4,  metalness: 0.0 },
  cartilage:  { color: 0xc9d6d8, roughness: 0.7,  metalness: 0.0 },
  other:      { color: 0x9aa7ad, roughness: 0.7,  metalness: 0.0 },
};
export const STATE_COLORS = { hover: 0x55c9f4, selected: 0xffd166, correct: 0x39f4a1, wrong: 0xff6978 };
const EMISSIVE_STRENGTH = { hover: 0.14, selected: 0.3, correct: 0.32, wrong: 0.38 };
// The model's right side is at negative X, so the camera sits at -X to look at the right side.
const VIEWS = {
  anterior: [0, 0.05, 1], posterior: [0, 0.05, -1],
  right: [-1, 0.05, 0.15], left: [1, 0.05, 0.15],
  lateral: [-1, 0.05, 0.15],                       // Milestone 1 name for the right lateral view
};
const OUTLINED = new Set(['selected', 'correct']);

export class AnatomyViewer extends EventTarget {
  constructor(container) {
    super();
    this.container = container;
    this.meshes = new Map();          // structureId -> THREE.Mesh
    this.states = new Map();          // structureId -> state name
    this.packs = new Map();           // pack name -> { visible, ids[] }
    this.isolated = null;             // Set of ids, or null
    this.peeled = new Set();          // structures hidden by peel(); shown again by unpeel()
    this.hoverId = null;
    this.focus = null;                // { center, dist } when zoomed to a region, else null (= whole body)
    this.touched = false;             // has the user moved the camera yet
    this.dirty = true;
    this.padTop = 0;                  // px at the top of the view covered by controls; the model is fitted below it

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    el.setAttribute('aria-label', '3D anatomy model. Drag to rotate, pinch or scroll to zoom, tap a structure to select it.');
    container.appendChild(el);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.02, 40);
    this.scene.add(this.camera);
    // Lights ride with the camera so the model is well lit from every angle.
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x1a2a33, 0.9));
    const key = new THREE.DirectionalLight(0xfff4e6, 2.3); key.position.set(0.6, 0.9, 1.2);
    const fill = new THREE.DirectionalLight(0x9fd8ff, 0.7); fill.position.set(-1.2, 0.1, 0.6);
    const rim = new THREE.DirectionalLight(0xffffff, 0.9); rim.position.set(0, 0.8, -1.5);
    // M3: two soft rim lights in the site's mint and sky blue, from behind the model, for a clean silhouette.
    const rimMint = new THREE.DirectionalLight(0x39f4a1, 0.9); rimMint.position.set(1.8, 1.0, -7);
    const rimSky = new THREE.DirectionalLight(0x55c9f4, 0.75); rimSky.position.set(-1.8, 0.8, -7);
    this.camera.add(key, fill, rim, rimMint, rimSky);

    this.controls = new OrbitControls(this.camera, el);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.8;
    this.controls.addEventListener('change', () => { this.dirty = true; });

    // Outline shells: back faces pushed out along normals. They do not alter the anatomy mesh.
    this.outlines = [];
    this.box = new THREE.Box3();
    this.center = new THREE.Vector3();

    this.raycaster = new THREE.Raycaster();
    this.tween = null;
    this.#bindPointer(el);
    new ResizeObserver(() => this.#resize()).observe(container);
    this.#resize();
    this.renderer.setAnimationLoop((t) => this.#frame(t));
  }

  /**
   * Load a GLB pack into the shared scene. May be called many times: every pack is already in the
   * same body coordinates, so nothing is repositioned. Returns the structure IDs in this pack.
   */
  async load(url, { pack = 'default', visible = true } = {}) {
    // Normal path: a .glb file. Fallback path: the same GLB wrapped as base64 in JSON,
    // for hosts that refuse to serve .glb (made by tools/make_preview.py).
    let gltf;
    if (url.endsWith('.b64.json')) {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`Could not load ${url} (${r.status})`);
      const raw = atob((await r.json()).glb), bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      gltf = await makeLoader().parseAsync(bytes.buffer, '');
    } else {
      gltf = await makeLoader().loadAsync(url);
    }
    const found = [];
    gltf.scene.traverse((o) => { if (o.isMesh && o.userData.structureId) found.push(o); });
    const rec = this.packs.get(pack) || { visible, ids: [] };
    this.packs.set(pack, rec);
    for (const mesh of found) {
      const p = BASE[mesh.userData.system] || BASE.other;
      if (!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals();
      mesh.material = ('sheen' in p || 'clearcoat' in p)
        ? new THREE.MeshPhysicalMaterial({ ...p, emissive: 0x000000 })
        : new THREE.MeshStandardMaterial({ ...p, emissive: 0x000000 });
      mesh.userData.pack = pack;
      mesh.visible = rec.visible && !this.peeled.has(mesh.userData.structureId);
      this.meshes.set(mesh.userData.structureId, mesh);
      rec.ids.push(mesh.userData.structureId);
    }
    this.scene.add(gltf.scene);
    this.box.union(new THREE.Box3().setFromObject(gltf.scene));
    this.box.getCenter(this.center);
    this.#fitDistance();
    if (!this.touched && !this.focus) this.setView(this.view || 'anterior', false);
    if (this.isolated) this.isolate([...this.isolated]);
    this.dirty = true;
    return found.map((m) => m.userData.structureId);
  }

  /** Show or hide a whole pack (for example the skeleton). Hidden structures cannot be picked. */
  setPackVisible(pack, visible) {
    const rec = this.packs.get(pack) || { visible, ids: [] };
    rec.visible = visible; this.packs.set(pack, rec);
    for (const id of rec.ids) this.meshes.get(id).visible = visible && !this.peeled.has(id);
    this.#syncOutline(); this.dirty = true;
  }
  isPackVisible(pack) { return !!this.packs.get(pack)?.visible; }
  isVisible(id) { return !!this.meshes.get(id)?.visible; }

  /**
   * Structures that cover `id` from the current camera: for sampled points on its surface, whatever a ray from the
   * camera hits first. This is a fact about this model and this view, not an anatomical layer claim.
   */
  occludersOf(id, samples = 300) {
    const mesh = this.meshes.get(id); if (!mesh || !mesh.visible) return [];
    const g = mesh.geometry, pos = g.attributes.position, index = g.index;
    const tris = index ? index.count / 3 : pos.count / 3, step = Math.max(1, Math.floor(tris / samples));
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), found = new Map();
    const pickable = [...this.meshes.values()].filter((m) => m.visible);
    this.camera.updateMatrixWorld(); mesh.updateWorldMatrix(true, false);
    for (let t = 0; t < tris; t += step) {
      const i0 = index ? index.getX(t * 3) : t * 3, i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1, i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
      a.add(b).add(c).multiplyScalar(1 / 3).applyMatrix4(mesh.matrixWorld);
      const ndc = a.clone().project(this.camera);
      if (ndc.z < -1 || ndc.z > 1 || Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) continue;
      this.raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), this.camera);
      for (const h of this.raycaster.intersectObjects(pickable, false)) {
        const hid = h.object.userData.structureId;
        if (hid === id) break;
        found.set(hid, (found.get(hid) || 0) + 1);
      }
    }
    return [...found.entries()].sort((p, q) => q[1] - p[1]).map(([k]) => k);
  }

  /** Hide structures (for example the ones covering a deep muscle). Nothing is moved or changed. */
  peel(ids) {
    for (const id of ids) { const m = this.meshes.get(id); if (!m) continue; this.peeled.add(id); m.visible = false; }
    this.#syncOutline(); this.dirty = true;
  }
  /** Show every peeled structure again (respecting hidden layers). */
  unpeel() {
    const ids = [...this.peeled]; this.peeled.clear();
    for (const id of ids) { const m = this.meshes.get(id); m.visible = this.isPackVisible(m.userData.pack); }
    this.#syncOutline(); this.dirty = true;
  }

  /** Camera distance that fits a box (width taken as the wider of X and Z so it still fits when turned). */
  #distanceFor(box, margin = 1.08) {
    const s = box.getSize(new THREE.Vector3());
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const tanH = Math.tan(vFov / 2) * this.camera.aspect;
    const H = this.container.clientHeight || 1, free = Math.max(0.4, (H - this.padTop) / H);   // share of the height left for the model
    const w = Math.max(s.x, s.z) / 2, h = s.y / 2;
    return Math.max(h / (Math.tan(vFov / 2) * free), w / tanH) * margin + w * 0.5;
  }

  /** Reserve space at the top of the view for on-screen controls, so they do not cover the model. */
  setPadding(topPx) {
    topPx = Math.max(0, Math.round(topPx));
    if (topPx === this.padTop) return;
    this.padTop = topPx; this.#resize(true);
  }

  #fitDistance() {
    if (this.box.isEmpty()) return;
    this.homeDistance = this.#distanceFor(this.box);
    this.controls.minDistance = 0.12;
    this.controls.maxDistance = this.homeDistance * 1.6;
  }

  /** Zoom to a region box ({min:[x,y,z], max:[x,y,z]} in metres). Views then orbit that region. */
  focusBox(boxM, viewName = null, animate = true) {
    const b = new THREE.Box3(new THREE.Vector3(...boxM.min), new THREE.Vector3(...boxM.max));
    this.focusBoxM = boxM;
    this.focus = { center: b.getCenter(new THREE.Vector3()), dist: this.#distanceFor(b, 1.15) };
    this.setView(viewName || this.view || 'anterior', animate);
  }
  /** Back to the whole body. */
  clearFocus(viewName = 'anterior', animate = true) { this.focus = null; this.focusBoxM = null; this.setView(viewName, animate); }

  #home() { return this.focus || { center: this.center, dist: this.homeDistance }; }

  /** Smoothly orbit to a named view, optionally centring on one structure. */
  setView(name, animate = true, focusId = null) {
    const dir = new THREE.Vector3(...(VIEWS[name] || VIEWS.anterior)).normalize();
    const home = this.#home();
    let target = home.center.clone(), dist = home.dist;
    if (focusId && this.meshes.has(focusId)) {
      const b = new THREE.Box3().setFromObject(this.meshes.get(focusId));
      target = b.getCenter(new THREE.Vector3());
      dist = Math.max(0.3, this.#distanceFor(b, 2.4));
    }
    this.view = name;
    this.#go(dir, target, dist, animate ? 650 : 0);
    if (this.tween && !focusId) this.tween.fitsHome = true;   // keep fitting if the view is resized mid-move
  }

  /** Orbit to any angle around the current focus (degrees). 0 = anterior, 180 = posterior. */
  setOrbit(azimuthDeg, elevationDeg = 5, animate = true) {
    const a = THREE.MathUtils.degToRad(azimuthDeg), e = THREE.MathUtils.degToRad(elevationDeg);
    const dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const home = this.#home();
    this.view = null;
    this.#go(dir, home.center.clone(), home.dist, animate ? 450 : 0);
  }

  /** Stop any leftover drag momentum, so a programmed camera move ends exactly where it should (matters at low frame rates). */
  #stopMomentum() {
    this.controls.enableDamping = false; this.controls.update(); this.controls.enableDamping = true;
  }

  #go(dir, target, dist, dur) {
    this.#stopMomentum();
    if (!dur) {
      this.tween = null;
      this.camera.position.copy(target).addScaledVector(dir, dist); this.controls.target.copy(target);
      this.controls.update(); this.dirty = true; return;
    }
    this.tween = { t0: performance.now(), dur,
      fromDir: this.camera.position.clone().sub(this.controls.target).normalize(), toDir: dir,
      fromDist: this.camera.position.distanceTo(this.controls.target), toDist: dist,
      fromTarget: this.controls.target.clone(), toTarget: target };
  }

  zoom(factor) {
    this.#stopMomentum();
    const off = this.camera.position.clone().sub(this.controls.target);
    const d = THREE.MathUtils.clamp(off.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    this.tween = { t0: performance.now(), dur: 250, fromDir: off.clone().normalize(), toDir: off.clone().normalize(),
      fromDist: off.length(), toDist: d, fromTarget: this.controls.target.clone(), toTarget: this.controls.target.clone() };
  }

  /** state: 'selected' | 'correct' | 'wrong' | null */
  setState(id, state) {
    if (state) this.states.set(id, state); else this.states.delete(id);
    this.#paint(id);
    this.#syncOutline();
  }
  clearStates() { const ids = [...this.states.keys()]; this.states.clear(); ids.forEach((i) => this.#paint(i)); this.#syncOutline(); }

  /** Fade everything except one structure or a list of structures (null to restore). */
  isolate(idOrIds) {
    const ids = idOrIds == null ? null : new Set([].concat(idOrIds).filter(Boolean));
    this.isolated = ids && ids.size ? ids : null;
    for (const [mid, mesh] of this.meshes) {
      const ghost = !!this.isolated && !this.isolated.has(mid);
      if (mesh.material.transparent === ghost) continue;
      mesh.material.transparent = ghost;
      mesh.material.opacity = ghost ? 0.08 : 1;
      mesh.material.depthWrite = !ghost;
      mesh.renderOrder = ghost ? 1 : 0;
      mesh.material.needsUpdate = true;
    }
    this.dirty = true;
  }

  #paint(id) {
    const mesh = this.meshes.get(id); if (!mesh) return;
    const state = this.states.get(id) || (this.hoverId === id ? 'hover' : null);
    mesh.material.emissive.setHex(state ? STATE_COLORS[state] : 0x000000);
    mesh.material.emissiveIntensity = state ? EMISSIVE_STRENGTH[state] : 0;
    this.dirty = true;
  }

  #outlineMesh(i) {
    while (this.outlines.length <= i) {
      const mat = new THREE.MeshBasicMaterial({ color: STATE_COLORS.selected, side: THREE.BackSide });
      mat.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n transformed += normalize(normal) * 0.0016;');
      };
      const o = new THREE.Mesh(new THREE.BufferGeometry(), mat);
      o.visible = false; o.raycast = () => {}; o.matrixAutoUpdate = false;
      this.scene.add(o); this.outlines.push(o);
    }
    return this.outlines[i];
  }

  #syncOutline() {
    const want = [...this.states.entries()].filter(([id, s]) => OUTLINED.has(s) && this.meshes.get(id)?.visible);
    want.forEach(([id, state], i) => {
      const mesh = this.meshes.get(id), o = this.#outlineMesh(i);
      o.geometry = mesh.geometry;
      mesh.updateWorldMatrix(true, false);
      o.matrix.copy(mesh.matrixWorld);
      o.material.color.setHex(STATE_COLORS[state]);
      o.visible = true;
    });
    for (let i = want.length; i < this.outlines.length; i++) this.outlines[i].visible = false;
    this.dirty = true;
  }

  pickAt(clientX, clientY) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(ndc, this.camera);
    const pickable = [];
    for (const [id, m] of this.meshes) if (m.visible && (!this.isolated || this.isolated.has(id))) pickable.push(m);
    const hit = this.raycaster.intersectObjects(pickable, false)[0];
    return hit ? hit.object.userData.structureId : null;
  }

  /** Screen position of a structure's centre (used by tests and future labels). */
  screenPointOf(id) {
    const mesh = this.meshes.get(id);
    const c = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3()).project(this.camera);
    const r = this.renderer.domElement.getBoundingClientRect();
    return { x: r.left + (c.x + 1) / 2 * r.width, y: r.top + (1 - c.y) / 2 * r.height };
  }

  /**
   * A screen point where tapping really hits this structure from the current camera, or null if it is
   * hidden behind other structures. Samples the centres of the structure's own triangles, and only counts a
   * point when taps 2 px to each side land on the structure too, so a hit is a real target and not a sliver.
   */
  tapPointOf(id, samples = 400, accept = null) {
    const mesh = this.meshes.get(id); if (!mesh || !mesh.visible) return null;
    const g = mesh.geometry, pos = g.attributes.position, index = g.index;
    const r = this.renderer.domElement.getBoundingClientRect();
    const tris = index ? index.count / 3 : pos.count / 3, step = Math.max(1, Math.floor(tris / samples));
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const hits = []; let tried = 0;
    this.camera.updateMatrixWorld(); mesh.updateWorldMatrix(true, false);
    const at = (x, y) => (!accept || accept(x, y)) && this.pickAt(x, y) === id;
    for (let t = 0; t < tris; t += step) {
      tried++;
      const i0 = index ? index.getX(t * 3) : t * 3, i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1, i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
      a.add(b).add(c).multiplyScalar(1 / 3).applyMatrix4(mesh.matrixWorld).project(this.camera);
      if (a.z < -1 || a.z > 1 || Math.abs(a.x) > 0.96 || Math.abs(a.y) > 0.96) continue;
      const x = Math.round(r.left + (a.x + 1) / 2 * r.width), y = Math.round(r.top + (1 - a.y) / 2 * r.height);
      if (at(x, y) && at(x - 2, y) && at(x + 2, y) && at(x, y - 2) && at(x, y + 2)) hits.push({ x, y });
    }
    this.lastTapScan = { id, samples: tried, visible: hits.length };
    if (!hits.length) return null;
    // Prefer the hit nearest the middle of all hits: least likely to sit on an edge.
    const cx = hits.reduce((s, h) => s + h.x, 0) / hits.length, cy = hits.reduce((s, h) => s + h.y, 0) / hits.length;
    hits.sort((p, q) => Math.hypot(p.x - cx, p.y - cy) - Math.hypot(q.x - cx, q.y - cy));
    return { ...hits[0], visibleSamples: hits.length, samples: tried };
  }

  #bindPointer(el) {
    let down = null, hoverQueued = null;
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; this.tween = null; });
    el.addEventListener('pointerup', (e) => {
      if (!down || down.id !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      // A slow frame between finger-down and finger-up must not turn a tap into a "drag", so the limit is generous.
      const quick = performance.now() - down.t < 2500;
      down = null;
      if (moved > 8 || !quick) { this.touched = true; return; }   // it was a drag, not a tap
      this.dispatchEvent(new CustomEvent('pick', { detail: { id: this.pickAt(e.clientX, e.clientY) } }));
    });
    el.addEventListener('pointercancel', () => { down = null; });
    el.addEventListener('wheel', () => { this.touched = true; }, { passive: true });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      const first = !hoverQueued; hoverQueued = { x: e.clientX, y: e.clientY };
      if (!first) return;
      requestAnimationFrame(() => {                               // at most one hover raycast per frame
        const p = hoverQueued; hoverQueued = null;
        const id = this.pickAt(p.x, p.y);
        if (id === this.hoverId) return;
        const prev = this.hoverId; this.hoverId = id;
        if (prev) this.#paint(prev); if (id) this.#paint(id);
        el.style.cursor = id ? 'pointer' : 'grab';
      });
    });
    el.addEventListener('pointerleave', () => { const p = this.hoverId; this.hoverId = null; if (p) this.#paint(p); });
  }

  #resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
    this.camera.aspect = w / h;
    // Shift the picture down by half the padding so the model is centred in the free area. Picking follows automatically.
    if (this.padTop) this.camera.setViewOffset(w, h, 0, -this.padTop / 2, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    const old = this.homeDistance; this.#fitDistance();
    if (this.focusBoxM) {
      const b = new THREE.Box3(new THREE.Vector3(...this.focusBoxM.min), new THREE.Vector3(...this.focusBoxM.max));
      this.focus.dist = this.#distanceFor(b, 1.15);
    }
    if (this.tween?.fitsHome) this.tween.toDist = this.#home().dist;
    if (old && this.homeDistance && !this.tween) {
      const off = this.camera.position.clone().sub(this.controls.target);
      this.camera.position.copy(this.controls.target).addScaledVector(off.normalize(), off.length() * this.homeDistance / old);
    }
    this.dirty = true;
  }

  #frame(now) {
    const tw = this.tween;
    if (tw) {
      const k = Math.min(1, (now - tw.t0) / tw.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const q = new THREE.Quaternion().setFromUnitVectors(tw.fromDir, tw.toDir);
      const dir = tw.fromDir.clone().applyQuaternion(new THREE.Quaternion().slerp(q, e));
      // 180 degree turns have no unique shortest arc: swing around the vertical axis instead.
      if (tw.fromDir.dot(tw.toDir) < -0.95) {
        const a0 = Math.atan2(tw.fromDir.x, tw.fromDir.z), a1 = Math.atan2(tw.toDir.x, tw.toDir.z);
        let d = a1 - a0; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
        const a = a0 + d * e, y = THREE.MathUtils.lerp(tw.fromDir.y, tw.toDir.y, e), h = Math.sqrt(Math.max(0, 1 - y * y));
        dir.set(Math.sin(a) * h, y, Math.cos(a) * h);
      }
      const target = tw.fromTarget.clone().lerp(tw.toTarget, e);
      this.controls.target.copy(target);
      this.camera.position.copy(target).addScaledVector(dir.normalize(), THREE.MathUtils.lerp(tw.fromDist, tw.toDist, e));
      if (k >= 1) this.tween = null;
      this.dirty = true;
    }
    this.controls.update();            // fires 'change' (sets dirty) while the camera is still moving
    if (!this.dirty) return;           // nothing changed: skip the draw. Saves battery on phones.
    this.dirty = false;
    this.frames = (this.frames || 0) + 1;
    this.renderer.render(this.scene, this.camera);
  }
}
