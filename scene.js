let lastFrame = 0;
const waves = [];
const ISLAND_POS = {
  // 副島群島：每一站一座島，相鄰以木橋相連（西左東右、北上）
  hub: [-34, -32], // 鏡面池集合點島
  tung: [-14, -34], // 桐花平台島（熱身區，非打卡站）
  fusen: [-44, -8], // 富森溫室島（地標）
  yongshan: [14, 4], // 詠山館島（地標）
  s1: [-4, 6], // 土地公廟島（中央）
  s2: [34, 10], // 迎風草原島（東南大草原）
  s3: [42, -14], // 米拉草原島（並排列最右）
  s4: [0, -14], // 荷塘島（並排列最左）
  s5: [20, -14], // 童趣園地島（並排列中間）
  s6: [-20, -12], // 星月草坪島
  s7: [-28, 14], // 生態池島（西南森林）
  h1: [-48, 30], // 隱藏1・環山步道入口・敲鐘島（西南）
  h2: [-14, 36], // 隱藏2・環山步道中段島（南側步道）
  h3: [-52, -30], // 隱藏3・環形劇場島（遠西北）
};
// 荷塘(s4) → 童趣園地(s5) → 米拉草原(s3)：同一緯度並排（z 皆 -14），由西到東
const portrait = innerWidth < innerHeight * 0.88;
if (portrait)
  Object.assign(ISLAND_POS, {
    h3: [-28, -55],
    hub: [-2, -52],
    tung: [24, -54],
    fusen: [-26, -29],
    s6: [2, -26],
    yongshan: [25, -30],
    s4: [-26, -3],
    s5: [-2, 1],
    s3: [23, -3],
    s7: [-27, 24],
    s1: [-3, 25],
    s2: [22, 27],
    h1: [-25, 51],
    h2: [1, 53],
  });
const ISLAND_R = {
  hub: 9,
  tung: 7.5,
  fusen: 7,
  yongshan: 7,
  s1: 7.5,
  s2: 11,
  s3: 11,
  s4: 8,
  s5: 9,
  s6: 9,
  s7: 9,
  h1: 7,
  h2: 7.5,
  h3: 8.5,
};
const ISLAND_TOP = {
  hub: 0x5da84e,
  tung: 0x6db95c,
  fusen: 0x55a047,
  yongshan: 0x5da84e,
  s1: 0x63b354,
  s2: 0x7cc45e,
  s3: 0x84c964,
  s4: 0x55a047,
  s5: 0x74bd5c,
  s6: 0x8fce6a,
  s7: 0x3f8a44,
  h1: 0x4c9a4e,
  h2: 0x3f8a44,
  h3: 0x5da84e,
};
const LABEL_Y = {
  hub: 19.8,
  tung: 11.0,
  fusen: 11.4,
  yongshan: 11.8,
  s1: 11.6,
  s2: 11.2,
  s3: 14.2,
  s4: 13.4,
  s5: 10.4,
  s6: 12.4,
  s7: 11.8,
  h1: 11.4,
  h2: 9.6,
  h3: 10.6,
};
const LANDMARKS = ["hub", "tung", "fusen", "yongshan"]; // 非打卡地標（無平台、不可點打卡）
const ISLAND_BADGE = {
  s1: "#e4572e",
  s2: "#f2a03d",
  s3: "#5b8e7d",
  s4: "#4a7ebb",
  s5: "#c86b98",
  s6: "#7d6ba8",
  s7: "#2a9d8f",
  h1: "#b5651d",
  h2: "#3f8a44",
  h3: "#7d6ba8",
};
let island = null; // {renderer, scene, camera, labels, markers, cam, fly, clouds, boats}
let islandFailed = false;

function islandMat(color) {
  return new THREE.MeshLambertMaterial({ color });
}
function islandBox(w, h, d, color, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), islandMat(color));
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  return m;
}
function islandDisc(r, color, x, z, sx, sz) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.18, 28),
    islandMat(color),
  );
  m.position.set(x, 3.09, z);
  m.scale.set(sx || 1, 1, sz || 1);
  return m;
}
function islandHouse(x, z, wall, roof, s) {
  const g = new THREE.Group();
  g.add(islandBox(2.4 * s, 1.6 * s, 2 * s, wall, 0, 0.8 * s, 0));
  const r = new THREE.Mesh(
    new THREE.ConeGeometry(2.1 * s, 1.2 * s, 4),
    islandMat(roof),
  );
  r.position.y = 2.2 * s;
  r.rotation.y = Math.PI / 4;
  r.scale.z = 0.82;
  g.add(r);
  g.position.set(x, 3, z);
  return g;
}

function initIsland() {
  const wrap = document.getElementById("islandWrap");
  if (typeof THREE === "undefined") throw new Error("Three.js 未載入");
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(pixelRatio());
  wrap.insertBefore(renderer.domElement, wrap.firstChild);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fd3e0);
  scene.fog = new THREE.Fog(0x8fd3e0, 360, 700);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 900);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6fae7e, 0.72));
  const sun = new THREE.DirectionalLight(0xfff2d8, 0.62);
  sun.position.set(-50, 80, -30);
  scene.add(sun);

  // 海（副島群島：每一站一座島，海面分隔，相鄰島以木橋相連）
  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(420, 48),
    islandMat(0x3ba4ab),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = 0;
  scene.add(sea);
  const glitter = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 0.19),
    new THREE.MeshBasicMaterial({
      color: 0xbaffef,
      transparent: true,
      opacity: 0.48,
    }),
    1150,
  );
  const dot = new THREE.Object3D();
  dot.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 1150; i++) {
    dot.position.set(
      Math.sin(i * 483.36) * 117,
      0.09,
      Math.sin(i * 42.643) * 110,
    );
    dot.scale.x = 0.35 + Math.abs(Math.cos(i)) * 1.8;
    dot.updateMatrix();
    glitter.setMatrixAt(i, dot.matrix);
  }
  scene.add(glitter);

  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 每座副島：圓盤平頂（主題草綠）＋沙色崖邊＋淺色近岸圈
  Object.keys(ISLAND_POS).forEach((id) => {
    const [x, z] = ISLAND_POS[id],
      r = ISLAND_R[id];
    const shore = new THREE.Mesh(
      new THREE.CircleGeometry(r * 1.22, 36),
      islandMat(0x86daca),
    );
    shore.rotation.x = -Math.PI / 2;
    shore.position.set(x, 0.06, z);
    scene.add(shore);
    const wave = new THREE.Mesh(
      new THREE.RingGeometry(r * 1.19, r * 1.21, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.4,
      }),
    );
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(x, 0.1, z);
    scene.add(wave);
    waves.push(wave);
    for (let j = 0; j < 8; j++) {
      const a = j * 0.785 + Math.sin(x + j) * 0.3,
        rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.48 + (j % 3) * 0.26),
          islandMat(j % 2 ? 0x89998c : 0xbbad8e),
        );
      rock.position.set(x + r * Math.cos(a), 0.46, z + r * Math.sin(a));
      rock.scale.y = 1.6;
      scene.add(rock);
    }
    const geo = new THREE.CylinderGeometry(r, r * 0.68, 3, 26, 1);
    const posAttr = geo.attributes.position; // 島緣微抖動，有機輪廓
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i),
        pz = posAttr.getZ(i);
      const d = Math.hypot(px, pz);
      if (d > r * 0.5) {
        const k = 1 + (rnd() - 0.5) * 0.07;
        posAttr.setX(i, px * k);
        posAttr.setZ(i, pz * k);
      }
    }
    geo.computeVertexNormals();
    const isle = new THREE.Mesh(geo, [
      islandMat(0xdfc491),
      islandMat(ISLAND_TOP[id]),
      islandMat(0xdfc491),
    ]);
    isle.position.set(x, 1.5, z);
    scene.add(isle); // 島面 y=3
  });

  // 木橋：相鄰島之間木板＋欄杆柱；連往隱藏島的橋先灰化（霧中支線感）
  const BRIDGES = portrait
    ? [
        ["h3", "hub", 1],
        ["hub", "tung"],
        ["hub", "fusen"],
        ["hub", "s6"],
        ["tung", "yongshan"],
        ["fusen", "s4"],
        ["s6", "s5"],
        ["yongshan", "s3"],
        ["s4", "s5"],
        ["s5", "s3"],
        ["s4", "s7"],
        ["s5", "s1"],
        ["s3", "s2"],
        ["s7", "s1"],
        ["s1", "s2"],
        ["s7", "h1", 1],
        ["h1", "h2", 1],
        ["s1", "h2", 1],
      ]
    : [
        ["h3", "hub", 1],
        ["hub", "tung"],
        ["hub", "fusen"],
        ["tung", "s6"],
        ["s6", "s4"],
        ["s4", "s5"],
        ["s5", "s3"],
        ["s5", "s2"],
        ["s3", "s2"],
        ["s6", "s1"],
        ["s4", "s1"],
        ["s1", "yongshan"],
        ["yongshan", "s2"],
        ["s1", "s7"],
        ["fusen", "s7"],
        ["s7", "h1", 1],
        ["h1", "h2", 1],
        ["h2", "s2", 1],
      ];
  BRIDGES.forEach(([a, b, foggy]) => {
    const A = ISLAND_POS[a],
      B = ISLAND_POS[b];
    const dx = B[0] - A[0],
      dz = B[1] - A[1],
      len = Math.hypot(dx, dz);
    const ux = dx / len,
      uz = dz / len;
    const start = ISLAND_R[a] * 0.72,
      end = len - ISLAND_R[b] * 0.72;
    const plankColor = foggy ? 0x93a29b : 0xc9a06a,
      postColor = foggy ? 0x8d9994 : 0x8a5a33;
    for (let d = start; d <= end; d += 1.55) {
      const t = (d - start) / Math.max(1, end - start);
      const y = 2.55 + Math.sin(t * Math.PI) * 0.55; // 微拱橋面
      const plank = islandBox(
        2.5,
        0.24,
        1.25,
        plankColor,
        A[0] + ux * d,
        y,
        A[1] + uz * d,
        Math.atan2(ux, uz),
      );
      scene.add(plank);
      if (Math.round(d * 10) % 46 < 16) {
        // 欄杆柱（間隔約 4.6）
        [-1.15, 1.15].forEach((off) => {
          scene.add(
            islandBox(
              0.22,
              1.15,
              0.22,
              postColor,
              A[0] + ux * d - uz * off,
              y + 0.55,
              A[1] + uz * d + ux * off,
            ),
          );
        });
      }
    }
  });

  // 各島主題地景（座標皆相對島心，避開中央打卡平台）
  const P = (id) => ISLAND_POS[id];
  // 鏡面池：池面＋麻布雅舍建築群
  scene.add(
    islandDisc(3.4, 0x5db9dd, P("hub")[0] - 1, P("hub")[1] + 2.5, 1.3, 0.8),
  );
  const bigHouse = (x, z, w, d, h, wall, roof, ry) => {
    const g = new THREE.Group();
    g.add(islandBox(w, h, d, wall, 0, h / 2, 0));
    const r = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.72, h * 0.55, 4),
      islandMat(roof),
    );
    r.position.y = h + h * 0.27;
    r.rotation.y = Math.PI / 4;
    r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    g.add(r);
    g.position.set(x, 3, z);
    if (ry) g.rotation.y = ry;
    scene.add(g);
    return g;
  };
  bigHouse(P("hub")[0] + 2.5, P("hub")[1] - 3.5, 6, 3, 2.4, 0xf2ede0, 0x5a6b72);
  bigHouse(
    P("hub")[0] - 3.5,
    P("hub")[1] - 3,
    4.5,
    3.4,
    3.0,
    0xe9e4d8,
    0x46545c,
    0.25,
  );
  bigHouse(
    P("yongshan")[0],
    P("yongshan")[1] - 1,
    6.5,
    4.5,
    3.2,
    0xdfe9ec,
    0x33424e,
    -0.35,
  ); // 詠山館
  const greenhouse = (x, z, s, ry) => {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(4 * s, 2.2 * s, 3 * s),
      new THREE.MeshLambertMaterial({
        color: 0xbfe3dd,
        transparent: true,
        opacity: 0.75,
      }),
    );
    glass.position.y = 1.1 * s;
    g.add(glass);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.6 * s, 1.2 * s, 4),
      new THREE.MeshLambertMaterial({
        color: 0x9fd3c9,
        transparent: true,
        opacity: 0.8,
      }),
    );
    roof.position.y = 2.8 * s;
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 0.75;
    g.add(roof);
    g.position.set(x, 3, z);
    if (ry) g.rotation.y = ry;
    scene.add(g);
  };
  greenhouse(P("fusen")[0], P("fusen")[1], 1.1, 0.3); // 富森溫室
  // 桐花平台：木棧台＋白色油桐樹
  scene.add(
    islandBox(7.5, 0.7, 4.6, 0xb98a5a, P("tung")[0], 3.35, P("tung")[1]),
  );
  [
    [-4.5, -3],
    [4.5, -3.2],
    [-4, 2.8],
    [4.8, 2.6],
  ].forEach((o) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 1.6, 6),
      islandMat(0x7a5a3a),
    );
    trunk.position.y = 0.8;
    t.add(trunk);
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 12, 10),
      islandMat(0xffffff),
    );
    crown.position.y = 2.4;
    crown.scale.y = 0.8;
    t.add(crown);
    t.position.set(P("tung")[0] + o[0], 3, P("tung")[1] + o[1]);
    scene.add(t);
  });
  // 荷塘：池面＋蓮葉蓮花
  scene.add(islandDisc(4.2, 0x5db9dd, P("s4")[0], P("s4")[1] + 1.5, 1.3, 0.8));
  [
    [-2.5, -0.5],
    [2.8, 2.8],
    [-0.5, 3.6],
    [3.4, -0.8],
  ].forEach((o) => {
    scene.add(
      islandDisc(0.6, 0x3f9e5f, P("s4")[0] + o[0], P("s4")[1] + o[1] + 1, 1, 1),
    );
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 10, 8),
      islandMat(0x6ea049),
    );
    f.position.set(P("s4")[0] + o[0] + 0.4, 3.45, P("s4")[1] + o[1] + 1.3);
    scene.add(f);
  });
  // 生態池：森林池＋溪流小橋
  scene.add(
    islandDisc(3.6, 0x4aa8c9, P("s7")[0] + 1, P("s7")[1] + 2, 1.25, 0.8),
  );
  // 米拉草原帳篷、迎風草原風箏
  [
    [-5, -3.5, 0xf2c14e],
    [4.5, -4.5, 0xe8e0cc],
    [6, 3, 0xf2a7c3],
  ].forEach((o) => {
    const tent = new THREE.Mesh(
      new THREE.ConeGeometry(1.7, 1.7, 4),
      islandMat(o[2]),
    );
    tent.position.set(P("s3")[0] + o[0], 3.85, P("s3")[1] + o[1]);
    tent.rotation.y = Math.PI / 4;
    scene.add(tent);
  });
  [
    [5, -4, 0xe4572e],
    [7, 1, 0x4a7ebb],
    [-6, -5, 0xf2c14e],
  ].forEach((o) => {
    const kite = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 1.7, 4),
      islandMat(o[2]),
    );
    kite.position.set(P("s2")[0] + o[0], 10.5, P("s2")[1] + o[1]);
    kite.rotation.z = 0.5;
    kite.scale.z = 0.15;
    scene.add(kite);
  });
  // 童趣園地：沙地＋溜滑梯＋鞦韆架＋涼亭
  scene.add(
    islandDisc(3.6, 0xf0dfae, P("s5")[0] + 2, P("s5")[1] + 3, 1.15, 0.85),
  );
  const slide = islandBox(
    0.95,
    0.25,
    3.4,
    0xf2c14e,
    P("s5")[0] - 3.5,
    3.9,
    P("s5")[1] - 2.5,
  );
  slide.rotation.x = 0.55;
  scene.add(slide);
  scene.add(
    islandBox(
      1.2,
      1.9,
      1.2,
      0xe4572e,
      P("s5")[0] - 3.5,
      3.95,
      P("s5")[1] - 4.3,
    ),
  );
  [
    [3.5, -3.5],
    [5.3, -3.5],
  ].forEach((o) =>
    scene.add(
      islandBox(
        0.18,
        2.3,
        0.18,
        0x4a7ebb,
        P("s5")[0] + o[0],
        4.15,
        P("s5")[1] + o[1],
      ),
    ),
  );
  scene.add(
    islandBox(
      2.4,
      0.18,
      0.18,
      0x4a7ebb,
      P("s5")[0] + 4.4,
      5.3,
      P("s5")[1] - 3.5,
    ),
  );
  const pavilion = (x, z) => {
    const g = new THREE.Group();
    [
      [-0.9, -0.9],
      [0.9, -0.9],
      [-0.9, 0.9],
      [0.9, 0.9],
    ].forEach((p) => g.add(islandBox(0.22, 2, 0.22, 0x8a5a33, p[0], 1, p[1])));
    const r = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 1.1, 6),
      islandMat(0xb5651d),
    );
    r.position.y = 2.55;
    g.add(r);
    g.position.set(x, 3, z);
    scene.add(g);
  };
  pavilion(P("s5")[0] + 5, P("s5")[1] + 1.5); // 童趣園地涼亭
  pavilion(P("s6")[0] + 3.5, P("s6")[1] - 3); // 星月草坪松亭
  // 星月草坪：月亮＋星星道具
  const moon = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.34, 8, 20, Math.PI * 1.35),
    islandMat(0xf2c14e),
  );
  moon.position.set(P("s6")[0] - 4, 5.6, P("s6")[1] + 3);
  moon.rotation.z = 2.2;
  scene.add(moon);
  [
    [-1.5, 4.5],
    [2, 5],
    [-5.5, 0.5],
  ].forEach((o) => {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.5),
      islandMat(0xffe08a),
    );
    star.position.set(P("s6")[0] + o[0], 4.1, P("s6")[1] + o[1]);
    scene.add(star);
  });
  // 土地公廟、敲鐘亭、環形劇場
  scene.add(
    islandHouse(P("s1")[0] - 2.5, P("s1")[1] - 2, 0xf3d9b0, 0xb33a2b, 1.75),
  );
  const temple = P("s1");
  for (const side of [-1, 1]) {
    scene.add(
      islandBox(
        0.4,
        3.6,
        0.4,
        0xba4524,
        temple[0] - 2.5 + side * 1.9,
        4.8,
        temple[1] - 0.2,
      ),
    );
    const lion = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.71),
      islandMat(0x818575),
    );
    lion.position.set(temple[0] + side * 2.2, 3.65, temple[1] + 2.9);
    scene.add(lion);
  }
  const bell = new THREE.Group();
  bell.add(
    islandBox(0.35, 3, 0.35, 0x8a5a33, -1, 1.5, 0),
    islandBox(0.35, 3, 0.35, 0x8a5a33, 1, 1.5, 0),
    islandBox(3, 0.4, 0.5, 0xb33a2b, 0, 3.1, 0),
  );
  const bellBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.8, 1.1, 14),
    islandMat(0xd9a441),
  );
  bellBody.position.y = 2.1;
  bell.add(bellBody);
  bell.position.set(P("h1")[0] - 2, 3, P("h1")[1] - 2);
  scene.add(bell);
  for (let i = 0; i < 3; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(2.2 + i * 1.25, 0.36, 8, 24, Math.PI),
      islandMat(0xd8cfc0),
    );
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = Math.PI;
    arc.position.set(P("h3")[0], 3.25 + i * 0.4, P("h3")[1] + 1);
    scene.add(arc);
  }
  // 樹木：每座島散布（生態池／步道島最密，草原島稀疏），避開島心平台
  const TREE_N = {
    hub: 7,
    tung: 4,
    fusen: 8,
    yongshan: 6,
    s1: 7,
    s2: 6,
    s3: 8,
    s4: 6,
    s5: 6,
    s6: 7,
    s7: 20,
    h1: 14,
    h2: 16,
    h3: 9,
  };
  const treePts = [];
  Object.keys(ISLAND_POS).forEach((id) => {
    const [cx, cz] = ISLAND_POS[id],
      r = ISLAND_R[id];
    for (
      let i = 0;
      i < (TREE_N[id] || 6) * 3 &&
      treePts.filter((t) => t[3] === id).length < (TREE_N[id] || 6);
      i++
    ) {
      const a = rnd() * Math.PI * 2,
        d = 3.4 + rnd() * (r - 4.2);
      if (d < 3.4 || d > r - 0.8) continue;
      treePts.push([
        cx + Math.cos(a) * d,
        cz + Math.sin(a) * d,
        0.8 + rnd() * 0.85,
        id,
      ]);
    }
  });
  const trunkIM = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.22, 0.9, 6),
    islandMat(0x8a5a33),
    treePts.length,
  );
  const coneIM = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.16, 3.15, 7),
    islandMat(0x246647),
    treePts.length,
  );
  const dummy = new THREE.Object3D();
  treePts.forEach((p, i) => {
    dummy.position.set(p[0], 3 + 0.45 * p[2], p[1]);
    dummy.scale.setScalar(p[2]);
    dummy.rotation.y = rnd() * 6.28;
    dummy.updateMatrix();
    trunkIM.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 3 + 2.1 * p[2];
    dummy.updateMatrix();
    coneIM.setMatrixAt(i, dummy.matrix);
  });
  scene.add(trunkIM, coneIM);
  const shade = new THREE.InstancedMesh(
    new THREE.CircleGeometry(1, 10),
    new THREE.MeshBasicMaterial({
      color: 0x18452a,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
    treePts.length,
  );
  treePts.forEach(([x, z, s], i) => {
    dummy.position.set(x + 0.6 * s, 3.03, z + 0.46 * s);
    dummy.rotation.set(-Math.PI / 2, 0, -0.55);
    dummy.scale.set(1.64 * s, 0.89 * s, 1);
    dummy.updateMatrix();
    shade.setMatrixAt(i, dummy.matrix);
  });
  scene.add(shade);
  // 米拉草原的石雕，採用分面造型讓小螢幕也能辨識輪廓。
  const stone = (x, y, z, w, h, d, color) => {
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1),
      islandMat(color),
    );
    m.position.set(P("s3")[0] + x, y, P("s3")[1] + z);
    m.scale.set(w, h, d);
    scene.add(m);
  };
  stone(-4, 4.4, 2, 1.5, 1.8, 1.4, 0x9b9887);
  stone(-4, 6.1, 2, 1.7, 1.45, 1.3, 0xb9b4a3);
  stone(3, 4.2, 2, 1.36, 1.5, 1.25, 0xe1dfcb);
  for (const side of [-1, 1]) {
    stone(-4 + side * 0.63, 6.1, 3, 0.42, 0.5, 0.4, 0x263e3a);
    stone(-4 + side * 1.03, 7.15, 2, 0.52, 0.77, 0.46, 0x828475);
    stone(3 + side * 0.55, 6.1, 2, 0.44, 1.39, 0.5, 0xe1dfcb);
    stone(3 + side * 0.5, 4.6, 3, 0.2, 0.23, 0.18, 0x263e3a);
  }
  // 雲與帆船（生活感，少量）
  const clouds = [];
  [
    [-40, 24, -30],
    [10, 27, -42],
    [44, 23, 16],
    [-52, 25, 22],
    [24, 26, 44],
  ].forEach((p) => {
    const c = new THREE.Group();
    [
      [0, 0, 0, 2.6],
      [2.2, -0.3, 0.4, 1.9],
      [-2.2, -0.4, -0.3, 1.7],
    ].forEach((s) => {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(s[3], 14, 10),
        new THREE.MeshLambertMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.92,
        }),
      );
      b.position.set(s[0], s[1], s[2]);
      b.scale.y = 0.55;
      c.add(b);
    });
    c.position.set(p[0], p[1], p[2]);
    scene.add(c);
    clouds.push(c);
  });
  const boats = [];
  [
    [-58, 8, 0.6],
    [58, -24, -0.8],
    [8, 52, 0.2],
  ].forEach((p) => {
    const b = new THREE.Group();
    b.add(islandBox(3.4, 0.9, 1.4, 0xb5651d, 0, 0.45, 0));
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 3.6, 6),
      islandMat(0x8a5a33),
    );
    mast.position.y = 2.4;
    b.add(mast);
    b.scale.setScalar(1.5);
    const sailShape = new THREE.Shape([
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0, 3.1),
      new THREE.Vector2(2, 0.3),
    ]);
    const sail = new THREE.Mesh(
      new THREE.ShapeGeometry(sailShape),
      new THREE.MeshLambertMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
      }),
    );
    sail.position.set(0.12, 0.9, 0);
    b.add(sail);
    b.position.set(p[0], 0.1, p[1]);
    b.rotation.y = p[2];
    scene.add(b);
    boats.push(b);
  });

  // 站點標記：彩色平台＋旗桿＋隊伍色旗（完成才顯示）＋隱藏霧團
  const markers = {},
    labels = {};
  Object.keys(ISLAND_POS).forEach((id) => {
    const [x, z] = ISLAND_POS[id];
    const g = new THREE.Group();
    g.position.set(x, 3, z);
    if (!LANDMARKS.includes(id)) {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.75, 0.55, 20),
        islandMat(ISLAND_BADGE[id]),
      );
      pad.position.y = 0.28;
      pad.userData.stationId = id;
      g.add(pad);
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 3.4, 6),
        islandMat(0xffffff),
      );
      pole.position.y = 2.2;
      pole.userData.stationId = id;
      g.add(pole);
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 1.05),
        new THREE.MeshLambertMaterial({
          color: 0x2e7d5b,
          side: THREE.DoubleSide,
        }),
      );
      flag.position.set(0.9, 3.35, 0);
      flag.visible = false;
      flag.userData.stationId = id;
      g.add(flag);
      const fogBall = new THREE.Mesh(
        new THREE.SphereGeometry(2.5, 16, 12),
        new THREE.MeshLambertMaterial({
          color: 0xdfe8e8,
          transparent: true,
          opacity: 0.78,
        }),
      );
      fogBall.position.y = 1.5;
      fogBall.scale.y = 0.62;
      fogBall.visible = false;
      g.add(fogBall);
      markers[id] = { group: g, pad, flag, fogBall };
      if (["h1", "h2", "h3"].includes(id)) {
        // 浮雲完全遮蔽：多層蓬鬆雲團罩住整座島，未解鎖看不到島與地標
        const cover = new THREE.Group();
        const r = ISLAND_R[id];
        const puffs = [
          [0, 6.2, 0, 4.6],
          [0, 4.6, 0, 4.2],
        ];
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          puffs.push([
            Math.cos(a) * r * 0.62,
            4.2 + (i % 3) * 0.9,
            Math.sin(a) * r * 0.62,
            3.5 + (i % 3) * 0.55,
          ]);
          puffs.push([
            Math.cos(a + 0.35) * r * 1.02,
            2.7 + (i % 2) * 0.8,
            Math.sin(a + 0.35) * r * 1.02,
            3.3 + (i % 3) * 0.5,
          ]);
        }
        puffs.push(
          [r * 0.3, 7.6, -r * 0.25, 3.4],
          [-r * 0.35, 7.3, r * 0.3, 3.0],
          [0, 8.6, 0, 3.2],
        );
        const mats = [];
        puffs.forEach((q, i) => {
          const mat = new THREE.MeshLambertMaterial({
            color: i % 4 === 3 ? 0xe8f1f2 : 0xffffff,
            transparent: true,
            opacity: 0.97,
          });
          mats.push(mat);
          const b = new THREE.Mesh(new THREE.SphereGeometry(q[3], 16, 12), mat);
          b.position.set(q[0], q[1], q[2]);
          b.scale.y = 0.58;
          b.userData.stationId = id;
          cover.add(b);
        });
        cover.userData = { phase: Math.random() * 6.28, mats };
        g.add(cover);
        markers[id].cloudCover = cover;
      }
    } else if (id === "hub") {
      const arch = islandBox(3.6, 0.5, 0.6, 0xb33a2b, 0, 3.3, 0);
      g.add(
        islandBox(0.4, 3.3, 0.4, 0x8a5a33, -1.6, 1.65, 0),
        islandBox(0.4, 3.3, 0.4, 0x8a5a33, 1.6, 1.65, 0),
        arch,
      );
      markers.hub = { group: g };
    } else {
      markers[id] = { group: g }; // 地標：只有標籤
    }
    scene.add(g);
    const clickable = !LANDMARKS.includes(id) || id === "hub" || id === "tung";
    const label = document.createElement(clickable ? "button" : "div");
    label.className =
      "island-label" + (LANDMARKS.includes(id) ? " hub-label" : "");
    if (clickable) label.type = "button";
    wrap.appendChild(label);
    labels[id] = label;
  });

  renderer.domElement.addEventListener("webglcontextlost", () => {
    islandFailed = true;
    showFlat();
  });
  island = {
    renderer,
    scene,
    camera,
    markers,
    labels,
    clouds,
    boats,
    cam: {
      theta: 0,
      phi: homePhi(),
      radius: homeRadius(),
      tx: -2,
      ty: 3,
      tz: 0,
    },
    fly: null,
    dragDist: 0,
    reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
  Object.keys(labels).forEach((id) => {
    if (LANDMARKS.includes(id) && id !== "hub" && id !== "tung") return;
    labels[id].addEventListener("click", () => {
      if (island.dragDist > 8) return; // 拖曳旋轉不觸發點擊
      focusStation(id);
    });
  });
  document
    .getElementById("resetView")
    .addEventListener("click", () =>
      flyTo({
        theta: 0,
        phi: homePhi(),
        radius: homeRadius(),
        tx: -2,
        ty: 3,
        tz: 0,
      }),
    );
  bindIslandPointer(wrap);
  resizeIsland();
  window.addEventListener("resize", resizeIsland);
  requestAnimationFrame(islandFrame);
}

// 手機直式畫面窄，預設鏡頭拉遠才看得到整座島
function homePhi() {
  return 0.6;
}
function homeRadius() {
  const el = document.querySelector("#islandWrap");
  return Math.max(
    portrait ? 139 : 105,
    ((portrait ? 82 : 139) * el.clientHeight) / Math.max(1, el.clientWidth),
  );
}

function resizeIsland() {
  if (!island) return;
  const wrap = document.getElementById("islandWrap");
  const w = wrap.clientWidth,
    h = wrap.clientHeight;
  if (!w || !h) return;
  island.renderer.setSize(w, h);
  island.camera.aspect = w / h;
  island.camera.updateProjectionMatrix();
}

function flyTo(to) {
  if (!island) return;
  island.fly = { from: { ...island.cam }, to, t0: performance.now(), dur: 950 };
}
const HOME_TZ = 0; // 鏡頭目標略往北，讓島落在 HUD 下方
function bindIslandPointer(wrap) {
  const pointers = new Map();
  let lastPinch = 0,
    downAt = 0,
    downX = 0,
    downY = 0;
  wrap.addEventListener("pointerdown", (e) => {
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 1) {
      downAt = performance.now();
      downX = e.clientX;
      downY = e.clientY;
      island.dragDist = 0;
    }
    island.fly = null;
  });
  wrap.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 1) {
      const dx = e.clientX - prev[0],
        dy = e.clientY - prev[1];
      island.dragDist = Math.hypot(e.clientX - downX, e.clientY - downY);
      island.cam.theta -= dx * 0.006;
      island.cam.phi = Math.min(
        1.18,
        Math.max(0.34, island.cam.phi - dy * 0.005),
      );
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      if (lastPinch)
        island.cam.radius = Math.min(
          Math.max(320, homeRadius()),
          Math.max(24, (island.cam.radius * lastPinch) / d),
        );
      lastPinch = d;
      island.dragDist = 99;
    }
  });
  const endPointer = (e) => {
    const wasTap =
      pointers.size === 1 &&
      island.dragDist < 8 &&
      performance.now() - downAt < 450;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinch = 0;
    if (wasTap && e.target === island.renderer.domElement) pickStation(e);
    setTimeout(() => (island.dragDist = 0), 60);
  };
  wrap.addEventListener("pointerup", endPointer);
  wrap.addEventListener("pointercancel", endPointer);
  wrap.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      island.cam.radius = Math.min(
        Math.max(320, homeRadius()),
        Math.max(24, island.cam.radius * (e.deltaY > 0 ? 1.09 : 0.92)),
      );
    },
    { passive: false },
  );
}
function pickStation(e) {
  const wrap = document.getElementById("islandWrap");
  const rect = wrap.getBoundingClientRect();
  const mouse = new THREE.Vector2(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1,
  );
  const ray = new THREE.Raycaster();
  ray.setFromCamera(mouse, island.camera);
  const targets = [];
  Object.values(island.markers).forEach((m) => {
    if (m.pad) targets.push(m.pad, m.flag);
    if (m.cloudCover && m.cloudCover.visible)
      targets.push(...m.cloudCover.children);
  });
  const hit = ray.intersectObjects(targets, false)[0];
  if (hit) focusStation(hit.object.userData.stationId);
}

function islandFrame(now) {
  requestAnimationFrame(islandFrame);
  if (
    !island ||
    document.hidden ||
    !is3D() ||
    now - lastFrame < (quality() === "省電" ? 65 : 30)
  )
    return;
  lastFrame = now;
  if (!island.reduced)
    for (const wave of waves) {
      wave.scale.setScalar(1 + 0.045 * Math.sin(now / 830 + wave.position.x));
      wave.material.opacity =
        0.34 + 0.21 * Math.sin(now / 830 + wave.position.x);
    }

  const wrap = document.getElementById("islandWrap");
  if (wrap.hidden || !wrap.clientWidth) return;
  if (
    island.renderer.domElement.width !==
    Math.round(wrap.clientWidth * pixelRatio())
  )
    resizeIsland();
  const cam = island.cam;
  if (island.fly) {
    const k = Math.min(1, (now - island.fly.t0) / island.fly.dur);
    const ease = 1 - Math.pow(1 - k, 3);
    ["theta", "phi", "radius", "tx", "ty", "tz"].forEach(
      (key) =>
        (cam[key] =
          island.fly.from[key] +
          (island.fly.to[key] - island.fly.from[key]) * ease),
    );
    if (k >= 1) island.fly = null;
  }
  const camera = island.camera;
  camera.top = cam.radius / 2;
  camera.bottom = -camera.top;
  camera.right = (camera.top * wrap.clientWidth) / wrap.clientHeight;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  island.camera.position.set(
    cam.tx + 230 * Math.sin(cam.phi) * Math.sin(cam.theta),
    cam.ty + 230 * Math.cos(cam.phi),
    cam.tz + 230 * Math.sin(cam.phi) * Math.cos(cam.theta),
  );
  island.camera.lookAt(cam.tx, cam.ty, cam.tz);
  if (!island.reduced) {
    island.clouds.forEach((c, i) => {
      c.position.x += 0.012 + i * 0.003;
      if (c.position.x > 75) c.position.x = -75;
    });
    island.boats.forEach((b, i) => {
      b.position.y = 0.1 + Math.sin(now / 900 + i * 2) * 0.16;
      b.rotation.z = Math.sin(now / 1100 + i) * 0.04;
    });
  }
  Object.values(island.markers).forEach((m) => {
    const cover = m.cloudCover;
    if (!cover || !cover.visible) return;
    if (cover.userData.dissipateAt) {
      const k = Math.min(1, (now - cover.userData.dissipateAt) / 1100);
      cover.scale.setScalar(1 + k * 0.55);
      cover.position.y = k * 5;
      cover.userData.mats.forEach((mt) => (mt.opacity = 0.97 * (1 - k)));
      if (k >= 1) {
        cover.visible = false;
        cover.userData.dissipateAt = 0;
      }
    } else if (!island.reduced) {
      cover.position.y = Math.sin(now / 1500 + cover.userData.phase) * 0.38;
      cover.rotation.y = Math.sin(now / 5200 + cover.userData.phase) * 0.06;
    }
  });
  island.renderer.render(island.scene, island.camera);
  // HTML 膠囊標籤投影到站點上方
  const v = new THREE.Vector3();
  Object.keys(island.labels).forEach((id) => {
    const [x, z] = ISLAND_POS[id];
    v.set(x, portrait ? 19 : LABEL_Y[id] || 8.6, z).project(island.camera);
    const label = island.labels[id];
    if (
      Math.abs(v.x) > 1.06 ||
      Math.abs(v.y) > 1.05 ||
      v.z > 1 ||
      label.dataset.cloudHidden === "1"
    ) {
      label.style.display = "none";
      return;
    }
    label.style.display = "flex";
    const half = label.offsetWidth / 2 + 4;
    label.style.left =
      Math.min(
        wrap.clientWidth - half,
        Math.max(half, (v.x * 0.5 + 0.5) * wrap.clientWidth),
      ) + "px";
    label.style.top =
      Math.max(22, (-v.y * 0.5 + 0.5) * wrap.clientHeight) + "px"; // 不蓋住 HUD
  });
}

// 每 8 秒同步時呼叫：只更新旗子／標籤／霧，不重置相機
function updateIsland(me, done) {
  if (IS_ADMIN || islandFailed) return;
  const wrap = document.getElementById("islandWrap");
  try {
    if (!island) initIsland();
  } catch (err) {
    islandFailed = true;
    showFlat();
    wrap.hidden = true;
    document.body.classList.remove("game-mode");
    document.body.classList.add("fallback"); // 無 3D：回到卡片清單版面照常打卡
    return;
  }
  wrap.hidden = false;
  resizeIsland();
  const score = me ? me.score || 0 : 0;
  const setLabel = (id, badge, name, cls) => {
    const label = island.labels[id];
    label.className = "island-label " + cls;
    label.innerHTML = `<span class="badge" style="background:${ISLAND_BADGE[id] || "#b5651d"}">${badge}</span>${esc(name)}`;
  };
  setLabel("hub", "⚑", "鏡面池", "hub-label");
  setLabel("tung", "🌸", "桐花平台", "hub-label");
  setLabel("fusen", "🌿", "富森", "hub-label");
  setLabel("yongshan", "🏛️", "詠山館", "hub-label");
  state.stations.forEach((s) => {
    if (!island.markers[s.id]) return;
    const isDone = progress(s) === "完成";
    const isHidden = s.kind === "隱藏";
    // 隱藏站霧化：h1 滿 8,000 分解鎖；h2/h3 完成 h1 後解鎖（已打卡照常顯示）
    const unlocked = hiddenUnlocked(s, me, done);
    const foggy = isHidden && !unlocked;
    const displayName = stationName(s, unlocked); // 未解鎖不顯示標籤（浮雲遮蔽）
    const badge = isDone ? "✓" : done.has(s.id) ? "…" : ""; // 不顯示編號，學員自行規劃順序
    setLabel(
      s.id,
      badge,
      displayName,
      isDone ? "done-label" : foggy ? "fog-label" : "",
    );
    island.labels[s.id].dataset.cloudHidden = "";

    const m = island.markers[s.id];
    m.flag.visible = isDone;
    if (isDone && me && me.color) m.flag.material.color.set(me.color);
    m.fogBall.visible = false;
    if (m.cloudCover) {
      if (foggy) {
        // 重新鎖定（如重置）：浮雲回復完全遮蔽
        m.cloudCover.visible = true;
        m.cloudCover.userData.dissipateAt = 0;
        m.cloudCover.scale.setScalar(1);
        m.cloudCover.position.y = 0;
        m.cloudCover.userData.mats.forEach((mt) => (mt.opacity = 0.97));
      } else if (m.cloudCover.visible && !m.cloudCover.userData.dissipateAt) {
        m.cloudCover.userData.dissipateAt = performance.now(); // 解鎖：浮雲散去
      }
    }
    m.pad.material.color.set(foggy ? "#aebbb8" : ISLAND_BADGE[s.id]);
  });
}
