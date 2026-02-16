const app = new PIXI.Application({
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: 0x000000
});
document.body.appendChild(app.view);

// ---------- LOAD ASSETS ----------
// PIXI.Assets.load([
//   "assets/player.png",
//   "assets/obstacle.png",
//   "assets/coin.png",
//   "assets/bg.png",
//   "assets/jump.wav",
//   "assets/music.mp3"
// ]).then(startGame);

PIXI.Assets.load([
  "src/assets/player.png",
  "src/assets/obstacle.png",
  "src/assets/coin.png",
  "src/assets/bg.jpg",
  "src/assets/jump.mp3",
  "src/assets/run.png"
]).then(startGame);


let player, bg;
let obstacles = [], coins = [];
let currentLane = 1;
let gameRunning = false;
let gamePaused = false;
let score = 0;
let scoreText;
let pauseBtn, resumeBtn;
let gameSpeed = 5;
let spawnDistance = 0;
let dialogBox = null;

const lanes = () => [
  app.screen.width * 0.25,
  app.screen.width * 0.5,
  app.screen.width * 0.75
];

function startGame() {
  // ---------- BACKGROUND (3D look) ----------
  bg = new PIXI.Sprite(PIXI.Texture.from("src/assets/bg.jpg"));
  bg.width = app.screen.width;
  bg.height = app.screen.height;
  app.stage.addChild(bg);

  // ---------- PLAYER SPRITE ----------
  player = new PIXI.Sprite(PIXI.Texture.from("src/assets/player.png"));
  player.anchor.set(0.5, 1);
  player.scale.set(0.04);
  player.x = lanes()[currentLane];
  player.y = app.screen.height - 100;
  player.vy = 0;
  player.gravity = 1;
  player.jumpPower = -18;
  player.isJumping = false;
  app.stage.addChild(player);

  // ---------- SCORE DISPLAY ----------
  // Score background box
  const scoreBox = new PIXI.Graphics();
  scoreBox.beginFill(0x1a1a1a, 0.8);
  scoreBox.lineStyle(2, 0xFFD700);
  scoreBox.drawRoundedRect(10, 10, 200, 60, 10);
  scoreBox.endFill();
  app.stage.addChild(scoreBox);
  
  scoreText = new PIXI.Text("Score: 0", {
    fill: "white",
    fontSize: 32,
    fontWeight: "bold"
  });
  scoreText.x = 25;
  scoreText.y = 25;
  app.stage.addChild(scoreText);

  // ---------- PAUSE/RESUME BUTTONS ----------
  // Pause Button
  pauseBtn = new PIXI.Graphics();
  pauseBtn.beginFill(0x4CAF50);
  pauseBtn.drawRect(0, 0, 50, 50);
  pauseBtn.endFill();
  pauseBtn.x = app.screen.width - 120;
  pauseBtn.y = 20;
  pauseBtn.interactive = true;
  pauseBtn.on("pointerdown", () => {
    jump();
    togglePause();
  });
  
  const pauseText = new PIXI.Text("⏸", { fill: "white", fontSize: 28 });
  pauseText.x = pauseBtn.x + 12;
  pauseText.y = pauseBtn.y + 10;
  app.stage.addChild(pauseBtn);
  app.stage.addChild(pauseText);

  // Resume Button
  resumeBtn = new PIXI.Graphics();
  resumeBtn.beginFill(0x2196F3);
  resumeBtn.drawRect(0, 0, 50, 50);
  resumeBtn.endFill();
  resumeBtn.x = app.screen.width - 60;
  resumeBtn.y = 20;
  resumeBtn.interactive = true;
  resumeBtn.on("pointerdown", () => {
    jump();
    togglePause();
  });
  
  const resumeText = new PIXI.Text("▶", { fill: "white", fontSize: 28 });
  resumeText.x = resumeBtn.x + 12;
  resumeText.y = resumeBtn.y + 10;
  app.stage.addChild(resumeBtn);
  app.stage.addChild(resumeText);

  // ---------- START MENU ----------
  const startText = new PIXI.Text("TAP TO START", {
    fill: "white",
    fontSize: 36
  });
  startText.anchor.set(0.5);
  startText.x = app.screen.width / 2;
  startText.y = app.screen.height / 2;
  app.stage.addChild(startText);

  app.view.addEventListener("pointerdown", () => {
    if (!gameRunning) {
      gameRunning = true;
      app.stage.removeChild(startText);
      playMusic();
    }
  });

  // ---------- CONTROLS ----------
  window.addEventListener("keydown", e => {
    if (!gameRunning || gamePaused) return;
    if (e.code === "ArrowLeft" && currentLane > 0) currentLane--;
    if (e.code === "ArrowRight" && currentLane < 2) currentLane++;
    if (e.code === "Space") jump();
    if (e.code === "KeyP") togglePause();
    player.x = lanes()[currentLane];
  });

  // Touch swipe controls
  let touchStartX = 0;
  app.view.addEventListener("touchstart", (e) => {
    touchStartX = e.touches[0].clientX;
  });

  app.view.addEventListener("touchmove", (e) => {
    if (!gameRunning || gamePaused) return;
    const touchEndX = e.touches[0].clientX;
    if (touchStartX - touchEndX > 50 && currentLane < 2) {
      currentLane++;
      player.x = lanes()[currentLane];
    } else if (touchEndX - touchStartX > 50 && currentLane > 0) {
      currentLane--;
      player.x = lanes()[currentLane];
    }
  });

  app.view.addEventListener("touchstart", jump);

  // ---------- LOOP ----------
  app.ticker.add(update);
}

// ---------- CREATE OBSTACLE ----------
function createObstacle() {
  const obs = new PIXI.Sprite(PIXI.Texture.from("src/assets/obstacle.png"));
  obs.anchor.set(0.5, 0.5);
  obs.scale.set(0.15);
  obs.lane = Math.floor(Math.random() * 3);
  obs.x = lanes()[obs.lane];
  obs.y = -100;
  app.stage.addChild(obs);
  obstacles.push(obs);
}

// ---------- CREATE COIN ----------
function createCoin() {
  const coin = new PIXI.Sprite(PIXI.Texture.from("src/assets/coin.png"));
  coin.anchor.set(0.5);
  coin.scale.set(0.20);
  coin.lane = Math.floor(Math.random() * 3);
  coin.x = lanes()[coin.lane];
  coin.y = -100;
  app.stage.addChild(coin);
  coins.push(coin);
}

setInterval(() => {
  if (gameRunning && !gamePaused) {
    if (Math.random() > 0.4) createObstacle();
    else createCoin();
  }
}, 1200);

// ---------- UPDATE ----------
function update() {
  if (!gameRunning || gamePaused) return;

  // Increase game speed over time
  gameSpeed += 0.0001;

  // gravity & jumping
  player.vy += player.gravity;
  player.y += player.vy;
  
  if (player.y >= app.screen.height - 80) {
    player.y = app.screen.height - 80;
    player.vy = 0;
    player.isJumping = false;
  }

  // Run animation
  player.scale.y = 0.04 + Math.sin(app.ticker.lastTime / 80) * 0.008;

  // Move obstacles down screen
  obstacles.forEach((o, i) => {
    o.y += gameSpeed;
    if (hitTest(player, o)) gameOver();
    if (o.y > app.screen.height) removeSprite(o, obstacles, i);
  });

  // Move coins down screen
  coins.forEach((c, i) => {
    c.y += gameSpeed;
    if (hitTest(player, c)) {
      removeSprite(c, coins, i);
      score += 10;
      scoreText.text = "Score: " + score;
    }
    if (c.y > app.screen.height) removeSprite(c, coins, i);
  });
}

function jump() {
  if (!player.isJumping && gameRunning && !gamePaused) {
    player.vy = player.jumpPower;
    player.isJumping = true;
    new Audio("src/assets/jump.mp3").play();
  }
}

// ---------- TOGGLE PAUSE ----------
function togglePause() {
  if (!gameRunning) return;
  gamePaused = !gamePaused;
  if (gamePaused) {
    showDialog("GAME PAUSED", "Press P or Click Resume to continue");
  } else {
    removeDialog();
  }
}

// ---------- SHOW CUSTOM DIALOG ----------
function showDialog(title, message) {
  if (dialogBox) app.stage.removeChild(dialogBox);
  
  dialogBox = new PIXI.Container();
  
  // Background
  const bgOverlay = new PIXI.Graphics();
  bgOverlay.beginFill(0x000000, 0.7);
  bgOverlay.drawRect(0, 0, app.screen.width, app.screen.height);
  bgOverlay.endFill();
  dialogBox.addChild(bgOverlay);
  
  // Dialog box
  const box = new PIXI.Graphics();
  box.beginFill(0x1a1a1a);
  box.lineStyle(3, 0xFFD700);
  box.drawRoundedRect(app.screen.width / 2 - 200, app.screen.height / 2 - 120, 400, 240, 15);
  box.endFill();
  dialogBox.addChild(box);
  
  // Title
  const titleText = new PIXI.Text(title, {
    fill: "white",
    fontSize: 40,
    fontWeight: "bold"
  });
  titleText.anchor.set(0.5);
  titleText.x = app.screen.width / 2;
  titleText.y = app.screen.height / 2 - 80;
  dialogBox.addChild(titleText);
  
  // Message
  const msgText = new PIXI.Text(message, {
    fill: "white",
    fontSize: 20
  });
  msgText.anchor.set(0.5);
  msgText.x = app.screen.width / 2;
  msgText.y = app.screen.height / 2 - 10;
  dialogBox.addChild(msgText);
  
  app.stage.addChild(dialogBox);
}

// ---------- REMOVE DIALOG ----------
function removeDialog() {
  if (dialogBox) {
    app.stage.removeChild(dialogBox);
    dialogBox = null;
  }
}

// ---------- GAME OVER ----------
function gameOver() {
  gameRunning = false;
  showDialog("GAME OVER!", "Score: " + score);
  setTimeout(() => {
    location.reload();
  }, 3000);
}

// ---------- MUSIC ----------
function playMusic() {
  const music = new Audio("src/assets/run.png");
  music.loop = true;
  music.volume = 0.5;
  music.play().catch(err => console.log("Audio play blocked"));
}

// ---------- COLLISION ----------
function hitTest(a, b) {
  return a.getBounds().intersects(b.getBounds());
}

function removeSprite(sprite, array, index) {
  app.stage.removeChild(sprite);
  array.splice(index, 1);
}
