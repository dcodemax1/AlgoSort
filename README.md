# AlgoViz — Algorithm Visualizer

Interactive visualizer for **sorting**, **race arena**, **searching**, and **pathfinding** — with several features you rarely see on public visualizer sites.

## Unique / advanced features

### 1. Invariant Sentinel
While a sort runs, AlgoViz continuously checks **formal algorithm invariants** (e.g. “suffix is sorted”, “pivot partition holds”, “max-heap property”) and shows live **PASS / FAIL** with check counts. Most demos only animate colors — this proves the algorithm’s properties at runtime.

### 2. Live structure views
- **Recursion genealogy tree** for Merge Sort & Quick Sort (call frames appear/resolve as SVG)
- **Live binary heap tree** for Heap Sort (nodes update as heapify runs)

### 3. Race Arena
Two algorithms run **concurrently** on the **same seeded array**, interleaved on one scheduler. Finish-order winner, per-lane ops counters, and an **ops-over-time chart**.

### 4. Reproducible seeds + share links
Deterministic Mulberry32 PRNG. Copy a share URL (`?s=...`) to recreate the exact mode, algorithms, size, and seed.

### 5. Optional sonification
Web Audio tones mapped to compare/write intensity.

## Modes

| Mode | Algorithms |
|------|------------|
| Sorting | Bubble, Selection, Insertion, Merge, Quick, Heap |
| Race Arena | Any two sorts head-to-head |
| Searching | Linear, Binary |
| Pathfinding | BFS, DFS, Dijkstra |

Also: pause / resume / step, speed control, array presets, complexity panel.

## Tech

- Vite + vanilla ES modules
- Cancelable async visualization controller
- No framework lock-in

## Run locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Deploy

Vercel-ready (`vercel.json` → Vite `dist`).

## Resume blurb

> **AlgoViz** — Multi-mode algorithm visualizer with a rare **Invariant Sentinel**, live recursion/heap structure views, concurrent **Race Arena** with ops charts, deterministic shareable seeds, and Web Audio sonification; Vite + Vercel.
