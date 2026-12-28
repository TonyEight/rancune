/**
 * Drawing of each spoil, on a square of 24 units. One source for two uses: the object that floats in the
 * fight, and the small icon beside its name.
 */
export const GLYPHS = {
  // A knuckle bone.
  bone: "M6 3a3 3 0 0 1 3 3l9 9a3 3 0 1 1-1 5 3 3 0 0 1-2-3L6 8a3 3 0 1 1-2-4 3 3 0 0 1 2-1z",
  // A drop, open like an eye.
  blood: "M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13zm0 9-3 5 3 3 3-3z",
  // Three gusts.
  breath:
    "M2 6c5-4 8 2 13-1 3-2 5-3 7-3-1 6-6 7-10 6-4-1-6-2-10-2zM2 13c5-4 8 2 13-1 3-2 5-3 7-3-1 6-6 7-10 6-4-1-6-2-10-2zM2 20c5-4 8 2 13-1 3-2 5-3 7-3-1 6-6 7-10 6-4-1-6-2-10-2z",
  // A bell without a clapper, crossed out.
  hush: "M12 2a6 6 0 0 1 6 6c0 5 1 7 3 9H8L19 5l2 2L6 22l-2-2 3-3H3c2-2 3-4 3-9a6 6 0 0 1 6-6z",
  // Half a mask.
  face: "M4 4c5-2 11-2 16 0 1 8-2 15-8 18C6 19 3 12 4 4zm3 5c0 2 4 3 4 1S7 7 7 9zm10 0c0-2-4-1-4 1s4 1 4-1zm-8 7 3 3 3-3-3-1z",
  // A wick and its flame.
  wick: "M12 1c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1 1 2 2 2 3 1-2 1-5 1-8zM8 20h8v3H8z",
  // A reel of thread.
  thread:
    "M5 2h14v3h-3v14h3v3H5v-3h3V5H5zM9.5 8.500v1.700l5-1.700V6.800zM9.5 12.500v1.700l5-1.700v-1.700zM9.5 16.500v1.700l5-1.700v-1.700z",
  // A wing.
  wing: "M2 20C3 10 10 4 22 3c-1 3-3 4-6 5h4c-1 3-4 4-7 4h4c-2 3-5 4-8 4h3c-3 3-6 4-10 4z",
  // A mine about to burst.
  powder:
    "M12 1l1.5 5 4-3-1 5 5-1-3 4 5 1-5 2 3 4-5-1 1 5-4-3L12 23l-1.5-4-4 3 1-5-5 1 3-4-5-2 5-1-3-4 5 1-1-5 4 3zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  // Two rails, their sleepers.
  rail: "M8 1h2l-1 4h6l-1-4h2l5 22h-3l-1-5H7l-1 5H3zm.5 7L8 11h8l-.5-3zm-1 6-.5 2h10l-.5-2z",
  // An eye with a slit.
  gaze: "M1 12C5 5 19 5 23 12c-4 7-18 7-22 0zm11-5c-3 3-3 7 0 10 3-3 3-7 0-10zM11 1h2v3h-2zM4 3l2 3-1.5 1L2.5 4zm16 0 1.5 1-2 3L18 6z",
  // A torn stroke.
  ink: "M20 2c2 2-6 13-9 15l-4 1 1-4C10 10 18 0 20 2zM2 20c5-2 8 3 12 1 3-1 5-2 8 0v2c-4-2-6 1-10 1-4 0-6-3-10-2z",
  // A purse tied by a cord.
  purse: "M8 2h8l-2 4h-4zM7 7h10v2H7zm1 3h8c4 3 6 6 5 10-1 3-17 3-18 0-1-4 1-7 5-10zm3 3v2H9v2h2v3h2v-3h2v-2h-2v-2z",
  // A coin with a boat.
  obol: "M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zm0 2.500a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM6 13.500h12c-.5 3-2.5 4.5-6 4.500s-5.5-1.5-6-4.500zM12.5 5.500v6.500H17c0-3-1.5-5-4.5-6.500zM11 7.500V12H7.500c.5-2 1.5-3.5 3.5-4.500z",
  // One scale and its rings.
  scale:
    "M3 3h18c2 9-3 16-9 19C6 19 1 12 3 3zm2.7 2.500c-.6 6 1.7 10 6.3 13.5 4.6-3.5 6.9-7.5 6.3-13.500zM8.5 8h7c.2 3.5-1 5.7-3.5 8-2.5-2.3-3.7-4.5-3.5-8z",
  // A fang.
  fang: "M4 2c6 2 10 1 16 0 1 10-4 17-12 21 3-6 3-10 0-13-2-2-4-4-4-8z",
  // Two loops that hold each other.
  knot: "M8 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 2.700a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.600zM16 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 2.700a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.600z",
};
