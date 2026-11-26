function isSorted(arr, lo, hi) {
  for (let i = lo; i < hi; i++) {
    if (arr[i] > arr[i + 1]) return false;
  }
  return true;
}

function isMaxHeap(arr, heapSize) {
  for (let i = 0; i < heapSize; i++) {
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    if (l < heapSize && arr[i] < arr[l]) return false;
    if (r < heapSize && arr[i] < arr[r]) return false;
  }
  return true;
}

/** Formal runtime invariant checks — rare in public visualizers. */
export function evaluateInvariant(algo, arr, ctx = {}) {
  const n = arr.length;

  switch (algo) {
    case "bubble": {
      const sortedFrom = ctx.sortedFrom ?? n;
      const ok = isSorted(arr, sortedFrom, n - 1);
      return {
        name: "Suffix sorted",
        detail: `A[${sortedFrom}..${n - 1}] non-decreasing`,
        ok,
      };
    }
    case "selection": {
      const prefix = ctx.sortedPrefix ?? 0;
      const sortedOk = prefix <= 1 || isSorted(arr, 0, prefix - 1);
      let placeOk = true;
      for (let i = 0; i < prefix; i++) {
        for (let j = prefix; j < n; j++) {
          if (arr[i] > arr[j]) placeOk = false;
        }
      }
      return {
        name: "Selection prefix",
        detail: `A[0..${prefix}) finalized & ≤ remaining`,
        ok: sortedOk && placeOk,
      };
    }
    case "insertion": {
      const prefix = ctx.sortedPrefix ?? 0;
      const ok = prefix <= 0 || isSorted(arr, 0, prefix);
      return {
        name: "Insertion prefix",
        detail: `A[0..${prefix}] is sorted`,
        ok,
      };
    }
    case "merge": {
      const { l = 0, r = n - 1, merged = false } = ctx;
      if (!merged) {
        return {
          name: "Divide phase",
          detail: `Working on range [${l}, ${r}]`,
          ok: true,
        };
      }
      const ok = isSorted(arr, l, r);
      return {
        name: "Merged run sorted",
        detail: `A[${l}..${r}] sorted after merge`,
        ok,
      };
    }
    case "quick": {
      const { lo = 0, hi = n - 1, p = -1 } = ctx;
      if (p < 0) {
        return {
          name: "Partition pending",
          detail: `Range [${lo}, ${hi}]`,
          ok: true,
        };
      }
      const pivot = arr[p];
      let ok = true;
      for (let i = lo; i < p; i++) if (arr[i] > pivot) ok = false;
      for (let i = p + 1; i <= hi; i++) if (arr[i] < pivot) ok = false;
      return {
        name: "Pivot partition",
        detail: `A[${lo}..${p}) ≤ ${pivot} ≤ A(${p}..${hi}]`,
        ok,
      };
    }
    case "heap": {
      const heapSize = ctx.heapSize ?? n;
      const ok = isMaxHeap(arr, heapSize);
      return {
        name: "Max-heap property",
        detail: `parent ≥ children for heapSize=${heapSize}`,
        ok,
      };
    }
    default:
      return { name: "—", detail: "No invariant", ok: true };
  }
}

export function createInvariantPanel(el) {
  return {
    reset() {
      el.innerHTML = `
        <div class="inv-card">
          <p class="inv-label">Invariant Sentinel</p>
          <p class="inv-status muted">Waiting for run…</p>
        </div>`;
    },
    show(result, checks = 0, fails = 0) {
      el.innerHTML = `
        <div class="inv-card ${result.ok ? "is-pass" : "is-fail"}">
          <p class="inv-label">Invariant Sentinel</p>
          <p class="inv-name">${result.name}</p>
          <p class="inv-detail">${result.detail}</p>
          <p class="inv-status">${result.ok ? "PASS" : "FAIL"} · checks ${checks} · fails ${fails}</p>
        </div>`;
    },
  };
}
