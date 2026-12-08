// ============================================================
// Box-Muller PRNG demo: seeded combined LCG -> normal distribution
// Compared against p5.js randomGaussian()
// ============================================================

/* ---------- Combined Linear Congruential Generator (CLCG) ---------- */
// Two LCGs combined as on the slides: X = (X1 - X2) mod (m1 - 1)
class CLCG {
  constructor(seed1, seed2) {
    this.a1 = 16807;
    this.m1 = 2147483647;  // 2^31 - 1
    this.a2 = 48271;
    this.m2 = 2147483399;  // something smaller than m1
    this.reseed(seed1, seed2);
  }

  reseed(seed1, seed2) {
    // seeds must be in [1, m-1], otherwise the LCG gets stuck at 0
    this.s1 = (Math.abs(seed1) % (this.m1 - 1)) + 1;
    this.s2 = (Math.abs(seed2) % (this.m2 - 1)) + 1;
  }

  // integer in [0, m1 - 1)
  nextInt() {
    this.s1 = (this.a1 * this.s1) % this.m1; // products stay < 2^53, so exact
    this.s2 = (this.a2 * this.s2) % this.m2;
    let x = (this.s1 - this.s2) % (this.m1 - 1);
    if (x < 0) x += this.m1 - 1;            // fix negative
    return x;
  }

  // uniform float in (0, 1): never exactly 0 or 1
  next() {
    return (this.nextInt() + 1) / this.m1;
  }

  // one 2D standard-normal vector via Box-Muller
  gaussian2D() {
    const u1 = this.next();                  // > 0, so log(u1) is finite
    const u2 = this.next();
    const r = Math.sqrt(-2 * Math.log(u1));
    const theta = 2 * Math.PI * u2;
    return { x: r * Math.cos(theta), y: r * Math.sin(theta) };
  }
}

// ---------- Global state ----------
const SCALE = 80;   // pixels per standard deviation (at sigma = 1)
let rng;
let seedA = 42, seedB = 137;
let sliders = {};
let labelN, labelS, labelSeed;

function setup() {
  createCanvas(800, 600);
  rng = new CLCG(seedA, seedB);

  // ---------- UI (normal page flow, below the canvas) ----------
  const controls = createDiv().addClass('controls');

  sliders.n = createSlider(10, 2000, 500, 1).parent(controls);
  labelN = createSpan().parent(controls);

  sliders.sigma = createSlider(0.1, 3.0, 1.0, 0.1).parent(controls);
  labelS = createSpan().parent(controls);

  createButton('Reseed').parent(controls).mousePressed(() => {
    seedA = floor(random(1, 2e9));
    seedB = floor(random(1, 2e9));
  });
  labelSeed = createSpan().parent(controls);
}

function draw() {
  const n = sliders.n.value();
  const sigma = sliders.sigma.value();

  labelN.html('n = ' + n);
  labelS.html('sigma = ' + nf(sigma, 1, 1));
  labelSeed.html('seed = ' + seedA + ', ' + seedB);

  // Restart both generators every frame so we always show the
  // *first n* vectors for the current seed (stable picture, no flicker)
  rng.reseed(seedA, seedB);
  randomSeed(seedA);

  background(255);
  drawTarget();

  const cx = width / 2, cy = height / 2;
  noStroke();
  rectMode(CENTER);

  for (let i = 0; i < n; i++) {
    // green square = our CLCG + Box-Muller
    const z = rng.gaussian2D();
    fill(0, 140, 0, 200);
    rect(cx + z.x * sigma * SCALE, cy + z.y * sigma * SCALE, 5, 5);

    // blue dot = p5 built-in randomGaussian()
    fill(30, 60, 230, 200);
    circle(cx + randomGaussian(0, sigma) * SCALE,
           cy + randomGaussian(0, sigma) * SCALE, 4);
  }

  // legend
  fill(40);
  textSize(13);
  textAlign(LEFT, TOP);
  text('green square = Box-Muller (CLCG)', 12, 12);
  text('blue dot = randomGaussian()', 12, 30);
}

// ---------- Red bullseye: rings at 1, 2 sigma (at sigma = 1) + center ----------
function drawTarget() {
  const cx = width / 2, cy = height / 2;
  noFill();
  stroke(220, 0, 0);
  strokeWeight(18);
  circle(cx, cy, 2 * 2 * SCALE);   // 2 sigma ring
  circle(cx, cy, 2 * 1 * SCALE);   // 1 sigma ring
  noStroke();
  fill(220, 0, 0);
  circle(cx, cy, 16);              // center
}
