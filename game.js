/**
 * ==========================================================================
 * BEGAL POCONG: NIGHT OF TAGIHAN - CORE GAME ENGINE (JS)
 * Created by ASIH (Academic Gabut Project)
 * ==========================================================================
 */

// --- GLOBAL GAME CONSTANTS & STATE ---
const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  baseGravity: 0.85,
  initialSpeed: 4.2,      // Slower, easier start
  maxSpeed: 13,          // Slower max speed limits
  difficultyMultiplier: 0.0001, // Extremely gentle difficulty growth
  laneY: 580, // Ground level Y position
  playerStartX: 250,
  maxPocongDistance: 600, // Distance representing safe limit (100% gap)
  initialPocongDistance: 480, // Much larger starting safety distance!
};

const STATE = {
  screen: 'menu', // menu, leaderboard, credits, playing, gameover
  score: 0,
  highScore: 0,
  speed: CONFIG.initialSpeed,
  distanceTraveled: 0, // In meters (same as score)
  pocongDistance: CONFIG.initialPocongDistance, // Gap between Pocong and Player (0 = caught)
  boostEnergy: 100, // 0 - 100
  isBoosting: false,
  boostCooldown: false,
  glitchLevel: 0,
  highScoreSaved: false,
  musicEnabled: true,
  playerName: 'Budi Insomnia', // Player custom name storage
};

// Key states
const KEYS = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
  Space: false,
  Shift: false,
  w: false,
  a: false,
  s: false,
  d: false
};

// Absurd Academic Quotes Carousel
const ACADEMIC_QUOTES = [
  "Tidak semua yang berkeliaran di malam hari adalah pocong. Sebagian hanyalah mahasiswa yang belum menemukan kepastian karier.",
  "Masa depanmu mungkin abu-abu, tetapi mata merah Begal Pocong sangatlah presisi dan beresolusi tinggi.",
  "Menghindar dari tanggung jawab akademik itu mudah, tetapi menghindari kejaran Begal Pocong metafisik memerlukan kelincahan motorik.",
  "IPK tinggi hanyalah variabel bebas, sedangkan ketakutan akan masa depan adalah konstanta absolut kehidupan malam.",
  "Insomnia adalah ketika pikiranmu berlari lebih cepat daripada Supra Fit Bapakmu yang sedang dikejar Begal Pocong Alas Purwo.",
  "Sebuah studi empiris membuktikan bahwa kecepatan melompat berbanding lurus dengan kedekatan Begal Pocong di belakangmu.",
  "Dikejar deadline skripsi melatih refleks motorik kasar yang sangat berguna untuk bertahan hidup di kuburan digital ini.",
  "Masyarakat urban 2026: Siang hari diskusi metodologi riset, malam hari balapan liar melawan manifestasi kecemasan eksistensial."
];

// --- PROCEDURAL AUDIO ENGINE ---
// Built using Web Audio API to avoid external asset dependency
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.sequencerInterval = null;
    this.seqStep = 0;
    this.isPlayingMusic = false;
  }

  init() {
    if (this.ctx) return;
    
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Master volume control
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
    
    this.setupEngineSound();
    console.log("Audio Engine Metafisik diinisialisasi.");
  }

  // Synthesis of motorcycle engine rumble
  setupEngineSound() {
    this.engineOsc = this.ctx.createOscillator();
    this.engineGain = this.ctx.createGain();
    
    this.engineOsc.type = 'sawtooth';
    // Low frequency rumbling base
    this.engineOsc.frequency.setValueAtTime(45, this.ctx.currentTime);
    
    // Filter out high screeches for a realistic engine vibration
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, this.ctx.currentTime);
    
    this.engineGain.gain.setValueAtTime(0.001, this.ctx.currentTime); // Start quiet
    
    this.engineOsc.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    
    this.engineOsc.start();
  }

  setEnginePitchAndVolume(speedRatio, isBoosting) {
    if (!this.ctx || !STATE.musicEnabled) return;
    
    const targetFreq = 40 + (speedRatio * 50) + (isBoosting ? 40 : 0);
    const targetVolume = 0.05 + (speedRatio * 0.1) + (isBoosting ? 0.08 : 0);
    
    // Smooth transitions for frequency and gain
    this.engineOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
    
    if (STATE.screen === 'playing') {
      this.engineGain.gain.setTargetAtTime(targetVolume, this.ctx.currentTime, 0.15);
    } else {
      this.engineGain.gain.setTargetAtTime(0.001, this.ctx.currentTime, 0.2);
    }
  }

  playJumpSound() {
    if (!this.ctx || !STATE.musicEnabled) return;
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    // Pitch sweep up (classic cartoon boing)
    osc.frequency.exponentialRampToValueAtTime(450, now + 0.3);
    
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(now + 0.4);
  }

  playBoostSound() {
    if (!this.ctx || !STATE.musicEnabled) return;
    const now = this.ctx.currentTime;
    
    // White noise synthesiser for exhaust roar
    const bufferSize = this.ctx.sampleRate * 0.5; // 0.5 sec
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(2000, now + 0.4);
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    
    noiseNode.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    
    noiseNode.start();
    noiseNode.stop(now + 0.5);
  }

  playCrashSound() {
    if (!this.ctx || !STATE.musicEnabled) return;
    const now = this.ctx.currentTime;
    
    // White noise for explosion
    const bufferSize = this.ctx.sampleRate * 0.8; 
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);
    
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, now);
    osc.frequency.linearRampToValueAtTime(20, now + 0.6);
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    
    noiseNode.connect(filter);
    filter.connect(gain);
    
    osc.connect(gain);
    
    gain.connect(this.masterGain);
    
    noiseNode.start();
    osc.start();
    noiseNode.stop(now + 0.8);
    osc.stop(now + 0.8);
  }

  playLaughSound() {
    if (!this.ctx || !STATE.musicEnabled) return;
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    
    modulator.frequency.setValueAtTime(9, now); // Vibrato speed
    modGain.gain.setValueAtTime(30, now); // Vibrato depth
    
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    
    modulator.connect(modGain);
    modGain.connect(osc.frequency);
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    modulator.start();
    osc.start();
    
    modulator.stop(now + 1.2);
    osc.stop(now + 1.2);
  }

  toggleMusic() {
    STATE.musicEnabled = !STATE.musicEnabled;
    const btn = document.getElementById('btn-sound-toggle');
    if (STATE.musicEnabled) {
      btn.innerText = "🔊 MUSIK: ON";
      this.masterGain.gain.setTargetAtTime(0.5, this.ctx.currentTime, 0.1);
      this.startMusic();
    } else {
      btn.innerText = "🔇 MUSIK: OFF";
      this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.1);
      this.stopMusic();
    }
  }

  // Synthesized horror-comedy track loop
  startMusic() {
    if (this.isPlayingMusic || !STATE.musicEnabled || !this.ctx) return;
    this.isPlayingMusic = true;
    
    const playSynthNote = (freq, duration, type = 'sine', volume = 0.08) => {
      if (!STATE.musicEnabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      osc.stop(now + duration + 0.1);
    };

    // Eerie Retro Minor Scale Sequencer
    const sequence = [
      // Bass line and spooky high notes
      { bass: 82.4, lead: 329.6 }, // E2, E4
      { bass: 82.4, lead: 349.2 }, // E2, F4
      { bass: 98.0, lead: 392.0 }, // G2, G4
      { bass: 98.0, lead: 370.0 }, // G2, F#4
      { bass: 73.4, lead: 293.7 }, // D2, D4
      { bass: 73.4, lead: 311.1 }, // D2, D#4
      { bass: 87.3, lead: 349.2 }, // F2, F4
      { bass: 82.4, lead: 493.9 }  // E2, B4
    ];

    this.seqStep = 0;
    
    const runSequencer = () => {
      // Dynamic tempo adjustment based on game speed difficulty!
      const currentTempo = Math.max(150, 280 - (STATE.speed - CONFIG.initialSpeed) * 8); // BPM speed-up
      const intervalSec = 60 / currentTempo;

      const stepData = sequence[this.seqStep];
      
      // Play bass note (sawtooth filter for horror vibes)
      playSynthNote(stepData.bass, intervalSec * 0.9, 'triangle', 0.1);
      
      // Spooky counter-melody on select beats
      if (this.seqStep % 2 === 0 || Math.random() > 0.4) {
        playSynthNote(stepData.lead, intervalSec * 0.6, 'sine', 0.05);
      }
      
      // Absurd random high pitch beep for digital anxiety
      if (Math.random() < 0.15) {
        playSynthNote(880 + Math.random() * 880, 0.08, 'sine', 0.015);
      }

      this.seqStep = (this.seqStep + 1) % sequence.length;
      
      // Loop scheduling
      this.sequencerInterval = setTimeout(runSequencer, intervalSec * 1000);
    };

    runSequencer();
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.sequencerInterval) {
      clearTimeout(this.sequencerInterval);
      this.sequencerInterval = null;
    }
  }
}

const AUDIO = new SoundEngine();

// --- ENTITY CLASSES & PARALLAX BACKGROUNDS ---

// Twinkling stars
class Star {
  constructor() {
    this.reset();
    this.x = Math.random() * CONFIG.canvasWidth;
  }
  
  reset() {
    this.x = CONFIG.canvasWidth + 20;
    this.y = Math.random() * (CONFIG.canvasHeight * 0.4);
    this.size = Math.random() * 2 + 1;
    this.twinkleSpeed = 0.02 + Math.random() * 0.04;
    this.alpha = Math.random();
  }
  
  update(speed) {
    this.x -= speed * 0.08;
    this.alpha += this.twinkleSpeed;
    if (this.alpha > 1 || this.alpha < 0) {
      this.twinkleSpeed = -this.twinkleSpeed;
    }
    if (this.x < -20) this.reset();
  }
  
  draw(ctx) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.2, Math.min(1, this.alpha))})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Graveyard silhouette trees and large graves
class ParallaxScroller {
  constructor(speedMultiplier, layerType) {
    this.x = 0;
    this.speedMultiplier = speedMultiplier;
    this.layerType = layerType;
    this.elements = [];
    this.generateElements();
  }

  generateElements() {
    const totalElements = 8;
    const spacing = CONFIG.canvasWidth / totalElements;
    
    for (let i = 0; i <= totalElements + 1; i++) {
      this.elements.push({
        x: i * spacing,
        width: 60 + Math.random() * 80,
        height: 120 + Math.random() * 150,
        type: Math.floor(Math.random() * 3) // 0: Tombstone shape, 1: Spooky dead tree, 2: Crypt structure
      });
    }
  }

  update(baseSpeed) {
    const scrollAmt = baseSpeed * this.speedMultiplier;
    this.elements.forEach(el => {
      el.x -= scrollAmt;
    });

    // Recycle elements
    const spacing = CONFIG.canvasWidth / (this.elements.length - 1);
    this.elements.forEach(el => {
      if (el.x < -el.width * 2) {
        // Find maximum X present
        let maxX = Math.max(...this.elements.map(e => e.x));
        el.x = maxX + spacing + (Math.random() * 40 - 20);
        el.height = 100 + Math.random() * 180;
      }
    });
  }

  draw(ctx) {
    ctx.save();
    
    if (this.layerType === 'distant') {
      ctx.fillStyle = '#07041a'; // Deep silhouette blue
    } else {
      ctx.fillStyle = '#0f0729'; // Midground purple/black
    }

    this.elements.forEach(el => {
      ctx.beginPath();
      if (el.type === 0) {
        // Large rounded tombstone silhouette
        ctx.arc(el.x + el.width/2, CONFIG.laneY, el.width/2, Math.PI, 0);
        ctx.fill();
      } else if (el.type === 1) {
        // Spooky branching dead tree
        ctx.fillRect(el.x + el.width/2 - 5, CONFIG.laneY - el.height, 10, el.height);
        // Left Branch
        ctx.fillRect(el.x + el.width/2 - 30, CONFIG.laneY - el.height + 40, 30, 8);
        ctx.fillRect(el.x + el.width/2 - 30, CONFIG.laneY - el.height + 20, 6, 20);
        // Right Branch
        ctx.fillRect(el.x + el.width/2, CONFIG.laneY - el.height + 60, 40, 8);
        ctx.fillRect(el.x + el.width/2 + 34, CONFIG.laneY - el.height + 30, 6, 30);
      } else {
        // Gothic Crypt
        ctx.fillRect(el.x, CONFIG.laneY - el.height * 0.7, el.width, el.height * 0.7);
        ctx.beginPath();
        ctx.moveTo(el.x - 10, CONFIG.laneY - el.height * 0.7);
        ctx.lineTo(el.x + el.width/2, CONFIG.laneY - el.height);
        ctx.lineTo(el.x + el.width + 10, CONFIG.laneY - el.height * 0.7);
        ctx.closePath();
        ctx.fill();
      }
    });

    ctx.restore();
  }
}

// Particle generator class
class Particle {
  constructor(x, y, type, color) {
    this.x = x;
    this.y = y;
    this.type = type; // 'smoke', 'spark', 'dust', 'bill'
    this.color = color || 'rgba(255, 255, 255, 0.5)';
    this.vx = Math.random() * -5 - (type === 'spark' ? 8 : 1);
    this.vy = Math.random() * 4 - 2 - (type === 'smoke' ? 2 : 0);
    this.size = Math.random() * (type === 'smoke' ? 15 : 4) + 2;
    this.alpha = 1;
    this.decay = 0.015 + Math.random() * 0.02;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpeed = Math.random() * 0.1 - 0.05;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= this.decay;
    this.rotation += this.rotSpeed;
    if (this.type === 'smoke') this.size += 0.3; // Smoke swells up
  }

  draw(ctx) {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.shadowBlur = this.type === 'spark' ? 10 : 0;
    ctx.shadowColor = this.color;

    if (this.type === 'bill') {
      // Tiny floating document particles from Pocong
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotation);
      ctx.fillRect(-6, -8, 12, 16);
      ctx.strokeStyle = 'red';
      ctx.strokeRect(-6, -8, 12, 16);
    } else {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }
}

// --- PLAYER (MOTORCYCLE STUDENT) ---
class Player {
  constructor() {
    this.x = CONFIG.playerStartX;
    this.y = CONFIG.laneY;
    this.vy = 0;
    this.isJumping = false;
    this.width = 110;
    this.height = 95;
    this.scooterAngle = 0;
    this.wheelRotation = 0;
    this.suspensionTimer = 0;
  }

  jump() {
    if (!this.isJumping) {
      this.vy = -18.5; // Jump strength
      this.isJumping = true;
      AUDIO.playJumpSound();
      
      // Spawn dust sparks on lift off
      for (let i = 0; i < 8; i++) {
        PARTICLES.push(new Particle(this.x, this.y, 'dust', 'rgba(124, 58, 237, 0.6)'));
      }
    }
  }

  update(keys) {
    // Jump mechanics (gravity)
    this.y += this.vy;
    this.vy += CONFIG.baseGravity;

    if (this.y >= CONFIG.laneY) {
      this.y = CONFIG.laneY;
      this.vy = 0;
      if (this.isJumping) {
        this.isJumping = false;
        // Spark particles on landing
        for (let i = 0; i < 6; i++) {
          PARTICLES.push(new Particle(this.x + 20, this.y, 'dust', 'rgba(255, 98, 0, 0.7)'));
        }
      }
    }

    // Horizontal adjustments (Left/Right to avoid elements)
    const baseHMove = 5;
    if (keys.ArrowLeft || keys.a) {
      this.x = Math.max(120, this.x - baseHMove);
      this.scooterAngle = -0.04; // Leaning back when breaking
    } else if (keys.ArrowRight || keys.d) {
      this.x = Math.min(CONFIG.canvasWidth * 0.6, this.x + baseHMove);
      this.scooterAngle = 0.04; // Leaning forward when driving fast
    } else {
      this.scooterAngle = 0;
    }

    // Spin wheels & suspension vibration
    this.wheelRotation += (STATE.speed * 0.05);
    this.suspensionTimer += 0.25;
    const suspensionOffset = Math.sin(this.suspensionTimer) * (STATE.isBoosting ? 2 : 1);

    // Spawn engine exhaust particles
    if (Math.random() < 0.35) {
      const smokeX = this.x - 45;
      const smokeY = this.y - 30 + suspensionOffset;
      const smokeColor = STATE.isBoosting 
        ? `rgba(255, ${100 + Math.random() * 100}, 0, 0.8)` // Flame color
        : 'rgba(150, 150, 180, 0.4)'; // Gray smoke
      PARTICLES.push(new Particle(smokeX, smokeY, STATE.isBoosting ? 'spark' : 'smoke', smokeColor));
    }
  }

  draw(ctx) {
    ctx.save();
    
    // Shift coordinate system to bottom center of scooter for simple rotations
    const suspensionOffset = Math.sin(this.suspensionTimer) * (STATE.isBoosting ? 2.2 : 0.85);
    ctx.translate(this.x, this.y + suspensionOffset);
    ctx.rotate(this.scooterAngle);

    // 1. DRAW HEADLIGHT BEAM CONE (GLOW)
    ctx.save();
    const beamGrad = ctx.createLinearGradient(35, -45, 250, -35);
    beamGrad.addColorStop(0, 'rgba(255, 215, 0, 0.7)');
    beamGrad.addColorStop(0.3, 'rgba(255, 165, 0, 0.25)');
    beamGrad.addColorStop(1, 'rgba(255, 98, 0, 0.0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(35, -45);
    ctx.lineTo(240, -110);
    ctx.lineTo(240, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. EXHAUST TURBO FIRE (IF BOOSTING)
    if (STATE.isBoosting) {
      ctx.save();
      ctx.fillStyle = 'orange';
      ctx.shadowBlur = 25;
      ctx.shadowColor = 'red';
      ctx.beginPath();
      ctx.moveTo(-52, -28);
      ctx.lineTo(-95 - Math.random() * 30, -25 - Math.random() * 10);
      ctx.lineTo(-52, -18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. DRAW SCOOTER WHEELS (Vector Graphic)
    const drawWheel = (wx, wy) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(this.wheelRotation);
      
      // Tire outer ring
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();

      // Alloy metal inner rim
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.stroke();

      // Spokes (Meme-style geometric lines)
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      for (let s = 0; s < 4; s++) {
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(0, 16);
        ctx.stroke();
        ctx.rotate(Math.PI / 4);
      }

      // Hub center cap
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawWheel(-32, -5); // Rear wheel
    drawWheel(32, -5);  // Front wheel

    // 4. DRAW SCOOTER CHASSIS (Retro Vespa/Scoopy structure)
    ctx.shadowBlur = 8;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';

    // Chassis body gradient (Purple and orange highlights)
    const bodyGrad = ctx.createLinearGradient(-50, -40, 50, -10);
    bodyGrad.addColorStop(0, '#7c3aed'); // Purple
    bodyGrad.addColorStop(1, '#ff6200'); // Neon Orange

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-50, -25);
    ctx.quadraticCurveTo(-45, -55, -20, -55); // Rear body dome
    ctx.lineTo(15, -45); // Floorboard
    ctx.lineTo(28, -20); // Front cover slope
    ctx.lineTo(38, -60); // Handlebar stem
    ctx.lineTo(25, -60); // Handle cover
    ctx.lineTo(40, -65);
    ctx.lineTo(45, -45);
    ctx.lineTo(34, -25);
    ctx.lineTo(32, -8);
    ctx.lineTo(20, -8);
    ctx.lineTo(12, -22); // Bottom support
    ctx.lineTo(-24, -22);
    ctx.lineTo(-32, -8);
    ctx.lineTo(-44, -8);
    ctx.closePath();
    ctx.fill();

    // Floor panel outline
    ctx.fillStyle = '#1c0d3a';
    ctx.fillRect(-15, -25, 36, 4);

    // Front headlights unit
    ctx.fillStyle = '#ffedd5';
    ctx.beginPath();
    ctx.arc(38, -55, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Bouncing leather seat
    ctx.fillStyle = '#78350f'; // Dark brown
    ctx.beginPath();
    ctx.moveTo(-44, -50);
    ctx.quadraticCurveTo(-20, -56, -5, -46);
    ctx.lineTo(-5, -40);
    ctx.lineTo(-42, -40);
    ctx.closePath();
    ctx.fill();

    // 5. DRAW THE STUDENT PLAYER CHARACTER (Indonesian Mahasiswa Meme)
    // Silhouetted hoodie with wind blowing, carrying college backpack
    ctx.fillStyle = '#1e293b'; // Slate dark blue hoodie

    // Wind-swept jacket torso
    ctx.beginPath();
    ctx.moveTo(-20, -48);
    ctx.lineTo(-8, -82); // Spine
    ctx.lineTo(10, -78);  // Chest
    ctx.lineTo(12, -45);  // Waist
    ctx.closePath();
    ctx.fill();

    // Bouncing Green Backpack (Meme textbook load)
    ctx.fillStyle = '#15803d'; // Green backpack
    ctx.beginPath();
    ctx.arc(-18, -68, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-22, -64, 8, 4); // Buckles

    // Arm reaching to handlebar
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(32, -62);
    ctx.stroke();

    // Giant Cute Retro Helmet (with academic graduation cap on top!)
    ctx.fillStyle = '#ea580c'; // Bright Orange Helmet
    ctx.beginPath();
    ctx.arc(0, -94, 15, 0, Math.PI * 2);
    ctx.fill();

    // Visor glass
    ctx.fillStyle = '#38bdf8'; // Blue glass glow
    ctx.beginPath();
    ctx.arc(8, -94, 11, -Math.PI/3, Math.PI/3);
    ctx.lineTo(4, -94);
    ctx.closePath();
    ctx.fill();

    // Academic Toga Cap on top of helmet (existential detail!)
    ctx.fillStyle = '#000000';
    ctx.fillRect(-10, -112, 20, 3); // Base rim
    // Diamond top
    ctx.beginPath();
    ctx.moveTo(0, -120);
    ctx.lineTo(16, -115);
    ctx.lineTo(0, -110);
    ctx.lineTo(-16, -115);
    ctx.closePath();
    ctx.fill();
    // Yellow tassel hanging down
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -113);
    ctx.lineTo(-12, -100);
    ctx.stroke();

    ctx.restore();
  }
}

// --- BEGAL POCONG (THE ANTAGONIST / DEBT GHOST) ---
class BegalPocong {
  constructor() {
    this.x = 80;
    this.y = CONFIG.laneY - 110;
    this.targetY = this.y;
    this.hoverTimer = 0;
    this.width = 90;
    this.height = 160;
    this.jumpTimer = 0;
  }

  update(playerX, actualTensionSpeed) {
    // Horizontally scale its position relative to the calculated tension score
    // Gap distance 0 = player captured (x matches player x)
    const normalizedGap = STATE.pocongDistance / CONFIG.maxPocongDistance; // 0 to 1
    
    // Smooth chase interpolation
    const desiredX = Math.max(50, playerX - (normalizedGap * CONFIG.maxPocongDistance));
    this.x += (desiredX - this.x) * 0.1;

    // Levitation floating animation (sine wave)
    this.hoverTimer += 0.08;
    this.y = (CONFIG.laneY - 120) + Math.sin(this.hoverTimer) * 15;

    // Spawn sparks from celurit swinging
    if (Math.random() < 0.035) {
      PARTICLES.push(new Particle(this.x + 30, this.y + 20, 'spark', 'rgba(255, 80, 80, 0.8)'));
    }
  }

  draw(ctx) {
    ctx.save();
    
    // Add shadow neon red horror glow
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'red';

    // 1. POCONG SHROUD BODY (Vector Mummy silhouette)
    ctx.fillStyle = '#e2e8f0'; // Off-white cloth
    ctx.beginPath();
    // Top knot
    ctx.moveTo(this.x - 12, this.y - 30);
    ctx.lineTo(this.x + 12, this.y - 30);
    ctx.quadraticCurveTo(this.x + 2, this.y - 45, this.x, this.y - 50); // Knot tail
    ctx.quadraticCurveTo(this.x - 2, this.y - 45, this.x - 12, this.y - 30);
    ctx.fill();

    // Oval Body shape
    ctx.beginPath();
    ctx.moveTo(this.x - 12, this.y - 30);
    ctx.quadraticCurveTo(this.x - 34, this.y + 20, this.x - 24, this.y + 90); // Left body curve
    ctx.quadraticCurveTo(this.x - 14, this.y + 120, this.x - 8, this.y + 130); // Left bottom taper
    ctx.lineTo(this.x + 8, this.y + 130);
    ctx.quadraticCurveTo(this.x + 14, this.y + 120, this.x + 24, this.y + 90); // Right body curve
    ctx.quadraticCurveTo(this.x + 34, this.y + 20, this.x + 12, this.y - 30);
    ctx.closePath();
    ctx.fill();

    // Shroud band ties (wraps)
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    
    // Neck wrap
    ctx.beginPath();
    ctx.moveTo(this.x - 22, this.y - 5);
    ctx.quadraticCurveTo(this.x, this.y, this.x + 22, this.y - 5);
    ctx.stroke();

    // Chest wrap cross lines
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(this.x - 24, this.y + 25);
    ctx.lineTo(this.x + 24, this.y + 45);
    ctx.moveTo(this.x + 24, this.y + 25);
    ctx.lineTo(this.x - 24, this.y + 45);
    ctx.stroke();

    // Knee wrap tie
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(this.x - 24, this.y + 90);
    ctx.quadraticCurveTo(this.x, this.y + 95, this.x + 24, this.y + 90);
    ctx.stroke();

    // 2. FACE OVERLAY GHOST (Absurd cute hollow skull eyes)
    ctx.fillStyle = '#0f172a'; // Slate black face opening
    ctx.beginPath();
    ctx.arc(this.x, this.y - 14, 15, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Neon red eyes
    ctx.fillStyle = 'red';
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'red';
    
    ctx.beginPath();
    ctx.arc(this.x - 6, this.y - 16, 3, 0, Math.PI * 2);
    ctx.arc(this.x + 6, this.y - 16, 3, 0, Math.PI * 2);
    ctx.fill();

    // Sarcastic smiling stitch mouth
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y - 8, 6, 0.1, Math.PI - 0.1);
    ctx.stroke();

    // 3. KATANA SAMURAI (DEADLY JAPANESE SWORD)
    // The Pocong swings a katana menacingly
    ctx.save();
    ctx.shadowColor = 'rgba(255, 0, 0, 0.5)';
    ctx.shadowBlur = 12;
    
    const swingAngle = Math.sin(this.hoverTimer * 2.2) * 0.3;
    ctx.translate(this.x + 26, this.y + 15);
    ctx.rotate(swingAngle - 0.6);

    // === BLADE (Nagasa) ===
    ctx.fillStyle = '#D4D4D8'; // Polished steel
    ctx.shadowColor = 'rgba(200, 200, 255, 0.4)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    // Slight curve of katana blade going upward
    ctx.quadraticCurveTo(-6, -40, -4, -80);
    // Kissaki (tip) - pointed
    ctx.lineTo(2, -88);
    // Back edge
    ctx.quadraticCurveTo(6, -40, 5, 0);
    ctx.closePath();
    ctx.fill();

    // Hamon line (temper pattern on blade)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(-3, -30, -2, -50);
    ctx.quadraticCurveTo(0, -65, -1, -78);
    ctx.stroke();

    // Sharp edge highlight
    ctx.strokeStyle = '#FAFAFA';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.quadraticCurveTo(-6, -40, -4, -80);
    ctx.lineTo(2, -88);
    ctx.stroke();

    // Blood on blade
    ctx.fillStyle = '#990000';
    ctx.shadowColor = 'rgba(200, 0, 0, 0.9)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(0, -60, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -57);
    ctx.lineTo(-1, -45);
    ctx.lineTo(1, -45);
    ctx.closePath();
    ctx.fill();

    // === TSUBA (Guard) ===
    ctx.fillStyle = '#8B7355';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(2, 2, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6B5335';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // === TSUKA (Handle/Grip) ===
    ctx.fillStyle = '#1a1a2e'; // Dark navy wrap
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.lineTo(6, 4);
    ctx.lineTo(7, 48);
    ctx.lineTo(-3, 48);
    ctx.closePath();
    ctx.fill();

    // Ito wrapping (diamond pattern)
    ctx.strokeStyle = '#990000'; // Blood-red silk cord
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 6; i++) {
      const wy = 8 + i * 6;
      ctx.beginPath();
      ctx.moveTo(-2, wy);
      ctx.lineTo(6, wy + 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, wy);
      ctx.lineTo(-2, wy + 3);
      ctx.stroke();
    }

    // Kashira (pommel cap)
    ctx.fillStyle = '#8B7355';
    ctx.beginPath();
    ctx.ellipse(2, 49, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }
}

// --- OBSTACLES (TOMBS, POTHOLES, CRASH OBJECTS) ---
class Obstacle {
  constructor(speed) {
    this.type = Math.random() < 0.45 ? 'pothole' : (Math.random() < 0.7 ? 'tombstone' : 'flying_bill');
    this.width = this.type === 'pothole' ? 85 : (this.type === 'tombstone' ? 55 : 45);
    this.height = this.type === 'pothole' ? 18 : (this.type === 'tombstone' ? 65 : 45);
    
    this.x = CONFIG.canvasWidth + 50;
    this.y = this.type === 'flying_bill' 
      ? CONFIG.laneY - 80 - Math.random() * 80  // Mid-air obstacle
      : CONFIG.laneY - this.height + 4;        // Ground obstacle
    
    this.speed = speed;
    this.rotVal = Math.random() * Math.PI;

    // Text written on the grave for maximum dark academic comedy
    const tombstonesLabels = ["RIP IPK 1.5", "JALUR DO", "MAHASISWA ABADI", "SKRIPSI REVISI", "TERKEJAR", "ALAS PURWO", "BUDI D.O."];
    this.label = tombstonesLabels[Math.floor(Math.random() * tombstonesLabels.length)];
  }

  update() {
    this.x -= this.speed;
    this.rotVal += 0.05;
  }

  draw(ctx) {
    ctx.save();
    
    if (this.type === 'tombstone') {
      // 1. TOMBSTONE DRAWING
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      
      // Tombstone body gradient
      const stoneGrad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
      stoneGrad.addColorStop(0, '#475569');
      stoneGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = stoneGrad;

      // Rounded grave shape
      ctx.beginPath();
      ctx.arc(this.x + this.width/2, this.y + 25, this.width/2, Math.PI, 0);
      ctx.fillRect(this.x, this.y + 25, this.width, this.height - 25);
      ctx.fill();

      // Engraved Cross symbol
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(this.x + this.width/2, this.y + 12);
      ctx.lineTo(this.x + this.width/2, this.y + 35);
      ctx.moveTo(this.x + this.width/2 - 10, this.y + 20);
      ctx.lineTo(this.x + this.width/2 + 10, this.y + 20);
      ctx.stroke();

      // Absurd labels on the grave
      ctx.fillStyle = '#c80000'; // Blood red text
      ctx.font = 'bold 8px Outfit';
      ctx.textAlign = 'center';
      ctx.fillText(this.label, this.x + this.width/2, this.y + 50);

    } else if (this.type === 'pothole') {
      // 2. POTHOLE (LUBANG JALAN) DRAWING
      // Dark hollow oval on ground with neon cracked outlines
      ctx.fillStyle = '#020205';
      ctx.beginPath();
      ctx.ellipse(this.x + this.width/2, this.y + this.height/2, this.width/2, this.height/2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Blood red caution cracked borders
      ctx.strokeStyle = '#c80000';
      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#c80000';
      ctx.beginPath();
      ctx.ellipse(this.x + this.width/2, this.y + this.height/2, this.width/2, this.height/2, 0, 0, Math.PI * 2);
      ctx.stroke();
      
      // Inner cracks
      ctx.beginPath();
      ctx.moveTo(this.x + 10, this.y + 9);
      ctx.lineTo(this.x + 30, this.y + 12);
      ctx.lineTo(this.x + 40, this.y + 6);
      ctx.stroke();

    } else {
      // 3. FLYING BILL (SPP / REVISI / NOTES IN AIR)
      // Floating paper fluttering with toxic green and warning red
      ctx.shadowColor = 'rgba(255, 98, 0, 0.6)';
      ctx.shadowBlur = 10;
      
      const flutterOffset = Math.sin(this.rotVal * 1.5) * 6;
      ctx.translate(this.x + this.width/2, this.y + this.height/2 + flutterOffset);
      ctx.rotate(Math.sin(this.rotVal) * 0.3);

      ctx.fillStyle = '#ffffff'; // White warning paper
      ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
      ctx.strokeStyle = 'red';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-this.width/2, -this.height/2, this.width, this.height);

      // Horror header text
      ctx.fillStyle = 'red';
      ctx.font = 'bold 8px Courier New';
      ctx.textAlign = 'center';
      ctx.fillText("NOTICE", 0, -8);
      ctx.fillText("BILL", 0, 14);

      // Content scribbles
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-12, -2); ctx.lineTo(12, -2);
      ctx.moveTo(-12, 4); ctx.lineTo(8, 4);
      ctx.stroke();
    }

    ctx.restore();
  }
}


// --- PARALLAX GRAPHIC ENVIRONMENT SCENERIES ---
let STARS = [];
let DISTANT_LAYER = null;
let NEAR_LAYER = null;
let PARTICLES = [];
let OBSTACLES = [];
let MAIN_PLAYER = null;
let POCONG_ENEMY = null;

function setupGameEntities() {
  STARS = [];
  for (let i = 0; i < 22; i++) {
    STARS.push(new Star());
  }

  DISTANT_LAYER = new ParallaxScroller(0.18, 'distant');
  NEAR_LAYER = new ParallaxScroller(0.48, 'near');
  PARTICLES = [];
  OBSTACLES = [];
  MAIN_PLAYER = new Player();
  POCONG_ENEMY = new BegalPocong();
  
  STATE.speed = CONFIG.initialSpeed;
  STATE.distanceTraveled = 0;
  STATE.pocongDistance = CONFIG.initialPocongDistance;
  STATE.boostEnergy = 100;
  STATE.isBoosting = false;
  STATE.boostCooldown = false;
  STATE.glitchLevel = 0;
  STATE.highScoreSaved = false;
}


// --- CANVAS SETUP & TICK LOOP ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Fixed virtual bounds: 1280x720. Scale canvas dynamically to fit bounds.
function resizeCanvas() {
  const container = canvas.parentElement;
  const containerWidth = container.clientWidth;
  const containerHeight = container.clientHeight;
  
  canvas.width = CONFIG.canvasWidth;
  canvas.height = CONFIG.canvasHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();


// --- COLLISION DETECTION ---
// Simple bounding box checks with padding/offsets for cartoon precision
function checkCollisions() {
  const p = MAIN_PLAYER;
  
  // Player bounds (highly forgiving hitbox for casual fun!)
  const pBox = {
    x: p.x - p.width * 0.22,
    y: p.y - p.height * 0.65,
    w: p.width * 0.44,
    h: p.height * 0.65
  };

  for (let i = 0; i < OBSTACLES.length; i++) {
    const o = OBSTACLES[i];
    
    // Obstacle bounds
    const oBox = {
      x: o.x,
      y: o.y,
      w: o.width,
      h: o.height
    };

    if (
      pBox.x < oBox.x + oBox.w &&
      pBox.x + pBox.w > oBox.x &&
      pBox.y < oBox.y + oBox.h &&
      pBox.y + pBox.h > oBox.y
    ) {
      // COLLISION DETECTED!
      AUDIO.playCrashSound();
      
      // Glitch visual feed
      triggerGlitchAlert();

      // Backoff Pocong safety boundary (forgiving penalty values)
      // Decreasing Pocong distance moves the Begal Pocong closer
      const penalty = o.type === 'pothole' ? 65 : 40;
      STATE.pocongDistance = Math.max(0, STATE.pocongDistance - penalty);

      // Decelerate motor speed briefly
      STATE.speed = Math.max(CONFIG.initialSpeed - 1.5, STATE.speed - 3);

      // Spawn large explosion particles
      for (let pIdx = 0; pIdx < 15; pIdx++) {
        PARTICLES.push(new Particle(o.x + o.width/2, o.y + o.height/2, 'spark', 'red'));
      }

      // Remove the hit obstacle so you don't keep colliding
      OBSTACLES.splice(i, 1);
      i--;
    }
  }
}

// Intense digital glitch effect overlay
function triggerGlitchAlert() {
  const container = document.querySelector('.game-wrapper');
  container.classList.add('intense-glitch');
  setTimeout(() => {
    container.classList.remove('intense-glitch');
  }, 350);
}


// --- MAIN LOOP TICK ---
let lastTime = 0;
let spawnTimer = 0;

function gameTick(timestamp) {
  if (STATE.screen !== 'playing') return;

  const dt = timestamp - lastTime;
  lastTime = timestamp;

  // Clear Canvas with clean solid dark radial gradient
  const bgGrad = ctx.createRadialGradient(CONFIG.canvasWidth/2, CONFIG.canvasHeight/2, 50, CONFIG.canvasWidth/2, CONFIG.canvasHeight/2, CONFIG.canvasWidth);
  bgGrad.addColorStop(0, '#0a0b1c');
  bgGrad.addColorStop(1, '#020205');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);

  // 1. UPDATE PARALLAX BACKGROUNDS & STARS
  STARS.forEach(s => {
    s.update(STATE.speed);
    s.draw(ctx);
  });

  // Draw Big Glowing Spooky Moon
  ctx.save();
  ctx.shadowBlur = 40;
  ctx.shadowColor = 'rgba(255, 98, 0, 0.4)';
  const moonGrad = ctx.createRadialGradient(1000, 160, 5, 1000, 160, 80);
  moonGrad.addColorStop(0, '#ffcca3');
  moonGrad.addColorStop(0.3, '#f97316');
  moonGrad.addColorStop(1, 'rgba(10, 11, 28, 0)');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(1000, 160, 80, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw volumetric back fog
  ctx.save();
  ctx.fillStyle = 'rgba(28, 13, 58, 0.1)';
  ctx.fillRect(0, CONFIG.laneY - 200, CONFIG.canvasWidth, 200);
  ctx.restore();

  // Update Background layers
  DISTANT_LAYER.update(STATE.speed);
  DISTANT_LAYER.draw(ctx);

  NEAR_LAYER.update(STATE.speed);
  NEAR_LAYER.draw(ctx);

  // 2. OBSTACLE GENERATION & UPDATE (slower spawning rate for easier play)
  spawnTimer += STATE.speed * 0.08;
  const targetSpawnTime = Math.max(65, 115 - (STATE.speed - CONFIG.initialSpeed) * 4); // Frequency scaling
  if (spawnTimer >= targetSpawnTime) {
    spawnTimer = 0;
    OBSTACLES.push(new Obstacle(STATE.speed));
  }

  OBSTACLES.forEach((o, index) => {
    o.speed = STATE.speed;
    o.update();
    o.draw(ctx);

    // Remove off-screen obstacles
    if (o.x < -120) {
      OBSTACLES.splice(index, 1);
    }
  });

  // 3. CORE PHYSICS & MECHANICS UPDATES
  // Adjust speed with difficulty scaling
  STATE.speed = Math.min(CONFIG.maxSpeed, STATE.speed + CONFIG.difficultyMultiplier);

  // Handle player boost / turbo energy mechanics
  if (KEYS.Shift || KEYS.Enter) {
    if (STATE.boostEnergy > 0 && !STATE.boostCooldown) {
      if (!STATE.isBoosting) {
        STATE.isBoosting = true;
        AUDIO.playBoostSound();
      }
      STATE.boostEnergy = Math.max(0, STATE.boostEnergy - 0.7); // Drain energy
      STATE.pocongDistance = Math.min(CONFIG.maxPocongDistance, STATE.pocongDistance + 3.8); // Drive away from Pocong
      STATE.speed = Math.min(CONFIG.maxSpeed + 8, STATE.speed + 0.35); // Accelerate
      
      // Spawn exhaust flames
      for (let bIdx = 0; bIdx < 3; bIdx++) {
        PARTICLES.push(new Particle(MAIN_PLAYER.x - 55, MAIN_PLAYER.y - 25, 'spark', 'orange'));
      }
    } else {
      STATE.isBoosting = false;
      if (STATE.boostEnergy <= 0) {
        STATE.boostCooldown = true; // Needs full recharge limit
      }
    }
  } else {
    STATE.isBoosting = false;
    STATE.boostEnergy = Math.min(100, STATE.boostEnergy + 0.35); // Recharge
    if (STATE.boostEnergy >= 30) {
      STATE.boostCooldown = false;
    }
  }

  // Horizontal driving speed mechanics adjustments
  // Staying on the right drives you further from Pocong, staying left brings Pocong closer
  const relativePlayerPos = (MAIN_PLAYER.x - 120) / (CONFIG.canvasWidth * 0.6 - 120); // 0 to 1
  const tensionAdjustment = (relativePlayerPos * 1.6) - 0.8; // Negative when far-left, positive when far-right
  
  // Pocong continuously advances slowly depending on how slow the player is going (much slower advancement)
  const baseTensionDrain = 0.25 + (STATE.speed < CONFIG.initialSpeed ? 0.12 : 0);
  STATE.pocongDistance = Math.max(0, Math.min(CONFIG.maxPocongDistance, STATE.pocongDistance - baseTensionDrain + tensionAdjustment));

  // Audio update
  AUDIO.setEnginePitchAndVolume(STATE.speed / CONFIG.maxSpeed, STATE.isBoosting);

  // Update main player physics
  MAIN_PLAYER.update(KEYS);
  MAIN_PLAYER.draw(ctx);

  // Update Begal Pocong
  POCONG_ENEMY.update(MAIN_PLAYER.x, STATE.speed);
  POCONG_ENEMY.draw(ctx);

  // Particle list cycle
  PARTICLES.forEach((p, index) => {
    p.update();
    p.draw(ctx);
    if (p.alpha <= 0 || p.size <= 0.5) {
      PARTICLES.splice(index, 1);
    }
  });

  // Check collision hits
  checkCollisions();

  // 4. DRAW COLOURED GROUND PATHWAY (THE CEMETERY PATH)
  ctx.save();
  ctx.fillStyle = '#050212';
  ctx.fillRect(0, CONFIG.laneY, CONFIG.canvasWidth, CONFIG.canvasHeight - CONFIG.laneY);
  
  // Glow lane line
  ctx.strokeStyle = '#1c0d3a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, CONFIG.laneY);
  ctx.lineTo(CONFIG.canvasWidth, CONFIG.laneY);
  ctx.stroke();

  // Scrolling ground dash elements to show speed
  ctx.strokeStyle = 'rgba(255, 98, 0, 0.25)';
  ctx.lineWidth = 3;
  const dashSpacing = 160;
  const dashOffset = (timestamp * (STATE.speed * 0.1)) % dashSpacing;
  for (let gx = -dashSpacing; gx < CONFIG.canvasWidth + dashSpacing; gx += dashSpacing) {
    ctx.beginPath();
    ctx.moveTo(gx - dashOffset, CONFIG.laneY + 25);
    ctx.lineTo(gx - dashOffset + 50, CONFIG.laneY + 25);
    ctx.stroke();
  }
  ctx.restore();

  // 5. UPDATE SCORING & INTERFACE (METERS SURVIVED)
  STATE.distanceTraveled += 0.15;
  const roundedScore = Math.floor(STATE.distanceTraveled);
  STATE.score = roundedScore;
  
  document.getElementById('hud-score').innerText = `${roundedScore}m`;
  
  // Highlight milestone highscore glitch banner
  if (roundedScore > 0 && roundedScore % 1000 === 0) {
    showGlitchMilestone();
  }

  // Update energy UI elements
  const boostBar = document.getElementById('boost-bar-fill');
  boostBar.style.width = `${STATE.boostEnergy}%`;
  const boostText = document.getElementById('boost-status');
  if (STATE.boostCooldown) {
    boostText.innerText = "OVERHEAT";
    boostText.style.color = "red";
    boostBar.style.background = "red";
  } else {
    boostText.innerText = STATE.isBoosting ? "TURBO" : "SIAP";
    boostText.style.color = "var(--color-orange)";
    boostBar.style.background = "linear-gradient(90deg, #ff8c00, var(--color-orange))";
  }

  // Update Tension meters (Danger Distance of Pocong)
  const tensionRatio = 1 - (STATE.pocongDistance / CONFIG.maxPocongDistance); // 0 (safe) to 1 (caught)
  const tensionBar = document.getElementById('tension-bar-fill');
  tensionBar.style.width = `${tensionRatio * 100}%`;
  
  const tensionText = document.getElementById('tension-status');
  if (tensionRatio > 0.8) {
    tensionText.innerText = "KRITIS (JANGAN DIREM!)";
    tensionText.style.color = "red";
    tensionBar.style.background = "red";
    // Play screaming laugh periodically
    if (Math.random() < 0.015) AUDIO.playLaughSound();
  } else if (tensionRatio > 0.5) {
    tensionText.innerText = "TERTANDINGI";
    tensionText.style.color = "var(--color-orange)";
    tensionBar.style.background = "var(--color-orange)";
  } else {
    tensionText.innerText = "AMAN";
    tensionText.style.color = "var(--color-green)";
    tensionBar.style.background = "linear-gradient(90deg, #c084fc, #7c3aed)";
  }

  // Check Game Over condition (Pocong caught player)
  if (STATE.pocongDistance <= 0) {
    triggerGameOver();
  }

  requestAnimationFrame(gameTick);
}

// Glitch banner display
function showGlitchMilestone() {
  const banner = document.getElementById('glitch-banner');
  banner.classList.add('show');
  AUDIO.playLaughSound();
  setTimeout(() => {
    banner.classList.remove('show');
  }, 4000);
}


// --- GAME OVER FLOW & DIAGNOSTICS ---
function triggerGameOver() {
  STATE.screen = 'gameover';
  AUDIO.stopMusic();
  AUDIO.playCrashSound();
  
  // Hide HUD screens
  document.getElementById('gameplay-screen').classList.remove('active');
  document.getElementById('gameover-screen').classList.add('active');

  // Fill in final scores and academic status reports
  document.getElementById('final-score').innerText = `${STATE.score} meter`;

  // Choose a funny Begal Pocong type
  const creditors = [
    "Pocong Begal RX-King Sasis Karat",
    "Pocong Begal Alas Purwo Garis Keras",
    "Pocong Begal Sumpah Pocong Malam",
    "Satgas Begal Rektorat Gaib",
    "Inspektorat Jenderal Begal Malam"
  ];
  document.getElementById('pocong-type-tag').innerText = creditors[Math.floor(Math.random() * creditors.length)];

  // Choose diagnostic academic grade
  let grade = "Cukup Cemas";
  if (STATE.score < 300) grade = "Mahasiswa DO Terhormat";
  else if (STATE.score < 800) grade = "Korban Angkatan Tua";
  else if (STATE.score < 1500) grade = "Sarjana Tekanan Sosial";
  else if (STATE.score < 3000) grade = "Doktor Spooky Finansial";
  else grade = "Residen Keabadian Akademik (MITOS)";
  
  document.getElementById('academic-rank').innerText = grade;

  // Render existential game over quote
  const goQuotes = [
    "Kewarasanmu hilang, tetapi yang lebih tragis adalah optimisme masa depanmu.",
    "Begal Pocong berhasil mengejar langkahmu. Waktunya mencari kompensasi emosional di alam lain.",
    "Pendidikan mengajarkan kita banyak hal, kecuali cara berlari dari Begal Pocong berbalut kain kafan.",
    "Refleks melompatmu sangat impresif, sayang sekali takdirmu tetap terkejar di malam yang dingin ini.",
    "Anda tereliminasi dari keheningan malam kuburan. Cobalah magang di alam gaib tanpa bayaran untuk menebus dosa."
  ];
  document.getElementById('gameover-quote').innerText = `“${goQuotes[Math.floor(Math.random() * goQuotes.length)]}”`;

  // Check if player qualified for high score record save
  const currentLeaderboard = getLeaderboard();
  const qualifies = currentLeaderboard.length < 5 || STATE.score > currentLeaderboard[currentLeaderboard.length - 1].score;

  if (qualifies) {
    document.getElementById('highscore-input-container').style.display = 'block';
    // Pre-fill the Game Over name input with the custom name entered on the Main Menu!
    document.getElementById('player-name-input').value = STATE.playerName || "Budi Insomnia";
  } else {
    document.getElementById('highscore-input-container').style.display = 'none';
  }
}


// --- LEADERBOARD & LOCAL STORAGE DATABASE ---
// Standard Indonesian academic/pinjol memes
const MOCK_LEADERBOARD = [
  { rank: 1, name: "Asih Kopi Hitam", score: 5400, rankTag: "Profesor Insomnia" },
  { rank: 2, name: "Raja Pinjol Ghoib", score: 3200, rankTag: "Doktor Cemas" },
  { rank: 3, name: "Mhs Abadi 14 Thn", score: 1850, rankTag: "Sarjana Penyesalan" },
  { rank: 4, name: "Korban Sks Malam", score: 1100, rankTag: "Cukup Cemas" },
  { rank: 5, name: "Pemberontak SPP", score: 450, rankTag: "Mahasiswa D.O." }
];

function getLeaderboard() {
  const data = localStorage.getItem('begal_pocong_leaderboard');
  if (!data) {
    localStorage.setItem('begal_pocong_leaderboard', JSON.stringify(MOCK_LEADERBOARD));
    return MOCK_LEADERBOARD;
  }
  return JSON.parse(data).sort((a, b) => b.score - a.score);
}

function saveHighScore(name, score) {
  let leaderboard = getLeaderboard();
  
  let grade = "Cukup Cemas";
  if (score < 300) grade = "Mahasiswa D.O.";
  else if (score < 800) grade = "Korban Angkatan Tua";
  else if (score < 1500) grade = "Sarjana Penyesalan";
  else if (score < 3000) grade = "Doktor Cemas";
  else grade = "Profesor Insomnia";

  leaderboard.push({ name: name || "Budi Tanpa Nama", score: score, rankTag: grade });
  leaderboard.sort((a, b) => b.score - a.score);
  // Keep top 5
  leaderboard = leaderboard.slice(0, 5);
  
  // Re-rank items
  leaderboard.forEach((item, index) => {
    item.rank = index + 1;
  });

  localStorage.setItem('begal_pocong_leaderboard', JSON.stringify(leaderboard));
  STATE.highScoreSaved = true;
  
  // Refresh HUD and view
  updateLeaderboardUI();
}

function updateLeaderboardUI() {
  const leaderboard = getLeaderboard();
  const body = document.getElementById('leaderboard-body');
  body.innerHTML = '';

  leaderboard.forEach(row => {
    const tr = document.createElement('tr');
    
    // Check if gold/silver medals
    let rankHtml = row.rank;
    if (row.rank === 1) rankHtml = `<span class="rank-gold">🥇 1</span>`;
    else if (row.rank === 2) rankHtml = `<span class="rank-silver">🥈 2</span>`;
    else if (row.rank === 3) rankHtml = `<span class="rank-bronze">🥉 3</span>`;

    tr.innerHTML = `
      <td>${rankHtml}</td>
      <td>${row.name}</td>
      <td>${row.score} meter</td>
      <td>${row.rankTag}</td>
    `;
    body.appendChild(tr);
  });
  
  // Update HUD Highscore record
  if (leaderboard.length > 0) {
    STATE.highScore = leaderboard[0].score;
    document.getElementById('hud-highscore').innerText = `${STATE.highScore}m`;
  }
}


// --- GENERAL INTERFACE STATE TRANSITIONS ---
function changeScreen(newScreen) {
  // Hide active screens
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active');
  });

  STATE.screen = newScreen;

  if (newScreen === 'menu') {
    document.getElementById('menu-screen').classList.add('active');
    AUDIO.stopMusic();
    rotateQuotes();
  } else if (newScreen === 'leaderboard') {
    updateLeaderboardUI();
    document.getElementById('leaderboard-screen').classList.add('active');
  } else if (newScreen === 'credits') {
    document.getElementById('credits-screen').classList.add('active');
  } else if (newScreen === 'playing') {
    document.getElementById('gameplay-screen').classList.add('active');
    
    // Start session
    setupGameEntities();
    
    // Hide tutorial after brief delay
    const tut = document.getElementById('tutorial-overlay');
    tut.style.opacity = '1';
    tut.style.display = 'block';
    setTimeout(() => {
      tut.style.opacity = '0';
      setTimeout(() => { tut.style.display = 'none'; }, 500);
    }, 3500);

    lastTime = performance.now();
    requestAnimationFrame(gameTick);
    
    // Trigger procedural ambient music loop
    AUDIO.startMusic();
  }
}

// Absurd quotes cycler on main menu
let quoteTimer = null;
function rotateQuotes() {
  if (quoteTimer) clearInterval(quoteTimer);
  const qText = document.getElementById('quote-text');
  
  const cycle = () => {
    qText.style.opacity = '0';
    setTimeout(() => {
      qText.innerText = ACADEMIC_QUOTES[Math.floor(Math.random() * ACADEMIC_QUOTES.length)];
      qText.style.opacity = '1';
    }, 400);
  };

  cycle();
  quoteTimer = setInterval(cycle, 7500);
}


// --- INTERACTIVE EVENT CONTROL LISTENERS ---

// Auto-unlock Web Audio API on first user interaction (click/touch/keypress)
const unlockAudio = () => {
  AUDIO.init();
  
  // Remove event listeners once initialized safely
  window.removeEventListener('click', unlockAudio);
  window.removeEventListener('keydown', unlockAudio);
  window.removeEventListener('touchstart', unlockAudio);
};
window.addEventListener('click', unlockAudio);
window.addEventListener('keydown', unlockAudio);
window.addEventListener('touchstart', unlockAudio);

// Setup Main Keyboard controls
window.addEventListener('keydown', (e) => {
  if (e.key in KEYS) KEYS[e.key] = true;
  // Lowercase compatibility
  if (e.key.toLowerCase() in KEYS) KEYS[e.key.toLowerCase()] = true;

  // Prevent default jumping/scrolling behavior for Space/Arrow keys
  if (["ArrowUp", "ArrowDown", "Space", " "].includes(e.key) && STATE.screen === 'playing') {
    e.preventDefault();
  }

  // Jump hooks
  if ((e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ' || e.key === 'Spacebar') && STATE.screen === 'playing') {
    MAIN_PLAYER.jump();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key in KEYS) KEYS[e.key] = false;
  if (e.key.toLowerCase() in KEYS) KEYS[e.key.toLowerCase()] = false;
});

// UI Navigation triggers
document.getElementById('btn-play').addEventListener('click', () => {
  AUDIO.init(); // Redundant backup
  
  // Read and save name from the Main Menu input box
  const menuInputName = document.getElementById('player-name-menu').value.trim();
  STATE.playerName = menuInputName || "Budi Insomnia";
  localStorage.setItem('begal_pocong_username', STATE.playerName);
  
  changeScreen('playing');
});

document.getElementById('btn-leaderboard').addEventListener('click', () => {
  AUDIO.init();
  changeScreen('leaderboard');
});

document.getElementById('btn-credits').addEventListener('click', () => {
  AUDIO.init();
  changeScreen('credits');
});

document.getElementById('btn-close-leaderboard').addEventListener('click', () => {
  changeScreen('menu');
});

document.getElementById('btn-close-credits').addEventListener('click', () => {
  changeScreen('menu');
});

document.getElementById('btn-sound-toggle').addEventListener('click', () => {
  AUDIO.init();
  AUDIO.toggleMusic();
});

// Game Over actions
document.getElementById('btn-retry').addEventListener('click', () => {
  changeScreen('playing');
});

document.getElementById('btn-back-menu').addEventListener('click', () => {
  changeScreen('menu');
});

document.getElementById('btn-save-score').addEventListener('click', () => {
  const input = document.getElementById('player-name-input');
  if (STATE.highScoreSaved) return;
  
  saveHighScore(input.value.trim(), STATE.score);
  
  // Hide input, inform user
  document.getElementById('highscore-input-container').style.innerHTML = "<p class='new-record-tag'>REKOR TERSIMPAN!</p>";
  document.getElementById('highscore-input-container').style.display = 'none';
  alert("Data kepanikan finansial Anda berhasil didaftarkan di Dewan Korban.");
});

// --- MOBILE COMPATIBILITY PANEL & TOUCH CONTROL HANDLERS ---
// Simple feature detection for touch enabled hardware devices
function detectTouchscreen() {
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    document.querySelector('.mobile-controls').style.display = 'flex';
    
    // Configure touch events for buttons
    const bLeft = document.getElementById('mobile-left');
    const bRight = document.getElementById('mobile-right');
    const bJump = document.getElementById('mobile-jump');
    const bBoost = document.getElementById('mobile-boost');

    // Left Button Touch
    bLeft.addEventListener('touchstart', (e) => { e.preventDefault(); KEYS.ArrowLeft = true; });
    bLeft.addEventListener('touchend', (e) => { e.preventDefault(); KEYS.ArrowLeft = false; });

    // Right Button Touch
    bRight.addEventListener('touchstart', (e) => { e.preventDefault(); KEYS.ArrowRight = true; });
    bRight.addEventListener('touchend', (e) => { e.preventDefault(); KEYS.ArrowRight = false; });

    // Jump Button Touch
    bJump.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (STATE.screen === 'playing') MAIN_PLAYER.jump();
    });

    // Boost Button Touch
    bBoost.addEventListener('touchstart', (e) => { e.preventDefault(); KEYS.Shift = true; });
    bBoost.addEventListener('touchend', (e) => { e.preventDefault(); KEYS.Shift = false; });
  }
}

// Initialise setups on document loaded complete
window.addEventListener('DOMContentLoaded', () => {
  updateLeaderboardUI();
  detectTouchscreen();
  rotateQuotes();
  
  // Read and load player name from Local Storage if present
  const savedName = localStorage.getItem('begal_pocong_username');
  if (savedName) {
    STATE.playerName = savedName;
    document.getElementById('player-name-menu').value = savedName;
  }
});
