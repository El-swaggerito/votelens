import type { CollationLevel, NumericField, ResultSource } from "../integrity";
import type { ToolsText } from "./tools.en";

/** Hausa text for the checking tools. DRAFT: not yet reviewed by a native speaker. */

const list = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} da ${items[items.length - 1]}`;

const fields: Record<NumericField, string> = {
  registeredVoters: "masu rajista",
  accreditedVoters: "masu zaɓe da aka tantance",
  rejectedVotes: "ƙuri'un da aka ƙi",
  totalValidVotes: "jimillar ƙuri'u masu inganci",
  totalVotesCast: "jimillar ƙuri'un da aka kaɗa",
};
const sources: Record<ResultSource, string> = {
  irev: "abin da aka ɗora a IReV",
  "pu-poster": "takardar da aka liƙa a rumfa",
  "agent-copy": "kwafin wakilin jam'iyya",
  announced: "alƙaluman da aka sanar",
  other: "wani bayani",
};
const levels: Record<CollationLevel, string> = {
  ward: "mazaɓa",
  lga: "ƙaramar hukuma",
  state: "jiha",
};

export const haTools: ToolsText = {
  checks: {
    fieldTitles: {
      registeredVoters: "Masu rajista",
      accreditedVoters: "Masu zaɓe da aka tantance",
      rejectedVotes: "Ƙuri'un da aka ƙi",
      totalValidVotes: "Jimillar ƙuri'u masu inganci",
      totalVotesCast: "Jimillar ƙuri'un da aka kaɗa",
    },
    issue: {
      "invalid-field": (d) => `Adadin ${fields[d.field]} dole ya zama cikakkiyar lamba, sifili ko sama da haka.`,
      "invalid-party": (d) => `Adadin ${d.party} dole ya zama cikakkiyar lamba, sifili ko sama da haka.`,
      "no-votes": () => "Ba a shigar da alƙaluman kowace jam'iyya ba, don haka ba za a iya duba takardar ba.",
      "sheet-partial": (d) =>
        `Ba a shigar da adadi na ${list(d.parties)} ba, don haka an duba jimillar ne kaɗan kawai.`,
      "valid-total": (d) =>
        d.lowerBound
          ? `Alƙaluman jam'iyyun da aka shigar sun riga sun kai ${d.sum}, fiye da jimillar ƙuri'u masu inganci ${d.total} da ke kan takardar.`
          : `Alƙaluman jam'iyyun sun kai ${d.sum}, amma takardar ta ce jimillar ƙuri'u masu inganci ${d.total} ce.`,
      "cast-total": (d) =>
        d.lowerBound
          ? `Ƙuri'u masu inganci da aka shigar (${d.valid}) tare da ƙuri'un da aka ƙi (${d.rejected}) sun riga sun kai ${d.sum}, fiye da jimillar ƙuri'un da aka kaɗa ${d.total} da ke kan takardar.`
          : `Ƙuri'u masu inganci (${d.valid}) tare da ƙuri'un da aka ƙi (${d.rejected}) sun kai ${d.sum}, amma takardar ta ce jimillar ƙuri'un da aka kaɗa ${d.total} ce.`,
      overvoting: (d) =>
        `An kaɗa ƙuri'u ${d.lowerBound ? "aƙalla " : ""}${d.cast} amma masu zaɓe ${d.accredited} kawai aka tantance. Ƙuri'un da aka kaɗa kada su wuce adadin masu zaɓe da aka tantance.`,
      "accredited-over-registered": (d) =>
        `An tantance masu zaɓe ${d.accredited} amma ${d.registered} kawai ke da rajista a wannan rumfar.`,
      "party-mismatch": (d) =>
        `${d.party}: ${d.expected} a ${sources[d.reference]}, ${d.actual} a ${sources[d.candidate]}.`,
      "field-mismatch": (d) =>
        `${fields[d.field].charAt(0).toUpperCase()}${fields[d.field].slice(1)}: ${d.expected} a ${sources[d.reference]}, ${d.actual} a ${sources[d.candidate]}.`,
      "compare-unread": (d) =>
        `Ba a iya kwatanta ${list(d.parties)} ba: an bar wani adadi babu komai a ɗaya daga cikin bayanan.`,
      coverage: (d) =>
        `Rumfuna ${d.counted} kawai cikin ${d.expected} aka saka, don haka alƙaluman da aka sanar da suka fi yawa na iya fitowa daga rumfunan da ba a gani ba tukuna.`,
      "collation-below": (d) =>
        `${d.party}: jimillar ${levels[d.level]} da aka sanar (${d.announced}) ta yi ƙasa da ƙuri'u ${d.sum} da ke cikin rumfunan da aka ƙirga${d.final ? "" : " zuwa yanzu"}.`,
      "collation-above": (d) =>
        `${d.party}: jimillar ${levels[d.level]} da aka sanar (${d.announced}) ta fi ƙuri'u ${d.sum} da ke cikin rumfunan da aka ƙirga${d.final ? "" : " zuwa yanzu"}.`,
      "collation-unit-blank": (d) =>
        `${d.party}: ${d.units === 1 ? "rumfa 1 ba ta da" : `rumfuna ${d.units} ba su da`} adadi, don haka an duba jimillarta kaɗan kawai.`,
      "collation-not-entered": (d) =>
        `Ba a shigar da adadin da aka sanar na ${list(d.parties)} ba, don haka ba a duba ${d.parties.length === 1 ? "ta" : "su"} ba.`,
    },
  },

  common: {
    share: "Raba a WhatsApp",
    aiPending: (boxes) =>
      boxes === 1
        ? "Akwati 1 da AI ta cika yana nan da alama."
        : `Akwatuna ${boxes} da AI ta cika suna nan da alama.`,
    aiUnreadable: (figures) =>
      figures === 1
        ? "Ba a iya karanta adadi 1 sosai ba, an bar shi babu komai."
        : `Ba a iya karanta adadi ${figures} sosai ba, an bar su babu komai.`,
    party: "Jam'iyya",
    partyN: (n) => `Jam'iyya ta ${n}`,
    partyNameAria: (n) => `Sunan jam'iyya ta ${n}`,
  },

  photo: {
    reading: "Ana karanta hoton…",
    errors: {
      open: "Ba mu iya buɗe wannan hoton ba. Ku gwada wani, ko ku rubuta alƙaluman da hannu.",
      network: "Ba mu iya isa VoteLens ba. Ku duba haɗin intanet ɗinku, ko ku rubuta alƙaluman da hannu.",
      notSheet: "Wannan hoton bai yi kama da takardar sakamako ba. Ku gwada hoto mafi haske na dukan fom ɗin.",
      unreadable:
        "Ba mu iya karanta alƙaluman daga wannan hoton ba. Ku ɗauki hoto mafi kyau kai tsaye, ko ku rubuta su da hannu.",
      rateLimited: "An aiko hotuna da yawa a yanzu. Ku rubuta alƙaluman da hannu, ko ku sake gwadawa nan gaba.",
      tooBig: "Hoton ya yi girma sosai. Ku gwada wani, ko ku rubuta alƙaluman da hannu.",
      generic: "Ba mu iya karanta wannan hoton ba. Ku rubuta alƙaluman da hannu.",
    },
  },

  resultCheck: {
    step: "Mataki na 3 · bayan ƙirga",
    title: "Ku duba sakamakon rumfarku",
    introBefore:
      "Ku kwafi alƙaluman daga Fom EC8A da aka liƙa a rumfarku, da kuma daga takardar rumfarku a ",
    introLink: "shafin IReV na INEC",
    introAfter:
      ". Ku bar duk abin da ba ku iya karantawa ba babu komai: ana tsallake akwatin da babu komai, ba a ƙidaya shi a matsayin sifili. Ku rubuta 0 ga jam'iyyar da ba ta sami ƙuri'a ba.",
    privacyPhoto:
      "Alƙaluman da kuka rubuta suna zama a na'urarku. Idan kun yi amfani da hoto, ana aika shi ga mai samar mana da AI don karantawa, kuma ba a ajiye shi.",
    privacyNoPhoto: "Alƙaluman suna zama a na'urarku.",
    photoTitle: "Ku rage rubutu: bari AI ta karanta hoton kowace takarda",
    photoPoster: "Hoton takardar da ke rumfarku",
    photoIrev: "Hoto ko hoton allo daga IReV",
    aiRead: (figures, side) =>
      `AI ta karanta alƙalumai ${figures} daga ${side === "poster" ? "takardar da ke rumfarku" : "takardar IReV"}.`,
    aiHighlighted:
      "Suna da alama. Ku kwatanta kowanne da takardar, ku gyara kuskure kafin ku duba.",
    aiTypeIn: "Ku rubuta duk abin da kuke iya karantawa.",
    aiOtherUnit: (shown, yours) =>
      `Wannan takardar tana nuna rumfa ${shown}, ba rumfarku ${yours ?? ""} ba. Ku tabbata takardar da ta dace ce.`,
    columns: { poster: "A rumfarku", irev: "A IReV" },
    votesAria: {
      poster: (n) => `Ƙuri'un jam'iyya ta ${n} a rumfarku`,
      irev: (n) => `Ƙuri'un jam'iyya ta ${n} a IReV`,
    },
    fieldAria: { poster: (label) => `${label} a rumfarku`, irev: (label) => `${label} a IReV` },
    addParty: "+ Ƙara jam'iyya",
    totalsTitle: "Jimilla a kan takardar",
    check: "Duba alƙaluman",
    clear: "Share",
    formErrors: {
      unnamed: (rows) => `Ku saka sunan jam'iyya a layi na ${rows.join(", ")}, ko ku share alƙalumansa.`,
      empty: "Ku shigar da aƙalla jam'iyya ɗaya da ƙuri'unta.",
    },
    verdicts: {
      match: "Bayanan biyu sun yi daidai, kuma lissafinsu ya yi daidai.",
      matchPartial: "Duk alƙaluman da aka iya kwatantawa sun yi daidai, kuma babu lissafin da ya saɓa.",
      mismatch: "Bayanan biyu ba su yi daidai ba.",
      sheetProblem: "Bayanan sun yi daidai da juna, amma lissafin alƙaluman bai yi daidai ba.",
      invalid: "Wasu alƙalumai ba cikakkun lambobi ba ne. Ku gyara su ku sake dubawa.",
      posterGood:
        "Lissafin takardar rumfarku ya yi daidai. Ku shigar da alƙaluman IReV idan sun fito don kwatantawa.",
      posterBad: "Lissafin takardar rumfarku bai yi daidai ba.",
      irevGood:
        "Lissafin abin da aka ɗora a IReV ya yi daidai. Ku shigar da alƙaluman da aka sanar a rumfarku don kwatantawa.",
      irevBad: "Lissafin abin da aka ɗora a IReV bai yi daidai ba.",
    },
    lists: {
      comparison: "Bambance-bambance tsakanin bayanan biyu",
      poster: "Matsaloli a takardar rumfarku",
      irev: "Matsaloli a abin da aka ɗora a IReV",
      notes: "Ba a duba ba",
    },
    advice:
      "Ku fara tabbatar da cewa kun kwafi kowane adadi daidai. Idan bambancin gaskiya ne, ku ajiye hoton takardar da aka liƙa, ku raba shi da ƙungiyar sa ido da aka amince da ita.",
    aiPendingAfter: "Ku kwatanta su da takardar kafin ku amince da wannan sakamakon ko ku raba shi.",
    aiConfirm: "Na duba su da takardar",
    shareTitle: (unitCode) => `Binciken sakamako na VoteLens${unitCode ? ` na rumfa ${unitCode}` : ""}:`,
    shareCta: (url) => `Ku duba naku rumfar: ${url}`,
  },

  collation: {
    kicker: "Mataki na 4 · a wurin tattara sakamako",
    title: "Ku duba jimillar mazaɓarku",
    introBefore:
      "A cibiyar tattara sakamakon mazaɓa, ana haɗa sakamakon kowace rumfa a mazaɓar a sanar. Ku shigar da jimillar mazaɓa da aka sanar, sannan alƙaluman kowace rumfa daga ",
    introLink: "shafin IReV na INEC",
    introAfter: ", VoteLens kuma za ta haɗa muku na rumfunan.",
    storage:
      "Ku bar duk abin da ba ku da shi babu komai: ana tsallake shi, ba a ƙidaya shi a matsayin sifili. Abin da kuka rubuta ana ajiye shi a wannan na'urar kawai, don ku dawo yayin da ƙarin rumfuna ke fitowa a IReV.",
    photoPrivacy: "Idan kun yi amfani da hoto, ana aika shi ga mai samar mana da AI don karantawa, kuma ba a ajiye shi.",
    wardTitle: "1. Wace mazaɓa",
    wardCode: "Lambar mazaɓa",
    wardPlaceholder: "misali 24/09/05",
    wardHint: "Sassa uku na farko na lambar rumfar zaɓe",
    wardErrors: {
      empty: "Ku shigar da lambar mazaɓa.",
      shape:
        "Lambar mazaɓa tana da sassa uku: jiha, ƙaramar hukuma da mazaɓa (sassa uku na farko na lambar rumfar zaɓe, misali 24/09/05).",
    },
    expectedUnits: "Rumfunan da ke mazaɓar (idan kun sani)",
    announcedTitle: "2. Jimillar da aka sanar ta mazaɓar",
    announcedHelp: "Kamar yadda aka sanar a cibiyar tattara sakamako (Fom EC8B), jam'iyya bayan jam'iyya.",
    announcedColumn: "Da aka sanar",
    announcedAria: (party) => `Jimillar mazaɓa da aka sanar ta ${party}`,
    unitsTitle: "3. Sakamakon kowace rumfa",
    unitsHelp:
      "Daga takardar kowace rumfa (Fom EC8A) a IReV. Ku rubuta 0 ga jam'iyyar da ba ta sami ƙuri'a ba.",
    photoTitle: "Ku rage rubutu: bari AI ta karanta takardar kowace rumfa",
    photoButton: "Ƙara rumfa daga hoto ko hoton allo",
    aiRead: (figures, unitCode) =>
      `AI ta karanta alƙalumai ${figures}${unitCode ? ` na rumfa ${unitCode}` : ""}.`,
    aiHighlighted: "Suna da alama. Ku kwatanta kowanne da takardar, ku gyara kuskure.",
    aiNoCode: "Ba a iya karanta lambar rumfar ba. Ku rubuta ta daga takardar.",
    aiOtherWard: "Wannan takardar daga wata mazaɓa ce. Ku cire ta, ko ku duba lambar mazaɓa.",
    unitCode: (n) => `Lambar rumfa ta ${n}`,
    unitPlaceholder: "misali 24/09/05/011",
    remove: "Cire",
    removeAria: (n) => `Cire rumfa ta ${n}`,
    namePartiesFirst: "Ku fara saka sunayen jam'iyyu a mataki na 2.",
    unitVotesAria: (party, n) => `Ƙuri'un ${party} a rumfa ta ${n}`,
    addUnit: "+ Ƙara rumfa",
    check: "Duba jimillar mazaɓa",
    startOver: "Fara daga farko",
    fixFirst: "Ku gyara waɗannan tukuna:",
    unitCodeError: (unit, reason) => `Rumfa ta ${unit}: ${reason}`,
    errors: {
      "no-party": () => "Ku ƙara aƙalla jam'iyya ɗaya.",
      "unnamed-party": (e) => `Ku ba layin jam'iyya na ${list(e.rows.map(String))} suna, ko ku share alƙalumansa.`,
      "duplicate-party": (e) => `Kowace jam'iyya sau ɗaya kawai za a saka ta (${e.parties.join(", ")} ta bayyana sau biyu).`,
      "bad-announced": () => "Wasu alƙaluman da aka sanar ba cikakkun lambobi ba ne.",
      "no-announced": () => "Ku shigar da aƙalla adadi ɗaya da aka sanar na mazaɓa.",
      "no-units": () => "Ku ƙara aƙalla rumfa ɗaya.",
      "unit-no-code": (e) => `Rumfa ta ${e.unit} tana buƙatar lambarta.`,
      "unit-other-ward": (e) => `Rumfa ${e.code} ba ta cikin mazaɓa ${e.ward}.`,
      "unit-twice": (e) => `An shigar da rumfa ${e.code} sau biyu (ta ${e.first} da ta ${e.second}).`,
      "unit-bad-number": (e) => `Rumfa ta ${e.unit} tana da alƙaluman da ba cikakkun lambobi ba ne.`,
      "unit-empty": (e) => `Rumfa ta ${e.unit} ba ta da alƙalumai tukuna.`,
      "expected-bad": () => "Adadin rumfunan da ke mazaɓar ya kamata ya zama cikakkiyar lamba sama da 0.",
      "expected-too-few": (e) =>
        `Kun shigar da rumfuna ${e.entered}, fiye da ${e.expected} da kuka ce mazaɓar ke da su.`,
    },
    verdicts: {
      bad: "Jimillar mazaɓa da aka sanar ba ta yi daidai da rumfunan ba.",
      warning: "Wasu jimillar da aka sanar sun fi rumfunan da aka shigar zuwa yanzu.",
      good: (units) =>
        `Jimillar mazaɓa da aka sanar ta yi daidai da ${units === 1 ? "rumfa 1" : `rumfuna ${units}`} da aka shigar.`,
    },
    table: { announced: "Da aka sanar", sum: "Jimillar rumfuna", difference: "Bambanci" },
    problems: "Abin da bai yi daidai ba",
    notes: "Ba a duba sosai ba",
    coverage: {
      complete: (units) =>
        units === 1 ? "Rumfa ɗaya tilo ta mazaɓar tana ciki." : `Dukan rumfuna ${units} na mazaɓar suna ciki.`,
      partial: (counted, expected) => `Rumfuna ${counted} cikin ${expected} na mazaɓar suna ciki.`,
      unknown:
        "Ku ƙara kowace rumfa a mazaɓar don cikakken bincike. Idan kun san adadinsu, ku shigar da shi a sama.",
    },
    advice:
      "Ku tabbatar da cewa kun kwafi kowane adadi daidai, kuma babu rumfar da ta ɓace ko aka shigar sau biyu. Idan bambancin gaskiya ne, ku ajiye bayananku da hotunanku, ku raba su da ƙungiyar sa ido da aka amince da ita.",
    aiPendingAfter: "Ku kwatanta su da takardun kafin ku amince da wannan sakamakon ko ku raba shi.",
    aiConfirm: "Na duba su da takardun",
    shareTitle: (ward) => `Binciken tattara sakamako na VoteLens na mazaɓa ${ward}:`,
    shareCta: (url) => `Ku duba naku mazaɓar: ${url}`,
    footer:
      "VoteLens aikin al'umma ne mai zaman kansa kuma ba shi da alaƙa da INEC. Bambanci a nan dalili ne na ƙara dubawa, ba hujjar maguɗi ba: ku fara duba alƙaluman ku.",
    back: "Koma Follow My Vote",
  },
};
