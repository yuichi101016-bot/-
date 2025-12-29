const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const livesElement = document.getElementById("lives");
const levelElement = document.getElementById("level");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");
const restartButton = document.getElementById("restartButton");

const state = {
  running: false,
  score: 0,
  lives: 3,
  level: 1,
  ballSpeed: 4,
  paddleSpeed: 8,
  paused: true,
};

const paddle = {
  width: 120,
  height: 14,
  x: canvas.width / 2 - 60,
  y: canvas.height - 40,
  dx: 0,
};

const ball = {
  radius: 8,
  x: canvas.width / 2,
  y: canvas.height - 60,
  dx: 3,
  dy: -3,
};

const brickLayout = {
  rows: 5,
  columns: 10,
  width: 60,
  height: 18,
  padding: 10,
  offsetTop: 80,
  offsetLeft: 40,
};

let bricks = [];
let animationFrameId = null;

const keys = {
  left: false,
  right: false,
};

function resetBricks() {
  bricks = [];
  for (let row = 0; row < brickLayout.rows; row += 1) {
    for (let col = 0; col < brickLayout.columns; col += 1) {
      bricks.push({
        x: brickLayout.offsetLeft + col * (brickLayout.width + brickLayout.padding),
        y: brickLayout.offsetTop + row * (brickLayout.height + brickLayout.padding),
        status: 1,
        color: `hsl(${(row * 40 + col * 12) % 360} 70% 60%)`,
      });
    }
  }
}

function resetBallAndPaddle() {
  paddle.x = canvas.width / 2 - paddle.width / 2;
  paddle.dx = 0;
  ball.x = canvas.width / 2;
  ball.y = canvas.height - 60;
  const angle = (Math.random() * Math.PI) / 2 + Math.PI / 4;
  ball.dx = Math.cos(angle) * state.ballSpeed;
  ball.dy = -Math.abs(Math.sin(angle) * state.ballSpeed);
}

function updateHUD() {
  scoreElement.textContent = state.score;
  livesElement.textContent = state.lives;
  levelElement.textContent = state.level;
}

function drawPaddle() {
  ctx.fillStyle = "#6ce1ff";
  ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
  ctx.shadowColor = "rgba(108, 225, 255, 0.35)";
  ctx.shadowBlur = 10;
  ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
  ctx.shadowBlur = 0;
}

function drawBall() {
  ctx.beginPath();
  ctx.fillStyle = "#fff7b1";
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.closePath();
}

function drawBricks() {
  bricks.forEach((brick) => {
    if (brick.status === 1) {
      ctx.fillStyle = brick.color;
      ctx.fillRect(brick.x, brick.y, brickLayout.width, brickLayout.height);
    }
  });
}

function drawBackground() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#101321";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "rgba(90, 108, 255, 0.2)";
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function collisionDetection() {
  bricks.forEach((brick) => {
    if (brick.status === 1) {
      const inXRange = ball.x > brick.x && ball.x < brick.x + brickLayout.width;
      const inYRange =
        ball.y - ball.radius < brick.y + brickLayout.height &&
        ball.y + ball.radius > brick.y;

      if (inXRange && inYRange) {
        ball.dy = -ball.dy;
        brick.status = 0;
        state.score += 10;
        updateHUD();
      }
    }
  });

  const remaining = bricks.some((brick) => brick.status === 1);
  if (!remaining) {
    state.level += 1;
    state.ballSpeed += 0.7;
    state.score += 50;
    state.paused = true;
    overlayTitle.textContent = "ステージクリア！";
    overlayMessage.textContent = "スペースで次のステージへ。";
    overlay.classList.add("is-visible");
    resetBricks();
    resetBallAndPaddle();
    updateHUD();
  }
}

function updatePaddle() {
  if (keys.left) {
    paddle.dx = -state.paddleSpeed;
  } else if (keys.right) {
    paddle.dx = state.paddleSpeed;
  } else {
    paddle.dx = 0;
  }

  paddle.x += paddle.dx;

  if (paddle.x < 0) {
    paddle.x = 0;
  }
  if (paddle.x + paddle.width > canvas.width) {
    paddle.x = canvas.width - paddle.width;
  }
}

function updateBall() {
  ball.x += ball.dx;
  ball.y += ball.dy;

  if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) {
    ball.dx = -ball.dx;
  }

  if (ball.y - ball.radius < 0) {
    ball.dy = -ball.dy;
  }

  if (ball.y + ball.radius > canvas.height) {
    state.lives -= 1;
    if (state.lives <= 0) {
      state.running = false;
      state.paused = true;
      overlayTitle.textContent = "ゲームオーバー";
      overlayMessage.textContent = "スペースで再挑戦。";
      overlay.classList.add("is-visible");
      state.lives = 0;
    } else {
      state.paused = true;
      overlayTitle.textContent = "ライフダウン";
      overlayMessage.textContent = "スペースで再開。";
      overlay.classList.add("is-visible");
    }
    updateHUD();
    resetBallAndPaddle();
  }

  if (
    ball.y + ball.radius >= paddle.y &&
    ball.x >= paddle.x &&
    ball.x <= paddle.x + paddle.width &&
    ball.dy > 0
  ) {
    const collidePoint = ball.x - (paddle.x + paddle.width / 2);
    const normalized = collidePoint / (paddle.width / 2);
    const bounceAngle = normalized * (Math.PI / 3);
    ball.dx = Math.sin(bounceAngle) * state.ballSpeed;
    ball.dy = -Math.cos(bounceAngle) * state.ballSpeed;
  }
}

function draw() {
  drawBackground();
  drawBricks();
  drawPaddle();
  drawBall();
}

function update() {
  if (!state.running) {
    return;
  }
  if (!state.paused) {
    updatePaddle();
    updateBall();
    collisionDetection();
  }
  draw();
  animationFrameId = requestAnimationFrame(update);
}

function togglePause() {
  if (!state.running) {
    state.running = true;
  }
  state.paused = !state.paused;
  overlay.classList.toggle("is-visible", state.paused);
  if (!state.paused) {
    overlayTitle.textContent = "";
    overlayMessage.textContent = "";
  }
}

function restartGame() {
  state.running = true;
  state.paused = true;
  state.score = 0;
  state.lives = 3;
  state.level = 1;
  state.ballSpeed = 4;
  resetBricks();
  resetBallAndPaddle();
  updateHUD();
  overlayTitle.textContent = "スペースでスタート";
  overlayMessage.textContent = "ブロックをすべて壊そう！";
  overlay.classList.add("is-visible");
}

function handleKeyDown(event) {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    keys.left = true;
  }
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    keys.right = true;
  }
  if (event.code === "Space") {
    event.preventDefault();
    togglePause();
  }
}

function handleKeyUp(event) {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    keys.left = false;
  }
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    keys.right = false;
  }
}

function init() {
  resetBricks();
  resetBallAndPaddle();
  updateHUD();
  overlay.classList.add("is-visible");
  draw();
  state.running = true;
  state.paused = true;
}

restartButton.addEventListener("click", () => {
  restartGame();
});

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);

init();
update();
