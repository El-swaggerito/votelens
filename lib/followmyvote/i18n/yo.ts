import type { FollowText } from "./en";

/**
 * Yorùbá. DRAFT: machine-assisted, not yet reviewed by a native speaker.
 * Tone marks especially need checking.
 */
export const yo: FollowText = {
  languageName: "Yorùbá",
  date: {
    months: ["Oṣù Ṣẹ́rẹ́", "Oṣù Èrèlè", "Oṣù Ẹrẹ̀nà", "Oṣù Ìgbé", "Oṣù Ẹ̀bibi", "Oṣù Òkúdu", "Oṣù Agẹmọ", "Oṣù Ògún", "Oṣù Owewe", "Oṣù Ọ̀wàrà", "Oṣù Bélú", "Oṣù Ọ̀pẹ̀"],
    weekdays: ["Àìkú", "Ajé", "Ìsẹ́gun", "Ọjọ́rú", "Ọjọ́bọ", "Ẹtì", "Àbámẹ́ta"],
  },
  picker: { label: "Èdè" },
  draftNotice:
    "Ìtúmọ̀ Yorùbá yìí jẹ́ àkọ́kọ́, ẹni tó gbọ́ Yorùbá dáadáa kò tíì yẹ̀ ẹ́ wò. Tí ohunkóhun kò bá yé ọ, yí padà sí Gẹ̀ẹ́sì.",
  englishOnly: "Apá yìí wà ní Gẹ̀ẹ́sì fún báyìí; ìtúmọ̀ rẹ̀ ń bọ̀.",

  hero: {
    kicker: "Ìdìbò gbogbogbò 2027",
    title: "Tẹ̀lé ìbò rẹ láti ìforúkọsílẹ̀ títí dé èsì.",
    intro:
      "Múra sílẹ̀ fún ọjọ́ ìdìbò, lẹ́yìn náà ṣàyẹ̀wò pé èsì tí INEC gbé sórí ayélujára fún ibùdó ìdìbò rẹ bá èyí tí wọ́n kéde ní ibùdó rẹ mu. O kò nílò àkáǹtì.",
  },

  countdown: {
    today: "Òní",
    tomorrow: "Ọ̀la",
    inDays: (days) => `Ọjọ́ ${days} ló kù`,
    complete: "Kàlẹ́ńdà ìdìbò gbogbogbò 2027 ti parí.",
    loading: "À ń ṣí kàlẹ́ńdà…",
    source: "Àwọn ọjọ́ yìí wá láti inú àtúnṣe àkókò INEC fún ìdìbò gbogbogbò 2027.",
  },

  milestones: {
    "certified-register": "INEC tẹ ìwé orúkọ àwọn olùdìbò tí a ti fọwọ́sí jáde",
    "notice-of-poll": "INEC tẹ ìkéde ìdìbò jáde",
    "presidential-campaigns-end":
      "Ìpolongo ìdìbò Ààrẹ àti Ilé Ìgbìmọ̀ Aṣòfin Àpapọ̀ parí",
    "presidential-election": "Ìdìbò Ààrẹ àti Ilé Ìgbìmọ̀ Aṣòfin Àpapọ̀",
    "governorship-election": "Ìdìbò Gómìnà àti Ilé Ìgbìmọ̀ Aṣòfin Ìpínlẹ̀",
  },

  unit: {
    yourUnit: "Ibùdó ìdìbò rẹ",
    change: "Yí ibùdó padà",
    wardCode: "Nọ́ńbà wọ́ọ̀dù",
    lgaCode: "Nọ́ńbà ìjọba ìbílẹ̀",
    state: "Ìpínlẹ̀",
    whatYouVoteFor: "Ohun tí o máa dìbò fún níbí",
    firstBallot: "Ààrẹ àti Ilé Ìgbìmọ̀ Aṣòfin Àpapọ̀",
    secondBallot: {
      "governorship-and-assembly": "Gómìnà àti Ilé Ìgbìmọ̀ Aṣòfin Ìpínlẹ̀",
      "assembly-only":
        "Ilé Ìgbìmọ̀ Aṣòfin Ìpínlẹ̀ nìkan (ìdìbò gómìnà yín máa ń wáyé ní àkókò mìíràn)",
      none: "Kò sí ìdìbò ní FCT (Abuja) lọ́jọ́ yìí",
    },
    step: "Ìgbésẹ̀ 1",
    enterTitle: "Tẹ nọ́ńbà ibùdó ìdìbò rẹ",
    helpBefore: "Ó wà lórí káàdì ìdìbò rẹ (PVC) àti nínú èsì rẹ lórí ",
    helpLink: "ojú òpó INEC fún ìṣàyẹ̀wò olùdìbò",
    helpAfter: ". Nọ́ńbà náà nìkan la máa ń tọ́jú, nínú ẹ̀rọ aṣàwákiri yìí.",
    inputLabel: "Nọ́ńbà ibùdó ìdìbò",
    placeholder: "àpẹẹrẹ 24/09/05/011",
    submit: "Tẹ̀lé ibùdó yìí",
    errors: {
      empty: "Tẹ nọ́ńbà ibùdó ìdìbò rẹ.",
      shape:
        "Nọ́ńbà ibùdó ìdìbò ní apá mẹ́rin: ìpínlẹ̀, ìjọba ìbílẹ̀, wọ́ọ̀dù àti ibùdó (àpẹẹrẹ 24/09/05/011).",
      partFormat: (part, width) =>
        `Apá ${part} nínú nọ́ńbà náà gbọ́dọ̀ jẹ́ nọ́ńbà tí kò ju díjítì ${width} lọ.`,
      partZero: (part) => `Apá ${part} nínú nọ́ńbà náà kò lè jẹ́ òdo.`,
      state: "Apá àkọ́kọ́ nọ́ńbà náà gbọ́dọ̀ jẹ́ nọ́ńbà ìpínlẹ̀ láti 01 sí 37.",
    },
  },

  checklist: {
    step: "Ìgbésẹ̀ 2",
    title: "Àkọsílẹ̀ ìmúrasílẹ̀ ìdìbò rẹ",
    progress: (done, total) => `${done} nínú ${total} ti parí`,
    progressLabel: "Ìtẹ̀síwájú àkọsílẹ̀",
    phases: {
      before: "Ṣáájú ọjọ́ ìdìbò",
      "election-day": "Ní ọjọ́ ìdìbò",
      after: "Lẹ́yìn kíka ìbò",
    },
    steps: {
      "on-register": {
        title: "Rí i dájú pé orúkọ rẹ wà nínú ìwé orúkọ olùdìbò",
        detail:
          "Wá a pẹ̀lú VIN rẹ, tàbí orúkọ àti ọjọ́ ìbí rẹ. Tún ṣàyẹ̀wò lẹ́yìn tí INEC bá tẹ ìwé orúkọ tí a fọwọ́sí jáde ní ọjọ́ 15 oṣù Kejìlá, nítorí orúkọ lè yí padà tàbí kúrò láàárín àkọsílẹ̀ àkọ́kọ́ àti ti ìkẹyìn.",
        link: "Ìṣàyẹ̀wò olùdìbò INEC",
      },
      "know-unit": {
        title: "Kọ nọ́ńbà ibùdó ìdìbò rẹ sílẹ̀",
        detail:
          "Èsì ìṣàyẹ̀wò máa fi ibùdó ìdìbò rẹ àti nọ́ńbà rẹ̀ hàn. Tẹ nọ́ńbà yẹn síbí kí VoteLens lè tẹ̀lé ibùdó rẹ.",
        link: "",
      },
      "pvc-in-hand": {
        title: "Rí i dájú pé káàdì ìdìbò rẹ (PVC) wà lọ́wọ́ rẹ",
        detail:
          "Tí o kò bá tíì gbà á, ṣàyẹ̀wò ipò rẹ̀ lórí ojú òpó INEC, kí o sì gbà á ní ibi tí wọ́n dárúkọ kí wọ́n tó parí pínpín rẹ̀ ní ìpínlẹ̀ rẹ.",
        link: "Ojú òpó CVR ti INEC",
      },
      "plan-day": {
        title: "Ṣètò ọjọ́ ìdìbò rẹ",
        detail:
          "Wo àkókò ìdìbò nínú ìkéde ìdìbò INEC (tí yóò jáde ní ọjọ́ 29 oṣù Kejìlá), mọ bí o ṣe máa dé ibùdó rẹ, kí o sì retí pé ìdíwọ́ máa wà fún ìrìnàjò lọ́jọ́ náà.",
        link: "",
      },
      "see-count": {
        title: "Wo èsì tí wọ́n kéde ní ibùdó rẹ",
        detail:
          "Lẹ́yìn kíka ìbò, wọ́n máa kéde èsì, wọ́n sì máa lẹ ẹ̀dà Fọ́ọ̀mù EC8A mọ́ ibùdó náà. Tí kò bá léwu, kọ àwọn nọ́ńbà náà sílẹ̀ tàbí ya fọ́tò wọn. Má ṣe bá àwọn òṣìṣẹ́ jiyàn, má sì dí ẹnikẹ́ni lọ́wọ́.",
        link: "",
      },
      "compare-irev": {
        title: "Fi wé èyí tí INEC gbé sórí ayélujára",
        detail:
          "Wá Fọ́ọ̀mù EC8A ibùdó rẹ lórí ojú òpó INEC fún wíwo èsì (IReV), kí o sì tẹ àwọn nọ́ńbà méjèèjì sísàlẹ̀. VoteLens máa ṣàyẹ̀wò bóyá wọ́n bára mu àti bóyá ìṣirò inú ìwé náà tọ̀nà.",
        link: "Ojú òpó INEC fún wíwo èsì (IReV)",
      },
    },
  },

  collationCard: {
    step: "Ìgbésẹ̀ 4 · níbi àkójọ èsì",
    title: "Ṣàyẹ̀wò àpapọ̀ èsì wọ́ọ̀dù rẹ",
    body: "Wọ́n máa ń ṣírò èsì gbogbo ibùdó ìdìbò pọ̀ ní ibùdó àkójọ èsì wọ́ọ̀dù. INEC kò ní tẹ àpapọ̀ èsì wọ́ọ̀dù jáde lórí IReV ní 2027, nítorí náà fi àpapọ̀ tí wọ́n kéde níbẹ̀ wé àwọn ìwé èsì ibùdó ìdìbò wọ́ọ̀dù rẹ lórí IReV.",
    cta: "Ṣàyẹ̀wò àpapọ̀ wọ́ọ̀dù",
    englishOnlyPage: "Ojú ewé àyẹ̀wò wọ́ọ̀dù wà ní Gẹ̀ẹ́sì fún báyìí.",
  },

  alerts: {
    optional: "Àṣàyàn",
    title: "Gba ìránnilétí fún ibùdó rẹ",
    intro:
      "Ìránnilétí ṣáájú ọjọ́ pàtàkì kọ̀ọ̀kan, àti iṣẹ́ kan nígbà tí ó yẹ kí o ṣàyẹ̀wò èsì ibùdó rẹ.",
    off: "A kò tíì tan ìránnilétí. Gbogbo nǹkan mìíràn lójú ewé yìí ń ṣiṣẹ́ láìsí wọn.",
    needUnit: "Kọ́kọ́ tẹ nọ́ńbà ibùdó ìdìbò rẹ ní ìgbésẹ̀ 1.",
    doneTitle: (channel, unitCode) =>
      `Ṣàyẹ̀wò ${channel === "email" ? "ímeèlì" : "WhatsApp"} rẹ láti fọwọ́sí ìránnilétí fún ${unitCode}.`,
    doneBody:
      "A kò ní fi nǹkankan ránṣẹ́ títí o fi tẹ ìjápọ̀ inú iṣẹ́ náà. Ó máa ṣiṣẹ́ fún wákàtí 48. Tí kò bá dé, wo inú àpótí spam rẹ.",
    channelLegend: "Báwo ni ká ṣe kàn sí ọ?",
    contactLabel: { whatsapp: "Nọ́ńbà WhatsApp", email: "Àdírẹ́sì ímeèlì" },
    consentBefore:
      "Mo gbà kí VoteLens tọ́jú ọ̀nà ìbánisọ̀rọ̀ yìí pẹ̀lú nọ́ńbà ibùdó ìdìbò mi láti máa fi ìránnilétí ìdìbò ránṣẹ́ sí mi, bí a ṣe ṣàlàyé nínú ",
    consentLink: "ìkéde nípa ìpamọ́ àlàyé",
    consentAfter: " (ní Gẹ̀ẹ́sì).",
    emailsInEnglish: "Àwọn ìránnilétí wà ní Gẹ̀ẹ́sì fún báyìí.",
    sending: "À ń fi ránṣẹ́…",
    submit: "Fi ìjápọ̀ ìfọwọ́sí ránṣẹ́ sí mi",
    errors: {
      generic: "Nǹkan kan kò lọ dáadáa. Jọ̀wọ́ tún gbìyànjú.",
      network: "A kò lè dé VoteLens. Ṣàyẹ̀wò ìsopọ̀ ayélujára rẹ kí o sì tún gbìyànjú.",
      rateLimited: "Ìgbìyànjú ìforúkọsílẹ̀ ti pọ̀ jù. Jọ̀wọ́ tún gbìyànjú nígbà míì.",
      invalid: "Ṣàyẹ̀wò àwọn àlàyé tí o tẹ, kí o sì tún gbìyànjú.",
    },
  },

  footer:
    "VoteLens jẹ́ iṣẹ́ àwùjọ aládàáni, kò sì ní àjọṣe kankan pẹ̀lú INEC. Ìròyìn oníṣẹ́ ìjọba wá láti ọ̀dọ̀ INEC; lo àwọn ìjápọ̀ INEC lójú ewé yìí láti jẹ́rìí sí ohunkóhun tó ṣe pàtàkì.",
};
