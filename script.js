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

// ========= STATISTIK PEMAIN (LOCALSTORAGE) =========
let totalJumps = Number(localStorage.getItem("totalJumps")) || 0;
let totalPipesCleared = Number(localStorage.getItem("totalPipesCleared")) || 0;
let totalGamesPlayed = Number(localStorage.getItem("totalGamesPlayed")) || 0;

function incrementStat(key) {
    if (key === "jumps") {
        totalJumps++;
        localStorage.setItem("totalJumps", totalJumps);
    } else if (key === "pipes") {
        totalPipesCleared++;
        localStorage.setItem("totalPipesCleared", totalPipesCleared);
    } else if (key === "games") {
        totalGamesPlayed++;
        localStorage.setItem("totalGamesPlayed", totalGamesPlayed);
    }
}

// ========= COMBO TEXT SYSTEM =========
const comboTexts = [];
let comboStreak = 0;

function createComboText(x, y, text, color = "#FFD700") {
    comboTexts.push({
        x: x,
        y: y,
        text: text,
        color: color,
        alpha: 1,
        scale: 1.2
    });
}

function updateComboTexts() {
    for (let i = comboTexts.length - 1; i >= 0; i--) {
        const ct = comboTexts[i];
        ct.y -= 1.2;
        ct.alpha -= 0.025;
        if (ct.scale > 1) ct.scale -= 0.02;

        if (ct.alpha <= 0) {
            comboTexts.splice(i, 1);
        }
    }
}

function drawComboTexts() {
    for (const ct of comboTexts) {
        ctx.save();
        ctx.globalAlpha = ct.alpha;
        ctx.fillStyle = ct.color;
        ctx.strokeStyle = "black";
        ctx.lineWidth = 4;
        ctx.textAlign = "center";
        ctx.font = `bold ${Math.round(22 * ct.scale)}px Arial`;

        ctx.strokeText(ct.text, ct.x, ct.y);
        ctx.fillText(ct.text, ct.x, ct.y);
        ctx.restore();
    }
}

// ========= COLOR LERP (TRANSISI MULUS) =========
function hexToRgb(hex) {
    const bigint = parseInt(hex.replace("#", ""), 16);
    return {
        r: (bigint >> 16) & 255,
        g: (bigint >> 8) & 255,
        b: bigint & 255
    };
}

function lerpColor(color1Hex, color2Hex, factor) {
    const c1 = hexToRgb(color1Hex);
    const c2 = hexToRgb(color2Hex);

    const r = Math.round(c1.r + (c2.r - c1.r) * factor);
    const g = Math.round(c1.g + (c2.g - c1.g) * factor);
    const b = Math.round(c1.b + (c2.b - c1.b) * factor);

    return `rgb(${r}, ${g}, ${b})`;
}

// ========= BACKGROUND & DAY/NIGHT CYCLE =========
const clouds = [
    { x: 50,  y: 80,  speed: 0.5, scale: 0.8 },
    { x: 220, y: 140, speed: 0.3, scale: 1.2 },
    { x: 380, y: 60,  speed: 0.4, scale: 0.6 }
];

const stars = [];
for (let i = 0; i < 30; i++) {
    stars.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * 300,
        radius: Math.random() * 1.5 + 0.5
    });
}

function updateClouds() {
    for (const cloud of clouds) {
        cloud.x -= cloud.speed;
        if (cloud.x < -100) {
            cloud.x = GAME_WIDTH + 50;
            cloud.y = Math.random() * 150 + 50;
        }
    }
}

function drawCloud(x, y, scale) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.beginPath();
    ctx.arc(x, y, 15 * scale, 0, Math.PI * 2);
    ctx.arc(x + 12 * scale, y - 8 * scale, 12 * scale, 0, Math.PI * 2);
    ctx.arc(x + 24 * scale, y, 14 * scale, 0, Math.PI * 2);
    ctx.arc(x + 12 * scale, y + 4 * scale, 15 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawBackground() {
    let bgColor;
    let dayOpacity = 1;
    let nightOpacity = 0;

    if (score < 10) {
        bgColor = "#70c5ce";
        dayOpacity = 1;
        nightOpacity = 0;
    } else if (score >= 10 && score < 25) {
        const factor = (score - 10) / 15;
        bgColor = lerpColor("#70c5ce", "#e67e22", factor);
        dayOpacity = 1 - factor * 0.5;
        nightOpacity = 0;
    } else if (score >= 25 && score < 40) {
        const factor = (score - 25) / 15;
        bgColor = lerpColor("#e67e22", "#2c3e50", factor);
        dayOpacity = (1 - factor) * 0.5;
        nightOpacity = factor;
    } else {
        bgColor = "#2c3e50";
        dayOpacity = 0;
        nightOpacity = 1;
    }

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (nightOpacity > 0) {
        ctx.save();
        ctx.globalAlpha = nightOpacity;

        ctx.fillStyle = "white";
        for (const star of stars) {
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = "#f1c40f";
        ctx.beginPath();
        ctx.arc(360, 90, 25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = bgColor;
        ctx.beginPath();
        ctx.arc(350, 85, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    if (dayOpacity > 0) {
        ctx.save();
        ctx.globalAlpha = dayOpacity;

        ctx.fillStyle = score >= 15 ? "#f39c12" : "#f1c40f";
        ctx.beginPath();
        ctx.arc(80, 100, 30, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    for (const cloud of clouds) {
        drawCloud(cloud.x, cloud.y, cloud.scale);
    }
}

// ========= PARTICLES (EFEK KEPAKAN) =========
const particles = [];

function createFlapParticles(x, y) {
    const particleCount = 8;
    for (let i = 0; i < particleCount; i++) {
        particles.push({
            x: x,
            y: y,
            radius: Math.random() * 3 + 2,
            vx: (Math.random() - 0.5) * 3,
            vy: Math.random() * 2 + 1,
            alpha: 1,
            color: "rgba(255, 255, 255, "
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.04;

        if (p.alpha <= 0) {
            particles.splice(i, 1);
        }
    }
}

function drawParticles() {
    for (const p of particles) {
        ctx.save();
        ctx.fillStyle = p.color + p.alpha + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ========= SKINS =========
let highScore = Number(localStorage.getItem("highScore")) || 0;

const skinList = [
    { name: "Classic Yellow", src: "assets/player.png",        unlockScore: 0 },
    { name: "Blue Sky",       src: "assets/player_blue.png",   unlockScore: 0 },
    { name: "Red Chili",      src: "assets/player_red.png",    unlockScore: 0 },
    { name: "Tattoo Edition", src: "assets/player_tattoo.png", unlockScore: 0 },
    { name: "Admin Avatar",   src: "assets/admin_avatar.png",  unlockScore: 25 }
];

let selectedSkinIndex = Number(localStorage.getItem("selectedSkinIndex")) || 0;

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
    y: 355,
    width: 160,
    height: 45
};

const prevSkinBtn = {
    x: GAME_WIDTH / 2 - 100,
    y: 240,
    width: 40,
    height: 40
};

const nextSkinBtn = {
    x: GAME_WIDTH / 2 + 60,
    y: 240,
    width: 40,
    height: 40
};

const resetBtnUI = {
    x: GAME_WIDTH / 2 - 60,
    y: 605,
    width: 120,
    height: 25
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
        createFlapParticles(player.x + 15, player.y + player.height - 10);
        incrementStat("jumps");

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
            const currentSkin = skinList[selectedSkinIndex];
            if (highScore < currentSkin.unlockScore) return;

            resetGameVariables();
            incrementStat("games");
            gameState = STATE.PLAYING;
            return;
        }
        if (isInside(x, y, resetBtnUI)) {
            if (confirm("Yakin ingin mereset semua skor dan statistik?")) {
                localStorage.clear();
                highScore = 0;
                totalJumps = 0;
                totalPipesCleared = 0;
                totalGamesPlayed = 0;
                selectedSkinIndex = 0;
                alert("Skor dan statistik berhasil direset!");
            }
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
                incrementStat("games");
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
    const currentMinGap = Math.max(150, 220 - score * 3);
    const currentMaxGap = Math.max(180, 260 - score * 3);

    const gap = Math.random() * (currentMaxGap - currentMinGap) + currentMinGap;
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
    const currentPipeSpeed = Math.min(4.5, 2.8 + score * 0.05);

    for (const pipe of pipes) {
        pipe.x -= currentPipeSpeed;

        if (!pipe.scored && pipe.x + pipeWidth < player.x) {
            score++;
            comboStreak++;
            pipe.scored = true;
            incrementStat("pipes");

            let comboLabel = `${comboStreak}x COMBO!`;
            let comboColor = "#FFD700";

            if (comboStreak >= 15) {
                comboLabel = "GODLIKE! 🔥";
                comboColor = "#FF4500";
            } else if (comboStreak >= 10) {
                comboLabel = "INSANE! ⚡";
                comboColor = "#00FFFF";
            } else if (comboStreak >= 5) {
                comboLabel = "GREAT! ✨";
                comboColor = "#00FF7F";
            }

            createComboText(player.x + player.width / 2, player.y - 15, comboLabel, comboColor);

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

    drawBackground();

    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "bold 50px Arial";
    ctx.fillText("FLAPPY ME", canvas.width / 2, 125);

    ctx.save();
    if (!isUnlocked) {
        ctx.filter = "brightness(0%) opacity(70%)";
    }
    ctx.drawImage(
        playerImages[selectedSkinIndex],
        canvas.width / 2 - 40,
        205,
        80,
        80
    );
    ctx.restore();

    ctx.font = "18px Arial";
    if (isUnlocked) {
        ctx.fillStyle = "white";
        ctx.fillText(currentSkin.name, canvas.width / 2, 310);
    } else {
        ctx.fillStyle = "#FFD700";
        ctx.fillText("🔒 Locked (" + currentSkin.unlockScore + " Pts)", canvas.width / 2, 310);
    }

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(prevSkinBtn.x, prevSkinBtn.y, prevSkinBtn.width, prevSkinBtn.height);
    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.fillText("◀", prevSkinBtn.x + 20, prevSkinBtn.y + 28);

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(nextSkinBtn.x, nextSkinBtn.y, nextSkinBtn.width, nextSkinBtn.height);
    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.fillText("▶", nextSkinBtn.x + 20, nextSkinBtn.y + 28);

    ctx.fillStyle = isUnlocked ? "#4CAF50" : "#7f8c8d";
    ctx.fillRect(playBtnUI.x, playBtnUI.y, playBtnUI.width, playBtnUI.height);
    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.fillText(isUnlocked ? "▶ PLAY" : "LOCKED", canvas.width / 2, playBtnUI.y + 32);

    ctx.font = "20px Arial";
    ctx.fillText("BEST : " + highScore, canvas.width / 2, 430);

    // STATISTIK PEMAIN
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.fillRect(30, 465, GAME_WIDTH - 60, 125);

    ctx.fillStyle = "#FFD700";
    ctx.font = "bold 17px Arial";
    ctx.fillText("📊 PLAYER STATS", canvas.width / 2, 492);

    ctx.fillStyle = "white";
    ctx.font = "14px Arial";
    ctx.fillText(`Games Played  : ${totalGamesPlayed}`, canvas.width / 2, 517);
    ctx.fillText(`Pipes Cleared : ${totalPipesCleared}`, canvas.width / 2, 540);
    ctx.fillText(`Total Flaps   : ${totalJumps}`, canvas.width / 2, 563);

    // TOMBOL RESET STATS
    ctx.fillStyle = "rgba(231, 76, 60, 0.85)";
    ctx.fillRect(resetBtnUI.x, resetBtnUI.y, resetBtnUI.width, resetBtnUI.height);
    ctx.fillStyle = "white";
    ctx.font = "bold 12px Arial";
    ctx.fillText("🗑️ Reset Stats", canvas.width / 2, resetBtnUI.y + 17);

    ctx.font = "13px Arial";
    ctx.fillText("Version 2.3", canvas.width / 2, 655);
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

    drawBackground();
    drawPipes();

    ctx.fillStyle = "#86d35d";
    ctx.fillRect(0, canvas.height - 80, canvas.width, 80);

    drawParticles();
    drawPlayer();
    drawComboTexts();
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
    particles.length = 0;
    comboTexts.length = 0;
    comboStreak = 0;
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
        updateClouds();
        drawMenu();
    } else if (gameState === STATE.PLAYING) {
        updateClouds();
        updatePlayer();
        updatePipes();
        updateParticles();
        updateComboTexts();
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