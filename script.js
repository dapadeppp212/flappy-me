const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 450;
const GAME_HEIGHT = 700;

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

function flap(){

    if(gameOver){

        restartGame();
        return;

    }

    player.velocity = player.jump;

}

document.addEventListener("keydown",(e)=>{

    if(e.code==="Space"){

        flap();

    }

});

canvas.addEventListener("click",flap);

canvas.addEventListener("touchstart",(e)=>{

    e.preventDefault();

    flap();

});

const playerImage = new Image();

playerImage.src = "assets/player.png";

const pipeImage = new Image();
pipeImage.src = "assets/pipe.png";

const pipes = [];

const pipeWidth = 90;
const gap = 180;
const pipeSpeed = 3;

let score = 0;
let pipeTimer = 0;
let gameOver = false;

const player = {

    x:100,
    y:250,

    width:60,
    height:60,

    velocity:0,
    gravity:0.45,
    jump:-8

};

function drawPlayer(){

    ctx.drawImage(

        playerImage,

        player.x,

        player.y,

        player.width,

        player.height

    );

}

function draw(){

    ctx.clearRect(0,0,canvas.width,canvas.height);

    drawPipes();

    ctx.fillStyle = "#86d35d";

    ctx.fillRect(
        0,
        canvas.height-80,
        canvas.width,
        80
    );

    drawPlayer();
    drawScore();

}

function gameLoop(){

    if(gameOver){

        draw();

        drawGameOver();
        ctx.font="24px Arial";

        ctx.fillText(

        "Press SPACE to Restart",

        canvas.width/2,

        canvas.height/2 + 60

);

        return;

    }

    updatePlayer();

    updatePipes();

    checkCollision();

    pipeTimer++;

    if(pipeTimer >= 120){

        createPipe();

        pipeTimer = 0;

    }

    draw();

    requestAnimationFrame(gameLoop);

}

gameLoop();

function updatePlayer() {

    // Gravity
    player.velocity += player.gravity;

    // Gerakkan player
    player.y += player.velocity;

    // Cegah keluar atas
    if (player.y < 0) {
        player.y = 0;
        player.velocity = 0;
    }

    // Cegah tembus bawah
    if (player.y + player.height > canvas.height - 80) {
        player.y = canvas.height - 80 - player.height;
        player.velocity = 0;
    }

}


function flap(){

    if(gameOver){

        restartGame();
        return;

    }

    player.velocity = player.jump;

}

// Keyboard (PC)
document.addEventListener("keydown",function(e){

    if(e.code==="Space"){

        flap();

    }

});

// Klik mouse (PC)
canvas.addEventListener("click",function(){

    flap();

});

// Tap layar (HP)
canvas.addEventListener("touchstart",function(e){

    e.preventDefault();

    flap();

});

canvas.addEventListener("click",function(){

    if(gameOver){

        restartGame();
        return;

    }

    player.velocity = player.jump;

});

function createPipe() {

    const topHeight = Math.random() * 220 + 80;

    pipes.push({

        x: canvas.width,

        topHeight,

        bottomY: topHeight + gap,

        scored: false

    });

}

function updatePipes() {

    for(let pipe of pipes){

    pipe.x -= pipeSpeed;

    if(

        !pipe.scored &&

        pipe.x + pipeWidth < player.x

    ){

        score++;

        pipe.scored = true;

    }

}

    
    if (pipes.length > 0 && pipes[0].x < -pipeWidth) {

        pipes.shift();

    }

}

function drawPipes() {

    for (let pipe of pipes) {

        // ====================
        // PIPE ATAS
        // ====================

        ctx.drawImage(

            pipeImage,

            pipe.x,

            0,

            pipeWidth,

            pipe.topHeight

        );



        // ====================
        // PIPE BAWAH
        // ====================

        ctx.save();

        ctx.translate(

            pipe.x + pipeWidth,

            canvas.height

        );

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

function checkCollision(){

    for(let pipe of pipes){

        const hitPipe =
            player.x < pipe.x + pipeWidth &&
            player.x + player.width > pipe.x;

        const hitTop =
            player.y < pipe.topHeight;

        const hitBottom =
            player.y + player.height > pipe.bottomY;

        if(hitPipe && (hitTop || hitBottom)){

            gameOver = true;

        }

    }

}

function drawGameOver(){

    ctx.fillStyle="rgba(0,0,0,.5)";
    ctx.fillRect(0,0,canvas.width,canvas.height);

    ctx.fillStyle="white";

    ctx.font="50px Arial";

    ctx.textAlign="center";

    ctx.fillText(

        "GAME OVER",

        canvas.width/2,

        canvas.height/2

    );

}

function drawScore(){

    ctx.fillStyle="white";

    ctx.font="40px Arial";

    ctx.fillText(

        score,

        canvas.width/2,

        60

    );

}

function restartGame(){

    player.y = 250;
    player.velocity = 0;

    pipes.length = 0;

    score = 0;

    pipeTimer = 0;

    gameOver = false;

    requestAnimationFrame(gameLoop);

}