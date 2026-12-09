/**
 * Polling-unit codes.
 *
 * INEC identifies every polling unit with a four-part code:
 * state / LGA / registration area (ward) / polling unit, e.g. "24/09/05/011".
 * Voters see it on their PVC and on the voter verification portal, so it is the
 * one identifier we can ask for without collecting any personal data.
 */

/**
 * INEC state codes (alphabetical order, FCT last).
 * Verify against the polling-unit dataset you load before relying on the names
 * for anything other than display.
 */
export const INEC_STATES: Readonly<Record<string, string>> = {
  "01": "Abia",
  "02": "Adamawa",
  "03": "Akwa Ibom",
  "04": "Anambra",
  "05": "Bauchi",
  "06": "Bayelsa",
  "07": "Benue",
  "08": "Borno",
  "09": "Cross River",
  "10": "Delta",
  "11": "Ebonyi",
  "12": "Edo",
  "13": "Ekiti",
  "14": "Enugu",
  "15": "Gombe",
  "16": "Imo",
  "17": "Jigawa",
  "18": "Kaduna",
  "19": "Kano",
  "20": "Katsina",
  "21": "Kebbi",
  "22": "Kogi",
  "23": "Kwara",
  "24": "Lagos",
  "25": "Nasarawa",
  "26": "Niger",
  "27": "Ogun",
  "28": "Ondo",
  "29": "Osun",
  "30": "Oyo",
  "31": "Plateau",
  "32": "Rivers",
  "33": "Sokoto",
  "34": "Taraba",
  "35": "Yobe",
  "36": "Zamfara",
  "37": "FCT",
};

export const FCT_STATE_CODE = "37";

export type PollingUnitCode = {
  state: string; // 2 digits
  lga: string; // 2 digits
  ward: string; // 2 digits (INEC "registration area")
  unit: string; // 3 digits
};

export type ParsedPollingUnit =
  | {
      ok: true;
      code: PollingUnitCode;
      /** Canonical display form, e.g. "24/09/05/011". */
      normalized: string;
      stateName: string;
    }
  | CodeError;

/**
 * Why a code was rejected. `error` is the English message; `reason` (with
 * `part` and `width`) lets the page say the same thing in another language.
 */
export type CodeError = {
  ok: false;
  error: string;
  reason: "empty" | "shape" | "part-format" | "part-zero" | "state";
  part?: number;
  width?: number;
};

/**
 * Splits a code typed in any of the forms people use ("24/09/05/011",
 * "24-9-5-11", "24 09 05 011", "24.09.05.011", or the digits run together)
 * into zero-padded parts, and checks the state part.
 */
function parseCodeParts(
  input: string,
  widths: readonly number[],
  what: { empty: string; shape: string },
): { ok: true; parts: string[]; stateName: string } | CodeError {
  const raw = input.trim();
  if (!raw) return { ok: false, error: what.empty, reason: "empty" };

  const totalDigits = widths.reduce((sum, width) => sum + width, 0);
  let segments: string[];
  if (new RegExp(`^\\d{${totalDigits}}$`).test(raw)) {
    segments = [];
    let offset = 0;
    for (const width of widths) {
      segments.push(raw.slice(offset, offset + width));
      offset += width;
    }
  } else {
    segments = raw.split(/[\s/.\-]+/).filter(Boolean);
  }

  if (segments.length !== widths.length) return { ok: false, error: what.shape, reason: "shape" };

  const parts: string[] = [];
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    const width = widths[index];

    if (!/^\d+$/.test(segment) || segment.length > width) {
      return {
        ok: false,
        error: `Part ${index + 1} of the code should be a number of up to ${width} digits.`,
        reason: "part-format",
        part: index + 1,
        width,
      };
    }
    if (Number(segment) === 0) {
      return {
        ok: false,
        error: `Part ${index + 1} of the code cannot be zero.`,
        reason: "part-zero",
        part: index + 1,
      };
    }
    parts.push(segment.padStart(width, "0"));
  }

  const stateName = INEC_STATES[parts[0]];
  if (!stateName) {
    return {
      ok: false,
      error: "The first part of the code should be a state number from 01 to 37.",
      reason: "state",
    };
  }
  return { ok: true, parts, stateName };
}

/** Accepts the forms people actually type; see parseCodeParts. */
export function parsePollingUnitCode(input: string): ParsedPollingUnit {
  const result = parseCodeParts(input, [2, 2, 2, 3], {
    empty: "Enter your polling unit code.",
    shape:
      "A polling unit code has four parts: state, LGA, ward and unit (for example 24/09/05/011).",
  });
  if (!result.ok) return result;

  const [state, lga, ward, unit] = result.parts;
  return {
    ok: true,
    code: { state, lga, ward, unit },
    normalized: `${state}/${lga}/${ward}/${unit}`,
    stateName: result.stateName,
  };
}

export type ParsedWard =
  | { ok: true; state: string; normalized: string; stateName: string }
  | CodeError;

/** A ward (INEC "registration area") code: state/LGA/ward, e.g. "24/09/05". */
export function parseWardCode(input: string): ParsedWard {
  const result = parseCodeParts(input, [2, 2, 2], {
    empty: "Enter the ward code.",
    shape:
      "A ward code has three parts: state, LGA and ward (the first three parts of a polling unit code, for example 24/09/05).",
  });
  if (!result.ok) return result;
  return {
    ok: true,
    state: result.parts[0],
    normalized: result.parts.join("/"),
    stateName: result.stateName,
  };
}

/** Codes for each collation level the unit rolls up into. */
export function collationPath(code: PollingUnitCode) {
  return {
    state: code.state,
    lga: `${code.state}/${code.lga}`,
    ward: `${code.state}/${code.lga}/${code.ward}`,
    unit: `${code.state}/${code.lga}/${code.ward}/${code.unit}`,
  };
}
