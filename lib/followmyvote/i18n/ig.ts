import type { FollowText } from "./en";

/** Igbo. DRAFT: machine-assisted, not yet reviewed by a native speaker. */
export const ig: FollowText = {
  languageName: "Igbo",
  date: {
    months: ["Jenụwarị", "Febrụwarị", "Maachị", "Epreel", "Mee", "Jun", "Julaị", "Ọgọọst", "Septemba", "Ọktoba", "Novemba", "Disemba"],
    weekdays: ["Sọndee", "Mọnde", "Tiuzdee", "Wenezdee", "Tọọzdee", "Fraịdee", "Satọdee"],
  },
  picker: { label: "Asụsụ" },
  draftNotice:
    "Ntụgharị Igbo a bụ nke mbụ; onye na-asụ Igbo nke ọma eleghị ya anya. Ọ bụrụ na ihe ọ bụla edoghị anya, gbanwee gaa n'asụsụ Bekee.",
  englishOnly: "Akụkụ a dị n'asụsụ Bekee ugbu a; ntụgharị ya na-abịa.",

  hero: {
    kicker: "Ntuli aka izugbe 2027",
    title: "Soro vootu gị site na ndebanye aha ruo na nsonaazụ.",
    intro:
      "Kwadebe maka ụbọchị ntuli aka, wee lelee na nsonaazụ INEC bulitere maka ebe ntuli aka gị dakọrọ na nke a mara ọkwa n'ebe ntuli aka gị. Ọ dịghị mkpa ka i mepee akaụntụ.",
  },

  countdown: {
    today: "Taa",
    tomorrow: "Echi",
    inDays: (days) => `N'ime ụbọchị ${days}`,
    complete: "Kalenda ntuli aka izugbe 2027 agwụla.",
    loading: "Na-ebuli kalenda…",
    source: "Ụbọchị ndị a si na kalenda INEC degharịrị maka ntuli aka izugbe 2027.",
  },

  milestones: {
    "certified-register": "INEC na-ebipụta ndepụta aha ndị ntuli aka a kwadoro",
    "notice-of-poll": "INEC na-ebipụta ọkwa ntuli aka",
    "presidential-campaigns-end":
      "Mkpọsa ntuli aka onye isi ala na Nzukọ Omebe Iwu Etiti na-akwụsị",
    "presidential-election": "Ntuli aka onye isi ala na Nzukọ Omebe Iwu Etiti",
    "governorship-election": "Ntuli aka gọvanọ na Ụlọ Omebe Iwu Steeti",
  },

  unit: {
    yourUnit: "Ebe ntuli aka gị",
    change: "Gbanwee ebe",
    wardCode: "Koodu wọọdụ",
    lgaCode: "Koodu ọchịchị ime obodo",
    state: "Steeti",
    whatYouVoteFor: "Ihe ị ga-atụ vootu maka ya ebe a",
    firstBallot: "Onye isi ala na Nzukọ Omebe Iwu Etiti",
    secondBallot: {
      "governorship-and-assembly": "Gọvanọ na Ụlọ Omebe Iwu Steeti",
      "assembly-only":
        "Ụlọ Omebe Iwu Steeti naanị (a na-eme ntuli aka gọvanọ unu n'oge ọzọ)",
      none: "Enweghị ntuli aka na FCT (Abuja) n'ụbọchị a",
    },
    step: "Nzọụkwụ 1",
    enterTitle: "Tinye koodu ebe ntuli aka gị",
    helpBefore: "Ọ dị na kaadị ntuli aka gị (PVC) na nsonaazụ gị na ",
    helpLink: "ebe nlele aha ndị ntuli aka nke INEC",
    helpAfter: ". Naanị koodu ahụ ka anyị na-edebe, n'ime ihe nchọgharị a.",
    inputLabel: "Koodu ebe ntuli aka",
    placeholder: "dịka 24/09/05/011",
    submit: "Soro ebe a",
    errors: {
      empty: "Tinye koodu ebe ntuli aka gị.",
      shape:
        "Koodu ebe ntuli aka nwere akụkụ anọ: steeti, ọchịchị ime obodo, wọọdụ na ebe ntuli aka (dịka 24/09/05/011).",
      partFormat: (part, width) =>
        `Akụkụ ${part} nke koodu ahụ kwesịrị ịbụ nọmba nwere ọnụọgụ ${width} ma ọ bụ obere karịa.`,
      partZero: (part) => `Akụkụ ${part} nke koodu ahụ enweghị ike ịbụ efu.`,
      state: "Akụkụ mbụ nke koodu ahụ kwesịrị ịbụ nọmba steeti site na 01 ruo 37.",
    },
  },

  checklist: {
    step: "Nzọụkwụ 2",
    title: "Ndepụta nkwadebe ntuli aka gị",
    progress: (done, total) => `${done} n'ime ${total} emechaala`,
    progressLabel: "Ọganihu ndepụta",
    phases: {
      before: "Tupu ụbọchị ntuli aka",
      "election-day": "N'ụbọchị ntuli aka",
      after: "Mgbe a gụchara vootu",
    },
    steps: {
      "on-register": {
        title: "Gbaa mbọ hụ na aha gị dị na ndepụta",
        detail:
          "Chọọ ya site na VIN gị, ma ọ bụ aha gị na ụbọchị ọmụmụ gị. Lelee ọzọ mgbe INEC bipụtara ndepụta a kwadoro na 15 Disemba, n'ihi na aha nwere ike ịgbanwe ma ọ bụ pụọ n'etiti ndepụta mbụ na nke ikpeazụ.",
        link: "Nlele aha ndị ntuli aka nke INEC",
      },
      "know-unit": {
        title: "Dee koodu ebe ntuli aka gị",
        detail:
          "Nsonaazụ nlele ahụ na-egosi ebe ntuli aka gị na koodu ya. Tinye koodu ahụ ebe a ka VoteLens wee soro ebe ntuli aka gị.",
        link: "",
      },
      "pvc-in-hand": {
        title: "Nwee kaadị ntuli aka gị (PVC) n'aka",
        detail:
          "Ọ bụrụ na ị natabeghị ya, lelee ọnọdụ ya na ebe nrụọrụ INEC, ma nara ya n'ebe a kpọrọ aha tupu a kwụsị inye ya na steeti gị.",
        link: "Ebe nrụọrụ CVR nke INEC",
      },
      "plan-day": {
        title: "Hazie ụbọchị ntuli aka gị",
        detail:
          "Lelee oge ntuli aka n'ọkwa ntuli aka INEC (nke ga-apụta na 29 Disemba), mara otu ị ga-esi ruo ebe ntuli aka gị, ma tụọ anya na a ga-egbochi njem n'ụbọchị ahụ.",
        link: "",
      },
      "see-count": {
        title: "Hụ nsonaazụ a mara ọkwa n'ebe ntuli aka gị",
        detail:
          "Mgbe a gụchara vootu, a na-ama ọkwa nsonaazụ ma kwanye otu mbipụta Fọm EC8A n'ebe ntuli aka ahụ. Ọ bụrụ na ọ dị mma, dee ọnụọgụ ndị ahụ ma ọ bụ see foto ha. Esela ndị ọrụ okwu, egbochikwala onye ọ bụla.",
        link: "",
      },
      "compare-irev": {
        title: "Tụnyere ya na nke INEC bulitere",
        detail:
          "Chọta Fọm EC8A nke ebe ntuli aka gị na ebe nlele nsonaazụ INEC (IReV), ma tinye ọnụọgụ abụọ ahụ n'okpuru. VoteLens ga-elele ma ha dakọrọ, na ma ngụkọ dị na mpempe akwụkwọ ahụ ziri ezi.",
        link: "Ebe nlele nsonaazụ INEC (IReV)",
      },
    },
  },

  collationCard: {
    step: "Nzọụkwụ 4 · n'ebe nchịkọta",
    title: "Lelee mkpokọta wọọdụ gị",
    body: "A na-agbakọ nsonaazụ ebe ntuli aka niile n'ebe nchịkọta nsonaazụ wọọdụ. INEC agaghị ebipụta mkpokọta wọọdụ na IReV na 2027, ya mere tụnyere mkpokọta a mara ọkwa n'ebe nchịkọta ahụ na mpempe akwụkwọ nsonaazụ nke ebe ntuli aka dị na wọọdụ gị na IReV.",
    cta: "Lelee mkpokọta wọọdụ",
    englishOnlyPage: "Ibe nlele wọọdụ dị n'asụsụ Bekee ugbu a.",
  },

  alerts: {
    optional: "Nhọrọ",
    title: "Nweta ncheta maka ebe ntuli aka gị",
    intro:
      "Ncheta tupu ụbọchị ọ bụla dị mkpa, na ozi mgbe ọ dị mkpa ilele nsonaazụ ebe ntuli aka gị.",
    off: "Agbanyebeghị ncheta. Ihe ndị ọzọ niile dị na ibe a na-arụ ọrụ na-enweghị ha.",
    needUnit: "Buru ụzọ tinye koodu ebe ntuli aka gị na nzọụkwụ 1.",
    doneTitle: (channel, unitCode) =>
      `Lelee ${channel === "email" ? "email" : "WhatsApp"} gị iji kwado ncheta maka ${unitCode}.`,
    doneBody:
      "Ọ dịghị ihe a ga-ezite ruo mgbe ị pịrị njikọ dị n'ozi ahụ. Ọ na-arụ ọrụ ruo awa 48. Ọ bụrụ na ọ bịaghị, lelee folda spam gị.",
    channelLegend: "Kedu ka anyị ga-esi kpọtụrụ gị?",
    contactLabel: { whatsapp: "Nọmba WhatsApp", email: "Adreesị email" },
    consentBefore:
      "Ekwenyere m ka VoteLens chekwaa ụzọ nkwurịta okwu a na koodu ebe ntuli aka m iji zitere m ncheta ntuli aka, dịka akọwara na ",
    consentLink: "ọkwa nzuzo",
    consentAfter: " (n'asụsụ Bekee).",
    emailsInEnglish: "Ozi ncheta dị n'asụsụ Bekee ugbu a.",
    sending: "Na-ezipu…",
    submit: "Zitere m njikọ nkwado",
    errors: {
      generic: "Ihe adịghị mma mere. Biko nwaa ọzọ.",
      network: "Anyị enweghị ike iru VoteLens. Lelee njikọ ịntanetị gị ma nwaa ọzọ.",
      rateLimited: "Mgbalị ndebanye aha adịla ọtụtụ. Biko nwaa ọzọ ma emechaa.",
      invalid: "Lelee nkọwa ị tinyere ma nwaa ọzọ.",
    },
  },

  footer:
    "VoteLens bụ ọrụ obodo nọọrọ onwe ya, ọ nweghịkwa njikọ ọ bụla na INEC. Ozi gọọmentị si n'aka INEC; jiri njikọ INEC dị na ibe a kwado ihe ọ bụla dị mkpa.",
};
