/* Dev-time graphics for the front page. Deterministic: no randomness. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#16130e', SOFT = '#4a4234', ACCENT = '#7a1420', PAPER = '#f6f1e6';

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ---- Hemicycle: the 350 seats of Spain's Congress, drawn as one undivided chamber ---- */
  (function hemicycle() {
    const svg = document.getElementById('hemicycle');
    if (!svg) return;
    const cx = 190, cy = 190;
    const rows = [22, 28, 34, 38, 44, 46, 48, 50, 40]; // 350 seats
    const total = rows.reduce((a, b) => a + b, 0);
    let seat = 0;
    const r0 = 26, step = 14;
    rows.forEach((n, ri) => {
      const r = r0 + ri * step;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (1 - (n === 1 ? 0.5 : i / (n - 1)));
        const x = cx + r * Math.cos(a);
        const y = cy - r * Math.sin(a) * 1.06;
        // one chamber, one colour: the seats are the ones being contested today
        el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 4.0, fill: INK, opacity: (0.30 + 0.55 * (ri / 8)).toFixed(2) }, svg);
        seat++;
      }
    });
  })();

  /* ---- Footer band: regions with story counts, from the day's data ---- */
  (function regions() {
    const host = document.getElementById('regions');
    if (!host) return;
    const counts = (window.DAY && window.DAY.regions) || [];
    counts.forEach(([name, n], i) => {
      if (i) host.appendChild(document.createTextNode(' · '));
      const dot = document.createElement('span');
      dot.className = 'rdot';
      const nm = document.createElement('span');
      nm.className = 'rname';
      nm.textContent = name;
      const ct = document.createElement('span');
      ct.className = 'rcount';
      ct.textContent = ' (' + n + ')';
      host.appendChild(dot); host.appendChild(nm); host.appendChild(ct);
    });
  })();
})();
