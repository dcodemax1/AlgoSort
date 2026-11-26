import { SORT_META } from "./algorithms.js";
import { seededArray, randomSeed, encodeShareState } from "../../engine/rng.js";
import { evaluateInvariant, createInvariantPanel } from "../../engine/invariants.js";
import { createStructureView } from "../../engine/structureView.js";

function presetArray(type, n, seed) {
  if (type === "sorted") {
    return Array.from({ length: n }, (_, i) => 8 + Math.floor((i / (n - 1 || 1)) * 92));
  }
  if (type === "reversed") {
    return Array.from({ length: n }, (_, i) => 100 - Math.floor((i / (n - 1 || 1)) * 92));
  }
  if (type === "nearly") {
    const a = presetArray("sorted", n, seed);
    const rnd = seededArray(n, seed ^ 0xabc);
    for (let k = 0; k < Math.max(1, Math.floor(n / 12)); k++) {
      const i = rnd[k] % n;
      const j = rnd[n - 1 - k] % n;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  return seededArray(n, seed);
}

export function createSortingMode({ canvas, controlsRoot, stats, ctrl, setHeader, setLegend, sonifier }) {
  let size = 40;
  let algo = "merge";
  let seed = randomSeed();
  let values = seededArray(size, seed);
  let bars = [];
  let invChecks = 0;
  let invFails = 0;
  let invPanel;
  let structure;
  let soundOn = false;

  function ensureLayout() {
    canvas.innerHTML = `
      <div class="stage-split">
        <div class="bars-pane"><div class="bars" id="sort-bars"></div></div>
        <div class="insight-pane">
          <div id="invariant-root"></div>
          <div id="structure-root" class="structure-root"></div>
        </div>
      </div>`;
    invPanel = createInvariantPanel(canvas.querySelector("#invariant-root"));
    structure = createStructureView(canvas.querySelector("#structure-root"));
    invPanel.reset();
  }

  function renderControls() {
    controlsRoot.innerHTML = `
      <label class="field">
        <span>Algorithm</span>
        <select id="sort-algo">
          ${Object.entries(SORT_META)
            .map(([id, m]) => `<option value="${id}" ${id === algo ? "selected" : ""}>${m.name}</option>`)
            .join("")}
        </select>
      </label>
      <label class="field">
        <span>Array size: <strong id="size-val">${size}</strong></span>
        <input id="sort-size" type="range" min="10" max="90" value="${size}" />
      </label>
      <label class="field">
        <span>Seed (reproducible)</span>
        <input id="sort-seed" type="number" value="${seed}" />
      </label>
      <div class="chip-row">
        <button type="button" class="chip" id="btn-reseed">New seed</button>
        <button type="button" class="chip" id="btn-share">Copy share link</button>
      </div>
      <p class="hint">Presets</p>
      <div class="chip-row">
        <button type="button" class="chip" data-preset="random">Random</button>
        <button type="button" class="chip" data-preset="nearly">Nearly sorted</button>
        <button type="button" class="chip" data-preset="reversed">Reversed</button>
        <button type="button" class="chip" data-preset="sorted">Sorted</button>
      </div>
      <label class="toggle">
        <input type="checkbox" id="sort-sound" ${soundOn ? "checked" : ""} />
        <span>Sonify compares / writes</span>
      </label>
      <p class="hint">Advanced: Invariant Sentinel verifies algorithm properties each step. Merge/Quick show a recursion genealogy; Heap shows a live binary-heap tree.</p>
    `;

    controlsRoot.querySelector("#sort-algo").addEventListener("change", (e) => {
      algo = e.target.value;
      applyMeta();
      structure.clear();
      invPanel.reset();
    });
    controlsRoot.querySelector("#sort-size").addEventListener("input", (e) => {
      size = Number(e.target.value);
      controlsRoot.querySelector("#size-val").textContent = String(size);
      values = seededArray(size, seed);
      drawBars();
    });
    controlsRoot.querySelector("#sort-seed").addEventListener("change", (e) => {
      seed = Number(e.target.value) >>> 0 || 1;
      values = seededArray(size, seed);
      drawBars();
    });
    controlsRoot.querySelector("#btn-reseed").addEventListener("click", () => {
      seed = randomSeed();
      controlsRoot.querySelector("#sort-seed").value = String(seed);
      values = seededArray(size, seed);
      drawBars();
    });
    controlsRoot.querySelector("#btn-share").addEventListener("click", async () => {
      const payload = encodeShareState({ mode: "sorting", algo, size, seed });
      const url = `${location.origin}${location.pathname}?s=${payload}`;
      try {
        await navigator.clipboard.writeText(url);
        stats.setStatus("Share link copied");
      } catch {
        prompt("Copy share link:", url);
      }
    });
    controlsRoot.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        values = presetArray(btn.dataset.preset, size, seed);
        drawBars();
      });
    });
    controlsRoot.querySelector("#sort-sound").addEventListener("change", (e) => {
      soundOn = e.target.checked;
      sonifier?.setEnabled(soundOn);
    });
  }

  function applyMeta() {
    const m = SORT_META[algo];
    setHeader({ mode: "Sorting", title: m.name, desc: m.desc });
    stats.setComplexity({ worst: m.worst, avg: m.avg, best: m.best, space: m.space });
    setLegend([
      ["idle", "Unsorted"],
      ["compare", "Comparing"],
      ["swap", "Swapping"],
      ["done", "Sorted"],
    ]);
  }

  function drawBars() {
    const wrap = canvas.querySelector("#sort-bars");
    if (!wrap) return;
    wrap.innerHTML = "";
    bars = values.map((v) => {
      const el = document.createElement("div");
      el.className = "bar idle";
      el.style.height = `${v}%`;
      el.title = String(v);
      wrap.appendChild(el);
      return el;
    });
  }

  function paint(i, state) {
    if (!bars[i]) return;
    bars[i].className = `bar ${state}`;
  }

  function swap(i, j) {
    [values[i], values[j]] = [values[j], values[i]];
    bars[i].style.height = `${values[i]}%`;
    bars[j].style.height = `${values[j]}%`;
    bars[i].title = String(values[i]);
    bars[j].title = String(values[j]);
    stats.write(2);
    if (soundOn) sonifier?.write(values[i]);
  }

  function setValue(i, v) {
    values[i] = v;
    bars[i].style.height = `${v}%`;
    bars[i].title = String(v);
  }

  function applyShare(state) {
    if (!state) return;
    if (state.algo && SORT_META[state.algo]) algo = state.algo;
    if (state.size) size = Number(state.size);
    if (state.seed != null) seed = Number(state.seed) >>> 0 || 1;
    values = seededArray(size, seed);
  }

  return {
    id: "sorting",
    applyShare,
    mount() {
      ensureLayout();
      renderControls();
      applyMeta();
      drawBars();
      stats.reset();
      invChecks = 0;
      invFails = 0;
    },
    reset() {
      values = seededArray(size, seed);
      drawBars();
      structure.clear();
      invPanel.reset();
      stats.reset();
      invChecks = 0;
      invFails = 0;
    },
    async run() {
      applyMeta();
      stats.reset();
      stats.setStatus("Running");
      structure.clear();
      invChecks = 0;
      invFails = 0;
      invPanel.reset();
      const work = values.slice();
      values = work;
      drawBars();
      try {
        await SORT_META[algo].run(work, {
          paint,
          swap,
          setValue,
          compare: (v) => {
            stats.compare();
            if (soundOn) sonifier?.compare(v ?? 50);
          },
          write: (v) => {
            stats.write();
            if (soundOn) sonifier?.write(v ?? 50);
          },
          ctrl,
          tree: structure,
          onHeap: (arr, heapSize, active) => structure.setHeap(arr, heapSize, active),
          onInvariant: (ctx) => {
            const result = evaluateInvariant(algo, work, ctx);
            invChecks++;
            if (!result.ok) invFails++;
            invPanel.show(result, invChecks, invFails);
          },
        });
        stats.setStatus(invFails ? `Done · ${invFails} invariant fails` : "Done · invariants clean");
        if (soundOn) sonifier?.win();
      } catch (err) {
        if (err?.name !== "AbortError") throw err;
        stats.setStatus("Stopped");
      }
    },
  };
}
