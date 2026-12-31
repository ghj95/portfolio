// Source of assets/js/pencil-viewer.js
// Build: npm i three@0.188.0 esbuild && npx esbuild pencil-viewer.js --bundle --minify --format=esm --target=es2020 --outfile=../assets/js/pencil-viewer.js
import { Quaternion, Scene, PerspectiveCamera, WebGLRenderer, Group, Box3, Vector3, Vector2, Raycaster, Color, PMREMGenerator, NeutralToneMapping, DirectionalLight, MathUtils } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export async function start(root) {
  const stage = root.querySelector('.viewer__stage');
  const slider = root.querySelector('.viewer__slider');
  const caption = root.querySelector('.viewer__caption');
  const parts = JSON.parse(root.querySelector('.viewer__parts').textContent);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = NeutralToneMapping;
  const canvas = renderer.domElement;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.85;
  const key = new DirectionalLight(0xffffff, 1.5);
  key.position.set(-0.4, 1, 0.8);
  scene.add(key);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(root.dataset.model);

  const spin = new Group();
  const tilt = new Group();
  spin.add(gltf.scene);
  tilt.add(spin);
  scene.add(tilt);
  tilt.rotation.z = MathUtils.degToRad(114);

  const movers = [];
  const meshes = [];
  gltf.scene.traverse((o) => {
    if (o.userData.move) {
      movers.push({ node: o, from: o.position.clone(), move: new Vector3(...o.userData.move) });
      const id = parseInt(o.name.replace(/\D/g, '').slice(0, 4), 10);
      o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); if (id === 15) m.material.color.setScalar(0.62); m.userData.part = id; meshes.push(m); } });
    }
  });
  const pose = (e) => movers.forEach((m) => m.node.position.copy(m.from).addScaledVector(m.move, e));

  const ends = [0, 1].map((e) => {
    pose(e);
    gltf.scene.updateMatrixWorld(true);
    const box = new Box3();
    const inverse = spin.matrixWorld.clone().invert();
    meshes.forEach((m) => {
      m.geometry.computeBoundingBox();
      box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld.clone().premultiply(inverse)));
    });
    return { mid: (box.min.y + box.max.y) / 2, half: (box.max.y - box.min.y) / 2 };
  });
  pose(0);

  const camera = new PerspectiveCamera(26, 1, 0.01, 10);
  camera.position.set(0, 0.12, 1);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !still;
  controls.dampingFactor = 0.08;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.rotateSpeed = 0.8;
  canvas.style.touchAction = 'pan-y';

  let explode = 0, goal = 0, zoom = 1, zoomGoal = 1;
  let touched = false, visible = true, selected = null, running = false, last = 0;
  const focus = new Vector3();
  const axis = new Vector3();
  const turn = new Quaternion();

  function apply() {
    pose(explode);
    const mid = MathUtils.lerp(ends[0].mid, ends[1].mid, explode);
    const half = MathUtils.lerp(ends[0].half, ends[1].half, explode) + 0.003;
    gltf.scene.position.y = -mid;
    const t = Math.tan(MathUtils.degToRad(camera.fov / 2));
    axis.set(-Math.sin(tilt.rotation.z), Math.cos(tilt.rotation.z), 0).applyQuaternion(turn.copy(camera.quaternion).invert());
    const dist = 1.04 * (Math.max((half * Math.abs(axis.x) + 0.006) / (t * camera.aspect), (half * Math.abs(axis.y) + 0.006) / t) + half * Math.abs(axis.z));
    camera.position.sub(controls.target).setLength(dist).add(controls.target);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const k = still ? 1 : 1 - Math.exp(-dt * 9);
    explode += (goal - explode) * k;
    zoom += (zoomGoal - zoom) * k;
    if (Math.abs(goal - explode) < 0.0005) explode = goal;
    if (Math.abs(zoomGoal - zoom) < 0.001) zoom = zoomGoal;
    if (!touched && !still) spin.rotation.y += dt * 0.35;
    apply();
    focus.set(0, 0, 0);
    if (selected && zoomGoal > 1.15) new Box3().setFromObject(selected).getCenter(focus);
    const shift = focus.sub(controls.target).multiplyScalar(k);
    controls.target.add(shift);
    camera.position.add(shift);
    const moved = controls.update();
    renderer.render(scene, camera);
    const active = !touched && !still || moved || explode !== goal || zoom !== zoomGoal || shift.length() > 1e-5;
    if (visible && active) requestAnimationFrame(frame); else running = false;
  }
  function wake() {
    if (running || !visible) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    apply();
    renderer.render(scene, camera);
    wake();
  }

  function label(id) {
    const p = parts[id];
    caption.replaceChildren(...(p ? p : [root.dataset.hint]).map((x) => { const s = document.createElement('span'); s.textContent = x; return s; }));
  }
  function select(mesh) {
    const id = mesh ? mesh.userData.part : null;
    meshes.forEach((m) => {
      const on = id !== null && m.userData.part === id;
      m.material.emissive = new Color(on ? 0x2f7f93 : 0x000000);
      m.material.emissiveIntensity = on ? 0.75 : 1;
    });
    selected = mesh || null;
    label(id);
    wake();
  }

  const pointers = new Map();
  let pinch = 0, down = null, engaged = false;
  const gap = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', (e) => {
    touched = true;
    engaged = true;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    down = pointers.size === 1 ? { x: e.clientX, y: e.clientY } : null;
    if (pointers.size === 2) pinch = gap() / zoomGoal;
    wake();
  });
  addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinch) setZoom(gap() / pinch);
    wake();
  });
  const lift = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    pinch = 0;
    if (e.type === 'pointerup' && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
      const r = canvas.getBoundingClientRect();
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      select(hit ? hit.object : null);
    }
    down = null;
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !e.buttons) engaged = false; });
  canvas.addEventListener('wheel', (e) => {
    if (!engaged && !e.ctrlKey) return;
    e.preventDefault();
    setZoom(zoomGoal * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
  }, { passive: false });
  controls.addEventListener('change', wake);

  function setZoom(z) { zoomGoal = MathUtils.clamp(z, 1, 7); wake(); }
  root.querySelector('.viewer__in').addEventListener('click', () => { touched = true; setZoom(zoomGoal * 1.5); });
  root.querySelector('.viewer__out').addEventListener('click', () => { touched = true; setZoom(zoomGoal / 1.5); });
  root.querySelector('.viewer__reset').addEventListener('click', () => {
    controls.target.set(0, 0, 0);
    camera.position.set(0, 0.12, 1);
    spin.rotation.y = 0.6;
    goal = 0;
    slider.value = 0;
    setZoom(1);
    select(null);
    touched = false;
    wake();
  });
  slider.addEventListener('input', () => { goal = slider.value / 100; wake(); });

  spin.rotation.y = 0.6;
  goal = slider.value / 100;
  stage.prepend(canvas);
  resize();
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; wake(); }).observe(stage);
  label(null);
  root.classList.add('is-ready');
  root.viewer = { project(id) {
    const m = meshes.find((x) => x.userData.part === id);
    const v = new Box3().setFromObject(m).getCenter(new Vector3()).project(camera);
    return [(v.x + 1) / 2, (1 - v.y) / 2];
  } };
}
