(function (global) {
  'use strict';
  const { toTimeString } = global.Model;

  function sortDeliveries(deliveries) {
    return deliveries.slice().sort((a, b) => {
      if (a.startTime !== b.startTime) return a.startTime - b.startTime;
      return a.endTime - b.endTime;
    });
  }

  function maxOverlap(deliveries) {
    const events = [];
    for (const d of deliveries) {
      events.push({ t: d.startTime, delta: 1 });
      events.push({ t: d.endTime, delta: -1 });
    }
    events.sort((a, b) => a.t - b.t || a.delta - b.delta);
    let cur = 0, max = 0;
    for (const ev of events) { cur += ev.delta; if (cur > max) max = cur; }
    return max;
  }

  function validateNoOverlaps(assignments) {
    for (const ra of assignments) {
      for (let i = 1; i < ra.deliveries.length; i++) {
        if (ra.deliveries[i - 1].endTime > ra.deliveries[i].startTime) {
          return { ok: false, riderId: ra.riderId };
        }
      }
    }
    return { ok: true, riderId: null };
  }

  function schedule(deliveries) {
    const sorted = sortDeliveries(deliveries);
    const heap = new global.MinHeap();
    const assignments = [];
    const steps = [];

    for (let k = 0; k < sorted.length; k++) {
      const d = sorted[k];
      const topBefore = heap.isEmpty() ? null : Object.assign({}, heap.top());
      let reusedRider = null;
      let action;

      if (!heap.isEmpty() && heap.top().free <= d.startTime) {
        const node = heap.pop();
        reusedRider = node.rider;
        assignments[node.rider].deliveries.push(d);
        node.free = d.endTime;
        heap.push(node);
        action = 'Rider #' + (node.rider + 1) + ' free at ' +
                 toTimeString(topBefore.free) + ' \u2264 ' +
                 toTimeString(d.startTime) + ' \u2192 reuse Rider #' +
                 (node.rider + 1);
      } else {
        const newRiderId = assignments.length;
        assignments.push({ riderId: newRiderId, deliveries: [d] });
        heap.push({ rider: newRiderId, free: d.endTime });
        reusedRider = newRiderId;
        if (topBefore) {
          action = 'Earliest rider free at ' +
                   toTimeString(topBefore.free) + ' > ' +
                   toTimeString(d.startTime) + ' \u2192 create Rider #' +
                   (newRiderId + 1);
        } else {
          action = 'Heap empty \u2192 create Rider #' + (newRiderId + 1);
        }
      }

      steps.push({
        index: k,
        delivery: d,
        action: action,
        reusedRider: reusedRider,
        heapArray: heap.toArray(),
        assignmentsSnapshot: assignments.map((ra) => ({
          riderId: ra.riderId,
          deliveries: ra.deliveries.slice(),
        })),
        ridersCount: assignments.length,
        isNewRider: topBefore === null || topBefore.free > d.startTime,
      });
    }

    return {
      sorted: sorted,
      assignments: assignments,
      steps: steps,
      totalRiders: assignments.length,
      maxOverlap: maxOverlap(sorted),
    };
  }

  global.Scheduler = { sortDeliveries, schedule, validateNoOverlaps, maxOverlap };
})(window);