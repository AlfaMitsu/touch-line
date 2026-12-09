"use client";
import { useEffect, useState } from "react";
import { at, stamp } from "./football";
const cache = new Map();
const inflight = new Map();
const listeners = new Map();
async function json(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
function publish(key, value) {
  cache.set(key, value);
  listeners.get(key)?.forEach((fn) => fn(value));
}
async function refresh(key, file, url, ttl, transform) {
  if (inflight.has(key) || Date.now() < (cache.get(key)?.next || 0)) return;
  inflight.set(key, true);
  try {
    if (!cache.get(key)?.data && file) {
      try {
        publish(key, {
          data: await json("/data/" + file + ".json"),
          label: "Saved " + stamp,
          stale: false,
          staleSince: null,
        });
      } catch {}
    }
    const data = url ? transform(await json(url)) : cache.get(key)?.data;
    if (!data) throw Error("Feed unavailable");
    publish(key, {
      data,
      label: url ? "Updated " + at(new Date()) + " UTC" : "Saved " + stamp,
      stale: false,
      staleSince: null,
      next: Date.now() + ttl,
    });
  } catch {
    const previous = cache.get(key);
    publish(key, {
      ...(previous || { data: null, label: "Feed unavailable" }),
      stale: true,
      staleSince: previous?.staleSince || new Date().toISOString(),
      next: Date.now() + 60000,
    });
  } finally {
    inflight.delete(key);
  }
}
const identity = (value) => value;
export function useFeed(file, url, ttl = 180000, transform = identity) {
  const key = [file, url].join("|");
  const [state, setState] = useState(null);
  useEffect(() => {
    const notify = (value) => setState({ key, value });
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key).add(notify);
    if (cache.has(key)) notify(cache.get(key));
    const update = () => {
      if (!document.hidden) refresh(key, file, url, ttl, transform);
    };
    update();
    const timer = setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      listeners.get(key).delete(notify);
      if (!listeners.get(key).size) listeners.delete(key);
    };
  }, [key, file, url, ttl, transform]);
  return state?.key === key ? state.value : { data: null, label: "Loading…" };
}
