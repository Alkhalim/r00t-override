import test from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/engine.ts";
import { checkProfile, emptyProfile, recoverEndings, videoUnlocked } from "../src/progression.ts";
import { looks } from "../src/wardrobe.ts";

function result(runner, character, seed, phase = "won") {
  return Object.assign(createGame(runner, seed), {
    character, phase, depth: 5, gate: seed % 2, started: seed,
  });
}

test("the first win unlocks just that named runner, once, on either victory path", () => {
  const profile = emptyProfile();
  let count = 0;
  for (const [runner, roster] of Object.entries(looks)) {
    for (const [character, [name]] of roster.entries()) {
      const seed = ++count;
      checkProfile(profile, result(runner, character, seed + 100, "clear"));
      checkProfile(profile, result(runner, character, seed + 200, "lost"));
      assert.equal(videoUnlocked(profile, runner, character), false);
      const win = result(runner, character, seed);
      const label = runner === "corpo" && character === 0 ? "Music video" : "Video slot";
      const reward = label + " · " + name;
      assert.ok(checkProfile(profile, win).includes(reward));
      assert.ok(videoUnlocked(profile, runner, character));
      assert.ok(!checkProfile(profile, win).includes(reward));
      assert.ok(!checkProfile(profile, result(runner, character, seed + 301)).includes(reward));
      assert.equal(profile.videos.length, count);
    }
  }
  assert.equal(count, 16);
  assert.equal(profile.finished.length, 40);
  const saved = JSON.parse(JSON.stringify(profile));
  assert.equal(recoverEndings(saved), false);
  assert.ok(videoUnlocked(saved, "corpo", 0));
  assert.ok(videoUnlocked(saved, "corpo", 3));
});

test("recovery credits only recorded winners, even when the ending gallery is already current", () => {
  const profile = emptyProfile();
  profile.endings = [];
  profile.wins = { specops: 2, underground: 1 };
  profile.outfits = { underground: 3 };
  profile.finished = [
    { runner: "underground", won: true },
    { runner: "corpo", character: 2, won: true },
    { runner: "corpo", character: 2, won: true },
    { runner: "specops", character: 1, won: false },
    { runner: "biohacker", character: 99, won: true },
  ];
  assert.ok(recoverEndings(profile));
  assert.ok(videoUnlocked(profile, "underground", 0));
  assert.ok(videoUnlocked(profile, "corpo", 2));
  assert.equal(profile.videos.length, 2);
  assert.equal(recoverEndings(profile), false);
  assert.equal(videoUnlocked(profile, "specops", 0), false);
  assert.equal(videoUnlocked(profile, "underground", 3), false);
  assert.equal(videoUnlocked(profile, "biohacker", 99), false);
});

test("the open winning debrief can restore a runner even after its history entry expires", () => {
  const profile = emptyProfile();
  const game = result("biohacker", 1, 21, "lost");
  recoverEndings(profile, game);
  assert.equal(videoUnlocked(profile, game.runner, game.character), false);
  game.phase = "won";
  assert.ok(recoverEndings(profile, game));
  assert.ok(videoUnlocked(profile, game.runner, game.character));
  assert.equal(recoverEndings(profile, game), false);
});
