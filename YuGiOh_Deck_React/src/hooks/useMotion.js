'use client';

import { useSyncExternalStore } from 'react';

/** Follows the visitor's system: false for "reduce motion" or "data saver". Used by the hover clips on the home page cards. */
const QUERY = '(prefers-reduced-motion: reduce)';

const subscribe = (listener) => {
    const mq = window.matchMedia(QUERY);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
};
const getSnapshot = () => !window.matchMedia(QUERY).matches && window.navigator.connection?.saveData !== true;

/** The server render (and first client render) answers false, so no clip loads before the page is ready. */
export function useMotionAllowed() {
    return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
