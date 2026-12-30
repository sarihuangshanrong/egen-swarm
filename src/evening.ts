// Three synthetic owners. Each rule uses its own inputs and the space's
// published terms. No host chooses a volunteer. All times are local minutes.
type Handoff = { pickup: number; arrival: number };
export function flowerShop(stock: number, reserved: number, close: number) {
  const spare = Math.max(0, stock - reserved);
  return {
    offer: { spare, close },
    canHold: (trip: Handoff) => spare > 0 && trip.pickup <= close,
  };
}

export function theater(curtain: number, setup: number, needed: number) {
  const deadline = curtain - setup;
  return {
    request: { deadline, needed },
    canReceive: (spare: number, trip: Handoff) => spare >= needed && trip.arrival <= deadline,
  };
}

export function bicycle(depart: number, direct: number, via: readonly [number, number, number]) {
  const [toShop, toStage, home] = via;
  const trip = { pickup: depart + toShop, arrival: depart + toShop + toStage };
  const extra = toShop + toStage + home - direct;
  return { trip, extra, homeBy: trip.arrival + home };
}

export function evening() {
  const shop = flowerShop(14, 8, 18 * 60 + 55);
  const ride = bicycle(18 * 60 + 40, 20, [8, 12, 6]);
  const regular = theater(19 * 60 + 10, 5, 6);
  const earlier = theater(19 * 60, 5, 6);
  let stage = regular;
  let revision = 1;
  let choice: "pending" | "pass" | "offer" | "withdrawn" = "pending";
  let previous: Handoff | undefined;

  function view() {
    const fits = shop.canHold(ride.trip) && stage.canReceive(shop.offer.spare, ride.trip);
    const status = !fits && choice === "pending" ? "late" : choice;
    // A route match alone discloses nothing. Only a one-time offer
    // may enter the public record. Keep a withdrawn offer recognizable.
    const active = status === "offer";
    const thread = {
      offer: shop.offer, request: stage.request,
      reply: active ? "offered" : choice === "pass" ? "declined" : previous ? "cancelled" : "none",
      ...(active && { trip: ride.trip }),
      ...(previous && { cancelled: previous }),
    };
    return structuredClone({ revision, status, thread, privateRide: ride, early: stage === earlier });
  }
  return {
    view,
    act(at: number, action: "offer" | "pass" | "withdraw" | "advance" | "restore") {
      if (at !== revision) return false;
      if (action === "advance" || action === "restore") {
        const next = action === "advance" ? earlier : regular;
        if (stage === next) return false;
        // Changing the theater's schedule cannot reopen a personal refusal.
        if (choice === "offer") {
          previous = ride.trip;
          choice = "pending";
        }
        stage = next;
      } else if (action === "withdraw" && choice === "offer") {
        previous = ride.trip;
        choice = "withdrawn";
      } else if ((action === "offer" || action === "pass") && view().status === "pending") {
        choice = action;
      } else return false;
      revision++;
      return true;
    },
  };
}
