const LEVELS = {
  easy:   { rows: 9,  cols: 9,  mines: 10 },
  medium: { rows: 13, cols: 13, mines: 30 },
  hard:   { rows: 16, cols: 16, mines: 50 },
};

const boardEl = document.getElementById('board');
const mineCounterEl = document.getElementById('mine-counter');
const timerEl = document.getElementById('timer');
const resetBtn = document.getElementById('reset-btn');
const levelBtns = document.querySelectorAll('.level-btn');

let level = 'easy';
let grid = [];
let rows, cols, mineCount;
let flagsPlaced = 0;
let revealedCount = 0;
let firstClick = true;
let gameOver = false;
let timerInterval = null;
let seconds = 0;

function initGame() {
  const cfg = LEVELS[level];
  rows = cfg.rows;
  cols = cfg.cols;
  mineCount = cfg.mines;
  flagsPlaced = 0;
  revealedCount = 0;
  firstClick = true;
  gameOver = false;
  seconds = 0;

  clearInterval(timerInterval);
  timerEl.textContent = '000';
  mineCounterEl.textContent = String(mineCount).padStart(3, '0');
  resetBtn.textContent = '🙂';
  boardEl.classList.remove('game-over');

  grid = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }))
  );

  renderBoard();
}

function renderBoard() {
  boardEl.innerHTML = '';
  boardEl.style.gridTemplateColumns = `repeat(${cols}, 30px)`;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellEl = document.createElement('div');
      cellEl.className = 'cell';
      cellEl.dataset.r = r;
      cellEl.dataset.c = c;
      cellEl.addEventListener('click', onCellClick);
      cellEl.addEventListener('contextmenu', onCellRightClick);
      boardEl.appendChild(cellEl);
    }
  }
}

function placeMines(excludeR, excludeC) {
  let placed = 0;
  while (placed < mineCount) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    const tooClose = Math.abs(r - excludeR) <= 1 && Math.abs(c - excludeC) <= 1;
    if (grid[r][c].mine || tooClose) continue;
    grid[r][c].mine = true;
    placed++;
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].mine) continue;
      grid[r][c].adjacent = countAdjacentMines(r, c);
    }
  }
}

function countAdjacentMines(r, c) {
  let count = 0;
  forEachNeighbor(r, c, (nr, nc) => {
    if (grid[nr][nc].mine) count++;
  });
  return count;
}

function forEachNeighbor(r, c, fn) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) fn(nr, nc);
    }
  }
}

function startTimer() {
  timerInterval = setInterval(() => {
    seconds++;
    timerEl.textContent = String(Math.min(seconds, 999)).padStart(3, '0');
  }, 1000);
}

function onCellClick(e) {
  if (gameOver) return;
  const r = Number(e.currentTarget.dataset.r);
  const c = Number(e.currentTarget.dataset.c);
  const cell = grid[r][c];
  if (cell.flagged || cell.revealed) return;

  if (firstClick) {
    placeMines(r, c);
    firstClick = false;
    startTimer();
  }

  if (cell.mine) {
    revealAllMines(r, c);
    endGame(false);
    return;
  }

  revealCell(r, c);
  checkWin();
}

function onCellRightClick(e) {
  e.preventDefault();
  if (gameOver) return;
  const r = Number(e.currentTarget.dataset.r);
  const c = Number(e.currentTarget.dataset.c);
  const cell = grid[r][c];
  if (cell.revealed) return;

  cell.flagged = !cell.flagged;
  flagsPlaced += cell.flagged ? 1 : -1;
  mineCounterEl.textContent = String(mineCount - flagsPlaced).padStart(3, '0');
  updateCellUI(r, c);
}

function revealCell(r, c) {
  const cell = grid[r][c];
  if (cell.revealed || cell.flagged) return;
  cell.revealed = true;
  revealedCount++;
  updateCellUI(r, c);

  if (cell.adjacent === 0) {
    forEachNeighbor(r, c, (nr, nc) => revealCell(nr, nc));
  }
}

function updateCellUI(r, c) {
  const cell = grid[r][c];
  const el = boardEl.children[r * cols + c];
  el.classList.remove('n1','n2','n3','n4','n5','n6','n7','n8','flag','revealed','mine','exploded');

  if (cell.revealed) {
    el.classList.add('revealed');
    if (cell.mine) {
      el.classList.add('mine');
      el.textContent = '💣';
    } else if (cell.adjacent > 0) {
      el.classList.add(`n${cell.adjacent}`);
      el.textContent = cell.adjacent;
    } else {
      el.textContent = '';
    }
  } else if (cell.flagged) {
    el.classList.add('flag');
    el.textContent = '🚩';
  } else {
    el.textContent = '';
  }
}

function revealAllMines(explodedR, explodedC) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].mine) {
        grid[r][c].revealed = true;
        updateCellUI(r, c);
        if (r === explodedR && c === explodedC) {
          boardEl.children[r * cols + c].classList.add('exploded');
        }
      }
    }
  }
}

function checkWin() {
  const totalCells = rows * cols;
  if (revealedCount === totalCells - mineCount) {
    endGame(true);
  }
}

function endGame(won) {
  gameOver = true;
  clearInterval(timerInterval);
  boardEl.classList.add('game-over');
  resetBtn.textContent = won ? '😎' : '💀';
}

resetBtn.addEventListener('click', initGame);

levelBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    levelBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    level = btn.dataset.level;
    initGame();
  });
});

initGame();
