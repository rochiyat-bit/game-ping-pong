// Game Configuration
const config = {
    winningScore: 5,
    ballSpeed: 5,
    paddleSpeed: 8,
    aiSpeed: {
        easy: 3,
        medium: 5,
        hard: 7
    }
};

// Game State
let gameState = {
    mode: null, // 'single' or 'two-player'
    difficulty: 'easy',
    isRunning: false,
    isPaused: false,
    animationId: null
};

// Canvas Setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size based on container
function resizeCanvas() {
    const wrapper = canvas.parentElement;
    const maxWidth = 800;
    const maxHeight = 500;

    const width = Math.min(wrapper.clientWidth - 40, maxWidth);
    const height = Math.min(maxHeight, window.innerHeight * 0.5);

    canvas.width = width;
    canvas.height = height;
}

// Game Objects
class Paddle {
    constructor(x, y, isPlayer1 = true) {
        this.width = 12;
        this.height = 80;
        this.x = x;
        this.y = y;
        this.speed = 0;
        this.isPlayer1 = isPlayer1;
    }

    draw() {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(this.x, this.y, this.width, this.height);

        // Add glow effect
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ffffff';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }

    update() {
        this.y += this.speed;

        // Boundary checking
        if (this.y < 0) {
            this.y = 0;
        }
        if (this.y + this.height > canvas.height) {
            this.y = canvas.height - this.height;
        }
    }

    moveUp() {
        this.speed = -config.paddleSpeed;
    }

    moveDown() {
        this.speed = config.paddleSpeed;
    }

    stop() {
        this.speed = 0;
    }
}

class Ball {
    constructor() {
        this.radius = 8;
        this.reset();
    }

    reset() {
        this.x = canvas.width / 2;
        this.y = canvas.height / 2;

        // Random initial direction
        const angle = (Math.random() * Math.PI / 2) - Math.PI / 4;
        const direction = Math.random() < 0.5 ? 1 : -1;

        this.velocityX = direction * config.ballSpeed * Math.cos(angle);
        this.velocityY = config.ballSpeed * Math.sin(angle);
        this.speed = config.ballSpeed;
    }

    draw() {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Add glow effect
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    update() {
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Top and bottom wall collision
        if (this.y - this.radius < 0 || this.y + this.radius > canvas.height) {
            this.velocityY = -this.velocityY;
            playSound('wall');
        }
    }

    checkPaddleCollision(paddle) {
        if (this.x - this.radius < paddle.x + paddle.width &&
            this.x + this.radius > paddle.x &&
            this.y > paddle.y &&
            this.y < paddle.y + paddle.height) {

            // Calculate collision point
            let collidePoint = (this.y - (paddle.y + paddle.height / 2)) / (paddle.height / 2);

            // Calculate angle (max 45 degrees)
            let angleRad = (Math.PI / 4) * collidePoint;

            // Change ball direction
            let direction = (this.x < canvas.width / 2) ? 1 : -1;
            this.velocityX = direction * this.speed * Math.cos(angleRad);
            this.velocityY = this.speed * Math.sin(angleRad);

            // Increase speed slightly
            this.speed *= 1.05;
            this.velocityX *= 1.05;
            this.velocityY *= 1.05;

            playSound('paddle');
        }
    }
}

// Create game objects
let player1, player2, ball;

function initGame() {
    resizeCanvas();

    const paddleOffset = 30;
    player1 = new Paddle(paddleOffset, canvas.height / 2 - 40, true);
    player2 = new Paddle(canvas.width - paddleOffset - 12, canvas.height / 2 - 40, false);
    ball = new Ball();

    // Reset scores
    score.player1 = 0;
    score.player2 = 0;
    updateScoreDisplay();
}

// Score Management
const score = {
    player1: 0,
    player2: 0
};

function updateScoreDisplay() {
    document.getElementById('player1Score').textContent = score.player1;
    document.getElementById('player2Score').textContent = score.player2;
}

function checkScore() {
    if (ball.x - ball.radius < 0) {
        // Player 2 scores
        score.player2++;
        playSound('score');
        updateScoreDisplay();
        ball.reset();

        if (score.player2 >= config.winningScore) {
            endGame(false);
        }
    } else if (ball.x + ball.radius > canvas.width) {
        // Player 1 scores
        score.player1++;
        playSound('score');
        updateScoreDisplay();
        ball.reset();

        if (score.player1 >= config.winningScore) {
            endGame(true);
        }
    }
}

// AI Logic
function updateAI() {
    if (gameState.mode !== 'single') return;

    const aiSpeed = config.aiSpeed[gameState.difficulty];
    const paddleCenter = player2.y + player2.height / 2;

    // AI follows the ball
    if (ball.x > canvas.width / 2) { // Ball is on AI's side
        if (paddleCenter < ball.y - 10) {
            player2.speed = aiSpeed;
        } else if (paddleCenter > ball.y + 10) {
            player2.speed = -aiSpeed;
        } else {
            player2.speed = 0;
        }
    } else {
        // Return to center when ball is far
        const centerY = canvas.height / 2;
        if (paddleCenter < centerY - 10) {
            player2.speed = aiSpeed * 0.5;
        } else if (paddleCenter > centerY + 10) {
            player2.speed = -aiSpeed * 0.5;
        } else {
            player2.speed = 0;
        }
    }
}

// Drawing Functions
function drawCenterLine() {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 4;
    ctx.setLineDash([15, 15]);
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);
}

function draw() {
    // Clear canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw center line
    drawCenterLine();

    // Draw game objects
    player1.draw();
    player2.draw();
    ball.draw();
}

function update() {
    if (!gameState.isRunning || gameState.isPaused) return;

    // Update AI
    updateAI();

    // Update game objects
    player1.update();
    player2.update();
    ball.update();

    // Check collisions
    ball.checkPaddleCollision(player1);
    ball.checkPaddleCollision(player2);

    // Check score
    checkScore();
}

// Game Loop
function gameLoop() {
    update();
    draw();
    gameState.animationId = requestAnimationFrame(gameLoop);
}

// Input Handling
const keys = {
    w: false,
    s: false,
    ArrowUp: false,
    ArrowDown: false
};

document.addEventListener('keydown', (e) => {
    if (!gameState.isRunning) return;

    if (e.key in keys) {
        keys[e.key] = true;
        e.preventDefault();
    }

    // Player 1 controls
    if (keys.w || keys.ArrowUp) {
        player1.moveUp();
    } else if (keys.s || keys.ArrowDown) {
        player1.moveDown();
    }

    // Player 2 controls (two-player mode only)
    if (gameState.mode === 'two-player') {
        if (keys.ArrowUp) {
            player2.moveUp();
        } else if (keys.ArrowDown) {
            player2.moveDown();
        }
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key in keys) {
        keys[e.key] = false;
        e.preventDefault();
    }

    // Stop player 1
    if (!keys.w && !keys.ArrowUp && player1.speed < 0) {
        player1.stop();
    }
    if (!keys.s && !keys.ArrowDown && player1.speed > 0) {
        player1.stop();
    }

    // Stop player 2 (two-player mode only)
    if (gameState.mode === 'two-player') {
        if (!keys.ArrowUp && player2.speed < 0) {
            player2.stop();
        }
        if (!keys.ArrowDown && player2.speed > 0) {
            player2.stop();
        }
    }
});

// Touch Controls for Mobile
let touchStartY = {
    left: 0,
    right: 0
};

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();

    for (let touch of e.touches) {
        const rect = canvas.getBoundingClientRect();
        const x = touch.clientX - rect.left;

        if (x < canvas.width / 2) {
            touchStartY.left = touch.clientY;
        } else {
            touchStartY.right = touch.clientY;
        }
    }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!gameState.isRunning) return;

    for (let touch of e.touches) {
        const rect = canvas.getBoundingClientRect();
        const x = touch.clientX - rect.left;
        const y = touch.clientY;

        if (x < canvas.width / 2) {
            // Left side - Player 1
            const deltaY = y - touchStartY.left;
            if (Math.abs(deltaY) > 5) {
                if (deltaY < 0) {
                    player1.moveUp();
                } else {
                    player1.moveDown();
                }
                touchStartY.left = y;
            }
        } else if (gameState.mode === 'two-player') {
            // Right side - Player 2 (only in two-player mode)
            const deltaY = y - touchStartY.right;
            if (Math.abs(deltaY) > 5) {
                if (deltaY < 0) {
                    player2.moveUp();
                } else {
                    player2.moveDown();
                }
                touchStartY.right = y;
            }
        }
    }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    player1.stop();
    if (gameState.mode === 'two-player') {
        player2.stop();
    }
}, { passive: false });

// Sound Effects (using Web Audio API)
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    switch(type) {
        case 'paddle':
            oscillator.frequency.value = 440;
            gainNode.gain.value = 0.1;
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.1);
            break;
        case 'wall':
            oscillator.frequency.value = 220;
            gainNode.gain.value = 0.08;
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.1);
            break;
        case 'score':
            oscillator.frequency.value = 523;
            gainNode.gain.value = 0.15;
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.2);
            break;
    }
}

// LocalStorage for High Score
function getHighScore() {
    return parseInt(localStorage.getItem('pongHighScore') || '0');
}

function setHighScore(score) {
    const currentHigh = getHighScore();
    if (score > currentHigh) {
        localStorage.setItem('pongHighScore', score.toString());
        return true;
    }
    return false;
}

function updateHighScoreDisplay() {
    document.getElementById('highScoreDisplay').textContent = getHighScore();
}

// Screen Management
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// Game Control Functions
function startGame(mode) {
    gameState.mode = mode;
    gameState.isRunning = true;

    // Update UI
    showScreen('gameScreen');

    if (mode === 'single') {
        document.getElementById('player2Name').textContent = 'AI';
        document.getElementById('player2Controls').innerHTML = '<strong>AI:</strong> Otomatis';
    } else {
        document.getElementById('player2Name').textContent = 'Player 2';
        document.getElementById('player2Controls').innerHTML = '<strong>Player 2:</strong> ↑/↓';
    }

    // Initialize and start game
    initGame();
    gameLoop();
}

function endGame(player1Won) {
    gameState.isRunning = false;
    if (gameState.animationId) {
        cancelAnimationFrame(gameState.animationId);
    }

    // Calculate final score
    const finalScore = Math.max(score.player1, score.player2);

    // Update UI
    const winnerName = player1Won ? 'Player 1' :
                       (gameState.mode === 'single' ? 'AI' : 'Player 2');
    document.getElementById('winnerText').textContent = `${winnerName} Menang!`;
    document.getElementById('finalScore').textContent = `${score.player1} - ${score.player2}`;

    // Check for high score (only in single player mode)
    if (gameState.mode === 'single' && player1Won) {
        const isNewHighScore = setHighScore(score.player1);
        if (isNewHighScore) {
            document.getElementById('newHighScore').style.display = 'block';
        } else {
            document.getElementById('newHighScore').style.display = 'none';
        }
        updateHighScoreDisplay();
    } else {
        document.getElementById('newHighScore').style.display = 'none';
    }

    showScreen('gameOverScreen');
}

function restartGame() {
    startGame(gameState.mode);
}

function backToMenu() {
    gameState.isRunning = false;
    if (gameState.animationId) {
        cancelAnimationFrame(gameState.animationId);
    }
    showScreen('menuScreen');
}

function setDifficulty(difficulty) {
    gameState.difficulty = difficulty;

    // Update UI
    document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
}

// Window Resize Handler
window.addEventListener('resize', () => {
    if (gameState.isRunning) {
        const oldWidth = canvas.width;
        const oldHeight = canvas.height;

        resizeCanvas();

        // Adjust positions proportionally
        const scaleX = canvas.width / oldWidth;
        const scaleY = canvas.height / oldHeight;

        player1.x *= scaleX;
        player1.y *= scaleY;
        player2.x *= scaleX;
        player2.y *= scaleY;
        ball.x *= scaleX;
        ball.y *= scaleY;
    }
});

// Initialize on page load
window.addEventListener('load', () => {
    updateHighScoreDisplay();
    resizeCanvas();

    // Draw initial state on canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Show welcome message on canvas
    ctx.fillStyle = '#ffffff';
    ctx.font = '30px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Pilih mode permainan untuk memulai', canvas.width / 2, canvas.height / 2);
});
