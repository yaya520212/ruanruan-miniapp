// Put user-provided background audio in public/sounds/collected/ and register it here.
// The player starts a chosen item immediately and loops it until the user pauses
// or chooses another sound. Crystal bowl uses a peak-safe balanced copy.
export const COLLECTED_SOUNDS = Object.freeze([
  {
    id: 'music',
    title: '清晨清醒',
    note: '鸟鸣与轻音乐，适合晨间学习',
    src: '/sounds/collected/music.mp3',
  },
  {
    id: 'stars-for-you',
    title: '朝霞启封',
    note: '适合开启今天的第一段专注',
    src: '/sounds/collected/stars-for-you.m4a',
  },
  {
    id: 'nsdr-midday-rest',
    title: '正午休息',
    note: '午休睡不着怎么办？跟随心理学发明的 NSDR 休息法，简短高效，跟随着音频里的人声就行，休息完收获两倍精力',
    src: '/sounds/collected/nsdr-midday-rest-louder.m4a',
  },
  {
    id: 'floating-tabs',
    title: '傍晚温暖',
    note: '轻柔旋律，适合傍晚继续用功',
    src: '/sounds/collected/floating-tabs.m4a',
  },
  {
    id: 'before-lights',
    title: '晚霞落款',
    note: '适合在总结今天、复盘今天的小确幸时用',
    src: '/sounds/collected/before-the-lights.mp3',
  },
  {
    id: 'crystal-bowl',
    title: '黄昏不昏',
    note: '水晶钵能量音，适合放松后重新集中',
    src: '/sounds/collected/crystal-bowl-balanced.mp3',
  },
  {
    id: 'hand-rub',
    title: '夜半陪伴',
    note: 'ASMR 搓手声，适合深夜平复心情',
    src: '/sounds/collected/hand-rub-good.mp3',
  },
]);
