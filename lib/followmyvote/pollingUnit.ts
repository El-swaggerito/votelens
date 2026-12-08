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
  | { ok: false; error: string };

const SEGMENT_WIDTHS = [2, 2, 2, 3] as const;

/**
 * Accepts the forms people actually type: "24/09/05/011", "24-9-5-11",
 * "24 09 05 011", "24.09.05.011" or the nine digits run together.
 */
export function parsePollingUnitCode(input: string): ParsedPollingUnit {
  const raw = input.trim();

  if (!raw) {
    return { ok: false, error: "Enter your polling unit code." };
  }

  let segments: string[];

  if (/^\d{9}$/.test(raw)) {
    segments = [raw.slice(0, 2), raw.slice(2, 4), raw.slice(4, 6), raw.slice(6)];
  } else {
    segments = raw.split(/[\s/.\-]+/).filter(Boolean);
  }

  if (segments.length !== 4) {
    return {
      ok: false,
      error:
        "A polling unit code has four parts: state, LGA, ward and unit (for example 24/09/05/011).",
    };
  }

  const padded: string[] = [];

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    const width = SEGMENT_WIDTHS[index];

    if (!/^\d+$/.test(segment) || segment.length > width) {
      return {
        ok: false,
        error: `Part ${index + 1} of the code should be a number of up to ${width} digits.`,
      };
    }

    if (Number(segment) === 0) {
      return { ok: false, error: `Part ${index + 1} of the code cannot be zero.` };
    }

    padded.push(segment.padStart(width, "0"));
  }

  const [state, lga, ward, unit] = padded;
  const stateName = INEC_STATES[state];

  if (!stateName) {
    return {
      ok: false,
      error: "The first part of the code should be a state number from 01 to 37.",
    };
  }

  return {
    ok: true,
    code: { state, lga, ward, unit },
    normalized: `${state}/${lga}/${ward}/${unit}`,
    stateName,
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
