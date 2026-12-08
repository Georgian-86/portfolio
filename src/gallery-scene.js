// 05 Selected work, Gallery mode: a night hall on still water with one framed painting per project.
// Scroll walks the camera from painting to painting; a click steps up close. Everything is unlit
// (basic materials and painted canvas textures), so the only real cost is the water reflection,
// which renders at a fraction of the screen size. Lazy-loaded with three.js by gallery.js.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const C = {
  night: '#07111b', night2: '#0e1b27', night3: '#1c2a36', mist: '#e9eef0', mist2: '#8fa0a6',
  paper: '#efe7dc', paper2: '#e6dcce', ink: '#14171c', ink2: '#5c5549', signal: '#74d8b2', note: '#f0d890',
};
const TONES = {
  note: { bg: C.note, fg: C.ink, fg2: '#4a4330', dabs: ['#f6e3a6', '#e2c879', '#efe7dc', '#d9b963', '#f3dc98'] },
  signal: { bg: C.signal, fg: C.night, fg2: '#1e4a3c', dabs: ['#8fe3c3', '#5fc79f', '#a9ecd2', '#4fb08d', '#e9eef0'] },
  night: { bg: C.night2, fg: C.mist, fg2: C.mist2, dabs: ['#13263a', '#1c2a36', '#0a1826', '#22405a', '#74d8b2'] },
  paper: { bg: C.paper2, fg: C.ink, fg2: C.ink2, dabs: ['#efe7dc', '#d9cdbc', '#f5efe6', '#cbbda8', '#f0d890'] },
};

const HALL_W = 6.6;           // wall to wall
const HALL_H = 5.2;
const WALL_X = HALL_W / 2;
const GAP = 7;                // metres between paintings
const ART_W = 2.4, ART_H = 1.8, ART_Y = 1.75;
const EYE = 1.55;

/** A seeded random, so every visit paints the same picture. */
function rng(seed) {
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function wrapLines(ctx, text, max) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** The painting: the project's tone, laid down in short impressionist strokes, with its name on top. */
function paintArt(p, i, total, img) {
  const W = 1200, H = 900;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const t = TONES[p.tone] || TONES.paper;
  const r = rng(p.id);
  g.fillStyle = t.bg;
  g.fillRect(0, 0, W, H);
  if (img) {
    const s = Math.max(W / img.width, H / img.height);
    g.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    // Strokes: short, slightly curved dabs that follow a slow flow field.
    g.lineCap = 'round';
    for (let k = 0; k < 2600; k++) {
      const x = r() * W, y = r() * H;
      const a = Math.sin(x * 0.004 + r() * 0.6) * 0.9 + Math.cos(y * 0.006) * 0.5;
      const len = 14 + r() * 38;
      g.strokeStyle = t.dabs[Math.floor(r() * t.dabs.length)];
      g.globalAlpha = 0.16 + r() * 0.32;
      g.lineWidth = 4 + r() * 10;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a + 0.4) * len * 0.5, y + Math.sin(a + 0.4) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.stroke();
    }
    g.globalAlpha = 1;
    // The name, set large like the List and the old Stage posters.
    g.fillStyle = t.fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const longest = Math.max(5, ...p.name.split(' ').map((x) => x.length));
    let size = Math.min(230, (W * 1.5) / longest);
    g.font = `600 ${size}px Inter, system-ui, sans-serif`;
    let lines = wrapLines(g, p.name, W - 160);
    while (lines.length > 2 || lines.some((l) => g.measureText(l).width > W - 140)) {
      size *= 0.92;
      g.font = `600 ${size}px Inter, system-ui, sans-serif`;
      lines = wrapLines(g, p.name, W - 160);
    }
    if ('letterSpacing' in g) g.letterSpacing = `${-size * 0.05}px`;
    const lh = size * 0.92;
    lines.forEach((l, j) => g.fillText(l, W / 2, H / 2 + (j - (lines.length - 1) / 2) * lh));
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    // Corner labels in mono.
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.font = '500 26px "JetBrains Mono", ui-monospace, monospace';
    g.fillStyle = t.fg2;
    g.fillText(p.next ? 'NEXT' : `${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, 56, 76);
    if (p.shot) {
      g.font = '500 22px "JetBrains Mono", ui-monospace, monospace';
      const label = p.shot.toUpperCase();
      const w = g.measureText(label).width + 40;
      g.strokeStyle = t.fg2;
      g.globalAlpha = 0.6;
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(56, H - 108, w, 50, 25);
      g.stroke();
      g.globalAlpha = 1;
      g.fillText(label, 76, H - 75);
    }
  }
  return cv;
}

/** A gallery plaque: name and kind, mono, on paper. */
function paintPlaque(p) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = C.paper;
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = C.ink;
  g.font = '600 46px Inter, system-ui, sans-serif';
  g.fillText(p.name.length > 18 ? `${p.name.slice(0, 17)}…` : p.name, 36, 92);
  g.fillStyle = C.ink2;
  g.font = '500 24px "JetBrains Mono", ui-monospace, monospace';
  wrapLines(g, (p.kind || '').toUpperCase(), 440).slice(0, 2).forEach((l, j) => g.fillText(l, 36, 150 + j * 34));
  return cv;
}

/** The walls: deep night with faint vertical boards and a darker skirting line. */
function paintWall() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#04090f');
  grad.addColorStop(0.55, '#0c1925');
  grad.addColorStop(1, '#0a1520');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(233, 238, 240, 0.025)';
  for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 2, 512);
  g.fillStyle = '#05101a';
  g.fillRect(0, 488, 512, 24);
  return cv;
}

/** A soft pool of light, for the wash above each painting. */
function paintGlow(color) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(128, 70, 4, 128, 110, 140);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return cv;
}

const waterShader = {
  name: 'GalleryWater',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uDrops: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -99)) },
    uNight: { value: new THREE.Color(C.night) },
    uSignal: { value: new THREE.Color(C.signal) },
  },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    varying float vDepth;
    #include <common>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      vec4 mv = viewMatrix * w;
      vDepth = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec3 uDrops[6];
    uniform vec3 uNight;
    uniform vec3 uSignal;
    varying vec4 vUv;
    varying vec3 vWorld;
    varying float vDepth;
    void main() {
      vec2 p = vWorld.xz;
      float t = uTime;
      vec2 n = vec2(
        sin(p.x * 1.7 + t * 0.9) + 0.6 * sin(p.y * 2.3 - t * 0.7) + 0.3 * sin((p.x + p.y) * 4.1 + t * 1.3),
        cos(p.y * 1.9 + t * 0.8) + 0.6 * cos(p.x * 2.6 + t * 0.5) + 0.3 * cos((p.x - p.y) * 3.7 - t * 1.1)
      ) * 0.006;
      float ring = 0.0;
      for (int i = 0; i < 6; i++) {
        vec3 d = uDrops[i];
        float age = t - d.z;
        if (age < 0.0 || age > 4.0) continue;
        float r = distance(p, d.xy);
        float front = age * 1.4;
        float band = exp(-pow((r - front) * 3.0, 2.0)) * exp(-age * 1.1);
        float w = sin((r - front) * 22.0) * band;
        n += normalize(p - d.xy + 1e-4) * w * 0.03;
        ring += band * 0.5;
      }
      vec4 uv = vUv;
      uv.xy += n * uv.w * 1.6;
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      vec3 col = mix(uNight * 0.7, refl, 0.62);
      col += uSignal * ring * 0.18;
      float fog = 1.0 - exp(-vDepth * 0.045);
      col = mix(col, uNight * 0.6, clamp(fog, 0.0, 0.85));
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {Array} items  projects, then the closing "your project" frame (with next: true)
 * @param {{ lite: boolean }} opts
 */
export async function createGallery(canvas, items, { lite = false } = {}) {
  await Promise.race([
    Promise.all([
      document.fonts?.load('600 100px Inter'),
      document.fonts?.load('500 24px "JetBrains Mono"'),
    ]),
    new Promise((r) => setTimeout(r, 1500)),
  ]).catch(() => {});

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(C.night, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(C.night, 0.05);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  const tex = (cv) => {
    const t = keep(new THREE.CanvasTexture(cv));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  const basic = (o) => keep(new THREE.MeshBasicMaterial(o));

  // ── Layout: paintings alternate left and right; the last frame closes the hall. ──
  const n = items.length;
  const projects = items.filter((p) => !p.next);
  const startZ = 4;
  const endZ = -(projects.length * GAP) - 3.5;
  const hallLen = startZ - endZ + 8;
  const hallMid = (startZ + 4 + endZ) / 2;
  const frames = items.map((p, i) => {
    if (p.next) return { pos: new THREE.Vector3(0, ART_Y + 0.05, endZ + 0.08), normal: new THREE.Vector3(0, 0, 1), side: 0 };
    const side = i % 2 === 0 ? -1 : 1;
    return { pos: new THREE.Vector3(side * (WALL_X - 0.08), ART_Y, -i * GAP - 2), normal: new THREE.Vector3(-side, 0, 0), side };
  });

  // ── Hall ──
  const wallTex = tex(paintWall());
  wallTex.wrapS = THREE.RepeatWrapping;
  wallTex.repeat.set(hallLen / 5, 1);
  const wallGeo = keep(new THREE.PlaneGeometry(hallLen, HALL_H));
  const wallMat = basic({ map: wallTex });
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(wallGeo, wallMat);
    w.position.set(side * WALL_X, HALL_H / 2, hallMid);
    w.rotation.y = side * -Math.PI / 2;
    scene.add(w);
  }
  const backTex = tex(paintWall());
  backTex.wrapS = THREE.RepeatWrapping;
  backTex.repeat.set(HALL_W / 5, 1);
  const back = new THREE.Mesh(keep(new THREE.PlaneGeometry(HALL_W, HALL_H)), basic({ map: backTex }));
  back.position.set(0, HALL_H / 2, endZ);
  scene.add(back);
  const ceil = new THREE.Mesh(keep(new THREE.PlaneGeometry(HALL_W, hallLen)), basic({ color: 0x03080d }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, HALL_H, hallMid);
  scene.add(ceil);
  // A skylight down the middle of the ceiling, the only "lamp" in the room.
  const sky = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.5, hallLen - 6)), basic({ color: 0x2b4a52, fog: false }));
  sky.rotation.x = Math.PI / 2;
  sky.position.set(0, HALL_H - 0.01, hallMid - 1);
  scene.add(sky);
  // Thin mint line where wall meets water: the Wire runs through the gallery too.
  const wireGeo = keep(new THREE.PlaneGeometry(hallLen, 0.025));
  const wireMat = basic({ color: C.signal, transparent: true, opacity: 0.55 });
  for (const side of [-1, 1]) {
    const l = new THREE.Mesh(wireGeo, wireMat);
    l.position.set(side * (WALL_X - 0.01), 0.06, hallMid);
    l.rotation.y = side * -Math.PI / 2;
    scene.add(l);
  }

  // ── Paintings, frames, light washes, plaques ──
  const frameMat = basic({ color: 0x1a140f });
  const matMat = basic({ color: C.paper });
  const glowWarm = tex(paintGlow('rgba(240, 216, 144, 0.22)'));
  const glowMint = tex(paintGlow('rgba(116, 216, 178, 0.24)'));
  const lampMat = basic({ color: 0x0b141c });
  const lampGlowMat = basic({ color: 0xf6e9c6, fog: false });
  const arts = [];
  const loadImg = (src) => new Promise((res) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
  for (let i = 0; i < n; i++) {
    const p = items[i];
    const f = frames[i];
    const g = new THREE.Group();
    g.position.copy(f.pos);
    g.lookAt(f.pos.clone().add(f.normal));
    const big = p.next ? 1.12 : 1;
    const aw = ART_W * big, ah = ART_H * big;
    const img = p.image ? await loadImg(p.image) : null;
    const art = new THREE.Mesh(keep(new THREE.PlaneGeometry(aw, ah)), basic({ map: tex(paintArt(p, i, projects.length, img)), toneMapped: false }));
    art.position.z = 0.07;
    art.userData.index = i;
    const mat = new THREE.Mesh(keep(new THREE.PlaneGeometry(aw + 0.36, ah + 0.36)), matMat);
    mat.position.z = 0.06;
    const frame = new THREE.Mesh(keep(new THREE.BoxGeometry(aw + 0.56, ah + 0.56, 0.1)), frameMat);
    frame.position.z = 0.0;
    const wash = new THREE.Mesh(keep(new THREE.PlaneGeometry(aw * 2.6, ah * 2.6)), basic({
      map: p.next ? glowMint : glowWarm, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    }));
    wash.position.set(0, 0.55, 0.01);
    const lamp = new THREE.Mesh(keep(new THREE.BoxGeometry(0.9, 0.06, 0.22)), lampMat);
    lamp.position.set(0, ah / 2 + 0.75, 0.2);
    const bulb = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.8, 0.02)), lampGlowMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(0, ah / 2 + 0.719, 0.2);
    g.add(wash, frame, mat, art, lamp, bulb);
    if (!p.next) {
      const plaque = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.46, 0.23)), basic({ map: tex(paintPlaque(p)) }));
      plaque.position.set(frames[i].side * (aw / 2 + 0.62), -ah / 2 + 0.2, 0.02);
      g.add(plaque);
    }
    scene.add(g);
    arts.push(art);
  }

  // ── Water with a real (low-res) reflection and ripples where you touch it ──
  const RES = lite ? 0.35 : 0.5;
  const water = new Reflector(keep(new THREE.PlaneGeometry(HALL_W, hallLen)), {
    shader: waterShader,
    textureWidth: 512,
    textureHeight: 512,
    clipBias: 0.003,
    multisample: lite ? 0 : 4,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0, hallMid);
  scene.add(water);
  const U = water.material.uniforms;

  // Lily pads in the night palette drift along the edges and part around the pointer.
  const PAD_N = lite ? 26 : 48;
  const padGeo = keep(new THREE.CircleGeometry(1, 20, 0.35, Math.PI * 2 - 0.5));
  padGeo.rotateX(-Math.PI / 2);
  const padMat = basic({ color: 0x163a38, side: THREE.DoubleSide });
  const pads = new THREE.InstancedMesh(padGeo, padMat, PAD_N);
  const budGeo = keep(new THREE.SphereGeometry(1, 10, 8));
  const budMat = basic({ color: C.signal, fog: true });
  const buds = new THREE.InstancedMesh(budGeo, budMat, PAD_N);
  const r = rng('pads');
  const padState = Array.from({ length: PAD_N }, () => {
    const side = r() < 0.5 ? -1 : 1;
    const x = side * (1.35 + r() * (WALL_X - 1.6));
    const z = startZ - r() * (startZ - endZ - 1.5);
    return { hx: x, hz: z, x, z, s: 0.16 + r() * 0.2, rot: r() * Math.PI * 2, bud: r() < 0.3, ph: r() * 6.28 };
  });
  scene.add(pads, buds);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const placePads = (t, touch) => {
    padState.forEach((s, k) => {
      let tx = s.hx + Math.sin(t * 0.15 + s.ph) * 0.12, tz = s.hz + Math.cos(t * 0.11 + s.ph) * 0.12;
      if (touch) {
        const dx = s.x - touch.x, dz = s.z - touch.z, d = Math.hypot(dx, dz);
        if (d < 1.4 && d > 1e-3) { tx += (dx / d) * (1.4 - d) * 0.9; tz += (dz / d) * (1.4 - d) * 0.9; }
      }
      s.x += (tx - s.x) * 0.04;
      s.z += (tz - s.z) * 0.04;
      q.setFromAxisAngle(up, s.rot + Math.sin(t * 0.2 + s.ph) * 0.15);
      m4.compose(v.set(s.x, 0.012, s.z), q, sc.set(s.s, 1, s.s));
      pads.setMatrixAt(k, m4);
      m4.compose(v.set(s.x + s.s * 0.2, 0.04, s.z - s.s * 0.1), q, sc.setScalar(s.bud ? 0.035 : 0));
      buds.setMatrixAt(k, m4);
    });
    pads.instanceMatrix.needsUpdate = true;
    buds.instanceMatrix.needsUpdate = true;
  };

  // ── Camera stops: the entrance, then one in front of each frame ──
  let aspect = 1, portrait = false;
  const stops = [];
  const computeStops = () => {
    stops.length = 0;
    // Distance from the art: far enough that the frame fits the narrow side of the screen.
    const across = portrait ? 2.3 : 1.1;
    stops.push({ pos: new THREE.Vector3(0, EYE + 0.15, startZ + 3.2), look: new THREE.Vector3(0, EYE, endZ) });
    frames.forEach((f, i) => {
      if (items[i].next) {
        const d = portrait ? 6.2 : 4.6;
        stops.push({ pos: new THREE.Vector3(0, EYE, endZ + d), look: f.pos.clone() });
      } else {
        stops.push({
          pos: new THREE.Vector3(-f.side * across, EYE, f.pos.z + (portrait ? 0.7 : 2.2)),
          look: f.pos.clone().setY(ART_Y - 0.05),
        });
      }
    });
  };

  // View offset: on wide screens the caption takes the right third, so the art centres in the rest;
  // on phones the caption sits at the bottom, so the art centres higher up.
  let vw = 1, vh = 1, shiftX = 0, shiftY = 0;
  const resize = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    vw = w; vh = h;
    renderer.setSize(w, h, false);
    aspect = w / h;
    portrait = aspect < 0.95;
    const wide = w >= 900;
    shiftX = wide ? w * 0.17 : 0;
    shiftY = wide ? 0 : h * 0.17;
    camera.aspect = aspect;
    // Landscape: a fixed lens. Portrait: widen it until the frame (plus a margin) fits across.
    const fit = THREE.MathUtils.radToDeg(2 * Math.atan((ART_W * 0.86) / 5.5 / Math.max(aspect, 0.35)));
    camera.fov = portrait ? Math.min(84, Math.max(52, fit)) : 52;
    camera.setViewOffset(w, h, shiftX, shiftY, w, h);
    camera.updateProjectionMatrix();
    const rt = water.getRenderTarget();
    rt.setSize(Math.round(w * renderer.getPixelRatio() * RES), Math.round(h * renderer.getPixelRatio() * RES));
    computeStops();
  };

  // ── State ──
  const S = () => stops.length - 1;
  let target = 0, cur = 0, focus = 0, focusTarget = 0, focusIndex = -1;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const pos = new THREE.Vector3(), aim = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const sample = (s, outPos, outAim) => {
    const i = Math.min(S() - 1, Math.max(0, Math.floor(s)));
    const f = smooth(0.18, 0.82, s - i);
    const a = stops[i], b = stops[i + 1];
    outPos.lerpVectors(a.pos, b.pos, f);
    outAim.lerpVectors(a.look, b.look, f);
    // A little rise and fall as you walk, so the move reads as a walk, not a dolly.
    outPos.y += Math.sin(f * Math.PI) * 0.06;
  };

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let touch = null, dropIx = 0, lastDrop = 0;
  const t0 = performance.now();
  let last = t0;
  const clock = { get elapsedTime() { return (performance.now() - t0) / 1000; }, getDelta() { const now = performance.now(); const d = (now - last) / 1000; last = now; return d; } };
  const toNdc = (x, y) => ndc.set((x / vw) * 2 - 1, -(y / vh) * 2 + 1);

  const api = {
    resize,
    stops: () => stops.length,
    /** 0..1 along the walk. */
    setProgress(p) { target = Math.min(1, Math.max(0, p)) * S(); if (Math.abs(target - focusIndex - 1) > 0.35) api.focus(-1); },
    /** The stop the camera is at now (eased), and how settled it is there (1 = standing in front). */
    where() { const k = Math.round(cur); return { index: k, settle: 1 - Math.min(1, Math.abs(cur - k) / 0.3) }; },
    focus(i) {
      focusIndex = i;
      focusTarget = i >= 0 ? 1 : 0;
    },
    focused: () => focusIndex,
    pointer(x, y) {
      look.tx = (x / vw - 0.5) * 2;
      look.ty = (y / vh - 0.5) * 2;
      toNdc(x, y);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(arts, false)[0];
      const pt = ray.ray.intersectPlane(waterPlane, tmpA);
      touch = pt && !hit ? { x: pt.x, z: pt.z } : null;
      const t = clock.elapsedTime;
      if (touch && t - lastDrop > 0.35) {
        lastDrop = t;
        U.uDrops.value[dropIx++ % 6].set(touch.x, touch.z, t);
      }
      return hit ? hit.object.userData.index : -1;
    },
    leave() { look.tx = 0; look.ty = 0; touch = null; },
    pick(x, y) {
      toNdc(x, y);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(arts, false)[0];
      if (hit) return hit.object.userData.index;
      const pt = ray.ray.intersectPlane(waterPlane, tmpA);
      if (pt) U.uDrops.value[dropIx++ % 6].set(pt.x, pt.z, clock.elapsedTime);
      return -1;
    },
    jump() { cur = target; },
    render() {
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const k = 1 - Math.exp(-dt * 4.2);
      cur += (target - cur) * k;
      focus += (focusTarget - focus) * (1 - Math.exp(-dt * 3.2));
      look.x += (look.tx - look.x) * (1 - Math.exp(-dt * 3));
      look.y += (look.ty - look.y) * (1 - Math.exp(-dt * 3));
      sample(cur, pos, aim);
      // Step up close to the focused frame.
      if (focus > 0.001 && focusIndex >= 0) {
        const f = frames[focusIndex];
        const d = portrait ? 3.0 : 2.4;
        tmpB.copy(f.pos).addScaledVector(f.normal, d).setY(EYE + 0.15);
        const e = focus * focus * (3 - 2 * focus);
        pos.lerp(tmpB, e);
        aim.lerp(tmpA.copy(f.pos), e);
      }
      camera.position.copy(pos);
      camera.lookAt(aim);
      // Look around a little with the pointer (less when close up).
      const amt = 1 - focus * 0.7;
      camera.rotateY(-look.x * 0.07 * amt);
      camera.rotateX(-look.y * 0.04 * amt);
      U.uTime.value = t;
      placePads(t, touch);
      renderer.render(scene, camera);
    },
    dispose() {
      disposables.forEach((d) => d.dispose?.());
      water.dispose();
      pads.dispose();
      buds.dispose();
      renderer.dispose();
    },
  };
  resize();
  placePads(0, null);
  return api;
}
