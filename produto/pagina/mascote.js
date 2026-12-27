// Mascote da capa: a etiqueta com o preço de agora. Olha para o cursor e pula ao toque.
// Lê window.mascote = { preco, legenda } e o evento "mascote-pula".
import * as THREE from "three";
import { criar, rotular, iluminar } from "./personagens.js";

const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const caixa = document.getElementById("mascote"), tela = caixa.querySelector("canvas");
const R = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
R.toneMapping = THREE.NeutralToneMapping;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 1, 80);
iluminar(cena, R); cena.environmentIntensity = 0.6;

const luz = new THREE.DirectionalLight("#fff4e8", 2.6); luz.position.set(1.8, 9, 5); luz.castShadow = true;
luz.shadow.mapSize.set(1024, 1024); Object.assign(luz.shadow.camera, { left: -4, right: 4, top: 6, bottom: -3 });
luz.shadow.radius = 9; luz.shadow.bias = -0.0006; luz.shadow.normalBias = 0.02;
const contra = new THREE.DirectionalLight("#ffb0d8", 1.1); contra.position.set(-5, 3, -3);
const chao = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.ShadowMaterial({ opacity: 0.16 }));
chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true;
cena.add(luz, contra, new THREE.HemisphereLight("#fff", "#ffd9cf", 0.5), chao);

const boneco = criar("etiqueta", { boca: "aberta" }), imprimir = rotular(boneco);
cena.add(boneco.raiz);

function medir() {
  const l = caixa.clientWidth, a = caixa.clientHeight, alt = 4.7, d = alt / 2 / Math.tan(Math.PI / 18);
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(l, a, false);
  cam.aspect = l / a; cam.position.set(0, 2.9, d); cam.lookAt(0, 2, 0); cam.updateProjectionMatrix();
}
const rato = new THREE.Vector2(), alvo = new THREE.Vector2();
addEventListener("pointermove", (e) => {
  const r = caixa.getBoundingClientRect();
  alvo.set((e.clientX - r.left - r.width / 2) / (innerWidth / 2), (e.clientY - r.top - r.height / 2) / (innerHeight / 2)).clampScalar(-1, 1);
}, { passive: true });

let T = 0, antes = performance.now(), pulo = 0.15, visivel = true;
const pular = () => { if (T - pulo > 0.8) pulo = T; };
caixa.addEventListener("click", pular); addEventListener("mascote-pula", pular);

function quadro(agora) {
  const dt = Math.min(0.05, (agora - antes) / 1000); antes = agora;
  if (!calmo) T += dt;
  const m = window.mascote || { preco: "", legenda: "" };
  imprimir(m.preco, m.legenda);
  rato.lerp(alvo, calmo ? 0 : 1 - Math.exp(-5 * dt));
  const u = T - pulo, sobe = !calmo && u > 0 && u < 0.7 ? Math.sin((u / 0.7) * Math.PI) : 0;
  const amassa = !calmo && u > 0.7 && u < 1.1 ? Math.sin(((u - 0.7) / 0.4) * Math.PI) * 0.12 : 0, ar = Math.sin(T * 2) * 0.014;
  const { raiz, corpo, molde, olhos } = boneco;
  raiz.position.y = sobe * 0.55;
  raiz.rotation.y = -0.14 + rato.x * 0.5 + (sobe && u < 0.7 ? (u / 0.7) * Math.PI * 2 : 0);
  corpo.scale.set(1 - ar * 0.6 + amassa * 0.6, 1 + ar - amassa, 1 - ar * 0.6 + amassa * 0.6);
  molde.rotation.set(rato.y * 0.14, 0, Math.sin(T * 1.2) * 0.03 - rato.x * 0.05);
  olhos.position.set(rato.x * 0.05, -rato.y * 0.04, 0);
  olhos.scale.y += ((T % 3.6 > 3.47 ? 0.12 : 1) - olhos.scale.y) * (calmo ? 1 : 0.45);
  boneco.braco(0.35 + Math.sin(T * 1.7) * 0.08 + sobe * 1.8, 2.15 + Math.sin(T * 5) * (T % 6 < 2.4 ? 0.24 : 0.04));
  R.render(cena, cam);
}

await Promise.all([document.fonts.load("700 40px Geist"), document.fonts.load("600 40px Geist")]);
medir();
new ResizeObserver(() => { medir(); quadro(performance.now()); }).observe(caixa);
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(caixa);
if (calmo) addEventListener("mascote-preco", () => quadro(performance.now()));
else R.setAnimationLoop((t) => { if (visivel) quadro(t); else antes = t; });
quadro(performance.now());
caixa.classList.add("tem3d");
