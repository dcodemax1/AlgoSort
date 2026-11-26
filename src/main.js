import { VizController } from "./engine/controller.js";
import { createStats } from "./engine/stats.js";
import { createSonifier } from "./engine/sonifier.js";
import { decodeShareState } from "./engine/rng.js";
import { createSortingMode } from "./modes/sorting/index.js";
import { createSearchingMode } from "./modes/searching/index.js";
import { createPathfindingMode } from "./modes/pathfinding/index.js";
import { createRaceMode } from "./modes/race/index.js";

const canvas = document.getElementById("canvas");
const controlsRoot = document.getElementById("controls-root");
const ctrl = new VizController();
const sonifier = createSonifier();

const stats = createStats({
  comparisons: document.getElementById("stat-comparisons"),
  writes: document.getElementById("stat-writes"),
  status: document.getElementById("stat-status"),
  worst: document.getElementById("c-worst"),
  avg: document.getElementById("c-avg"),
  best: document.getElementById("c-best"),
  space: document.getElementById("c-space"),
});

const btnRun = document.getElementById("btn-run");
const btnPause = document.getElementById("btn-pause");
const btnStep = document.getElementById("btn-step");
const btnReset = document.getElementById("btn-reset");
const speed = document.getElementById("speed");

function setHeader({ mode, title, desc }) {
  document.getElementById("mode-label").textContent = mode;
  document.getElementById("algo-title").textContent = title;
  document.getElementById("algo-desc").textContent = desc;
}

function setLegend(items) {
  const root = document.getElementById("legend");
  const color = {
    idle: "var(--idle)",
    compare: "var(--compare)",
    swap: "var(--swap)",
    done: "var(--done)",
    target: "var(--end)",
    start: "var(--start)",
    end: "var(--end)",
    wall: "var(--wall)",
    visit: "var(--visit)",
    path: "var(--path)",
  };
  root.innerHTML = items
    .map(
      ([key, label]) =>
        `<span><i style="background:${color[key] || "var(--ink)"}"></i>${label}</span>`
    )
    .join("");
}

const ctx = { canvas, controlsRoot, stats, ctrl, setHeader, setLegend, sonifier };
const modes = {
  sorting: createSortingMode(ctx),
  race: createRaceMode(ctx),
  searching: createSearchingMode(ctx),
  pathfinding: createPathfindingMode(ctx),
};

let active = modes.sorting;

function setPlaybackUi(state) {
  if (state === "idle") {
    btnRun.disabled = false;
    btnPause.disabled = true;
    btnStep.disabled = true;
    btnReset.disabled = false;
    btnPause.textContent = "Pause";
  } else if (state === "running") {
    btnRun.disabled = true;
    btnPause.disabled = false;
    btnStep.disabled = false;
    btnReset.disabled = false;
    btnPause.textContent = "Pause";
  } else if (state === "paused") {
    btnRun.disabled = true;
    btnPause.disabled = false;
    btnStep.disabled = false;
    btnReset.disabled = false;
    btnPause.textContent = "Resume";
  }
}

function setControlsDisabled(disabled) {
  document.querySelectorAll(".mode-btn, #controls-root select, #controls-root input, #controls-root button").forEach((el) => {
    if (el.id === "speed") return;
    el.disabled = disabled;
  });
}

async function runActive() {
  if (ctrl.running) return;
  ctrl.start();
  setPlaybackUi("running");
  setControlsDisabled(true);
  try {
    await active.run();
  } finally {
    ctrl.finish();
    setPlaybackUi("idle");
    setControlsDisabled(false);
  }
}

function switchMode(name) {
  if (ctrl.running) ctrl.stop();
  active = modes[name];
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mode === name);
  });
  active.mount();
  setPlaybackUi("idle");
}

document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchMode(btn.dataset.mode));
});

btnRun.addEventListener("click", () => runActive());
btnPause.addEventListener("click", () => {
  if (!ctrl.running) return;
  if (ctrl.paused) {
    ctrl.resume();
    setPlaybackUi("running");
    stats.setStatus("Running");
  } else {
    ctrl.pause();
    setPlaybackUi("paused");
    stats.setStatus("Paused");
  }
});
btnStep.addEventListener("click", () => {
  if (!ctrl.running) return;
  ctrl.step();
  setPlaybackUi("paused");
  stats.setStatus("Stepping");
});
btnReset.addEventListener("click", () => {
  if (ctrl.running) ctrl.stop();
  active.reset();
  setPlaybackUi("idle");
});
speed.addEventListener("input", () => ctrl.setSpeed(speed.value));
ctrl.setSpeed(speed.value);

const shareRaw = new URLSearchParams(location.search).get("s");
const shared = shareRaw ? decodeShareState(shareRaw) : null;
const startMode = shared?.mode && modes[shared.mode] ? shared.mode : "sorting";
if (shared && modes[startMode].applyShare) modes[startMode].applyShare(shared);
switchMode(startMode);
