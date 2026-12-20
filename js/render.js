(function (global) {
  'use strict';
  const { toTimeString } = global.Model;

  const RIDER_COLORS = [
    '#2563eb', '#db2777', '#16a34a', '#d97706',
    '#7c3aed', '#0891b2', '#e11d48', '#65a30d',
  ];
  function riderColor(id) { return RIDER_COLORS[id % RIDER_COLORS.length]; }
  function escapeHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ================= Delivery table ================= */
  function renderDeliveryTable(deliveries, onDelete) {
    const tbody = document.querySelector('#delivery-table tbody');
    tbody.innerHTML = '';
    deliveries.forEach((d) => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' + escapeHtml(d.id) + '</td>' +
        '<td>' + escapeHtml(d.customerName) + '</td>' +
        '<td>' + escapeHtml(d.location) + '</td>' +
        '<td>' + toTimeString(d.startTime) + '</td>' +
        '<td>' + toTimeString(d.endTime) + '</td>' +
        '<td><button class="del-btn" type="button">Delete</button></td>';
      tr.querySelector('.del-btn').addEventListener('click', () => onDelete(d.id));
      tbody.appendChild(tr);
    });
  }

  /* ================= Sorted list ================= */
  function renderSortedList(sorted, currentIndex, result) {
    const ol = document.getElementById('sorted-list');
    ol.innerHTML = '';
    sorted.forEach((d, i) => {
      const li = document.createElement('li');
      if (currentIndex !== null) {
        if (i < currentIndex) li.className = 'done';
        else if (i === currentIndex) li.className = 'current';
      }
      let tag = '';
      if (result && result.steps[i]) {
        tag = '<span class="tag">Rider #' + (result.steps[i].reusedRider + 1) + '</span>';
      }
      li.innerHTML =
        '<b>' + escapeHtml(d.id) + '</b>' +
        '<span>' + escapeHtml(d.customerName) + '</span>' +
        '<span class="sub">' + toTimeString(d.startTime) + '\u2013' + toTimeString(d.endTime) + '</span>' +
        tag;
      ol.appendChild(li);
    });
  }

  /* ================= Heap tree (fixed clipping + dynamic layout) ================= */
  function renderHeap(heapArray, prevCount) {
    const host = document.getElementById('heap-view');
    host.innerHTML = '';
    if (!heapArray || heapArray.length === 0) {
      host.innerHTML = '<p class="hint">Heap is empty. Press Run.</p>';
      return;
    }

    // 1. Array chips (level-order, same as internal heap array)
    const arrWrap = document.createElement('div');
    arrWrap.className = 'heap-array';
    heapArray.forEach((node, i) => {
      const chip = document.createElement('span');
      chip.className = 'heap-chip' + (i === 0 ? ' root' : '');
      chip.textContent = 'R' + (node.rider + 1) + ' \u00B7 ' + toTimeString(node.free);
      chip.title = 'Heap index ' + i;
      arrWrap.appendChild(chip);
    });
    host.appendChild(arrWrap);

    // 2. Compute in-order tree positions using only the nodes that actually exist
    const n = heapArray.length;
    const levels = Math.floor(Math.log2(n)) + 1;
    const nodeR = 20;
    const padding = 30;
    const hGap = 58;
    const vGap = 64;

    const positions = new Array(n);
    let leafCounter = 0;

    (function place(i, depth) {
      if (i >= n) return;
      place(2 * i + 1, depth + 1);
      positions[i] = { x: leafCounter, y: depth };
      leafCounter++;
      place(2 * i + 2, depth + 1);
    })(0, 0);

    // Convert to pixel coordinates
    positions.forEach((p) => {
      p.x = p.x * hGap + padding;
      p.y = p.y * vGap + padding;
    });

    // Exact bounding box based on real used nodes
    const maxX = Math.max(...positions.map((p) => p.x));
    const maxY = Math.max(...positions.map((p) => p.y));
    const svgW = maxX + padding;
    const svgH = maxY + padding + nodeR;

    // 3. Build SVG
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + svgW + ' ' + svgH);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.style.width = '100%';
    svg.style.height = 'auto';
    svg.style.maxHeight = '320px';
    svg.style.display = 'block';

    // Edges (draw before nodes so circles sit on top)
    for (let i = 1; i < n; i++) {
      const parentIdx = Math.floor((i - 1) / 2);
      const a = positions[parentIdx];
      const b = positions[i];
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', a.x);
      line.setAttribute('y1', a.y);
      line.setAttribute('x2', b.x);
      line.setAttribute('y2', b.y);
      line.setAttribute('stroke', '#c9d2e3');
      line.setAttribute('stroke-width', '2');
      line.setAttribute('class', 'heap-edge');
      svg.appendChild(line);
    }

    // Nodes
    for (let i = 0; i < n; i++) {
      const pos = positions[i];
      const isRoot = i === 0;
      const isNew = prevCount !== undefined && i >= prevCount;

      const g = document.createElementNS(svgNS, 'g');
      g.setAttribute('class', 'heap-node' +
        (isRoot ? ' root' : '') +
        (isNew ? ' new' : ''));

      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', pos.x);
      circle.setAttribute('cy', pos.y);
      circle.setAttribute('r', nodeR);
      circle.setAttribute('fill', isRoot ? '#e8f0ff' : '#ffffff');
      circle.setAttribute('stroke', isRoot ? '#2563eb' : '#94a3b8');
      circle.setAttribute('stroke-width', '2');
      g.appendChild(circle);

      const t1 = document.createElementNS(svgNS, 'text');
      t1.setAttribute('x', pos.x);
      t1.setAttribute('y', pos.y - 2);
      t1.setAttribute('text-anchor', 'middle');
      t1.setAttribute('fill', '#1b2233');
      t1.setAttribute('font-size', '11');
      t1.setAttribute('font-weight', '700');
      t1.textContent = 'R' + (heapArray[i].rider + 1);
      g.appendChild(t1);

      const t2 = document.createElementNS(svgNS, 'text');
      t2.setAttribute('x', pos.x);
      t2.setAttribute('y', pos.y + 11);
      t2.setAttribute('text-anchor', 'middle');
      t2.setAttribute('fill', '#6b7488');
      t2.setAttribute('font-size', '10');
      t2.textContent = toTimeString(heapArray[i].free);
      g.appendChild(t2);

      svg.appendChild(g);
    }

    const wrap = document.createElement('div');
    wrap.className = 'heap-svg-wrap';
    wrap.appendChild(svg);
    host.appendChild(wrap);
  }

  /* ================= Timeline ================= */
  function renderTimeline(opts) {
    const { deliveries, assignments, dayStart, dayEnd, currentDeliveryId, maxOverlap } = opts;
    const host = document.getElementById('timeline');
    host.innerHTML = '';
    if (deliveries.length === 0) {
      host.innerHTML = '<p class="hint">No deliveries.</p>';
      return;
    }

    const isNarrow = window.innerWidth < 700;
    const PX_PER_MIN = isNarrow ? 2.0 : 3.0;
    const span = Math.max(60, dayEnd - dayStart);
    const width = Math.ceil(span * PX_PER_MIN) + 36;

    const inner = document.createElement('div');
    inner.className = 'timeline-inner';
    inner.style.width = width + 'px';

    // axis
    const axis = document.createElement('div');
    axis.className = 'timeline-axis';
    const tickStep = span > 480 ? 60 : (span > 240 ? 30 : 15);
    for (let m = dayStart; m <= dayEnd; m += tickStep) {
      const tick = document.createElement('div');
      tick.className = 'timeline-tick';
      tick.style.left = ((m - dayStart) * PX_PER_MIN) + 'px';
      tick.textContent = toTimeString(m);
      axis.appendChild(tick);
    }
    inner.appendChild(axis);

    // rows
    for (let r = 0; r < assignments.length; r++) {
      const row = document.createElement('div');
      row.className = 'timeline-row';
      const label = document.createElement('div');
      label.className = 'timeline-row-label';
      label.style.left = '4px';
      label.textContent = 'R' + (r + 1);
      row.appendChild(label);

      assignments[r].deliveries.forEach((d) => {
        const bar = document.createElement('div');
        bar.className = 'timeline-bar';
        bar.style.left = ((d.startTime - dayStart) * PX_PER_MIN) + 'px';
        bar.style.width = Math.max(16, (d.endTime - d.startTime) * PX_PER_MIN) + 'px';
        bar.style.background = riderColor(r);
        bar.textContent = d.id;
        bar.title = d.id + ' — ' + d.customerName + ' (' +
          toTimeString(d.startTime) + '–' + toTimeString(d.endTime) + ')';
        if (currentDeliveryId && d.id === currentDeliveryId) bar.classList.add('active');
        row.appendChild(bar);
      });
      inner.appendChild(row);
    }

    const cursor = document.createElement('div');
    cursor.className = 'timeline-cursor';
    inner.appendChild(cursor);
    host.appendChild(inner);

    // legend
    const legend = document.getElementById('timeline-legend');
    legend.innerHTML = '';
    assignments.forEach((ra) => {
      const item = document.createElement('span');
      item.className = 'legend-item';
      item.innerHTML =
        '<span class="legend-swatch" style="background:' + riderColor(ra.riderId) + '"></span>R' + (ra.riderId + 1);
      legend.appendChild(item);
    });

    // hover + touch inspection
    const hoverInfo = document.getElementById('hover-info');
    const maxInfo = document.getElementById('max-overlap');

    function inspectAt(clientX) {
      const rect = inner.getBoundingClientRect();
      const x = clientX - rect.left;
      const minute = Math.round(dayStart + x / PX_PER_MIN);
      cursor.style.display = 'block';
      cursor.style.left = ((minute - dayStart) * PX_PER_MIN) + 'px';
      const active = deliveries.filter((d) => d.startTime <= minute && minute < d.endTime);
      hoverInfo.textContent = toTimeString(minute) + ' — active: ' + active.length;
    }

    inner.addEventListener('mousemove', (ev) => inspectAt(ev.clientX));
    inner.addEventListener('mouseleave', () => {
      cursor.style.display = 'none';
      hoverInfo.textContent = 'Hover timeline to inspect';
    });

    // Touch support for mobile
    inner.addEventListener('touchstart', (ev) => {
      const t = ev.touches[0];
      if (t) inspectAt(t.clientX);
    }, { passive: true });
    inner.addEventListener('touchmove', (ev) => {
      const t = ev.touches[0];
      if (t) inspectAt(t.clientX);
    }, { passive: true });
    inner.addEventListener('touchend', () => {
      cursor.style.display = 'none';
      hoverInfo.textContent = 'Hover timeline to inspect';
    }, { passive: true });

    maxInfo.textContent = 'Max overlap: ' + maxOverlap;
  }

  /* ================= Results ================= */
  function renderResults(result) {
    const summary = document.getElementById('results-summary');
    const sched = document.getElementById('rider-schedule');
    const corr = document.getElementById('correctness');

    if (!result) {
      summary.innerHTML = '<p class="hint">Press Run to see results.</p>';
      sched.innerHTML = '';
      corr.innerHTML = '';
      return;
    }

    summary.innerHTML =
      'Riders needed: <strong>' + result.totalRiders + '</strong> ' +
      '&nbsp;·&nbsp; Max overlap: <strong>' + result.maxOverlap + '</strong>';

    sched.innerHTML = '';
    result.assignments.forEach((ra) => {
      const card = document.createElement('div');
      card.className = 'rider-card';
      card.style.borderLeftColor = riderColor(ra.riderId);
      const items = ra.deliveries.map((d) =>
        '<li><b>' + escapeHtml(d.id) + '</b> ' +
        toTimeString(d.startTime) + '–' + toTimeString(d.endTime) +
        ' <span class="sub">' + escapeHtml(d.location) + '</span></li>'
      ).join('');
      card.innerHTML =
        '<h3>Rider #' + (ra.riderId + 1) + '</h3><ul>' + items + '</ul>';
      sched.appendChild(card);
    });

    const v = global.Scheduler.validateNoOverlaps(result.assignments);
    corr.innerHTML = v.ok
      ? '<span class="badge ok">PASS</span> No overlapping deliveries.'
      : '<span class="badge bad">FAIL</span> Overlap on Rider #' + (v.riderId + 1);
  }

  /* ================= Complexity graph ================= */
  function renderComplexity() {
    const host = document.getElementById('complexity');
    host.innerHTML = '';

    const svgNS = 'http://www.w3.org/2000/svg';
    const W = 620, H = 260, pad = { l: 50, r: 20, t: 20, b: 40 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;

    const maxN = 64;
    const maxY = 64 * Math.log2(64); // ~384
    const xScale = (n) => pad.l + (n / maxN) * plotW;
    const yScale = (v) => pad.t + plotH - (v / maxY) * plotH;

    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);

    // grid lines
    for (let g = 0; g <= 4; g++) {
      const y = pad.t + (plotH / 4) * g;
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', pad.l); line.setAttribute('x2', pad.l + plotW);
      line.setAttribute('y1', y); line.setAttribute('y2', y);
      line.setAttribute('stroke', '#e6ebf5');
      svg.appendChild(line);
    }
    // axes
    const xAxis = document.createElementNS(svgNS, 'line');
    xAxis.setAttribute('x1', pad.l); xAxis.setAttribute('x2', pad.l + plotW);
    xAxis.setAttribute('y1', pad.t + plotH); xAxis.setAttribute('y2', pad.t + plotH);
    xAxis.setAttribute('stroke', '#94a3b8');
    svg.appendChild(xAxis);
    const yAxis = document.createElementNS(svgNS, 'line');
    yAxis.setAttribute('x1', pad.l); yAxis.setAttribute('x2', pad.l);
    yAxis.setAttribute('y1', pad.t); yAxis.setAttribute('y2', pad.t + plotH);
    yAxis.setAttribute('stroke', '#94a3b8');
    svg.appendChild(yAxis);

    // x ticks
    [0, 16, 32, 48, 64].forEach((n) => {
      const t = document.createElementNS(svgNS, 'text');
      t.setAttribute('x', xScale(n)); t.setAttribute('y', pad.t + plotH + 18);
      t.setAttribute('text-anchor', 'middle'); t.setAttribute('fill', '#6b7488');
      t.setAttribute('font-size', '11'); t.textContent = n;
      svg.appendChild(t);
    });

    // labels
    const xl = document.createElementNS(svgNS, 'text');
    xl.setAttribute('x', pad.l + plotW / 2); xl.setAttribute('y', H - 6);
    xl.setAttribute('text-anchor', 'middle'); xl.setAttribute('fill', '#6b7488');
    xl.setAttribute('font-size', '11'); xl.textContent = 'n (number of deliveries)';
    svg.appendChild(xl);
    const yl = document.createElementNS(svgNS, 'text');
    yl.setAttribute('x', 14); yl.setAttribute('y', pad.t + plotH / 2);
    yl.setAttribute('text-anchor', 'middle'); yl.setAttribute('fill', '#6b7488');
    yl.setAttribute('font-size', '11');
    yl.setAttribute('transform', 'rotate(-90 14 ' + (pad.t + plotH / 2) + ')');
    yl.textContent = 'operations';
    svg.appendChild(yl);

    // curves
    function plot(fn, color, dash) {
      let d = '';
      for (let n = 1; n <= maxN; n++) {
        const x = xScale(n), y = yScale(fn(n));
        d += (n === 1 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
      }
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', '2.2');
      if (dash) path.setAttribute('stroke-dasharray', dash);
      svg.appendChild(path);
    }

    // Upper bound: O(n log n) — sort + heap ops
    plot((n) => n * Math.log2(n + 1), '#2563eb');
    // Lower bound: Ω(n) — must read every delivery
    plot((n) => n, '#16a34a');
    // Practical: n log n / 2 (capped) — second bound for reference
    plot((n) => 0.5 * n * Math.log2(n + 1), '#7c3aed', '5 4');

    // legend
    const lg = document.createElement('div');
    lg.className = 'complexity-legend';
    lg.innerHTML =
      '<span class="legend-item"><span class="legend-swatch" style="background:#2563eb"></span>Upper bound O(n log n)</span>' +
      '<span class="legend-item"><span class="legend-swatch" style="background:#16a34a"></span>Lower bound Ω(n)</span>' +
      '<span class="legend-item"><span class="legend-swatch" style="background:#7c3aed"></span>½·n log n</span>';
    host.appendChild(svg);
    host.appendChild(lg);
  }

  global.Render = {
    riderColor, renderDeliveryTable, renderSortedList,
    renderHeap, renderTimeline, renderResults, renderComplexity,
  };
})(window);