import type { CollationLevel, NumericField, ResultSource } from "../integrity";
import type { ToolsText } from "./tools.en";

/** Yoruba text for the checking tools. DRAFT: not yet reviewed by a native speaker. */

const list = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} àti ${items[items.length - 1]}`;

const fields: Record<NumericField, string> = {
  registeredVoters: "àwọn olùdìbò tó forúkọ sílẹ̀",
  accreditedVoters: "àwọn olùdìbò tí wọ́n fọwọ́ sí",
  rejectedVotes: "ìbò tí wọ́n kọ̀",
  totalValidVotes: "àpapọ̀ ìbò tó yẹ",
  totalVotesCast: "àpapọ̀ ìbò tí wọ́n dì",
};
const sources: Record<ResultSource, string> = {
  irev: "ohun tí wọ́n gbé sórí IReV",
  "pu-poster": "ìwé tí wọ́n lẹ̀ mọ́ ibùdó",
  "agent-copy": "ẹ̀dà aṣojú ẹgbẹ́ òṣèlú",
  announced: "àwọn nọ́ńbà tí wọ́n kéde",
  other: "àkọsílẹ̀ mìíràn",
};
const levels: Record<CollationLevel, string> = {
  ward: "wọ́ọ̀dù",
  lga: "ìjọba ìbílẹ̀",
  state: "ìpínlẹ̀",
};

export const yoTools: ToolsText = {
  checks: {
    fieldTitles: {
      registeredVoters: "Àwọn olùdìbò tó forúkọ sílẹ̀",
      accreditedVoters: "Àwọn olùdìbò tí wọ́n fọwọ́ sí",
      rejectedVotes: "Ìbò tí wọ́n kọ̀",
      totalValidVotes: "Àpapọ̀ ìbò tó yẹ",
      totalVotesCast: "Àpapọ̀ ìbò tí wọ́n dì",
    },
    issue: {
      "invalid-field": (d) => `Nọ́ńbà ${fields[d.field]} gbọ́dọ̀ jẹ́ odidi nọ́ńbà, òdo tàbí jù bẹ́ẹ̀ lọ.`,
      "invalid-party": (d) => `Nọ́ńbà ${d.party} gbọ́dọ̀ jẹ́ odidi nọ́ńbà, òdo tàbí jù bẹ́ẹ̀ lọ.`,
      "no-votes": () => "A kò tẹ nọ́ńbà ẹgbẹ́ kankan, nítorí náà a kò lè ṣàyẹ̀wò ìwé náà.",
      "sheet-partial": (d) =>
        `A kò tẹ nọ́ńbà kankan fún ${list(d.parties)}, nítorí náà apá kan nínú àpapọ̀ nìkan ni a lè ṣàyẹ̀wò.`,
      "valid-total": (d) =>
        d.lowerBound
          ? `Àwọn nọ́ńbà ẹgbẹ́ tí a tẹ ti tó ${d.sum} báyìí, ó ju àpapọ̀ ìbò tó yẹ ${d.total} tó wà lórí ìwé náà lọ.`
          : `Àwọn nọ́ńbà ẹgbẹ́ jẹ́ ${d.sum} lápapọ̀, ṣùgbọ́n ìwé náà sọ pé àpapọ̀ ìbò tó yẹ jẹ́ ${d.total}.`,
      "cast-total": (d) =>
        d.lowerBound
          ? `Ìbò tó yẹ tí a tẹ (${d.valid}) pẹ̀lú ìbò tí wọ́n kọ̀ (${d.rejected}) ti jẹ́ ${d.sum} báyìí, ó ju àpapọ̀ ìbò tí wọ́n dì ${d.total} tó wà lórí ìwé náà lọ.`
          : `Ìbò tó yẹ (${d.valid}) pẹ̀lú ìbò tí wọ́n kọ̀ (${d.rejected}) jẹ́ ${d.sum}, ṣùgbọ́n ìwé náà sọ pé àpapọ̀ ìbò tí wọ́n dì jẹ́ ${d.total}.`,
      overvoting: (d) =>
        `Wọ́n dì ìbò ${d.lowerBound ? "ó kéré tán " : ""}${d.cast}, ṣùgbọ́n olùdìbò ${d.accredited} péré ni wọ́n fọwọ́ sí. Ìbò tí wọ́n dì kò gbọ́dọ̀ ju iye olùdìbò tí wọ́n fọwọ́ sí lọ.`,
      "accredited-over-registered": (d) =>
        `Wọ́n fọwọ́ sí olùdìbò ${d.accredited}, ṣùgbọ́n ${d.registered} péré ló forúkọ sílẹ̀ ní ibùdó yìí.`,
      "party-mismatch": (d) =>
        `${d.party}: ${d.expected} lórí ${sources[d.reference]}, ${d.actual} lórí ${sources[d.candidate]}.`,
      "field-mismatch": (d) =>
        `${fields[d.field].charAt(0).toUpperCase()}${fields[d.field].slice(1)}: ${d.expected} lórí ${sources[d.reference]}, ${d.actual} lórí ${sources[d.candidate]}.`,
      "compare-unread": (d) =>
        `A kò lè fi ${list(d.parties)} wéra: wọ́n fi nọ́ńbà kan sílẹ̀ láìkọ nínú ọ̀kan lára àwọn àkọsílẹ̀ náà.`,
      coverage: (d) =>
        `Ibùdó ${d.counted} péré nínú ${d.expected} ló wà níbẹ̀, nítorí náà àwọn nọ́ńbà tí wọ́n kéde tó pọ̀ jù lè wá láti àwọn ibùdó tí a kò tíì rí.`,
      "collation-below": (d) =>
        `${d.party}: àpapọ̀ ${levels[d.level]} tí wọ́n kéde (${d.announced}) kéré ju ìbò ${d.sum} tó wà nínú àwọn ibùdó tí a ti kà${d.final ? "" : " títí di báyìí"}.`,
      "collation-above": (d) =>
        `${d.party}: àpapọ̀ ${levels[d.level]} tí wọ́n kéde (${d.announced}) ju ìbò ${d.sum} tó wà nínú àwọn ibùdó tí a ti kà${d.final ? "" : " títí di báyìí"}.`,
      "collation-unit-blank": (d) =>
        `${d.party}: ${d.units === 1 ? "ibùdó 1 kò ní" : `ibùdó ${d.units} kò ní`} nọ́ńbà, nítorí náà apá kan nínú àpapọ̀ rẹ̀ nìkan ni a ṣàyẹ̀wò.`,
      "collation-not-entered": (d) =>
        `A kò tẹ nọ́ńbà tí wọ́n kéde fún ${list(d.parties)}, nítorí náà a kò ṣàyẹ̀wò ${d.parties.length === 1 ? "rẹ̀" : "wọn"}.`,
    },
  },

  common: {
    share: "Pín lórí WhatsApp",
    aiPending: (boxes) =>
      boxes === 1
        ? "Àpótí 1 tí AI kún ṣì ní àmì."
        : `Àpótí ${boxes} tí AI kún ṣì ní àmì.`,
    aiUnreadable: (figures) =>
      figures === 1
        ? "A kò lè ka nọ́ńbà 1 dáadáa, a sì fi sílẹ̀ láìkọ."
        : `A kò lè ka nọ́ńbà ${figures} dáadáa, a sì fi wọ́n sílẹ̀ láìkọ.`,
    party: "Ẹgbẹ́",
    partyN: (n) => `Ẹgbẹ́ ${n}`,
    partyNameAria: (n) => `Orúkọ ẹgbẹ́ ${n}`,
  },

  photo: {
    reading: "À ń ka fọ́tò náà…",
    errors: {
      open: "A kò lè ṣí fọ́tò yẹn. Gbìyànjú òmíràn, tàbí tẹ àwọn nọ́ńbà náà fúnra rẹ.",
      network: "A kò lè dé VoteLens. Ṣàyẹ̀wò ìsopọ̀ ayélujára rẹ, tàbí tẹ àwọn nọ́ńbà náà fúnra rẹ.",
      notSheet: "Fọ́tò yẹn kò jọ ìwé èsì. Gbìyànjú fọ́tò gbogbo fọ́ọ̀mù náà tó mọ́lẹ̀ dáadáa.",
      unreadable:
        "A kò lè ka àwọn nọ́ńbà láti inú fọ́tò yẹn. Ya fọ́tò tó mọ́lẹ̀ jù, ní tààrà, tàbí tẹ wọ́n fúnra rẹ.",
      rateLimited: "Fọ́tò ti pọ̀ jù fún báyìí. Tẹ àwọn nọ́ńbà náà fúnra rẹ, tàbí gbìyànjú lẹ́yìn náà.",
      tooBig: "Fọ́tò yẹn ti tóbi jù. Gbìyànjú òmíràn, tàbí tẹ àwọn nọ́ńbà náà fúnra rẹ.",
      generic: "A kò lè ka fọ́tò yẹn. Tẹ àwọn nọ́ńbà náà fúnra rẹ.",
    },
  },

  resultCheck: {
    step: "Ìgbésẹ̀ 3 · lẹ́yìn kíka ìbò",
    title: "Ṣàyẹ̀wò èsì ibùdó rẹ",
    introBefore: "Da àwọn nọ́ńbà kọ láti inú Fọ́ọ̀mù EC8A tí wọ́n lẹ̀ mọ́ ibùdó rẹ, àti láti inú ìwé ibùdó rẹ lórí ",
    introLink: "ojú òpó IReV ti INEC",
    introAfter:
      ". Fi ohunkóhun tí o kò lè kà sílẹ̀ láìkọ: a máa fo àpótí òfo, a kò ní kà á sí òdo. Tẹ 0 fún ẹgbẹ́ tí kò ní ìbò kankan.",
    privacyPhoto:
      "Àwọn nọ́ńbà tí o tẹ máa wà lórí ẹ̀rọ rẹ. Tí o bá lo fọ́tò, a máa fi ránṣẹ́ sí olùpèsè AI wa láti kà á, a kò sì ní tọ́jú rẹ̀.",
    privacyNoPhoto: "Àwọn nọ́ńbà náà máa wà lórí ẹ̀rọ rẹ.",
    photoTitle: "Dín títẹ̀ kù: jẹ́ kí AI ka fọ́tò ìwé kọ̀ọ̀kan",
    photoPoster: "Fọ́tò ìwé tó wà ní ibùdó rẹ",
    photoIrev: "Fọ́tò tàbí àwòrán ojú-ẹ̀rọ láti IReV",
    aiRead: (figures, side) =>
      `AI ka nọ́ńbà ${figures} láti inú ${side === "poster" ? "ìwé tó wà ní ibùdó rẹ" : "ìwé IReV"}.`,
    aiHighlighted:
      "Wọ́n ní àmì. Fi ọ̀kọ̀ọ̀kan wé ìwé náà, kí o sì ṣàtúnṣe àṣìṣe kí o tó ṣàyẹ̀wò.",
    aiTypeIn: "Tẹ ohunkóhun tí o lè kà.",
    aiOtherUnit: (shown, yours) =>
      `Ìwé yìí fi ibùdó ${shown} hàn, kì í ṣe ibùdó rẹ ${yours ?? ""}. Rí i dájú pé ìwé tó tọ́ ni.`,
    columns: { poster: "Ní ibùdó rẹ", irev: "Lórí IReV" },
    votesAria: {
      poster: (n) => `Ìbò ẹgbẹ́ ${n} ní ibùdó rẹ`,
      irev: (n) => `Ìbò ẹgbẹ́ ${n} lórí IReV`,
    },
    fieldAria: { poster: (label) => `${label} ní ibùdó rẹ`, irev: (label) => `${label} lórí IReV` },
    addParty: "+ Fi ẹgbẹ́ kún un",
    totalsTitle: "Àpapọ̀ lórí ìwé náà",
    check: "Ṣàyẹ̀wò àwọn nọ́ńbà",
    clear: "Pa rẹ́",
    formErrors: {
      unnamed: (rows) => `Kọ orúkọ ẹgbẹ́ fún ìlà ${rows.join(", ")}, tàbí pa àwọn nọ́ńbà rẹ̀ rẹ́.`,
      empty: "Tẹ ó kéré tán ẹgbẹ́ kan àti ìbò rẹ̀.",
    },
    verdicts: {
      match: "Àkọsílẹ̀ méjèèjì bára mu, ìṣirò wọn sì tọ̀nà.",
      matchPartial: "Gbogbo nọ́ńbà tí a lè fi wéra ló bára mu, kò sì sí ìṣirò tó kùnà.",
      mismatch: "Àkọsílẹ̀ méjèèjì kò bára mu.",
      sheetProblem: "Àwọn àkọsílẹ̀ bá ara wọn mu, ṣùgbọ́n ìṣirò àwọn nọ́ńbà kò tọ̀nà.",
      invalid: "Àwọn nọ́ńbà kan kì í ṣe odidi nọ́ńbà. Ṣàtúnṣe wọn kí o sì tún ṣàyẹ̀wò.",
      posterGood:
        "Ìṣirò ìwé ibùdó rẹ tọ̀nà. Tẹ àwọn nọ́ńbà IReV nígbà tí wọ́n bá jáde láti fi wéra.",
      posterBad: "Ìṣirò ìwé ibùdó rẹ kò tọ̀nà.",
      irevGood: "Ìṣirò ohun tí wọ́n gbé sórí IReV tọ̀nà. Tẹ àwọn nọ́ńbà tí wọ́n kéde ní ibùdó rẹ láti fi wéra.",
      irevBad: "Ìṣirò ohun tí wọ́n gbé sórí IReV kò tọ̀nà.",
    },
    lists: {
      comparison: "Ìyàtọ̀ láàrin àkọsílẹ̀ méjèèjì",
      poster: "Ìṣòro lórí ìwé ibùdó rẹ",
      irev: "Ìṣòro lórí ohun tí wọ́n gbé sórí IReV",
      notes: "A kò ṣàyẹ̀wò",
    },
    advice:
      "Kọ́kọ́ rí i dájú pé o da nọ́ńbà kọ̀ọ̀kan kọ dáadáa. Tí ìyàtọ̀ náà bá jẹ́ òótọ́, tọ́jú fọ́tò ìwé tí wọ́n lẹ̀, kí o sì pín in pẹ̀lú ẹgbẹ́ olùwòye tí wọ́n fọwọ́ sí.",
    aiPendingAfter: "Fi wọ́n wé ìwé náà kí o tó gbẹ́kẹ̀lé èsì yìí tàbí kí o tó pín in.",
    aiConfirm: "Mo ti fi wọ́n wé ìwé náà",
    shareTitle: (unitCode) => `Ìṣàyẹ̀wò èsì VoteLens${unitCode ? ` fún ibùdó ${unitCode}` : ""}:`,
    shareCta: (url) => `Ṣàyẹ̀wò ibùdó tìrẹ: ${url}`,
  },

  collation: {
    kicker: "Ìgbésẹ̀ 4 · níbi àkójọ èsì",
    title: "Ṣàyẹ̀wò àpapọ̀ èsì wọ́ọ̀dù rẹ",
    introBefore:
      "Ní ibùdó àkójọ èsì wọ́ọ̀dù, wọ́n máa ń ṣírò èsì gbogbo ibùdó ìdìbò inú wọ́ọ̀dù pọ̀, wọ́n sì máa kéde rẹ̀. Tẹ àpapọ̀ wọ́ọ̀dù tí wọ́n kéde, lẹ́yìn náà àwọn nọ́ńbà ibùdó kọ̀ọ̀kan láti ",
    introLink: "ojú òpó IReV ti INEC",
    introAfter: ", VoteLens á sì ṣírò àwọn ibùdó pọ̀ fún ọ.",
    storage:
      "Fi ohunkóhun tí o kò ní sílẹ̀ láìkọ: a máa fo àpótí òfo, a kò ní kà á sí òdo. Ohun tí o bá tẹ máa wà lórí ẹ̀rọ yìí nìkan, kí o lè padà wá bí àwọn ibùdó mìíràn ṣe ń jáde lórí IReV.",
    photoPrivacy: "Tí o bá lo fọ́tò, a máa fi ránṣẹ́ sí olùpèsè AI wa láti kà á, a kò sì ní tọ́jú rẹ̀.",
    wardTitle: "1. Wọ́ọ̀dù wo",
    wardCode: "Nọ́ńbà wọ́ọ̀dù",
    wardPlaceholder: "àpẹẹrẹ 24/09/05",
    wardHint: "Apá mẹ́ta àkọ́kọ́ nínú nọ́ńbà ibùdó ìdìbò",
    wardErrors: {
      empty: "Tẹ nọ́ńbà wọ́ọ̀dù.",
      shape:
        "Nọ́ńbà wọ́ọ̀dù ní apá mẹ́ta: ìpínlẹ̀, ìjọba ìbílẹ̀ àti wọ́ọ̀dù (apá mẹ́ta àkọ́kọ́ nínú nọ́ńbà ibùdó ìdìbò, àpẹẹrẹ 24/09/05).",
    },
    expectedUnits: "Iye ibùdó ìdìbò nínú wọ́ọ̀dù (tí o bá mọ̀)",
    announcedTitle: "2. Àpapọ̀ tí wọ́n kéde fún wọ́ọ̀dù",
    announcedHelp: "Bí wọ́n ṣe kéde rẹ̀ ní ibùdó àkójọ èsì (Fọ́ọ̀mù EC8B), ẹgbẹ́ kọ̀ọ̀kan.",
    announcedColumn: "Tí wọ́n kéde",
    announcedAria: (party) => `Àpapọ̀ wọ́ọ̀dù tí wọ́n kéde fún ${party}`,
    unitsTitle: "3. Èsì ibùdó ìdìbò kọ̀ọ̀kan",
    unitsHelp: "Láti inú ìwé ibùdó kọ̀ọ̀kan (Fọ́ọ̀mù EC8A) lórí IReV. Tẹ 0 fún ẹgbẹ́ tí kò ní ìbò kankan.",
    photoTitle: "Dín títẹ̀ kù: jẹ́ kí AI ka ìwé ibùdó kọ̀ọ̀kan",
    photoButton: "Fi ibùdó kún un láti fọ́tò tàbí àwòrán ojú-ẹ̀rọ",
    aiRead: (figures, unitCode) => `AI ka nọ́ńbà ${figures}${unitCode ? ` fún ibùdó ${unitCode}` : ""}.`,
    aiHighlighted: "Wọ́n ní àmì. Fi ọ̀kọ̀ọ̀kan wé ìwé náà, kí o sì ṣàtúnṣe àṣìṣe.",
    aiNoCode: "A kò lè ka nọ́ńbà ibùdó náà. Tẹ ẹ́ láti inú ìwé náà.",
    aiOtherWard: "Ìwé yìí wá láti wọ́ọ̀dù mìíràn. Yọ ọ́ kúrò, tàbí ṣàyẹ̀wò nọ́ńbà wọ́ọ̀dù.",
    unitCode: (n) => `Nọ́ńbà ibùdó ${n}`,
    unitPlaceholder: "àpẹẹrẹ 24/09/05/011",
    remove: "Yọ kúrò",
    removeAria: (n) => `Yọ ibùdó ${n} kúrò`,
    namePartiesFirst: "Kọ́kọ́ kọ orúkọ àwọn ẹgbẹ́ ní ìgbésẹ̀ 2.",
    unitVotesAria: (party, n) => `Ìbò ${party} ní ibùdó ${n}`,
    addUnit: "+ Fi ibùdó ìdìbò kún un",
    check: "Ṣàyẹ̀wò àpapọ̀ wọ́ọ̀dù",
    startOver: "Bẹ̀rẹ̀ láti ìbẹ̀rẹ̀",
    fixFirst: "Kọ́kọ́ ṣàtúnṣe àwọn wọ̀nyí:",
    unitCodeError: (unit, reason) => `Ibùdó ${unit}: ${reason}`,
    errors: {
      "no-party": () => "Fi ó kéré tán ẹgbẹ́ kan kún un.",
      "unnamed-party": (e) => `Fún ìlà ẹgbẹ́ ${list(e.rows.map(String))} ní orúkọ, tàbí pa àwọn nọ́ńbà rẹ̀ rẹ́.`,
      "duplicate-party": (e) => `Ẹgbẹ́ kọ̀ọ̀kan gbọ́dọ̀ wà lẹ́ẹ̀kan (${e.parties.join(", ")} wà lẹ́ẹ̀mejì).`,
      "bad-announced": () => "Àwọn nọ́ńbà kan tí wọ́n kéde kì í ṣe odidi nọ́ńbà.",
      "no-announced": () => "Tẹ ó kéré tán nọ́ńbà wọ́ọ̀dù kan tí wọ́n kéde.",
      "no-units": () => "Fi ó kéré tán ibùdó ìdìbò kan kún un.",
      "unit-no-code": (e) => `Ibùdó ${e.unit} nílò nọ́ńbà rẹ̀.`,
      "unit-other-ward": (e) => `Ibùdó ${e.code} kò sí nínú wọ́ọ̀dù ${e.ward}.`,
      "unit-twice": (e) => `A tẹ ibùdó ${e.code} lẹ́ẹ̀mejì (${e.first} àti ${e.second}).`,
      "unit-bad-number": (e) => `Ibùdó ${e.unit} ní àwọn nọ́ńbà tí kì í ṣe odidi nọ́ńbà.`,
      "unit-empty": (e) => `Ibùdó ${e.unit} kò tíì ní nọ́ńbà kankan.`,
      "expected-bad": () => "Iye ibùdó ìdìbò nínú wọ́ọ̀dù gbọ́dọ̀ jẹ́ odidi nọ́ńbà tó ju 0 lọ.",
      "expected-too-few": (e) =>
        `O tẹ ibùdó ìdìbò ${e.entered}, ó ju ${e.expected} tí o sọ pé ó wà nínú wọ́ọ̀dù lọ.`,
    },
    verdicts: {
      bad: "Àpapọ̀ wọ́ọ̀dù tí wọ́n kéde kò bá àwọn ibùdó ìdìbò mu.",
      warning: "Àwọn àpapọ̀ kan tí wọ́n kéde ju àwọn ibùdó tí a ti tẹ títí di báyìí lọ.",
      good: (units) =>
        `Àpapọ̀ wọ́ọ̀dù tí wọ́n kéde bá ${units === 1 ? "ibùdó ìdìbò 1" : `ibùdó ìdìbò ${units}`} tí a tẹ mu.`,
    },
    table: { announced: "Tí wọ́n kéde", sum: "Àpapọ̀ àwọn ibùdó", difference: "Ìyàtọ̀" },
    problems: "Ohun tí kò bára mu",
    notes: "A kò ṣàyẹ̀wò rẹ̀ tán",
    coverage: {
      complete: (units) =>
        units === 1 ? "Ibùdó ìdìbò kan ṣoṣo tó wà nínú wọ́ọ̀dù ló wà níbẹ̀." : `Gbogbo ibùdó ìdìbò ${units} inú wọ́ọ̀dù ló wà níbẹ̀.`,
      partial: (counted, expected) => `Ibùdó ${counted} nínú ibùdó ${expected} inú wọ́ọ̀dù ló wà níbẹ̀.`,
      unknown:
        "Fi gbogbo ibùdó ìdìbò inú wọ́ọ̀dù kún un fún ìṣàyẹ̀wò kíkún. Tí o bá mọ iye wọn, tẹ ẹ́ lókè.",
    },
    advice:
      "Rí i dájú pé o da nọ́ńbà kọ̀ọ̀kan kọ dáadáa, àti pé kò sí ibùdó tó sọnù tàbí tí a tẹ lẹ́ẹ̀mejì. Tí ìyàtọ̀ náà bá jẹ́ òótọ́, tọ́jú àkọsílẹ̀ àti fọ́tò rẹ, kí o sì pín wọn pẹ̀lú ẹgbẹ́ olùwòye tí wọ́n fọwọ́ sí.",
    aiPendingAfter: "Fi wọ́n wé àwọn ìwé náà kí o tó gbẹ́kẹ̀lé èsì yìí tàbí kí o tó pín in.",
    aiConfirm: "Mo ti fi wọ́n wé àwọn ìwé náà",
    shareTitle: (ward) => `Ìṣàyẹ̀wò àkójọ èsì VoteLens fún wọ́ọ̀dù ${ward}:`,
    shareCta: (url) => `Ṣàyẹ̀wò wọ́ọ̀dù tìrẹ: ${url}`,
    footer:
      "VoteLens jẹ́ iṣẹ́ aráàlú tí kò gbára lé ẹnikẹ́ni, kò sì ní àjọṣe pẹ̀lú INEC. Ìyàtọ̀ níbí jẹ́ ìdí láti wò ó fínnífínní, kì í ṣe ẹ̀rí màgòmágó: kọ́kọ́ ṣàyẹ̀wò àwọn nọ́ńbà rẹ.",
    back: "Padà sí Follow My Vote",
  },
};
