(function () {
  'use strict';
  const { toMinutes, makeDelivery } = window.Model;

  const state = {
    deliveries: [],
    result: null,
    stepIndex: -1,
    playing: false,
    playTimer: null,
    prevHeapCount: 0,
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    form: $('order-form'),
    fId: $('f-id'), fCustomer: $('f-customer'), fLocation: $('f-location'),
    fStart: $('f-start'), fEnd: $('f-end'),
    formError: $('form-error'),
    btnSample: $('btn-sample'), btnClear: $('btn-clear'),
    btnRun: $('btn-run'), btnPrev: $('btn-prev'), btnNext: $('btn-next'),
    btnPlay: $('btn-play'), btnReset: $('btn-reset'),
    speed: $('speed'),
    stepMessage: $('step-message'),
  };

  /* ---------- render pipeline ---------- */
  function renderAll() {
    Render.renderDeliveryTable(state.deliveries, deleteDelivery);

    if (state.result) {
      const cur = state.stepIndex >= 0 ? state.stepIndex : null;
      Render.renderSortedList(state.result.sorted, cur, state.result);
    } else {
      Render.renderSortedList(Scheduler.sortDeliveries(state.deliveries), null, null);
    }
    renderSnapshot();
  }

  function currentSnapshot() {
    if (!state.result || state.stepIndex < 0) return null;
    return state.result.steps[state.stepIndex];
  }

  function renderSnapshot() {
    const snap = currentSnapshot();
    const hasResult = !!state.result;

    // heap (only when a step is active; otherwise show final? show empty)
    if (hasResult && snap) {
      Render.renderHeap(snap.heapArray, state.prevHeapCount);
      state.prevHeapCount = snap.heapArray.length;
    } else if (hasResult && state.stepIndex === -1) {
      Render.renderHeap([], 0);
      state.prevHeapCount = 0;
    } else {
      Render.renderHeap([], 0);
    }

    // timeline
    const dayStart = dayMin();
    const dayEnd = dayMax();
    const assignments = hasResult && snap ? snap.assignmentsSnapshot : [];
    Render.renderTimeline({
      deliveries: hasResult ? state.result.sorted
                            : Scheduler.sortDeliveries(state.deliveries),
      assignments: assignments,
      dayStart, dayEnd,
      currentDeliveryId: snap ? snap.delivery.id : null,
      maxOverlap: hasResult ? state.result.maxOverlap
                            : Scheduler.maxOverlap(state.deliveries),
    });

    // results
    Render.renderResults(hasResult ? state.result : null);

    // step message
    if (!hasResult) {
      els.stepMessage.textContent = 'Press Run to start the simulation.';
    } else if (!snap) {
      els.stepMessage.textContent = 'Ready — ' + state.result.steps.length + ' steps. Press Next or Play.';
    } else {
      els.stepMessage.textContent =
        'Step ' + (state.stepIndex + 1) + '/' + state.result.steps.length + ' — ' + snap.action;
      els.stepMessage.classList.remove('flash');
      void els.stepMessage.offsetWidth;
      els.stepMessage.classList.add('flash');
    }

    updateControls();
  }

  function updateControls() {
    const total = state.result ? state.result.steps.length : 0;
    const hasResult = !!state.result;
    els.btnRun.disabled = state.deliveries.length === 0;
    els.btnPrev.disabled = !hasResult || state.stepIndex < 0;
    els.btnNext.disabled = !hasResult || state.stepIndex >= total - 1;
    els.btnPlay.disabled = !hasResult || total === 0;
    els.btnReset.disabled = !hasResult;
    els.btnPlay.textContent = state.playing ? '\u23F8 Pause' : '\u25B6 Play';
  }

  /* ---------- actions ---------- */
  function addDelivery(ev) {
    ev.preventDefault();
    els.formError.textContent = '';
    const id = els.fId.value.trim();
    const customer = els.fCustomer.value.trim();
    const location = els.fLocation.value.trim();
    const startStr = els.fStart.value, endStr = els.fEnd.value;
    if (!id || !customer || !location || !startStr || !endStr) {
      els.formError.textContent = 'Fill all fields.';
      return;
    }
    if (state.deliveries.some((d) => d.id === id)) {
      els.formError.textContent = 'Duplicate ID.';
      return;
    }
    const s = toMinutes(startStr), e = toMinutes(endStr);
    if (e <= s) { els.formError.textContent = 'End must be after start.'; return; }
    state.deliveries.push(makeDelivery(id, customer, location, s, e));
    els.form.reset(); els.fStart.value = '09:00'; els.fEnd.value = '10:00';
    resetRun(); renderAll();
  }

  function deleteDelivery(id) {
    state.deliveries = state.deliveries.filter((d) => d.id !== id);
    resetRun(); renderAll();
  }
  function setDeliveries(list) {
    state.deliveries = list;
    resetRun(); renderAll();
  }
  function resetRun() {
    stopPlayback();
    state.result = null; state.stepIndex = -1; state.prevHeapCount = 0;
  }
  function runScheduler() {
    if (state.deliveries.length === 0) return;
    state.result = Scheduler.schedule(state.deliveries);
    state.stepIndex = -1;
    state.prevHeapCount = 0;
    renderAll();
  }
  function stepForward() {
    if (!state.result) return;
    if (state.stepIndex < state.result.steps.length - 1) {
      state.stepIndex++; renderAll();
    } else stopPlayback();
  }
  function stepBackward() {
    if (!state.result) return;
    if (state.stepIndex >= 0) { state.stepIndex--; renderAll(); }
  }
  function resetToStart() { stopPlayback(); state.stepIndex = -1; state.prevHeapCount = 0; renderAll(); }

  function togglePlay() {
    if (!state.result) return;
    if (state.playing) { stopPlayback(); return; }
    if (state.stepIndex >= state.result.steps.length - 1) state.stepIndex = -1;
    state.playing = true; updateControls(); scheduleNextTick();
  }
  function scheduleNextTick() {
    if (!state.playing) return;
    const speed = Number(els.speed.value);
    const delay = 1400 - speed * 120;
    state.playTimer = setTimeout(() => {
      if (!state.playing) return;
      if (state.stepIndex < state.result.steps.length - 1) {
        state.stepIndex++; renderAll(); scheduleNextTick();
      } else stopPlayback();
    }, delay);
  }
  function stopPlayback() {
    state.playing = false;
    if (state.playTimer) { clearTimeout(state.playTimer); state.playTimer = null; }
    updateControls();
  }

  function dayMin() {
    if (state.deliveries.length === 0) return 9 * 60;
    return Math.min(...state.deliveries.map((d) => d.startTime));
  }
  function dayMax() {
    if (state.deliveries.length === 0) return 12 * 60;
    return Math.max(...state.deliveries.map((d) => d.endTime));
  }

  /* ---------- wiring ---------- */
  els.form.addEventListener('submit', addDelivery);
  els.btnSample.addEventListener('click', () => setDeliveries(Model.getSampleDeliveries()));
  els.btnClear.addEventListener('click', () => setDeliveries([]));
  els.btnRun.addEventListener('click', runScheduler);
  els.btnNext.addEventListener('click', stepForward);
  els.btnPrev.addEventListener('click', stepBackward);
  els.btnReset.addEventListener('click', resetToStart);
  els.btnPlay.addEventListener('click', togglePlay);

  /* ---------- boot ---------- */
  Render.renderComplexity();
  setDeliveries(Model.getSampleDeliveries());
})();