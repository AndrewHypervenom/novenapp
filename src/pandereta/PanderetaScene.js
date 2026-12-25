import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PMREMGenerator,
  PerspectiveCamera,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { paintHead, paintWood } from './paint';

const TAU = Math.PI * 2;

// Medidas en radios de pandereta
const OUTER = 1;
const INNER = 0.925;
const HALF_HEIGHT = 0.2;
const HEAD_Y = HALF_HEIGHT + 0.012;
const SLOTS = 7;
const SLOT_ARC = 0.52;
const SLOT_HALF = 0.082;
const JINGLE_RADIUS = 0.198;

const CAMERA_DISTANCE = 12;
const CAMERA_FOV = 24;
const STEP = 1 / 120;
const AWAKE_MS = 2600;

const REST_TILT = -0.66;
const REST_ROLL = 0.14;

const RIBBON_NODES = 20;
const RIBBON_DETAIL = 4; // filas dibujadas por cada nudo simulado
const RIBBON_ROWS = (RIBBON_NODES - 1) * RIBBON_DETAIL + 1;
// El tricolor que comparten los tres países que rezan la novena de aguinaldos
const RIBBONS = [
  { color: '#ffc416', length: 1.3, angle: -0.52, phase: 0.4, drift: -1.5 },
  { color: '#1746d1', length: 1.08, angle: -0.45, phase: 2.2, drift: 0.1 },
  { color: '#dc1f17', length: 1.44, angle: -0.38, phase: 4.1, drift: 1.6 },
];

// Tramo de aro con las aristas matadas. La veta (u) corre a lo largo del aro.
function bandGeometry(y0, y1, { start = 0, length = TAU, segments = 160, bevel = 0.012 } = {}) {
  const e = 0.003;
  const profile = [
    [INNER + bevel + e, y0],
    [OUTER - bevel - e, y0],
    [OUTER - bevel, y0],
    [OUTER, y0 + bevel],
    [OUTER, y0 + bevel + e],
    [OUTER, y1 - bevel - e],
    [OUTER, y1 - bevel],
    [OUTER - bevel, y1],
    [OUTER - bevel - e, y1],
    [INNER + bevel + e, y1],
    [INNER + bevel, y1],
    [INNER, y1 - bevel],
    [INNER, y0 + bevel],
    [INNER + bevel, y0],
    [INNER + bevel + e, y0],
  ].map(([x, y]) => new Vector2(x, y));
  const geometry = new LatheGeometry(profile, segments, start, length);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, ((start + uv.getX(i) * length) / TAU) * 5, position.getY(i) * 1.8 + 0.5);
  }
  return geometry;
}

// Tapa del extremo de una ranura
function capGeometry(angle, y0, y1) {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const geometry = new BufferGeometry();
  const corners = [
    [INNER, y0],
    [OUTER, y0],
    [OUTER, y1],
    [INNER, y1],
  ];
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(corners.flatMap(([r, y]) => [r * sin, y, r * cos])), 3),
  );
  geometry.setAttribute(
    'uv',
    new BufferAttribute(new Float32Array(corners.flatMap(([r, y]) => [r, y * 1.8 + 0.5])), 2),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  return geometry;
}

// El parche envuelve el borde del aro, como en una pandereta de cuero
function headGeometry() {
  const top = HEAD_Y;
  const geometry = new LatheGeometry(
    [
      [1.008, top - 0.108],
      [1.013, top - 0.1],
      [1.013, top - 0.03],
      [1.006, top - 0.012],
      [0.99, top - 0.002],
      [0.97, top],
      [0.7, top],
      [0.35, top],
      [0, top],
    ].map(([x, y]) => new Vector2(x, y)),
    128,
  );
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / 2.03, 0.5 - position.getZ(i) / 2.03);
  }
  return geometry;
}

// Sonaja: un platillo delgado, abombado en el centro
function jingleGeometry() {
  const height = (r) =>
    0.03 * Math.exp(-((r / 0.062) ** 2)) + 0.012 * (1 - r / JINGLE_RADIUS) + 0.004;
  const radii = [0, 0.02, 0.04, 0.06, 0.08, 0.105, 0.14, 0.17, 0.19, JINGLE_RADIUS];
  const thickness = 0.007;
  return new LatheGeometry(
    [
      ...radii.map((r) => new Vector2(r, height(r) - thickness)),
      ...radii.reverse().map((r) => new Vector2(r, height(r))),
    ],
    44,
  );
}

// Un cuarto oscuro con velas alrededor: es lo que se refleja en el latón
function createEnvironment(renderer) {
  const room = new Scene();
  const disposables = [];
  const add = (geometry, color, intensity, place) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(intensity) });
    const mesh = new Mesh(geometry, material);
    place(mesh);
    room.add(mesh);
    disposables.push(geometry, material);
    return mesh;
  };

  add(new SphereGeometry(12, 32, 16), '#1b2348', 1, () => {}).material.side = BackSide;
  add(new SphereGeometry(3.4, 24, 16), '#fff2dd', 9, (m) => m.position.set(-3.5, 9.5, 6));
  add(new SphereGeometry(2, 24, 16), '#9db8ff', 5, (m) => m.position.set(9, 4.5, 3));
  add(new CylinderGeometry(11, 11, 2.2, 40, 1, true, 2.4, 1.5), '#ffb25a', 2.6, (m) => {
    m.material.side = DoubleSide;
    m.position.y = -3.5;
  });
  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * TAU + 0.3;
    add(new SphereGeometry(0.42, 12, 8), '#ffc56e', 26, (m) =>
      m.position.set(Math.sin(angle) * 9.5, -0.8 + (i % 3) * 1.3, Math.cos(angle) * 9.5),
    );
  }

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.015);
  generator.dispose();
  disposables.forEach((item) => item.dispose());
  return target;
}

class Spring {
  constructor(stiffness, damping, value = 0) {
    Object.assign(this, { stiffness, damping, value, target: value, velocity: 0 });
  }

  step(dt, force = 0) {
    this.velocity +=
      (this.stiffness * (this.target - this.value) - this.damping * this.velocity + force) * dt;
    this.value += this.velocity * dt;
  }

  get moving() {
    return Math.abs(this.velocity) > 0.002 || Math.abs(this.target - this.value) > 0.001;
  }
}

function catmullRom(a, b, c, d, t) {
  return (
    b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  );
}

class Ribbon {
  constructor({ color, length, angle, phase, drift }) {
    this.phase = phase;
    this.drift = drift;
    this.segment = length / (RIBBON_NODES - 1);
    // Punto de amarre en el aro, en coordenadas del cuerpo
    this.anchor = new Vector3(1.02 * Math.sin(angle), 0, 1.02 * Math.cos(angle));
    this.nodes = Array.from({ length: RIBBON_NODES }, (_, i) => new Vector3(0, -i * this.segment, 0));
    this.previous = this.nodes.map((node) => node.clone());
    this.curve = Array.from({ length: RIBBON_ROWS }, () => new Vector3());

    this.geometry = new BufferGeometry();
    const attribute = () =>
      new BufferAttribute(new Float32Array(RIBBON_ROWS * 9), 3).setUsage(DynamicDrawUsage);
    this.geometry.setAttribute('position', attribute());
    this.geometry.setAttribute('normal', attribute());
    const index = [];
    for (let row = 0; row < RIBBON_ROWS - 1; row++) {
      for (let column = 0; column < 2; column++) {
        const a = row * 3 + column;
        index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
    }
    this.geometry.setIndex(index);
    this.material = new MeshStandardMaterial({ color, side: DoubleSide, roughness: 0.42 });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.energy = 1;
  }

  settle(anchor) {
    this.nodes.forEach((node, i) => {
      node.copy(anchor).add(scratch.set(Math.sin(i * 0.4 + this.phase) * 0.02 * i, -i * this.segment, 0));
      this.previous[i].copy(node);
    });
  }

  step(dt, anchor, force) {
    let motion = 0;
    for (let i = 1; i < RIBBON_NODES; i++) {
      const node = this.nodes[i];
      const before = this.previous[i];
      const drag = 0.978;
      const next = scratch.copy(node).sub(before).multiplyScalar(drag);
      motion = Math.max(motion, next.lengthSq());
      next.addScaledVector(force, dt * dt).add(node);
      next.x += this.drift * dt * dt;
      before.copy(node);
      node.copy(next);
    }
    this.nodes[0].copy(anchor);
    for (let pass = 0; pass < 5; pass++) {
      for (let i = 1; i < RIBBON_NODES; i++) {
        const a = this.nodes[i - 1];
        const b = this.nodes[i];
        const delta = scratch.copy(b).sub(a);
        const distance = delta.length() || 1e-6;
        const correction = (distance - this.segment) / distance;
        if (i === 1) {
          b.addScaledVector(delta, -correction);
        } else {
          a.addScaledVector(delta, correction * 0.5);
          b.addScaledVector(delta, -correction * 0.5);
        }
      }
    }
    this.energy = Math.sqrt(motion) / dt;
  }

  draw() {
    const position = this.geometry.attributes.position;
    const normal = this.geometry.attributes.normal;
    const node = (index) => this.nodes[Math.max(0, Math.min(RIBBON_NODES - 1, index))];
    this.curve.forEach((point, row) => {
      const index = Math.min(RIBBON_NODES - 2, Math.floor(row / RIBBON_DETAIL));
      const t = row / RIBBON_DETAIL - index;
      ['x', 'y', 'z'].forEach((axis) => {
        point[axis] = catmullRom(
          node(index - 1)[axis],
          node(index)[axis],
          node(index + 1)[axis],
          node(index + 2)[axis],
          t,
        );
      });
    });

    for (let row = 0; row < RIBBON_ROWS; row++) {
      const point = this.curve[row];
      const along = row / RIBBON_DETAIL;
      tangent
        .copy(this.curve[Math.min(row + 1, RIBBON_ROWS - 1)])
        .sub(this.curve[Math.max(row - 1, 0)])
        .normalize();
      side.crossVectors(tangent, VIEW);
      if (side.lengthSq() < 0.05) side.set(1, 0, 0).addScaledVector(tangent, -tangent.x);
      side.normalize();
      binormal.crossVectors(tangent, side);
      // La cinta va girando sobre sí misma, y eso le da los brillos del satén
      const twist = 0.9 * Math.sin(along * 0.4 + this.phase) * Math.min(1, along / 5);
      side.multiplyScalar(Math.cos(twist)).addScaledVector(binormal, Math.sin(twist));
      face.crossVectors(tangent, side).normalize();

      const half = 0.045 + 0.027 * Math.min(1, along / 6);
      const last = row === RIBBON_ROWS - 1;
      for (let column = -1; column <= 1; column++) {
        const slot = row * 3 + column + 1;
        const notch = last && column === 0 ? -0.075 : 0;
        position.setXYZ(
          slot,
          point.x + side.x * half * column + tangent.x * notch,
          point.y + side.y * half * column + tangent.y * notch,
          point.z + side.z * half * column + tangent.z * notch,
        );
        normal.setXYZ(slot, face.x, face.y, face.z);
      }
    }
    position.needsUpdate = true;
    normal.needsUpdate = true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}

const VIEW = new Vector3(0, 0, 1);
const scratch = new Vector3();
const tangent = new Vector3();
const side = new Vector3();
const binormal = new Vector3();
const face = new Vector3();
const anchorPoint = new Vector3();
const inverse = new Matrix4();
const rayOrigin = new Vector3();
const rayDirection = new Vector3();

export class PanderetaScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.1, 60);
    this.camera.position.z = CAMERA_DISTANCE;
    this.lightRoom();
    canvas.addEventListener('webglcontextrestored', this.restore);

    const key = new DirectionalLight('#ffffff', 1.9);
    key.position.set(-3, 5, 6);
    const fill = new DirectionalLight('#ffe2c4', 1.3);
    fill.position.set(1.5, -4, 5);
    const rim = new DirectionalLight('#a9bbff', 0.8);
    rim.position.set(5, 1.5, -2);
    this.scene.add(key, fill, rim);

    this.rig = new Group(); // posición y tamaño en la pantalla
    this.pose = new Group(); // inclinación y sacudidas
    this.body = new Group(); // la pandereta, con el eje mirando a quien toca
    this.body.rotation.x = Math.PI / 2;
    this.pose.add(this.body);
    this.rig.add(this.pose);
    this.scene.add(this.rig);
    this.disposables = [];
    this.build();

    this.offset = { x: new Spring(170, 12), y: new Spring(170, 12), z: new Spring(260, 15) };
    this.turn = {
      x: new Spring(150, 11, REST_TILT),
      y: new Spring(150, 11, 0),
      z: new Spring(120, 12, REST_ROLL),
    };
    this.placement = { x: new Spring(70, 15), y: new Spring(70, 15), scale: new Spring(70, 15, 1) };
    this.push = new Vector3();
    this.down = new Vector3(0, -1, 0);
    this.ribbonForce = new Vector3();
    this.rattle = 0;
    this.flash = 0;
    this.time = 0;
    this.placed = false;
    this.applyPose();
    this.ribbons.forEach((ribbon) => ribbon.settle(this.anchorOf(ribbon)));
  }

  lightRoom() {
    this.environment?.dispose();
    this.environment = createEnvironment(this.renderer);
    this.scene.environment = this.environment.texture;
  }

  // Con la app en segundo plano el sistema puede quitarle la memoria gráfica.
  // Three.js recupera todo menos los reflejos, que se calculan aquí.
  restore = () => {
    this.lightRoom();
    this.wake();
  };

  track(...items) {
    this.disposables.push(...items);
    return items[0];
  }

  build() {
    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const wood = this.track(new CanvasTexture(paintWood()));
    wood.wrapS = RepeatWrapping;
    wood.wrapT = RepeatWrapping;
    wood.colorSpace = SRGBColorSpace;
    wood.anisotropy = anisotropy;
    const lacquer = this.track(
      new MeshPhysicalMaterial({
        map: wood,
        roughness: 0.5,
        clearcoat: 0.9,
        clearcoatRoughness: 0.16,
        side: DoubleSide,
      }),
    );
    const brass = this.track(new MeshStandardMaterial({ color: '#e9b44c', metalness: 1, roughness: 0.2 }));
    const gilt = this.track(new MeshStandardMaterial({ color: '#efbf5e', metalness: 1, roughness: 0.32 }));

    const add = (geometry, material, parent = this.body) => {
      const mesh = new Mesh(this.track(geometry), material);
      parent.add(mesh);
      return mesh;
    };

    // Aro: dos bandas completas unidas por los pilares que dejan las ranuras
    add(bandGeometry(SLOT_HALF, HALF_HEIGHT), lacquer);
    add(bandGeometry(-HALF_HEIGHT, -SLOT_HALF), lacquer);
    const pitch = TAU / SLOTS;
    this.jingles = [];
    const jingle = this.track(jingleGeometry());
    const pin = this.track(new CylinderGeometry(0.011, 0.011, SLOT_HALF * 2, 8));

    for (let slot = 0; slot < SLOTS; slot++) {
      const center = slot * pitch;
      const start = center + SLOT_ARC / 2;
      const length = pitch - SLOT_ARC;
      add(bandGeometry(-SLOT_HALF - 0.004, SLOT_HALF + 0.004, { start, length, segments: 14, bevel: 0.002 }), lacquer);
      add(capGeometry(start, -SLOT_HALF, SLOT_HALF), lacquer);
      add(capGeometry(start + length, -SLOT_HALF, SLOT_HALF), lacquer);

      const radius = (INNER + OUTER) / 2;
      const post = new Mesh(pin, brass);
      post.position.set(radius * Math.sin(center), 0, radius * Math.cos(center));
      this.body.add(post);

      [1, -1].forEach((facing) => {
        const holder = new Group();
        holder.position.set(radius * Math.sin(center), 0, radius * Math.cos(center));
        const disc = new Mesh(jingle, brass);
        if (facing < 0) disc.rotation.x = Math.PI;
        holder.add(disc);
        this.body.add(holder);
        const seed = slot * 2.4 + facing;
        this.jingles.push({
          holder,
          rest: facing * 0.021,
          leanX: 0.05 * Math.sin(seed * 5.1),
          leanZ: 0.05 * Math.cos(seed * 3.7),
          speed: 74 + 26 * Math.sin(seed * 9.3),
          phase: seed * 2.9,
        });
      });
    }

    // Parche pintado
    const { color, surface } = paintHead();
    const map = this.track(new CanvasTexture(color));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = anisotropy;
    const finish = this.track(new CanvasTexture(surface));
    finish.anisotropy = anisotropy;
    this.leather = this.track(
      new MeshStandardMaterial({
        map,
        roughnessMap: finish,
        metalnessMap: finish,
        roughness: 1,
        metalness: 1,
        emissive: '#ffe0b0',
        emissiveMap: map,
        emissiveIntensity: 0,
      }),
    );
    add(headGeometry(), this.leather);

    // Tachuelas y cordón dorado que sostienen el parche
    const tackCount = 35;
    const tacks = new InstancedMesh(this.track(new SphereGeometry(0.015, 10, 8)), brass, tackCount);
    const matrix = new Matrix4();
    for (let i = 0; i < tackCount; i++) {
      const angle = (i / tackCount) * TAU;
      matrix.setPosition(1.012 * Math.sin(angle), HEAD_Y - 0.062, 1.012 * Math.cos(angle));
      tacks.setMatrixAt(i, matrix);
    }
    this.track(tacks);
    this.body.add(tacks);
    [
      [HEAD_Y - 0.108, 0.0095],
      [-HALF_HEIGHT + 0.03, 0.006],
    ].forEach(([y, thickness]) => {
      const cord = add(new TorusGeometry(1.006, thickness, 6, 140), gilt);
      cord.rotation.x = Math.PI / 2;
      cord.position.y = y;
    });

    this.ribbons = RIBBONS.map((options) => new Ribbon(options));
    this.ribbons.forEach((ribbon) => this.rig.add(ribbon.mesh));

    // Moño dorado que amarra las cintas al aro
    const knot = add(new SphereGeometry(0.046, 18, 14), gilt);
    knot.position.set(1.02 * Math.sin(-0.45), 0, 1.02 * Math.cos(-0.45));
    knot.scale.set(1.9, 0.9, 1);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.unitsPerPixel =
      (2 * CAMERA_DISTANCE * Math.tan((CAMERA_FOV * Math.PI) / 360)) / Math.max(1, height);
    this.wake();
  }

  // Centro y diámetro del aro en pixeles, relativos al canvas
  place({ x, y, size }) {
    const { placement } = this;
    placement.x.target = (x - this.width / 2) * this.unitsPerPixel;
    placement.y.target = (this.height / 2 - y) * this.unitsPerPixel;
    placement.scale.target = (size / 2) * this.unitsPerPixel;
    if (!this.placed) {
      this.placed = true;
      Object.values(placement).forEach((spring) => {
        spring.value = spring.target;
        spring.velocity = 0;
      });
    }
    this.wake();
  }

  // Dónde cayó un toque: en el parche, en el aro o por fuera
  locate(x, y) {
    this.rig.updateMatrixWorld(true);
    inverse.copy(this.body.matrixWorld).invert();
    rayOrigin.copy(this.camera.position);
    rayDirection
      .set((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0.5)
      .unproject(this.camera)
      .sub(rayOrigin)
      .transformDirection(inverse);
    rayOrigin.applyMatrix4(inverse);
    const distance = (HEAD_Y - rayOrigin.y) / rayDirection.y;
    const point = rayOrigin.addScaledVector(rayDirection, distance);
    const radius = Math.hypot(point.x, point.z);
    return {
      zone: radius < 0.72 ? 'head' : radius < 1.3 ? 'rim' : 'outside',
      x: Math.max(-1.2, Math.min(1.2, point.x)),
      y: Math.max(-1.2, Math.min(1.2, -point.z)),
    };
  }

  hit({ zone, x, y }, force) {
    const strength = 0.45 + force * 0.75;
    this.turn.x.velocity -= y * strength * 5.2;
    this.turn.y.velocity += x * strength * 5.2;
    this.offset.z.velocity -= strength * 4;
    this.rattle = Math.max(this.rattle, strength * (zone === 'head' ? 0.85 : 1));
    if (zone === 'head') this.flash = Math.max(this.flash, strength);
    this.wake();
  }

  shake(force) {
    this.rattle = Math.max(this.rattle, 0.25 + force);
    this.flash = Math.max(this.flash, force * 0.55);
    this.wake();
  }

  // Aceleración del celular: la pandereta se queda atrás, como si colgara
  accelerate({ x, y, z }) {
    this.push.set(x, y, z);
    if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 0.9) this.wake();
  }

  // Hacia dónde queda el suelo: inclina la pandereta y hace caer las cintas
  lean({ x, y, z }) {
    const length = Math.hypot(x, y, z) || 1;
    const next = scratch.set(x / length, y / length, z / length);
    if (next.distanceToSquared(this.down) < 0.0002) return;
    this.down.copy(next);
    this.turn.y.target = next.x * 0.42;
    this.turn.z.target = REST_ROLL - next.x * 0.2;
    this.turn.x.target = REST_TILT + (next.z + 0.55) * 0.34;
    this.wake();
  }

  anchorOf(ribbon) {
    return anchorPoint.copy(ribbon.anchor).applyMatrix4(this.body.matrix).applyMatrix4(this.pose.matrix);
  }

  applyPose() {
    const { offset, turn, placement } = this;
    this.pose.position.set(offset.x.value, offset.y.value, offset.z.value);
    this.pose.rotation.set(turn.x.value, turn.y.value, turn.z.value);
    this.pose.updateMatrix();
    this.body.updateMatrix();
    this.rig.position.set(placement.x.value, placement.y.value, 0);
    this.rig.scale.setScalar(Math.max(0.001, placement.scale.value));
  }

  step(dt) {
    const { offset, turn, push, placement } = this;
    offset.x.step(dt, -push.x * 1.5);
    offset.y.step(dt, -push.y * 1.5);
    offset.z.step(dt, -push.z * 1.1);
    turn.x.step(dt, push.y * 1.1 + push.z * 0.5);
    turn.y.step(dt, -push.x * 1.5);
    turn.z.step(dt, push.x * 0.7);
    Object.values(placement).forEach((spring) => spring.step(dt));
    ['x', 'y'].forEach((axis) => {
      offset[axis].value = Math.max(-0.34, Math.min(0.34, offset[axis].value));
    });
    this.applyPose();

    this.time += dt;
    this.ribbonForce.copy(this.down).multiplyScalar(11).addScaledVector(push, -0.95);
    this.ribbonForce.x += Math.sin(this.time * 1.7) * 0.25;
    this.ribbons.forEach((ribbon) => ribbon.step(dt, this.anchorOf(ribbon), this.ribbonForce));

    this.push.multiplyScalar(Math.exp(-dt / 0.05));
    this.rattle *= Math.exp(-dt / 0.13);
    this.flash *= Math.exp(-dt / 0.11);
  }

  draw() {
    const { rattle } = this;
    this.jingles.forEach(({ holder, rest, leanX, leanZ, speed, phase }) => {
      const wave = this.time * speed + phase;
      holder.position.y = rest + Math.sin(wave) * 0.028 * rattle;
      holder.rotation.x = leanX + Math.sin(wave * 0.83) * 0.17 * rattle;
      holder.rotation.z = leanZ + Math.cos(wave * 1.13) * 0.17 * rattle;
    });
    this.leather.emissiveIntensity = this.flash * 0.26;
    this.ribbons.forEach((ribbon) => ribbon.draw());
    this.renderer.render(this.scene, this.camera);
  }

  get awake() {
    return (
      performance.now() < this.awakeUntil ||
      this.rattle > 0.01 ||
      this.ribbons.some((ribbon) => ribbon.energy > 0.06) ||
      [...Object.values(this.placement), ...Object.values(this.turn)].some((spring) => spring.moving)
    );
  }

  // Solo se dibuja mientras algo se mueve, para no gastar batería
  wake() {
    this.awakeUntil = performance.now() + AWAKE_MS;
    if (this.frame || this.disposed) return;
    this.lastFrame = performance.now();
    this.pending = 0;
    const loop = (now) => {
      this.frame = 0;
      if (this.disposed) return;
      this.pending += Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      while (this.pending >= STEP) {
        this.step(STEP);
        this.pending -= STEP;
      }
      if (this.width) this.draw();
      if (this.awake) this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.canvas.removeEventListener('webglcontextrestored', this.restore);
    this.disposables.forEach((item) => item.dispose());
    this.ribbons.forEach((ribbon) => ribbon.dispose());
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
