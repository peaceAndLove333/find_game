const GAME_SECONDS = 30;
const MAX_COMBO = 10;
const STORAGE_KEY = 'find_game_best_score';
const DISTRACTOR_TYPES = [
  { type: 'ring', icon: '' },
  { type: 'dot', icon: '' },
  { type: 'diamond', icon: '' },
  { type: 'moon', icon: 'o' },
  { type: 'tile', icon: '+' }
];

Page({
  data: {
    score: 0,
    bestScore: 0,
    timeLeft: GAME_SECONDS,
    combo: 0,
    comboPercent: 0,
    star: {
      x: 50,
      y: 50,
      size: 120
    },
    distractors: [],
    gameState: 'idle',
    hitFlash: false
  },

  timer: null,
  comboTimer: null,

  onLoad() {
    const bestScore = wx.getStorageSync(STORAGE_KEY) || 0;
    this.setData({ bestScore });
  },

  onUnload() {
    this.clearTimers();
  },

  startGame() {
    this.clearTimers();
    this.setData({
      score: 0,
      timeLeft: GAME_SECONDS,
      combo: 0,
      comboPercent: 0,
      gameState: 'running',
      hitFlash: false
    });
    this.moveStar();
    this.createDistractors();
    this.timer = setInterval(() => {
      if (this.data.gameState !== 'running') {
        return;
      }

      const nextTime = this.data.timeLeft - 1;
      if (nextTime <= 0) {
        this.finishGame();
        return;
      }

      this.setData({ timeLeft: nextTime });
    }, 1000);
  },

  togglePause() {
    if (this.data.gameState === 'running') {
      this.setData({ gameState: 'paused' });
      return;
    }

    if (this.data.gameState === 'paused') {
      this.setData({ gameState: 'running' });
    }
  },

  handleStarTap() {
    if (this.data.gameState !== 'running') {
      return;
    }

    const combo = Math.min(this.data.combo + 1, MAX_COMBO);
    const scoreGain = 1 + Math.floor(combo / 3);
    const score = this.data.score + scoreGain;

    this.setData({
      score,
      combo,
      comboPercent: Math.round((combo / MAX_COMBO) * 100),
      hitFlash: true
    });

    this.resetComboTimer();
    this.moveStar();
    this.createDistractors();

    setTimeout(() => {
      this.setData({ hitFlash: false });
    }, 150);
  },

  handleDistractorTap() {
    if (this.data.gameState !== 'running') {
      return;
    }

    const timeLeft = Math.max(this.data.timeLeft - 1, 0);
    if (timeLeft <= 0) {
      this.setData({ timeLeft: 0 });
      this.finishGame();
      return;
    }

    this.setData({
      timeLeft,
      combo: 0,
      comboPercent: 0
    });
    this.createDistractors();
  },

  handleArenaTap() {
    if (this.data.gameState !== 'running') {
      return;
    }

    const combo = Math.max(this.data.combo - 1, 0);
    this.setData({
      combo,
      comboPercent: Math.round((combo / MAX_COMBO) * 100)
    });
  },

  moveStar() {
    const size = Math.max(78, 128 - this.data.score * 2);
    this.setData({
      star: {
        x: this.randomBetween(12, 88),
        y: this.randomBetween(12, 88),
        size
      }
    });
  },

  createDistractors() {
    const count = Math.min(8 + Math.floor(this.data.score / 4), 16);
    const distractors = [];

    for (let index = 0; index < count; index += 1) {
      const item = DISTRACTOR_TYPES[this.randomBetween(0, DISTRACTOR_TYPES.length - 1)];
      let x = this.randomBetween(9, 91);
      let y = this.randomBetween(10, 90);
      let guard = 0;

      while (this.isNearStar(x, y) && guard < 12) {
        x = this.randomBetween(9, 91);
        y = this.randomBetween(10, 90);
        guard += 1;
      }

      distractors.push({
        id: `${Date.now()}-${index}`,
        type: item.type,
        icon: item.icon,
        x,
        y,
        size: this.randomBetween(54, 112),
        rotate: this.randomBetween(0, 45)
      });
    }

    this.setData({ distractors });
  },

  isNearStar(x, y) {
    const xDistance = Math.abs(x - this.data.star.x);
    const yDistance = Math.abs(y - this.data.star.y);
    return xDistance < 12 && yDistance < 12;
  },

  resetComboTimer() {
    if (this.comboTimer) {
      clearTimeout(this.comboTimer);
    }

    this.comboTimer = setTimeout(() => {
      this.setData({
        combo: 0,
        comboPercent: 0
      });
    }, 1600);
  },

  finishGame() {
    this.clearTimers();
    const bestScore = Math.max(this.data.bestScore, this.data.score);
    wx.setStorageSync(STORAGE_KEY, bestScore);
    this.setData({
      bestScore,
      timeLeft: 0,
      combo: 0,
      comboPercent: 0,
      gameState: 'over',
      distractors: []
    });
  },

  clearTimers() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }

    if (this.comboTimer) {
      clearTimeout(this.comboTimer);
      this.comboTimer = null;
    }
  },

  randomBetween(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
});
