// theme.js
// Manages the app's light/dark/summer theme.
// Landing, login, and signup pages always render in light mode regardless of saved preference.

import beachBallImg from "../assets/beach-ball.png";
import beachUmbrellaImg from "../assets/beach-umbrella.png";
import beachChairImg from "../assets/beach-chair.png";
import sunImg from "../assets/sun.png";

import leafOliveCluster from "../assets/leaf-olive-cluster.png";
import leafMapleGold    from "../assets/leaf-maple-gold.png";
import leafRedStar      from "../assets/leaf-red-star.png";
import leafOakOrange    from "../assets/leaf-oak-orange.png";
import leafMapleRed     from "../assets/leaf-maple-red.png";
import leafBranch       from "../assets/leaf-branch.png";
import leafMapleBurnt   from "../assets/leaf-maple-burnt.png";
import leafMapleAmber   from "../assets/leaf-maple-amber.png";
import leafRoundYellow  from "../assets/leaf-round-yellow.png";

import winterTree5 from "../assets/winter-tree-5.png";
import winterTree8 from "../assets/winter-tree-8.png";

import fallTree1 from "../assets/fall-tree-1.png";
import fallTree2 from "../assets/fall-tree-2.png";
import fallTree3 from "../assets/fall-tree-3.png";
import fallTree4 from "../assets/fall-tree-4.png";
import fallTree5 from "../assets/fall-tree-5.png";
import fallTree6 from "../assets/fall-tree-6.png";

import springTree1 from "../assets/spring-tree-1.png";
import springButterfly3 from "../assets/spring-butterfly-3.png";
import springButterfly9 from "../assets/spring-butterfly-9.png";

const AUTUMN_LEAVES = [
    leafOliveCluster, leafMapleGold, leafRedStar,
    leafOakOrange, leafMapleRed, leafBranch,
    leafMapleBurnt, leafMapleAmber, leafRoundYellow,
];

// trunkFraction is how much of each image is bare trunk below the leaves
// (32-50%, measured by hand), so we know how far to push each tree down.
const FALL_TREES = [
    { src: fallTree1, aspect: 661 / 700, trunkFraction: 0.504 },
    { src: fallTree2, aspect: 700 / 633, trunkFraction: 0.324 },
    { src: fallTree3, aspect: 700 / 543, trunkFraction: 0.504 },
    { src: fallTree4, aspect: 654 / 700, trunkFraction: 0.334 },
    { src: fallTree5, aspect: 700 / 618, trunkFraction: 0.443 },
    { src: fallTree6, aspect: 619 / 700, trunkFraction: 0.483 },
];

// Just two tree types, repeated to fill the whole width like a forest line.
const WINTER_TREES = [
    { src: winterTree5, aspect: 334 / 700 },
    { src: winterTree8, aspect: 504 / 700 },
];

// Just one blossom tree, repeated. trunkFraction works the same as FALL_TREES above.
const SPRING_TREE = { src: springTree1, aspect: 700 / 684, trunkFraction: 0.380 };

const SPRING_BUTTERFLIES = [springButterfly3, springButterfly9];

const PUBLIC_PATHS = ["/", "/landing", "/login", "/signup"];

function isPublicPage() {
    return PUBLIC_PATHS.some((p) => window.location.pathname === p || window.location.pathname.startsWith(p + "/"));
}

function injectSummerDecorations() {
    if (document.getElementById("mll-summer-deco")) return;

    const deco = document.createElement("div");
    deco.id = "mll-summer-deco";
    deco.setAttribute("aria-hidden", "true");
    deco.innerHTML = `
      <!-- Balls render FIRST (z-index 1) so the wave sits in front of them -->
      <img class="summer-deco summer-ball-1" src="${beachBallImg}" alt="" draggable="false" />
      <img class="summer-deco summer-ball-2" src="${beachBallImg}" alt="" draggable="false" />

      <!-- Wave renders SECOND (z-index 2), covering the lower half of the balls.
           The SVG is 2880px wide (2 times the viewport) with the pattern repeated
           twice, so translateX(-50%) creates a seamless infinite scroll -->
      <svg class="summer-deco summer-wave" viewBox="0 0 2880 130" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
        <!-- Sandy floor -->
        <rect x="0" y="72" width="2880" height="58" fill="#fbe6d1"/>
        <!-- Sand ripples (doubled) -->
        <path d="M0,88 Q240,82 480,88 Q720,94 960,88 Q1200,82 1440,88 Q1680,82 1920,88 Q2160,94 2400,88 Q2640,82 2880,88"
              fill="none" stroke="#e0b890" stroke-width="2" opacity="0.55"/>
        <path d="M0,104 Q360,98 720,104 Q1080,110 1440,104 Q1800,98 2160,104 Q2520,110 2880,104"
              fill="none" stroke="#e0b890" stroke-width="1.5" opacity="0.4"/>
        <!-- Deep ocean (seamless: starts and ends at y=24) -->
        <path d="M0,24 Q180,4 360,24 Q540,44 720,24 Q900,4 1080,24 Q1260,44 1440,24
                 Q1620,4 1800,24 Q1980,44 2160,24 Q2340,4 2520,24 Q2700,44 2880,24
                 L2880,80 L0,80Z" fill="#0288d1"/>
        <!-- Lighter wave layer (seamless: starts and ends at y=36) -->
        <path d="M0,36 Q240,16 480,36 Q720,56 960,36 Q1200,16 1440,36
                 Q1680,16 1920,36 Q2160,56 2400,36 Q2640,16 2880,36
                 L2880,74 L0,74Z" fill="#29b6f6" opacity="0.65"/>
        <!-- White foam crest (seamless: starts and ends at y=44) -->
        <path d="M0,44 Q120,34 240,44 Q360,56 480,44 Q600,32 720,44 Q840,56 960,44
                 Q1080,32 1200,44 Q1320,56 1440,44 Q1560,34 1680,44 Q1800,56 1920,44
                 Q2040,32 2160,44 Q2280,56 2400,44 Q2520,34 2640,44 Q2760,56 2880,44
                 L2880,56 L0,56Z" fill="white" opacity="0.7"/>
        <!-- Seafoam at sand edge (seamless: starts and ends at y=72) -->
        <path d="M0,72 Q360,66 720,72 Q1080,78 1440,72 Q1800,66 2160,72 Q2520,78 2880,72
                 L2880,82 L0,82Z" fill="white" opacity="0.32"/>
      </svg>

      <!-- Everything below renders at z-index 3, in front of the wave on the sand -->

      <!-- Spinning sun, top right, below hamburger -->
      <img class="summer-deco summer-sun" src="${sunImg}" alt="" draggable="false" />

      <!-- Umbrella, bottom left, on the sand -->
      <img class="summer-deco summer-umbrella" src="${beachUmbrellaImg}" alt="" draggable="false" />

      <!-- Chair, next to the umbrella -->
      <img class="summer-deco summer-chair" src="${beachChairImg}" alt="" draggable="false" />
    `;

    document.body.appendChild(deco);
}

function removeSummerDecorations() {
    document.getElementById("mll-summer-deco")?.remove();
}

// ---- Autumn decorations ----

// Seeded random number generator, so the pile looks the same every time it rebuilds.
function lcgRand(seed) {
    let s = seed >>> 0;
    return () => {
        s = (Math.imul(1664525, s) + 1013904223) >>> 0;
        return s / 0x100000000;
    };
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// 4 layers, each stacked higher and narrower than the one below, so together
// they taper into a mound. halfWidthPct is how far a layer spreads from
// center (50 reaches both edges). bottomMax tops out at 165px, just under
// the 172px tree canopies, so the pile meets the trunks instead of a gap.
// [count, sizeMin, sizeMax, bottomMin, bottomMax, rotRange, halfWidthPct]
const PILE_LAYERS = [
    [124, 30, 60,   -5,  28, 150, 50],
    [94,  26, 52,   17,  76, 155, 40],
    [68,  22, 43,   59, 122, 160, 30],
    [42,  17, 33,  102, 165, 170, 20],
];

const PILE_BUILD_MS      = 46000; // time to grow from bare ground to a full pile
const PILE_HOLD_MS       = 4000;  // pause once the pile is complete, before the gust
const GUST_DURATION_MS   = 1450;  // how long each leaf takes to blow off screen
const GUST_STAGGER_MS    = 200;   // random jitter added on top of the position-based sweep
const POST_GUST_PAUSE_MS = 1800;  // bare ground pause before the pile starts rebuilding

function buildPileLeaves(deco) {
    const r = lcgRand(0xdeadbeef);
    const leaves = [];
    PILE_LAYERS.forEach(([count, sMin, sMax, bMin, bMax, rotRange, halfWidth], layerIndex) => {
        for (let i = 0; i < count; i++) {
            const el = document.createElement("img");
            el.className = "autumn-deco autumn-pile-leaf";
            el.src = AUTUMN_LEAVES[Math.floor(r() * AUTUMN_LEAVES.length)];
            el.alt = "";
            el.draggable = false;

            // t is this leaf's spot across the layer, 0 to 1 left to right. Height
            // is a random pick across the whole bMin-bMax range, not one curve, so
            // leaves fill the pile instead of tracing a thin line. distFrac tapers
            // that range near the edges so it blends into the layer below.
            const t        = count === 1 ? 0.5 : i / (count - 1);
            const distFrac = Math.abs(t - 0.5) * 2;
            const left     = 50 + (t - 0.5) * 2 * halfWidth + (r() - 0.5) * 4;
            const band     = (bMax - bMin) * (1 - distFrac * 0.3);
            const bottom   = bMin + r() * band;
            const size     = sMin + r() * (sMax - sMin);
            const rot      = (r() - 0.5) * rotRange;

            // Starts invisible and tiny. runPileLifecycle animates it into view.
            el.style.cssText = `width:${size}px;left:${left}%;bottom:${bottom}px;opacity:0;transform:rotate(${rot}deg) scale(0.3);`;
            deco.appendChild(el);
            leaves.push({ el, rot, layerIndex });
        }
    });
    return leaves;
}

// Loops forever: leaves build up into a pile, hold, get blown away by a gust,
// then pause on bare ground before building again. deco.isConnected is checked
// after every await so the loop stops cleanly once the theme is switched away from.
async function runPileLifecycle(deco, leaves) {
    while (deco.isConnected) {
        // Build phase. el._anim tracks the running animation so we can cancel it
        // later, otherwise the gust animation would stack on top of this one.
        leaves.forEach(({ el, rot, layerIndex }) => {
            el._anim?.cancel();
            const revealAt = ((layerIndex + Math.random()) / PILE_LAYERS.length) * PILE_BUILD_MS;
            el._anim = el.animate(
                [
                    { opacity: 0, transform: `rotate(${rot}deg) scale(0.3)` },
                    { opacity: 1, transform: `rotate(${rot}deg) scale(1)` },
                ],
                { duration: 550, delay: revealAt, easing: "cubic-bezier(0.34,1.56,0.64,1)", fill: "forwards" }
            );
        });

        await sleep(PILE_BUILD_MS + PILE_HOLD_MS);
        if (!deco.isConnected) return;

        // Gust phase. Each leaf flies off to the right and up while tumbling.
        // Leaves further right launch slightly later, so it looks like the wind
        // sweeps across the pile instead of every leaf blowing off at once.
        const gustAnims = leaves.map(({ el, rot }) => {
            const leftPct = parseFloat(el.style.left);
            const travel  = 120 + Math.random() * 60;
            const lift    = -(60 + Math.random() * 220);
            const spin    = (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 520);
            // leftPct (0-100) drives most of this delay, so leaves launch in a
            // left-to-right sweep. The random part just avoids a robotic timing.
            const stagger = leftPct * 6 + Math.random() * GUST_STAGGER_MS;

            el._anim?.cancel();
            el._anim = el.animate(
                [
                    { opacity: 1, transform: `rotate(${rot}deg) scale(1) translate(0px, 0px)`, offset: 0 },
                    // Stays fully visible until well on its way off screen, so it
                    // reads as blown away instead of just fading out in place.
                    { opacity: 1, transform: `rotate(${rot + spin * 0.6}deg) scale(0.92) translate(${travel * 0.55}vw, ${lift * 0.5}px)`, offset: 0.55 },
                    { opacity: 0, transform: `rotate(${rot + spin}deg) scale(0.85) translate(${travel}vw, ${lift}px)`, offset: 1 },
                ],
                { duration: GUST_DURATION_MS, delay: stagger, easing: "cubic-bezier(0.45,0,0.85,0.35)", fill: "forwards" }
            );
            return el._anim;
        });

        await Promise.all(gustAnims.map((a) => a.finished.catch(() => {})));
        if (!deco.isConnected) return;

        // Cancelling with nothing queued next drops each leaf back to its hidden,
        // tiny starting style from buildPileLeaves, clearing the pile for the next pass.
        leaves.forEach(({ el }) => { el._anim?.cancel(); el._anim = null; });
        await sleep(POST_GUST_PAUSE_MS);
    }
}

// How far each tree's canopy bottom sits above the ground. The falling
// leaves below use this too, so they stay pinned to the canopy if it moves.
const FALL_TREE_CANOPY_BOTTOM = 172;

// Distant hill, muted terracotta so it reads as a hazier, far-off ridge. The
// height (0.95) is not just style: it, the mid hill, and the near ground
// together must always cover the shortest tree's trunk, or a tree can end up
// floating over bare sky wherever all three hills happen to dip low at once.
function buildFallFarHill(deco) {
    const h = Math.round(FALL_TREE_CANOPY_BOTTOM * 0.95);

    const hill = document.createElement("div");
    hill.className = "autumn-deco autumn-far-hill";
    hill.style.height = `${h}px`;
    hill.innerHTML = `
      <svg viewBox="0 0 1440 ${h}" preserveAspectRatio="none">
        <path d="M0,${h * 0.5} Q220,${h * 0.15} 440,${h * 0.42} Q660,${h * 0.6} 880,${h * 0.3} Q1100,${h * 0.1} 1320,${h * 0.38} Q1440,${h * 0.48} 1440,${h * 0.48} L1440,${h} L0,${h} Z" fill="#b9764f"/>
      </svg>
    `;
    deco.appendChild(hill);
}

// Middle hill, between the far hill and the near ground. Uses a different wave
// shape than the far hill so it reads as its own ridge, not a scaled copy.
function buildFallMidHill(deco) {
    const h = Math.round(FALL_TREE_CANOPY_BOTTOM * 0.75);

    const hill = document.createElement("div");
    hill.className = "autumn-deco autumn-mid-hill";
    hill.style.height = `${h}px`;
    hill.innerHTML = `
      <svg viewBox="0 0 1440 ${h}" preserveAspectRatio="none">
        <path d="M0,${h * 0.48} Q200,${h * 0.68} 400,${h * 0.4} Q600,${h * 0.18} 800,${h * 0.44} Q1000,${h * 0.62} 1200,${h * 0.36} Q1350,${h * 0.2} 1440,${h * 0.4} L1440,${h} L0,${h} Z" fill="#9c5a3a"/>
      </svg>
    `;
    deco.appendChild(hill);
}

// Near ground, so the trunks look planted in terrain instead of floating.
// Sized off FALL_TREE_CANOPY_BOTTOM so it rescales if that number changes.
function buildFallGround(deco) {
    const h = Math.round(FALL_TREE_CANOPY_BOTTOM * 0.45);

    const ground = document.createElement("div");
    ground.className = "autumn-deco autumn-ground";
    ground.style.height = `${h}px`;
    ground.innerHTML = `
      <svg viewBox="0 0 1440 ${h}" preserveAspectRatio="none">
        <path d="M0,${h * 0.55} Q180,${h * 0.2} 360,${h * 0.45} Q540,${h * 0.68} 720,${h * 0.4} Q900,${h * 0.15} 1080,${h * 0.42} Q1260,${h * 0.62} 1440,${h * 0.4} L1440,${h} L0,${h} Z" fill="#772f1a"/>
        <path d="M0,${h * 0.62} Q200,${h * 0.32} 400,${h * 0.5} Q600,${h * 0.72} 800,${h * 0.45} Q1000,${h * 0.25} 1200,${h * 0.5} Q1350,${h * 0.66} 1440,${h * 0.48} L1440,${h} L0,${h} Z" fill="#585123"/>
      </svg>
    `;
    deco.appendChild(ground);
}

// Trees are placed left to right, each one overlapping the last so their
// round canopies interlock instead of leaving gaps of sky between them.
// Two extra trees sit off-screen to the left as a backstop, since a tapered
// canopy starting right at the edge can still leave a sliver of sky showing.
function buildFallTreeLine(deco) {
    const r = lcgRand(0xfa11);
    const targetWidth = window.innerWidth + 80;
    let lastIndex = -1;

    const placeTree = (x) => {
        let index = Math.floor(r() * FALL_TREES.length);
        if (index === lastIndex) index = (index + 1) % FALL_TREES.length;
        lastIndex = index;

        const { src, aspect, trunkFraction } = FALL_TREES[index];
        const height = 320 + r() * 140;
        const width  = height * aspect;
        // Push the tree down by its own trunk length so the canopy always
        // bottoms out at the same height. The extra trunk hangs off-screen
        // below, clipped by the container.
        const bottom = FALL_TREE_CANOPY_BOTTOM - trunkFraction * height;
        const flip   = r() < 0.5;

        const img = document.createElement("img");
        img.className = "autumn-deco autumn-fall-tree";
        img.src = src;
        img.alt = "";
        img.draggable = false;
        img.style.cssText = `left:${x}px;height:${height}px;bottom:${bottom}px;transform:scaleX(${flip ? -1 : 1});`;
        deco.appendChild(img);

        return width;
    };

    placeTree(-280);
    placeTree(-140);

    let x = 0;
    while (x < targetWidth) {
        x += placeTree(x) - 280;
    }
}

function injectAutumnDecorations() {
    if (document.getElementById("mll-autumn-deco")) return;

    const deco = document.createElement("div");
    deco.id = "mll-autumn-deco";
    deco.setAttribute("aria-hidden", "true");

    buildFallFarHill(deco);
    buildFallMidHill(deco);
    buildFallGround(deco);
    buildFallTreeLine(deco);
    const pileLeaves = buildPileLeaves(deco);

    // Falling leaves. 20 on screen at once, staggered with a negative delay so
    // they're already mid-fall on the first frame instead of all starting from
    // the top together.
    for (let i = 0; i < 20; i++) {
        const wrap = document.createElement("div");
        wrap.className = "autumn-deco autumn-leaf-wrap";

        const img = document.createElement("img");
        img.className = "autumn-deco autumn-leaf";
        img.src = AUTUMN_LEAVES[Math.floor(Math.random() * AUTUMN_LEAVES.length)];
        img.alt = "";
        img.draggable = false;

        const size       = 18 + Math.random() * 32;
        const left       = Math.random() * 95;
        // Leaves spawn at the canopy's bottom rim, tied to FALL_TREE_CANOPY_BOTTOM
        // so they move with the tree strip if that number ever changes. A little
        // jitter keeps all 20 leaves from starting at the exact same height.
        const spawnHeight = FALL_TREE_CANOPY_BOTTOM + (Math.random() - 0.5) * 30;
        const fallDur    = 1.6 + Math.random() * 1.3;
        const fallDelay  = -(Math.random() * fallDur);
        const swayDur    = 2.2 + Math.random() * 2.5;
        const swayRange  = 25 + Math.random() * 65;
        const swayDir    = Math.random() > 0.5 ? 1 : -1;
        const startRot   = Math.random() * 360;
        const rotDelta   = (Math.random() > 0.5 ? 1 : -1) * (100 + Math.random() * 260);

        // Web Animations API handles the random values cleanly
        wrap.style.cssText = `position:absolute;top:${window.innerHeight - spawnHeight}px;left:${left}%;`;
        img.style.cssText  = `width:${size}px;display:block;`;

        wrap.appendChild(img);
        deco.appendChild(wrap);

        // Sway on wrapper (horizontal drift)
        wrap.animate(
            [
                { transform: `translateX(${-swayRange / 2 * swayDir}px)` },
                { transform: `translateX(${swayRange / 2 * swayDir}px)` },
            ],
            { duration: swayDur * 1000, easing: "ease-in-out", iterations: Infinity, direction: "alternate" }
        );

        // Falls, rotates, and fades. translateY is relative to the wrap's own
        // top, so spawnHeight itself works out to "ground level" here.
        img.animate(
            [
                { transform: `translateY(-20px) rotate(${startRot}deg)`,                                    opacity: 0   },
                { transform: `translateY(0px)    rotate(${startRot + rotDelta * 0.05}deg)`,                  opacity: 0.9, offset: 0.08 },
                { transform: `translateY(${spawnHeight * 0.92}px) rotate(${startRot + rotDelta * 0.9}deg)`,  opacity: 0.8, offset: 0.88 },
                { transform: `translateY(${spawnHeight + 30}px)   rotate(${startRot + rotDelta}deg)`,        opacity: 0   },
            ],
            { duration: fallDur * 1000, delay: fallDelay * 1000, easing: "linear", iterations: Infinity, fill: "none" }
        );
    }

    document.body.appendChild(deco);
    // Started only after deco is attached, since the lifecycle loop's exit
    // condition is deco.isConnected.
    runPileLifecycle(deco, pileLeaves);
}

function removeAutumnDecorations() {
    document.getElementById("mll-autumn-deco")?.remove();
}

// ---- Winter decorations ----

// Seeded so the tree line looks the same every time the theme loads. Trees
// overlap slightly as they're placed, so the line reads as one continuous
// forest instead of separate, spaced-out trees.
function buildWinterTreeLine(deco) {
    const r = lcgRand(0x5e17e5);
    const targetWidth = window.innerWidth + 80;
    let lastIndex = -1;

    // Creates one tree at the given left position and returns its rendered
    // width, so the caller can decide how far to advance for the next one.
    const placeTree = (x) => {
        let index = Math.floor(r() * WINTER_TREES.length);
        if (index === lastIndex) index = (index + 1) % WINTER_TREES.length;
        lastIndex = index;

        const { src, aspect } = WINTER_TREES[index];
        const height = 300 + r() * 140;
        const width  = height * aspect;
        // The bottom 10-16% of each tree image is bare trunk with no needles,
        // so this stays low (just under 0) to make sure the snow ground below
        // always covers that bare part without hiding the needles above it.
        const bottom = -4 + r() * 4;
        const flip   = r() < 0.5;

        const img = document.createElement("img");
        img.className = "winter-deco winter-tree";
        img.src = src;
        img.alt = "";
        img.draggable = false;
        img.style.cssText = `left:${x}px;height:${height}px;bottom:${bottom}px;transform:scaleX(${flip ? -1 : 1});`;
        deco.appendChild(img);

        return width;
    };

    // Two extra trees sit off-screen to the left as a backstop, since a
    // tapered conifer shape starting right at x=0 can still leave a gap of sky.
    placeTree(-150);
    placeTree(-70);

    let x = 0;
    while (x < targetWidth) {
        // Heavier overlap than a plain edge-to-edge pack so more trees are
        // needed to cover the same width, reading as a fuller, denser line.
        x += placeTree(x) - 130;
    }
}

// Flakes are plain CSS circles, no image needed, since snow doesn't need the
// per-piece artwork leaves do.
function injectWinterDecorations() {
    if (document.getElementById("mll-winter-deco")) return;

    const deco = document.createElement("div");
    deco.id = "mll-winter-deco";
    deco.setAttribute("aria-hidden", "true");

    buildWinterTreeLine(deco);

    // Snow-covered ground, in front of the tree line so trunks look planted
    // in it. Kept low (roughly 18-35px tall) so it always covers each tree's
    // bare-trunk bottom without ever reaching up into the needles above it.
    const ground = document.createElement("div");
    ground.className = "winter-deco winter-ground";
    ground.innerHTML = `
      <svg viewBox="0 0 1440 220" preserveAspectRatio="none">
        <path d="M0,182 Q100,192 200,180 Q300,175 400,190 Q500,197 600,181 Q700,176 800,188 Q900,196 1000,179 Q1100,177 1200,189 Q1300,196 1440,183 L1440,220 L0,220 Z" fill="#dbe9f5"/>
        <path d="M0,190 Q90,178 180,188 Q270,197 360,185 Q450,176 540,190 Q630,197 720,183 Q810,176 900,192 Q990,197 1080,182 Q1170,176 1260,190 Q1350,197 1440,188 L1440,220 L0,220 Z" fill="#ffffff"/>
      </svg>
    `;
    deco.appendChild(ground);

    for (let i = 0; i < 70; i++) {
        const wrap = document.createElement("div");
        wrap.className = "winter-deco winter-flake-wrap";

        const flake = document.createElement("div");
        flake.className = "winter-deco winter-flake";

        const size      = 3 + Math.random() * 7;
        const left      = Math.random() * 100;
        const fallDur   = 8 + Math.random() * 10;
        const fallDelay = -(Math.random() * fallDur);
        const swayDur   = 3 + Math.random() * 3;
        const swayRange = 15 + Math.random() * 45;
        const swayDir   = Math.random() > 0.5 ? 1 : -1;
        const opacity   = 0.4 + Math.random() * 0.6;

        wrap.style.cssText  = `position:absolute;top:0;left:${left}%;`;
        flake.style.cssText = `width:${size}px;height:${size}px;opacity:${opacity};`;

        wrap.appendChild(flake);
        deco.appendChild(wrap);

        // Sway on wrapper (horizontal drift)
        wrap.animate(
            [
                { transform: `translateX(${-swayRange / 2 * swayDir}px)` },
                { transform: `translateX(${swayRange / 2 * swayDir}px)` },
            ],
            { duration: swayDur * 1000, easing: "ease-in-out", iterations: Infinity, direction: "alternate" }
        );

        // Fall + fade on the flake itself
        flake.animate(
            [
                { transform: "translateY(-10px)", opacity: 0 },
                { transform: "translateY(0px)",    opacity, offset: 0.05 },
                { transform: "translateY(100vh)",  opacity, offset: 0.95 },
                { transform: "translateY(108vh)",  opacity: 0 },
            ],
            { duration: fallDur * 1000, delay: fallDelay * 1000, easing: "linear", iterations: Infinity, fill: "none" }
        );
    }

    document.body.appendChild(deco);
}

function removeWinterDecorations() {
    document.getElementById("mll-winter-deco")?.remove();
}

// ---- Spring decorations ----

const SPRING_TREE_CANOPY_BOTTOM = 120;

// Distant hill, behind the near grassy ground below. Taller and a lighter,
// more desaturated green than the near hill so it reads as further away,
// peeking above the near hill's crest in spots for some parallax depth.
function buildSpringFarHill(deco) {
    const h = Math.round(SPRING_TREE_CANOPY_BOTTOM * 0.7);

    const hill = document.createElement("div");
    hill.className = "spring-deco spring-far-hill";
    hill.style.height = `${h}px`;
    hill.innerHTML = `
      <svg viewBox="0 0 1440 ${h}" preserveAspectRatio="none">
        <path d="M0,${h * 0.5} Q220,${h * 0.15} 440,${h * 0.42} Q660,${h * 0.6} 880,${h * 0.3} Q1100,${h * 0.1} 1320,${h * 0.38} Q1440,${h * 0.48} 1440,${h * 0.48} L1440,${h} L0,${h} Z" fill="#a9c48f"/>
      </svg>
    `;
    deco.appendChild(hill);
}

// Grassy meadow behind the tree line, sized off SPRING_TREE_CANOPY_BOTTOM
// so it rescales automatically if that number ever changes.
function buildSpringGround(deco) {
    const h = Math.round(SPRING_TREE_CANOPY_BOTTOM * 0.4);

    const ground = document.createElement("div");
    ground.className = "spring-deco spring-ground";
    ground.style.height = `${h}px`;
    ground.innerHTML = `
      <svg viewBox="0 0 1440 ${h}" preserveAspectRatio="none">
        <path d="M0,${h * 0.55} Q180,${h * 0.2} 360,${h * 0.45} Q540,${h * 0.68} 720,${h * 0.4} Q900,${h * 0.15} 1080,${h * 0.42} Q1260,${h * 0.62} 1440,${h * 0.4} L1440,${h} L0,${h} Z" fill="#6f8f4e"/>
        <path d="M0,${h * 0.62} Q200,${h * 0.32} 400,${h * 0.5} Q600,${h * 0.72} 800,${h * 0.45} Q1000,${h * 0.25} 1200,${h * 0.5} Q1350,${h * 0.66} 1440,${h * 0.48} L1440,${h} L0,${h} Z" fill="#8fb06a"/>
      </svg>
    `;
    deco.appendChild(ground);
}

// Same tree repeated edge to edge across the full width, overlapping like
// the fall and winter tree lines, with two backstop trees off-screen left.
function buildSpringTreeLine(deco) {
    const r = lcgRand(0x59712);
    const targetWidth = window.innerWidth + 80;
    const { src, aspect, trunkFraction } = SPRING_TREE;

    const placeTree = (x) => {
        const height = 260 + r() * 120;
        const width  = height * aspect;
        const bottom = SPRING_TREE_CANOPY_BOTTOM - trunkFraction * height;
        const flip   = r() < 0.5;

        const img = document.createElement("img");
        img.className = "spring-deco spring-tree";
        img.src = src;
        img.alt = "";
        img.draggable = false;
        img.style.cssText = `left:${x}px;height:${height}px;bottom:${bottom}px;transform:scaleX(${flip ? -1 : 1});`;
        deco.appendChild(img);

        return width;
    };

    placeTree(-220);
    placeTree(-100);

    // Advance is a percentage of each tree's own width, not a fixed pixel
    // amount, so it can't go negative even for the narrowest tree size.
    let x = 0;
    while (x < targetWidth) {
        x += placeTree(x) * 0.30;
    }
}

// Petal pile, built like the autumn leaf pile above (see PILE_LAYERS), just
// rescaled to top out under SPRING_TREE_CANOPY_BOTTOM. Counts and sizes run
// a bit bigger than a straight rescale, since petals are small enough that
// a straight rescale left visible gaps between them.
// [count, sizeMin, sizeMax, bottomMin, bottomMax, rotRange, halfWidthPct]
const SPRING_PILE_LAYERS = [
    [162, 14, 26,  -3,  19, 150, 50],
    [122, 12, 23,  11,  51, 155, 40],
    [88,  11, 19,  39,  81, 160, 30],
    [55,   8, 16,  68, 110, 170, 20],
];

// Faster than the autumn leaf pile's build time, so petals accumulate more quickly.
const SPRING_PILE_BUILD_MS = 18000;

function buildPetalPile(deco) {
    const r = lcgRand(0x9a7a1);
    const petals = [];
    SPRING_PILE_LAYERS.forEach(([count, sMin, sMax, bMin, bMax, rotRange, halfWidth], layerIndex) => {
        for (let i = 0; i < count; i++) {
            const el = document.createElement("div");
            el.className = "spring-deco spring-petal spring-pile-petal";

            const t        = count === 1 ? 0.5 : i / (count - 1);
            const distFrac = Math.abs(t - 0.5) * 2;
            const left     = 50 + (t - 0.5) * 2 * halfWidth + (r() - 0.5) * 4;
            const band     = (bMax - bMin) * (1 - distFrac * 0.3);
            const bottom   = bMin + r() * band;
            const size     = sMin + r() * (sMax - sMin);
            const rot      = (r() - 0.5) * rotRange;
            const isWhite  = r() > 0.5;

            // Starts invisible and tiny. runPetalPileLifecycle animates it into view.
            el.style.cssText = `width:${size}px;height:${size * 0.7}px;left:${left}%;bottom:${bottom}px;opacity:0;background:${isWhite ? "#fdf1f5" : "#f3a8c2"};transform:rotate(${rot}deg) scale(0.3);`;
            deco.appendChild(el);
            petals.push({ el, rot, layerIndex });
        }
    });
    return petals;
}

// Same build, hold, gust, and pause cycle as the autumn leaf pile, but the
// gust blows left instead of right, so the rightmost petals launch first.
async function runPetalPileLifecycle(deco, petals) {
    while (deco.isConnected) {
        petals.forEach(({ el, rot, layerIndex }) => {
            el._anim?.cancel();
            const revealAt = ((layerIndex + Math.random()) / SPRING_PILE_LAYERS.length) * SPRING_PILE_BUILD_MS;
            el._anim = el.animate(
                [
                    { opacity: 0, transform: `rotate(${rot}deg) scale(0.3)` },
                    { opacity: 1, transform: `rotate(${rot}deg) scale(1)` },
                ],
                { duration: 550, delay: revealAt, easing: "cubic-bezier(0.34,1.56,0.64,1)", fill: "forwards" }
            );
        });

        await sleep(SPRING_PILE_BUILD_MS + PILE_HOLD_MS);
        if (!deco.isConnected) return;

        const gustAnims = petals.map(({ el, rot }) => {
            const leftPct = parseFloat(el.style.left);
            const travel  = 120 + Math.random() * 60;
            const lift    = -(60 + Math.random() * 220);
            const spin    = (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 520);
            // (100 - leftPct) instead of autumn's leftPct, so the rightmost
            // petals launch first and the sweep reads as blowing leftward.
            const stagger = (100 - leftPct) * 6 + Math.random() * GUST_STAGGER_MS;

            el._anim?.cancel();
            el._anim = el.animate(
                [
                    { opacity: 1, transform: `rotate(${rot}deg) scale(1) translate(0px, 0px)`, offset: 0 },
                    { opacity: 1, transform: `rotate(${rot + spin * 0.6}deg) scale(0.92) translate(${-travel * 0.55}vw, ${lift * 0.5}px)`, offset: 0.55 },
                    { opacity: 0, transform: `rotate(${rot + spin}deg) scale(0.85) translate(${-travel}vw, ${lift}px)`, offset: 1 },
                ],
                { duration: GUST_DURATION_MS, delay: stagger, easing: "cubic-bezier(0.45,0,0.85,0.35)", fill: "forwards" }
            );
            return el._anim;
        });

        await Promise.all(gustAnims.map((a) => a.finished.catch(() => {})));
        if (!deco.isConnected) return;

        petals.forEach(({ el }) => { el._anim?.cancel(); el._anim = null; });
        await sleep(POST_GUST_PAUSE_MS);
    }
}

function injectSpringDecorations() {
    if (document.getElementById("mll-spring-deco")) return;

    const deco = document.createElement("div");
    deco.id = "mll-spring-deco";
    deco.setAttribute("aria-hidden", "true");

    buildSpringFarHill(deco);
    buildSpringGround(deco);
    buildSpringTreeLine(deco);
    const pilePetals = buildPetalPile(deco);

    // Falling petals, small CSS shapes spawning near the canopy line so they
    // read as shedding from the blossoms, same idea as the autumn leaves.
    for (let i = 0; i < 26; i++) {
        const wrap = document.createElement("div");
        wrap.className = "spring-deco spring-petal-wrap";

        const petal = document.createElement("div");
        petal.className = "spring-deco spring-petal";

        const size        = 6 + Math.random() * 8;
        const left        = Math.random() * 100;
        const spawnHeight = SPRING_TREE_CANOPY_BOTTOM + (Math.random() - 0.5) * 40;
        const fallDur      = 1.5 + Math.random() * 1.5;
        const fallDelay    = -(Math.random() * fallDur);
        const swayDur      = 2 + Math.random() * 2.5;
        const swayRange    = 20 + Math.random() * 50;
        const swayDir      = Math.random() > 0.5 ? 1 : -1;
        const startRot     = Math.random() * 360;
        const rotDelta      = (Math.random() > 0.5 ? 1 : -1) * (120 + Math.random() * 240);
        const isWhite       = Math.random() > 0.5;

        wrap.style.cssText  = `position:absolute;top:${window.innerHeight - spawnHeight}px;left:${left}%;`;
        petal.style.cssText = `width:${size}px;height:${size * 0.7}px;background:${isWhite ? "#fdf1f5" : "#f3a8c2"};`;

        wrap.appendChild(petal);
        deco.appendChild(wrap);

        // Sway on wrapper (horizontal drift)
        wrap.animate(
            [
                { transform: `translateX(${-swayRange / 2 * swayDir}px)` },
                { transform: `translateX(${swayRange / 2 * swayDir}px)` },
            ],
            { duration: swayDur * 1000, easing: "ease-in-out", iterations: Infinity, direction: "alternate" }
        );

        // Falls, rotates, and fades, same technique as the autumn falling leaves.
        petal.animate(
            [
                { transform: `translateY(-20px) rotate(${startRot}deg)`,                                    opacity: 0   },
                { transform: `translateY(0px)    rotate(${startRot + rotDelta * 0.05}deg)`,                  opacity: 0.9, offset: 0.08 },
                { transform: `translateY(${spawnHeight * 0.92}px) rotate(${startRot + rotDelta * 0.9}deg)`,  opacity: 0.8, offset: 0.88 },
                { transform: `translateY(${spawnHeight + 30}px)   rotate(${startRot + rotDelta}deg)`,        opacity: 0   },
            ],
            { duration: fallDur * 1000, delay: fallDelay * 1000, easing: "linear", iterations: Infinity, fill: "none" }
        );
    }

    // Butterflies fly a figure-8 via a real CSS motion path (offset-path +
    // offset-distance), not hand-sampled keyframes, which would move at
    // uneven speed around the loop instead of a smooth constant pace.
    for (let i = 0; i < 7; i++) {
        const img = document.createElement("img");
        img.className = "spring-deco spring-butterfly";
        img.src = SPRING_BUTTERFLIES[Math.floor(Math.random() * SPRING_BUTTERFLIES.length)];
        img.alt = "";
        img.draggable = false;

        const size     = 28 + Math.random() * 22;
        const baseLeft = Math.random() * 90;
        const baseTop  = 10 + Math.random() * 45;
        const rx       = 70 + Math.random() * 90;
        const ry       = rx * 0.5;
        const dur      = 9 + Math.random() * 6;
        const delay    = -(Math.random() * dur);

        // Two lobes meeting at the origin, each a pair of cubic beziers -
        // the classic construction for an infinity symbol.
        const path = `M0,0 C${rx * 0.5},${-ry} ${rx},${-ry} ${rx},0 C${rx},${ry} ${rx * 0.5},${ry} 0,0 `
                   + `C${-rx * 0.5},${-ry} ${-rx},${-ry} ${-rx},0 C${-rx},${ry} ${-rx * 0.5},${ry} 0,0 Z`;

        // offset-rotate stays 0deg (not "auto") so the symmetric, top-down
        // sprite stays upright instead of tilting to match the path.
        img.style.cssText = `position:absolute;width:${size}px;left:${baseLeft}%;top:${baseTop}%;offset-path:path('${path}');offset-rotate:0deg;`;
        deco.appendChild(img);

        img.animate(
            [{ offsetDistance: "0%" }, { offsetDistance: "100%" }],
            { duration: dur * 1000, delay: delay * 1000, easing: "linear", iterations: Infinity }
        );
    }

    document.body.appendChild(deco);
    // Started only after deco is attached, since the lifecycle loop's exit
    // condition is deco.isConnected.
    runPetalPileLifecycle(deco, pilePetals);
}

function removeSpringDecorations() {
    document.getElementById("mll-spring-deco")?.remove();
}

// ---- Common ----

function enforcePageTheme() {
    if (isPublicPage()) {
        document.documentElement.setAttribute("data-theme", "light");
        removeSummerDecorations();
        removeAutumnDecorations();
        removeWinterDecorations();
        removeSpringDecorations();
    } else {
        setThemeVisually(getTheme());
    }
}

function setThemeVisually(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "summer") {
        injectSummerDecorations();
        removeAutumnDecorations();
        removeWinterDecorations();
        removeSpringDecorations();
    } else if (theme === "autumn") {
        injectAutumnDecorations();
        removeSummerDecorations();
        removeWinterDecorations();
        removeSpringDecorations();
    } else if (theme === "winter") {
        injectWinterDecorations();
        removeSummerDecorations();
        removeAutumnDecorations();
        removeSpringDecorations();
    } else if (theme === "spring") {
        injectSpringDecorations();
        removeSummerDecorations();
        removeAutumnDecorations();
        removeWinterDecorations();
    } else {
        removeSummerDecorations();
        removeAutumnDecorations();
        removeSpringDecorations();
        removeWinterDecorations();
    }
}

export function getTheme() {
    const stored = localStorage.getItem("mll_theme") || "light";
    if (stored === "beach") {
        localStorage.setItem("mll_theme", "summer");
        return "summer";
    }
    return stored;
}

export function applyTheme(theme) {
    localStorage.setItem("mll_theme", theme);
    setThemeVisually(theme);
}

export function initTheme() {
    enforcePageTheme();
    window.addEventListener("route-change", enforcePageTheme);
}
