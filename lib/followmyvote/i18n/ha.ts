import type { FollowText } from "./en";

/**
 * Hausa. DRAFT: machine-assisted, not yet reviewed by a native speaker.
 * Uses the plural/polite "ku" form throughout, which is also gender-neutral.
 */
export const ha: FollowText = {
  languageName: "Hausa",
  date: {
    months: ["Janairu", "Faburairu", "Maris", "Afirilu", "Mayu", "Yuni", "Yuli", "Agusta", "Satumba", "Oktoba", "Nuwamba", "Disamba"],
    weekdays: ["Lahadi", "Litinin", "Talata", "Laraba", "Alhamis", "Jummaʼa", "Asabar"],
  },
  picker: { label: "Harshe" },
  draftNotice:
    "Wannan fassarar Hausa daftari ce, kuma har yanzu mai jin Hausa bai duba ta ba. Idan wani abu bai fito fili ba, ku koma Turanci.",
  englishOnly: "Wannan sashe yana cikin Turanci a yanzu; fassararsa tana nan tafe.",

  hero: {
    kicker: "Babban zaɓen 2027",
    title: "Ku bi ƙuri'arku tun daga rajista har zuwa sakamako.",
    intro:
      "Ku shirya don ranar zaɓe, sannan ku duba cewa sakamakon da INEC ta ɗora na rumfar zaɓenku ya yi daidai da wanda aka sanar a rumfarku. Ba sai kun buɗe asusu ba.",
  },

  countdown: {
    today: "Yau",
    tomorrow: "Gobe",
    inDays: (days) => `Nan da kwanaki ${days}`,
    complete: "Jadawalin babban zaɓen 2027 ya ƙare.",
    loading: "Ana loda jadawali…",
    source: "Ranakun sun fito ne daga sabon jadawalin INEC na babban zaɓen 2027.",
  },

  milestones: {
    "certified-register": "INEC za ta wallafa tabbataccen rajistar masu zaɓe",
    "notice-of-poll": "INEC za ta wallafa sanarwar zaɓe",
    "presidential-campaigns-end":
      "Ƙarshen yaƙin neman zaɓen shugaban ƙasa da na Majalisar Tarayya",
    "presidential-election": "Zaɓen shugaban ƙasa da na Majalisar Tarayya",
    "governorship-election": "Zaɓen gwamna da na Majalisar Dokokin Jiha",
  },

  unit: {
    yourUnit: "Rumfar zaɓenku",
    change: "Canza rumfa",
    wardCode: "Lambar mazaɓa",
    lgaCode: "Lambar ƙaramar hukuma",
    state: "Jiha",
    whatYouVoteFor: "Abin da za ku zaɓa a nan",
    firstBallot: "Shugaban ƙasa da Majalisar Tarayya",
    secondBallot: {
      "governorship-and-assembly": "Gwamna da Majalisar Dokokin Jiha",
      "assembly-only":
        "Majalisar Dokokin Jiha kawai (zaɓen gwamnanku yana gudana a wani lokaci daban)",
      none: "Babu zaɓe a Abuja (FCT) a wannan ranar",
    },
    step: "Mataki na 1",
    enterTitle: "Ku shigar da lambar rumfar zaɓenku",
    helpBefore: "Tana kan katin zaɓenku (PVC) da kuma cikin sakamakonku a ",
    helpLink: "shafin INEC na tantance masu zaɓe",
    helpAfter: ". Lambar kawai muke ajiyewa, a cikin wannan burauza.",
    inputLabel: "Lambar rumfar zaɓe",
    placeholder: "misali 24/09/05/011",
    submit: "Bi wannan rumfa",
    errors: {
      empty: "Ku shigar da lambar rumfar zaɓenku.",
      shape:
        "Lambar rumfar zaɓe tana da sassa huɗu: jiha, ƙaramar hukuma, mazaɓa da rumfa (misali 24/09/05/011).",
      partFormat: (part, width) =>
        `Sashe na ${part} na lambar ya kamata ya zama lamba mai tsawon da bai wuce lambobi ${width} ba.`,
      partZero: (part) => `Sashe na ${part} na lambar ba zai iya zama sifili ba.`,
      state: "Sashe na farko na lambar ya kamata ya zama lambar jiha daga 01 zuwa 37.",
    },
  },

  checklist: {
    step: "Mataki na 2",
    title: "Jerin shirye-shiryenku na zaɓe",
    progress: (done, total) => `An gama ${done} cikin ${total}`,
    progressLabel: "Ci gaban jerin",
    phases: {
      before: "Kafin ranar zaɓe",
      "election-day": "A ranar zaɓe",
      after: "Bayan ƙirga ƙuri'u",
    },
    steps: {
      "on-register": {
        title: "Ku tabbatar cewa sunanku yana cikin rajista",
        detail:
          "Ku nema da lambar VIN ɗinku, ko da sunanku da ranar haihuwarku. Ku sake dubawa bayan INEC ta wallafa tabbataccen rajista a ranar 15 ga Disamba, domin sunaye na iya canzawa ko ɓacewa tsakanin jerin farko da na ƙarshe.",
        link: "Tantance mai zaɓe na INEC",
      },
      "know-unit": {
        title: "Ku rubuta lambar rumfar zaɓenku",
        detail:
          "Sakamakon tantancewar yana nuna rumfar zaɓenku da lambarta. Ku shigar da wannan lambar a nan domin VoteLens ta bi rumfarku.",
        link: "",
      },
      "pvc-in-hand": {
        title: "Ku tabbata katin zaɓenku (PVC) yana hannunku",
        detail:
          "Idan ba ku karɓe shi ba tukuna, ku duba matsayinsa a shafin INEC, sannan ku karɓe shi a cibiyar da aka ambata kafin a rufe karɓa a jiharku.",
        link: "Shafin CVR na INEC",
      },
      "plan-day": {
        title: "Ku tsara ranar zaɓenku",
        detail:
          "Ku duba lokutan zaɓe a sanarwar zaɓe ta INEC (wadda za ta fito ranar 29 ga Disamba), ku san yadda za ku isa rumfarku, kuma ku sa ran za a taƙaita zirga-zirga a ranar.",
        link: "",
      },
      "see-count": {
        title: "Ku ga sanarwar sakamako a rumfarku",
        detail:
          "Bayan ƙirga, ana sanar da sakamakon kuma a liƙa kwafin Fom EC8A a rumfar. Idan babu haɗari, ku rubuta ko ku ɗauki hoton alƙaluman. Kada ku yi jayayya da jami'ai ko ku hana kowa aikinsa.",
        link: "",
      },
      "compare-irev": {
        title: "Ku kwatanta shi da abin da INEC ta ɗora",
        detail:
          "Ku nemo Fom EC8A na rumfarku a shafin INEC na duba sakamako (IReV), sannan ku shigar da alƙaluman biyu a ƙasa. VoteLens za ta duba ko sun yi daidai, kuma ko lissafin takardar ya yi daidai.",
        link: "Shafin INEC na duba sakamako (IReV)",
      },
    },
  },

  collationCard: {
    step: "Mataki na 4 · a wurin tattara sakamako",
    title: "Ku duba jimillar mazaɓarku",
    body: "Ana haɗa sakamakon rumfunan zaɓe a cibiyar tattara sakamakon mazaɓa. INEC ba za ta wallafa jimillar mazaɓa a IReV a 2027 ba, don haka ku kwatanta jimillar da aka sanar a cibiyar da takardun sakamakon rumfunan mazaɓarku a IReV.",
    cta: "Duba jimillar mazaɓa",
    englishOnlyPage: "Shafin duba mazaɓa yana cikin Turanci a yanzu.",
  },

  alerts: {
    optional: "Ba dole ba ne",
    title: "Ku karɓi tunatarwa game da rumfarku",
    intro:
      "Tunatarwa kafin kowace muhimmiyar rana, da saƙo lokacin da sakamakon rumfarku ke buƙatar dubawa.",
    off: "Ba a kunna tunatarwa ba tukuna. Sauran abubuwan da ke wannan shafin suna aiki ba tare da su ba.",
    needUnit: "Ku fara shigar da lambar rumfar zaɓenku a mataki na 1.",
    doneTitle: (channel, unitCode) =>
      `Ku duba ${channel === "email" ? "imel ɗinku" : "WhatsApp ɗinku"} domin tabbatar da tunatarwa na ${unitCode}.`,
    doneBody:
      "Ba za a aika komai ba sai kun danna mahaɗin da ke cikin wannan saƙon. Yana aiki na awa 48. Idan bai iso ba, ku duba akwatin spam.",
    channelLegend: "Ta yaya za mu same ku?",
    contactLabel: { whatsapp: "Lambar WhatsApp", email: "Adireshin imel" },
    consentBefore:
      "Na yarda VoteLens ta ajiye wannan hanyar tuntuɓa tare da lambar rumfar zaɓena domin aiko min da tunatarwar zaɓe, kamar yadda aka bayyana a ",
    consentLink: "sanarwar sirri",
    consentAfter: " (da Turanci).",
    emailsInEnglish: "Saƙonnin tunatarwa suna cikin Turanci a yanzu.",
    sending: "Ana aikawa…",
    submit: "Aiko min da mahaɗin tabbatarwa",
    errors: {
      generic: "Wani abu ya faru ba daidai ba. Da fatan za a sake gwadawa.",
      network: "Ba mu iya isa VoteLens ba. Ku duba haɗin intanet ɗinku ku sake gwadawa.",
      rateLimited: "An yi ƙoƙarin yin rajista sau da yawa. Da fatan za a sake gwadawa nan gaba.",
      invalid: "Ku duba bayanan da kuka shigar ku sake gwadawa.",
    },
  },

  footer:
    "VoteLens aikin al'umma ne mai zaman kansa kuma ba shi da alaƙa da INEC. Bayanan hukuma daga INEC suke; ku yi amfani da mahaɗan INEC da ke wannan shafin don tabbatar da duk wani muhimmin abu.",
};
