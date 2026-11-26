import { SORT_META } from "../sorting/algorithms.js";
import { seededArray, randomSeed, encodeShareState } from "../../engine/rng.js";

/**
 * Head-to-head race: two algorithms on identical seeded arrays,
 * interleaved on the event loop, with ops/sec and finish-order winner.
 * Most sites show one algo at a time — this is a fair dual scheduler.
 */
function createLane(root, name) {
  const barsWrap = root.querySelector(".race-bars");
  let values = [];
  let bars = [];
  let comparisons = 0;
  let writes = 0;
  let finishedAt = null;

  return {
    name,
    get comparisons() {
      return comparisons;
    },
    get writes() {
      return writes;
    },
    get finishedAt() {
      return finishedAt;
    },
    reset(arr) {
      values = arr.slice();
      comparisons = 0;
      writes = 0;
      finishedAt = null;
      barsWrap.innerHTML = "";
      bars = values.map((v) => {
        const el = document.createElement("div");
        el.className = "bar idle";
        el.style.height = `${v}%`;
        barsWrap.appendChild(el);
        return el;
      });
      root.querySelector(".race-ops").textContent = "0 ops";
      root.querySelector(".race-badge").textContent = "Ready";
      root.classList.remove("is-winner", "is-loser");
    },
    paint(i, state) {
      if (bars[i]) bars[i].className = `bar ${state}`;
    },
    swap(i, j) {
      [values[i], values[j]] = [values[j], values[i]];
      bars[i].style.height = `${values[i]}%`;
      bars[j].style.height = `${values[j]}%`;
      writes += 2;
      this.tick();
    },
    setValue(i, v) {
      values[i] = v;
      bars[i].style.height = `${v}%`;
    },
    compare() {
      comparisons++;
      this.tick();
    },
    write() {
      writes++;
      this.tick();
    },
    tick() {
      root.querySelector(".race-ops").textContent = `${comparisons + writes} ops`;
    },
    markWinner() {
      root.classList.add("is-winner");
      root.querySelector(".race-badge").textContent = "Winner";
    },
    markLoser() {
      root.classList.add("is-loser");
      root.querySelector(".race-badge").textContent = "Finished";
    },
    finish(t) {
      finishedAt = t;
    },
    get values() {
      return values;
    },
  };
}

export function createRaceMode({ canvas, controlsRoot, stats, ctrl, setHeader, setLegend, sonifier }) {
  let size = 36;
  let seed = randomSeed();
  let leftAlgo = "quick";
  let rightAlgo = "merge";
  let left;
  let right;
  let soundOn = false;
  let chartPoints = { l: [], r: [] };

  function ensureLayout() {
    canvas.innerHTML = `
      <div class="race-board">
        <div class="race-lane" id="lane-left">
          <div class="race-lane-head">
            <strong id="left-name">Quick</strong>
            <span class="race-badge">Ready</span>
            <span class="race-ops">0 ops</span>
          </div>
          <div class="race-bars"></div>
        </div>
        <div class="race-lane" id="lane-right">
          <div class="race-lane-head">
            <strong id="right-name">Merge</strong>
            <span class="race-badge">Ready</span>
            <span class="race-ops">0 ops</span>
          </div>
          <div class="race-bars"></div>
        </div>
        <canvas id="race-chart" class="race-chart" width="640" height="120" aria-label="Ops over time chart"></canvas>
      </div>`;
    left = createLane(canvas.querySelector("#lane-left"), "left");
    right = createLane(canvas.querySelector("#lane-right"), "right");
  }

  function renderControls() {
    const opts = Object.entries(SORT_META)
      .map(([id, m]) => `<option value="${id}">${m.name}</option>`)
      .join("");
    controlsRoot.innerHTML = `
      <label class="field">
        <span>Lane A</span>
        <select id="race-left">${opts}</select>
      </label>
      <label class="field">
        <span>Lane B</span>
        <select id="race-right">${opts}</select>
      </label>
      <label class="field">
        <span>Array size: <strong id="race-size-val">${size}</strong></span>
        <input id="race-size" type="range" min="12" max="70" value="${size}" />
      </label>
      <label class="field">
        <span>Shared seed</span>
        <input id="race-seed" type="number" value="${seed}" />
      </label>
      <div class="chip-row">
        <button type="button" class="chip" id="race-reseed">New seed</button>
        <button type="button" class="chip" id="race-share">Copy share link</button>
      </div>
      <label class="toggle">
        <input type="checkbox" id="race-sound" ${soundOn ? "checked" : ""} />
        <span>Sonify race</span>
      </label>
      <p class="hint">Both lanes receive the exact same array. They run concurrently (interleaved awaits). First to fully sort wins; the ops chart shows who burned more work.</p>
    `;

    const leftSel = controlsRoot.querySelector("#race-left");
    const rightSel = controlsRoot.querySelector("#race-right");
    leftSel.value = leftAlgo;
    rightSel.value = rightAlgo;

    leftSel.addEventListener("change", (e) => {
      leftAlgo = e.target.value;
      applyMeta();
      syncNames();
    });
    rightSel.addEventListener("change", (e) => {
      rightAlgo = e.target.value;
      applyMeta();
      syncNames();
    });
    controlsRoot.querySelector("#race-size").addEventListener("input", (e) => {
      size = Number(e.target.value);
      controlsRoot.querySelector("#race-size-val").textContent = String(size);
      resetLanes();
    });
    controlsRoot.querySelector("#race-seed").addEventListener("change", (e) => {
      seed = Number(e.target.value) >>> 0 || 1;
      resetLanes();
    });
    controlsRoot.querySelector("#race-reseed").addEventListener("click", () => {
      seed = randomSeed();
      controlsRoot.querySelector("#race-seed").value = String(seed);
      resetLanes();
    });
    controlsRoot.querySelector("#race-share").addEventListener("click", async () => {
      const payload = encodeShareState({ mode: "race", leftAlgo, rightAlgo, size, seed });
      const url = `${location.origin}${location.pathname}?s=${payload}`;
      try {
        await navigator.clipboard.writeText(url);
        stats.setStatus("Share link copied");
      } catch {
        prompt("Copy share link:", url);
      }
    });
    controlsRoot.querySelector("#race-sound").addEventListener("change", (e) => {
      soundOn = e.target.checked;
      sonifier?.setEnabled(soundOn);
    });
  }

  function syncNames() {
    const ln = canvas.querySelector("#left-name");
    const rn = canvas.querySelector("#right-name");
    if (ln) ln.textContent = SORT_META[leftAlgo].name;
    if (rn) rn.textContent = SORT_META[rightAlgo].name;
  }

  function applyMeta() {
    setHeader({
      mode: "Race Arena",
      title: `${SORT_META[leftAlgo].name} vs ${SORT_META[rightAlgo].name}`,
      desc: "Identical seeded input, concurrent execution, finish-order winner + ops-over-time chart.",
    });
    stats.setComplexity({
      worst: "n/a",
      avg: "head-to-head",
      best: "first finish",
      space: "2× arrays",
    });
    setLegend([
      ["idle", "Unsorted"],
      ["compare", "Comparing"],
      ["swap", "Writing"],
      ["done", "Sorted"],
    ]);
  }

  function resetLanes() {
    const base = seededArray(size, seed);
    left.reset(base);
    right.reset(base);
    chartPoints = { l: [], r: [] };
    drawChart();
    syncNames();
  }

  function drawChart() {
    const c = canvas.querySelector("#race-chart");
    if (!c) return;
    const ctx = c.getContext("2d");
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(18,32,46,0.12)";
    ctx.beginPath();
    for (let y = 20; y < h; y += 20) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    const all = [...chartPoints.l, ...chartPoints.r];
    const maxOps = Math.max(10, ...all.map((p) => p.ops));
    const maxT = Math.max(1, ...all.map((p) => p.t));

    function stroke(points, color) {
      if (points.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      points.forEach((p, i) => {
        const x = (p.t / maxT) * (w - 16) + 8;
        const y = h - 10 - (p.ops / maxOps) * (h - 24);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    stroke(chartPoints.l, "#0b7a6c");
    stroke(chartPoints.r, "#d1495b");
    ctx.fillStyle = "#5a6d7f";
    ctx.font = "12px IBM Plex Sans, sans-serif";
    ctx.fillText("Ops over time (A teal · B coral)", 10, 14);
  }

  function hooksFor(lane, started) {
    return {
      paint: (i, s) => lane.paint(i, s),
      swap: (i, j) => {
        lane.swap(i, j);
        sample(lane, started);
      },
      setValue: (i, v) => {
        lane.setValue(i, v);
        lane.write();
        sample(lane, started);
      },
      compare: () => {
        lane.compare();
        sample(lane, started);
        if (soundOn) sonifier?.compare(40 + (lane.comparisons % 50));
      },
      write: () => {
        lane.write();
        sample(lane, started);
      },
      ctrl,
    };
  }

  function sample(lane, started) {
    const t = performance.now() - started;
    const ops = lane.comparisons + lane.writes;
    const series = lane === left ? chartPoints.l : chartPoints.r;
    if (!series.length || ops - series[series.length - 1].ops >= 3) {
      series.push({ t, ops });
      if (series.length % 2 === 0) drawChart();
    }
  }

  function applyShare(state) {
    if (!state) return;
    if (state.leftAlgo && SORT_META[state.leftAlgo]) leftAlgo = state.leftAlgo;
    if (state.rightAlgo && SORT_META[state.rightAlgo]) rightAlgo = state.rightAlgo;
    if (state.size) size = Number(state.size);
    if (state.seed != null) seed = Number(state.seed) >>> 0 || 1;
  }

  return {
    id: "race",
    applyShare,
    mount() {
      ensureLayout();
      renderControls();
      applyMeta();
      resetLanes();
      stats.reset();
    },
    reset() {
      resetLanes();
      stats.reset();
    },
    async run() {
      applyMeta();
      resetLanes();
      stats.reset();
      stats.setStatus("Racing…");
      const started = performance.now();
      chartPoints = { l: [], r: [] };

      const runLane = async (lane, algoId) => {
        const arr = lane.values;
        await SORT_META[algoId].run(arr, hooksFor(lane, started));
        lane.finish(performance.now() - started);
      };

      try {
        // Concurrent: both await the shared controller → fair interleaving.
        await Promise.all([runLane(left, leftAlgo), runLane(right, rightAlgo)]);
        drawChart();

        const order = [left, right].sort((a, b) => a.finishedAt - b.finishedAt);
        order[0].markWinner();
        order[1].markLoser();
        const opsL = left.comparisons + left.writes;
        const opsR = right.comparisons + right.writes;
        stats.compare(opsL + opsR);
        stats.setStatus(
          `${order[0] === left ? SORT_META[leftAlgo].name : SORT_META[rightAlgo].name} wins · ${Math.round(order[0].finishedAt)}ms · ops ${opsL} vs ${opsR}`
        );
        if (soundOn) sonifier?.win();
      } catch (err) {
        if (err?.name !== "AbortError") throw err;
        stats.setStatus("Race aborted");
      }
    },
  };
}
