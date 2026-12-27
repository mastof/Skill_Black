// Turma das ofertas: etiqueta, raio, cupom, presente, relógio e escudo, modelados em código.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const CORES = { creme: "#fff1dc", coral: "#ff4f3d", sol: "#ffc928", menta: "#2fc792", lilas: "#9a78ff", azul: "#3f7bff", tinta: "#1d0f33", rosa: "#ff9d92" };

export const massa = (cor, extra = {}) => new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.46, clearcoat: 0.45, clearcoatRoughness: 0.38, ...(cor === CORES.sol && { emissive: "#ff9d00", emissiveIntensity: 0.22 }), ...extra });
const malha = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const bola = (r, mat, x, y, z, ex = 1, ey = 1, ez = 1) => { const m = malha(new THREE.SphereGeometry(r, 40, 28), mat, x, y, z); m.scale.set(ex, ey, ez); return m; };

export function iluminar(cena, renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
}

// Polígono com cantos redondos.
function redondo(pontos, raio, shape = new THREE.Shape()) {
  const n = pontos.length, v = pontos.map(([x, y]) => new THREE.Vector2(x, y));
  v.forEach((p, i) => {
    const a = v[(i + n - 1) % n], b = v[(i + 1) % n], r = Array.isArray(raio) ? raio[i] : raio;
    const e = p.clone().add(a.clone().sub(p).setLength(r)), s = p.clone().add(b.clone().sub(p).setLength(r));
    i ? shape.lineTo(e.x, e.y) : shape.moveTo(e.x, e.y);
    shape.quadraticCurveTo(p.x, p.y, s.x, s.y);
  });
  shape.closePath();
  return shape;
}
function extrudar(shape, fundo, borda = 0.13) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: fundo - borda * 2, bevelEnabled: true, bevelThickness: borda, bevelSize: borda, bevelOffset: -borda, bevelSegments: 10, curveSegments: 28 });
  g.translate(0, 0, -(fundo - borda * 2) / 2);
  return toCreasedNormals(g, 0.45);
}

const preto = massa(CORES.tinta, { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 }), branco = new THREE.MeshBasicMaterial({ color: "#fff" });
function rosto({ y, z, vao = 0.3, tam = 1, olhos = "aberto", boca = "sorriso", bochecha = CORES.rosa }) {
  const g = new THREE.Group(), par = new THREE.Group();
  g.position.set(0, y, z);
  for (const s of [-1, 1]) {
    if (olhos === "aberto") {
      const o = new THREE.Group();
      o.position.x = s * vao;
      o.add(bola(0.12, preto, 0, 0, 0, 1, 1.35, 0.42), bola(0.036, branco, 0.035, 0.065, 0.045, 1, 1, 0.5));
      par.add(o);
    } else {
      const arco = malha(new THREE.TorusGeometry(0.11, 0.03, 12, 28, Math.PI), preto, s * vao, olhos === "feliz" ? -0.05 : 0.05, 0.01);
      if (olhos === "dormindo") arco.rotation.z = Math.PI;
      par.add(arco);
    }
    const b = bola(0.095, massa(bochecha, { roughness: 0.8, clearcoat: 0 }), s * (vao + 0.17), -0.18, -0.01, 1.15, 0.72, 0.22);
    b.castShadow = false;
    g.add(b);
  }
  g.add(par);
  if (boca === "aberta") {
    const f = new THREE.Shape(); f.moveTo(-0.14, 0); f.lineTo(0.14, 0); f.absarc(0, 0, 0.14, 0, Math.PI, true);
    g.add(malha(new THREE.ExtrudeGeometry(f, { depth: 0.02, bevelSize: 0.02, bevelThickness: 0.015, bevelSegments: 4, curveSegments: 24 }), preto, 0, -0.14, 0));
    const lingua = bola(0.075, massa(CORES.coral), 0, -0.235, 0.034, 1, 0.55, 0.22); lingua.castShadow = false; g.add(lingua);
  } else if (boca === "dormindo") g.add(bola(0.045, preto, 0, -0.2, 0.01, 1, 1, 0.4));
  else { const m = malha(new THREE.TorusGeometry(0.1, 0.026, 12, 28, Math.PI), preto, 0, -0.13, 0.01); m.rotation.z = Math.PI; g.add(m); }
  g.scale.setScalar(tam);
  return { g, par };
}

function braco(lado, mat, luva, comprimento = 1) {
  const g = new THREE.Group(), i = new THREE.Group();
  const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.08, 0, 0), new THREE.Vector3(0.3, 0.02, 0.02), new THREE.Vector3(0.42, -0.42, 0.12));
  i.add(malha(new THREE.TubeGeometry(c, 24, 0.075, 16), mat), bola(0.155, luva, 0.43, -0.5, 0.13), bola(0.065, luva, 0.31, -0.43, 0.2, 1, 1.4, 1));
  i.scale.set(lado * comprimento, comprimento, comprimento);
  g.add(i);
  return g;
}

// Corpo de cada um. frente: z da face da frente.
const moldes = {
  etiqueta() {
    const g = new THREE.Group(), s = redondo([[-1.02, -1.32], [1.02, -1.32], [1.02, 0.72], [0.5, 1.36], [-0.5, 1.36], [-1.02, 0.72]], [0.34, 0.34, 0.26, 0.26, 0.26, 0.26]);
    const furo = new THREE.Path(); furo.absarc(0, 0.98, 0.2, 0, Math.PI * 2, true); s.holes.push(furo);
    g.add(malha(extrudar(s, 0.5, 0.12), massa(CORES.creme)));
    g.add(malha(new THREE.TorusGeometry(0.17, 0.055, 16, 40), massa(CORES.coral), 0, 0.98, 0.23));
    const fio = new THREE.CatmullRomCurve3([[0, 0.98, -0.3], [0, 1, 0.05], [0.04, 1.18, 0.36], [0.2, 1.62, 0.22], [0.62, 1.86, 0], [0.92, 1.6, -0.05], [0.66, 1.4, 0.02], [0.44, 1.72, 0.04], [0.74, 2.14, 0]].map((p) => new THREE.Vector3(...p)));
    g.add(malha(new THREE.TubeGeometry(fio, 90, 0.04, 12), massa(CORES.coral)), bola(0.07, massa(CORES.coral), 0.74, 2.16, 0));
    return { g, base: 1.32, larg: 0.98, ombro: -0.12, membro: CORES.creme, luva: CORES.coral, pe: CORES.coral, face: { y: 0.4, z: 0.26, tam: 1.15 } };
  },
  raio() {
    const g = new THREE.Group();
    g.add(malha(extrudar(redondo([[0.62, 1.4], [-0.12, 1.4], [-0.86, -0.2], [-0.18, -0.2], [-0.42, -1.3], [0.92, 0.42], [0.24, 0.42]], [0.16, 0.16, 0.16, 0.1, 0.13, 0.16, 0.1]), 0.62, 0.15), massa(CORES.sol)));
    return { g, base: 1.12, larg: 0.52, ombro: 0.02, membro: CORES.sol, luva: CORES.creme, pe: CORES.coral, face: { y: 0.36, z: 0.32, vao: 0.22, tam: 0.95, bochecha: "#ff9a3c" }, pernas: [-0.06, 0.26], meio: 0.42 };
  },
  cupom() {
    const g = new THREE.Group(), s = new THREE.Shape(), l = 1.15, h = 0.72, c = 0.2, n = 0.19;
    s.moveTo(-l + c, -h); s.lineTo(l - c, -h); s.quadraticCurveTo(l, -h, l, -h + c); s.lineTo(l, -n); s.absarc(l, 0, n, -Math.PI / 2, Math.PI / 2, true); s.lineTo(l, h - c); s.quadraticCurveTo(l, h, l - c, h);
    s.lineTo(-l + c, h); s.quadraticCurveTo(-l, h, -l, h - c); s.lineTo(-l, n); s.absarc(-l, 0, n, Math.PI / 2, -Math.PI / 2, true); s.lineTo(-l, -h + c); s.quadraticCurveTo(-l, -h, -l + c, -h);
    g.add(malha(extrudar(s, 0.46, 0.1), massa(CORES.menta)));
    const claro = massa("#c9ffe6");
    for (const x of [-0.72, 0.72]) for (let i = 0; i < 5; i++) { const t = malha(new THREE.CapsuleGeometry(0.03, 0.1, 6, 12), claro, x, -0.48 + i * 0.24, 0.225); t.castShadow = false; g.add(t); }
    return { g, base: 0.72, larg: 1.02, ombro: -0.34, membro: CORES.menta, luva: CORES.creme, pe: CORES.lilas, face: { y: 0.12, z: 0.24, vao: 0.27, tam: 1.05, bochecha: "#ffb3a6" } };
  },
  presente() {
    const g = new THREE.Group(), fita = massa(CORES.sol);
    g.add(malha(new RoundedBoxGeometry(1.62, 1.4, 1.4, 8, 0.2), massa(CORES.lilas)), malha(new RoundedBoxGeometry(1.84, 0.42, 1.6, 8, 0.15), massa("#b59dff"), 0, 0.72, 0), malha(new RoundedBoxGeometry(0.34, 0.46, 1.65, 6, 0.08), fita, 0, 0.72, 0));
    for (const s of [-1, 1]) { const laco = malha(new THREE.TorusGeometry(0.24, 0.095, 18, 40), fita, s * 0.3, 1.14, 0); laco.rotation.z = s * 0.5; laco.scale.set(1.25, 0.8, 1.3); g.add(laco); }
    g.add(bola(0.15, fita, 0, 1.03, 0));
    return { g, base: 0.7, larg: 0.8, ombro: -0.12, membro: CORES.lilas, luva: CORES.creme, pe: CORES.sol, face: { y: 0.06, z: 0.71, vao: 0.3, tam: 1.05, bochecha: "#ff9ed0" } };
  },
  relogio() {
    const g = new THREE.Group(), c = new THREE.Shape(); c.absarc(0, 0, 0.98, 0, Math.PI * 2);
    const d = new THREE.Shape(); d.absarc(0, 0, 0.8, 0, Math.PI * 2);
    g.add(malha(extrudar(c, 0.74, 0.16), massa(CORES.azul)), malha(extrudar(d, 0.12, 0.04), massa(CORES.creme), 0, 0, 0.36));
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, t = malha(new THREE.CapsuleGeometry(0.022, i % 3 ? 0.04 : 0.09, 6, 10), massa(CORES.azul), Math.sin(a) * 0.68, Math.cos(a) * 0.68, 0.425); t.rotation.z = -a; t.castShadow = false; g.add(t); }
    const sino = massa(CORES.sol), haste = massa(CORES.azul);
    for (const s of [-1, 1]) { const b = malha(new THREE.SphereGeometry(0.34, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2), sino, s * 0.56, 0.95, 0); b.rotation.z = -s * 0.52; g.add(b, bola(0.34, haste, s * 0.55, 0.93, 0, 0.95, 0.12, 0.95)); g.children.at(-1).rotation.z = -s * 0.52; }
    g.add(malha(new THREE.CapsuleGeometry(0.04, 0.26, 8, 14), haste, 0, 1.12, 0), bola(0.1, massa(CORES.coral), 0, 1.33, 0));
    return { g, base: 0.94, larg: 0.92, ombro: -0.1, membro: CORES.azul, luva: CORES.creme, pe: CORES.coral, face: { y: 0.1, z: 0.44, vao: 0.27, tam: 1.05 } };
  },
  escudo() {
    const g = new THREE.Group(), forma = (e) => { const s = new THREE.Shape(); s.moveTo(0, 1.08 * e); s.quadraticCurveTo(0.45 * e, 0.92 * e, 0.8 * e, 0.88 * e); s.quadraticCurveTo(0.98 * e, 0.86 * e, 0.98 * e, 0.66 * e); s.bezierCurveTo(1.02 * e, -0.3 * e, 0.6 * e, -0.95 * e, 0, -1.24 * e); s.bezierCurveTo(-0.6 * e, -0.95 * e, -1.02 * e, -0.3 * e, -0.98 * e, 0.66 * e); s.quadraticCurveTo(-0.98 * e, 0.86 * e, -0.8 * e, 0.88 * e); s.quadraticCurveTo(-0.45 * e, 0.92 * e, 0, 1.08 * e); return s; };
    g.add(malha(extrudar(forma(1), 0.56, 0.14), massa(CORES.coral)), malha(extrudar(forma(0.78), 0.12, 0.04), massa(CORES.creme), 0, 0, 0.26));
    return { g, base: 1.08, larg: 0.9, ombro: -0.05, membro: CORES.coral, luva: CORES.creme, pe: CORES.azul, face: { y: 0.22, z: 0.34, tam: 1.1 } };
  },
};

// opcoes: bracos [esquerdo, direito] em radianos (0 = para baixo, 2.4 = para cima), olhos, boca
export function criar(tipo, { bracos = [0, 0], olhos, boca } = {}) {
  const m = moldes[tipo](), raiz = new THREE.Group(), corpo = new THREE.Group(), perna = 0.36 + (m.pernaExtra || 0);
  const pele = massa(m.membro), luva = massa(m.luva), pe = massa(m.pe), pernas = m.pernas || [-0.38, 0.38];
  corpo.position.y = perna;
  m.g.position.set(m.meio || 0, m.base, 0);
  const f = rosto({ ...m.face, ...(olhos && { olhos }), ...(boca && { boca }) });
  m.g.add(f.g);
  const b = [-1, 1].map((s) => { const g = braco(s, pele, luva, 0.95); g.position.set(s * m.larg, m.ombro, 0.05); m.g.add(g); return g; });
  corpo.add(m.g);
  for (const px of pernas) raiz.add(malha(new THREE.CapsuleGeometry(0.1, perna, 8, 18), pele, px, perna * 0.6, 0), bola(0.2, pe, px, 0.12, 0.09, 0.95, 0.66, 1.35));
  raiz.add(corpo);
  const p = { tipo, raiz, corpo, molde: m.g, olhos: f.par, bracos: b, braco(e, d) { b[0].rotation.z = -e; b[1].rotation.z = d; } };
  p.braco(...bracos);
  return p;
}

// Preço impresso na etiqueta.
export function rotular(p) {
  const tela = document.createElement("canvas"); tela.width = 1024; tela.height = 620;
  const x = tela.getContext("2d"), tex = new THREE.CanvasTexture(tela);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.114), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7 }));
  plano.position.set(0, -0.62, 0.256);
  p.molde.add(plano);
  let antes = "";
  return (preco, legenda) => {
    if (antes === preco + legenda) return;
    antes = preco + legenda;
    x.clearRect(0, 0, 1024, 620);
    x.fillStyle = CORES.tinta; x.textBaseline = "alphabetic"; x.letterSpacing = "-14px";
    let corpo = 400; x.font = `700 ${corpo}px Poppins`;
    const cabe = 880 / (x.measureText(preco).width + 130); if (cabe < 1) corpo *= cabe;
    x.font = `700 ${corpo * 0.32}px Poppins`; x.letterSpacing = "-4px"; const cifrao = x.measureText("R$").width + 14;
    x.font = `700 ${corpo}px Poppins`; x.letterSpacing = `${-corpo * 0.045}px`; const larg = x.measureText(preco).width;
    const ini = (1024 - cifrao - larg) / 2, base = 372;
    x.fillText(preco, ini + cifrao, base);
    x.font = `700 ${corpo * 0.32}px Poppins`; x.letterSpacing = "-4px"; x.fillText("R$", ini, base - corpo * 0.46);
    x.font = "600 86px Poppins"; x.letterSpacing = "-2px"; const w = x.measureText(legenda).width + 96;
    x.fillStyle = CORES.coral; x.beginPath(); x.roundRect(512 - w / 2, 436, w, 132, 66); x.fill();
    x.fillStyle = "#fff"; x.textAlign = "center"; x.fillText(legenda, 511, 532); x.textAlign = "left";
    tex.needsUpdate = true;
  };
}
