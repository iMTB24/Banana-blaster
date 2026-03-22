import * as THREE from "./vendor/three.module.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";

const scoreEl = document.getElementById("score");
const missEl = document.getElementById("miss");
const timeEl = document.getElementById("time");
const startBtn = document.getElementById("start");
const resetBtn = document.getElementById("reset");
const hintEl = document.getElementById("hint");
const menuEl = document.getElementById("menu");
const menuStartBtn = document.getElementById("menuStart");
const playerNameEl = document.getElementById("playerName");
const leaderboardListEl = document.getElementById("leaderboardList");
const bestScoreEl = document.getElementById("bestScore");
const gamesPlayedEl = document.getElementById("gamesPlayed");
const lastScoreEl = document.getElementById("lastScore");
const hudEl = document.getElementById("hud");
const hudBestScoreEl = document.getElementById("hudBestScore");
const hitStreakEl = document.getElementById("hitStreak");
const initialClickEl = document.getElementById("initialClick");
const tutorialOverlayEl = document.getElementById("tutorialOverlay");
const tutorialTitleEl = document.getElementById("tutorialTitle");
const tutorialTextEl = document.getElementById("tutorialText");
const tutorialNextEl = document.getElementById("tutorialNext");
const tutorialSkipEl = document.getElementById("tutorialSkip");
const tutorialStepEls = Array.from(document.querySelectorAll("[data-step-indicator]"));
const settingsEl = document.getElementById("settings");
const settingsBtnEl = document.getElementById("settingsBtn");
const closeSettingsEl = document.getElementById("closeSettings");
const darkModeToggleEl = document.getElementById("darkModeToggle");
const sensitivitySliderEl = document.getElementById("sensitivitySlider");
const sensitivityValueEl = document.getElementById("sensitivityValue");
const converterGameEl = document.getElementById("converterGame");
const converterSensitivityEl = document.getElementById("converterSensitivity");
const convertSensitivityBtnEl = document.getElementById("convertSensitivityBtn");
const converterHintEl = document.getElementById("converterHint");
const speedSliderEl = document.getElementById("speedSlider");
const speedValueEl = document.getElementById("speedValue");

let score = 0;
let misses = 0;
let timeLeft = 30;
let running = false;
let inMenu = true;
let waitingForClick = false;
let playerName = "Speler";
let hitStreak = 0;
let tutorialStep = 0;

// Settings
let darkMode = true;
let sensitivity = 1;
let targetSpeedMultiplier = 1;

let timerId = null;
let targetLifeId = null;

const BANANA_YAW_REFERENCE = 0.022;
const SENSITIVITY_PRESETS = {
  cs2: {
    label: "CS2 / CS:GO",
    yaw: 0.022,
    placeholder: "Bijv. 1.20"
  },
  valorant: {
    label: "VALORANT",
    yaw: 0.07,
    placeholder: "Bijv. 0.35"
  },
  apex: {
    label: "Apex Legends",
    yaw: 0.022,
    placeholder: "Bijv. 1.80"
  },
  ow2: {
    label: "Overwatch 2",
    yaw: 0.0066,
    placeholder: "Bijv. 5.00"
  },
  fortnite: {
    label: "Fortnite",
    yaw: 0.005555,
    placeholder: "Bijv. 8 of 0.08"
  }
};

// Leaderboard system
const STORAGE_KEY = "bananaBlasterScores";
const STATS_KEY = "bananaBlasterStats";
const TUTORIAL_KEY = "bananaBlasterTutorialSeen";

const TUTORIAL_STEPS = [
  {
    title: "Welkom in het oerwoud",
    text: "Je speelt een korte jungle aim challenge. Voer je naam in, check eventueel je sensitivity en start daarna direct vanuit het menu."
  },
  {
    title: "Zo begin je",
    text: "Na Start Spel klik je nog een keer in het scherm om je muis te locken. Daarna richt je met je muis en schiet je met een klik."
  },
  {
    title: "Pak snelle scores",
    text: "Apen verdwijnen snel. Hoe sneller je raakt, hoe beter je ritme. Gebruik Reset als je opnieuw wilt beginnen of Escape om uit pointer lock te gaan."
  }
];

function getStats() {
  const data = localStorage.getItem(STATS_KEY);
  return data ? JSON.parse(data) : { bestScore: 0, gamesPlayed: 0, lastScore: null };
}

function saveStats(stats) {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

function updateMetaUI() {
  const stats = getStats();
  bestScoreEl.textContent = stats.bestScore ?? 0;
  gamesPlayedEl.textContent = stats.gamesPlayed ?? 0;
  lastScoreEl.textContent = stats.lastScore ?? "-";
  hudBestScoreEl.textContent = stats.bestScore ?? 0;
  hitStreakEl.textContent = hitStreak;
}

function completeTutorial() {
  localStorage.setItem(TUTORIAL_KEY, "true");
  tutorialOverlayEl.classList.add("hidden");
}

function renderTutorialStep() {
  const step = TUTORIAL_STEPS[tutorialStep];
  tutorialTitleEl.textContent = step.title;
  tutorialTextEl.textContent = step.text;
  tutorialNextEl.textContent = tutorialStep === TUTORIAL_STEPS.length - 1 ? "Afronden" : "Volgende";
  tutorialStepEls.forEach((el, index) => {
    el.classList.toggle("active", index <= tutorialStep);
  });
}

function openTutorial(reset = false) {
  if (reset) tutorialStep = 0;
  renderTutorialStep();
  tutorialOverlayEl.classList.remove("hidden");
}

function getLeaderboard() {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

function saveScore(name, scoreValue) {
  const leaderboard = getLeaderboard();
  leaderboard.push({ name: name || "Anoniem", score: scoreValue });
  leaderboard.sort((a, b) => b.score - a.score);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(leaderboard.slice(0, 10))); // Top 10

  const stats = getStats();
  stats.gamesPlayed = (stats.gamesPlayed || 0) + 1;
  stats.lastScore = scoreValue;
  stats.bestScore = Math.max(stats.bestScore || 0, scoreValue);
  saveStats(stats);

  updateLeaderboardDisplay();
  updateMetaUI();
}

function updateLeaderboardDisplay() {
  const leaderboard = getLeaderboard();
  if (leaderboard.length === 0) {
    leaderboardListEl.innerHTML = "<li>Geen scores nog</li>";
    return;
  }
  
  leaderboardListEl.innerHTML = leaderboard
    .map((entry, i) => `<li><strong>${entry.name}</strong>: ${entry.score}</li>`)
    .join("");
}

// Laad leaderboard bij startup
updateLeaderboardDisplay();
updateMetaUI();

// Settings management
function openSettings() {
  tutorialOverlayEl.classList.add("hidden");
  settingsEl.classList.remove("hidden");
}

function closeSettings() {
  settingsEl.classList.add("hidden");
}

function updateSensitivityUI() {
  sensitivitySliderEl.value = sensitivity;
  sensitivityValueEl.textContent = sensitivity.toFixed(2) + "x";
}

function updateConverterPlaceholder() {
  const preset = SENSITIVITY_PRESETS[converterGameEl.value];
  if (!preset) return;
  converterSensitivityEl.placeholder = preset.placeholder;
}

function convertSensitivityFromPreset() {
  const preset = SENSITIVITY_PRESETS[converterGameEl.value];
  const rawValue = parseFloat(converterSensitivityEl.value);

  if (!preset || Number.isNaN(rawValue) || rawValue <= 0) {
    converterHintEl.textContent = "Vul een geldige sensitivity in om te converteren.";
    return;
  }

  let sourceSensitivity = rawValue;
  if (converterGameEl.value === "fortnite" && rawValue > 1) {
    sourceSensitivity = rawValue / 100;
  }

  const converted = (sourceSensitivity * preset.yaw) / BANANA_YAW_REFERENCE;
  const clamped = THREE.MathUtils.clamp(converted, 0.1, 5);

  sensitivity = clamped;
  updateSensitivityUI();
  localStorage.setItem("sensitivity", sensitivity);
  localStorage.setItem("converterGame", converterGameEl.value);
  localStorage.setItem("converterSensitivity", converterSensitivityEl.value);

  const suffix = clamped !== converted ? " (begrensd voor deze slider)" : "";
  converterHintEl.textContent = `${preset.label} ${rawValue} => Banana Blaster ${clamped.toFixed(2)}x${suffix}`;
}

const camera = new THREE.PerspectiveCamera(
  78,
  window.innerWidth / window.innerHeight,
  0.1,
  300
);
camera.position.set(0, 1.6, 6);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7bc6ff);
scene.fog = new THREE.Fog(0x8ed0ff, 16, 34);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.domElement.style.position = "fixed";
renderer.domElement.style.inset = "0";
renderer.domElement.style.zIndex = "0";
renderer.domElement.style.pointerEvents = "none";
document.body.appendChild(renderer.domElement);

const light = new THREE.DirectionalLight(0xfff0c2, 1.45);
light.position.set(6, 12, 5);
scene.add(light);
scene.add(new THREE.AmbientLight(0xdff7cf, 0.95));

const jungleLight = new THREE.PointLight(0x7ed957, 0.5);
jungleLight.position.set(0, 6, -12);
scene.add(jungleLight);

const sun = new THREE.Mesh(
  new THREE.CircleGeometry(2.4, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.95 })
);
sun.position.set(9, 14, -26);
scene.add(sun);

const sunGlow = new THREE.Mesh(
  new THREE.CircleGeometry(4.6, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff6cf, transparent: true, opacity: 0.28 })
);
sunGlow.position.set(9, 14, -26.2);
scene.add(sunGlow);

const floorGeo = new THREE.PlaneGeometry(80, 80, 48, 48);
const floorMat = new THREE.MeshStandardMaterial({ color: 0x4f973f, roughness: 1.0 });
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;

const floorPositions = floorGeo.attributes.position;
for (let i = 0; i < floorPositions.count; i++) {
  const x = floorPositions.getX(i);
  const z = floorPositions.getY(i);
  const waveA = Math.sin(x * 0.18) * 0.18;
  const waveB = Math.cos(z * 0.22) * 0.14;
  const mound = Math.exp(-((x * x) / 180 + ((z + 12) * (z + 12)) / 120)) * 0.45;
  floorPositions.setZ(i, waveA + waveB + mound);
}
floorGeo.computeVertexNormals();
scene.add(floor);

const clearing = new THREE.Mesh(
  new THREE.CircleGeometry(8.5, 32),
  new THREE.MeshStandardMaterial({ color: 0x6eb85a, roughness: 1 })
);
clearing.rotation.x = -Math.PI / 2;
clearing.position.set(0, 0.18, -12.5);
scene.add(clearing);

const skyCanopy = new THREE.Mesh(
  new THREE.SphereGeometry(55, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0x79c9ff, side: THREE.BackSide })
);
skyCanopy.position.set(0, 22, -8);
scene.add(skyCanopy);

function addHill(x, y, z, sx, sy, sz, color) {
  const hill = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 16),
    new THREE.MeshStandardMaterial({ color, roughness: 1 })
  );
  hill.scale.set(sx, sy, sz);
  hill.position.set(x, y, z);
  scene.add(hill);
}

addHill(-12, 4.2, -29, 13, 5.5, 4, 0x74a95f);
addHill(8, 3.8, -27, 11, 4.6, 4, 0x669d58);
addHill(0, 3.2, -24, 9, 3.8, 3.4, 0x82b76a);

function addLeafCluster(x, y, z, scale = 1, color = 0x3e8738, trunkBoost = 1) {
  const cluster = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color, roughness: 1.0 });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 4.4 * scale * trunkBoost, 7),
    new THREE.MeshStandardMaterial({ color: 0x7a532d, roughness: 1 })
  );
  trunk.position.set(0, (-2.2 * scale * trunkBoost) + (0.15 * scale), 0);
  cluster.add(trunk);

  [
    [-1.5, 0.1, 0, 1.3],
    [-0.4, 0.55, 0.2, 1.15],
    [0.7, 0.2, -0.1, 1.2],
    [1.7, 0.35, 0.1, 1.05],
    [0.2, -0.3, 0.15, 1.1]
  ].forEach(([cx, cy, cz, s]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 10), material);
    puff.position.set(cx * scale, cy * scale, cz * scale);
    puff.scale.set(1.8 * s * scale, 1.0 * s * scale, 1.2 * s * scale);
    cluster.add(puff);
  });

  cluster.position.set(x, y, z);
  scene.add(cluster);
}

[
  [-16, 8.8, -23, 2.5, 0x316e2e, 1],
  [-8, 7.8, -22, 2.1, 0x387a33, 1],
  [0, 8.1, -24, 2.8, 0x2f6f2d, 1.7],
  [8, 7.6, -22, 2.1, 0x3b8036, 1],
  [16, 8.9, -23, 2.4, 0x316e2e, 1],
  [-11, 6.2, -17, 1.7, 0x4a9640, 1],
  [10, 6.0, -17, 1.8, 0x4a9640, 1]
].forEach(([x, y, z, scale, color, trunkBoost]) => addLeafCluster(x, y, z, scale, color, trunkBoost));

function addBananaBunch(x, y, z, scale = 1) {
  const bunch = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04 * scale, 0.05 * scale, 0.4 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x6e5a1f, roughness: 1 })
  );
  stem.position.y = 0.28 * scale;
  bunch.add(stem);

  const bananaMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2d43c,
    roughness: 0.72,
    metalness: 0.02
  });

  [
    [-0.16, -0.02, 0.05, 0.8],
    [0, -0.08, 0, 0.95],
    [0.16, -0.02, -0.04, 0.78]
  ].forEach(([bx, by, bz, rz]) => {
    const banana = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.07 * scale, 0.28 * scale, 5, 10),
      bananaMaterial
    );
    banana.position.set(bx * scale, by * scale, bz * scale);
    banana.rotation.set(0.2, 0.1, rz);
    bunch.add(banana);
  });

  bunch.position.set(x, y, z);
  scene.add(bunch);
}

function addCloud(x, y, z, scale = 1) {
  const cloud = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color: 0xf4fdff });
  [
    [-0.9, 0, 0, 1.2],
    [0, 0.2, 0.1, 1.4],
    [1, 0, 0, 1.05],
    [0.35, -0.15, 0.2, 0.95]
  ].forEach(([cx, cy, cz, s]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 10), material);
    puff.position.set(cx * scale, cy * scale, cz * scale);
    puff.scale.set(1.2 * s * scale, 0.85 * s * scale, s * scale);
    cloud.add(puff);
  });
  cloud.position.set(x, y, z);
  scene.add(cloud);
}

addCloud(-10, 16, -22, 1.4);
addCloud(7, 14, -20, 1.1);
addCloud(0, 18, -28, 1.7);

function addJungleTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 5.9 * scale, 7),
    new THREE.MeshStandardMaterial({ color: 0x76512b, roughness: 1 })
  );
  trunk.position.y = 2.75 * scale;
  tree.add(trunk);

  const leafMaterial = new THREE.MeshStandardMaterial({
    color: 0x2e9c3b,
    roughness: 0.95
  });

  const leaf1 = new THREE.Mesh(new THREE.SphereGeometry(1.55 * scale, 10, 10), leafMaterial);
  leaf1.scale.set(1.55, 0.78, 1.2);
  leaf1.position.set(0, 5.9 * scale, 0);
  tree.add(leaf1);

  const leaf2 = new THREE.Mesh(new THREE.SphereGeometry(1.2 * scale, 10, 10), leafMaterial);
  leaf2.position.set(-1.05 * scale, 5.25 * scale, 0.55 * scale);
  tree.add(leaf2);

  const leaf3 = new THREE.Mesh(new THREE.SphereGeometry(1.25 * scale, 10, 10), leafMaterial);
  leaf3.position.set(1.05 * scale, 5.2 * scale, -0.45 * scale);
  tree.add(leaf3);

  const leaf4 = new THREE.Mesh(new THREE.SphereGeometry(1.05 * scale, 10, 10), leafMaterial);
  leaf4.position.set(0.1 * scale, 4.9 * scale, 0.9 * scale);
  tree.add(leaf4);

  tree.position.set(x, 0, z);
  scene.add(tree);
}

[
  [-13.5, -9, 0.95],
  [-12, -14, 1.1],
  [-14.5, -19, 1.35],
  [-9.8, -22, 1.55],
  [13, -10, 1.05],
  [11.5, -15, 1.2],
  [14.2, -19, 1.42],
  [9.5, -23, 1.58],
  [-16.5, -25, 1.8],
  [16.5, -25, 1.8]
].forEach(([x, z, scale]) => addJungleTree(x, z, scale));

[
  [-7.8, -5.5, 1.35],
  [7.8, -5.5, 1.35],
  [-9.2, -1.5, 1.55],
  [9.2, -1.5, 1.55],
  [-11.5, 3, 1.8],
  [11.5, 3, 1.8]
].forEach(([x, z, scale]) => addJungleTree(x, z, scale));

[
  [-13.4, 5.3, -9.2, 0.75],
  [13.2, 5.1, -10, 0.72],
  [0.2, 6.4, -20.5, 0.95],
  [-10.5, 4.4, -17.2, 0.65],
  [10.1, 4.6, -17, 0.68]
].forEach(([x, y, z, scale]) => addBananaBunch(x, y, z, scale));

const bushMaterial = new THREE.MeshStandardMaterial({ color: 0x2b7a30, roughness: 1 });
[
  [-12.5, 0.5, -8.5],
  [-9.5, 0.55, -12],
  [-13, 0.65, -16],
  [12.5, 0.5, -8.5],
  [9.8, 0.55, -12],
  [13.5, 0.65, -16]
].forEach(([x, y, z]) => {
  const bush = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), bushMaterial);
  bush.scale.set(1.5, 0.8, 1.2);
  bush.position.set(x, y, z);
  scene.add(bush);
});

const fernMaterial = new THREE.MeshStandardMaterial({ color: 0x4fb74a, roughness: 1 });
[
  [-11.5, 0.2, -10],
  [-10.5, 0.2, -18],
  [11.5, 0.2, -10],
  [10.2, 0.2, -18],
  [-15, 0.2, -14],
  [15, 0.2, -14]
].forEach(([x, y, z]) => {
  const fern = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.5, 6), fernMaterial);
  fern.scale.set(1.2, 1, 0.5);
  fern.position.set(x, y + 0.75, z);
  scene.add(fern);
});

const broadLeafMaterial = new THREE.MeshStandardMaterial({ color: 0x66bf53, roughness: 1 });
[
  [-12.8, 0.55, -6.5, -0.45],
  [-10.7, 0.45, -7.2, 0.35],
  [12.8, 0.55, -6.5, 0.45],
  [10.7, 0.45, -7.2, -0.35]
].forEach(([x, y, z, rz]) => {
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.1), broadLeafMaterial);
  leaf.position.set(x, y, z);
  leaf.rotation.set(-1.12, 0, rz);
  scene.add(leaf);
});

const vineMaterial = new THREE.MeshStandardMaterial({ color: 0x2f7d35, roughness: 1 });
[
  [-13, 7, -14],
  [-10, 8, -20],
  [13, 7.5, -14],
  [10, 8, -20]
].forEach(([x, y, z]) => {
  const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 6), vineMaterial);
  vine.position.set(x, y, z);
  vine.rotation.z = 0.18;
  scene.add(vine);
});

const jungleDustGeo = new THREE.BufferGeometry();
const jungleDustCount = 90;
const jungleDustPositions = new Float32Array(jungleDustCount * 3);
const jungleDustDrift = [];

for (let i = 0; i < jungleDustCount; i++) {
  jungleDustPositions[i * 3] = THREE.MathUtils.randFloatSpread(18);
  jungleDustPositions[i * 3 + 1] = THREE.MathUtils.randFloat(1.2, 10);
  jungleDustPositions[i * 3 + 2] = THREE.MathUtils.randFloat(-20, -6);
  jungleDustDrift.push(THREE.MathUtils.randFloat(0.1, 0.45));
}

jungleDustGeo.setAttribute("position", new THREE.BufferAttribute(jungleDustPositions, 3));
const jungleDust = new THREE.Points(
  jungleDustGeo,
  new THREE.PointsMaterial({
    color: 0xeaffd6,
    size: 0.07,
    transparent: true,
    opacity: 0.5,
    sizeAttenuation: true
  })
);
scene.add(jungleDust);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2(0, 0);

let yaw = 0;
let pitch = 0;

function lockPointer() {
  renderer.domElement.requestPointerLock();
}

function unlockPointer() {
  if (document.pointerLockElement === renderer.domElement) {
    document.exitPointerLock();
  }
}

document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;

  const sens = 0.0022 * sensitivity;
  yaw -= e.movementX * sens;
  pitch -= e.movementY * sens;

  const limit = Math.PI / 2 - 0.05;
  if (pitch > limit) pitch = limit;
  if (pitch < -limit) pitch = -limit;

  camera.rotation.order = "YXZ";
  camera.rotation.set(pitch, yaw, 0);
});

let pointerLocked = false;

// Geweer model
const gunGroup = new THREE.Group();
gunGroup.scale.setScalar(0.68);
gunGroup.rotation.set(0.14, -0.18, -0.22);
gunGroup.position.set(0.34, -0.48, -0.62);
camera.add(gunGroup);

function buildFallbackGunModel() {
  const fallback = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.08, 0.45, 6, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf3d11b,
      roughness: 0.7,
      metalness: 0.03
    })
  );
  fallback.rotation.z = 1.1;
  fallback.rotation.y = -0.3;
  fallback.position.set(0, 0, -0.1);
  gunGroup.add(fallback);
}

const gunLoader = new GLTFLoader();
gunLoader.load(
  "./assets/models/banana.glb",
  (gltf) => {
    const bananaModel = gltf.scene;
    bananaModel.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = false;
        child.receiveShadow = false;
        if (child.material) {
          child.material.metalness = 0.02;
          child.material.roughness = 0.78;
        }
      }
    });

    const box = new THREE.Box3().setFromObject(bananaModel);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    bananaModel.position.sub(center);

    const maxSize = Math.max(size.x, size.y, size.z) || 1;
    const scale = 0.98 / maxSize;
    bananaModel.scale.setScalar(scale);
    bananaModel.rotation.set(1.18, -0.62, 0.54);
    bananaModel.position.set(0.08, -0.02, -0.04);

    gunGroup.add(bananaModel);
  },
  undefined,
  () => {
    buildFallbackGunModel();
  }
);
scene.add(camera);

document.addEventListener("pointerlockchange", () => {
  pointerLocked = document.pointerLockElement === renderer.domElement;
});

let currentTarget = null;
let targetRadius = 0.28;
let particles = [];

// Functie om een aap-target te maken
function createPoppy(x, y, z) {
  const puppet = new THREE.Group();
  const furMaterial = new THREE.MeshStandardMaterial({ color: 0x6b4423 });
  const faceMaterial = new THREE.MeshStandardMaterial({ color: 0xc78d5f });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x2b1b12 });

  // Hoofd
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 18, 18),
    furMaterial
  );
  head.position.y = 0.68;
  puppet.add(head);

  // Torso/lichaam
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 16),
    furMaterial
  );
  body.scale.set(1, 1.15, 0.9);
  body.position.y = 0.22;
  puppet.add(body);

  // Linker arm
  const leftArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.06, 0.34, 4, 10),
    furMaterial
  );
  leftArm.position.set(-0.27, 0.27, 0);
  leftArm.rotation.z = Math.PI / 4;
  puppet.add(leftArm);

  // Rechter arm
  const rightArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.06, 0.34, 4, 10),
    furMaterial
  );
  rightArm.position.set(0.27, 0.27, 0);
  rightArm.rotation.z = -Math.PI / 4;
  puppet.add(rightArm);

  // Linker been
  const leftLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.055, 0.22, 4, 10),
    furMaterial
  );
  leftLeg.position.set(-0.11, -0.16, 0.02);
  puppet.add(leftLeg);

  // Rechter been
  const rightLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.055, 0.22, 4, 10),
    furMaterial
  );
  rightLeg.position.set(0.11, -0.16, 0.02);
  puppet.add(rightLeg);

  // Oren
  const leftEar = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    furMaterial
  );
  leftEar.scale.set(1, 1.08, 0.42);
  leftEar.position.set(-0.24, 0.76, 0);
  puppet.add(leftEar);

  const rightEar = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    furMaterial
  );
  rightEar.scale.set(1, 1.08, 0.42);
  rightEar.position.set(0.24, 0.76, 0);
  puppet.add(rightEar);

  const leftInnerEar = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    faceMaterial
  );
  leftInnerEar.scale.set(0.95, 1, 0.32);
  leftInnerEar.position.set(-0.245, 0.755, 0.055);
  puppet.add(leftInnerEar);

  const rightInnerEar = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 12),
    faceMaterial
  );
  rightInnerEar.scale.set(0.95, 1, 0.32);
  rightInnerEar.position.set(0.245, 0.755, 0.055);
  puppet.add(rightInnerEar);

  // Snuit
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 14),
    faceMaterial
  );
  muzzle.scale.set(1.1, 0.8, 0.95);
  muzzle.position.set(0, 0.6, 0.18);
  puppet.add(muzzle);

  // Buik
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    faceMaterial
  );
  belly.scale.set(1.1, 1.2, 0.7);
  belly.position.set(0, 0.16, 0.12);
  puppet.add(belly);

  // Ogen
  const leftEye = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    darkMaterial
  );
  leftEye.scale.set(0.45, 0.55, 0.45);
  leftEye.position.set(-0.08, 0.72, 0.24);
  puppet.add(leftEye);

  const rightEye = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    darkMaterial
  );
  rightEye.scale.set(0.45, 0.55, 0.45);
  rightEye.position.set(0.08, 0.72, 0.24);
  puppet.add(rightEye);

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    darkMaterial
  );
  nose.scale.set(1, 0.7, 0.8);
  nose.position.set(0, 0.61, 0.31);
  puppet.add(nose);

  const tail = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.028, 8, 16, Math.PI * 1.25),
    furMaterial
  );
  tail.rotation.set(0.3, 0.1, -0.4);
  tail.position.set(0.14, 0.08, -0.13);
  puppet.add(tail);

  // Hitbox sphere (invisibel, maar groter voor betere raycasting)
  const hitboxGeo = new THREE.SphereGeometry(0.5, 16, 16);
  const hitboxMat = new THREE.MeshStandardMaterial({ 
    color: 0xff0000, 
    transparent: true, 
    opacity: 0,
    wireframe: false
  });
  const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
  hitbox.position.set(0, 0.32, 0.03);
  puppet.add(hitbox);
  
  puppet.position.set(x, y, z);
  return puppet;
}

const targetGeo = null;
const targetMat = null;

// Particle effect functies
function createHitEffect(position) {
  const particleCount = 40;
  const particleGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = position.x + (Math.random() - 0.5) * 0.3;
    positions[i * 3 + 1] = position.y + (Math.random() - 0.5) * 0.3;
    positions[i * 3 + 2] = position.z + (Math.random() - 0.5) * 0.3;
    
    const hue = Math.random();
    const r = hue < 0.5 ? 1 : Math.random();
    const g = hue < 0.3 ? 0.5 + Math.random() * 0.5 : Math.random();
    const b = 0;
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const particleMat = new THREE.PointsMaterial({ 
    size: 0.2, 
    sizeAttenuation: true,
    vertexColors: true
  });
  const particleSystem = new THREE.Points(particleGeo, particleMat);
  
  scene.add(particleSystem);
  
  const velocities = [];
  for (let i = 0; i < particleCount; i++) {
    velocities.push({
      x: (Math.random() - 0.5) * 0.6,
      y: (Math.random() - 0.5) * 0.6,
      z: (Math.random() - 0.5) * 0.6
    });
  }
  
  particles.push({
    system: particleSystem,
    velocities: velocities,
    life: 0.8
  });
}

function createMuzzleFlash(cameraPos) {
  const flashGeo = new THREE.SphereGeometry(0.4, 8, 8);
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true });
  const flash = new THREE.Mesh(flashGeo, flashMat);
  
  const forward = new THREE.Vector3(0, 0, -1);
  forward.applyAxisAngle(new THREE.Vector3(1, 0, 0), pitch);
  forward.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  
  flash.position.copy(cameraPos).addScaledVector(forward, 1.5);
  scene.add(flash);
  
  particles.push({
    system: flash,
    life: 0.15,
    isMuzzle: true
  });
  
  // Recoil animation
  const originalPos = gunGroup.position.clone();
  gunGroup.position.z -= 0.1;
  setTimeout(() => {
    gunGroup.position.copy(originalPos);
  }, 50);
}

function difficultyFromScore(s) {
  const baseLifeMs = 2100;
  const minLifeMs = 825;
  let lifeMs = Math.max(minLifeMs, baseLifeMs - s * 35);
  
  // Pas het tempo aan met de slider multiplier (lager = sneller)
  lifeMs = lifeMs / targetSpeedMultiplier;

  const baseRadius = 0.34;
  const minRadius = 0.18;
  const radius = Math.max(minRadius, baseRadius - s * 0.006);

  return { lifeMs, radius };
}

function clearTarget() {
  if (currentTarget) {
    scene.remove(currentTarget);
    if (currentTarget.geometry) {
      currentTarget.geometry.dispose();
    }
    currentTarget = null;
  }
  if (targetLifeId) {
    clearTimeout(targetLifeId);
    targetLifeId = null;
  }
}

function spawnTarget() {
  clearTarget();

  const x = THREE.MathUtils.randFloat(-6.5, 6.5);
  const y = THREE.MathUtils.randFloat(1.7, 6.3);
  const z = THREE.MathUtils.randFloat(-14.5, -10.5);
  const t = createPoppy(x, y, z);
  t.startY = y;
  t.spawnTime = Date.now();

  scene.add(t);
  currentTarget = t;

  const diff = difficultyFromScore(score);
  t.lifeMs = diff.lifeMs;

  targetLifeId = setTimeout(() => {
    if (!running) return;
    misses += 1;
    hitStreak = 0;
    missEl.textContent = misses;
    hitStreakEl.textContent = hitStreak;
    hintEl.textContent = "Gemist. Focus opnieuw en pak de volgende aap.";
    spawnTarget();
  }, diff.lifeMs);
  
  // Update lifeRemaining elke frame
  const updateLife = () => {
    if (currentTarget === t) {
      const elapsed = Date.now() - t.spawnTime;
      t.lifeRemaining = Math.max(0, 1 - (elapsed / t.lifeMs));
      requestAnimationFrame(updateLife);
    }
  };
  updateLife();
}

document.addEventListener("click", (e) => {
  // Check if we're waiting for initial click to start game
  if (waitingForClick) {
    waitingForClick = false;
    initialClickEl.classList.add("hidden");
    
    // Start het spel echte timer
    running = true;
    hitStreak = 0;
    hitStreakEl.textContent = hitStreak;
    lockPointer();
    hintEl.textContent = "Beweeg muis, klik om de apen snel achter elkaar te raken.";
    spawnTarget();

    timerId = setInterval(() => {
      timeLeft -= 1;
      timeEl.textContent = timeLeft;

      if (timeLeft <= 0) {
        endGame();
      }
    }, 1000);
    return;
  }

  // Check if we're in game and should shoot
  if (!running || !currentTarget) return;

  // Muzzle flash effect
  createMuzzleFlash(camera.position);
  
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObject(currentTarget);

  if (intersects.length > 0) {
    // Hit effect
    createHitEffect(currentTarget.position);
    
    score += 1;
    hitStreak += 1;
    scoreEl.textContent = score;
    hitStreakEl.textContent = hitStreak;
    hintEl.textContent = hitStreak >= 3 ? `Streak ${hitStreak}! Blijf tempo houden.` : "Raak! Zoek direct de volgende aap.";
    spawnTarget();
  }
});

function startGame() {
  completeTutorial();
  playerName = playerNameEl.value.trim() || "Speler";
  score = 0;
  misses = 0;
  timeLeft = 30;
  running = false;
  waitingForClick = true;
  hitStreak = 0;

  scoreEl.textContent = score;
  missEl.textContent = misses;
  timeEl.textContent = timeLeft;
  hitStreakEl.textContent = hitStreak;

  startBtn.disabled = true;
  resetBtn.disabled = false;
  renderer.domElement.style.pointerEvents = "auto";

  // Toon click prompt
  initialClickEl.classList.remove("hidden");
  hintEl.textContent = "Klik in het scherm om de ronde echt te starten.";
}

function endGame() {
  running = false;
  clearInterval(timerId);
  clearTarget();
  unlockPointer();
  renderer.domElement.style.pointerEvents = "none";

  // Sla score op
  saveScore(playerName, score);
  hitStreak = 0;
  hitStreakEl.textContent = hitStreak;

  startBtn.disabled = false;
  resetBtn.disabled = false;
  hintEl.textContent = `Klaar! Score: ${score}, Misses: ${misses}`;
  
  // Terug naar menu na 3 seconden
  setTimeout(() => {
    if (!inMenu) {
      inMenu = true;
      menuEl.classList.remove("hidden");
      hudEl.classList.add("hidden");
    }
  }, 3000);
}

function resetGame() {
  running = false;
  clearInterval(timerId);
  clearTarget();
  unlockPointer();
  renderer.domElement.style.pointerEvents = "none";

  score = 0;
  misses = 0;
  timeLeft = 30;
  hitStreak = 0;

  scoreEl.textContent = score;
  missEl.textContent = misses;
  timeEl.textContent = timeLeft;
  hitStreakEl.textContent = hitStreak;

  startBtn.disabled = false;
  resetBtn.disabled = true;
  hintEl.textContent = "Klik Start, klik in het scherm, beweeg muis, klik om te schieten.";
  
  // Terug naar menu
  inMenu = true;
  menuEl.classList.remove("hidden");
  hudEl.classList.add("hidden");
}

startBtn.addEventListener("click", startGame);
resetBtn.addEventListener("click", resetGame);
resetBtn.disabled = true;

// Menu event listeners
menuStartBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  closeSettings(); // Sluit settings modal
  tutorialOverlayEl.classList.add("hidden");
  menuEl.classList.add("hidden");
  hudEl.classList.remove("hidden");
  inMenu = false;
  startGame();
});

tutorialNextEl.addEventListener("click", () => {
  if (tutorialStep >= TUTORIAL_STEPS.length - 1) {
    completeTutorial();
    return;
  }
  tutorialStep += 1;
  renderTutorialStep();
});

tutorialSkipEl.addEventListener("click", completeTutorial);

// Settings event listeners
settingsBtnEl.addEventListener("click", openSettings);
closeSettingsEl.addEventListener("click", closeSettings);

// Dark mode toggle
darkModeToggleEl.addEventListener("change", (e) => {
  darkMode = e.target.checked;
  if (darkMode) {
    document.body.classList.remove("light-mode");
  } else {
    document.body.classList.add("light-mode");
  }
  localStorage.setItem("darkMode", darkMode);
});

// Sensitivity slider
sensitivitySliderEl.addEventListener("input", (e) => {
  sensitivity = parseFloat(e.target.value);
  sensitivityValueEl.textContent = sensitivity.toFixed(2) + "x";
  localStorage.setItem("sensitivity", sensitivity);
});

converterGameEl.addEventListener("change", () => {
  updateConverterPlaceholder();
  localStorage.setItem("converterGame", converterGameEl.value);
});

convertSensitivityBtnEl.addEventListener("click", convertSensitivityFromPreset);
converterSensitivityEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    convertSensitivityFromPreset();
  }
});

// Speed multiplier slider
speedSliderEl.addEventListener("input", (e) => {
  targetSpeedMultiplier = parseFloat(e.target.value);
  speedValueEl.textContent = targetSpeedMultiplier.toFixed(1) + "x";
  localStorage.setItem("targetSpeedMultiplier", targetSpeedMultiplier);
});

// Sluit settings met Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !settingsEl.classList.contains("hidden")) {
    closeSettings();
  }
  if (e.key === "Escape" && !tutorialOverlayEl.classList.contains("hidden")) {
    completeTutorial();
  }
});

// Laad saved settings
function loadSettings() {
  const savedDarkMode = localStorage.getItem("darkMode");
  if (savedDarkMode !== null) {
    darkMode = savedDarkMode === "true";
    darkModeToggleEl.checked = darkMode;
    if (!darkMode) {
      document.body.classList.add("light-mode");
    }
  }
  
  const savedSensitivity = localStorage.getItem("sensitivity");
  if (savedSensitivity !== null) {
    sensitivity = parseFloat(savedSensitivity);
  }
  updateSensitivityUI();

  const savedConverterGame = localStorage.getItem("converterGame");
  if (savedConverterGame && SENSITIVITY_PRESETS[savedConverterGame]) {
    converterGameEl.value = savedConverterGame;
  }
  updateConverterPlaceholder();

  const savedConverterSensitivity = localStorage.getItem("converterSensitivity");
  if (savedConverterSensitivity !== null) {
    converterSensitivityEl.value = savedConverterSensitivity;
  }
  
  const savedSpeedMultiplier = localStorage.getItem("targetSpeedMultiplier");
  if (savedSpeedMultiplier !== null) {
    targetSpeedMultiplier = parseFloat(savedSpeedMultiplier);
    speedSliderEl.value = targetSpeedMultiplier;
    speedValueEl.textContent = targetSpeedMultiplier.toFixed(1) + "x";
  }
}

loadSettings();
if (localStorage.getItem(TUTORIAL_KEY) !== "true") {
  openTutorial(true);
}

function animate() {
  const deltaTime = 1 / 60;
  const now = Date.now() * 0.001;
  
  // Animate target bobbing en waving
  if (currentTarget) {
    const elapsed = (Date.now() - currentTarget.spawnTime) * 0.001;
    const lifePercent = currentTarget.lifeRemaining || 1;
    
    // Poppetje gaat langzaam omhoog naarmate het afloopt
    const upwardDrift = (1 - lifePercent) * 2.5;
    currentTarget.position.y = currentTarget.startY + Math.sin(elapsed * 2.5) * 0.4 + upwardDrift;
    currentTarget.rotation.z = Math.sin(elapsed * 2) * 0.15;
    
    // Animeer de armen (golven)
    if (currentTarget.children[2]) {
      currentTarget.children[2].rotation.z = Math.PI / 6 + Math.sin(elapsed * 4) * 0.4;
    }
    if (currentTarget.children[3]) {
      currentTarget.children[3].rotation.z = -Math.PI / 6 - Math.sin(elapsed * 4) * 0.4;
    }
    
    // Fade poppetje als het bijna verdwijnt - wordt rood/transparant
    if (lifePercent < 0.2) {
      const fadeAmount = lifePercent / 0.2;
      currentTarget.children.forEach(child => {
        if (child.material) {
          child.material.opacity = fadeAmount;
          child.material.transparent = true;
          // Rood glow effect
          const redTint = 1 - fadeAmount * 0.5;
          child.material.emissive.setRGB(redTint * 0.5, 0, 0);
        }
      });
    }
  }

  const dustPositions = jungleDust.geometry.attributes.position.array;
  for (let i = 0; i < jungleDustCount; i++) {
    dustPositions[i * 3] += Math.sin(now + i) * 0.0015;
    dustPositions[i * 3 + 1] += jungleDustDrift[i] * 0.002;

    if (dustPositions[i * 3 + 1] > 10.5) {
      dustPositions[i * 3 + 1] = 1.2;
    }
  }
  jungleDust.geometry.attributes.position.needsUpdate = true;
  sunGlow.material.opacity = 0.22 + Math.sin(now * 0.7) * 0.04;
  
  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= deltaTime;
    
    if (p.life <= 0) {
      scene.remove(p.system);
      if (p.system.geometry) p.system.geometry.dispose();
      particles.splice(i, 1);
    } else {
      if (p.velocities) {
        const positions = p.system.geometry.attributes.position.array;
        for (let j = 0; j < positions.length; j += 3) {
          positions[j] += p.velocities[j / 3].x;
          positions[j + 1] += p.velocities[j / 3].y;
          positions[j + 2] += p.velocities[j / 3].z;
        }
        p.system.geometry.attributes.position.needsUpdate = true;
      }
      
      if (p.isMuzzle) {
        p.system.material.opacity = Math.max(0, p.life / 0.15);
      }
    }
  }
  
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}

animate();
