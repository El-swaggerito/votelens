/**
 * Parses English number words as written on result sheets ("ninety-eight",
 * "one hundred and twenty five", "nil", "Two Thousand And Six").
 *
 * Result sheets write each score in figures and in words precisely so a
 * misread digit can be caught; this lets the code do that cross-check itself
 * instead of trusting an AI model to do it. Returns null for anything it
 * doesn't fully understand: an unknown word never becomes a number.
 */
const UNITS: Record<string, number> = {
  zero: 0, nil: 0, none: 0, nought: 0,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};

const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

/** Words that are filler on a sheet ("votes", "only") rather than part of the number. */
const FILLER = new Set(["and", "votes", "vote", "only"]);

export function parseNumberWords(input: string): number | null {
  const words = input
    .toLowerCase()
    .replace(/[^a-z\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((word) => word && !FILLER.has(word));

  if (words.length === 0) return null;

  let total = 0; // completed thousands
  let current = 0; // value below a thousand being built
  let sawDigitWord = false;

  for (const word of words) {
    if (word in UNITS) {
      current += UNITS[word];
      sawDigitWord = true;
    } else if (word in TENS) {
      current += TENS[word];
      sawDigitWord = true;
    } else if (word === "hundred") {
      if (!sawDigitWord) return null;
      current = (current || 1) * 100;
    } else if (word === "thousand") {
      if (!sawDigitWord) return null;
      total += (current || 1) * 1000;
      current = 0;
    } else {
      return null;
    }
  }

  return sawDigitWord ? total + current : null;
}
