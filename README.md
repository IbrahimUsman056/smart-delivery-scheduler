# Smart Delivery Scheduler

A single-page web simulator for the **Interval Partitioning** greedy algorithm, visualized with a live **Min-Heap tree** and an interactive **Gantt timeline**.

> **DAA Semester Project** — Abdulrafay, Ibrahim, Abdul Ghani, Abdullah  
> Course: CS 332 — Design and Analysis of Algorithms

---

## Overview

Given a set of delivery orders, each with a start time and an end time, the goal is to assign every delivery to a rider so that:

- no rider has two overlapping deliveries, and
- the **total number of riders used is minimized**.

This is the classic **interval partitioning** problem. The greedy strategy sorts deliveries by start time and always reuses the rider who becomes free earliest—using a **Min-Heap** keyed by each rider's next available time. The number of riders produced equals the **maximum number of deliveries active at the same time**, which is provably optimal.

---

## Features

- **Order input** — add/delete deliveries with validation (start must precede end, unique IDs).
- **Default dataset** — 14 overlapping deliveries spanning 09:00–12:30 for a meaningful demo.
- **Step-by-step visualizer** — Run, Prev, Next, Play/Pause, Reset, and a speed slider.
- **Min-Heap tree diagram** — live SVG binary tree plus the underlying heap array.
- **Timeline (Gantt)** — one row per rider, colour-coded bars, hover/touch inspection, and live max-overlap counter.
- **Sorted order list** — highlights the current delivery and tags each with its assigned rider.
- **Results panel** — total riders, max overlap, rider-wise schedule, and a PASS/FAIL overlap check.
- **Time complexity graph** — plots the upper bound `O(n log n)` and lower bound `Ω(n)`.
- **Light theme, mobile-friendly** — responsive layout, touch support, and large tap targets.

---

## Algorithm

1. **Sort** all deliveries by `startTime` ascending (tie-break by `endTime`).
2. Maintain a **Min-Heap** of riders ordered by `availableTime` (the end time of their last delivery).
3. For each delivery `d`:
   - If the heap is non-empty and the earliest-free rider has `availableTime ≤ d.startTime`, **pop** that rider, assign `d`, and push it back with `availableTime = d.endTime`.
   - Otherwise, **create a new rider**, assign `d`, and push the new rider into the heap.
4. The number of riders created is the optimal rider count.

The heap provides `O(log n)` insertion/extraction, giving an overall `O(n log n)` runtime dominated by sorting and heap operations.

---

## Correctness

For every step, the scheduler reuses a rider only when their `availableTime ≤ startTime` of the next delivery, so no assigned pair on the same rider can overlap. Because the greedy choice always picks the earliest-free rider, the number of riders used is bounded below by the maximum simultaneous overlap, and the algorithm matches this bound.

The UI's **Correctness Check** verifies the invariant on the final schedule:

- **PASS** — no overlapping deliveries on any rider.
- **FAIL** — an overlap was found (should never occur with valid input).

---

## Project Structure

```text
smart-delivery-scheduler/
├── index.html          # Page structure (simulation top, input bottom)
├── css/
│   └── style.css       # Light theme, responsive layout, animations
├── js/
│   ├── heap.js         # Array-based Min-Heap (push/pop/heapify)
│   ├── model.js        # Delivery model, time utils, sample dataset
│   ├── scheduler.js    # Greedy interval partitioning + step snapshots
│   ├── render.js       # Tables, heap tree, timeline, results, complexity graph
│   └── app.js          # State, events, playback controller
└── README.md
```

## Team
- Abdulrafay
- Ibrahim
- Abdul Ghani
- Abdullah
