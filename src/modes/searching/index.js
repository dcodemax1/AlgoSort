const SEARCH_META = {
  linear: {
    name: "Linear Search",
    desc: "Scan each element from left to right until the target is found.",
    worst: "O(n)",
    avg: "Θ(n)",
    best: "Ω(1)",
    space: "O(1)",
  },
  binary: {
    name: "Binary Search",
    desc: "On a sorted array, repeatedly cut the search space in half.",
    worst: "O(log n)",
    avg: "Θ(log n)",
    best: "Ω(1)",
    space: "O(1)",
  },
};

function makeSorted(n) {
  const base = Array.from({ length: n }, () => 5 + Math.floor(Math.random() * 95));
  return base.sort((a, b) => a - b);
}

export function createSearchingMode({ canvas, controlsRoot, stats, ctrl, setHeader, setLegend }) {
  let size = 36;
  let algo = "linear";
  let values = makeSorted(size);
  let target = values[Math.floor(Math.random() * values.length)];
  let bars = [];
  let metaEl;

  function renderControls() {
    controlsRoot.innerHTML = `
      <label class="field">
        <span>Algorithm</span>
        <select id="search-algo">
          <option value="linear" ${algo === "linear" ? "selected" : ""}>Linear Search</option>
          <option value="binary" ${algo === "binary" ? "selected" : ""}>Binary Search</option>
        </select>
      </label>
      <label class="field">
        <span>Array size: <strong id="search-size-val">${size}</strong></span>
        <input id="search-size" type="range" min="8" max="80" value="${size}" />
      </label>
      <label class="field">
        <span>Target value</span>
        <input id="search-target" type="number" value="${target}" />
      </label>
      <button type="button" class="btn" id="search-shuffle" style="width:100%;margin-bottom:0.75rem">
        New sorted array
      </button>
      <p class="hint">Binary search always uses a sorted array. Linear search works on the same view for fair comparison.</p>
    `;

    controlsRoot.querySelector("#search-algo").addEventListener("change", (e) => {
      algo = e.target.value;
      applyMeta();
    });
    controlsRoot.querySelector("#search-size").addEventListener("input", (e) => {
      size = Number(e.target.value);
      controlsRoot.querySelector("#search-size-val").textContent = String(size);
      values = makeSorted(size);
      target = values[Math.floor(Math.random() * values.length)];
      controlsRoot.querySelector("#search-target").value = String(target);
      draw();
    });
    controlsRoot.querySelector("#search-target").addEventListener("change", (e) => {
      target = Number(e.target.value);
      draw();
    });
    controlsRoot.querySelector("#search-shuffle").addEventListener("click", () => {
      values = makeSorted(size);
      target = values[Math.floor(Math.random() * values.length)];
      controlsRoot.querySelector("#search-target").value = String(target);
      draw();
    });
  }

  function applyMeta() {
    const m = SEARCH_META[algo];
    setHeader({ mode: "Searching", title: m.name, desc: m.desc });
    stats.setComplexity({ worst: m.worst, avg: m.avg, best: m.best, space: m.space });
    setLegend([
      ["idle", "Element"],
      ["compare", "Checking"],
      ["target", "Target"],
      ["done", "Found / range"],
    ]);
  }

  function draw(active = -1, found = -1, lo = -1, hi = -1) {
    canvas.innerHTML = "";
    metaEl = document.createElement("div");
    metaEl.className = "search-meta";
    metaEl.textContent = `Target: ${target}`;
    canvas.appendChild(metaEl);

    const wrap = document.createElement("div");
    wrap.className = "bars";
    bars = values.map((v, i) => {
      const el = document.createElement("div");
      let state = "idle";
      if (v === target) state = "target";
      if (lo >= 0 && (i < lo || i > hi)) state = "done";
      if (i === active) state = "compare";
      if (i === found) state = "done";
      el.className = `bar ${state}`;
      el.style.height = `${v}%`;
      el.title = String(v);
      wrap.appendChild(el);
      return el;
    });
    canvas.appendChild(wrap);
  }

  async function linearSearch() {
    for (let i = 0; i < values.length; i++) {
      draw(i);
      stats.compare();
      await ctrl.wait();
      if (values[i] === target) {
        draw(-1, i);
        return i;
      }
    }
    return -1;
  }

  async function binarySearch() {
    let lo = 0;
    let hi = values.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      draw(mid, -1, lo, hi);
      stats.compare();
      await ctrl.wait();
      if (values[mid] === target) {
        draw(-1, mid, mid, mid);
        return mid;
      }
      if (values[mid] < target) lo = mid + 1;
      else hi = mid - 1;
      stats.write();
    }
    draw(-1, -1, 1, 0);
    return -1;
  }

  return {
    id: "searching",
    mount() {
      renderControls();
      applyMeta();
      draw();
      stats.reset();
    },
    reset() {
      values = makeSorted(size);
      target = values[Math.floor(Math.random() * values.length)];
      const input = controlsRoot.querySelector("#search-target");
      if (input) input.value = String(target);
      draw();
      stats.reset();
    },
    async run() {
      applyMeta();
      stats.reset();
      stats.setStatus("Running");
      target = Number(controlsRoot.querySelector("#search-target")?.value ?? target);
      try {
        const idx = algo === "binary" ? await binarySearch() : await linearSearch();
        stats.setStatus(idx >= 0 ? `Found at index ${idx}` : "Not found");
      } catch (err) {
        if (err?.name !== "AbortError") throw err;
        stats.setStatus("Stopped");
      }
    },
  };
}
