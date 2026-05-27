// --- DUAL TETRIS: TWIN FALL ---
// Game Engine and Controls

// --- Colors & Themes ---
const LEFT_PALETTE = {
    I: { color: '#00f0ff', glow: 'rgba(0, 240, 255, 0.8)' },  // Neon Cyan
    J: { color: '#0055ff', glow: 'rgba(0, 85, 255, 0.8)' },   // Neon Deep Blue
    L: { color: '#00ffaa', glow: 'rgba(0, 255, 170, 0.8)' },  // Neon Mint
    O: { color: '#39ff14', glow: 'rgba(57, 255, 20, 0.8)' },  // Neon Green
    S: { color: '#8b00ff', glow: 'rgba(139, 0, 255, 0.8)' },  // Neon Violet
    Z: { color: '#b026ff', glow: 'rgba(176, 38, 255, 0.8)' }, // Neon Purple
    T: { color: '#00aaff', glow: 'rgba(0, 170, 255, 0.8)' }   // Neon Light Blue
};

const RIGHT_PALETTE = {
    I: { color: '#ff007f', glow: 'rgba(255, 0, 127, 0.8)' },  // Neon Magenta
    J: { color: '#ff3300', glow: 'rgba(255, 51, 0, 0.8)' },   // Neon Red-Orange
    L: { color: '#ffaa00', glow: 'rgba(255, 170, 0, 0.8)' },  // Neon Gold
    O: { color: '#ffe600', glow: 'rgba(255, 230, 0, 0.8)' },  // Neon Yellow
    S: { color: '#ff0055', glow: 'rgba(255, 0, 85, 0.8)' },   // Neon Crimson
    Z: { color: '#ff55aa', glow: 'rgba(255, 85, 170, 0.8)' },  // Neon Coral Pink
    T: { color: '#ff00bb', glow: 'rgba(255, 0, 187, 0.8)' }   // Neon Deep Pink
};

const SHAPES = {
    I: [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ],
    J: [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],
    L: [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0]
    ],
    O: [
        [1, 1],
        [1, 1]
    ],
    S: [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0]
    ],
    Z: [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0]
    ],
    T: [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0]
    ]
};

// --- Sound Synthesizer (Web Audio API) ---
class SoundEffects {
    constructor() {
        this.ctx = null;
        this.muted = false;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    play(freqs, durations, type = 'sine', gainSequence = null) {
        if (this.muted || !this.ctx) return;
        
        // Resume context if suspended
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.type = type;
        
        let time = this.ctx.currentTime;
        
        // Setup frequency curve
        if (freqs.length === 1) {
            osc.frequency.setValueAtTime(freqs[0], time);
        } else {
            osc.frequency.setValueAtTime(freqs[0], time);
            let t = time;
            for (let i = 1; i < freqs.length; i++) {
                t += durations[i - 1];
                osc.frequency.exponentialRampToValueAtTime(freqs[i], t);
            }
        }

        // Setup volume curve
        gainNode.gain.setValueAtTime(0.15, time);
        if (gainSequence) {
            let t = time;
            for (let i = 0; i < gainSequence.length; i++) {
                gainNode.gain.linearRampToValueAtTime(gainSequence[i].value, t + gainSequence[i].delay);
                t += gainSequence[i].delay;
            }
        } else {
            const totalDuration = durations.reduce((a, b) => a + b, 0);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + totalDuration);
        }

        osc.start(time);
        const totalDuration = durations.reduce((a, b) => a + b, 0);
        osc.stop(time + totalDuration + 0.1);
    }

    playMove() {
        this.play([120, 80], [0.08], 'triangle');
    }

    playRotate() {
        this.play([200, 350], [0.1], 'sine');
    }

    playLand() {
        this.play([90, 40], [0.15], 'triangle');
    }

    playLineClear(linesCount) {
        this.init();
        if (this.muted || !this.ctx) return;

        // Upward sparkling arpeggio
        const baseNotes = linesCount >= 2 ? [261.63, 329.63, 392.00, 523.25] : [261.63, 392.00, 523.25]; // C major
        let time = this.ctx.currentTime;

        baseNotes.forEach((note, index) => {
            const osc = this.ctx.createOscillator();
            const gainNode = this.ctx.createGain();
            osc.connect(gainNode);
            gainNode.connect(this.ctx.destination);
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(note * (linesCount * 0.75 + 0.25), time + index * 0.08);
            
            gainNode.gain.setValueAtTime(0.12, time + index * 0.08);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + index * 0.08 + 0.3);
            
            osc.start(time + index * 0.08);
            osc.stop(time + index * 0.08 + 0.35);
        });
    }

    playDoubleBonus() {
        this.init();
        if (this.muted || !this.ctx) return;
        
        // A special golden retro sci-fi sound effect
        let time = this.ctx.currentTime;
        const notes = [587.33, 659.25, 783.99, 987.77, 1174.66]; // D minor pentatonic high sweep
        notes.forEach((note, index) => {
            const osc = this.ctx.createOscillator();
            const gainNode = this.ctx.createGain();
            osc.connect(gainNode);
            gainNode.connect(this.ctx.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(note, time + index * 0.05);
            
            gainNode.gain.setValueAtTime(0.15, time + index * 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + index * 0.05 + 0.4);
            
            osc.start(time + index * 0.05);
            osc.stop(time + index * 0.05 + 0.45);
        });
    }

    playGameOver() {
        this.play([300, 150, 100], [0.15, 0.2], 'sawtooth');
    }

    playStart() {
        this.init();
        if (this.muted || !this.ctx) return;
        
        // Upward energetic chord
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25];
        let time = this.ctx.currentTime;
        notes.forEach((note, index) => {
            const osc = this.ctx.createOscillator();
            const gainNode = this.ctx.createGain();
            osc.connect(gainNode);
            gainNode.connect(this.ctx.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(note, time + index * 0.07);
            gainNode.gain.setValueAtTime(0.1, time + index * 0.07);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + index * 0.07 + 0.5);
            
            osc.start(time + index * 0.07);
            osc.stop(time + index * 0.07 + 0.6);
        });
    }
}

const sounds = new SoundEffects();

// --- Particle System ---
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8 - 3;
        this.radius = Math.random() * 4 + 2;
        this.alpha = 1;
        this.decay = Math.random() * 0.03 + 0.015;
        this.color = color;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.15; // Gravity
        this.alpha -= this.decay;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// --- Game Class ---
class DualTetris {
    constructor() {
        // Elements
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.leftNextCanvas = document.getElementById('left-next-canvas');
        this.leftNextCtx = this.leftNextCanvas.getContext('2d');
        this.rightNextCanvas = document.getElementById('right-next-canvas');
        this.rightNextCtx = this.rightNextCanvas.getContext('2d');
        
        // Overlays
        this.screenOverlay = document.getElementById('screen-overlay');
        this.startScreen = document.getElementById('start-screen');
        this.pauseScreen = document.getElementById('pause-screen');
        this.gameoverScreen = document.getElementById('gameover-screen');
        
        // Buttons & Stats
        this.scoreEl = document.getElementById('score');
        this.levelEl = document.getElementById('level');
        this.linesEl = document.getElementById('lines');
        this.soundBtn = document.getElementById('sound-btn');
        this.soundIcon = document.getElementById('sound-icon');
        this.pauseBtn = document.getElementById('pause-btn');
        this.pauseIcon = document.getElementById('pause-icon');
        this.helpBtn = document.getElementById('help-btn');
        this.startBtn = document.getElementById('start-btn');
        this.resumeBtn = document.getElementById('resume-btn');
        this.restartBtn = document.getElementById('restart-btn');
        
        // Help Modal
        this.helpModal = document.getElementById('help-modal');
        this.closeModalBtn = document.getElementById('close-modal');

        // Grid Configuration (14 columns, 20 rows)
        this.cols = 14;
        this.rows = 20;
        this.blockSize = 30; // 30px per block

        // Game State
        this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.combo = 0;
        
        this.isGameOver = false;
        this.isPaused = false;
        this.isPlaying = false;
        
        // Active Minos
        this.leftMino = null;
        this.rightMino = null;
        
        // Queues for next mino
        this.leftQueue = [];
        this.rightQueue = [];
        
        // Control variables
        this.dropCounter = 0;
        this.dropInterval = 1000; // ms per gravity drop
        this.lastTime = 0;
        
        // Screen Shake
        this.shakeTimer = 0;
        this.shakeIntensity = 0;
        
        // Particles
        this.particles = [];
        
        // Keys pressed map (for custom handling)
        this.keys = {};
        this.dasDelay = 200; // Delay before auto-repeat start
        this.dasInterval = 50; // Delay between auto-repeat ticks
        this.keyStates = {}; // Custom repeater state for WASD and Arrows
        
        // Lock Down Delays
        this.leftLockTimer = 0;
        this.rightLockTimer = 0;
        this.lockDelayLimit = 500; // ms to slide piece at bottom
        
        // Setup Event Listeners
        this.setupEvents();
        
        // Initial setup
        this.updateStats();
        this.drawEmptyGrid();
    }

    setupEvents() {
        // UI Action Buttons
        this.startBtn.addEventListener('click', () => this.startGame());
        this.resumeBtn.addEventListener('click', () => this.togglePause());
        this.restartBtn.addEventListener('click', () => this.startGame());
        
        this.soundBtn.addEventListener('click', () => {
            sounds.muted = !sounds.muted;
            this.soundIcon.textContent = sounds.muted ? '🔇' : '🔊';
            // Button visual feedback
            this.soundBtn.classList.toggle('muted', sounds.muted);
        });

        this.pauseBtn.addEventListener('click', () => {
            if (this.isPlaying && !this.isGameOver) this.togglePause();
        });

        this.helpBtn.addEventListener('click', () => {
            this.helpModal.classList.remove('hidden');
        });
        
        this.closeModalBtn.addEventListener('click', () => {
            this.helpModal.classList.add('hidden');
        });
        
        window.addEventListener('click', (e) => {
            if (e.target === this.helpModal) {
                this.helpModal.classList.add('hidden');
            }
        });

        // Keyboard Controls
        window.addEventListener('keydown', (e) => {
            // Handle Enter key to Start/Retry the game
            if (e.key === 'Enter') {
                if (!this.isPlaying && !this.isPaused) {
                    this.startGame();
                    e.preventDefault();
                    return;
                } else if (this.isGameOver) {
                    this.startGame();
                    e.preventDefault();
                    return;
                }
            }

            if (!this.isPlaying || this.isPaused || this.isGameOver) {
                // If paused, pressing Escape can resume
                if (e.key === 'Escape' && this.isPlaying) {
                    this.togglePause();
                }
                return;
            }

            // Prevent default arrow key scrolling & space bar page down
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' ', 'Shift'].includes(e.key)) {
                e.preventDefault();
            }

            this.handleKeyDown(e.key, e.code);
        });

        window.addEventListener('keyup', (e) => {
            this.handleKeyUp(e.key, e.code);
        });
    }

    // --- Key Down and Key Up handlers for smooth input ---
    handleKeyDown(key, code) {
        // Store repeat safety
        if (this.keys[code]) return;
        this.keys[code] = true;

        // Instantly trigger actions that shouldn't auto-repeat (like rotates, hard drops)
        switch (code) {
            // LEFT MINO (Arrow Keys)
            case 'ArrowUp':
                this.rotateMino(this.leftMino);
                break;
            case 'Space':
            case 'ControlRight':
                this.hardDrop(this.leftMino);
                break;
                
            // RIGHT MINO (WASD)
            case 'KeyW':
                this.rotateMino(this.rightMino);
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.hardDrop(this.rightMino);
                break;
        }

        // Initialize DAS (Delayed Auto Shift) trackers for directional moves
        if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyA', 'KeyD', 'KeyS'].includes(code)) {
            this.startDAS(code);
        }
    }

    handleKeyUp(key, code) {
        this.keys[code] = false;
        if (this.keyStates[code]) {
            clearTimeout(this.keyStates[code].timeout);
            clearInterval(this.keyStates[code].interval);
            delete this.keyStates[code];
        }
    }

    startDAS(code) {
        // Prevent stacking
        if (this.keyStates[code]) return;
        
        // Execute immediately
        this.executeMoveCode(code);
        
        // Setup delay
        const timeout = setTimeout(() => {
            // Setup repeat interval
            const interval = setInterval(() => {
                this.executeMoveCode(code);
            }, this.dasInterval);
            
            if (this.keyStates[code]) {
                this.keyStates[code].interval = interval;
            } else {
                clearInterval(interval);
            }
        }, this.dasDelay);
        
        this.keyStates[code] = { timeout, interval: null };
    }

    executeMoveCode(code) {
        if (!this.isPlaying || this.isPaused || this.isGameOver) return;
        
        switch (code) {
            // LEFT MINO (Arrow Keys)
            case 'ArrowLeft':
                this.moveMino(this.leftMino, -1, 0);
                break;
            case 'ArrowRight':
                this.moveMino(this.leftMino, 1, 0);
                break;
            case 'ArrowDown':
                if (this.moveMino(this.leftMino, 0, 1)) {
                    this.score += 1;
                    this.updateStats();
                }
                break;
                
            // RIGHT MINO (WASD)
            case 'KeyA':
                this.moveMino(this.rightMino, -1, 0);
                break;
            case 'KeyD':
                this.moveMino(this.rightMino, 1, 0);
                break;
            case 'KeyS':
                if (this.moveMino(this.rightMino, 0, 1)) {
                    this.score += 1;
                    this.updateStats();
                }
                break;
        }
    }

    // --- Mino Movement & Math ---
    
    // Check if a mino matrix at specific x, y collides with grid or the OTHER mino
    checkCollision(x, y, matrix, currentMino, ignoreOtherMino = false) {
        const otherMino = (currentMino === this.leftMino) ? this.rightMino : this.leftMino;
        
        // 1. Check Board Grid & Boundaries
        for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
                if (matrix[r][c]) {
                    const gridX = x + c;
                    const gridY = y + r;
                    
                    // Boundary checks
                    if (gridX < 0 || gridX >= this.cols || gridY >= this.rows) {
                        return true;
                    }
                    
                    // Don't collide with top (y < 0 is fine for spawning, but within boundaries)
                    if (gridY >= 0 && this.grid[gridY][gridX]) {
                        return true;
                    }
                }
            }
        }
        
        // 2. Check collision with the other falling mino
        if (otherMino && !ignoreOtherMino) {
            const cellsA = this.getOccupiedCells(x, y, matrix);
            const cellsB = this.getOccupiedCells(otherMino.x, otherMino.y, otherMino.matrix);
            
            for (const cellA of cellsA) {
                for (const cellB of cellsB) {
                    if (cellA.x === cellB.x && cellA.y === cellB.y) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    }

    getOccupiedCells(x, y, matrix) {
        const cells = [];
        for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
                if (matrix[r][c]) {
                    cells.push({ x: x + c, y: y + r });
                }
            }
        }
        return cells;
    }

    // Move mino relative
    moveMino(mino, dx, dy) {
        if (!mino) return false;
        
        if (!this.checkCollision(mino.x + dx, mino.y + dy, mino.matrix, mino)) {
            mino.x += dx;
            mino.y += dy;
            if (dx !== 0 && dy === 0) {
                sounds.playMove();
            }
            // Reset lock delay if moved successfully
            this.resetLockDelay(mino);
            return true;
        }
        return false;
    }

    // Rotate mino (SRS simple rotation checks)
    rotateMino(mino) {
        if (!mino || mino.type === 'O') return;
        
        const matrix = mino.matrix;
        const n = matrix.length;
        
        // Transpose and reverse rows (90 deg clockwise)
        const rotated = Array.from({ length: n }, () => Array(n).fill(0));
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                rotated[c][n - 1 - r] = matrix[r][c];
            }
        }
        
        // Basic wall-kicks: try center, then 1 left, 1 right, 1 up
        const kicks = [0, -1, 1, -2, 2];
        for (let dx of kicks) {
            if (!this.checkCollision(mino.x + dx, mino.y, rotated, mino)) {
                mino.matrix = rotated;
                mino.x += dx;
                sounds.playRotate();
                this.resetLockDelay(mino);
                return;
            }
        }
    }

    // Hard Drop mino
    hardDrop(mino) {
        if (!mino) return;
        
        let dropCount = 0;
        while (this.moveMino(mino, 0, 1)) {
            dropCount++;
        }
        
        this.score += dropCount * 2;
        this.updateStats();
        
        // Instantly lock ONLY if it has landed on the grid/ground (not just on the other active mino)
        if (this.checkCollision(mino.x, mino.y + 1, mino.matrix, mino, true)) {
            this.lockMino(mino);
            this.shake(3, 150);
            sounds.playLand();
        } else {
            // Hit the other active mino in mid-air. Just play landing sound, do not lock.
            sounds.playLand();
        }
    }

    // Lock timer resetting helper
    resetLockDelay(mino) {
        if (mino === this.leftMino) {
            this.leftLockTimer = 0;
        } else if (mino === this.rightMino) {
            this.rightLockTimer = 0;
        }
    }

    // --- Spawning Pools & Pieces ---
    
    // Generate standard bag of 7
    generateBag() {
        const bag = Object.keys(SHAPES);
        // Shuffle bag
        for (let i = bag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        return bag;
    }

    getNextPiece(side) {
        const queue = (side === 'left') ? this.leftQueue : this.rightQueue;
        
        if (queue.length < 4) {
            queue.push(...this.generateBag());
        }
        
        return queue.shift();
    }

    spawnMino(side) {
        const type = this.getNextPiece(side);
        const matrix = SHAPES[type];
        
        // Center position in their respective half
        // Left half (cols 0-6): center is col 2
        // Right half (cols 7-13): center is col 9
        const x = (side === 'left') ? 2 : 9;
        const y = -1; // Spawn slightly offscreen
        const palette = (side === 'left') ? LEFT_PALETTE : RIGHT_PALETTE;
        
        const mino = {
            side: side,
            type: type,
            matrix: matrix,
            x: x,
            y: y,
            color: palette[type].color,
            glow: palette[type].glow
        };

        // Check spawn collision
        if (this.checkCollision(x, y, matrix, mino)) {
            this.gameOver();
            return null;
        }

        if (side === 'left') {
            this.leftMino = mino;
            this.leftLockTimer = 0;
        } else {
            this.rightMino = mino;
            this.rightLockTimer = 0;
        }
        
        this.drawPreviews();
        return mino;
    }

    // Lock a mino into the static board grid
    lockMino(mino) {
        if (!mino) return;
        
        const matrix = mino.matrix;
        for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
                if (matrix[r][c]) {
                    const gridY = mino.y + r;
                    const gridX = mino.x + c;
                    
                    if (gridY >= 0) {
                        this.grid[gridY][gridX] = {
                            color: mino.color,
                            glow: mino.glow,
                            side: mino.side
                        };
                    }
                }
            }
        }
        
        // Play solid lock sound (unless hard dropped, which already plays it)
        if (this.leftLockTimer > 0 || this.rightLockTimer > 0) {
            sounds.playLand();
        }

        // Run line clears checks
        this.checkLineClears();
        
        // Spawn next mino of this side
        if (mino.side === 'left') {
            this.leftMino = null;
            this.spawnMino('left');
        } else {
            this.rightMino = null;
            this.spawnMino('right');
        }
    }

    // --- Line Clears & Scoring ---
    checkLineClears() {
        let linesCleared = [];
        
        for (let r = 0; r < this.rows; r++) {
            let rowFull = true;
            for (let c = 0; c < this.cols; c++) {
                if (!this.grid[r][c]) {
                    rowFull = false;
                    break;
                }
            }
            if (rowFull) {
                linesCleared.push(r);
            }
        }
        
        if (linesCleared.length > 0) {
            // Trigger Particle Effects
            linesCleared.forEach(r => {
                for (let c = 0; c < this.cols; c++) {
                    const block = this.grid[r][c];
                    const px = c * this.blockSize + this.blockSize / 2;
                    const py = r * this.blockSize + this.blockSize / 2;
                    const color = block ? block.color : '#ffffff';
                    
                    // Spawn 4 particles per block
                    for (let i = 0; i < 4; i++) {
                        this.particles.push(new Particle(px, py, color));
                    }
                }
            });

            // Calculate Scoring & Combos
            // Check if both sides contributed to these lines (Dual Cleanse)
            let leftContributed = false;
            let rightContributed = false;
            
            linesCleared.forEach(r => {
                for (let c = 0; c < this.cols; c++) {
                    if (this.grid[r][c].side === 'left') leftContributed = true;
                    if (this.grid[r][c].side === 'right') rightContributed = true;
                }
            });

            const isDualClear = leftContributed && rightContributed;
            
            // Delete lines from grid
            linesCleared.sort((a, b) => a - b).forEach(r => {
                this.grid.splice(r, 1);
                this.grid.unshift(Array(this.cols).fill(null));
            });

            // Standard line values (scaled by level)
            const baseValues = [0, 100, 300, 500, 800];
            let rawPoints = baseValues[Math.min(linesCleared.length, 4)] * this.level;
            
            // Dual Clear Bonus
            if (isDualClear) {
                rawPoints *= 1.5; // 50% extra points
                sounds.playDoubleBonus();
                this.shake(8, 300);
            } else {
                sounds.playLineClear(linesCleared.length);
                this.shake(linesCleared.length * 3, linesCleared.length * 100);
            }

            this.score += Math.floor(rawPoints);
            this.lines += linesCleared.length;
            
            // Level Progression (every 10 lines)
            this.level = Math.floor(this.lines / 10) + 1;
            
            // Update drop interval
            this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
            
            this.updateStats();
        }
    }

    shake(intensity, duration) {
        this.shakeIntensity = intensity;
        this.shakeTimer = duration;
    }

    updateStats() {
        this.scoreEl.textContent = String(this.score).padStart(6, '0');
        this.levelEl.textContent = this.level;
        this.linesEl.textContent = this.lines;
    }

    // --- Game Flows ---
    startGame() {
        sounds.init();
        sounds.playStart();
        
        // Reset states
        this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.dropInterval = 1000;
        this.isGameOver = false;
        this.isPaused = false;
        this.isPlaying = true;
        this.particles = [];
        this.keyStates = {};
        
        this.leftQueue = [];
        this.rightQueue = [];
        
        this.updateStats();
        
        // Spawn active minos
        this.spawnMino('left');
        this.spawnMino('right');
        
        // Screen configurations
        this.screenOverlay.classList.add('hidden');
        this.startScreen.classList.add('hidden');
        this.pauseScreen.classList.add('hidden');
        this.gameoverScreen.classList.add('hidden');
        
        // Reset timing
        this.dropCounter = 0;
        this.lastTime = performance.now();
        
        // Kick off gameloop
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    togglePause() {
        if (!this.isPlaying || this.isGameOver) return;
        
        this.isPaused = !this.isPaused;
        
        if (this.isPaused) {
            this.screenOverlay.classList.remove('hidden');
            this.pauseScreen.classList.remove('hidden');
            this.pauseIcon.textContent = '▶️';
        } else {
            this.screenOverlay.classList.add('hidden');
            this.pauseScreen.classList.add('hidden');
            this.pauseIcon.textContent = '⏸️';
            
            // Resume clock timing
            this.lastTime = performance.now();
            requestAnimationFrame((time) => this.gameLoop(time));
        }
    }

    gameOver() {
        this.isGameOver = true;
        this.isPlaying = false;
        
        sounds.playGameOver();
        
        // Get highscore
        const savedHighScore = localStorage.getItem('dual_tetris_highscore') || 0;
        const newHighScore = Math.max(savedHighScore, this.score);
        localStorage.setItem('dual_tetris_highscore', newHighScore);
        
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('final-lines').textContent = this.lines;
        document.getElementById('final-level').textContent = this.level;
        document.getElementById('high-score').textContent = newHighScore;
        
        this.screenOverlay.classList.remove('hidden');
        this.gameoverScreen.classList.remove('hidden');
    }

    // --- Core Gameloop ---
    gameLoop(time) {
        if (!this.isPlaying || this.isPaused || this.isGameOver) return;
        
        const deltaTime = time - this.lastTime;
        this.lastTime = time;
        
        // 1. Update drop timers (Gravity)
        this.dropCounter += deltaTime;
        if (this.dropCounter >= this.dropInterval) {
            this.gravityTick();
            this.dropCounter = 0;
        }

        // 2. Lock Down Delays (slide pieces on floor)
        this.handleLockDownCheck(deltaTime);

        // 3. Update Particles
        this.particles.forEach(p => p.update());
        this.particles = this.particles.filter(p => p.alpha > 0);

        // 4. Update Screen Shake
        if (this.shakeTimer > 0) {
            this.shakeTimer -= deltaTime;
            if (this.shakeTimer <= 0) {
                this.shakeIntensity = 0;
            }
        }

        // 5. Draw
        this.draw();

        requestAnimationFrame((time) => this.gameLoop(time));
    }

    // Handles the sliding logic when a piece lands at the bottom
    handleLockDownCheck(dt) {
        // Left Mino Check - Only start lock timer if colliding with static grid/ground (ignoring other active mino)
        if (this.leftMino && this.checkCollision(this.leftMino.x, this.leftMino.y + 1, this.leftMino.matrix, this.leftMino, true)) {
            this.leftLockTimer += dt;
            if (this.leftLockTimer >= this.lockDelayLimit) {
                this.lockMino(this.leftMino);
            }
        } else {
            this.leftLockTimer = 0;
        }

        // Right Mino Check - Only start lock timer if colliding with static grid/ground (ignoring other active mino)
        if (this.rightMino && this.checkCollision(this.rightMino.x, this.rightMino.y + 1, this.rightMino.matrix, this.rightMino, true)) {
            this.rightLockTimer += dt;
            if (this.rightLockTimer >= this.lockDelayLimit) {
                this.lockMino(this.rightMino);
            }
        } else {
            this.rightLockTimer = 0;
        }
    }

    gravityTick() {
        // Move both minos down by 1. If block occurs, they stop and the lockTimer kicks in
        if (this.leftMino) {
            this.moveMino(this.leftMino, 0, 1);
        }
        if (this.rightMino) {
            this.moveMino(this.rightMino, 0, 1);
        }
    }

    // --- Rendering System (Canvas Drawing) ---
    draw() {
        this.ctx.save();

        // Screen Shake Translate
        if (this.shakeIntensity > 0) {
            const dx = (Math.random() - 0.5) * this.shakeIntensity;
            const dy = (Math.random() - 0.5) * this.shakeIntensity;
            this.ctx.translate(dx, dy);
        }

        // Clear Canvas
        this.ctx.fillStyle = '#04040a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw grid structure
        this.drawGridGrid();

        // Draw Ghost Minos (where they will land)
        this.drawGhostMino(this.leftMino);
        this.drawGhostMino(this.rightMino);

        // Draw static blocks on board
        this.drawStaticBlocks();

        // Draw falling minos
        this.drawMino(this.leftMino);
        this.drawMino(this.rightMino);

        // Draw particles
        this.particles.forEach(p => p.draw(this.ctx));

        this.ctx.restore();
    }

    drawEmptyGrid() {
        this.ctx.fillStyle = '#04040a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawGridGrid();
    }

    drawGridGrid() {
        this.ctx.strokeStyle = 'rgba(128, 0, 255, 0.05)';
        this.ctx.lineWidth = 1;
        
        // Vertical lines
        for (let c = 0; c <= this.cols; c++) {
            this.ctx.beginPath();
            this.ctx.moveTo(c * this.blockSize, 0);
            this.ctx.lineTo(c * this.blockSize, this.canvas.height);
            this.ctx.stroke();
        }
        
        // Horizontal lines
        for (let r = 0; r <= this.rows; r++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, r * this.blockSize);
            this.ctx.lineTo(this.canvas.width, r * this.blockSize);
            this.ctx.stroke();
        }
        
        // Midfield Divider Line (subtle visual indicator for players)
        this.ctx.strokeStyle = 'rgba(128, 0, 255, 0.15)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([8, 8]);
        this.ctx.beginPath();
        this.ctx.moveTo((this.cols / 2) * this.blockSize, 0);
        this.ctx.lineTo((this.cols / 2) * this.blockSize, this.canvas.height);
        this.ctx.stroke();
        this.ctx.setLineDash([]); // Reset
    }

    drawStaticBlocks() {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const block = this.grid[r][c];
                if (block) {
                    this.drawBlock(c, r, block.color, block.glow, false);
                }
            }
        }
    }

    // Draws actual falling mino
    drawMino(mino) {
        if (!mino) return;
        
        const matrix = mino.matrix;
        for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
                if (matrix[r][c]) {
                    const gridY = mino.y + r;
                    const gridX = mino.x + c;
                    
                    if (gridY >= 0) {
                        this.drawBlock(gridX, gridY, mino.color, mino.glow, false);
                    }
                }
            }
        }
    }

    // Draw ghost outlines
    drawGhostMino(mino) {
        if (!mino) return;
        
        let ghostY = mino.y;
        while (!this.checkCollision(mino.x, ghostY + 1, mino.matrix, mino)) {
            ghostY++;
        }
        
        const matrix = mino.matrix;
        for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
                if (matrix[r][c]) {
                    const gridY = ghostY + r;
                    const gridX = mino.x + c;
                    
                    if (gridY >= 0) {
                        this.drawBlock(gridX, gridY, mino.color, mino.glow, true);
                    }
                }
            }
        }
    }

    // Draw individual block with premium styling (Neon glow + glass reflection)
    drawBlock(x, y, color, glowColor, isGhost) {
        const px = x * this.blockSize;
        const py = y * this.blockSize;
        const size = this.blockSize;
        const pad = 2;

        this.ctx.save();

        if (isGhost) {
            // Draw ghost outlines (hollow glowing squares)
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 2;
            this.ctx.globalAlpha = 0.4;
            this.ctx.shadowBlur = 4;
            this.ctx.shadowColor = glowColor;
            
            // Rounded rect outline
            this.drawRoundedRect(px + pad, py + pad, size - pad * 2, size - pad * 2, 4, false, true);
        } else {
            // Draw solid blocks
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = glowColor;
            
            // Neon body fill
            this.ctx.fillStyle = color;
            this.drawRoundedRect(px + pad, py + pad, size - pad * 2, size - pad * 2, 4, true, false);
            
            // Subtle 3D gloss / inner reflection highlight
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
            this.drawRoundedRect(px + pad + 2, py + pad + 2, size - pad * 2 - 4, (size - pad * 2) / 2.5, 2, true, false);
        }

        this.ctx.restore();
    }

    // Helper: Rounded Rect drawing
    drawRoundedRect(x, y, width, height, radius, fill, stroke) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + radius, y);
        this.ctx.lineTo(x + width - radius, y);
        this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.ctx.lineTo(x + width, y + height - radius);
        this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        this.ctx.lineTo(x + radius, y + height);
        this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        this.ctx.lineTo(x, y + radius);
        this.ctx.quadraticCurveTo(x, y, x + radius, y);
        this.ctx.closePath();
        
        if (fill) this.ctx.fill();
        if (stroke) this.ctx.stroke();
    }

    // --- Next Mino Previews ---
    drawPreviews() {
        // Draw Left Mino Preview
        this.drawPreviewBox(this.leftNextCtx, this.leftNextCanvas, this.leftQueue[0], 'left');
        
        // Draw Right Mino Preview
        this.drawPreviewBox(this.rightNextCtx, this.rightNextCanvas, this.rightQueue[0], 'right');
    }

    drawPreviewBox(ctx, canvas, type, side) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (!type) return;
        
        const matrix = SHAPES[type];
        const palette = (side === 'left') ? LEFT_PALETTE : RIGHT_PALETTE;
        const color = palette[type].color;
        const glow = palette[type].glow;
        
        const blockSize = 20; // smaller blocks for previews
        const n = matrix.length;
        
        // Calculate offset to center the block inside 100x100 canvas
        const offsetCol = (canvas.width - n * blockSize) / 2;
        const offsetRow = (canvas.height - n * blockSize) / 2;
        
        ctx.save();
        
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (matrix[r][c]) {
                    const px = offsetCol + c * blockSize;
                    const py = offsetRow + r * blockSize;
                    const size = blockSize;
                    const pad = 1;
                    
                    ctx.shadowBlur = 8;
                    ctx.shadowColor = glow;
                    
                    ctx.fillStyle = color;
                    
                    // Rounded rect
                    ctx.beginPath();
                    ctx.arc(px + size/2, py + size/2, (size - pad*2)/2, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // Glass reflection
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
                    ctx.beginPath();
                    ctx.arc(px + size/2, py + size/3, (size - pad*2)/4, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
        
        ctx.restore();
    }
}

// Initialise the game on page load
window.addEventListener('DOMContentLoaded', () => {
    new DualTetris();
});
