import test from "node:test";
import assert from "node:assert/strict";
import { bicycle, evening, flowerShop, theater } from "../src/evening.ts";

test("ES-04, ES-05 · shop, cyclist and theater can have different limits", () => {
  const shop = flowerShop(14, 8, 1135);
  const stage = theater(1150, 5, 6);
  const ride = bicycle(1120, 20, [8, 12, 6]);
  assert.deepEqual(ride, { extra: 6, homeBy: 1146, trip: { pickup: 1128, arrival: 1140 } });
  assert.equal(shop.canHold(ride.trip), true);
  assert.equal(stage.canReceive(shop.offer.spare, ride.trip), true);
  assert.equal(stage.canReceive(5, ride.trip), false);
  assert.equal(shop.canHold({ ...ride.trip, pickup: 1136 }), false);
  assert.equal(theater(1140, 5, 6).canReceive(shop.offer.spare, ride.trip), false);
});

test("ES-06, ES-14, ES-20 · one offer reveals the handoff only and cannot survive a new deadline", () => {
  const room = evening();
  const initial = room.view();
  const terms = { offer: { spare: 6, close: 1135 }, request: { deadline: 1145, needed: 6 } };
  assert.deepEqual(initial.thread, { ...terms, reply: "none" });
  initial.privateRide.trip.pickup = 0;
  assert.ok(room.act(initial.revision, "offer"));
  const accepted = room.view();
  assert.deepEqual(accepted.thread, { ...terms, reply: "offered", trip: { pickup: 1128, arrival: 1140 } });
  assert.equal(room.act(initial.revision, "offer"), false);
  assert.equal(room.act(accepted.revision, "offer"), false);
  assert.ok(room.act(accepted.revision, "advance"));
  const early = room.view();
  assert.equal(early.status, "late");
  assert.equal(early.thread.trip, undefined);
  assert.deepEqual(early.thread.cancelled, accepted.thread.trip);
  assert.equal(room.act(early.revision, "offer"), false);
  assert.ok(room.act(early.revision, "restore"));
  assert.equal(room.view().status, "pending");
  assert.equal(room.act(initial.revision, "offer"), false);
  assert.ok(room.act(room.view().revision, "offer"));
});

test("ES-07 · declining or withdrawing for the evening survives schedule changes", () => {
  for (const response of ["pass", "withdraw"] as const) {
    const room = evening();
    if (response === "withdraw") assert.ok(room.act(room.view().revision, "offer"));
    assert.ok(room.act(room.view().revision, response));
    const stopped = room.view();
    assert.equal(stopped.thread.trip, undefined);
    assert.equal(stopped.thread.reply, response === "pass" ? "declined" : "cancelled");
    assert.ok(room.act(stopped.revision, "advance"));
    assert.ok(room.act(room.view().revision, "restore"));
    assert.deepEqual(room.view().thread, stopped.thread);
    assert.equal(room.act(room.view().revision, "offer"), false);
  }
});
