import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";

export type Instrument = { model: Group; pose: (attention: number) => void };

/** Meshes use local coordinates, with each moving arm parented to its hinge. */
function part(
  parent: Group,
  geometry: BufferGeometry,
  material: Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function rod(
  parent: Group,
  points: number[][],
  radius: number,
  material: Material,
) {
  const curve = new CatmullRomCurve3(
    points.map(([x, y, z = 0]) => new Vector3(x, y, z)),
  );
  return part(parent, new TubeGeometry(curve, 28, radius, 10), material);
}
function profile(
  parent: Group,
  points: number[][],
  material: Material,
  depth = 0.12,
  bevel = 0.035,
) {
  const outline = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  return part(
    parent,
    new ExtrudeGeometry(outline, {
      depth,
      bevelSegments: 3,
      bevelSize: bevel,
      bevelThickness: bevel,
    }),
    material,
    0,
    0,
    -depth / 2,
  );
}
function pin(
  parent: Group,
  material: Material,
  r: number,
  d: number,
  x: number,
  y: number,
  z: number,
) {
  const m = part(parent, new CylinderGeometry(r, r, d, 36), material, x, y, z);
  m.rotation.x = Math.PI / 2;
  return m;
}
function surface(color: number, roughness = 0.22, metalness = 1) {
  return new MeshStandardMaterial({
    color,
    roughness,
    metalness,
    side: DoubleSide,
  });
}
function cap(parent: Group, x: number, y: number, z: number, r: number) {
  const steel = surface(0xd2d5da, 0.17);
  const copper = surface(0xff550c, 0.24, 0.68);
  pin(parent, steel, r, 0.11, x, y, z);
  pin(parent, copper, r * 0.85, 0.065, x, y, z + 0.08);
  pin(parent, surface(0x282729), r * 0.5, 0.04, x, y, z + 0.12);
  const notches = surface(0x3c271c);
  for (let i = 0; i < 14; i++) {
    const a = (i / 7) * Math.PI;
    part(
      parent,
      new BoxGeometry(r * 0.14, r * 0.04, 0.008),
      notches,
      x + r * 0.705 * Math.cos(a),
      y + r * 0.705 * Math.sin(a),
      z + 0.113,
    ).rotation.z = a;
  }
  part(
    parent,
    new BoxGeometry(r * 0.78, 0.024, 0.016),
    steel,
    x,
    y,
    z + 0.147,
  ).rotation.z = 0.65;
}

/** Faceted grind with a curved spine and a thinning cutting edge. */
function edge(parent: Group, steel: Material) {
  const points: number[] = [];
  const sections = [
    [0, 0.29, 0.12],
    [0.7, 0.3, 0.135],
    [2.5, 0.245, 0.11],
    [3.9, 0.15, 0.07],
    [4.92, 0, 0],
  ];
  for (let i = 1; i < sections.length; i++) {
    const band = ([x, y, z]: number[]) => [
      [x, -0.09, 0],
      [x, y * 0.3, z],
      [x, y, z * 0.66],
      [x, y, -z * 0.72],
      [x, -0.09, 0],
    ];
    const a = band(sections[i - 1]),
      b = band(sections[i]);
    for (let j = 0; j < a.length - 1; j++) {
      points.push(
        ...a[j],
        ...b[j],
        ...a[j + 1],
        ...b[j],
        ...b[j + 1],
        ...a[j + 1],
      );
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(points, 3));
  geo.computeVertexNormals();
  part(parent, geo, steel);
}
export function shears(): Instrument {
  const model = new Group();
  const steel = surface(0xd4d7dd, 0.135);
  const dark = surface(0x171719, 0.29, 0.35);
  const arms = [1, -1].map((side) => {
    const arm = new Group();
    model.add(arm);
    arm.position.z = side * 0.099;
    arm.scale.y = side;
    edge(arm, steel);
    profile(
      arm,
      [
        [-0.03, 0.22],
        [-0.65, 0.145],
        [-1.95, -0.31],
        [-2.63, -0.4],
        [-2.61, -0.58],
        [-1.95, -0.54],
        [-0.52, -0.23],
        [-0.02, -0.16],
      ],
      steel,
      0.095,
      0.052,
    );
    const x = side === 1 ? -3.36 : -3.25,
      y = -0.9;
    const ring = part(arm, new TorusGeometry(0.73, 0.137, 14, 64), steel, x, y);
    ring.scale.x = 1.15;
    ring.rotation.z = 0.31;
    const lining = part(
      arm,
      new TorusGeometry(0.585, 0.064, 10, 64),
      dark,
      x,
      y,
    );
    lining.scale.x = 1.15;
    lining.rotation.z = 0.31;
    if (side === 1) {
      rod(
        arm,
        [
          [-4.12, -1.15],
          [-4.43, -1.12],
          [-4.75, -1.02],
          [-4.94, -0.87],
        ],
        0.089,
        steel,
      );
      part(arm, new SphereGeometry(0.12, 12, 10), steel, -4.94, -0.87);
      pin(arm, dark, 0.097, 0.14, -2.59, -0.34, 0.08);
    }
    return arm;
  });
  cap(model, 0, 0, 0.24, 0.34);
  pin(model, steel, 0.26, 0.12, 0, 0, -0.18);
  model.rotation.z = 2.57;
  model.scale.setScalar(1.02);
  return {
    model,
    pose(t) {
      const angle = 0.179 - 0.145 * t;
      arms[0].rotation.z = angle;
      arms[1].rotation.z = -angle;
    },
  };
}

export function razor(): Instrument {
  const model = new Group(),
    arm = new Group();
  const steel = surface(0xd7d9de, 0.19);
  const horn = surface(0x151618, 0.25, 0.52);
  const copper = surface(0xff6321, 0.22, 0.69);
  const body = [
    [0.12, 0.18],
    [-0.16, 0.24],
    [-1.2, 0.35],
    [-2.8, 0.34],
    [-4.48, 0.14],
    [-4.97, -0.1],
    [-5.08, -0.28],
    [-4.96, -0.54],
    [-4.48, -0.59],
    [-3.4, -0.54],
    [-1.8, -0.41],
    [-0.22, -0.27],
    [0.12, -0.16],
  ];
  for (const side of [-1, 1]) {
    profile(model, body, steel, 0.03, 0.025).position.z = 0.12 * side;
    profile(model, body, horn, 0.115, 0.06).position.z = 0.215 * side;
    rod(
      model,
      [
        [-4.82, -0.18, side * 0.352],
        [-3.73, -0.13, side * 0.352],
        [-2, -0.08, side * 0.352],
        [-0.51, 0, side * 0.352],
      ],
      0.023,
      copper,
    );
  }
  model.add(arm);
  profile(
    arm,
    [
      [-1.11, 0.26],
      [-0.84, 0.12],
      [-0.28, -0.17],
      [0.8, -0.16],
      [1.23, -0.27],
      [1.5, -0.88],
      [4.7, -0.88],
      [4.98, -0.73],
      [5.06, 0.22],
      [1.47, 0.24],
      [1.1, 0.15],
      [-0.45, 0.16],
      [-1.1, 0.43],
    ],
    steel,
    0.065,
    0.028,
  );
  profile(
    arm,
    [
      [1.5, -0.34],
      [1.65, -0.77],
      [4.66, -0.77],
      [4.92, -0.65],
      [4.97, -0.34],
    ],
    surface(0xffffff, 0.07),
    0.016,
    0.005,
  ).position.z = 0.061;
  rod(
    arm,
    [
      [1.44, 0.21, 0.066],
      [3, 0.21, 0.066],
      [5, 0.21, 0.066],
    ],
    0.034,
    steel,
  );
  for (let i = 0; i < 11; i++)
    part(arm, new BoxGeometry(0.018, 0.1, 0.135), horn, 0.36 + i * 0.077, 0.11);
  cap(model, 0, 0, 0.36, 0.225);
  cap(model, -4.62, -0.25, 0.36, 0.165);
  model.rotation.z = -0.02;
  return {
    model,
    pose(t) {
      arm.rotation.z = -0.925 + t * 0.82;
    },
  };
}
export function brush(): Instrument {
  const model = new Group();
  const steel = surface(0xdde0e3, 0.18),
    horn = surface(0x242428, 0.27, 0.54),
    copper = surface(0xfc641b, 0.22, 0.69);
  const lathe = (points: number[][], material: Material) =>
    part(
      model,
      new LatheGeometry(
        points.map(([x, y]) => new Vector2(x, y)),
        64,
      ),
      material,
    );
  lathe(
    [
      [0, -4],
      [1.52, -4],
      [1.6, -3.95],
      [1.69, -3.8],
      [1.72, -3.58],
      [1.6, -3.23],
      [1.27, -2.8],
      [1.13, -2.5],
      [1.12, -2.3],
      [1.15, -2.06],
      [1.39, -1.68],
      [1.6, -1.4],
      [1.68, -1.32],
      [1.68, -0.58],
      [0, -0.58],
    ],
    horn,
  );
  lathe(
    [
      [1.63, -1.4],
      [1.72, -1.34],
      [1.72, -0.3],
      [1.68, -0.23],
      [1.55, -0.23],
      [1.55, -1.4],
    ],
    steel,
  );
  for (const [radius, y] of [
    [1.7, -3.65],
    [1.15, -2.5],
    [1.13, -2.36],
    [1.72, -1.2],
    [1.72, -0.49],
  ]) {
    part(
      model,
      new TorusGeometry(radius, 0.038, 8, 56),
      copper,
      0,
      y,
    ).rotation.x = Math.PI / 2;
  }
  const hair = surface(0x413b35, 0.74, 0.15);
  lathe(
    [
      [0, -0.38],
      [1.52, -0.38],
      [2.08, 2.38],
      [1.83, 2.98],
      [1.49, 3.55],
      [0.98, 3.87],
      [0, 4.1],
    ],
    hair,
  );
  // Tapered bristles arranged in concentric rows, batched into a single mesh.
  const points: number[] = [],
    colors: number[] = [];
  for (let ring = 0; ring <= 14; ring++) {
    const n = 153 - ring * 10;
    const radius = 1 - ring * 0.068;
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * 2 * Math.PI + ring * 0.37;
      const tone = 0.61 + 0.34 * Math.cos(237.5 * i + ring * 11);
      const v = (t: number, d: number) => {
        const a = angle + ((d * (1 - t * 0.92)) / n) * 3.34;
        const r = radius * (1.55 + t * 0.68);
        return [
          r * Math.cos(a),
          -0.4 +
            t *
              (3.25 +
                1.35 * (1 - radius ** 3) +
                0.19 * Math.sin(i * 31.16 + ring)),
          r * Math.sin(a),
        ];
      };
      for (const [lo, hi] of [
        [0, 0.5],
        [0.5, 0.72],
        [0.72, 1],
      ]) {
        for (const [t, d] of [
          [lo, -1],
          [lo, 1],
          [hi, -1],
          [hi, -1],
          [lo, 1],
          [hi, 1],
        ]) {
          const k = tone * (t < 0.65 ? 0.023 : t < 0.74 ? 0.26 : 0.65);
          colors.push(k, k * 0.92, k * 0.79);
          points.push(...v(t, d));
        }
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  part(
    model,
    geo,
    new MeshStandardMaterial({
      vertexColors: true,
      side: DoubleSide,
      roughness: 0.7,
    }),
  );
  model.rotation.z = 0.76;
  model.scale.setScalar(0.87);
  return {
    model,
    pose(t) {
      model.rotation.y = t * 1.1;
    },
  };
}
