// media.json is the README's pictures as a script: poses and button presses, run in the page by
// darkroom. Runs each shot's script here against the real puzzle rules (no browser, no pictures), so
// a renamed button or a puzzle that changed can't quietly leave the pictures impossible to retake.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as World from "../src/world.js";
import * as Diag from "../src/diagonal.js";
import * as Prover from "../src/prover.js";

const {shots} = JSON.parse(readFileSync(new URL("../media.json", import.meta.url), "utf8"));
const ids = (rows) => rows.map(([id]) => id);
const BUTTONS = new Set([...ids(World.BUTTONS), ...ids(World.ANSWERS), ...ids(World.TOP_ANSWERS), ...ids(World.SWITCHES),
  ...ids(Diag.QUESTION), ...ids(World.PKEYS), ...Prover.ANSWER_IDS, "declare"]);

// The parts of window.__tangle the shots use: the List's switches and the Prover's desk.
function fakeGame() {
  const prv = {fed: [], blank: Prover.START, ran: []}, diag = {guess: Array(Diag.N).fill(0), list: Diag.START};
  let presses = 0;
  return {state: {prv, diag}, card() {}, press(id) {
    assert.ok(BUTTONS.has(id), `no button is called ${id}`);
    assert.ok(++presses < 200, "pressing without end");
    if (/^t\d$/.test(id)) diag.guess[Number(id.slice(1))] ^= 1;
    if (id === "gten" || id === "gone") prv.blank = Prover.turn(prv.blank, id === "gten" ? "tens" : "ones");
    if (/^g\d+$/.test(id)) {
      const n = Number(id.slice(1)), r = Prover.feed(n, prv.blank, prv.fed);
      assert.notEqual(r.kind, "refused", r.message);
      if (n !== Prover.SELF) prv.fed.push(n);
      prv.ran.push(n);
    }
  }};
}

function play(shot) {
  const game = fakeGame(), dr = {look: () => [0, 0], pose() {}, steer() {}}, doc = {getElementById: () => ({click() {}})};
  const run = (steps, i = 0, u = 0) => {
    for (const s of steps) {
      if (s.js) new Function("__tangle", "__dr", "document", "i", "u", s.js)(game, dr, doc, i, u);
      if (s.steps) for (let k = 0; k < s.repeat; k++) run(s.steps, k, k / Math.max(1, s.repeat - 1));
    }
  };
  run([...(shot["setup+"] || []), ...shot.steps]);
  return game.state;
}

for (const shot of shots) test(`media: the "${shot.name}" picture presses only buttons the game has`, () => { play(shot); });

test("media: the Prover's pictures feed it card 81 once the card is about itself", () => {
  for (const name of ["prover", "prover-solved", "ending-card"]) {
    const {prv} = play(shots.find((s) => s.name === name));
    assert.deepEqual(prv.ran, [12, 47, Prover.SELF], name);
    assert.equal(prv.blank, Prover.SELF, name);
  }
});

test("media: the List's picture ends on the row that escapes the list", () => {
  const {diag} = play(shots.find((s) => s.name === "list-diagonal"));
  assert.equal(Diag.check(diag.guess, diag.list).kind, "escapes");
});
