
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
let time = 180;

let running = false;
let gameOver = false;
let won = false;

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
    speed: 4.5
};

let objects = [];
let hazards = [];
let particles = [];

function createLevel() {

    player.x = 65;
    player.y = 440;

    if (level === 1) {

        objects = [
            { x: 180, y: 120, found: false, name: "Ancient Book" },
            { x: 430, y: 370, found: false, name: "Magic Mirror" },
            { x: 730, y: 130, found: false, name: "Lost Key" }
        ];

        hazards = [
            {
                x: 330, y: 190,
                w: 38, h: 38,
                moving: false
            },
            {
                x: 610, y: 320,
                w: 38, h: 38,
                moving: false
            }
        ];

        time = Infinity;

        message.textContent =
            "LEVEL 1: Find all 3 golden objects!";

    } else {

        objects = [
            { x: 160, y: 120, found: false, name: "Cursed Book" },
            { x: 400, y: 400, found: false, name: "Ghost Mirror" },
            { x: 720, y: 120, found: false, name: "Ancient Key" },
            { x: 680, y: 380, found: false, name: "Secret Diary" }
        ];

        hazards = [
            {
                x: 280, y: 180,
                w: 40, h: 40,
                moving: true,
                vx: 0.55,
                min: 170,
                max: 350
            },
            {
                x: 500, y: 260,
                w: 40, h: 40,
                moving: true,
                vx: -0.6,
                min: 400,
                max: 600
            },
            {
                x: 700, y: 300,
                w: 40, h: 40,
                moving: true,
                vx: 0.5,
                min: 620,
                max: 790
            }
        ];

        time = 180;

        message.textContent =
            "LEVEL 2: Find all 4 objects and escape!";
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

    const gradient = ctx.createLinearGradient(0, 0, 0, 550);

    gradient.addColorStop(0, "#171321");
    gradient.addColorStop(1, "#302033");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 900, 550);

    // WALLS
    ctx.fillStyle = "#34263a";
    ctx.fillRect(0, 0, 900, 65);

    ctx.fillStyle = "#a17a55";
    ctx.fillRect(0, 65, 900, 8);

    // FLOOR
    ctx.fillStyle = "#45332e";
    ctx.fillRect(0, 500, 900, 50);

    ctx.strokeStyle = "#72513e";

    for (let x = 0; x < 900; x += 75) {
        ctx.strokeRect(x, 500, 75, 50);
    }

    // WINDOWS
    [120, 420, 720].forEach(x => {

        ctx.fillStyle = "#171b39";
        ctx.fillRect(x, 90, 75, 100);

        ctx.strokeStyle = "#ac815b";
        ctx.lineWidth = 5;
        ctx.strokeRect(x, 90, 75, 100);
    });

    // MOONLIGHT
    ctx.fillStyle = "rgba(120,170,255,0.08)";
    ctx.fillRect(120, 190, 75, 240);
    ctx.fillRect(420, 190, 75, 240);
    ctx.fillRect(720, 190, 75, 240);

    // DECORATIONS
    ctx.fillStyle = "#684b3b";
    ctx.fillRect(45, 300, 65, 100);

    ctx.fillStyle = "#d8b16b";
    ctx.fillRect(65, 280, 25, 20);

    // EXIT DOOR
    ctx.fillStyle = "#53331f";
    ctx.fillRect(820, 400, 55, 100);

    ctx.strokeStyle = "#d5a45d";
    ctx.lineWidth = 4;
    ctx.strokeRect(820, 400, 55, 100);

    ctx.fillStyle = "#e9bc65";
    ctx.font = "18px Arial";
    ctx.fillText("EXIT", 827, 390);
}

function drawPlayer() {

    ctx.save();

    // GLOW
    ctx.shadowColor = "#8ceaff";
    ctx.shadowBlur = 12;

    // BODY
    ctx.fillStyle = "#d5d1d9";

    ctx.fillRect(
        player.x,
        player.y,
        player.w,
        player.h
    );

    // FACE
    ctx.fillStyle = "#211b2a";

    ctx.fillRect(player.x + 5, player.y + 9, 6, 6);
    ctx.fillRect(player.x + 18, player.y + 9, 6, 6);

    // CLOTHES
    ctx.fillStyle = "#8a607d";

    ctx.fillRect(
        player.x + 4,
        player.y + 25,
        20,
        13
    );

    ctx.restore();
}

function drawObjects() {

    objects.forEach(obj => {

        if (obj.found) return;

        const pulse = 1 + Math.sin(Date.now() / 200) * 0.12;

        ctx.save();

        ctx.translate(obj.x + 16, obj.y + 16);
        ctx.scale(pulse, pulse);

        ctx.shadowColor = "#ffd45c";
        ctx.shadowBlur = 22;

        ctx.fillStyle = "#e8bd63";
        ctx.fillRect(-16, -16, 32, 32);

        ctx.fillStyle = "#fff2bc";
        ctx.font = "24px Arial";
        ctx.fillText("★", -12, 9);

        ctx.restore();

        ctx.font = "13px Arial";
        ctx.fillStyle = "white";
        ctx.fillText("FIND", obj.x - 2, obj.y - 8);
    });
}

function drawHazards() {

    hazards.forEach(h => {

        ctx.save();

        ctx.shadowColor = "#9eeaff";
        ctx.shadowBlur = 18;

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

        ctx.shadowBlur = 0;

        ctx.fillStyle = "#242039";

        ctx.fillRect(h.x + 10, h.y + 12, 5, 5);
        ctx.fillRect(h.x + 27, h.y + 12, 5, 5);

        ctx.restore();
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

// ARROW KEY MOVEMENT

function movePlayer() {

    let dx = 0;
    let dy = 0;

    if (keys["arrowleft"]) dx--;
    if (keys["arrowright"]) dx++;

    if (keys["arrowup"]) dy--;
    if (keys["arrowdown"]) dy++;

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

    if (nearest && nearestDistance < 125) {

        nearest.found = true;

        score += 100;

        message.textContent =
            "FOUND: " + nearest.name + "! +100 POINTS";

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

            score += 300;
            level = 2;

            createLevel();

            message.textContent =
                "LEVEL 1 COMPLETED! LEVEL 2 UNLOCKED!";

        } else {

            score += 500;
            winGame();
        }

        updateHUD();
    }
}

// GHOST MOVEMENT

function updateHazards(delta) {

    hazards.forEach(h => {

        if (h.moving) {

            h.x += h.vx * delta / 16;

            if (h.x < h.min || h.x + h.w > h.max) {
                h.vx *= -1;
            }
        }

        if (invulnerable <= 0 && collides(player, h)) {

            health--;

            invulnerable = 2200;

            player.x = 65;
            player.y = 440;

            message.textContent =
                "GHOST CAUGHT YOU! Health: " + health;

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
    won = true;

    message.textContent =
        "YOU WIN! Haunted Manor completed! Score: " + score;
}

function loseGame() {

    running = false;
    gameOver = true;
    won = false;

    message.textContent =
        "GAME OVER! Click RESTART to try again.";
}

// OVERLAY

function drawOverlay() {

    ctx.fillStyle = "rgba(0,0,0,0.78)";
    ctx.fillRect(150, 190, 600, 170);

    ctx.textAlign = "center";

    if (won) {

        ctx.fillStyle = "#7dffbd";
        ctx.font = "bold 42px Georgia";
        ctx.fillText("YOU WIN!", 450, 250);

        ctx.fillStyle = "white";
        ctx.font = "20px Georgia";
        ctx.fillText(
            "You escaped the Haunted Manor!",
            450,
            290
        );

        ctx.fillText(
            "Final Score: " + score,
            450,
            325
        );

    } else if (gameOver) {

        ctx.fillStyle = "#ff637a";
        ctx.font = "bold 42px Georgia";
        ctx.fillText("GAME OVER", 450, 250);

        ctx.fillStyle = "white";
        ctx.font = "20px Georgia";
        ctx.fillText(
            "Press R or click Restart",
            450,
            300
        );
    }

    ctx.textAlign = "left";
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

    // GAME TITLE
    ctx.fillStyle = "#f1d29b";
    ctx.font = "bold 20px Georgia";
    ctx.fillText("HAUNTED MANOR", 25, 35);

    ctx.fillStyle = "#ff718c";
    ctx.font = "bold 15px Arial";
    ctx.fillText("DIFFICULTY: HARD", 690, 35);

    // FOUND OBJECT COUNT
    const found = objects.filter(obj => obj.found).length;

    ctx.fillStyle = "white";
    ctx.font = "16px Arial";

    ctx.fillText(
        "OBJECTS: " + found + "/" + objects.length,
        25,
        95
    );

    if (gameOver) {
        drawOverlay();
    }

    if (!running && !gameOver) {

        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(200, 220, 500, 90);

        ctx.fillStyle = "#f1d29b";
        ctx.font = "25px Georgia";
        ctx.textAlign = "center";

        ctx.fillText(
            "HAUNTED MANOR",
            450,
            260
        );

        ctx.font = "16px Georgia";
        ctx.fillText(
            "Press START GAME",
            450,
            290
        );

        ctx.textAlign = "left";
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

// START GAME

function startGame() {

    if (animationId) {
        cancelAnimationFrame(animationId);
    }

    level = 1;
    score = 0;
    health = 5;

    gameOver = false;
    won = false;
    running = true;

    lastTime = 0;
    timerAccumulator = 0;
    invulnerable = 0;

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

    createLevel();
    updateHUD();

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

    if (key === "e" && !e.repeat) {
        investigate();
    }

    if (key === "r" && !e.repeat) {
        startGame();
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

// BUTTONS

document.getElementById("startBtn")
    .addEventListener("click", startGame);

document.getElementById("restartBtn")
    .addEventListener("click", startGame);

// INITIAL SCREEN

createLevel();
draw();
