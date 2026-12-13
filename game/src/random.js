// A small seeded random source (mulberry32), so a screenshot seed always stages the
// same lake: the same fish in the same places, the same bites, the same frame.

export function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  return {
    /** A float in [0, 1). */
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + (max - min) * next();
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return Math.floor(min + (max - min + 1) * next());
    },
    /** Pick one entry of `items`, weighted by each entry's `rarity` field. */
    weighted(items) {
      let total = 0;
      for (let index = 0; index < items.length; index += 1) total += items[index].rarity;
      let roll = next() * total;
      for (let index = 0; index < items.length; index += 1) {
        roll -= items[index].rarity;
        if (roll <= 0) return items[index];
      }
      return items[items.length - 1];
    },
  };
}
