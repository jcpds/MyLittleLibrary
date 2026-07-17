// theme.js
// Manages the app's light/dark/summer theme.
// Landing, login, and signup pages always render in light mode regardless of saved preference.

import beachBallImg from "../assets/beach-ball.png";
import beachUmbrellaImg from "../assets/beach-umbrella.png";
import beachChairImg from "../assets/beach-chair.png";

import leafOliveCluster from "../assets/leaf-olive-cluster.png";
import leafMapleGold    from "../assets/leaf-maple-gold.png";
import leafRedStar      from "../assets/leaf-red-star.png";
import leafOakOrange    from "../assets/leaf-oak-orange.png";
import leafMapleRed     from "../assets/leaf-maple-red.png";
import leafBranch       from "../assets/leaf-branch.png";
import leafMapleBurnt   from "../assets/leaf-maple-burnt.png";
import leafMapleAmber   from "../assets/leaf-maple-amber.png";
import leafRoundYellow  from "../assets/leaf-round-yellow.png";

const AUTUMN_LEAVES = [
    leafOliveCluster, leafMapleGold, leafRedStar,
    leafOakOrange, leafMapleRed, leafBranch,
    leafMapleBurnt, leafMapleAmber, leafRoundYellow,
];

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

      <!-- Wave renders SECOND (z-index 2) — covers the lower half of the balls
           The SVG is 2880px wide (2× the viewport) with the pattern repeated twice
           so translateX(-50%) creates a seamless infinite scroll -->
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

      <!-- Everything below renders at z-index 3 — in front of the wave on the sand -->

      <!-- Spinning sun — top right, below hamburger -->
      <svg class="summer-deco summer-sun" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="46" fill="#FFD54F" opacity="0.2"/>
        <g stroke="#FFB300" stroke-width="9" stroke-linecap="round">
          <line x1="50" y1="6"  x2="50" y2="22"/>
          <line x1="50" y1="78" x2="50" y2="94"/>
          <line x1="6"  y1="50" x2="22" y2="50"/>
          <line x1="78" y1="50" x2="94" y2="50"/>
          <line x1="19" y1="19" x2="30" y2="30"/>
          <line x1="70" y1="70" x2="81" y2="81"/>
          <line x1="81" y1="19" x2="70" y2="30"/>
          <line x1="19" y1="81" x2="30" y2="70"/>
        </g>
        <circle cx="50" cy="50" r="28" fill="#FFB300"/>
        <circle cx="50" cy="50" r="24" fill="#FFD740"/>
        <ellipse cx="42" cy="41" rx="7" ry="4.5" fill="white" opacity="0.45" transform="rotate(-35 42 41)"/>
      </svg>

      <!-- Umbrella — bottom left, on the sand -->
      <img class="summer-deco summer-umbrella" src="${beachUmbrellaImg}" alt="" draggable="false" />

      <!-- Chair — next to the umbrella -->
      <img class="summer-deco summer-chair" src="${beachChairImg}" alt="" draggable="false" />
    `;

    document.body.appendChild(deco);
}

function removeSummerDecorations() {
    document.getElementById("mll-summer-deco")?.remove();
}

// ---- Autumn decorations ----

// Seeded RNG so the pile's leaf sizes, positions, and rotations are identical
// every time the pile rebuilds. Only the reveal timing and gust motion below
// use Math.random, so each cycle still feels a little different.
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

// Leaf pile: 4 layers, deterministic, tapered into a mound silhouette whose base
// spans the full width of the page (halfWidthPct 50 = left edge to right edge).
// [count, sizeMin, sizeMax, bottomMin, bottomMax, rotRange, halfWidthPct]
const PILE_LAYERS = [
    [95, 46, 92,  -12,  60, 150, 50],
    [72, 40, 80,   38, 165, 155, 40],
    [52, 34, 66,  130, 265, 160, 30],
    [32, 26, 50,  225, 360, 170, 20],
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

            // t walks 0 to 1 across the layer, left to right. Height is randomized
            // across the layer's whole bMin-bMax band at every x position instead of
            // following one curve, so leaves actually fill the pile's interior (and
            // the ground under the center) rather than tracing a thin arc that leaves
            // gaps between layers. distFrac only applies a mild taper to the band
            // near each layer's own left/right edges, so it blends into the layer
            // below instead of ending in a hard wall.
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

// Repeats forever while the deco root stays mounted. Each pass: leaves pop into
// the pile over PILE_BUILD_MS (base layers reveal first since layerIndex feeds
// the reveal delay), hold once full, get swept off by a gust, then pause on bare
// ground before rebuilding. deco.isConnected is checked after every await so the
// loop stops cleanly once removeAutumnDecorations() takes the root out of the DOM.
async function runPileLifecycle(deco, leaves) {
    while (deco.isConnected) {
        // Build phase. el._anim tracks each leaf's active animation so it can be
        // cancelled before a new one starts. Without that, the gust animation
        // later would stack on top of this reveal animation instead of replacing it.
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
        // Leaves further right on the pile get picked up slightly later so the
        // wind reads as sweeping across the pile instead of every leaf launching
        // at once.
        const gustAnims = leaves.map(({ el, rot }) => {
            const leftPct = parseFloat(el.style.left);
            const travel  = 120 + Math.random() * 60;
            const lift    = -(60 + Math.random() * 220);
            const spin    = (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 520);
            // leftPct now spans the full 0-100 width of the pile and is the dominant
            // term here, so launch times form a clean left-to-right sweep across the
            // whole page. The random term just keeps it from looking mechanical.
            const stagger = leftPct * 6 + Math.random() * GUST_STAGGER_MS;

            el._anim?.cancel();
            el._anim = el.animate(
                [
                    { opacity: 1, transform: `rotate(${rot}deg) scale(1) translate(0px, 0px)`, offset: 0 },
                    // Leaf stays fully visible while still airborne over the pile and only
                    // starts fading once it's well on its way off screen, so it reads as
                    // blown away rather than dissolving in place.
                    { opacity: 1, transform: `rotate(${rot + spin * 0.6}deg) scale(0.92) translate(${travel * 0.55}vw, ${lift * 0.5}px)`, offset: 0.55 },
                    { opacity: 0, transform: `rotate(${rot + spin}deg) scale(0.85) translate(${travel}vw, ${lift}px)`, offset: 1 },
                ],
                { duration: GUST_DURATION_MS, delay: stagger, easing: "cubic-bezier(0.45,0,0.85,0.35)", fill: "forwards" }
            );
            return el._anim;
        });

        await Promise.all(gustAnims.map((a) => a.finished.catch(() => {})));
        if (!deco.isConnected) return;

        // Cancelling with no new animation queued drops each leaf back to the
        // underlying inline style set in buildPileLeaves, which is the hidden,
        // tiny baseline. That's what makes the pile empty again for the next pass.
        leaves.forEach(({ el }) => { el._anim?.cancel(); el._anim = null; });
        await sleep(POST_GUST_PAUSE_MS);
    }
}

function injectAutumnDecorations() {
    if (document.getElementById("mll-autumn-deco")) return;

    const deco = document.createElement("div");
    deco.id = "mll-autumn-deco";
    deco.setAttribute("aria-hidden", "true");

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

        const size       = 28 + Math.random() * 50;
        const left       = Math.random() * 95;
        const fallDur    = 7 + Math.random() * 9;
        const fallDelay  = -(Math.random() * fallDur);
        const swayDur    = 2.2 + Math.random() * 2.5;
        const swayRange  = 25 + Math.random() * 65;
        const swayDir    = Math.random() > 0.5 ? 1 : -1;
        const startRot   = Math.random() * 360;
        const rotDelta   = (Math.random() > 0.5 ? 1 : -1) * (100 + Math.random() * 260);

        // Web Animations API handles the random values cleanly
        wrap.style.cssText = `position:absolute;top:0;left:${left}%;`;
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

        // Fall + rotate + fade on the img
        img.animate(
            [
                { transform: `translateY(-80px) rotate(${startRot}deg)`,                         opacity: 0   },
                { transform: `translateY(-60px) rotate(${startRot + rotDelta * 0.05}deg)`,       opacity: 0.9, offset: 0.08 },
                { transform: `translateY(90vh)  rotate(${startRot + rotDelta * 0.9}deg)`,        opacity: 0.8, offset: 0.88 },
                { transform: `translateY(108vh) rotate(${startRot + rotDelta}deg)`,              opacity: 0   },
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

// ---- Common ----

function enforcePageTheme() {
    if (isPublicPage()) {
        document.documentElement.setAttribute("data-theme", "light");
        removeSummerDecorations();
        removeAutumnDecorations();
    } else {
        setThemeVisually(getTheme());
    }
}

function setThemeVisually(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "summer") {
        injectSummerDecorations();
        removeAutumnDecorations();
    } else if (theme === "autumn") {
        injectAutumnDecorations();
        removeSummerDecorations();
    } else {
        removeSummerDecorations();
        removeAutumnDecorations();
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
