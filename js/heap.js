(function (global) {
  'use strict';

  class MinHeap {
    constructor(compare) {
      this._heap = [];
      this._compare = compare || function (a, b) { return a.free - b.free; };
    }
    get size() { return this._heap.length; }
    isEmpty() { return this._heap.length === 0; }
    top() {
      if (this.isEmpty()) throw new Error('MinHeap is empty');
      return this._heap[0];
    }
    push(value) {
      this._heap.push(value);
      this._heapifyUp(this._heap.length - 1);
    }
    pop() {
      if (this.isEmpty()) throw new Error('MinHeap is empty');
      const top = this._heap[0];
      const last = this._heap.pop();
      if (this._heap.length > 0) {
        this._heap[0] = last;
        this._heapifyDown(0);
      }
      return top;
    }
    toArray() {
      return this._heap.map(function (x) { return Object.assign({}, x); });
    }
    _heapifyUp(index) {
      let i = index;
      while (i > 0) {
        const parent = Math.floor((i - 1) / 2);
        if (this._compare(this._heap[i], this._heap[parent]) < 0) {
          [this._heap[i], this._heap[parent]] = [this._heap[parent], this._heap[i]];
          i = parent;
        } else break;
      }
    }
    _heapifyDown(index) {
      const size = this._heap.length;
      let i = index;
      while (true) {
        const left = 2 * i + 1;
        const right = 2 * i + 2;
        let smallest = i;
        if (left < size && this._compare(this._heap[left], this._heap[smallest]) < 0) smallest = left;
        if (right < size && this._compare(this._heap[right], this._heap[smallest]) < 0) smallest = right;
        if (smallest !== i) {
          [this._heap[i], this._heap[smallest]] = [this._heap[smallest], this._heap[i]];
          i = smallest;
        } else break;
      }
    }
  }

  global.MinHeap = MinHeap;
})(window);