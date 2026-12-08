"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * True once the component has hydrated in the browser.
 *
 * Until then the browser can still submit the raw <form> on its own, and a native submit sends
 * every field as a GET query string: a password typed into the form would land in the URL, the
 * browser history, the server's access log and the Referer of the next request. Submit buttons
 * stay disabled until this is true, which also blocks the browser's implicit submission.
 *
 * The server snapshot is false and the client snapshot is true, so the first client render after
 * hydration flips it without a state update in an effect.
 */
export function useMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
