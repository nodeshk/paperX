// 《女伯爵易容簽死契，妖官自爆真名！》9:16 精華版
// 暗黑格林童話《侏儒妖 (Rumpelstiltskin)》 × 莎士比亞《第十二夜 (Twelfth Night)》
export const film = {
  id: 'straw-gold-short',
  title: '女伯爵易容簽死契，妖官自爆真名！',
  voices: {
    narrator: 'narrator',
    sister: 'female_young',
    countess: { tag: 'female_young', rate: '+2%', pitch: '-2Hz' },
    goblin: 'male_old_villain',
    king: { tag: 'male_young', rate: '+0%', pitch: '+0Hz' },
  },
  scenes: [
    {
      place: 'weaving-room',
      duration: 16.0,
      grade: { color: '#201428', alpha: 0.30 },
      title: { text: '紡金契約反噬', sub: '暗黑童話 × 第十二夜', at: [0.2, 2.7] },
      camera: [[0, [1800, 1520], 0.84], [16.0, [1800, 1540], 0.88]],
      cast: {
        goblin: { actor: 'swindler-g', at: [1600, 1820], mood: { eyes: 'half', mouth: 'o' } },
        sister: { actor: 'paper-dancer-g', at: [2000, 1820], mood: { eyes: 'half', mouth: 'frown' } },
      },
      beats: [
        { t: 0.3, caption: '猜唔中真名就奪魂？親姐易容反殺妖官！', en: 'Guess his name or lose your soul? Her sister dressed as a lord to strike back!', for: 6.1 },
        { t: 6.7, who: 'goblin', say: '三日內猜唔中真名，你成條靈魂就歸我！', en: 'Fail to guess my name in three days, and your soul is mine!', for: 4.0 },
        { t: 6.8, who: 'goblin', do: 'mood', eyes: 'half', mouth: 'o', for: 4.0 },
        { t: 6.9, who: 'goblin', do: 'act', name: 'point', for: 1.8 },
        { t: 7.0, do: 'sparkle', at: 'sister', for: 3.0, steady: true, halo: 130, color: '#ffd054' },
        { t: 11.0, who: 'sister', say: '等我喊？我搵家姐寫假情書騙你自爆！', en: 'Cry? My sister will bait you with a fake love letter!', for: 4.1 },
      ],
    },
    {
      place: 'throne-hall',
      duration: 20.8,
      grade: { color: '#241226', alpha: 0.24 },
      camera: [[0, [1880, 1600], 0.82], [20.8, [1880, 1610], 0.86]],
      cast: {
        countess: { actor: 'robber-girl-g', at: [1620, 1900], mood: { eyes: 'half', mouth: 'smile' } },
        goblin: { actor: 'swindler-g', at: [1920, 1900], mood: { eyes: 'half', mouth: 'o' } },
        king: { actor: 'emperor-g', at: [2200, 1900], mood: { eyes: 'half', mouth: 'o' } },
      },
      beats: [
        { t: 0.3, caption: '妖官貪十倍金礦，親筆簽下真名死契！', en: 'Chasing ten gold mines, the greedy goblin signed the wager with his true name!', for: 5.7 },
        { t: 6.3, who: 'countess', say: '蘭普爾大人，睇清楚——我係佢親家姐呀！', en: 'Lord Rumpel, look closer—I am her older sister!', for: 3.8 },
        { t: 6.5, who: 'countess', do: 'act', name: 'point', for: 2.0 },
        { t: 10.3, do: 'flash', for: 0.45, color: '#ffd054' },
        { t: 10.3, do: 'shake', for: 0.7, amp: 14 },
        { t: 10.4, who: 'goblin', say: '乜話？你唔係富豪伯爵？嗰封情書係假？', en: 'What? You are not a rich lord? That letter was fake?', for: 5.8 },
        { t: 10.5, who: 'goblin', do: 'mood', eyes: 'half', mouth: 'o', for: 5.8 },
        { t: 10.6, who: 'goblin', do: 'act', name: 'surprise', for: 2.0 },
        { t: 16.5, who: 'king', say: '白紙黑字簽咗真名，即刻照契行刑！', en: 'Signed in ink with his real name—enforce the penalty!', for: 3.3 },
      ],
    },
    {
      place: 'bonfire-night',
      duration: 15.4,
      items: { fw1: { hidden: true }, fw2: { hidden: true }, fw3: { hidden: true } },
      grade: { color: '#281014', alpha: 0.24 },
      camera: [[0, [1900, 1520], 0.84], [15.4, [1900, 1540], 0.88]],
      cast: {
        goblin: { actor: 'swindler-g', at: [1900, 1790], mood: { eyes: 'half', mouth: 'frown' } },
        sister: { actor: 'paper-dancer-g', at: [1580, 1860], mood: { eyes: 'half', mouth: 'smile' } },
        countess: { actor: 'robber-girl-g', at: [2220, 1860], mood: { eyes: 'half', mouth: 'smile' } },
      },
      beats: [
        { t: 0.3, do: 'flash', for: 0.45, color: '#ff6b2b' },
        { t: 0.3, do: 'shake', for: 0.7, amp: 16 },
        { t: 0.4, do: 'sparkle', at: 'goblin', for: 6.5, steady: true, count: 24, size: 1.4, halo: 190, color: '#ff6b2b' },
        { t: 0.4, who: 'goblin', say: '救命呀！我寫嘅條款燒返我自己呀！', en: 'Help! My own contract clause is burning me!', for: 4.3 },
        { t: 0.5, who: 'goblin', do: 'mood', eyes: 'half', mouth: 'frown', for: 4.3 },
        { t: 0.6, who: 'goblin', do: 'act', name: 'shiver', for: 4.3 },
        { t: 5.0, who: 'countess', say: '自己定嘅規矩，梗係自己歎返啦！', en: 'Rules you wrote yourself—only fair you pay the price!', for: 3.0 },
        { t: 8.6, caption: '假情書點樣騙倒佢？撳相關影片睇完整版！', en: 'How did the fake letter trap him? Tap the related video for the full story!', for: 5.5 },
      ],
    },
  ],
};
