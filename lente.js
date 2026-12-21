import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
renderer.setPixelRatio(2);
const Q = new URLSearchParams(location.search), W = +(Q.get('w') ?? 900), H = +(Q.get('h') ?? 1600);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new URLSearchParams(location.search).has('alfa') ? null : new THREE.Color(0x000000); // ?alfa: lente recortado, sin fondo

// Estudio: cajas de luz largas sobre negro, que dibujan el contorno
const env = new THREE.Scene();
env.background = new THREE.Color(0x050506);
const soft = (w, h, x, y, z, i, c = 0xffffff) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
};
soft(1.4, 14, -8, 1, 3, 7);
soft(0.7, 14, 8, 0, 1, 5, 0xcfe0ff);
soft(10, 3, 0, 9, 2, 2.6);
soft(0.5, 12, 4, 0, -8, 6, 0x9ec0ff);
soft(3, 3, -4, -3, 8, 0.9, 0xffe9d0);
soft(14, 5, 0, -9, 0, 0.6);
soft(5, 5, -6, 6, 7, 1.6);
soft(1.2, 1.2, -2.5, 4.5, 8, 9);
soft(0.5, 0.5, 3, 6, 6, 14, 0xdfe8ff);
soft(9, 0.6, 1, 3, 9, 2.4);
soft(9, 0.35, -1, -2.5, 9, 1.6, 0xaac4ff);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.015).texture;
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-4, 6, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0x8fb4ff, 2.2); rim.position.set(5, 2, -6); scene.add(rim);

// Texturas
const canvasTex = (w, h, draw, srgb = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
};
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const brushed = canvasTex(64, 512, (g, w, h) => {
  for (let y = 0; y < h; y++) { const v = 150 + rnd() * 105; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1); }
}, false);
const grain = canvasTex(512, 512, (g, w, h) => {
  for (let i = 0; i < 40000; i++) { const v = rnd() * 255; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
}, false);
grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(6, 2);

// Materiales
const M = (p) => new THREE.MeshPhysicalMaterial(p);
const negro = M({ color: 0x34353a, metalness: 0.9, roughness: 0.36, bumpMap: grain, bumpScale: 0.4 });
const satin = M({ color: 0x55575d, metalness: 1, roughness: 0.3, roughnessMap: brushed });
const acero = M({ color: 0xc9ccd1, metalness: 1, roughness: 0.34, roughnessMap: brushed });
const laton = M({ color: 0xc9a25a, metalness: 1, roughness: 0.3, roughnessMap: brushed });
const goma = M({ color: 0x1c1d20, metalness: 0.3, roughness: 0.5, bumpMap: grain, bumpScale: 0.8 });
const rojo = M({ color: 0xc8141c, metalness: 0.6, roughness: 0.3 });
const oro = M({ color: 0xffc766, metalness: 1, roughness: 0.22 });
const flex = M({ color: 0xb9640f, metalness: 0.35, roughness: 0.35, clearcoat: 1 });
const hoja = M({ color: 0x6a707d, metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
const vidrio = (tinte, film) => M({
  color: new THREE.Color(tinte), metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.68, depthWrite: false,
  iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [film, film + 140],
  clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 4.6,
});

// Geometría
const SEG = 360;
function lathe(pts, deform) {
  let g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), SEG);
  if (deform) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
      const k = deform(r, y, Math.atan2(z, x)) / r; p.setX(i, x * k); p.setZ(i, z * k);
    }
  }
  return toCreasedNormals(g, Math.PI / 6);
}
// anillo con bordes biselados
const ring = (ri, ro, h, b = 0.025) => [[ri + b, -h / 2], [ro - b, -h / 2], [ro, -h / 2 + b], [ro, h / 2 - b], [ro - b, h / 2], [ri + b, h / 2], [ri, h / 2 - b], [ri, -h / 2 + b], [ri + b, -h / 2]];
const mesh = (g, m) => new THREE.Mesh(g, m);
const R = (ri, ro, h, m, b) => mesh(lathe(ring(ri, ro, h, b)), m);
const grupo = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };
const at = (o, y) => { o.position.y = y; return o; };

function moleteado(ri, ro, h, dientes, hondo, m) {
  const pts = []; const n = 40;
  pts.push([ri, -h / 2]);
  for (let i = 0; i <= n; i++) pts.push([ro, -h / 2 + 0.04 + (h - 0.08) * i / n]);
  pts.push([ri, h / 2], [ri, -h / 2]);
  return mesh(lathe(pts, (r, y, a) => r < ro - 1e-3 ? r : r - hondo * Math.pow(Math.abs(Math.sin(a * dientes / 2)), 0.35) + hondo), m);
}
function rosca(ri, ro, h, m) {
  const pts = [[ri, -h / 2]]; const n = 260;
  for (let i = 0; i <= n; i++) { const y = -h / 2 + h * i / n; pts.push([ro + 0.028 * Math.max(-0.6, Math.min(0.6, Math.sin(y * 85) * 1.6)), y]); }
  pts.push([ri, h / 2], [ri, -h / 2]);
  return mesh(lathe(pts), m);
}
function lente(r, f, b, borde, mat) { // f, b: abombamiento delante y detrás
  const pts = []; const n = 40;
  for (let i = 0; i <= n; i++) { const x = r * i / n; pts.push([x, -borde / 2 - b * (1 - (x / r) ** 2)]); }
  for (let i = n; i >= 0; i--) { const x = r * i / n; pts.push([x, borde / 2 + f * (1 - (x / r) ** 2)]); }
  return mesh(lathe(pts), mat);
}
function tornillo() {
  const g = grupo(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 32), acero), at(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 16), acero), -0.18));
  const ranura = mesh(new THREE.BoxGeometry(0.11, 0.012, 0.022), negro); ranura.position.y = 0.028;
  const r2 = ranura.clone(); r2.rotation.y = Math.PI / 2; g.add(ranura, r2); return g;
}
const tornillos = (n, radio, giro = 0) => grupo(...Array.from({ length: n }, (_, i) => {
  const t = tornillo(), a = giro + i * Math.PI * 2 / n; t.position.set(Math.cos(a) * radio, 0, Math.sin(a) * radio); return t;
}));
function cilindroImpreso(r, h, draw) {
  const tex = canvasTex(4096, Math.round(4096 * h / (2 * Math.PI * r)), draw);
  return mesh(new THREE.CylinderGeometry(r, r, h, SEG, 1, true), M({ map: tex, metalness: 0.7, roughness: 0.32 }));
}
function caraImpresa(ri, ro, texto) {
  const tex = canvasTex(2048, 2048, (g, w) => {
    g.fillStyle = '#101012'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2);
    const rad = (ri + ro) / 2 / ro * w / 2; g.fillStyle = '#e8e8ea'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `500 ${Math.round((ro - ri) / ro * w / 2 * 0.52)}px Helvetica`;
    let a = -Math.PI * 0.55;
    for (const ch of texto) { const da = g.measureText(ch).width / rad * 1.12; a += da / 2; g.save(); g.rotate(a); g.fillText(ch, 0, -rad); g.restore(); a += da / 2; }
  });
  const m = mesh(new THREE.RingGeometry(ri, ro, 256), M({ map: tex, metalness: 0.5, roughness: 0.35 })); m.rotation.x = -Math.PI / 2; return m;
}

const hojas = [];
const NH = 6, RE = 0.975, LADO = 1536;
const grano = (() => { // grano de metal granallado
  const c = document.createElement('canvas'); c.width = c.height = 768; const g = c.getContext('2d'), d = g.createImageData(768, 768);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (rnd() - 0.5) * 230; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
})();
const lienzoIris = document.createElement('canvas'); lienzoIris.width = lienzoIris.height = LADO;
const texIris = new THREE.CanvasTexture(lienzoIris); texIris.colorSpace = THREE.SRGBColorSpace; texIris.anisotropy = 16;
// láminas de metal superpuestas, con sombra entre ellas y reflejo propio
let apAntes;
// láminas planas y delgadas: cada filo prolonga un lado del orificio y todas comparten el mismo reflejo
function abrir(ap) {
  if (ap === apAntes) return; apAntes = ap; // solo se redibuja si se movió
  ap = Math.max(ap, 0.13); // un diafragma real nunca cierra del todo
  const g = lienzoIris.getContext('2d'), c = LADO / 2, S = c / RE, paso = Math.PI * 2 / NH, giro = (0.9 - ap) * 1.1;
  const V = (k) => [Math.cos(k * paso + giro) * ap, Math.sin(k * paso + giro) * ap];
  const px = ([x, y]) => [c + x * S, c + y * S];
  const borde = (k) => { // curva desde el vértice hasta el anillo, tangente al lado anterior
    const v = V(k), w = V(k - 1), l = Math.hypot(v[0] - w[0], v[1] - w[1]), d = [(v[0] - w[0]) / l, (v[1] - w[1]) / l];
    const vd = v[0] * d[0] + v[1] * d[1], t = -vd + Math.sqrt(vd * vd + RE * RE - ap * ap);
    const ctl = [v[0] + d[0] * t * 0.55, v[1] + d[1] * t * 0.55];
    const af = Math.atan2(ctl[1], ctl[0]) + (Math.atan2(v[1] + d[1] * t, v[0] + d[0] * t) - Math.atan2(ctl[1], ctl[0]) + Math.PI * 3) % (Math.PI * 2) - Math.PI + 0.2 * Math.max(0, 1 - ap);
    return { v: px(v), ctl: px(ctl), fin: px([Math.cos(af) * RE, Math.sin(af) * RE]), af };
  };
  const region = (i, p) => {
    const x = borde(i), y = borde(i + 1); let a1 = y.af; while (a1 < x.af) a1 += Math.PI * 2;
    p.moveTo(...x.v); p.quadraticCurveTo(...x.ctl, ...x.fin); p.arc(c, c, RE * S, x.af, a1);
    p.quadraticCurveTo(...y.ctl, ...y.v); p.closePath(); return p;
  };
  g.clearRect(0, 0, LADO, LADO);
  const rgb = (v) => `rgb(${v * 1.0 | 0},${v * 0.99 | 0},${v * 0.97 | 0})`;
  const k5 = (i) => ((i % NH) + NH) % NH;
  // cada lámina es una pieza entera: su parte visible y la que queda debajo de la siguiente
  const pieza = (i) => {
    const x = borde(i), z = borde(i + 2), p = new Path2D(); let a1 = z.af; while (a1 < x.af + paso) a1 += Math.PI * 2;
    p.moveTo(...px(V(i - 1))); p.lineTo(...x.v); p.quadraticCurveTo(...x.ctl, ...x.fin); p.arc(c, c, RE * S, x.af, a1);
    p.quadraticCurveTo(...z.ctl, ...z.v); p.lineTo(...px(V(i + 1))); p.lineTo(...px(V(i))); p.closePath(); return p;
  };
  const lamina = (i) => {
    const p = pieza(i), am = (i + 0.9) * paso + giro, gira = Math.cos(am + 2.1); // una sola luz, arriba a la izquierda
    g.save();
    
    g.fillStyle = rgb(112 + gira * 34); g.fill(p); g.shadowColor = 'transparent';
    g.clip(p);
    const gr = g.createLinearGradient(c * 0.25, c * 0.2, c * 1.75, c * 1.8);
    gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.22)');
    g.fillStyle = gr; g.fillRect(0, 0, LADO, LADO);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.15; g.drawImage(grano, 0, 0, LADO, LADO);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const x = borde(i); g.beginPath(); g.moveTo(...px(V(i - 1))); g.lineTo(...x.v); g.quadraticCurveTo(...x.ctl, ...x.fin);
    g.restore();
  };
  const zona = (...ks) => { const p = new Path2D(); ks.forEach(k => region(k5(k), p)); return p; };
  for (let i = 0; i < NH; i++) lamina(i);
  g.save(); g.clip(zona(NH - 1, 0)); lamina(0); g.restore(); // cierra el círculo: la primera pisa a la última
  for (let i = 0; i < NH; i++) {
    const x = borde(i);
    g.save(); g.clip(zona(i));
    const mx = x.ctl[1] - c, arriba = Math.min(1, Math.max(0, (-mx / c - 0.22) / 0.18)), luz = x.ctl[0] > c ? 0 : arriba; // brilla solo el filo de arriba a la izquierda
    for (const [ancho, desenfoque, sombra, brillo] of [[52, 18, 0.28, 0.2], [10, 4, 0.18, 0.22]]) {
      g.filter = `blur(${desenfoque}px)`; g.lineCap = 'butt'; g.beginPath(); g.moveTo(...x.v); g.quadraticCurveTo(...x.ctl, ...x.fin);
      const tono = 250 * luz | 0; g.strokeStyle = `rgba(${tono},${tono},${tono * 0.97 | 0},${(sombra + (brillo - sombra) * luz) * (x.ctl[0] > c ? 1 - 0.3 * arriba : 1)})`; g.lineWidth = ancho; g.stroke();
    }
    g.restore();
  }
  g.globalCompositeOperation = 'source-atop';
  const orilla = g.createRadialGradient(c, c, c * 0.7, c, c, c);
  orilla.addColorStop(0, 'rgba(0,0,0,0)'); orilla.addColorStop(1, 'rgba(0,0,0,.85)');
  g.fillStyle = orilla; g.fillRect(0, 0, LADO, LADO);
  g.globalCompositeOperation = 'destination-over';
  if (ap < 0.2) { g.fillStyle = 'rgb(52,35,16)'; g.beginPath(); for (let k = 0; k < NH; k++) g.lineTo(...px(V(k))); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  texIris.needsUpdate = true;
}
// reflejos del recubrimiento del vidrio que va delante
const destellos = canvasTex(1024, 1024, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.beginPath(); g.arc(512, 512, 505, 0, 7); g.clip(); g.globalCompositeOperation = 'lighter';
  const mancha = (x, y, rx, ry, ang, color, blur) => { g.filter = `blur(${blur}px)`; g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, ang, 0, 7); g.fill(); };
  const arco = (rad, a0, a1, color, ancho, blur) => { g.filter = `blur(${blur}px)`; g.strokeStyle = color; g.lineWidth = ancho; g.lineCap = 'round'; g.beginPath(); g.arc(512, 512, rad, a0, a1); g.stroke(); };
  arco(400, -1.15, -0.25, 'rgba(255,90,170,.22)', 70, 26);
  arco(355, -1.1, -0.2, 'rgba(100,110,255,.26)', 70, 26);
  arco(385, 0.2, 0.75, 'rgba(90,130,255,.24)', 90, 30);
  arco(300, -0.75, -0.15, 'rgba(235,215,70,.2)', 56, 28);
  g.filter = 'none';
});
const barril = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: 0, map: canvasTex(2048, 2048, (g) => {
  const c = 1024, U = c / 1.5; // unidades del lente
  const aro = (r0, r1, color, blur = 0) => { g.filter = blur ? `blur(${blur}px)` : 'none'; g.strokeStyle = color; g.lineWidth = (r1 - r0) * U; g.beginPath(); g.arc(c, c, (r0 + r1) / 2 * U, 0, 7); g.stroke(); };
  aro(1.1, 1.46, '#0b0b0d', 6); aro(1.12, 1.15, '#000', 3); aro(1.155, 1.175, '#3a3b42', 7); aro(1.24, 1.33, '#19191d', 16); aro(1.36, 1.38, '#2c2d34', 10); aro(1.42, 1.5, '#050506', 30);
  const luz = (rad, a0, a1, color, ancho, blur) => { g.filter = `blur(${blur}px)`; g.strokeStyle = color; g.lineWidth = ancho * U; g.lineCap = 'round'; g.beginPath(); g.arc(c, c, rad * U, a0, a1); g.stroke(); };
  luz(1.165, -2.0, -0.5, 'rgba(235,238,250,.75)', 0.018, 7); luz(1.14, 2.5, 3.9, 'rgba(120,110,210,.55)', 0.03, 14);
  luz(1.29, -0.9, 0.5, 'rgba(190,195,210,.3)', 0.06, 24); luz(1.285, 1.4, 2.5, 'rgba(170,175,195,.22)', 0.05, 26); luz(1.37, -2.7, -1.9, 'rgba(210,215,230,.3)', 0.02, 9);
  g.filter = 'none';
}) });
const vidrioDelante = new THREE.MeshBasicMaterial({ map: destellos, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.8 });
function diafragma() {
  const g = grupo(R(0.96, 1.12, 0.09, satin), at(R(0.96, 1.04, 0.05, negro, 0.02), 0.06), at(R(1.06, 1.13, 0.1, satin, 0.035), 0.06), at(rosca(1.035, 1.055, 0.05, negro), 0.06));
  const disco = mesh(new THREE.PlaneGeometry(RE * 2, RE * 2), new THREE.MeshBasicMaterial({ map: texIris, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, toneMapped: false }));
  disco.rotation.x = -Math.PI / 2; disco.position.y = 0.02; hojas.push(disco); g.add(disco);
  // ?verde: un fondo verde puro detrás de las láminas, para recortar el orificio y ver por él la escena siguiente
  if (Q.has('verde')) { const f = mesh(new THREE.CircleGeometry(RE * 0.98, 96), new THREE.MeshBasicMaterial({ color: 0x00ff00, toneMapped: false })); f.rotation.x = -Math.PI / 2; f.position.y = 0.006; g.add(f); }
  const cristal = mesh(new THREE.PlaneGeometry(RE * 2, RE * 2), vidrioDelante); cristal.rotation.x = -Math.PI / 2; cristal.position.y = 0.09; g.add(cristal);
  const marco = mesh(new THREE.PlaneGeometry(3, 3), barril); marco.rotation.x = -Math.PI / 2; marco.position.y = 0.13; g.add(marco);
  abrir(0.002);
  return g;
}
function placa() {
  const g = grupo(R(0.78, 1.14, 0.035, flex, 0.008));
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, r = 0.86 + rnd() * 0.2, w = 0.04 + rnd() * 0.07;
    const c = mesh(new THREE.BoxGeometry(w, 0.035 + rnd() * 0.02, w * (0.45 + rnd() * 0.4)), rnd() < 0.6 ? goma : (rnd() < 0.5 ? acero : oro));
    c.position.set(Math.cos(a) * r, 0.035, Math.sin(a) * r); c.rotation.y = -a; g.add(c);
  }
  for (const r of [0.82, 1.1]) g.add(at(R(r - 0.007, r + 0.007, 0.006, oro, 0.002), 0.022));
  return g;
}
function montura() {
  const g = grupo(R(0.86, 1.28, 0.14, acero), at(R(0.86, 1.04, 0.2, acero), -0.14));
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Shape(), a0 = i * Math.PI * 2 / 3;
    s.absarc(0, 0, 1.16, a0, a0 + 0.9, false); s.absarc(0, 0, 1.02, a0 + 0.9, a0, true);
    const u = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 48 }), acero);
    u.rotation.x = -Math.PI / 2; u.position.y = -0.29; g.add(u);
  }
  for (let i = 0; i < 9; i++) { const a = 1.9 + i * 0.13; const c = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 16), oro); c.position.set(Math.cos(a) * 0.93, -0.25, Math.sin(a) * 0.93); g.add(c); }
  g.add(at(tornillos(5, 1.16, 0.3), 0.075));
  return g;
}

// De delante (arriba) hacia atrás: [pieza, alto visual, hueco después]
const parasol = mesh(lathe([[1.34, -0.3], [1.42, -0.3], [1.55, 0.28], [1.6, 0.3], [1.6, 0.36], [1.52, 0.37], [1.47, 0.32], [1.34, -0.24], [1.34, -0.3]]), negro);
const frontal = grupo(R(1.0, 1.36, 0.14, negro), at(caraImpresa(1.04, 1.32, 'NOVA  50mm  1:1.4   Ø 67   ASPHERICAL   Nº 000001'), 0.072), at(R(0.99, 1.04, 0.05, rojo, 0.01), 0.07));
const enfoque = grupo(moleteado(1.22, 1.43, 0.62, 110, 0.035, goma), at(R(1.2, 1.44, 0.07, satin), 0.345), at(R(1.2, 1.44, 0.07, satin), -0.345));
const escala = grupo(R(1.14, 1.34, 0.36, satin), cilindroImpreso(1.343, 0.3, (g, w, h) => {
  g.fillStyle = '#141416'; g.fillRect(0, 0, w, h); g.textAlign = 'center';
  const marcas = ['0.45', '0.6', '0.8', '1', '1.5', '2', '3', '5', '∞'];
  for (let k = 0; k < 4; k++) marcas.forEach((t, i) => {
    const x = k * w / 4 + (i + 0.5) * w / 4 / marcas.length;
    g.fillStyle = '#f0f0f2'; g.font = `500 ${h * 0.34}px Helvetica`; g.fillText(t, x, h * 0.46);
    g.fillRect(x - 2, h * 0.62, 4, h * 0.22); g.fillStyle = '#e0a63a'; g.font = `${h * 0.2}px Helvetica`; g.fillText((+t ? Math.round(t * 3.28 * 10) / 10 : '∞') + '', x, h * 0.99);
  });
}));
const helicoide = grupo(rosca(1.02, 1.14, 0.55, laton), at(R(1.0, 1.2, 0.08, laton), -0.3));
const celda = (r, f, b, e, mat) => grupo(lente(r, f, b, e, mat), R(r + 0.005, r + 0.1, e + 0.05, negro, 0.012));

const piezas = [
  [parasol, 0.66, 0.8],
  [frontal, 0.16, 0.3],
  [lente(0.99, 0.44, 0.08, 0.1, vidrio(0x6f86c8, 300)), 0.46, 0.34],
  [R(0.9, 1.02, 0.12, satin), 0.12, 0.26],
  [celda(0.9, 0.28, -0.05, 0.12, vidrio(0x5fae96, 420)), 0.28, 0.34],
  [enfoque, 0.76, 0.34],
  [celda(0.82, 0.24, 0.16, 0.08, vidrio(0x8a6fc0, 250)), 0.34, 0.3],
  [escala, 0.36, 0.72],
  [R(1.19, 1.33, 0.72, negro), 0.72, 0.4],
  [diafragma(), 0.16, 0.66],
  [tornillos(6, 1.02), 0.3, 0.2],
  [celda(0.78, -0.05, 0.2, 0.12, vidrio(0xb08a5a, 380)), 0.32, 0.3],
  [helicoide, 0.63, 0.34],
  [placa(), 0.08, 0.32],
  [celda(0.7, 0.24, 0.1, 0.08, vidrio(0x5f8fc8, 320)), 0.3, 0.3],
  [tornillos(4, 0.95, 0.8), 0.3, 0.16],
  [montura(), 0.42, 0],
];
const lens = new THREE.Group();
let y = 0;
for (const [o, h, gap] of piezas) { y -= h / 2; o.position.y = y; y -= h / 2 + gap; lens.add(o); }
lens.children.forEach(o => o.position.y -= y / 2);
scene.add(lens);
const P = piezas.map(p => p[0]);
const abierto = P.map(o => o.position.y);
const cerrado = [1.45, 1.15, 1.02, 0.9, 0.74, 0.65, 0.45, 0.1, -0.46, -0.05, -0.2, -0.25, -0.38, -0.6, -0.66, -0.8, -0.9];
const IDX = P.findIndex(o => o.getObjectByProperty('uuid', hojas[0].uuid));
const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const tramo = (p, a, b) => ease((p - a) / (b - a));
const lerp = THREE.MathUtils.lerp;
const camera = new THREE.PerspectiveCamera(18, W / H, 0.02, 300);
const T = Math.tan(THREE.MathUtils.degToRad(9)), AS = 9 / 16;
// claves: progreso, inclinación x, z, giro sobre el eje, distancia, altura del encuadre
const fit = () => { // distancia para que entre todo abierto
  P.forEach((o, i) => o.position.y = abierto[i]);
  lens.rotation.set(0.52, 0, -0.34, 'ZXY'); lens.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(lens), s = b.getSize(new THREE.Vector3());
  return { d: Math.max(s.y / 2 / T, s.x / 2 / (T * AS)) * 1.02 + s.z / 2, c: b.getCenter(new THREE.Vector3()) };
};
const F = fit();
const K = [
  [0.00, 0.20, -0.55, -0.9, 23],
  [0.11, 0.42, -0.42, 0.0, 21],
  [0.40, 0.52, -0.34, 0.5, F.d],
  [0.50, 0.55, -0.30, 0.8, F.d * 0.96],
  [0.66, Math.PI / 2, 0, 0, 13.5],
  [0.82, Math.PI / 2, 0, 0, 12],
];
function clave(p) {
  let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], u = ease((p - a[0]) / (b[0] - a[0]));
  return a.map((v, j) => lerp(v, b[j], u));
}
// lo que espera al otro lado del diafragma
const FONDO = 3;
const letrero = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false,
  map: canvasTex(2048, 1024, (g, w, h) => {
    const luz = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h / 2);
    luz.addColorStop(0, 'rgba(120,150,255,.28)'); luz.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = luz; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f5f5f7'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '200 220px "Helvetica Neue"'; g.fillText('Bienvenido', w / 2, h / 2);
  }) }));
letrero.rotation.x = -Math.PI / 2; letrero.position.y = abierto[IDX] - FONDO; lens.add(letrero);
// luz que recorre el lente mientras espera; se apaga al empezar a bajar
const barrido = new THREE.DirectionalLight(0xdfe8ff, 0); scene.add(barrido, barrido.target);
const iluminar = (p, u) => {
  const a = u * Math.PI * 2, fuerza = 1 - tramo(p, 0, 0.12);
  barrido.intensity = 3.2 * fuerza;
  barrido.position.copy(camera.position).add(new THREE.Vector3(Math.sin(a) * 40, 14 + Math.cos(a) * 6, -18 + Math.cos(a) * 14));
  barrido.target.position.set(camera.position.x, camera.position.y, 0); barrido.target.updateMatrixWorld();
};
window.reposo = (u) => {
  window.frame(0); iluminar(0, u); scene.environmentRotation.y = 2.2 + 0.8 * Math.sin(u * Math.PI * 2);
  renderer.render(scene, camera);
  salida.getContext('2d').drawImage(renderer.domElement, 0, 0, W, H); return salida.toDataURL('image/webp', 0.84);
};
window.frame = (p) => {
  P.forEach((o, i) => {
    const d = 0.11 + i * 0.006;
    o.position.set(0, lerp(cerrado[i], abierto[i], tramo(p, d, d + 0.2)), 0);
  });
  const [, rx, rz, giro, dist] = clave(p);
  lens.rotation.set(rx, 0, rz, 'ZXY'); lens.rotateY(giro);
  // las demás piezas salen deslizándose por los lados, de adelante hacia atrás
  const lado = new THREE.Vector3(1, 0, 0).applyQuaternion(lens.quaternion.clone().invert());
  P.forEach((o, i) => {
    if (i === IDX) return;
    const d = 0.5 + (i < IDX ? i : i - IDX) * 0.008, s = tramo(p, d, d + 0.13);
    o.position.addScaledVector(lado, s * 11 * (i % 2 ? 1 : -1));
    o.visible = s < 0.999;
  });
  // entra cerrado, se abre y pasamos
  abrir(lerp(0.002, 0.93, tramo(p, 0.73, 0.87)));
  barril.opacity = tramo(p, 0.56, 0.68); hojas[0].parent.children[hojas[0].parent.children.length - 1].visible = barril.opacity > 0;
  vidrioDelante.opacity = 0.8 * (1 - tramo(p, 0.73, 0.83));
  letrero.visible = false;
  lens.updateMatrixWorld(true);
  // centro del conjunto según la altura de las piezas (no depende de lo que ya salió)
  const ys = P.map((o, i) => o.position.y);
  const medio = new THREE.Vector3(0, (Math.max(...ys) + Math.min(...ys)) / 2, 0).applyMatrix4(lens.matrixWorld);
  const dia = P[IDX].getWorldPosition(new THREE.Vector3());
  const c = medio.lerp(dia, tramo(p, 0.5, 0.66));
  let lejos = dist, fov = 18;
  const u = tramo(p, 0.84, 0.985);
  if (u > 0) { // zambullida: avanza a velocidad pareja respecto del letrero
    lejos = Math.exp(lerp(Math.log(dist + FONDO), Math.log(Q.has('verde') ? FONDO + 0.07 : 2.3), u)) - FONDO;
    fov = lerp(18, 32, u);
  }
  camera.fov = fov; camera.updateProjectionMatrix();
  lejos *= lerp(W < H ? 1.24 : 1.12, 1, tramo(p, 0, 0.12)); // más aire al inicio
  camera.position.set(c.x, c.y, c.z + lejos);
  scene.environmentRotation.y = (1 - tramo(p, 0, 0.16)) * 2.2;
  renderer.toneMappingExposure = lerp(0.95, 1.05, tramo(p, 0, 0.1));
  key.intensity = lerp(1.6, 2.4, tramo(p, 0, 0.12));
  iluminar(p, 0);
  renderer.render(scene, camera);
};
const salida = document.createElement('canvas'); salida.width = W; salida.height = H;
window.captura = (p) => { window.frame(p); const g = salida.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(renderer.domElement, 0, 0, W, H); return salida.toDataURL('image/webp', 0.84); };
window.frame(+(Q.get('p') ?? 0.4));
// el lente con solo las primeras k piezas, ya separadas (para mostrar «una línea, una pieza»)
window.piezas = (k) => { window.frame(0.4); P.forEach((o, i) => (o.visible = i < k)); renderer.render(scene, camera); salida.getContext('2d').clearRect(0, 0, W, H); salida.getContext('2d').drawImage(renderer.domElement, 0, 0, W, H); P.forEach(o => (o.visible = true)); return salida.toDataURL('image/webp', 0.9); };
