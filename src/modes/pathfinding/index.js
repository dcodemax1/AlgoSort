const META = {
  bfs: {
    name: "BFS",
    desc: "Explore level by level. Finds a shortest path on an unweighted grid.",
    worst: "O(V + E)",
    avg: "Θ(V + E)",
    best: "Ω(V + E)",
    space: "O(V)",
  },
  dfs: {
    name: "DFS",
    desc: "Explore as deep as possible along each branch before backtracking.",
    worst: "O(V + E)",
    avg: "Θ(V + E)",
    best: "Ω(V + E)",
    space: "O(V)",
  },
  dijkstra: {
    name: "Dijkstra",
    desc: "Expand the closest unsettled node. Optimal for non-negative weights.",
    worst: "O(V²)",
    avg: "Θ(V²)",
    best: "Ω(V + E)",
    space: "O(V)",
  },
};

const DIRS = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];

export function createPathfindingMode({ canvas, controlsRoot, stats, ctrl, setHeader, setLegend }) {
  const rows = 18;
  const cols = 32;
  let algo = "bfs";
  let grid = [];
  let start = { r: 8, c: 4 };
  let end = { r: 8, c: 27 };
  let paintMode = "wall";
  let cells = [];
  let dragging = false;
  let boundMouseUp = null;

  function emptyGrid() {
    grid = Array.from({ length: rows }, () => Array(cols).fill(0));
  }

  function key(r, c) {
    return `${r},${c}`;
  }

  function inBounds(r, c) {
    return r >= 0 && c >= 0 && r < rows && c < cols;
  }

  function renderControls() {
    controlsRoot.innerHTML = `
      <label class="field">
        <span>Algorithm</span>
        <select id="pf-algo">
          <option value="bfs" ${algo === "bfs" ? "selected" : ""}>BFS</option>
          <option value="dfs" ${algo === "dfs" ? "selected" : ""}>DFS</option>
          <option value="dijkstra" ${algo === "dijkstra" ? "selected" : ""}>Dijkstra</option>
        </select>
      </label>
      <p class="hint">Draw mode</p>
      <div class="chip-row">
        <button type="button" class="chip is-active" data-paint="wall">Wall</button>
        <button type="button" class="chip" data-paint="erase">Erase</button>
        <button type="button" class="chip" data-paint="start">Start</button>
        <button type="button" class="chip" data-paint="end">End</button>
      </div>
      <button type="button" class="btn" id="pf-maze" style="width:100%;margin-bottom:0.5rem">Scatter walls</button>
      <button type="button" class="btn" id="pf-clear" style="width:100%;margin-bottom:0.75rem">Clear board</button>
      <p class="hint">Click / drag on the grid to edit. Run to watch the search expand and the path reconstruct.</p>
    `;

    controlsRoot.querySelector("#pf-algo").addEventListener("change", (e) => {
      algo = e.target.value;
      applyMeta();
      clearMarks();
      draw();
    });
    controlsRoot.querySelectorAll("[data-paint]").forEach((btn) => {
      btn.addEventListener("click", () => {
        paintMode = btn.dataset.paint;
        controlsRoot.querySelectorAll("[data-paint]").forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });
    controlsRoot.querySelector("#pf-maze").addEventListener("click", () => {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if ((r === start.r && c === start.c) || (r === end.r && c === end.c)) continue;
          grid[r][c] = Math.random() < 0.28 ? 1 : 0;
        }
      }
      draw();
    });
    controlsRoot.querySelector("#pf-clear").addEventListener("click", () => {
      emptyGrid();
      draw();
    });
  }

  function applyMeta() {
    const m = META[algo];
    setHeader({ mode: "Pathfinding", title: m.name, desc: m.desc });
    stats.setComplexity({ worst: m.worst, avg: m.avg, best: m.best, space: m.space });
    setLegend([
      ["start", "Start"],
      ["end", "End"],
      ["wall", "Wall"],
      ["visit", "Visited"],
      ["path", "Path"],
    ]);
  }

  function cellClass(r, c, extra = "") {
    if (r === start.r && c === start.c) return `cell start ${extra}`.trim();
    if (r === end.r && c === end.c) return `cell end ${extra}`.trim();
    if (grid[r][c] === 1) return `cell wall ${extra}`.trim();
    return `cell ${extra}`.trim();
  }

  function draw(marks = new Map()) {
    canvas.innerHTML = "";
    const board = document.createElement("div");
    board.className = "grid";
    board.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    board.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    cells = [];

    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const el = document.createElement("div");
        const mark = marks.get(key(r, c)) || "";
        el.className = cellClass(r, c, mark);
        el.dataset.r = String(r);
        el.dataset.c = String(c);
        board.appendChild(el);
        row.push(el);
      }
      cells.push(row);
    }

    const paintAt = (r, c) => {
      if (!inBounds(r, c)) return;
      if (paintMode === "wall") {
        if ((r === start.r && c === start.c) || (r === end.r && c === end.c)) return;
        grid[r][c] = 1;
      } else if (paintMode === "erase") {
        grid[r][c] = 0;
      } else if (paintMode === "start") {
        start = { r, c };
        grid[r][c] = 0;
      } else if (paintMode === "end") {
        end = { r, c };
        grid[r][c] = 0;
      }
      draw();
    };

    board.addEventListener("mousedown", (e) => {
      const t = e.target.closest(".cell");
      if (!t) return;
      dragging = true;
      paintAt(Number(t.dataset.r), Number(t.dataset.c));
    });
    board.addEventListener("mouseover", (e) => {
      if (!dragging) return;
      const t = e.target.closest(".cell");
      if (!t) return;
      paintAt(Number(t.dataset.r), Number(t.dataset.c));
    });

    if (!boundMouseUp) {
      boundMouseUp = () => {
        dragging = false;
      };
      window.addEventListener("mouseup", boundMouseUp);
    }

    canvas.appendChild(board);
  }

  function clearMarks() {
    draw();
  }

  function neighbors(r, c) {
    const out = [];
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && grid[nr][nc] !== 1) out.push({ r: nr, c: nc });
    }
    return out;
  }

  async function reconstruct(cameFrom, marks) {
    let cur = key(end.r, end.c);
    if (!cameFrom.has(cur)) return false;
    const path = [];
    while (cur) {
      path.push(cur);
      cur = cameFrom.get(cur);
    }
    path.reverse();
    for (const k of path) {
      if (k === key(start.r, start.c) || k === key(end.r, end.c)) continue;
      marks.set(k, "path");
      stats.write();
      draw(marks);
      await ctrl.wait(Math.max(8, ctrl.delayMs() * 0.6));
    }
    return true;
  }

  async function runBfs(marks) {
    const q = [start];
    const seen = new Set([key(start.r, start.c)]);
    const cameFrom = new Map();
    while (q.length) {
      const cur = q.shift();
      stats.compare();
      if (!(cur.r === start.r && cur.c === start.c) && !(cur.r === end.r && cur.c === end.c)) {
        marks.set(key(cur.r, cur.c), "visited");
        draw(marks);
        await ctrl.wait();
      }
      if (cur.r === end.r && cur.c === end.c) return reconstruct(cameFrom, marks);
      for (const n of neighbors(cur.r, cur.c)) {
        const k = key(n.r, n.c);
        if (seen.has(k)) continue;
        seen.add(k);
        cameFrom.set(k, key(cur.r, cur.c));
        q.push(n);
      }
    }
    return false;
  }

  async function runDfs(marks) {
    const stack = [start];
    const seen = new Set([key(start.r, start.c)]);
    const cameFrom = new Map();
    while (stack.length) {
      const cur = stack.pop();
      stats.compare();
      if (!(cur.r === start.r && cur.c === start.c) && !(cur.r === end.r && cur.c === end.c)) {
        marks.set(key(cur.r, cur.c), "visited");
        draw(marks);
        await ctrl.wait();
      }
      if (cur.r === end.r && cur.c === end.c) return reconstruct(cameFrom, marks);
      for (const n of neighbors(cur.r, cur.c)) {
        const k = key(n.r, n.c);
        if (seen.has(k)) continue;
        seen.add(k);
        cameFrom.set(k, key(cur.r, cur.c));
        stack.push(n);
      }
    }
    return false;
  }

  async function runDijkstra(marks) {
    const dist = new Map([[key(start.r, start.c), 0]]);
    const cameFrom = new Map();
    const pq = [{ ...start, d: 0 }];
    const seen = new Set();

    while (pq.length) {
      pq.sort((a, b) => a.d - b.d);
      const cur = pq.shift();
      const ck = key(cur.r, cur.c);
      if (seen.has(ck)) continue;
      seen.add(ck);
      stats.compare();
      if (!(cur.r === start.r && cur.c === start.c) && !(cur.r === end.r && cur.c === end.c)) {
        marks.set(ck, "visited");
        draw(marks);
        await ctrl.wait();
      }
      if (cur.r === end.r && cur.c === end.c) return reconstruct(cameFrom, marks);
      for (const n of neighbors(cur.r, cur.c)) {
        const nk = key(n.r, n.c);
        const nd = (dist.get(ck) ?? Infinity) + 1;
        if (nd < (dist.get(nk) ?? Infinity)) {
          dist.set(nk, nd);
          cameFrom.set(nk, ck);
          pq.push({ ...n, d: nd });
          stats.write();
        }
      }
    }
    return false;
  }

  return {
    id: "pathfinding",
    mount() {
      emptyGrid();
      renderControls();
      applyMeta();
      draw();
      stats.reset();
    },
    reset() {
      emptyGrid();
      draw();
      stats.reset();
    },
    async run() {
      applyMeta();
      stats.reset();
      stats.setStatus("Running");
      const marks = new Map();
      try {
        let ok = false;
        if (algo === "bfs") ok = await runBfs(marks);
        else if (algo === "dfs") ok = await runDfs(marks);
        else ok = await runDijkstra(marks);
        stats.setStatus(ok ? "Path found" : "No path");
      } catch (err) {
        if (err?.name !== "AbortError") throw err;
        stats.setStatus("Stopped");
      }
    },
  };
}
