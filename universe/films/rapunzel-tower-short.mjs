// 《長髮高塔反殺！巫婆錯認假駙馬》9:16 精華版 (55.6秒)
// 暗黑格林童話《長髮姑娘》 × 莎士比亞《第十二夜》
export const film = {
  id: 'rapunzel-tower-short',
  title: '長髮高塔反殺！巫婆錯認假駙馬',
  voices: {
    narrator: 'narrator',
    rapunzel: 'female_young',
    page: 'female_young',
    witch: 'female_old_villain',
    prince: 'male_young',
  },
  scenes: [
    {
      place: 'robber-camp',
      duration: 15.0,
      grade: { color: '#14122a', alpha: 0.28 },
      title: { text: '長髮高塔反殺', sub: '暗黑童話 × 第十二夜', at: [0.2, 2.8] },
      camera: [[0, [1080, 1440], 0.84], [15.0, [1080, 1460], 0.90]],
      cast: {
        witch: { actor: 'snow-queen-g', at: [860, 1760], mood: { eyes: 'half', mouth: 'frown' } },
        rapunzel: { actor: 'princess-g', at: [1300, 1760], mood: { eyes: 'half', mouth: 'frown' } },
      },
      beats: [
        { t: 0.25, caption: '毒巫婆囚禁長髮女廿年當人肉電梯？佢直接剪髮扮男人逃走！', en: 'A witch used Rapunzel as a human elevator for 20 years—so she cut her hair and escaped in disguise!', for: 7.25 },
        { t: 7.60, who: 'witch', say: '冇我准許，你一世都唔好旨意落塔！', en: 'Without my word, you’ll rot in this tower forever!', for: 3.33 },
        { t: 7.70, who: 'witch', do: 'mood', eyes: 'half', mouth: 'frown', for: 3.3 },
        { t: 7.80, who: 'witch', do: 'act', name: 'point', for: 1.8 },
        { t: 11.05, who: 'rapunzel', say: '等王子救不如靠自己，我綁假辮引你落搭！', en: 'Why wait for a prince? I’ll leave a fake braid and trap you myself!', for: 3.55 },
        { t: 11.20, do: 'sparkle', at: 'rapunzel', for: 3.0, steady: true, halo: 130, color: '#ffd25a' },
      ],
    },
    {
      place: 'palace-terrace-night',
      duration: 16.6,
      items: { guestCushion: { hidden: true }, tinyBed: { hidden: true }, tinyPea: { hidden: true }, fwGold: { hidden: true }, fwMint: { hidden: true }, fwFinal: { hidden: true } },
      grade: { color: '#181b36', alpha: 0.28 },
      camera: [[0, [1780, 1480], 0.84], [16.6, [1800, 1500], 0.90]],
      cast: {
        page: { actor: 'robber-girl-g', at: [1560, 1820], mood: { eyes: 'half', mouth: 'o' } },
        witch: { actor: 'snow-queen-g', at: [2000, 1820], mood: { eyes: 'half', mouth: 'frown' } },
      },
      beats: [
        { t: 0.25, caption: '月光露台，巫婆認唔出男裝「阿倫」，當佢係外國公爵密使！', en: 'On the terrace, the witch failed to recognize disguised "Alan" and took the forged bait!', for: 6.77 },
        { t: 7.15, who: 'witch', say: '靚仔密使，公爵真係將成箱嫁妝放上孤塔？', en: 'Handsome envoy, did the Duke really lock royal jewels atop the tower?', for: 4.43 },
        { t: 7.25, who: 'witch', do: 'mood', eyes: 'half', mouth: 'frown', for: 4.3 },
        { t: 11.70, who: 'page', say: '係呀！爬嗰條金辮上去就成副身家都係你！', en: 'Yes! Climb that golden braid and the fortune is all yours!', for: 4.53 },
        { t: 11.85, who: 'page', do: 'act', name: 'reach', for: 1.8 },
      ],
    },
    {
      place: 'robber-camp',
      duration: 24.0,
      grade: { color: '#1a122a', alpha: 0.28 },
      camera: [[0, [1280, 1460], 0.76], [24.0, [1280, 1480], 0.80]],
      cast: {
        page: { actor: 'robber-girl-g', at: [940, 1760], mood: { eyes: 'half', mouth: 'o' } },
        witch: { actor: 'snow-queen-g', at: [1280, 1760], mood: { eyes: 'half', mouth: 'frown' } },
        prince: { actor: 'prince-g', at: [1620, 1760], mood: { eyes: 'half', mouth: 'o' } },
      },
      beats: [
        { t: 0.25, caption: '毒巫婆狂爬假金髮，一斷繩直插毒荊棘陣！', en: 'Gothel climbed the fake golden braid—and snapped straight into razor thorns!', for: 4.67 },
        { t: 5.00, do: 'flash', for: 0.45, color: '#ff3b5c' },
        { t: 5.00, do: 'shake', for: 0.7, amp: 18 },
        { t: 5.05, do: 'sparkle', at: 'witch', for: 7.5, steady: true, count: 24, size: 1.45, halo: 210, color: '#ff3b5c' },
        { t: 5.05, who: 'witch', say: '啊——條金髮斷咗呀！下面全部係荊棘呀！', en: 'Agh! The braid snapped! Nothing below but thorns!', for: 4.93 },
        { t: 5.15, who: 'witch', do: 'mood', eyes: 'half', mouth: 'o', for: 4.9 },
        { t: 5.15, who: 'witch', do: 'act', name: 'shiver', for: 4.8 },
        { t: 10.10, who: 'page', say: '困我廿年，今日用同一條假辮送你一程！', en: 'Twenty years trapped—now that same braid drops you!', for: 3.46 },
        { t: 10.25, who: 'page', do: 'act', name: 'point', for: 2.0 },
        { t: 13.70, who: 'prince', say: '下？原來阿倫就係長髮仙女？！', en: 'Wait—Alan WAS the tower maiden all along?!', for: 3.28 },
        { t: 13.85, who: 'prince', do: 'act', name: 'surprise', for: 1.8 },
        { t: 17.10, caption: '佢點用一封假信呃到毒巫婆？撳相關影片睇完整反殺！', en: 'How did one forged letter trap the witch? Watch the full story!', for: 6.51 },
      ],
    },
  ],
};
