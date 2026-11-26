export function createStats(els) {
  let comparisons = 0;
  let writes = 0;

  function render() {
    els.comparisons.textContent = String(comparisons);
    els.writes.textContent = String(writes);
  }

  return {
    reset() {
      comparisons = 0;
      writes = 0;
      render();
      els.status.textContent = "Idle";
    },
    compare(n = 1) {
      comparisons += n;
      render();
    },
    write(n = 1) {
      writes += n;
      render();
    },
    setStatus(text) {
      els.status.textContent = text;
    },
    setComplexity({ worst, avg, best, space }) {
      els.worst.textContent = worst;
      els.avg.textContent = avg;
      els.best.textContent = best;
      els.space.textContent = space;
    },
  };
}
