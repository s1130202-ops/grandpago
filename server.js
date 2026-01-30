// server.js
// 簡單的 Express 靜態檔案伺服器
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 靜態資料夾，預設 public/
app.use(express.static(path.join(__dirname, 'public')));

// 針對 SPA 的 fallback（若你有路由，用此傳回 index.html）
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
// ==============================
// 隱藏頁面的 QR Code 資料
// ==============================
const hiddenPages = [
  { id: 'hidden-page-1', code: 'ACADEMY001', name: '智慧學院' },
  { id: 'hidden-page-2', code: 'SOCIAL001', name: '社交廣場' },
  { id: 'hidden-page-3', code: 'HEALTH001', name: '健康追蹤' },
  { id: 'hidden-page-4', code: 'REWARDS001', name: '獎勵商店' }
];

const defaultConfig = {
  app_title: 'Grandpa GO'
};

let config = { ...defaultConfig };
let allUsers = [];
let currentUser = null;

let medicationReminderInterval = null;
let currentReminder = null;

let map = null;
let mapInitialized = false;

// ==============================
// 公園推薦資料
// ==============================
const recommendedParks = [
  { name: '興興公園', area: '中壢國小旁', description: '平坦步道和長椅，適合短距離散步', rating: 4.8, lat: 24.9621, lon: 121.2201 },
  { name: '元生公園', area: '社區公園', description: '環境安靜、綠意多，很適合散步聊天', rating: 4.6, lat: 24.9680, lon: 121.2282 },
  { name: '文化公園', area: '中壢地區', description: '空間較大，適合步行與休息', rating: 4.7, lat: 24.9721, lon: 121.2134 },
  { name: '常勝公園', area: '社區公園', description: '小型公園，適合短暫休息', rating: 4.5, lat: 24.9534, lon: 121.2208 },
  { name: '成功公園', area: '中壢地區', description: '廣場型公園，適合伸展運動', rating: 4.9, lat: 24.9680, lon: 121.2334 }
];

// ==============================
// 記憶遊戲（數字）
// ==============================
let gameSequence = [];
let playerSequence = [];
let gameLevel = 1;
let isShowingSequence = false;

function initGameArea() {
  const gameArea = document.getElementById('game-area');
  gameArea.innerHTML = '';
  for (let i = 1; i <= 9; i++) {
    const btn = document.createElement('button');
    btn.id = 'game-btn-' + i;
    btn.className = 'aspect-square bg-blue-300 hover:bg-blue-400 rounded-2xl text-elder-xl font-bold text-white shadow-lg';
    btn.textContent = i;
    btn.onclick = () => handleGameClick(i);
    gameArea.appendChild(btn);
  }
}

// ==============================
// 算術遊戲
// ==============================
let arithmeticScore = 0;
let arithmeticQuestion = {};
let arithmeticGameActive = false;

function generateArithmeticQuestion() {
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a, b, ans;

  if (op === '+') {
    a = Math.floor(Math.random() * 10) + 1;
    b = Math.floor(Math.random() * 10) + 1;
    ans = a + b;
  } else if (op === '-') {
    a = Math.floor(Math.random() * 10) + 5;
    b = Math.floor(Math.random() * a);
    ans = a - b;
  } else {
    a = Math.floor(Math.random() * 9) + 1;
    b = Math.floor(Math.random() * 9) + 1;
    ans = a * b;
  }

  arithmeticQuestion = { num1: a, num2: b, operator: op, answer: ans };
  return arithmeticQuestion;
}

function generateArithmeticOptions() {
  const q = generateArithmeticQuestion();
  document.getElementById('arithmetic-num1').textContent = q.num1;
  document.getElementById('arithmetic-op').textContent = q.operator;
  document.getElementById('arithmetic-num2').textContent = q.num2;

  const options = [q.answer];
  while (options.length < 4) {
    const v = q.answer + Math.floor(Math.random() * 11) - 5;
    if (v > 0 && !options.includes(v)) options.push(v);
  }

  const box = document.getElementById('arithmetic-options');
  box.innerHTML = options
    .sort(() => Math.random() - 0.5)
    .map(v => `
      <button onclick="checkArithmeticAnswer(${v}, ${q.answer})"
        class="btn-elder bg-purple-500 hover:bg-purple-600 text-white font-bold rounded-2xl">
        ${v}
      </button>
    `).join('');
}

// ==============================
// 顏色配對遊戲
// ==============================
let colorScore = 0;
let colorPairs = [];
let colorFlipped = [];
let colorMatched = 0;
let colorGameActive = false;
let colorGameLevel = 1;
let colorGameErrors = 0;

const colors = [
  { name: '紅色', hex: '#ef4444' },
  { name: '藍色', hex: '#3b82f6' },
  { name: '綠色', hex: '#22c55e' },
  { name: '黃色', hex: '#eab308' },
  { name: '紫色', hex: '#a855f7' },
  { name: '橙色', hex: '#f97316' }
];

function initColorGame() {
  colorScore = 0;
  colorPairs = [];
  colorFlipped = [];
  colorMatched = 0;
  colorGameLevel = 1;
  colorGameErrors = 0;
  generateColorLevel();
}

// ==============================
// 其餘：
// - showPage()
// - selectGame()
// - backToGameMenu()
// - 解鎖頁面
// - 服藥提醒
// - addGrowth()
// - Toast / Reward Modal
// ==============================

// ⚠️ 上述函式全部保持全域
// HTML 的 onclick="..." 仍然可以正常呼叫
