// The logo's check mark is the guest's route through a small studio model.
// Everything is built from code: no external models, no tracking, no network calls.
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, CurvePath, CylinderGeometry, DirectionalLight, ExtrudeGeometry,
  Group, HemisphereLight, LatheGeometry, LineCurve3, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, QuadraticBezierCurve3,
  RoomEnvironment, RoundedBoxGeometry, Scene, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
  WebGLRenderer, mergeGeometries, Path
} from './three.js';

const LIME = '#d4fc66', NACHT = '#102927', HELL = '#eef1e6';
const S = 0.11;                                            // logo units -> scene units
const px = (x) => (x - 48) * S, pz = (y) => (y - 50) * S;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = MathUtils.lerp;

// Route, taken from the logo outline
const A = new Vector3(px(9), 0, pz(28)), V = new Vector3(px(38), 0, pz(90)), E = new Vector3(px(86.5), 0, pz(0));
const dL = V.clone().sub(A).normalize(), dR = E.clone().sub(V).normalize();
const L1 = V.distanceTo(A), L2 = E.distanceTo(V);
const ZIEL = E.clone().addScaledVector(dR, 1.75);
const STATION = [0.02, 0.45 * L1, L1 + 0.35, L1 + 0.58 * L2, L1 + L2];  // distance along the route

const luft = () => new Promise((r) => setTimeout(r));      // lets the page answer taps between build steps

export async function starten({ canvas, anker, reise, marken, onBereit }) {
  await document.fonts.load('700 80px "Space Grotesk"').catch(() => {});
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();
  const camera = new PerspectiveCamera(27, 1, 2, 240);

  await luft();
  const sonne = new DirectionalLight('#ffe3bd', 2.9);
  sonne.position.set(-9, 17, 7);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 2, far: 42 });
  sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.03; sonne.shadow.radius = 5;
  scene.add(sonne, new HemisphereLight('#dff5e6', '#0b1f1d', 0.55));

  const mat = (color, o = {}) => new MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, ...o });
  const M = {
    hell: mat(HELL), mittel: mat('#8fa79c'), wand: mat('#2b554f'), kante: mat('#4a766c'), dunkel: mat('#0a1d1b', { roughness: 0.6 }),
    gummi: mat('#15312e', { roughness: 0.95 }), metall: mat('#cfd8d0', { metalness: 0.75, roughness: 0.3 }),
    lime: mat(LIME, { emissive: LIME, emissiveIntensity: 0.28 }), blatt: mat('#5f9a63', { roughness: 0.85 }),
    glas: mat('#bfe6dc', { transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.1, depthWrite: false })
  };

  // ---- small modelling kit: parts are merged per material, so each object stays one or two draw calls
  const welt = new Group(); scene.add(welt);
  const wachsend = [];
  const kasten = (b, h, t, r = 0.03) => (r ? new RoundedBoxGeometry(b, h, t, 2, Math.min(r, b / 2.01, h / 2.01, t / 2.01)) : new BoxGeometry(b, h, t));
  const rohr = (r, h, n = 18, r2 = r) => new CylinderGeometry(r2, r, h, n);
  function modell(x, z, ry, warten, bauen) {
    const teile = new Map();
    const add = (geo, m, X = 0, Y = 0, Z = 0, rx = 0, rot = 0, rz = 0) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.rotateX(rx); g.rotateY(rot); g.rotateZ(rz); g.translate(X, Y, Z);
      if (!teile.has(m)) teile.set(m, []);
      teile.get(m).push(g);
    };
    bauen(add);
    const gruppe = new Group();
    for (const [m, liste] of teile) {
      const mesh = new Mesh(mergeGeometries(liste), m);
      mesh.castShadow = !m.transparent; mesh.receiveShadow = true;
      gruppe.add(mesh);
    }
    gruppe.position.set(x, 0, z); gruppe.rotation.y = ry;
    welt.add(gruppe);
    if (warten !== null) wachsend.push({ gruppe, warten });
    return gruppe;
  }
  const tafel = (b, h, zeichnen) => {
    const c = document.createElement('canvas'); c.width = Math.round(b * 256); c.height = Math.round(h * 256);
    const g = c.getContext('2d'); zeichnen(g, c.width, c.height);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const rund = (g, x, y, b, h, r) => { g.beginPath(); g.roundRect(x, y, b, h, r); g.fill(); };
  const haken = (g, x, y, s, f) => {
    g.fillStyle = f; g.beginPath();
    [[0, 28], [18, 28], [38, 77], [77, 0], [96, 0], [46, 100], [30, 100]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * s, y + b * s));
    g.closePath(); g.fill();
  };
  const bild = (gruppe, textur, b, h, x, y, z, ry = 0, leucht = 0.0) => {
    const m = new MeshStandardMaterial({ map: textur, roughness: 0.55, emissive: '#ffffff', emissiveMap: textur, emissiveIntensity: leucht, transparent: true });
    const mesh = new Mesh(new PlaneGeometry(b, h), m); mesh.position.set(x, y, z); mesh.rotation.y = ry; gruppe.add(mesh); return mesh;
  };

  await luft();
  // ---- floor plate
  const rechteck = (b, t, r) => { const s = new Shape(), w = b / 2, d = t / 2;
    s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d);
    s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d); return s; };
  const PB = 18.4, PT = 17.2, PZ = -0.9;
  const platteGeo = new ExtrudeGeometry(rechteck(PB, PT, 1.1), { depth: 0.5, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3, curveSegments: 10 });
  platteGeo.rotateX(-Math.PI / 2);
  const fliesen = tafel(2, 2, (g, b, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, b, h); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 3; g.strokeRect(0, 0, b, h); });
  fliesen.wrapS = fliesen.wrapT = 1000; fliesen.repeat.set(0.62, 0.62);
  const platte = new Mesh(platteGeo, [mat('#1f443f', { map: fliesen, roughness: 0.9 }), mat('#17332f')]);
  platte.position.set(0, -0.57, PZ); platte.receiveShadow = true; welt.add(platte);

  await luft();
  // ---- the check mark carpet, coloured along the route
  const umriss = new Shape([[0, 28], [18, 28], [38, 77], [77, 0], [96, 0], [46, 100], [30, 100]].map(([x, y]) => new Vector2(px(x), -pz(y))));
  const teppichGeo = new ExtrudeGeometry(umriss, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  teppichGeo.rotateX(-Math.PI / 2);
  const uni = { uWeit: { value: 0 }, uHeute: { value: 0 }, uA: { value: new Vector2(A.x, A.z) }, uV: { value: new Vector2(V.x, V.z) }, uE: { value: new Vector2(E.x, E.z) },
    uS: { value: STATION.map((s) => s) } };
  const teppichMat = mat(LIME, { roughness: 0.85, emissive: LIME, emissiveIntensity: 0.3 });
  teppichMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vW; uniform float uWeit,uHeute; uniform vec2 uA,uV,uE; uniform float uS[5];
      float weg(vec2 p){ vec2 a=uV-uA,b=uE-uV; float la=length(a),lb=length(b); a/=la; b/=lb;
        float ta=dot(p-uA,a), tb=dot(p-uV,b); float da=abs((p-uA).x*a.y-(p-uA).y*a.x), db=abs((p-uV).x*b.y-(p-uV).y*b.x);
        return da<db ? min(ta,la) : la+max(tb,0.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float w=weg(vW); float voll=1.-smoothstep(uWeit-.12,uWeit+.12,w);
        float rest=1.-.3*smoothstep(uS[1]-.3,uS[1]+1.2,w)-.28*smoothstep(uS[2]-.3,uS[2]+1.4,w)-.27*smoothstep(uS[3]-.3,uS[3]+1.4,w);
        float hell=voll*mix(1.,rest,uHeute); vec3 matt=vec3(.028,.088,.058);
        diffuseColor.rgb=mix(matt,diffuseColor.rgb,hell);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=hell;');
  };
  const teppich = new Mesh(teppichGeo, teppichMat); teppich.position.y = 0.0; teppich.receiveShadow = true; welt.add(teppich);

  await luft();
  // ---- data layers on the floor: utilisation tiles and a slow radar sweep
  const NX = 16, NZ = 15, kZ = (x, z, a, b, r) => Math.exp(-((x - a) ** 2 + (z - b) ** 2) / r);
  const nutzung = (x, z) => Math.min(1, kZ(x, z, 5, 4.6, 7) + kZ(x, z, -1, -6.8, 6) * 0.85 + kZ(x, z, -3.8, 1.2, 3) * 0.5 + kZ(x, z, 7.6, 3.4, 3) * 0.7);
  const waermeTex = tafel(4, 3.75, (g, b, h) => { const u = b / NX, v = h / NZ; for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const n = nutzung(((i + 0.5) / NX - 0.5) * (PB - 1.2), PZ + ((j + 0.5) / NZ - 0.5) * (PT - 1.2)); g.fillStyle = n > 0.3 ? `rgba(212,252,102,${(0.12 + n * 0.72).toFixed(2)})` : 'rgba(238,241,230,.13)'; rund(g, i * u + 5, j * v + 5, u - 10, v - 10, 9); } });
  const lageMat = (map) => new MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const waerme = new Mesh(new PlaneGeometry(PB - 1.2, PT - 1.2), lageMat(waermeTex)); waerme.rotation.x = -Math.PI / 2; waerme.position.set(0, 0.085, PZ); welt.add(waerme);
  const radarTex = tafel(2, 2, (g, b) => { const m = b / 2, k = g.createConicGradient(0, m, m); k.addColorStop(0, 'rgba(212,252,102,.62)'); k.addColorStop(0.2, 'rgba(212,252,102,0)'); k.addColorStop(1, 'rgba(212,252,102,0)');
    g.fillStyle = k; g.beginPath(); g.arc(m, m, m - 3, 0, 7); g.fill(); g.strokeStyle = 'rgba(238,241,230,.34)'; g.lineWidth = 1.5; for (const q of [0.33, 0.66, 0.985]) { g.beginPath(); g.arc(m, m, (m - 2) * q, 0, 7); g.stroke(); } });
  const radar = new Mesh(new CircleGeometry(7.9, 72), lageMat(radarTex)); radar.rotation.x = -Math.PI / 2; radar.position.set(0, 0.012, PZ); welt.add(radar);

  await luft();
  // ---- walls (cut away towards the viewer)
  const hinten = PZ - PT / 2 + 0.35, links = -PB / 2 + 0.35;
  modell(0, hinten, 0, 0.15, (a) => {
    a(kasten(PB - 1.4, 1.5, 0.2, 0.02), M.wand, 0, 0.75, 0); a(kasten(PB - 1.36, 0.07, 0.26, 0.02), M.kante, 0, 1.52, 0);
  });
  const seite = modell(links, PZ, Math.PI / 2, 0.2, (a) => {
    a(kasten(PT - 1.4, 1.5, 0.2, 0.02), M.wand, 0, 0.75, 0); a(kasten(PT - 1.36, 0.07, 0.26, 0.02), M.kante, 0, 1.52, 0);
  });
  bild(seite, tafel(5.4, 0.9, (g, b, h) => { haken(g, 74, 30, 1.55, LIME); g.fillStyle = HELL; g.font = '700 142px "Space Grotesk",sans-serif'; g.textBaseline = 'alphabetic'; g.letterSpacing = '-5px'; g.fillText('StudioVorsprung', 262, 180); }), 5.4, 0.9, -1.75, 0.8, 0.115, 0, 0.25);

  await luft();
  // ---- start: an oversized phone, because the visit begins with a search
  const telefon = modell(A.x - dL.x * 0.45, A.z - dL.z * 0.45, Math.atan2(dL.x, dL.z), 0.55, (a) => {
    a(kasten(1.72, 3.1, 0.2, 0.1), M.dunkel, 0, 1.58, 0); a(kasten(1.78, 3.16, 0.12, 0.06), M.metall, 0, 1.58, -0.02);
  });
  bild(telefon, tafel(1.56, 2.94, (g, b, h) => {
    g.fillStyle = '#f3f4ef'; g.beginPath(); g.roundRect(0, 0, b, h, 44); g.fill(); g.fillStyle = NACHT; rund(g, b / 2 - 50, 22, 100, 22, 11);
    g.fillStyle = '#d5ddd0'; rund(g, 34, 84, b - 68, 170, 24); g.fillStyle = '#9db3a4'; g.beginPath(); g.arc(b / 2, 158, 38, 0, 7); g.fill(); rund(g, b / 2 - 74, 208, 148, 30, 15);
    g.fillStyle = NACHT; rund(g, 34, 290, 250, 26, 8); g.fillStyle = '#a9bab0'; rund(g, 34, 334, 300, 15, 7); rund(g, 34, 362, 230, 15, 7);
    for (let i = 0; i < 6; i++) { g.fillStyle = i === 4 ? NACHT : '#dfe5da'; rund(g, 34 + (i % 3) * 114, 412 + Math.floor(i / 3) * 76, 100, 60, 16); }
    g.fillStyle = LIME; rund(g, 34, 592, b - 68, 96, 28); haken(g, b / 2 - 24, 616, 0.5, NACHT);
  }), 1.56, 2.94, 0, 1.58, 0.103, 0, 0.42);

  await luft();
  // ---- reception
  const T1 = A.clone().addScaledVector(dL, STATION[1]);
  const theke = { x: T1.x - dL.z * 2.55, z: T1.z + dL.x * 2.55 };
  modell(theke.x, theke.z, Math.atan2(dL.z, -dL.x), 0.7, (a) => {
    const bogen = (ri, ra, h) => { const s = new Shape(); s.absarc(0, 0, ra, -1.25, 1.25, false); s.absarc(0, 0, ri, 1.25, -1.25, true);
      const g = new ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 28 }); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2); return g; };
    a(bogen(1.05, 1.4, 0.7), M.hell); a(bogen(0.98, 1.5, 0.05), M.dunkel, 0, 0.74); a(bogen(1.36, 1.425, 0.045), M.metall, 0, 0.16);
    a(kasten(0.52, 0.34, 0.035, 0.015), M.dunkel, 0.34, 1.07, 1.12, -0.12, Math.PI + 0.3); a(rohr(0.02, 0.2), M.metall, 0.34, 0.87, 1.14);
    a(rohr(0.1, 0.02), M.metall, 0.34, 0.8, 1.14); a(rohr(0.07, 0.13, 18, 0.09), M.hell, -0.55, 0.86, 1.05); a(new SphereGeometry(0.15, 14, 12), M.blatt, -0.55, 1.03, 1.05);
  });

  await luft();
  // ---- training floor
  const matte = (x, z, b, t, warten) => modell(x, z, 0, warten, (a) => a(kasten(b, 0.05, t, 0.02), M.gummi, 0, 0.03, 0));
  matte(5.6, 4.35, 5.4, 4.6, 0.5); matte(-0.9, -7.15, 7.2, 2.4, 0.5);
  const scheibe = (a, x, y, z, r, d = 0.07, m = M.dunkel) => { a(rohr(r, d, 30), m, x, y, z, 0, 0, Math.PI / 2); a(rohr(r * 0.32, d + 0.02, 20), M.metall, x, y, z, 0, 0, Math.PI / 2); };
  modell(5.0, 4.5, -0.32, 0.85, (a) => {                    // power rack with bench
    for (const x of [-0.62, 0.62]) for (const z of [-0.55, 0.45]) a(kasten(0.09, 1.72, 0.09, 0.015), M.hell, x, 0.91, z);
    for (const x of [-0.62, 0.62]) { a(kasten(0.09, 0.09, 1.1, 0.015), M.hell, x, 1.72, -0.05); a(kasten(0.09, 0.07, 1.2, 0.015), M.hell, x, 0.09, -0.05); a(kasten(0.06, 0.06, 0.24, 0.01), M.metall, x, 1.0, 0.56); }
    a(kasten(1.33, 0.09, 0.09, 0.015), M.hell, 0, 1.72, -0.55); a(kasten(1.33, 0.09, 0.09, 0.015), M.hell, 0, 1.72, 0.45);
    a(rohr(0.024, 2.5), M.metall, 0, 1.07, 0.62, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) { scheibe(a, s * 0.93, 1.07, 0.62, 0.33, 0.08); scheibe(a, s * 1.02, 1.07, 0.62, 0.27, 0.06, M.mittel); }
    a(kasten(0.34, 0.1, 1.25, 0.04), M.dunkel, 0, 0.42, 0.95); a(kasten(0.08, 0.36, 0.08, 0.01), M.metall, 0, 0.22, 0.5); a(kasten(0.08, 0.36, 0.08, 0.01), M.metall, 0, 0.22, 1.4); a(kasten(0.42, 0.05, 0.08, 0.01), M.metall, 0, 0.07, 1.4);
  });
  await luft();
  modell(8.05, 3.6, -Math.PI / 2, 1.0, (a) => {              // dumbbell rack
    for (const x of [-1.45, 1.45]) { a(kasten(0.09, 1.0, 0.5, 0.02), M.hell, x, 0.52, 0); }
    [0.38, 0.8].forEach((y, r) => { a(kasten(2.9, 0.05, 0.42, 0.01), M.mittel, 0, y, 0, 0.18);
      for (let i = 0; i < 7; i++) { const x = -1.2 + i * 0.4, g = 0.085 + (r ? 0 : 0.035) + i * 0.004; a(rohr(0.022, 0.34), M.metall, x, y + 0.13, 0, Math.PI / 2);
        for (const z of [-0.13, 0.13]) a(rohr(g, 0.12, 6), M.dunkel, x, y + 0.13, z, Math.PI / 2); } });
  });
  [-3.1, -1.7, -0.3, 1.1].forEach((x, i) => modell(x, -7.0, Math.PI, 0.75 + i * 0.09, (a) => {   // treadmills
    a(kasten(0.72, 0.16, 1.75, 0.05), M.hell, 0, 0.14, 0.05); a(kasten(0.5, 0.03, 1.5, 0.01), M.dunkel, 0, 0.225, 0.08);
    for (const s of [-1, 1]) { a(kasten(0.06, 0.95, 0.09, 0.02), M.metall, s * 0.32, 0.66, -0.66, -0.12); a(kasten(0.05, 0.05, 0.7, 0.02), M.dunkel, s * 0.32, 0.86, -0.34); }
    a(kasten(0.72, 0.42, 0.07, 0.03), M.dunkel, 0, 1.22, -0.72, -0.25); a(kasten(0.5, 0.2, 0.02, 0.005), M.mittel, 0, 1.235, -0.675, -0.25);
  }));
  await luft();
  [[2.55, 6.05, 0.2], [2.95, 6.3, 0.17], [3.3, 6.1, 0.14]].forEach(([x, z, r], i) => modell(x, z, 0.5 * i, 1.15 + i * 0.07, (a) => {   // kettlebells
    a(new SphereGeometry(r, 22, 16), i === 1 ? M.mittel : M.dunkel, 0, r * 0.95, 0); a(new TorusGeometry(r * 0.58, r * 0.16, 10, 24), M.metall, 0, r * 1.85, 0);
  }));
  modell(-4.3, 6.3, 0.6, 0.95, (a) => { a(new SphereGeometry(0.52, 30, 22), M.mittel, 0, 0.52, 0); });   // gym ball
  modell(links + 0.55, 5.55, Math.PI / 2, 0.8, (a) => {      // lockers
    for (let i = 0; i < 6; i++) { a(kasten(0.52, 1.32, 0.56, 0.025), i % 2 ? M.hell : M.mittel, -1.4 + i * 0.55, 0.68, 0); a(kasten(0.05, 0.14, 0.03, 0.01), M.dunkel, -1.24 + i * 0.55, 0.76, 0.29); }
  });
  modell(-5.75, 5.5, Math.PI / 2, 0.95, (a) => { a(kasten(2.1, 0.09, 0.42, 0.03), M.hell, 0, 0.4, 0); for (const x of [-0.8, 0.8]) a(kasten(0.07, 0.36, 0.36, 0.01), M.dunkel, x, 0.2, 0); });
  await luft();
  const pflanze = (x, z, g, warten) => modell(x, z, x, warten, (a) => {
    a(rohr(0.24 * g, 0.42 * g, 24, 0.31 * g), M.hell, 0, 0.21 * g, 0);
    for (let i = 0; i < 9; i++) { const w = i * 2.4, n = 0.35 + (i % 3) * 0.2; const b = new SphereGeometry(0.26 * g, 10, 8); b.scale(0.36, 1.75, 0.13); b.translate(0, 0.42 * g, 0); b.rotateX(n); b.rotateY(w); a(b, M.blatt, 0, 0.42 * g, 0); }
  });
  pflanze(-7.75, -7.9, 1.35, 0.9); pflanze(8.1, 0.4, 1.0, 1.1); pflanze(8.0, -8.3, 1.3, 1.2);
  modell(-6.75, -5.6, Math.PI / 2 - 0.12, 0.9, (a) => {      // lounge
    a(kasten(2.3, 0.3, 0.9, 0.1), M.hell, 0, 0.3, 0); a(kasten(2.3, 0.62, 0.26, 0.1), M.hell, 0, 0.55, -0.4); for (const x of [-1.08, 1.08]) a(kasten(0.24, 0.5, 0.9, 0.09), M.hell, x, 0.4, 0);
    a(kasten(0.46, 0.42, 0.16, 0.08), M.mittel, -0.6, 0.64, -0.2, -0.25); a(rohr(0.42, 0.05, 36), M.dunkel, 0, 0.4, 1.2); a(rohr(0.04, 0.38), M.metall, 0, 0.2, 1.2);
  });

  await luft();
  // ---- goodbye: a table and a calendar with the next date
  const T3 = V.clone().addScaledVector(dR, 0.58 * L2);
  modell(T3.x + 2.35, T3.z + 1.45, 0.3, 1.0, (a) => {
    a(rohr(0.5, 0.06, 40), M.hell, 0, 0.92, 0); a(rohr(0.045, 0.9), M.metall, 0, 0.46, 0); a(rohr(0.3, 0.04, 32), M.dunkel, 0, 0.04, 0);
    for (const [x, z] of [[-0.85, 0.35], [0.75, 0.55]]) { a(rohr(0.23, 0.08, 28), M.dunkel, x, 0.62, z); a(rohr(0.03, 0.6), M.metall, x, 0.3, z); a(rohr(0.2, 0.03, 28), M.metall, x, 0.03, z); }
    a(rohr(0.05, 0.13, 16, 0.06), M.mittel, 0.16, 1.01, 0.1); a(rohr(0.05, 0.13, 16, 0.06), M.hell, -0.18, 1.01, -0.05);
  });
  const kalender = modell(T3.x + 3.35, T3.z - 0.55, -0.12, 1.1, (a) => {
    a(kasten(2.05, 1.85, 0.12, 0.06), M.hell, 0, 1.35, 0); a(kasten(2.05, 0.42, 0.14, 0.06), M.dunkel, 0, 2.08, 0.005); for (const x of [-0.7, 0.7]) { a(kasten(0.07, 0.5, 0.07, 0.01), M.metall, x, 0.25, 0); a(kasten(0.07, 0.05, 0.6, 0.01), M.metall, x, 0.03, 0); a(rohr(0.035, 0.24), M.metall, x, 2.3, 0.02); }
  });
  bild(kalender, tafel(1.86, 1.34, (g, b, h) => { for (let r = 0; r < 4; r++) for (let s = 0; s < 6; s++) { const x = 14 + s * 76, y = 10 + r * 83, z = r === 2 && s === 3; g.fillStyle = z ? LIME : '#d9e0d3'; rund(g, x, y, 64, 70, 12); if (z) haken(g, x + 11, y + 14, 0.43, NACHT); } }), 1.86, 1.34, 0, 1.13, 0.066, 0, 0.12);

  await luft();
  // ---- finish: plaza with an oversized membership card
  modell(ZIEL.x, ZIEL.z, 0, 0.6, (a) => { a(rohr(1.62, 0.1, 64), M.hell, 0, 0.05, 0); a(rohr(1.42, 0.05, 64), M.dunkel, 0, 0.1, 0); a(new TorusGeometry(1.52, 0.035, 10, 72), M.lime, 0, 0.115, 0, Math.PI / 2); });
  const karte = modell(ZIEL.x + dR.x * 0.6 + 0.35, hinten + 0.42, -0.06, 1.25, (a) => { a(kasten(3.05, 1.95, 0.1, 0.05), M.lime, 0, 1.45, 0); for (const x of [-0.9, 0.9]) a(kasten(0.08, 0.5, 0.08, 0.01), M.metall, x, 0.25, 0); });
  bild(karte, tafel(3, 1.9, (g, b, h) => { g.fillStyle = NACHT; g.font = '700 118px "Space Grotesk",sans-serif'; g.letterSpacing = '-4px'; g.fillText(document.documentElement.lang === 'en' ? 'Member' : 'Mitglied', 46, 142); haken(g, b - 186, 46, 1.35, NACHT); }), 3, 1.9, 0, 1.45, 0.056, 0, 0.1);

  await luft();
  // ---- people: calm game pieces instead of fake photos
  const profil = [[0, 0], [0.15, 0], [0.19, 0.03], [0.2, 0.1], [0.165, 0.34], [0.185, 0.6], [0.19, 0.7], [0.15, 0.8], [0.07, 0.86], [0, 0.87]].map(([r, y]) => new Vector2(r, y));
  const koerper = new LatheGeometry(profil, 26).toNonIndexed(), kopf = new SphereGeometry(0.145, 22, 18).toNonIndexed(); kopf.translate(0, 1.03, 0);
  const figurGeo = mergeGeometries([koerper, kopf]);
  const tasche = kasten(0.15, 0.17, 0.36, 0.06); tasche.translate(0.25, 0.42, 0);
  const schattenTex = tafel(0.5, 0.5, (g, b) => { const v = g.createRadialGradient(b / 2, b / 2, 4, b / 2, b / 2, b / 2); v.addColorStop(0, 'rgba(4,16,14,.62)'); v.addColorStop(1, 'rgba(4,16,14,0)'); g.fillStyle = v; g.fillRect(0, 0, b, b); });
  const schattenGeo = new CircleGeometry(0.42, 24); schattenGeo.rotateX(-Math.PI / 2);
  const schattenMat = new MeshBasicMaterial({ map: schattenTex, transparent: true, depthWrite: false });
  function figur(farbe, mitTasche) {
    const g = new Group(), m = mat(farbe, { roughness: 0.55 }), k = new Mesh(figurGeo, m), leib = new Group();
    k.castShadow = false; leib.add(k); if (mitTasche) leib.add(new Mesh(tasche, M.dunkel));
    const s = new Mesh(schattenGeo, schattenMat); s.position.y = 0.012; g.add(s, leib); welt.add(g);
    return { g, m, leib };
  }
  const fest = (x, z, farbe, ry = 0, y = 0) => { const f = figur(farbe, false); f.g.position.set(x, y, z); f.g.rotation.y = ry; f.fest = true; return f; };
  const team = [fest(theke.x + 0.05, theke.z + 0.05, '#2f6a5d'), fest(T3.x + 3.2, T3.z + 1.65, '#2f6a5d'), fest(3.35, 4.0, '#2f6a5d')];
  const trainierend = [fest(-1.7, -6.95, HELL, 0, 0.23), fest(1.1, -6.95, '#c4d2c5', 0, 0.23)];
  const mitglieder = [[-0.75, 0.2], [0.1, -0.72], [0.82, 0.1], [-0.2, 0.75], [0.6, 0.85], [-0.75, -0.55]].map(([x, z], i) => ({ ...fest(ZIEL.x + x, ZIEL.z + z, LIME, 0, 0.125), i }));
  mitglieder.forEach((f) => { f.m.emissive = new Color(LIME); f.m.emissiveIntensity = 0.2; });

  const weg = new CurvePath(), ecke = 1.1, start = A.clone().addScaledVector(dL, -0.42);
  weg.add(new LineCurve3(start, V.clone().addScaledVector(dL, -ecke)));
  weg.add(new QuadraticBezierCurve3(V.clone().addScaledVector(dL, -ecke), V.clone(), V.clone().addScaledVector(dR, ecke)));
  weg.add(new LineCurve3(V.clone().addScaledVector(dR, ecke), ZIEL.clone()));
  const wegLang = weg.getLength(), sKorr = 0.42;
  //            leaves at station (0 = stays)      today                              with the consultancy
  const heuteAb = [2, 0, 4, 3, 1, 3, 2, 4, 0, 3, 4, 2], dannAb = [0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 2];
  const gaeste = heuteAb.map((_, i) => ({ ...figur(i % 3 ? HELL : '#c4d2c5', i % 2 === 0), i, seit: ((i * 37) % 11) / 11 * 0.9 - 0.45, aus: i % 2 ? 1 : -1 }));
  const cGrau = new Color('#48665f'), cLime = new Color(LIME), pA = new Vector3(), pB = new Vector3(), tmp = new Vector3();
  gaeste.forEach((f) => { f.farbe = f.m.color.clone(); });

  function gehen(zeit, heute) {
    for (const f of gaeste) {
      const u = (zeit / 34 + f.i / gaeste.length) % 1, s = u * wegLang;
      const abstand = (st) => (st ? Math.max(0, s - sKorr - STATION[st === 1 ? 0 : st - 1] - (st === 1 ? 1.2 : 0.2)) : 0);
      const ab = lerp(abstand(dannAb[f.i]), abstand(heuteAb[f.i]), heute), raus = smooth(0, 2.4, ab);
      const u2 = Math.min(1, Math.max(0, (s - ab * 0.72) / wegLang));
      weg.getPointAt(u2, pA); weg.getPointAt(Math.min(1, u2 + 0.012), pB); if (u2 > 0.985) { weg.getPointAt(u2 - 0.012, tmp); pB.copy(pA).add(pA).sub(tmp); }
      const rx = pB.x - pA.x, rz = pB.z - pA.z, n = Math.hypot(rx, rz) || 1, quer = f.seit + f.aus * raus * 2.0;
      f.g.position.set(pA.x + (rz / n) * quer, 0.07 * (1 - raus), pA.z - (rx / n) * quer);
      f.g.rotation.y = Math.atan2(rx, rz) + f.aus * raus * 1.25;
      const ankunft = smooth(0.9, 0.95, u) * (1 - smooth(0, 0.4, ab));
      f.g.scale.setScalar(Math.max(0.0001, smooth(0, 0.02, u) * (1 - smooth(1.7, 3.0, ab)) * (1 - smooth(0.975, 1, u))));
      f.m.color.copy(f.farbe).lerp(cGrau, smooth(0, 1.2, ab)).lerp(cLime, ankunft);
      const takt = zeit * 7 + f.i * 1.7; f.leib.position.y = Math.abs(Math.sin(takt)) * 0.055; f.leib.rotation.z = Math.sin(takt) * 0.055; f.leib.rotation.x = 0.05;
    }
    mitglieder.forEach((f) => { const da = f.i < 2 ? 1 : 1 - heute; f.g.scale.setScalar(Math.max(0.0001, smooth(f.i * 0.1, f.i * 0.1 + 0.4, da))); f.leib.position.y = Math.max(0, Math.sin(zeit * 2.4 + f.i * 1.3)) * 0.07; });
    trainierend.forEach((f, i) => { const t = zeit * 9 + i; f.leib.position.y = Math.abs(Math.sin(t)) * 0.09; f.leib.rotation.x = 0.1; f.g.rotation.y = Math.PI; });
    team.forEach((f, i) => { f.g.rotation.y = [1.9, -1.2, 0.9][i] + Math.sin(zeit * 0.6 + i) * 0.25; });
  }

  await luft();
  // ---- camera: hero view plus one view per station (azimuth, elevation, distance in degrees/units)
  const SICHT = [
    { z: [0.15, 0.2, -0.75], a: 27, e: 35, d: 0 },
    { z: [0.3, 0.2, -0.6], a: 20, e: 40, d: 38 },
    { z: [0.2, 0.2, -0.5], a: 16, e: 44, d: 40 },
    { z: [-3.9, 1.25, -1.9], a: 34, e: 17, d: 15.5 },
    { z: [-3.7, 0.55, 1.2], a: 42, e: 27, d: 16 },
    { z: [3.1, 0.6, 4.1], a: 14, e: 28, d: 19.5 },
    { z: [4.0, 0.95, -0.9], a: -13, e: 20, d: 15 },
    { z: [4.9, 1.0, -7.0], a: -24, e: 23, d: 15 }
  ];
  // step 1 asks where it hurts; each answer has its own view of the model
  const FRAGE = { bindung: { z: [4.1, 0.9, -5.9], a: 12, e: 22, d: 21 }, neukunden: { z: [-2.9, 0.7, 0.3], a: 33, e: 28, d: 22 }, flaeche: { z: [0.4, 0, -0.4], a: 8, e: 62, d: 37 } };
  // hero: a tapped figure turns the model towards the place it belongs to (m = zoom)
  const HELD = { alles: { z: [0.15, 0.2, -0.75], a: 27, e: 35, d: 1 }, bindung: { z: [2.2, 0.5, -3.4], a: 10, e: 30, d: 0.8 }, flaeche: { z: [0.2, 0, -0.9], a: 14, e: 53, d: 1.1 }, neukunden: { z: [-1.9, 0.6, -0.4], a: 42, e: 29, d: 0.82 } };
  const OBEN = { z: [0, 0, 0], a: 0, e: 89.6, d: 0 };
  const mischen = (p, q, t) => ({ z: p.z.map((v, i) => lerp(v, q.z[i], t)), a: lerp(p.a, q.a, t), e: lerp(p.e, q.e, t), d: lerp(p.d, q.d, t) });

  let B = 1, H = 1, hoch = false, dpr = 1, feld = { x: 0, y: 0, b: 1 }, passend = 40;
  function groesse() {
    B = canvas.clientWidth || 1; H = canvas.clientHeight || 1; hoch = B / H < 0.95;
    const r = anker.getBoundingClientRect(), o = reise.getBoundingClientRect();
    feld = { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, b: r.width };
    passend = OBEN.d = (H * 24.4) / (0.48 * (hoch ? 1.1 : 1.16) * feld.b);
    dpr = Math.min(window.devicePixelRatio || 1, hoch ? 2 : 1.75, stufe);
    renderer.setPixelRatio(dpr); renderer.setSize(B, H, false); camera.aspect = B / H;
  }
  const zustand = { ziel: 0, jetzt: 0, heuteZiel: 0, heute: 0, held: 'alles', frageE: 'neukunden', roll: 0, w: 0, frage: { ...FRAGE.neukunden }, heldS: { ...HELD.alles }, mx: 0, my: 0, sx: 0, sy: 0, sichtbar: true };
  let stufe = 2, t0 = null, zuvor = 0, laeuft = false, langsam = 0, bilder = 0, schattenFertig = false;
  const marke = marken.map((el, i) => ({ el, p: [[ZIEL.x + 0.6, 2.75, hinten + 0.4], [5.0, 2.55, 4.0], [A.x - 0.2, 3.4, A.z - 0.5]][i] }));

  function bildRechnen(ms, fest) {
    if (t0 === null) t0 = ms;
    const t = fest ?? (ms - t0) / 1000, dt = Math.min(0.05, (ms - zuvor) / 1000 || 0.016); zuvor = ms;
    const k = fest === undefined ? 1 - Math.exp(-dt * 5) : 1;
    zustand.jetzt += (zustand.ziel - zustand.jetzt) * k; zustand.heute += (zustand.heuteZiel - zustand.heute) * (fest === undefined ? 1 - Math.exp(-dt * 3) : 1);
    zustand.sx += (zustand.mx - zustand.sx) * k; zustand.sy += (zustand.my - zustand.sy) * k;

    // intro: the logo draws itself, then the studio rises out of it
    const zeichnen = smooth(0.1, 1.15, t), kippen = smooth(1.15, 3.3, t), p = zustand.jetzt;
    for (const { gruppe, warten } of wachsend) {
      const x = Math.min(1, Math.max(0, (t - 1.15 - warten) / 0.75)), y = 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
      gruppe.scale.set(1, Math.max(0.0001, y), 1); gruppe.visible = x > 0;
    }
    const i = Math.min(SICHT.length - 2, Math.floor(p)), f = smooth(0, 1, p - i);
    const ziel = FRAGE[zustand.frageE], kf = fest === undefined ? 1 - Math.exp(-dt * 3.2) : 1; zustand.frage = mischen(zustand.frage, ziel, kf); SICHT[1] = zustand.frage; zustand.heldS = mischen(zustand.heldS, HELD[zustand.held], kf); SICHT[0] = { ...zustand.heldS, d: zustand.heldS.d * passend };
    let c = mischen(SICHT[i], SICHT[i + 1], f); if (kippen < 1) c = mischen(OBEN, c, kippen);
    const inHero = 1 - smooth(0, 0.85, p);
    const a = MathUtils.degToRad(c.a + zustand.sx * 5), e = MathUtils.degToRad(Math.min(89.6, c.e - zustand.sy * 3));
    const passt = lerp(hoch ? 0.86 / Math.min(0.62, B / H) : Math.max(1, 1.5 / (B / H)), 1, inHero);
    const d = c.d * passt;
    camera.position.set(c.z[0] + Math.sin(a) * Math.cos(e) * d, c.z[1] + Math.sin(e) * d, c.z[2] + Math.cos(a) * Math.cos(e) * d);
    camera.lookAt(c.z[0], c.z[1], c.z[2]);
    const vx = lerp(hoch ? 0 : -0.2 * B, B / 2 - feld.x, inHero), vy = lerp(hoch ? 0.2 * H : 0, H / 2 - (feld.y - zustand.roll), inHero);
    camera.setViewOffset(B, H, vx, vy, B, H);

    const stationWeit = [99, 99, 99, STATION[0] + 1.5, STATION[1] + 1.2, STATION[2] + 1.7, STATION[3] + 1.2, 99];
    uni.uWeit.value = t < 1.2 ? zeichnen * (L1 + L2 + 1) - 0.3 : lerp(Math.min(stationWeit[i], L1 + L2 + 1), Math.min(stationWeit[i + 1], L1 + L2 + 1), f);
    uni.uHeute.value = zustand.heute * (1 - smooth(2.2, 2.9, p));
    const karteAn = lerp(zustand.held === 'flaeche' ? 1 : 0, zustand.frageE === 'flaeche' ? 1 : 0, smooth(0.3, 0.7, p)) * (1 - smooth(1.15, 1.6, p)); zustand.w += (karteAn - zustand.w) * kf;
    waerme.material.opacity = zustand.w * smooth(3.2, 3.8, t); waerme.visible = waerme.material.opacity > 0.01;
    radar.material.opacity = 0.75 * smooth(2.9, 3.7, t) * inHero * (1 - zustand.w); radar.visible = radar.material.opacity > 0.01; radar.rotation.z = -t * 0.7;
    welt.visible = true;
    const leute = t > 1.9; [...gaeste, ...mitglieder, ...team, ...trainierend].forEach((x) => { x.g.visible = leute; });
    if (leute) { gehen(t + 6, zustand.heute); if (t < 3.2) { const r = smooth(1.9, 3.1, t); [...gaeste, ...mitglieder, ...team, ...trainierend].forEach((x) => { x.g.scale.multiplyScalar(x.fest && !('i' in x) ? 1 : 1); x.leib.scale.setScalar(Math.max(0.0001, r)); }); } else gaeste[0].leib.scale.x !== 1 && [...gaeste, ...mitglieder, ...team, ...trainierend].forEach((x) => x.leib.scale.setScalar(1)); }
    // furniture stands still after the intro, so its shadow is drawn once and then reused
    if (t > 3.6 && !schattenFertig) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; schattenFertig = true; }
    renderer.render(scene, camera);

    const zeigen = smooth(3.1, 3.7, t) * (1 - smooth(0.02, 0.25, p));
    for (const { el, p: q } of marke) {
      if (zeigen <= 0.01) { el.style.visibility = 'hidden'; continue; }
      tmp.set(q[0], q[1], q[2]).project(camera);
      el.style.visibility = 'visible'; el.style.opacity = zeigen.toFixed(2);
      el.style.transform = `translate(${((tmp.x + 1) / 2 * B).toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px) translate(-50%,-100%)`;
    }
  }
  function schleife(ms) {
    if (!laeuft) return;
    const dt = ms - zuvor; bildRechnen(ms);
    if (dt < 200 && ++bilder > 30) { langsam += dt > 30 ? 1 : -0.5; langsam = Math.max(0, langsam); if (langsam > 40 && stufe > 1) { stufe = Math.max(1, stufe - 0.5); langsam = 0; bilder = 0; groesse(); } }
    requestAnimationFrame(schleife);
  }
  const pruefen = () => { const soll = zustand.sichtbar && !document.hidden; if (soll && !laeuft) { laeuft = true; const j = performance.now(); if (t0 !== null) t0 += j - zuvor; zuvor = j; requestAnimationFrame(schleife); } else if (!soll) laeuft = false; };

  new ResizeObserver(() => { groesse(); if (!laeuft && t0 !== null) bildRechnen(zuvor); }).observe(canvas);
  groesse();
  document.addEventListener('visibilitychange', pruefen);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', (ev) => { zustand.mx = ev.clientX / innerWidth * 2 - 1; zustand.my = ev.clientY / innerHeight * 2 - 1; }, { passive: true });
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); laeuft = false; document.documentElement.classList.remove('hat3d'); });
  await renderer.compileAsync(scene, camera).catch(() => {});
  onBereit();
  pruefen();
  return {
    station: (p, roll = 0) => { zustand.ziel = Math.min(SICHT.length - 1, Math.max(0, p)); zustand.roll = roll; zustand.heuteZiel = p > 0.4 && p < 6.6 ? 1 : 0; },
    ebene: (e) => { zustand.held = e; },
    frage: (e) => { zustand.frageE = e; },
    neuMessen: () => groesse(),
    sichtbar: (an) => { zustand.sichtbar = an; pruefen(); },
    standbild: (sek, p = 0) => { laeuft = false; zustand.sichtbar = false; zustand.ziel = p; zustand.jetzt = p; zustand.heute = zustand.heuteZiel; zustand.frage = { ...FRAGE[zustand.frageE] }; zustand.heldS = { ...HELD[zustand.held] }; schattenFertig = false; renderer.shadowMap.autoUpdate = true; bildRechnen(performance.now(), sek); return renderer.info.render; }
  };
}
