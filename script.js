
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelText = document.getElementById("level");
const scoreText = document.getElementById("score");
const healthText = document.getElementById("health");
const timerText = document.getElementById("timer");
const message = document.getElementById("message");

let level = 1;
let score = 0;
let health = 5;
let time = 120;

let running = false;
let gameOver = false;
let lastTime = 0;
let timerAccumulator = 0;
let invulnerable = 0;
let animationId = null;

const keys = {};

const player = {
    x: 65,
    y: 440,
    w: 28,
    h: 38,
    speed: 4
};

let objects = [];
let hazards = [];

function createLevel() {

    player.x = 65;
    player.y = 440;

    if (level === 1) {

        objects = [
            {x: 180, y: 120, found: false, name: "Ancient Book"},
            {x: 430, y: 370, found: false, name: "Magic Mirror"},
            {x: 730, y: 130, found: false, name: "Lost Key"}
        ];

        hazards = [
            {x: 330, y: 190, w: 38, h: 38, moving: false},
            {x: 610, y: 320, w: 38, h: 38, moving: false}
        ];

        time = Infinity;

        message.textContent =
            "LEVEL 1: Investigate all 3 golden objects!";

    } else {

        objects = [
            {x: 160, y: 120, found: false, name: "Cursed Book"},
            {x: 400, y: 400, found: false, name: "Ghost Mirror"},
            {x: 720, y: 120, found: false, name: "Ancient Key"},
            {x: 680, y: 380, found: false, name: "Secret Diary"}
        ];

        hazards = [
            {x: 280, y: 180, w: 40, h: 40, moving: true, vx: 1},
            {x: 500, y: 260, w: 40, h: 40, moving: true, vx: -1},
            {x: 700, y: 300, w: 40, h: 40, moving: true, vx: 1}
        ];

        time = 120;

        message.textContent =
            "LEVEL 2: Find all 4 objects and avoid ghosts!";
    }

    updateHUD();
}

function updateHUD() {

    levelText.textContent = level;
    scoreText.textContent = score;
    healthText.textContent = health;

    timerText.textContent =
        time === Infinity ? "∞" : Math.ceil(time);
}

function drawRoom() {

    ctx.fillStyle = "#171321";
    ctx.fillRect(0, 0, 900, 550);

    // Walls
    ctx.fillStyle = "#34263a";
    ctx.fillRect(0, 0, 900, 65);

    ctx.fillStyle = "#72513e";
    ctx.fillRect(0, 65, 900, 8);

    // Floor
    ctx.fillStyle = "#45332e";
    ctx.fillRect(0, 500, 900, 50);

    ctx.strokeStyle = "#72513e";

    for (let x = 0; x < 900; x += 75) {
        ctx.strokeRect(x, 500, 75, 50);
    }

    // Windows
    [120, 420, 720].forEach(x => {

        ctx.fillStyle = "#171b39";
        ctx.fillRect(x, 90, 75, 100);

        ctx.strokeStyle = "#ac815b";
        ctx.lineWidth = 5;
        ctx.strokeRect(x, 90, 75, 100);
    });

    // Exit door
    ctx.fillStyle = "#53331f";
    ctx.fillRect(820, 400, 55, 100);

    ctx.fillStyle = "#e9bc65";
    ctx.font = "18px Arial";
    ctx.fillText("EXIT", 827, 390);
}

function drawPlayer() {

    ctx.fillStyle = "#d5d1d9";

    ctx.fillRect(
        player.x,
        player.y,
        player.w,
        player.h
    );

    ctx.fillStyle = "#211b2a";

    ctx.fillRect(player.x + 5, player.y + 9, 6, 6);
    ctx.fillRect(player.x + 18, player.y + 9, 6, 6);

    ctx.fillStyle = "#8a607d";

    ctx.fillRect(player.x + 4, player.y + 25, 20, 13);
}

function drawObjects() {

    objects.forEach(obj => {

        if (obj.found) return;

        ctx.fillStyle = "#e8bd63";

        ctx.fillRect(obj.x, obj.y, 32, 32);

        ctx.fillStyle = "#fff2bc";
        ctx.font = "24px Arial";

        ctx.fillText("★", obj.x + 3, obj.y + 25);

        ctx.font = "13px Arial";
        ctx.fillStyle = "white";

        ctx.fillText("FIND", obj.x - 2, obj.y - 8);
    });
}

function drawHazards() {

    hazards.forEach(h => {

        ctx.fillStyle = "#b4e8ff";

        ctx.beginPath();

        ctx.arc(
            h.x + h.w / 2,
            h.y + h.h / 2,
            h.w / 2,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.fillStyle = "#242039";

        ctx.fillRect(h.x + 10, h.y + 12, 5, 5);
        ctx.fillRect(h.x + 27, h.y + 12, 5, 5);
    });
}

function collides(a, b) {

    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

// KEYBOARD MOVEMENT

function movePlayer() {

    let dx = 0;
    let dy = 0;

    if (keys["arrowleft"]) dx--;
    if (keys["arrowright"]) dx++;
    if (keys["arrowup"]) dy--;
    if (keys["arrowdown"]) dy++;

    if (keys["a"]) dx--;
    if (keys["d"]) dx++;
    if (keys["w"]) dy--;
    if (keys["s"]) dy++;

    const distance = Math.hypot(dx, dy) || 1;

    player.x += (dx / distance) * player.speed;
    player.y += (dy / distance) * player.speed;

    player.x = Math.max(0, Math.min(872, player.x));
    player.y = Math.max(73, Math.min(462, player.y));
}

// INVESTIGATION

function investigate() {

    if (!running || gameOver) return;

    let nearest = null;
    let nearestDistance = Infinity;

    objects.forEach(obj => {

        if (obj.found) return;

        const distance = Math.hypot(
            player.x + player.w / 2 - (obj.x + 16),
            player.y + player.h / 2 - (obj.y + 16)
        );

        if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = obj;
        }
    });

    if (nearest && nearestDistance < 110) {

        nearest.found = true;

        score += 100;

        message.textContent =
            "Found " + nearest.name + "! +100 points";

        updateHUD();

        checkProgress();

    } else {

        message.textContent =
            "Move closer to a golden star and press E!";
    }
}

function checkProgress() {

    if (objects.every(obj => obj.found)) {

        if (level === 1) {

            level = 2;

            createLevel();

            message.textContent =
                "LEVEL 1 COMPLETED! LEVEL 2 UNLOCKED!";

        } else {

            winGame();
        }
    }
}

// GHOST MOVEMENT

function updateHazards(delta) {

    hazards.forEach(h => {

        if (h.moving) {

            h.x += h.vx * delta / 16;

            if (h.x < 80 || h.x + h.w > 820) {
                h.vx *= -1;
            }
        }

        if (invulnerable <= 0 && collides(player, h)) {

            health--;

            invulnerable = 2500;

            player.x = 65;
            player.y = 440;

            message.textContent =
                "Ghost touched you! Health: " + health;

            updateHUD();

            if (health <= 0) {
                loseGame();
            }
        }
    });
}

// WIN AND LOSE

function winGame() {

    running = false;
    gameOver = true;

    message.textContent =
        "YOU WIN! Haunted Manor completed! Score: " + score;
}

function loseGame() {

    running = false;
    gameOver = true;

    message.textContent =
        "GAME OVER! Click RESTART to play again.";
}

// DRAW GAME

function draw() {

    drawRoom();
    drawObjects();
    drawHazards();

    if (
        invulnerable <= 0 ||
        Math.floor(invulnerable / 150) % 2 === 0
    ) {
        drawPlayer();
    }

    if (!running && !gameOver) {

        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(200, 220, 500, 90);

        ctx.fillStyle = "#f1d29b";
        ctx.font = "25px Georgia";

        ctx.fillText("HAUNTED MANOR", 340, 260);

        ctx.font = "16px Georgia";

        ctx.fillText("Press START GAME", 375, 290);
    }
}

// GAME LOOP

function update(timestamp) {

    if (!running) return;

    const delta = Math.min(
        timestamp - (lastTime || timestamp),
        50
    );

    lastTime = timestamp;

    movePlayer();

    updateHazards(delta);

    invulnerable = Math.max(0, invulnerable - delta);

    if (level === 2) {

        timerAccumulator += delta;

        if (timerAccumulator >= 1000) {

            time--;

            timerAccumulator -= 1000;

            updateHUD();

            if (time <= 0) {
                loseGame();
            }
        }
    }

    draw();

    if (running) {
        animationId = requestAnimationFrame(update);
    }
}

// START AND RESTART

function startGame() {

    if (animationId) {
        cancelAnimationFrame(animationId);
    }

    level = 1;
    score = 0;
    health = 5;

    gameOver = false;
    running = true;

    lastTime = 0;
    timerAccumulator = 0;
    invulnerable = 0;

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

    createLevel();
    updateHUD();

    canvas.focus();

    animationId = requestAnimationFrame(update);
}

// KEYBOARD EVENTS

document.addEventListener("keydown", function(e) {

    const key = e.key.toLowerCase();

    if ([
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright"
    ].includes(key)) {

        e.preventDefault();

        keys[key] = true;
    }

    if (["w", "a", "s", "d"].includes(key)) {
        keys[key] = true;
    }

    if (key === "e" && !e.repeat) {
        investigate();
    }
});

document.addEventListener("keyup", function(e) {

    keys[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", function() {

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });
});

// BUTTON EVENTS

document.getElementById("startBtn")
    .addEventListener("click", startGame);

document.getElementById("restartBtn")
    .addEventListener("click", startGame);

// INITIAL SCREEN

createLevel();
draw();
