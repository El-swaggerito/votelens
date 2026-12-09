import type { CollationLevel, NumericField, ResultSource } from "../integrity";
import type { ToolsText } from "./tools.en";

/** Igbo text for the checking tools. DRAFT: not yet reviewed by a native speaker. */

const list = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} na ${items[items.length - 1]}`;

const fields: Record<NumericField, string> = {
  registeredVoters: "ndị debara aha",
  accreditedVoters: "ndị ntuli aka a kwadoro",
  rejectedVotes: "vootu a jụrụ",
  totalValidVotes: "mkpokọta vootu ziri ezi",
  totalVotesCast: "mkpokọta vootu e tụrụ",
};
const sources: Record<ResultSource, string> = {
  irev: "ihe a bulitere na IReV",
  "pu-poster": "mpempe akwụkwọ a mara n'ebe ntuli aka",
  "agent-copy": "nnomi onye nnọchite anya otu",
  announced: "ọnụọgụ a mara ọkwa",
  other: "ndekọ ọzọ",
};
const levels: Record<CollationLevel, string> = {
  ward: "wọọdụ",
  lga: "ọchịchị ime obodo",
  state: "steeti",
};

export const igTools: ToolsText = {
  checks: {
    fieldTitles: {
      registeredVoters: "Ndị debara aha",
      accreditedVoters: "Ndị ntuli aka a kwadoro",
      rejectedVotes: "Vootu a jụrụ",
      totalValidVotes: "Mkpokọta vootu ziri ezi",
      totalVotesCast: "Mkpokọta vootu e tụrụ",
    },
    issue: {
      "invalid-field": (d) => `Ọnụọgụ ${fields[d.field]} ga-abụrịrị ọnụọgụ zuru oke, efu ma ọ bụ karịa.`,
      "invalid-party": (d) => `Ọnụọgụ ${d.party} ga-abụrịrị ọnụọgụ zuru oke, efu ma ọ bụ karịa.`,
      "no-votes": () => "Ọ dịghị ọnụọgụ otu ọ bụla e dere, ya mere enweghị ike ilele mpempe akwụkwọ ahụ.",
      "sheet-partial": (d) =>
        `E deghị ọnụọgụ maka ${list(d.parties)}, ya mere naanị akụkụ mkpokọta ka e nwere ike ilele.`,
      "valid-total": (d) =>
        d.lowerBound
          ? `Ọnụọgụ otu e dere eruolarị ${d.sum}, karịa mkpokọta vootu ziri ezi ${d.total} dị na mpempe akwụkwọ ahụ.`
          : `Ọnụọgụ otu niile gbakọtara bụ ${d.sum}, mana mpempe akwụkwọ ahụ kwuru na mkpokọta vootu ziri ezi bụ ${d.total}.`,
      "cast-total": (d) =>
        d.lowerBound
          ? `Vootu ziri ezi e dere (${d.valid}) gbakwunyere vootu a jụrụ (${d.rejected}) eruolarị ${d.sum}, karịa mkpokọta vootu e tụrụ ${d.total} dị na mpempe akwụkwọ ahụ.`
          : `Vootu ziri ezi (${d.valid}) gbakwunyere vootu a jụrụ (${d.rejected}) bụ ${d.sum}, mana mpempe akwụkwọ ahụ kwuru na mkpokọta vootu e tụrụ bụ ${d.total}.`,
      overvoting: (d) =>
        `E tụrụ vootu ${d.lowerBound ? "opekata mpe " : ""}${d.cast}, mana ọ bụ naanị ndị ntuli aka ${d.accredited} ka a kwadoro. Vootu e tụrụ ekwesịghị ịkarị ndị a kwadoro.`,
      "accredited-over-registered": (d) =>
        `A kwadoro ndị ntuli aka ${d.accredited}, mana ọ bụ naanị ${d.registered} debara aha n'ebe ntuli aka a.`,
      "party-mismatch": (d) =>
        `${d.party}: ${d.expected} na ${sources[d.reference]}, ${d.actual} na ${sources[d.candidate]}.`,
      "field-mismatch": (d) =>
        `${fields[d.field].charAt(0).toUpperCase()}${fields[d.field].slice(1)}: ${d.expected} na ${sources[d.reference]}, ${d.actual} na ${sources[d.candidate]}.`,
      "compare-unread": (d) =>
        `Enweghị ike itunyere ${list(d.parties)}: a hapụrụ otu ọnụọgụ efu n'otu n'ime ndekọ ndị ahụ.`,
      coverage: (d) =>
        `Ọ bụ naanị ebe ntuli aka ${d.counted} n'ime ${d.expected} dị n'ime ya, ya mere ọnụọgụ a mara ọkwa nke dị elu nwere ike isi n'ebe ntuli aka a na-ahụbeghị.`,
      "collation-below": (d) =>
        `${d.party}: mkpokọta ${levels[d.level]} a mara ọkwa (${d.announced}) dị ala karịa vootu ${d.sum} dị n'ebe ntuli aka a gụrụ${d.final ? "" : " ruo ugbu a"}.`,
      "collation-above": (d) =>
        `${d.party}: mkpokọta ${levels[d.level]} a mara ọkwa (${d.announced}) dị elu karịa vootu ${d.sum} dị n'ebe ntuli aka a gụrụ${d.final ? "" : " ruo ugbu a"}.`,
      "collation-unit-blank": (d) =>
        `${d.party}: ${d.units === 1 ? "ebe ntuli aka 1 enweghị" : `ebe ntuli aka ${d.units} enweghị`} ọnụọgụ, ya mere naanị akụkụ mkpokọta ya ka e lelere.`,
      "collation-not-entered": (d) =>
        `E deghị ọnụọgụ a mara ọkwa maka ${list(d.parties)}, ya mere e leleghị ${d.parties.length === 1 ? "ya" : "ha"}.`,
    },
  },

  common: {
    share: "Kesaa na WhatsApp",
    aiPending: (boxes) =>
      boxes === 1
        ? "Igbe 1 AI dejupụtara ka nwere akara."
        : `Igbe ${boxes} AI dejupụtara ka nwere akara.`,
    aiUnreadable: (figures) =>
      figures === 1
        ? "Enweghị ike ịgụ ọnụọgụ 1 nke ọma, a hapụrụ ya efu."
        : `Enweghị ike ịgụ ọnụọgụ ${figures} nke ọma, a hapụrụ ha efu.`,
    party: "Otu",
    partyN: (n) => `Otu ${n}`,
    partyNameAria: (n) => `Aha otu ${n}`,
  },

  photo: {
    reading: "A na-agụ foto ahụ…",
    errors: {
      open: "Anyị enweghị ike imepe foto ahụ. Nwaa nke ọzọ, ma ọ bụ dee ọnụọgụ ndị ahụ n'onwe gị.",
      network: "Anyị enweghị ike iru VoteLens. Lelee njikọ ịntanetị gị, ma ọ bụ dee ọnụọgụ ndị ahụ n'onwe gị.",
      notSheet: "Foto ahụ adịghị ka mpempe akwụkwọ nsonaazụ. Nwaa foto doro anya nke fọm ahụ niile.",
      unreadable:
        "Anyị enweghị ike ịgụ ọnụọgụ ndị dị na foto ahụ. See foto doro anya karịa, kwụ ọtọ, ma ọ bụ dee ha n'onwe gị.",
      rateLimited: "Foto dị ukwuu ugbu a. Dee ọnụọgụ ndị ahụ n'onwe gị, ma ọ bụ nwaa ọzọ ma emechaa.",
      tooBig: "Foto ahụ buru oke ibu. Nwaa nke ọzọ, ma ọ bụ dee ọnụọgụ ndị ahụ n'onwe gị.",
      generic: "Anyị enweghị ike ịgụ foto ahụ. Dee ọnụọgụ ndị ahụ n'onwe gị.",
    },
  },

  resultCheck: {
    step: "Nzọụkwụ 3 · mgbe ọgụgụ vootu gasịrị",
    title: "Lelee nsonaazụ ebe ntuli aka gị",
    introBefore:
      "Depụta ọnụọgụ ndị dị na Fọm EC8A a mara n'ebe ntuli aka gị, na nke dị na mpempe akwụkwọ ebe ntuli aka gị na ",
    introLink: "ọnụ ụzọ IReV nke INEC",
    introAfter:
      ". Hapụ efu ihe ọ bụla ị na-enweghị ike ịgụ: a na-awụfe igbe efu, a naghị agụ ya dịka efu. Dee 0 maka otu na-enweghị vootu ọ bụla.",
    privacyPhoto:
      "Ọnụọgụ ị dere na-anọ na ngwaọrụ gị. Ọ bụrụ na ị jiri foto, a na-eziga ya onye na-enye anyị AI ka ọ gụọ ya, a naghị echekwa ya.",
    privacyNoPhoto: "Ọnụọgụ ndị ahụ na-anọ na ngwaọrụ gị.",
    photoTitle: "Belata ide ihe: ka AI gụọ foto nke mpempe akwụkwọ ọ bụla",
    photoPoster: "Foto mpempe akwụkwọ dị n'ebe ntuli aka gị",
    photoIrev: "Foto ma ọ bụ nseta ihuenyo si na IReV",
    aiRead: (figures, side) =>
      `AI gụrụ ọnụọgụ ${figures} site na ${side === "poster" ? "mpempe akwụkwọ dị n'ebe ntuli aka gị" : "mpempe akwụkwọ IReV"}.`,
    aiHighlighted:
      "Ha nwere akara. Tụnyere nke ọ bụla na mpempe akwụkwọ ahụ, ma dozie njehie ọ bụla tupu ị lelee.",
    aiTypeIn: "Dee ihe ọ bụla ị nwere ike ịgụ.",
    aiOtherUnit: (shown, yours) =>
      `Mpempe akwụkwọ a na-egosi ebe ntuli aka ${shown}, ọ bụghị ebe ntuli aka gị ${yours ?? ""}. Gbaa mbọ hụ na ọ bụ mpempe akwụkwọ ziri ezi.`,
    columns: { poster: "N'ebe ntuli aka gị", irev: "Na IReV" },
    votesAria: {
      poster: (n) => `Vootu otu ${n} n'ebe ntuli aka gị`,
      irev: (n) => `Vootu otu ${n} na IReV`,
    },
    fieldAria: { poster: (label) => `${label} n'ebe ntuli aka gị`, irev: (label) => `${label} na IReV` },
    addParty: "+ Tinye otu",
    totalsTitle: "Mkpokọta dị na mpempe akwụkwọ ahụ",
    check: "Lelee ọnụọgụ ndị ahụ",
    clear: "Hichapụ",
    formErrors: {
      unnamed: (rows) => `Tinye aha otu maka ahịrị ${rows.join(", ")}, ma ọ bụ hichapụ ọnụọgụ ya.`,
      empty: "Dee opekata mpe otu otu na vootu ya.",
    },
    verdicts: {
      match: "Ndekọ abụọ ahụ dakọrọ, ngụkọ ha ziri ezi.",
      matchPartial: "Ọnụọgụ niile e nwere ike itunyere dakọrọ, ọ dịghị ngụkọ na-ezighị ezi.",
      mismatch: "Ndekọ abụọ ahụ adakọghị.",
      sheetProblem: "Ndekọ ndị ahụ dakọrọ, mana ngụkọ ọnụọgụ ndị ahụ ezighị ezi.",
      invalid: "Ụfọdụ ọnụọgụ abụghị ọnụọgụ zuru oke. Dozie ha ma lelee ọzọ.",
      posterGood:
        "Ngụkọ mpempe akwụkwọ ebe ntuli aka gị ziri ezi. Dee ọnụọgụ IReV mgbe ha pụtara ka i tunyere ha.",
      posterBad: "Ngụkọ mpempe akwụkwọ ebe ntuli aka gị ezighị ezi.",
      irevGood:
        "Ngụkọ ihe a bulitere na IReV ziri ezi. Dee ọnụọgụ a mara ọkwa n'ebe ntuli aka gị ka i tunyere ha.",
      irevBad: "Ngụkọ ihe a bulitere na IReV ezighị ezi.",
    },
    lists: {
      comparison: "Ọdịiche dị n'etiti ndekọ abụọ ahụ",
      poster: "Nsogbu dị na mpempe akwụkwọ ebe ntuli aka gị",
      irev: "Nsogbu dị n'ihe a bulitere na IReV",
      notes: "E leleghị",
    },
    advice:
      "Buru ụzọ hụ na i depụtara ọnụọgụ ọ bụla nke ọma. Ọ bụrụ na ọdịiche ahụ bụ eziokwu, chekwaa foto mpempe akwụkwọ a mara, ma kesaa ya na otu ndị nlekọta a kwadoro.",
    aiPendingAfter: "Tụnyere ha na mpempe akwụkwọ ahụ tupu ị tụkwasị nsonaazụ a obi ma ọ bụ kesaa ya.",
    aiConfirm: "Atụnyerela m ha na mpempe akwụkwọ ahụ",
    shareTitle: (unitCode) => `Nlele nsonaazụ VoteLens${unitCode ? ` maka ebe ntuli aka ${unitCode}` : ""}:`,
    shareCta: (url) => `Lelee ebe ntuli aka nke gị: ${url}`,
  },

  collation: {
    kicker: "Nzọụkwụ 4 · n'ebe nchịkọta",
    title: "Lelee mkpokọta wọọdụ gị",
    introBefore:
      "N'ebe nchịkọta nsonaazụ wọọdụ, a na-agbakọ nsonaazụ ebe ntuli aka niile dị na wọọdụ ahụ ma mara ọkwa ya. Dee mkpokọta wọọdụ a mara ọkwa, wee dee ọnụọgụ ebe ntuli aka ọ bụla site na ",
    introLink: "ọnụ ụzọ IReV nke INEC",
    introAfter: ", VoteLens ga-agbakọrọ gị ebe ntuli aka ndị ahụ.",
    storage:
      "Hapụ efu ihe ọ bụla ị na-enweghị: a na-awụfe igbe efu, a naghị agụ ya dịka efu. Ihe ị dere na-anọ naanị na ngwaọrụ a, ka i wee nwee ike ịlọghachi ka ebe ntuli aka ndị ọzọ na-apụta na IReV.",
    photoPrivacy:
      "Ọ bụrụ na ị jiri foto, a na-eziga ya onye na-enye anyị AI ka ọ gụọ ya, a naghị echekwa ya.",
    wardTitle: "1. Kedu wọọdụ",
    wardCode: "Koodu wọọdụ",
    wardPlaceholder: "dịka 24/09/05",
    wardHint: "Akụkụ atọ mbụ nke koodu ebe ntuli aka",
    wardErrors: {
      empty: "Dee koodu wọọdụ.",
      shape:
        "Koodu wọọdụ nwere akụkụ atọ: steeti, ọchịchị ime obodo na wọọdụ (akụkụ atọ mbụ nke koodu ebe ntuli aka, dịka 24/09/05).",
    },
    expectedUnits: "Ebe ntuli aka dị na wọọdụ ahụ (ọ bụrụ na ị ma)",
    announcedTitle: "2. Mkpokọta a mara ọkwa maka wọọdụ ahụ",
    announcedHelp: "Dịka a mara ọkwa ya n'ebe nchịkọta (Fọm EC8B), otu n'otu.",
    announcedColumn: "A mara ọkwa",
    announcedAria: (party) => `Mkpokọta wọọdụ a mara ọkwa maka ${party}`,
    unitsTitle: "3. Nsonaazụ ebe ntuli aka ọ bụla",
    unitsHelp: "Site na mpempe akwụkwọ ebe ntuli aka ọ bụla (Fọm EC8A) na IReV. Dee 0 maka otu na-enweghị vootu ọ bụla.",
    photoTitle: "Belata ide ihe: ka AI gụọ mpempe akwụkwọ ebe ntuli aka ọ bụla",
    photoButton: "Tinye ebe ntuli aka site na foto ma ọ bụ nseta ihuenyo",
    aiRead: (figures, unitCode) =>
      `AI gụrụ ọnụọgụ ${figures}${unitCode ? ` maka ebe ntuli aka ${unitCode}` : ""}.`,
    aiHighlighted: "Ha nwere akara. Tụnyere nke ọ bụla na mpempe akwụkwọ ahụ, ma dozie njehie ọ bụla.",
    aiNoCode: "Enweghị ike ịgụ koodu ebe ntuli aka ahụ. Dee ya site na mpempe akwụkwọ ahụ.",
    aiOtherWard: "Mpempe akwụkwọ a si na wọọdụ ọzọ. Wepụ ya, ma ọ bụ lelee koodu wọọdụ.",
    unitCode: (n) => `Koodu ebe ntuli aka ${n}`,
    unitPlaceholder: "dịka 24/09/05/011",
    remove: "Wepụ",
    removeAria: (n) => `Wepụ ebe ntuli aka ${n}`,
    namePartiesFirst: "Buru ụzọ tinye aha otu ndị ahụ na nzọụkwụ 2.",
    unitVotesAria: (party, n) => `Vootu ${party} n'ebe ntuli aka ${n}`,
    addUnit: "+ Tinye ebe ntuli aka",
    check: "Lelee mkpokọta wọọdụ",
    startOver: "Malite ọzọ",
    fixFirst: "Buru ụzọ dozie ndị a:",
    unitCodeError: (unit, reason) => `Ebe ntuli aka ${unit}: ${reason}`,
    errors: {
      "no-party": () => "Tinye opekata mpe otu otu.",
      "unnamed-party": (e) => `Nye ahịrị otu ${list(e.rows.map(String))} aha, ma ọ bụ hichapụ ọnụọgụ ya.`,
      "duplicate-party": (e) => `Otu ọ bụla kwesịrị ịpụta naanị otu ugboro (${e.parties.join(", ")} pụtara ugboro abụọ).`,
      "bad-announced": () => "Ụfọdụ ọnụọgụ a mara ọkwa abụghị ọnụọgụ zuru oke.",
      "no-announced": () => "Dee opekata mpe otu ọnụọgụ wọọdụ a mara ọkwa.",
      "no-units": () => "Tinye opekata mpe otu ebe ntuli aka.",
      "unit-no-code": (e) => `Ebe ntuli aka ${e.unit} chọrọ koodu ya.`,
      "unit-other-ward": (e) => `Ebe ntuli aka ${e.code} adịghị na wọọdụ ${e.ward}.`,
      "unit-twice": (e) => `E debanyere ebe ntuli aka ${e.code} ugboro abụọ (${e.first} na ${e.second}).`,
      "unit-bad-number": (e) => `Ebe ntuli aka ${e.unit} nwere ọnụọgụ ndị na-abụghị ọnụọgụ zuru oke.`,
      "unit-empty": (e) => `Ebe ntuli aka ${e.unit} enweghị ọnụọgụ ọ bụla ka.`,
      "expected-bad": () => "Ọnụọgụ ebe ntuli aka dị na wọọdụ ahụ kwesịrị ịbụ ọnụọgụ zuru oke karịa 0.",
      "expected-too-few": (e) =>
        `I debanyere ebe ntuli aka ${e.entered}, karịa ${e.expected} i kwuru na wọọdụ ahụ nwere.`,
    },
    verdicts: {
      bad: "Mkpokọta wọọdụ a mara ọkwa adakọghị na ebe ntuli aka ndị ahụ.",
      warning: "Ụfọdụ mkpokọta a mara ọkwa dị elu karịa ebe ntuli aka e debanyere ruo ugbu a.",
      good: (units) =>
        `Mkpokọta wọọdụ a mara ọkwa dakọrọ na ${units === 1 ? "ebe ntuli aka 1" : `ebe ntuli aka ${units}`} e debanyere.`,
    },
    table: { announced: "A mara ọkwa", sum: "Mkpokọta ebe ntuli aka", difference: "Ọdịiche" },
    problems: "Ihe na-adakọghị",
    notes: "E leleghị ya nke ọma",
    coverage: {
      complete: (units) =>
        units === 1 ? "Naanị ebe ntuli aka dị na wọọdụ ahụ dị n'ime ya." : `Ebe ntuli aka ${units} niile dị na wọọdụ ahụ dị n'ime ya.`,
      partial: (counted, expected) => `Ebe ntuli aka ${counted} n'ime ${expected} nke wọọdụ ahụ dị n'ime ya.`,
      unknown:
        "Tinye ebe ntuli aka ọ bụla dị na wọọdụ ahụ maka nlele zuru oke. Ọ bụrụ na ị ma ole ha dị, dee ọnụọgụ ahụ n'elu.",
    },
    advice:
      "Hụ na i depụtara ọnụọgụ ọ bụla nke ọma, na ọ dịghị ebe ntuli aka furu efu ma ọ bụ e debanyere ugboro abụọ. Ọ bụrụ na ọdịiche ahụ bụ eziokwu, chekwaa ndetu na foto gị, ma kesaa ha na otu ndị nlekọta a kwadoro.",
    aiPendingAfter: "Tụnyere ha na mpempe akwụkwọ ndị ahụ tupu ị tụkwasị nsonaazụ a obi ma ọ bụ kesaa ya.",
    aiConfirm: "Atụnyerela m ha na mpempe akwụkwọ ndị ahụ",
    shareTitle: (ward) => `Nlele nchịkọta VoteLens maka wọọdụ ${ward}:`,
    shareCta: (url) => `Lelee wọọdụ nke gị: ${url}`,
    footer:
      "VoteLens bụ ọrụ obodo nọọrọ onwe ya, ọ nweghị njikọ na INEC. Ọdịiche ebe a bụ ihe kpatara ilekwasị anya, ọ bụghị ihe akaebe nke aghụghọ: buru ụzọ lelee ọnụọgụ gị.",
    back: "Laghachi na Follow My Vote",
  },
};
