/**
 * Live structure visualizer:
 * - Recursion genealogy tree (merge / quick)
 * - Binary heap tree (heap sort)
 * Rare on public sorting sites — usually bars only.
 */
export function createStructureView(container) {
  let nodes = new Map();
  let rootId = null;
  let seq = 0;
  let mode = "idle"; // recursion | heap | idle
  let heapValues = [];
  let heapSize = 0;
  let activeHeapIndex = -1;

  function clear() {
    nodes = new Map();
    rootId = null;
    seq = 0;
    mode = "idle";
    heapValues = [];
    heapSize = 0;
    activeHeapIndex = -1;
    container.innerHTML = `<div class="struct-empty">Structure view idle — pick Merge, Quick, or Heap to see the call / heap tree.</div>`;
  }

  function enter(label, range) {
    mode = "recursion";
    const id = `n${seq++}`;
    const parent =
      [...nodes.values()].reverse().find((n) => n.status === "active")?.id ?? null;
    nodes.set(id, {
      id,
      label,
      range,
      parent,
      status: "active",
      children: [],
    });
    if (parent) nodes.get(parent).children.push(id);
    if (!rootId) rootId = id;
    renderRecursion();
    return id;
  }

  function exit(id) {
    const n = nodes.get(id);
    if (!n) return;
    n.status = "done";
    renderRecursion();
  }

  function setHeap(values, size, active = -1) {
    mode = "heap";
    heapValues = values.slice();
    heapSize = size;
    activeHeapIndex = active;
    renderHeap();
  }

  function layoutTree() {
    const levels = new Map();
    function walk(id, depth) {
      if (!levels.has(depth)) levels.set(depth, []);
      levels.get(depth).push(id);
      for (const c of nodes.get(id).children) walk(c, depth + 1);
    }
    if (rootId) walk(rootId, 0);

    const positions = new Map();
    const depthCount = levels.size || 1;
    const width = 320;
    const height = Math.max(160, depthCount * 56);
    for (const [depth, ids] of levels) {
      ids.forEach((id, i) => {
        const x = ((i + 1) / (ids.length + 1)) * width;
        const y = 28 + depth * 52;
        positions.set(id, { x, y });
      });
    }
    return { positions, width, height };
  }

  function renderRecursion() {
    if (!rootId) {
      container.innerHTML = `<div class="struct-empty">Building recursion tree…</div>`;
      return;
    }
    const { positions, width, height } = layoutTree();
    let lines = "";
    let circles = "";
    for (const n of nodes.values()) {
      if (!n.parent) continue;
      const a = positions.get(n.parent);
      const b = positions.get(n.id);
      if (!a || !b) continue;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="tree-edge" />`;
    }
    for (const n of nodes.values()) {
      const p = positions.get(n.id);
      if (!p) continue;
      circles += `
        <g class="tree-node is-${n.status}">
          <circle cx="${p.x}" cy="${p.y}" r="14" />
          <text x="${p.x}" y="${p.y + 4}" text-anchor="middle">${n.range}</text>
          <title>${n.label} ${n.range}</title>
        </g>`;
    }
    container.innerHTML = `
      <div class="struct-head">Recursion genealogy</div>
      <svg class="tree-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Recursion tree">
        ${lines}${circles}
      </svg>`;
  }

  function renderHeap() {
    if (!heapSize) {
      container.innerHTML = `<div class="struct-empty">Heap empty</div>`;
      return;
    }
    const depth = Math.floor(Math.log2(heapSize)) + 1;
    const width = 340;
    const height = Math.max(160, depth * 58);
    const pos = [];
    for (let i = 0; i < heapSize; i++) {
      const d = Math.floor(Math.log2(i + 1));
      const levelStart = 2 ** d - 1;
      const offset = i - levelStart;
      const count = 2 ** d;
      pos[i] = {
        x: ((offset + 1) / (count + 1)) * width,
        y: 26 + d * 52,
      };
    }
    let lines = "";
    let nodesSvg = "";
    for (let i = 0; i < heapSize; i++) {
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < heapSize) {
        lines += `<line x1="${pos[i].x}" y1="${pos[i].y}" x2="${pos[l].x}" y2="${pos[l].y}" class="tree-edge" />`;
      }
      if (r < heapSize) {
        lines += `<line x1="${pos[i].x}" y1="${pos[i].y}" x2="${pos[r].x}" y2="${pos[r].y}" class="tree-edge" />`;
      }
    }
    for (let i = 0; i < heapSize; i++) {
      const active = i === activeHeapIndex ? "is-active" : "is-done";
      nodesSvg += `
        <g class="tree-node ${active}">
          <circle cx="${pos[i].x}" cy="${pos[i].y}" r="14" />
          <text x="${pos[i].x}" y="${pos[i].y + 4}" text-anchor="middle">${heapValues[i]}</text>
          <title>index ${i}: ${heapValues[i]}</title>
        </g>`;
    }
    container.innerHTML = `
      <div class="struct-head">Live binary heap</div>
      <svg class="tree-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Heap tree">
        ${lines}${nodesSvg}
      </svg>`;
  }

  clear();
  return { clear, enter, exit, setHeap, get mode() { return mode; } };
}
