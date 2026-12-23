// Play milestones: the page announces each one as an "arcade:reached" event, which only the arcade
// listens for. The game calls these as something is done in play, never for a loaded save. They never
// throw.
export function reached(id) {
  try { globalThis.window?.dispatchEvent(new CustomEvent("arcade:reached", {detail: id})); } catch (e) { /* never into the game */ }
}

/** A room has just been solved: solved is state.solved. */
export function roomSolved(solved) {
  const all = Object.values(solved), n = all.filter(Boolean).length;
  if (n === 1) reached("first-loop-solved");
  if (n === 3) reached("three-loops-solved");
  if (n === all.length) reached("all-loops-solved");
}

const isRoom = (r) => r !== "hub" && r !== "out";  // the hall and the passage aren't rooms

/** r has just been seen for the first time: seen is state.seenRooms, with r in it. */
export function roomEntered(r, seen) {
  if (isRoom(r) && [...seen].filter(isRoom).length === 1) reached("first-room-entered");
}
