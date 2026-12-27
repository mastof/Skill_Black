// Cena da capa. Lê window.capa = { gasto: 0..1, virou, preco, legenda } e acompanha o prazo:
// manhã, pôr do sol e, depois da data, noite com o preço novo.
import * as THREE from "three";
import { criar, rotular, iluminar, massa } from "./personagens.js";

const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const caixa = document.getElementById("cenario"), tela = document.getElementById("cena");
const R = new THREE.WebGLRenderer({ canvas: tela, antialias: true });
R.toneMapping = THREE.NeutralToneMapping;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 140);
cena.background = new THREE.Color();
iluminar(cena, R);

// manhã, tarde, pôr do sol, noite
const cores = (...l) => l.map((c) => new THREE.Color(c));
const FASES = {
  ceu: cores("#a8dcff", "#ffcb8a", "#ff8063", "#1a1038"),
  perto: cores("#7ed0a0", "#e58d74", "#8b3f86", "#33226d"),
  meio: cores("#9ddcb0", "#f0a57a", "#b5487c", "#291a5a"),
  longe: cores("#bfe9cf", "#f8bb86", "#dd5f70", "#21154a"),
  nuvem: cores("#ffffff", "#fff0d8", "#ffc3a8", "#3a2a78"),
  sol: cores("#fff3b0", "#fff1b8", "#ffe07a", "#fff4d6"),
  luz: cores("#fff6e6", "#ffe9c8", "#ffc9a0", "#aab0ff"),
  forca: [2.6, 2.7, 2.6, 1.7], ambiente: [0.55, 0.52, 0.46, 0.34],
};
const cor = new THREE.Color();
const mistura = (l, f) => { const i = Math.min(2, Math.floor(f)), t = f - i; return l[i].isColor ? cor.copy(l[i]).lerp(l[i + 1], t) : l[i] + (l[i + 1] - l[i]) * t; };

const luz = new THREE.DirectionalLight("#fff", 2.6);
luz.position.set(4, 9, 8); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048);
Object.assign(luz.shadow.camera, { left: -9, right: 9, top: 9, bottom: -5, near: 1, far: 30 });
luz.shadow.radius = 6; luz.shadow.bias = -0.0006; luz.shadow.normalBias = 0.03;
const contra = new THREE.DirectionalLight("#ffb0d8", 1.2); contra.position.set(-6, 4, -4);
cena.add(luz, luz.target, contra, new THREE.HemisphereLight("#fff", "#d79bff", 0.45));

const mundo = new THREE.Group(); cena.add(mundo);
const terra = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
const mat = { perto: terra("#fff"), meio: terra("#fff"), longe: terra("#fff"), nuvem: massa("#fff", { roughness: 0.9, clearcoat: 0, emissive: "#fff", emissiveIntensity: 0.16 }) };
const morro = (m, x, y, z, rx, ry, rz) => { const g = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), m); g.position.set(x, y, z); g.scale.set(rx, ry, rz); g.receiveShadow = true; mundo.add(g); return g; };
const CHAO = [1.5, -4, 0, 26, 4, 11];
morro(mat.perto, ...CHAO);
morro(mat.meio, -9, -5, -17, 17, 7.4, 6); morro(mat.meio, 14, -5, -16, 15, 8.4, 6);
morro(mat.longe, 2, -5, -27, 24, 10.5, 6); morro(mat.longe, -20, -5, -28, 16, 12, 6);
const altura = (x, z) => CHAO[1] + CHAO[4] * Math.sqrt(Math.max(0, 1 - ((x - CHAO[0]) / CHAO[3]) ** 2 - (z / CHAO[5]) ** 2));

const nuvens = [[-7, 8.6, -19, 1.25], [3.4, 10.4, -23, 1.5], [12, 7.2, -18, 1.1], [-15, 11, -24, 1.4]].map(([x, y, z, e]) => {
  const g = new THREE.Group();
  for (const [a, b, r] of [[-1.15, 0, 0.62], [-0.35, 0.32, 0.86], [0.55, 0.18, 0.74], [1.25, -0.06, 0.5]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), mat.nuvem); s.position.set(a, b, 0); s.scale.z = 0.6; g.add(s); }
  g.position.set(x, y, z); g.scale.setScalar(e); g.userData.x = x; mundo.add(g); return g;
});
const matSol = new THREE.MeshBasicMaterial({ toneMapped: false }), astro = new THREE.Mesh(new THREE.SphereGeometry(2.1, 48, 32), matSol); mundo.add(astro);
const meiaLua = new THREE.Shape(); meiaLua.absarc(0, 0, 1.5, 0.75, 5.53, false); meiaLua.absarc(0.92, 0, 1.18, 4.9, 1.38, true);
const lua = new THREE.Mesh(new THREE.ShapeGeometry(meiaLua, 48), new THREE.MeshBasicMaterial({ color: "#ffe9b0", toneMapped: false, transparent: true })); lua.rotation.z = 0.5; mundo.add(lua);
const pontos = new Float32Array(260 * 3); let semente = 7; const acaso = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 260; i++) pontos.set([(acaso() - 0.5) * 64, 1 + acaso() * 24, -34], i * 3);
const matEstrela = new THREE.PointsMaterial({ color: "#fff2d0", size: 0.16, transparent: true, opacity: 0, toneMapped: false });
const estrelas = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pontos, 3)), matEstrela); mundo.add(estrelas);

// x, z, escala, giro, balanço dos braços
const turma = {
  raio: { x: -2.6, z: -0.5, e: 0.92, ry: 0.32, b: [0.3, 2.1], fica: true },
  cupom: { x: -1.95, z: 2, e: 0.78, ry: 0.25, b: [1.9, 0.4] },
  etiqueta: { x: 0, z: 0, e: 1.36, ry: 0, b: [0.35, 0.35], fica: true },
  presente: { x: 1.95, z: 1.75, e: 0.86, ry: -0.32, b: [0.4, 2] },
  relogio: { x: 2.75, z: -0.7, e: 1.02, ry: -0.3, b: [0.3, 0.9], fica: true },
};
const grupo = new THREE.Group(); mundo.add(grupo);
let imprimir;
for (const [tipo, c] of Object.entries(turma)) {
  const p = (c.p = criar(tipo, { boca: tipo === "relogio" ? "sorriso" : "aberta" }));
  c.pulo = -9; c.some = 0; c.fase = Object.keys(turma).indexOf(tipo) * 1.3;
  p.raiz.traverse((o) => { o.userData.tipo = tipo; });
  grupo.add(p.raiz);
  if (tipo === "etiqueta") imprimir = rotular(p);
}

let L, A, visivel = true, desloc = 0;
function medir() {
  L = caixa.clientWidth; A = caixa.clientHeight;
  const a = L / A, retrato = a < 1, alt = retrato ? Math.max(9.2, 6.6 / a) : 8.1, larg = alt * a;
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.setSize(L, A, false);
  const e = Math.min(1, (retrato ? larg : larg * 0.52) / 6.6);
  grupo.scale.setScalar(e);
  desloc = retrato ? 0 : larg * 0.225;
  const cy = alt / 2 - (retrato ? 1.35 : 1.5), d = alt / 2 / Math.tan(Math.PI / 15);
  cam.aspect = a; cam.position.set(0, cy + 1.6, d); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
}
const rato = new THREE.Vector2(0, 0), alvo = new THREE.Vector2(0, 0);
addEventListener("pointermove", (e) => { const r = caixa.getBoundingClientRect(); alvo.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * -2 + 1).clampScalar(-1.2, 1.2); }, { passive: true });
const mira = new THREE.Raycaster(), toque = new THREE.Vector2();
caixa.addEventListener("click", (e) => {
  if (e.target.closest("a, button")) return;
  const r = caixa.getBoundingClientRect(); toque.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * -2 + 1);
  mira.setFromCamera(toque, cam);
  const t = mira.intersectObject(grupo, true)[0]?.object.userData.tipo;
  if (t) turma[t].pulo = relogio;
});

let relogio = 0, antes = performance.now(), fase = null, giro = 0, giroAlvo = 0, virouAntes = null, rotulo = null, luaV = 0;
function quadro(agora) {
  const dt = Math.min(0.05, (agora - antes) / 1000), s = window.capa; antes = agora;
  if (!s) return;
  if (!calmo) relogio += dt;
  const T = relogio, k = (v) => (calmo ? 1 : 1 - Math.exp(-v * dt));
  const quer = s.virou ? 3 : s.gasto * 2; fase = fase === null ? quer : fase + (quer - fase) * k(6);
  if (virouAntes === null) virouAntes = s.virou;
  if (s.virou !== virouAntes) { virouAntes = s.virou; giroAlvo += Math.PI * 2; turma.etiqueta.pulo = T; }
  giro += (giroAlvo - giro) * k(5);
  if (giroAlvo - giro < Math.PI || calmo) rotulo = [s.preco, s.legenda];
  rotulo ??= [s.preco, s.legenda]; imprimir(...rotulo);

  cena.background.copy(mistura(FASES.ceu, fase));
  for (const m of ["perto", "meio", "longe", "nuvem"]) mat[m].color.copy(mistura(FASES[m], fase));
  matSol.color.copy(mistura(FASES.sol, fase)); luz.color.copy(mistura(FASES.luz, fase)); luz.intensity = mistura(FASES.forca, fase); cena.environmentIntensity = mistura(FASES.ambiente, fase);
  const noite = Math.max(0, fase - 2); luaV += (noite - luaV) * k(4);
  contra.color.set("#ffb0d8").lerp(cor.set("#ff7f5c"), noite);
  // o sol desce atrás dos morros conforme o prazo corre
  const p = Math.min(fase / 2, 1), aberto = cam.aspect < 1 ? 0.42 : 1;
  astro.position.set((-1 + p * 13) * aberto, 11.6 - p * p * 6.6 - noite * 9, -30);
  lua.position.set(8.6 * aberto, 4 + luaV * 7, -29); lua.material.opacity = luaV; matEstrela.opacity = luaV * 0.9;
  nuvens.forEach((n, i) => { n.position.x = n.userData.x + Math.sin(T * 0.07 + i) * 1.4; });

  rato.lerp(alvo, k(4));
  grupo.position.x = desloc;
  const pressa = !s.virou && s.gasto > 0.86;
  for (const [tipo, c] of Object.entries(turma)) {
    const { p: b } = c;
    c.some += ((s.virou && !c.fica ? 1 : 0) - c.some) * k(5);
    const u = T - c.pulo, sobe = u < 0.7 ? Math.sin((u / 0.7) * Math.PI) : 0, amassa = u > 0.7 && u < 1.1 ? Math.sin(((u - 0.7) / 0.4) * Math.PI) * 0.12 : 0;
    const respira = Math.sin(T * 2 + c.fase) * 0.016, agito = pressa ? Math.sin(T * 38 + c.fase) * (tipo === "relogio" ? 0.05 : 0.008) : 0;
    b.raiz.visible = c.some < 0.98;
    b.raiz.position.set(c.x + c.some * Math.sign(c.x) * 2.5, altura((c.x + desloc) * 1, c.z) + sobe * 0.75 + (pressa ? Math.abs(Math.sin(T * 7 + c.fase)) * 0.09 : 0), c.z);
    b.raiz.scale.setScalar(c.e * (1 - c.some));
    b.raiz.rotation.set(0, c.ry + (tipo === "etiqueta" ? giro : u < 0.7 ? (u / 0.7) * Math.PI * 2 : 0), agito);
    b.corpo.scale.set(1 - respira * 0.6 + amassa * 0.6, 1 + respira - amassa, 1 - respira * 0.6 + amassa * 0.6);
    b.molde.rotation.set(-rato.y * 0.07, rato.x * 0.22, Math.sin(T * 1.3 + c.fase) * 0.025);
    b.olhos.position.set(rato.x * 0.035, rato.y * 0.03, 0);
    const pisca = (T + c.fase * 1.7) % 3.8 < 0.13, dorme = s.virou && tipo !== "etiqueta";
    b.olhos.scale.y += ((dorme || pisca ? 0.12 : 1) - b.olhos.scale.y) * (calmo ? 1 : 0.45);
    const abana = (v) => v + (v > 1.2 ? Math.sin(T * 6 + c.fase) * 0.22 : Math.sin(T * 1.8 + c.fase) * 0.07);
    const alegre = tipo === "etiqueta" && s.virou ? 2.2 : 0, ombro = dorme ? [0.05, 0.05] : c.b;
    b.braco(abana(Math.max(ombro[0], alegre, sobe * 2.4)), abana(Math.max(ombro[1], alegre, sobe * 2.4)));
  }
  R.render(cena, cam);
}

await Promise.all([document.fonts.load("700 40px Poppins"), document.fonts.load("600 40px Poppins")]);
medir();
new ResizeObserver(() => { medir(); quadro(performance.now()); }).observe(caixa);
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(caixa);
if (calmo) { addEventListener("capa", () => quadro(performance.now())); quadro(performance.now()); }
else R.setAnimationLoop((t) => { if (visivel) quadro(t); else antes = t; });
quadro(performance.now());
caixa.classList.add("tem3d");
