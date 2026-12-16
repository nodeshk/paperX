// 《暗黑紅舞鞋反殺！臉盲王子錯認阿哥，太后親著詛咒鞋》9:16 精華版 (52.9秒)
// 暗黑童話《紅舞鞋》 × 莎士比亞《第十二夜》
export const film = {
  id: 'red-shoes-short',
  title: '暗黑紅舞鞋反殺！',
  voices: {
    narrator: 'narrator',
    heroine: 'female_young',
    queen: 'female_old_villain',
    prince: 'male_young',
    brother: 'male_old_villain',
  },
  scenes: [
    {
      place: 'royal-bedroom',
      duration: 15.1,
      grade: { color: '#241224', alpha: 0.30 },
      title: { text: '暗黑紅舞鞋反殺', sub: '暗黑童話 × 第十二夜', at: [0.2, 2.8] },
      camera: [[0, [2780, 1600], 0.86], [15.1, [2780, 1620], 0.92]],
      cast: {
        queen: { actor: 'old-queen-g', at: [2560, 1980], mood: { eyes: 'half', mouth: 'o', brows: -12 } },
        heroine: { actor: 'paper-dancer-g', at: [3000, 1980], mood: { eyes: 'open', mouth: 'frown', brows: -8 } },
      },
      beats: [
        { t: 0.3, caption: '太后落咒送《紅舞鞋》，一著上就停唔到狂跳！', en: 'The Queen gifted cursed Red Shoes that force you to dance nonstop!', for: 5.3 },
        { t: 5.8, who: 'queen', say: '聽晚舞會著起佢，我要你當眾跳到腳廢！', en: 'Wear them to the ball—I’ll watch you dance till you collapse!', for: 4.1 },
        { t: 5.9, who: 'queen', do: 'act', name: 'point', for: 1.8 },
        { t: 6.0, do: 'sparkle', at: 'heroine', for: 3.5, steady: true, halo: 130, color: '#ff3b5c' },
        { t: 10.1, who: 'heroine', say: '想整死我？我搵雙生阿哥幫手調包鞋盒！', en: 'Trying to ruin me? My twin brother and I will swap the boxes!', for: 4.5 },
      ],
    },
    {
      place: 'palace-terrace-night',
      duration: 14.9,
      items: { guestCushion: { hidden: true }, tinyBed: { hidden: true }, tinyPea: { hidden: true }, fwGold: { hidden: true }, fwMint: { hidden: true }, fwFinal: { hidden: true } },
      grade: { color: '#181b36', alpha: 0.28 },
      camera: [[0, [1780, 1480], 0.86], [14.9, [1820, 1500], 0.92]],
      cast: {
        brother: { actor: 'tin-soldier-g', at: [1580, 1820], mood: { eyes: 'open', mouth: 'o', brows: 8 } },
        prince: { actor: 'prince-g', at: [2040, 1820], mood: { eyes: 'open', mouth: 'smile', brows: 6 } },
      },
      beats: [
        { t: 0.3, caption: '阿哥披面紗拖住場面，點知臉盲王子當場表白！', en: 'Her twin wore a veil—and the face-blind Prince confessed to him!', for: 5.5 },
        { t: 6.0, who: 'prince', say: '姑娘你今晚特別英氣，同我跳第一隻舞啦！', en: 'My Lady, you look so dashing—dance the first waltz with me!', for: 3.4 },
        { t: 6.2, who: 'prince', do: 'act', name: 'reach', for: 1.8 },
        { t: 9.5, who: 'brother', say: '殿下你臉盲定近視呀？我係佢雙生阿哥呀！', en: 'Are you face-blind?! I’m her twin brother!', for: 5.0 },
        { t: 9.7, who: 'brother', do: 'act', name: 'shake', for: 1.8 },
      ],
    },
    {
      place: 'throne-hall',
      duration: 22.9,
      grade: { color: '#241226', alpha: 0.24 },
      camera: [[0, [1900, 1520], 0.84], [22.9, [1900, 1520], 0.88]],
      cast: {
        heroine: { actor: 'paper-dancer-g', at: [1620, 1900], mood: { eyes: 'open', mouth: 'smile', brows: 4 } },
        queen: { actor: 'old-queen-g', at: [1940, 1900], mood: { eyes: 'half', mouth: 'o', brows: -12 } },
        prince: { actor: 'prince-g', at: [2240, 1900], mood: { eyes: 'open', mouth: 'o', brows: 8 } },
      },
      beats: [
        { t: 0.3, caption: '另一邊，虛榮太后中咗假信陷阱，親腳踩入詛咒紅鞋！', en: 'Meanwhile, the vain Queen fell for a forged letter and wore the cursed shoes!', for: 6.4 },
        { t: 6.8, do: 'flash', for: 0.45, color: '#ff3b5c' },
        { t: 6.8, do: 'shake', for: 0.7, amp: 18 },
        { t: 6.9, do: 'sparkle', at: 'queen', for: 8.5, steady: true, halo: 160, color: '#ff3b5c' },
        { t: 6.9, who: 'queen', say: '救命呀！我對腳唔受控制狂跳停唔到呀！', en: 'Help! My feet won’t stop dancing!', for: 4.8 },
        { t: 7.0, who: 'queen', do: 'act', name: 'shiver', for: 5.0 },
        { t: 11.9, who: 'heroine', say: '墓園啲客都鍾意瞓低休息，太后咁精神不如跳足三日！', en: 'Even graveyard guests prefer resting—keep dancing for three days!', for: 4.4 },
        { t: 12.1, who: 'heroine', do: 'act', name: 'point', for: 2.0 },
        { t: 16.5, caption: '佢點用假信呃倒太后？撳相關影片睇完整反殺！', en: 'How did the forged letter trap the Queen? Watch the full story!', for: 5.9 },
      ],
    },
  ],
};
