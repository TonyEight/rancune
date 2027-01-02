/** The stage of the tests: nothing reaches a screen. */

/** A stage that takes every order and draws nothing. */
export const blank = () => {
  const list = () => Object.assign([], { count: 0, push: () => 0, add: () => 0 });
  const kept = { smashes: [], models: [], discs: [], faces: [], fx: list(), signs: list(), quality: 1, half: 9.8, aspect: 0.5 };
  return new Proxy(kept, { get: (o, k) => (k in o ? o[k] : () => [0, 0, 0]), set: (o, k, v) => ((o[k] = v), true) });
};
