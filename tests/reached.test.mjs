// The play milestones the arcade counts. game.js needs a browser, so its call sites are checked in the
// source (tools/playthrough.cjs plays the rooms for real); the counting is checked directly.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {reached, roomEntered, roomSolved} from "../src/reached.js";

function listen(run) {
  const got = [];
  globalThis.window = new EventTarget();
  window.addEventListener("arcade:reached", (e) => got.push(e.detail));
  try { run(); } finally { delete globalThis.window; }
  return got;
}

test("the first, third and last rooms solved are announced, and no other", () => {
  const solved = {tribar: false, miu: false, scr: false, stair: false, list: false, godel: false};
  const per = Object.keys(solved).map((k) => { solved[k] = true; return listen(() => roomSolved(solved)); });
  assert.deepEqual(per, [["first-loop-solved"], [], ["three-loops-solved"], [], [], ["all-loops-solved"]]);
});

test("only the first room entered is announced, not the hall", () => {
  assert.deepEqual(listen(() => roomEntered("hub", new Set(["hub"]))), []);
  assert.deepEqual(listen(() => roomEntered("tri", new Set(["tri"]))), ["first-room-entered"]);
  assert.deepEqual(listen(() => roomEntered("hub", new Set(["tri", "hub"]))), []);
  assert.deepEqual(listen(() => roomEntered("tri", new Set(["hub", "tri"]))), ["first-room-entered"]);
  assert.deepEqual(listen(() => roomEntered("miu", new Set(["hub", "tri", "miu"]))), []);
});

test("game.js announces at each solve, at a new room and at the hall's loop", () => {
  const game = readFileSync(new URL("../src/game.js", import.meta.url), "utf8");
  for (const k of ["tribar", "miu", "scr", "stair", "list", "godel"]) {
    assert.ok(new RegExp(`state\\.solved\\.${k} = true;.*\\n +roomSolved\\(state\\.solved\\);`).test(game), k);
  }
  assert.ok(/state\.seenRooms\.add\(r\); save\(\);\n +roomEntered\(r, state\.seenRooms\);/.test(game));
  assert.ok(/state\.epilogue = true;\n +reached\("hall-loop-walked"\);/.test(game));
  assert.doesNotThrow(() => reached("hall-loop-walked"));
});
