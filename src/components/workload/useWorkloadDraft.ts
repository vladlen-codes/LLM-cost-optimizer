"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { INITIAL_DRAFT, parseDraft, serializeDraft, type DraftLine } from "./draft";

/**
 * Form state that survives page reloads, backed by localStorage.
 *
 * The server (and the first client render) sees INITIAL_DRAFT, then React swaps
 * in the stored draft after hydration, so there is no hydration mismatch. Writes
 * go to an in-memory copy first, so the form still works if storage is blocked
 * (private mode, quota exceeded); it just won't survive a reload.
 */

const STORAGE_KEY = "workload-draft";

/** Last known serialised draft. `undefined` means not read from storage yet. */
let snapshot: string | null | undefined;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent) {
  // Another tab edited the draft.
  if (event.key !== STORAGE_KEY) return;
  snapshot = event.newValue;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): string | null {
  if (snapshot === undefined) {
    try {
      snapshot = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      snapshot = null;
    }
  }
  return snapshot;
}

function getServerSnapshot(): null {
  return null;
}

function write(value: string | null) {
  snapshot = value;
  try {
    if (value === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Storage unavailable: keep the in-memory copy.
  }
  emit();
}

export function useWorkloadDraft() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const lines = useMemo(() => parseDraft(raw) ?? INITIAL_DRAFT, [raw]);

  /** Functional update: always applied to the latest stored lines, never a stale render. */
  const updateLines = useCallback(
    (update: (current: readonly DraftLine[]) => readonly DraftLine[]) => {
      const current = parseDraft(getSnapshot()) ?? INITIAL_DRAFT;
      write(serializeDraft(update(current)));
    },
    [],
  );

  const reset = useCallback(() => write(null), []);

  return { lines, updateLines, reset };
}
