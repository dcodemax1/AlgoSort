/** Async sorting routines with optional structure + invariant hooks. */

async function markDone(arr, paint, ctrl, from = 0) {
  for (let i = from; i < arr.length; i++) {
    paint(i, "done");
  }
  await ctrl.wait(ctrl.delayMs() * 0.5);
}

function noop() {}

export async function bubbleSort(arr, hooks) {
  const { paint, swap, compare, ctrl, onInvariant = noop } = hooks;
  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      paint(j, "compare");
      paint(j + 1, "compare");
      compare(arr[j]);
      await ctrl.wait();
      if (arr[j] > arr[j + 1]) {
        paint(j, "swap");
        paint(j + 1, "swap");
        await ctrl.wait();
        swap(j, j + 1);
        swapped = true;
        await ctrl.wait();
      }
      paint(j, "idle");
      paint(j + 1, "idle");
    }
    paint(n - i - 1, "done");
    onInvariant({ sortedFrom: n - i - 1 });
    if (!swapped) break;
  }
  await markDone(arr, paint, ctrl);
  onInvariant({ sortedFrom: 0 });
}

export async function selectionSort(arr, hooks) {
  const { paint, swap, compare, ctrl, onInvariant = noop } = hooks;
  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    paint(i, "pivot");
    for (let j = i + 1; j < n; j++) {
      paint(j, "compare");
      compare(arr[j]);
      await ctrl.wait();
      if (arr[j] < arr[min]) {
        if (min !== i) paint(min, "idle");
        min = j;
        paint(min, "swap");
      } else {
        paint(j, "idle");
      }
    }
    if (min !== i) {
      paint(i, "swap");
      paint(min, "swap");
      await ctrl.wait();
      swap(i, min);
      await ctrl.wait();
    }
    paint(min, "idle");
    paint(i, "done");
    onInvariant({ sortedPrefix: i + 1 });
  }
  paint(n - 1, "done");
  onInvariant({ sortedPrefix: n });
}

export async function insertionSort(arr, hooks) {
  const { paint, setValue, compare, write, ctrl, onInvariant = noop } = hooks;
  const n = arr.length;
  paint(0, "done");
  onInvariant({ sortedPrefix: 0 });
  for (let i = 1; i < n; i++) {
    const key = arr[i];
    let j = i - 1;
    paint(i, "pivot");
    await ctrl.wait();
    while (j >= 0) {
      paint(j, "compare");
      compare(arr[j]);
      await ctrl.wait();
      if (arr[j] <= key) {
        paint(j, "done");
        break;
      }
      setValue(j + 1, arr[j]);
      write(arr[j]);
      paint(j + 1, "swap");
      await ctrl.wait();
      paint(j, "idle");
      j--;
    }
    setValue(j + 1, key);
    write(key);
    for (let k = 0; k <= i; k++) paint(k, "done");
    onInvariant({ sortedPrefix: i });
  }
}

export async function mergeSort(arr, hooks) {
  const { paint, setValue, compare, write, ctrl, tree, onInvariant = noop } = hooks;

  async function merge(l, m, r) {
    const left = arr.slice(l, m + 1);
    const right = arr.slice(m + 1, r + 1);
    let i = 0;
    let j = 0;
    let k = l;
    while (i < left.length && j < right.length) {
      paint(l + i, "compare");
      paint(m + 1 + j, "compare");
      compare(left[i]);
      await ctrl.wait();
      if (left[i] <= right[j]) {
        setValue(k, left[i]);
        write(left[i]);
        paint(k, "swap");
        i++;
      } else {
        setValue(k, right[j]);
        write(right[j]);
        paint(k, "swap");
        j++;
      }
      await ctrl.wait();
      paint(k, "idle");
      k++;
    }
    while (i < left.length) {
      setValue(k, left[i]);
      write(left[i]);
      paint(k, "swap");
      await ctrl.wait();
      paint(k, "idle");
      i++;
      k++;
    }
    while (j < right.length) {
      setValue(k, right[j]);
      write(right[j]);
      paint(k, "swap");
      await ctrl.wait();
      paint(k, "idle");
      j++;
      k++;
    }
    onInvariant({ l, r, merged: true });
  }

  async function sort(l, r) {
    const id = tree?.enter("mergeSort", `[${l},${r}]`);
    onInvariant({ l, r, merged: false });
    if (l >= r) {
      tree?.exit(id);
      return;
    }
    const m = (l + r) >> 1;
    await sort(l, m);
    await sort(m + 1, r);
    await merge(l, m, r);
    tree?.exit(id);
  }

  await sort(0, arr.length - 1);
  await markDone(arr, paint, ctrl);
}

export async function quickSort(arr, hooks) {
  const { paint, swap, compare, ctrl, tree, onInvariant = noop } = hooks;

  async function partition(lo, hi) {
    const pivot = arr[hi];
    paint(hi, "pivot");
    let i = lo;
    for (let j = lo; j < hi; j++) {
      paint(j, "compare");
      compare(arr[j]);
      await ctrl.wait();
      if (arr[j] < pivot) {
        paint(i, "swap");
        paint(j, "swap");
        await ctrl.wait();
        swap(i, j);
        await ctrl.wait();
        paint(i, "idle");
        paint(j, "idle");
        i++;
      } else {
        paint(j, "idle");
      }
    }
    paint(i, "swap");
    paint(hi, "swap");
    await ctrl.wait();
    swap(i, hi);
    await ctrl.wait();
    paint(i, "done");
    onInvariant({ lo, hi, p: i });
    return i;
  }

  async function sort(lo, hi) {
    const id = tree?.enter("quickSort", `[${lo},${hi}]`);
    if (lo >= hi) {
      if (lo === hi) paint(lo, "done");
      tree?.exit(id);
      return;
    }
    const p = await partition(lo, hi);
    await sort(lo, p - 1);
    await sort(p + 1, hi);
    tree?.exit(id);
  }

  await sort(0, arr.length - 1);
  await markDone(arr, paint, ctrl);
}

export async function heapSort(arr, hooks) {
  const { paint, swap, compare, ctrl, onHeap, onInvariant = noop } = hooks;
  const n = arr.length;

  async function heapify(size, i) {
    let largest = i;
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    paint(i, "pivot");
    onHeap?.(arr, size, i);
    if (l < size) {
      paint(l, "compare");
      compare(arr[l]);
      await ctrl.wait();
      if (arr[l] > arr[largest]) largest = l;
      paint(l, "idle");
    }
    if (r < size) {
      paint(r, "compare");
      compare(arr[r]);
      await ctrl.wait();
      if (arr[r] > arr[largest]) largest = r;
      paint(r, "idle");
    }
    if (largest !== i) {
      paint(i, "swap");
      paint(largest, "swap");
      await ctrl.wait();
      swap(i, largest);
      onHeap?.(arr, size, largest);
      onInvariant({ heapSize: size });
      await ctrl.wait();
      paint(i, "idle");
      paint(largest, "idle");
      await heapify(size, largest);
    } else {
      paint(i, "idle");
      onInvariant({ heapSize: size });
    }
  }

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    await heapify(n, i);
  }
  onInvariant({ heapSize: n });
  for (let i = n - 1; i > 0; i--) {
    paint(0, "swap");
    paint(i, "swap");
    await ctrl.wait();
    swap(0, i);
    paint(i, "done");
    onHeap?.(arr, i, 0);
    onInvariant({ heapSize: i });
    await ctrl.wait();
    await heapify(i, 0);
  }
  if (n) paint(0, "done");
  onHeap?.(arr, 0, -1);
}

export const SORT_META = {
  bubble: {
    name: "Bubble Sort",
    desc: "Repeatedly compare neighbors and swap until the array is ordered.",
    worst: "O(n²)",
    avg: "Θ(n²)",
    best: "Ω(n)",
    space: "O(1)",
    run: bubbleSort,
  },
  selection: {
    name: "Selection Sort",
    desc: "Find the minimum in the unsorted region and place it at the front.",
    worst: "O(n²)",
    avg: "Θ(n²)",
    best: "Ω(n²)",
    space: "O(1)",
    run: selectionSort,
  },
  insertion: {
    name: "Insertion Sort",
    desc: "Build a sorted prefix by inserting each next value into place.",
    worst: "O(n²)",
    avg: "Θ(n²)",
    best: "Ω(n)",
    space: "O(1)",
    run: insertionSort,
  },
  merge: {
    name: "Merge Sort",
    desc: "Divide the array, sort each half, then merge — watch the recursion genealogy grow.",
    worst: "O(n log n)",
    avg: "Θ(n log n)",
    best: "Ω(n log n)",
    space: "O(n)",
    run: mergeSort,
  },
  quick: {
    name: "Quick Sort",
    desc: "Partition around a pivot with a live recursion tree and partition invariant checks.",
    worst: "O(n²)",
    avg: "Θ(n log n)",
    best: "Ω(n log n)",
    space: "O(log n)",
    run: quickSort,
  },
  heap: {
    name: "Heap Sort",
    desc: "Build a max-heap and extract maxima — dual-view bars + live binary heap tree.",
    worst: "O(n log n)",
    avg: "Θ(n log n)",
    best: "Ω(n log n)",
    space: "O(1)",
    run: heapSort,
  },
};
