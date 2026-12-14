// 《丫鬟偷身份做王妃！假王妃親口判自己死罪》9:16 精華版 (~54秒)
// 暗黑格林《牧鵝姑娘》 × 莎士比亞《第十二夜》
export const film = {
  id: 'stolen-crown-short',
  title: '丫鬟偷身份做王妃！',
  voices: {
    narrator: 'narrator',
    princess: 'female_young',
    maid: 'female_old_villain',
    prince: 'male_young',
    king: 'male_old_villain',
  },
  scenes: [
    {
      place: 'snowy-harbour',
      duration: 15.8,
      items: { pearl: { hidden: true }, 'match-fire': { hidden: true } },
      grade: { color: '#161e36', alpha: 0.30 },
      title: { text: '丫鬟偷身份做王妃', sub: '暗黑格林 × 第十二夜', at: [0.2, 2.8] },
      camera: [[0, [1420, 1400], 0.86], [15.8, [1460, 1400], 0.92]],
      cast: {
        maid: { actor: 'snow-queen-g', at: [1200, 1690], mood: { eyes: 'half', mouth: 'o', brows: -12 } },
        princess: { actor: 'princess-g', at: [1640, 1690], mood: { eyes: 'open', mouth: 'frown', brows: -10 } },
      },
      beats: [
        { t: 0.3, caption: '迪士尼唔敢拍：丫鬟偷走公主身份嫁王子！', en: 'The dark Grimm tale Disney hid: a maid stole the princess’s crown!', for: 4.8 },
        { t: 5.4, who: 'maid', say: '交出婚戒！立誓絕唔准對活人講真話！', en: 'Hand over the ring! Swear never to tell a living soul!', for: 4.8 },
        { t: 5.5, who: 'maid', do: 'act', name: 'point', for: 1.8 },
        { t: 5.6, do: 'flash', for: 0.4, color: '#c48bff' },
        { t: 10.6, who: 'princess', say: '毒誓鎖死我把口……我偏要搵出條漏洞反殺你！', en: "Your curse binds my tongue... I'll find the loophole and crush you!", for: 4.6 },
        { t: 10.8, who: 'princess', do: 'act', name: 'shiver', for: 2.0 },
      ],
    },
    {
      place: 'castle-gate-rain',
      duration: 10.2,
      grade: { color: '#141a2e', alpha: 0.30 },
      camera: [[0, [1880, 1450], 0.86], [10.2, [1880, 1460], 0.92]],
      cast: {
        maid: { actor: 'snow-queen-g', at: [1660, 1740], mood: { eyes: 'half', mouth: 'o', brows: -12 } },
        prince: { actor: 'prince-g', at: [2120, 1740], mood: { eyes: 'open', mouth: 'frown', brows: -6 } },
      },
      beats: [
        { t: 0.3, caption: '假王妃頂包入宮，連情書暗號都答唔出！', en: 'The impostor claimed the throne—yet failed the love-letter cipher!', for: 4.7 },
        { t: 5.3, who: 'prince', say: '你同以前寫信俾我嘅人完全唔同，點解急住趕走個女僕？', en: 'You sound nothing like your letters—why banish that maid?', for: 4.6 },
        { t: 5.5, who: 'prince', do: 'act', name: 'shake', for: 1.8 },
      ],
    },
    {
      place: 'fireplace',
      duration: 13.0,
      grade: { color: '#241418', alpha: 0.24 },
      camera: [[0, [1900, 1760], 0.84], [13.0, [1960, 1760], 0.90]],
      cast: {
        princess: { actor: 'princess-g', at: [1640, 2140], mood: { eyes: 'open', mouth: 'frown', brows: -8 } },
        king: { actor: 'emperor-g', at: [2180, 2140], hidden: true, mood: { eyes: 'half', mouth: 'o', brows: -8 } },
      },
      beats: [
        { t: 0.3, who: 'princess', say: '毒誓只防活人——鐵壁爐係死物，係丫鬟偷咗我身份！', en: 'The oath bars the living—iron is dead! My maid stole my crown!', for: 5.2 },
        { t: 0.6, who: 'princess', do: 'act', name: 'reach', for: 2.0 },
        { t: 5.8, who: 'king', do: 'appear', dur: 0.4 },
        { t: 5.9, caption: '老國王門後聽晒，即刻擺大殿死局！', en: 'The sharp King overheard everything and set a courtroom trap!', for: 3.6 },
        { t: 9.8, who: 'king', say: '聽日我叫個騙子親口判自己死罪！', en: "Tomorrow I'll make that impostor sentence herself!", for: 3.0 },
      ],
    },
    {
      place: 'throne-hall',
      duration: 16.5,
      grade: { color: '#20132a', alpha: 0.24 },
      camera: [[0, [1900, 1520], 0.84], [16.5, [1900, 1520], 0.88]],
      cast: {
        maid: { actor: 'snow-queen-g', at: [1640, 1900], mood: { eyes: 'half', mouth: 'o', brows: -12 } },
        king: { actor: 'emperor-g', at: [1940, 1900], mood: { eyes: 'half', mouth: 'o', brows: -10 } },
        princess: { actor: 'princess-g', at: [2240, 1900], hidden: true, mood: { eyes: 'open', mouth: 'smile', brows: 4 } },
      },
      beats: [
        { t: 0.3, who: 'maid', say: '偷身份嘅賤婢？押入寒塔永世囚禁！', en: 'An impostor maid? Lock her in the frozen tower forever!', for: 4.5 },
        { t: 0.5, who: 'maid', do: 'act', name: 'point', for: 1.6 },
        { t: 5.1, do: 'flash', for: 0.45, color: '#ffd25a' },
        { t: 5.1, do: 'shake', for: 0.7, amp: 18 },
        { t: 5.2, who: 'princess', do: 'appear', dur: 0.4 },
        { t: 5.3, who: 'king', say: '好！你親口判嘅刑，今日輪到你自己受！', en: 'Done! The sentence you just passed is now your own!', for: 4.9 },
        { t: 5.5, who: 'maid', do: 'act', name: 'shiver', for: 4.0 },
        { t: 10.5, do: 'sparkle', at: 'princess', for: 4.5, steady: true, halo: 150, color: '#ffd25a' },
        { t: 10.6, caption: '一封密信點反殺？撳相關影片睇完整版！', en: 'How did her coded letter win? Watch the full story!', for: 5.2 },
      ],
    },
  ],
};
