// ========= CANVAS & STATE =========
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 450;
const GAME_HEIGHT = 700;

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const STATE = {
    MENU: 0,
    PLAYING: 1,
    PAUSED: 2,
    COUNTDOWN: 3,
    GAMEOVER: 4
};

let gameState = STATE.MENU;

// ========= COUNTDOWN VARIABLES =========
let countdownTimer = 3;
let countdownInterval = null;

// ========= SKINS =========
let highScore = Number(localStorage.getItem("highScore")) || 0;

const skinList = [
    { name: "Classic", src: "assets/player.png",        unlockScore: 0 },
    { name: "Kribo",       src: "assets/player_blue.png",   unlockScore: 0 },
    { name: "Mullet",      src: "assets/player_red.png",    unlockScore: 0 },
    { name: "Tattoo Edition", src: "assets/player_tattoo.png", unlockScore: 0 },
    { name: "Admin Avatar",   src: "assets/admin_avatar.png",  unlockScore: 25 }
];

let selectedSkinIndex = Number(localStorage.getItem("selectedSkinIndex")) || 0;

// Validasi jika skin tersimpan masih terkunci, kembalikan ke default (0)
if (highScore < skinList[selectedSkinIndex].unlockScore) {
    selectedSkinIndex = 0;
}

const playerImages = skinList.map((skin) => {
    const img = new Image();
    img.src = skin.src;
    return img;
});

// ========= ASSETS =========
const pipeImage = new Image();
pipeImage.src = "assets/pipe.png";

const jumpSound = new Audio("sounds/jump.wav");
const pointSound = new Audio("sounds/point.wav");
const hitSound = new Audio("sounds/hit.wav");
const milestoneSound = new Audio("sounds/milestone.wav");

jumpSound.volume = 0.5;
pointSound.volume = 0.4;
hitSound.volume = 0.6;
milestoneSound.volume = 0.8;

// ========= GAME VARIABLES =========
const pipes = [];
const pipeWidth = 90;

const minGap = 150;
const maxGap = 220;
const pipeSpeed = 3;

let score = 0;
let pipeTimer = 0;

const player = {
    x: 100,
    y: 250,
    width: 60,
    height: 60,
    velocity: 0,
    gravity: 0.45,
    jump: -8,
    rotation: 0
};

// Tombol UI
const pauseBtn = {
    x: GAME_WIDTH - 50,
    y: 15,
    width: 35,
    height: 35
};

const playBtnUI = {
    x: GAME_WIDTH / 2 - 80,
    y: 380,
    width: 160,
    height: 45
};

const prevSkinBtn = {
    x: GAME_WIDTH / 2 - 100,
    y: 250,
    width: 40,
    height: 40
};

const nextSkinBtn = {
    x: GAME_WIDTH / 2 + 60,
    y: 250,
    width: 40,
    height: 40
};

// ========= INPUT HANDLER =========
function togglePause() {
    if (gameState === STATE.PLAYING) {
        gameState = STATE.PAUSED;
    } else if (gameState === STATE.PAUSED) {
        startCountdown();
    }
}

function startCountdown() {
    gameState = STATE.COUNTDOWN;
    countdownTimer = 3;

    if (countdownInterval) clearInterval(countdownInterval);

    countdownInterval = setInterval(() => {
        countdownTimer--;
        if (countdownTimer <= 0) {
            clearInterval(countdownInterval);
            gameState = STATE.PLAYING;
        }
    }, 1000);
}

function flap() {
    if (gameState === STATE.GAMEOVER) {
        goToMenu();
        return;
    }

    if (gameState === STATE.PLAYING) {
        player.velocity = player.jump;
        jumpSound.currentTime = 0;
        jumpSound.play().catch(() => {});
    }
}

function isInside(px, py, btn) {
    return (
        px >= btn.x &&
        px <= btn.x + btn.width &&
        py >= btn.y &&
        py <= btn.y + btn.height
    );
}

function handlePointerInput(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    // MENU STATE
    if (gameState === STATE.MENU) {
        if (isInside(x, y, prevSkinBtn)) {
            selectedSkinIndex = (selectedSkinIndex - 1 + skinList.length) % skinList.length;
            localStorage.setItem("selectedSkinIndex", selectedSkinIndex);
            return;
        }
        if (isInside(x, y, nextSkinBtn)) {
            selectedSkinIndex = (selectedSkinIndex + 1) % skinList.length;
            localStorage.setItem("selectedSkinIndex", selectedSkinIndex);
            return;
        }
        if (isInside(x, y, playBtnUI)) {
            // Cegah main jika skin yang disorot masih terkunci
            const currentSkin = skinList[selectedSkinIndex];
            if (highScore < currentSkin.unlockScore) return;

            resetGameVariables();
            gameState = STATE.PLAYING;
            return;
        }
        return;
    }

    // PLAYING & PAUSED STATE
    if ((gameState === STATE.PLAYING || gameState === STATE.PAUSED) && isInside(x, y, pauseBtn)) {
        togglePause();
        return;
    }

    // GAMEPLAY FLAP
    if (gameState !== STATE.PAUSED && gameState !== STATE.COUNTDOWN) {
        flap();
    }
}

document.addEventListener("keydown", (e) => {
    if (e.code === "KeyP") {
        togglePause();
    } else if (e.code === "Space") {
        if (gameState === STATE.MENU) {
            const currentSkin = skinList[selectedSkinIndex];
            if (highScore >= currentSkin.unlockScore) {
                resetGameVariables();
                gameState = STATE.PLAYING;
            }
        } else if (gameState !== STATE.PAUSED && gameState !== STATE.COUNTDOWN) {
            flap();
        }
    } else if (gameState === STATE.MENU) {
        if (e.code === "ArrowLeft") {
            selectedSkinIndex = (selectedSkinIndex - 1 + skinList.length) % skinList.length;
            localStorage.setItem("selectedSkinIndex", selectedSkinIndex);
        } else if (e.code === "ArrowRight") {
            selectedSkinIndex = (selectedSkinIndex + 1) % skinList.length;
            localStorage.setItem("selectedSkinIndex", selectedSkinIndex);
        }
    }
});

canvas.addEventListener("click", (e) => {
    handlePointerInput(e.clientX, e.clientY);
});

canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    if (e.touches.length > 0) {
        handlePointerInput(e.touches[0].clientX, e.touches[0].clientY);
    }
});

// ========= PLAYER LOGIC =========
function updatePlayer() {
    player.velocity += player.gravity;
    player.y += player.velocity;

    if (player.velocity < 0) {
        player.rotation = -25 * (Math.PI / 180);
    } else {
        player.rotation += 3 * (Math.PI / 180);
        const maxDownRotation = 70 * (Math.PI / 180);
        if (player.rotation > maxDownRotation) {
            player.rotation = maxDownRotation;
        }
    }

    if (player.y < 0) {
        player.y = 0;
        player.velocity = 0;
    }

    if (player.y + player.height > canvas.height - 80) {
        player.y = canvas.height - 80 - player.height;
        triggerGameOver();
    }
}

function drawPlayer() {
    ctx.save();

    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2;

    ctx.translate(centerX, centerY);
    ctx.rotate(player.rotation);

    ctx.drawImage(
        playerImages[selectedSkinIndex],
        -player.width / 2,
        -player.height / 2,
        player.width,
        player.height
    );

    ctx.restore();
}

// ========= PIPE LOGIC =========
function createPipe() {
    const gap = Math.random() * (maxGap - minGap) + minGap;
    const topHeight = Math.random() * 260 + 60;

    pipes.push({
        x: canvas.width,
        topHeight: topHeight,
        bottomY: topHeight + gap,
        gap: gap,
        scored: false
    });
}

function updatePipes() {
    for (const pipe of pipes) {
        pipe.x -= pipeSpeed;

        if (!pipe.scored && pipe.x + pipeWidth < player.x) {
            score++;
            pipe.scored = true;

            pointSound.currentTime = 0;
            pointSound.play().catch(() => {});

            if (score % 10 === 0) {
                milestoneSound.currentTime = 0;
                milestoneSound.play().catch(() => {});
            }
        }
    }

    if (pipes.length > 0 && pipes[0].x < -pipeWidth) {
        pipes.shift();
    }
}

function drawPipes() {
    for (const pipe of pipes) {
        ctx.drawImage(
            pipeImage,
            pipe.x,
            0,
            pipeWidth,
            pipe.topHeight
        );

        ctx.save();
        ctx.translate(pipe.x + pipeWidth, canvas.height);
        ctx.rotate(Math.PI);
        ctx.drawImage(
            pipeImage,
            0,
            0,
            pipeWidth,
            canvas.height - pipe.bottomY
        );
        ctx.restore();
    }
}

// ========= COLLISION LOGIC =========
function checkCollision() {
    for (const pipe of pipes) {
        const hitPipe =
            player.x < pipe.x + pipeWidth &&
            player.x + player.width > pipe.x;

        const hitTop = player.y < pipe.topHeight;
        const hitBottom = player.y + player.height > pipe.bottomY;

        if (hitPipe && (hitTop || hitBottom)) {
            triggerGameOver();
        }
    }
}

function triggerGameOver() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("highScore", highScore);
    }

    hitSound.currentTime = 0;
    hitSound.play().catch(() => {});

    gameState = STATE.GAMEOVER;
}

// ========= UI RENDER =========
function drawPauseButton() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.fillRect(pauseBtn.x, pauseBtn.y, pauseBtn.width, pauseBtn.height);

    ctx.fillStyle = "white";
    if (gameState === STATE.PAUSED) {
        ctx.beginPath();
        ctx.moveTo(pauseBtn.x + 12, pauseBtn.y + 10);
        ctx.lineTo(pauseBtn.x + 26, pauseBtn.y + 17.5);
        ctx.lineTo(pauseBtn.x + 12, pauseBtn.y + 25);
        ctx.fill();
    } else {
        ctx.fillRect(pauseBtn.x + 10, pauseBtn.y + 9, 5, 17);
        ctx.fillRect(pauseBtn.x + 20, pauseBtn.y + 9, 5, 17);
    }
}

function drawPauseOverlay() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "white";
    ctx.textAlign = "center";

    ctx.font = "48px Arial";
    ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2 - 20);

    ctx.font = "20px Arial";
    ctx.fillText("Tap button or press 'P' to resume", canvas.width / 2, canvas.height / 2 + 30);
}

function drawCountdownOverlay() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#FFD700";
    ctx.textAlign = "center";

    ctx.font = "bold 90px Arial";
    ctx.fillText(countdownTimer, canvas.width / 2, canvas.height / 2 + 20);

    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.fillText("GET READY!", canvas.width / 2, canvas.height / 2 - 60);
}

function drawMenu() {
    const currentSkin = skinList[selectedSkinIndex];
    const isUnlocked = highScore >= currentSkin.unlockScore;

    ctx.fillStyle = "#70c5ce";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "bold 50px Arial";
    ctx.fillText("FLAPPY ME", canvas.width / 2, 140);

    // Tampilkan Gambar Skin (Bila locked, beri filter gelap)
    ctx.save();
    if (!isUnlocked) {
        ctx.filter = "brightness(0%) opacity(70%)";
    }
    ctx.drawImage(
        playerImages[selectedSkinIndex],
        canvas.width / 2 - 40,
        230,
        80,
        80
    );
    ctx.restore();

    // Tampilkan Nama / Status Terkunci
    ctx.font = "18px Arial";
    if (isUnlocked) {
        ctx.fillStyle = "white";
        ctx.fillText(currentSkin.name, canvas.width / 2, 330);
    } else {
        ctx.fillStyle = "#FFD700";
        ctx.fillText("🔒 Locked (" + currentSkin.unlockScore + " Pts)", canvas.width / 2, 330);
    }

    // Tombol Panah Kiri
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(prevSkinBtn.x, prevSkinBtn.y, prevSkinBtn.width, prevSkinBtn.height);
    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.fillText("◀", prevSkinBtn.x + 20, prevSkinBtn.y + 28);

    // Tombol Panah Kanan
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(nextSkinBtn.x, nextSkinBtn.y, nextSkinBtn.width, nextSkinBtn.height);
    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.fillText("▶", nextSkinBtn.x + 20, nextSkinBtn.y + 28);

    // Tombol PLAY (Berubah kelabu jika skin terkunci)
    ctx.fillStyle = isUnlocked ? "#4CAF50" : "#7f8c8d";
    ctx.fillRect(playBtnUI.x, playBtnUI.y, playBtnUI.width, playBtnUI.height);
    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.fillText(isUnlocked ? "▶ PLAY" : "LOCKED", canvas.width / 2, playBtnUI.y + 32);

    ctx.font = "20px Arial";
    ctx.fillText("BEST : " + highScore, canvas.width / 2, 470);

    ctx.font = "16px Arial";
    ctx.fillText("Version 1.7", canvas.width / 2, 650);
}

function drawScore() {
    ctx.fillStyle = "white";
    ctx.textAlign = "center";

    ctx.font = "40px Arial";
    ctx.fillText(score, canvas.width / 2, 60);

    ctx.font = "22px Arial";
    ctx.fillText("Best: " + highScore, canvas.width / 2, 95);
}

function drawGameOver() {
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "white";
    ctx.textAlign = "center";

    ctx.font = "48px Arial";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 10);

    ctx.font = "20px Arial";
    ctx.fillText("Press SPACE or TAP for Menu", canvas.width / 2, canvas.height / 2 + 40);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawPipes();

    ctx.fillStyle = "#86d35d";
    ctx.fillRect(0, canvas.height - 80, canvas.width, 80);

    drawPlayer();
    drawScore();
    drawPauseButton();
}

// ========= RESET & NAVIGATION LOGIC =========
function resetGameVariables() {
    if (countdownInterval) clearInterval(countdownInterval);

    player.y = 250;
    player.velocity = 0;
    player.rotation = 0;

    pipes.length = 0;
    score = 0;
    pipeTimer = 0;
}

function goToMenu() {
    resetGameVariables();
    gameState = STATE.MENU;
}

// ========= MAIN LOOP =========
function gameLoop() {
    if (gameState === STATE.MENU) {
        drawMenu();
    } else if (gameState === STATE.PLAYING) {
        updatePlayer();
        updatePipes();
        checkCollision();

        pipeTimer++;
        if (pipeTimer >= 120) {
            createPipe();
            pipeTimer = 0;
        }

        draw();
    } else if (gameState === STATE.PAUSED) {
        draw();
        drawPauseOverlay();
    } else if (gameState === STATE.COUNTDOWN) {
        draw();
        drawCountdownOverlay();
    } else if (gameState === STATE.GAMEOVER) {
        draw();
        drawGameOver();
    }

    requestAnimationFrame(gameLoop);
}

gameLoop();