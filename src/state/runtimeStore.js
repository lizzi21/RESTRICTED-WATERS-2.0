import { useSyncExternalStore } from 'react';

let snapshot = {
  playing: false,
  step: -1,
  fishIndex: 0,
  activeNote: '',
  error: '',
};
const listeners = new Set();

export const runtimeStore = {
  getSnapshot: () => snapshot,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  patch(partial) {
    snapshot = { ...snapshot, ...partial };
    listeners.forEach((listener) => listener());
  },
};

export function useRuntime() {
  return useSyncExternalStore(runtimeStore.subscribe, runtimeStore.getSnapshot, runtimeStore.getSnapshot);
}
