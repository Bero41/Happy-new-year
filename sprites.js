/**
 * ============================================================================
 *  PIXEL ART SPRITE RENDERER
 *  Handcrafted 8-bit / 16-bit sprites rendered with crisp nearest-neighbor grid.
 * ============================================================================
 */
(function () {
  function drawMatrix(ctx, matrix, palette, ox = 0, oy = 0, scale = 1) {
    for (let y = 0; y < matrix.length; y++) {
      const row = matrix[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === "." || ch === " ") continue;
        const color = palette[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect((ox + x) * scale, (oy + y) * scale, scale, scale);
      }
    }
  }

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  // ---------------------------------------------------------------------------
  // 1. CUTE PIXEL CAT ON A SOFT PINK-AND-GOLD CUSHION (36 x 34 logical pixels)
  // ---------------------------------------------------------------------------
  const CAT_PAL = {
    o: "#3B1522", // soft dark plum outline
    w: "#FFF4EB", // warm cream fur
    c: "#FFE0D1", // peach shadow fur
    f: "#F5B89E", // warm ginger/peach markings
    p: "#FF9EB5", // inner ear / nose pink
    b: "#FF6B8B", // rosy cheek / blush / cushion accent
    s: "#FFB6C1", // sakura cushion highlight
    r: "#C92A4C", // deep rose cushion shadow
    g: "#FFD700", // metallic gold
    y: "#FFF2B2", // bright gold sparkle
    d: "#B8860B", // gold shadow
    e: "#2A0F18", // cute dark eyes
    h: "#FFFFFF", // eye highlight
  };

  const CUSHION_BASE = [
    "....dggggggggggggggggggggggggggd....",
    "...gssssssssssssssssssssssssssssg...",
    "..gsssbbbbssssssssssssssssbbbbsssg..",
    "..gssbssssbbbbbbbbbbbbbbbbssssbssg..",
    ".dgsbssssssbbbbbbbbbbbbbbssssssbsgd.",
    ".ggrbssssssssssssssssssssssssssbrgg.",
    ".dgrrbbbbbbbbbbbbbbbbbbbbbbbbbbgrgd.",
    "..ggdrrrrgggggggggggggggggggrrrrdg..",
    "...ggdggggdrrrrrrrrrrrrrrrdggggdg...",
    "..gyd...dddddddddddddddddddd...dyg..",
  ];

  const CAT_BODY_IDLE = [
    "....................................",
    "....................................",
    ".........ooo...........ooo..........",
    "........owpwo.........owpwo.........",
    "........owpwooooooooooowpwo.........",
    ".......owwffwwwwwwwwwwwwffwo........",
    ".......owwwwwfwwwwwwfwwwwwwwo.......",
    ".......owwwwwwwwwwwwwwwwwwwwo.......",
    "......owwwwwwwwwwwwwwwwwwwwwwo......",
    "......owwwwehwowwwwwwowehwwwwo......",
    "......owwwweewowwwwwwoeewwwwwo......",
    "......owwbbwwwwwwpwwwwwwwbbwwo......",
    "......owwwwwwwwwowowwwwwwwwwwo......",
    ".......owwwwwwwwwwwwwwwwwwwwo..oo...",
    "........oowwwwwwwrrwwwwwwwoo..owwo..",
    ".......owwwwwwgggygggwwwwwwwo.oowwo.",
    "......owwwwwwwggdgdggwwwwwwwo..owwo.",
    ".....owwwwwwwwwwgggwwwwwwwwwwo.owwo.",
    ".....owwwcwwwwwwwwwwwwwwwcwwwo.owwo.",
    ".....owwwcwwwwwwwwwwwwwwwcwwwowwwo..",
    ".....owwwcwwwwwwwwwwwwwwwcwwwwwwo...",
    "......owwcccwwwwwwwwwwwcccwwwwwo....",
    "......oowwwwoowwwwwwwowwwwwwwwo.....",
    ".......owwwwo.owwwwo..owwwwwwo......",
    "........oooo...oooo....oooooo.......",
  ];

  function createCatFrame(mode) {
    // Copy body matrix rows so we can tweak eyes/tail/breathing cleanly
    const rows = CAT_BODY_IDLE.map((r) => r.split(""));

    if (mode === "blink") {
      // Closed cozy sleeping/blinking eyes
      rows[9] = "......owwwwwwwwwwwwwwwwwwwwwwo......".split("");
      rows[10] = "......owwwwoooowwwwwoooowwwwwo......".split("");
    } else if (mode === "happy") {
      // Happy squint ^ ^ eyes + extra rosy cheeks
      rows[9] = "......owwwwwowwwwwwwwwwowwwwwo......".split("");
      rows[10] = "......owwwwowowwwwwwwwowowwwwo......".split("");
      rows[11] = "......owwbbbwwwwwpwwwwwwbbbwwo......".split("");
      // Raised tail wiggle
      rows[12] = "......owwwwwwwwwowowwwwwwwwwwo..oo..".split("");
      rows[13] = ".......owwwwwwwwwwwwwwwwwwwwo..owwo.".split("");
      rows[14] = "........oowwwwwwwrrwwwwwwwoo..owwo..".split("");
    } else if (mode === "sparkle") {
      // Sparkling star eyes!
      rows[9] = "......owwwweywwewwwwweyyewwwwo......".split("");
      rows[10] = "......owwwweygeewwwweegyewwwwo......".split("");
      rows[11] = "......owwbbbwwwwwpwwwwwwbbbwwo......".split("");
      rows[12] = "......owwwwwwwwwowowwwwwwwwwwo..oo..".split("");
      rows[13] = ".......owwwwwwwwwwwwwwwwwwwwo..owwo.".split("");
      rows[14] = "........oowwwwwwwrrwwwwwwwoo..owwo..".split("");
    } else if (mode === "tailUp") {
      // Subtle tail sway frame
      rows[12] = "......owwwwwwwwwowowwwwwwwwwwo...oo.".split("");
      rows[13] = ".......owwwwwwwwwwwwwwwwwwwwo...owwo".split("");
      rows[14] = "........oowwwwwwwrrwwwwwwwoo...owwo.".split("");
      rows[15] = ".......owwwwwwgggygggwwwwwwwo.owwo..".split("");
      rows[16] = "......owwwwwwwggdgdggwwwwwwwo.owwo..".split("");
      rows[17] = ".....owwwwwwwwwwgggwwwwwwwwwwoowwo..".split("");
    }

    return rows.map((r) => r.join(""));
  }

  const CAT_FRAMES = {
    idle: createCatFrame("idle"),
    blink: createCatFrame("blink"),
    tailUp: createCatFrame("tailUp"),
    happy: createCatFrame("happy"),
    sparkle: createCatFrame("sparkle"),
  };

  function drawCatScene(ctx, state) {
    // Logical resolution: 36 x 34
    const W = 36;
    const H = 34;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    // Soft cushion shadow underneath
    ctx.fillStyle = "rgba(18, 4, 10, 0.42)";
    ctx.fillRect(3, 32, 30, 2);

    // Draw cushion
    drawMatrix(ctx, CUSHION_BASE, CAT_PAL, 0, 23, 1);

    // Little gold twinkle on cushion tassels during sparkle/happy
    if (state.frame === "sparkle" || state.frame === "happy") {
      ctx.fillStyle = "#FFF2B2";
      ctx.fillRect(2, 31, 1, 1);
      ctx.fillRect(33, 31, 1, 1);
    }

    // Cat vertical offset (breathing + happy jump)
    const breatheY = state.breathe ? 1 : 0;
    const jumpY = Math.round(state.jumpOffset || 0);
    const catMatrix = CAT_FRAMES[state.frame] || CAT_FRAMES.idle;
    drawMatrix(ctx, catMatrix, CAT_PAL, 0, 1 + breatheY + jumpY, 1);

    // Cute tiny golden collar bell shine
    ctx.fillStyle = "#FFF2B2";
    ctx.fillRect(16, 17 + breatheY + jumpY, 1, 1);
  }

  // ---------------------------------------------------------------------------
  // 2. HELLO KITTY PIXEL CAMEO (24 x 24 logical pixels)
  //    With ruby-red & gold bow + holding a glowing heart / mini lantern!
  // ---------------------------------------------------------------------------
  const HK_PAL = {
    o: "#2D111C", // soft dark outline
    w: "#FFFFFF", // pure white fur
    c: "#FFEAF0", // soft pink-white shadow
    r: "#D92332", // festive ruby red bow & dress
    k: "#9E1625", // deeper red shadow
    p: "#FF6B8B", // rosy blush / ribbon highlight
    g: "#FFD700", // metallic gold bow center & lantern cap
    y: "#FFF2B2", // glowing lantern core
    e: "#231018", // cute dot eyes
    n: "#F4C430", // iconic yellow oval nose
  };

  const HK_BASE = [
    "........................",
    "...ooo............ooo...",
    "..owwwo...oooo...owrro..",
    "..owwwwoowwwwwwoorrgro..",
    ".owwwwwwwwwwwwworggyrro.",
    ".owwwwwwwwwwwwworrrkrro.",
    ".owwwwwwwwwwwwwwoorrrro.",
    "owwwwwwwwwwwwwwwwwoooo..",
    "owwwwewwwwwwwwwewwwwwo..",
    "owwwwewwwwnnwwwewwwwwo..",
    "owwwpwwwwwwwwwwwwpwwwo..",
    ".owwwwwwwwwwwwwwwwwwo...",
    "oowwwwwwwwwwwwwwwwwwoo..",
    ".owwcoooooooooooocwwo...",
    "....oowwrrrrrrwwwoo.....",
    "...owwrrrrrrrrrrrwo.gg..",
    "...owwrrppwwpprrrwo.ryr.",
    "...owwwrrrrrrrrrwworryyr",
    "....ooowrrkkrrrwo.orryyr",
    "......owrrkkrrwo...ryr..",
    "......owwwoowwwo....gg..",
    "......oooo..oooo....g...",
    "........................",
    "........................",
  ];

  function drawHelloKitty(ctx, frameIdx) {
    ctx.clearRect(0, 0, 24, 24);
    ctx.imageSmoothingEnabled = false;
    const bob = frameIdx % 2 === 0 ? 0 : 1;
    drawMatrix(ctx, HK_BASE, HK_PAL, 0, bob, 1);

    // Subtle whiskers on left side (keeps silhouette iconic & clean)
    ctx.fillStyle = "#2D111C";
    ctx.fillRect(0, 8 + bob, 2, 1);
    ctx.fillRect(0, 10 + bob, 2, 1);

    // Glowing mini New Year lantern sparkle
    if (frameIdx % 2 === 0) {
      ctx.fillStyle = "#FFF2B2";
      ctx.fillRect(20, 14 + bob, 1, 1);
      ctx.fillRect(22, 16 + bob, 1, 1);
    } else {
      ctx.fillStyle = "#FFD700";
      ctx.fillRect(21, 15 + bob, 1, 1);
    }
  }

  // ---------------------------------------------------------------------------
  // 3. SPIDER-MAN UPSIDE-DOWN PIXEL CAMEO (24 x 28 logical pixels)
  //    Hanging by a thin pixel web with gentle sway and a cute waving hand!
  // ---------------------------------------------------------------------------
  const SPIDEY_PAL = {
    o: "#1C0B16", // dark pixel outline
    r: "#D92332", // Spider-Man ruby red
    d: "#9E1625", // red shading
    b: "#1F3B73", // classic deep blue suit
    n: "#122449", // dark blue shadow
    w: "#FFFFFF", // crisp white eyes & web
    s: "#FFDCE3", // subtle web highlight
    k: "#2B1019", // webbing lines
  };

  const SPIDEY_WAVE_A = [
    "...........w............",
    "...........w............",
    "...........w............",
    "...........w............",
    "...........w............",
    "..........ooo...........",
    ".........obrbo..........",
    "........obrkrbo.........",
    "........obrrbo..........",
    "........obbbbbo.........",
    ".......obbrrrbbbo..oo...",
    "......obbbrkrbbbboorro..",
    ".....obbbbrrrbbbborrro..",
    ".....orrbbbrbbbbo.o.....",
    "....orro.orrrro.........",
    "....oro.orkrrkro........",
    ".....o..owwoowwo........",
    "........owwoowwo........",
    "........orrkkrro........",
    "........orrkkrro........",
    ".........orddro.........",
    "..........oooo..........",
    "........................",
    "........................",
  ];

  const SPIDEY_WAVE_B = [
    "...........w............",
    "...........w............",
    "...........w............",
    "...........w............",
    "...........w............",
    "..........ooo...........",
    ".........obrbo..........",
    "........obrkrbo.........",
    "........obrrbo..........",
    "........obbbbbo.........",
    ".......obbrrrbbbo...oo..",
    "......obbbrkrbbbbo.orro.",
    ".....obbbbrrrbbbboorro..",
    ".....orrbbbrbbbbo..o....",
    "....orro.orrrro.........",
    "....oro.orkrrkro........",
    ".....o..owwoowwo........",
    "........owwoowwo........",
    "........orrkkrro........",
    "........orrkkrro........",
    ".........orddro.........",
    "..........oooo..........",
    "........................",
    "........................",
  ];

  function drawSpiderMan(ctx, frameIdx) {
    ctx.clearRect(0, 0, 24, 24);
    ctx.imageSmoothingEnabled = false;
    drawMatrix(ctx, frameIdx % 2 === 0 ? SPIDEY_WAVE_A : SPIDEY_WAVE_B, SPIDEY_PAL, 0, 0, 1);

    // Extra cute tiny web-heart sparkle near the waving hand
    if (frameIdx % 2 === 1) {
      ctx.fillStyle = "#FFB6C1";
      ctx.fillRect(21, 9, 1, 1);
      ctx.fillRect(23, 9, 1, 1);
      ctx.fillRect(22, 10, 1, 1);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. CUTE PIXEL COUPLE PORTRAIT (52 x 44 logical pixels)
  //    Boyfriend (left): short hair, long-sleeve white button-up shirt, cream dress trousers.
  //    Girlfriend (right): long brown hair, purple corset top, white skirt.
  // ---------------------------------------------------------------------------
  const COUPLE_PAL = {
    o: "#2A0F1A", // outline
    // Hair
    h: "#241520", // boyfriend short dark hair
    H: "#3E2636", // boyfriend hair highlight
    m: "#6B3E26", // girlfriend long brown hair
    M: "#9A6242", // girlfriend brown hair highlight
    // Skin
    s: "#FFDCC8", // warm light skin
    S: "#F2BDA3", // soft skin shadow
    c: "#FF7B9C", // cute rosy blush cheeks
    e: "#231018", // eyes
    // Boyfriend outfit (long-sleeve white button-up shirt + cream dress trousers)
    w: "#FFFFFF", // crisp white shirt
    W: "#E8E2DC", // shirt fold shadow / white skirt shading
    n: "#CBB59F", // subtle shirt button / collar detail
    t: "#F3E5C8", // cream dress trousers
    T: "#D8C39E", // cream trouser shadow
    // Girlfriend outfit (purple corset top + white skirt)
    u: "#9D4EDD", // royal purple corset top
    U: "#7B2CBF", // deeper purple corset shading
    l: "#E0AAFF", // light lavender corset lacing/highlight
    // Gold & festive details
    g: "#FFD700", // metallic gold hoa mai hairpin & buttons
    y: "#FFF2B2", // bright sparkle
    // Portrait background
    z: "#3D1323",
    Z: "#2A0C18",
  };

  const BOY_SPRITE = [
    ".....oooooo.....",
    "...ooHHHHHHoo...",
    "..oHhhhhhhhhho..",
    "..ohhhhhhhhhho..",
    ".ohhhsssssshhho.",
    ".ohhssssssssHho.",
    "..ossessssessho.",
    "..ossessssessho.",
    "..oscsssssscsso.",
    "...osssSSsssso..",
    "....oossSSsoo...",
    "...owwosssswo...",
    "..owwwwowwwwwo..",
    ".oswwwwnwwwwwso.",
    ".oswwwwnwwwwwso.",
    ".oswwWWnWWwwwso.",
    ".osowwwnwwwwoso.",
    "...oTTTTTTTTTo..",
    "...ottttttttto..",
    "...ottt..ottto..",
    "...oooo..ooooo..",
  ];

  const GIRL_SPRITE = [
    ".....oooooo.....",
    "...ooMMmmMMoo...",
    "..oMmmgggmMMmo..",
    "..ommmgygmmmmo..",
    ".ommmmssssmmmmo.",
    ".ommssssssssMmo.",
    ".omssessssessmo.",
    ".omssessssessmo.",
    ".omsscssssscsmm.",
    ".omosssSSsssomm.",
    ".ommmoosSSsoomm.",
    ".om.ossuusss.mm.",
    ".mm.ouuulUUu.mm.",
    ".mmosuuulUUusmm.",
    ".mm.oUUulUUu.mm.",
    ".mm.owwwwwwwo...",
    "...owwWWWWwwwo..",
    "..owwwwwwwwwwwo.",
    "...owwWwwWwwwo..",
    "....oss..sso....",
    "....ooo..ooo....",
  ];

  function drawMiniLantern(ctx, x, y, glow) {
    ctx.fillStyle = "#FFD700";
    ctx.fillRect(x + 1, y, 2, 1);
    ctx.fillStyle = "#2A0F1A";
    ctx.fillRect(x, y + 1, 4, 4);
    ctx.fillStyle = "#D92332";
    ctx.fillRect(x + 1, y + 1, 2, 4);
    ctx.fillStyle = glow ? "#FFF2B2" : "#FF6B8B";
    ctx.fillRect(x + 1, y + 2, 2, 2);
    ctx.fillStyle = "#FFD700";
    ctx.fillRect(x + 1, y + 5, 2, 1);
    ctx.fillRect(x + 1, y + 6, 1, 2);
  }

  function drawCouplePortrait(ctx, frameIdx) {
    const W = 52;
    const H = 44;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    // Twilight velvet-rose gradient backdrop
    for (let y = 0; y < H; y++) {
      const ratio = y / H;
      if (ratio < 0.35) ctx.fillStyle = "#230A15";
      else if (ratio < 0.72) ctx.fillStyle = "#3A1121";
      else ctx.fillStyle = "#521A2E";
      ctx.fillRect(0, y, W, 1);
    }

    // Soft pixel moon glow top center
    ctx.fillStyle = "rgba(255, 215, 0, 0.14)";
    ctx.fillRect(20, 4, 12, 12);
    ctx.fillStyle = "rgba(255, 242, 178, 0.18)";
    ctx.fillRect(22, 6, 8, 8);

    // Subtle twinkling stars
    const stars = [
      [10, 6], [16, 12], [35, 7], [40, 14], [26, 4], [12, 20], [39, 22],
    ];
    stars.forEach(([sx, sy], i) => {
      const bright = (frameIdx + i) % 2 === 0;
      ctx.fillStyle = bright ? "#FFF2B2" : "#FFD700";
      ctx.fillRect(sx, sy, 1, 1);
      if (bright && i % 2 === 0) {
        ctx.fillStyle = "rgba(255, 242, 178, 0.45)";
        ctx.fillRect(sx - 1, sy, 1, 1);
        ctx.fillRect(sx + 1, sy, 1, 1);
      }
    });

    // Hanging festive mini lanterns in both upper corners
    drawMiniLantern(ctx, 3, 2, frameIdx % 2 === 0);
    drawMiniLantern(ctx, 45, 2, frameIdx % 2 === 1);

    // Drifting tiny golden hoa mai petals
    const petalPos = [
      [7, (14 + frameIdx) % 34],
      [44, (19 + frameIdx) % 34],
      [25, (11 + (frameIdx % 2))],
    ];
    petalPos.forEach(([px, py]) => {
      ctx.fillStyle = "#FFD700";
      ctx.fillRect(px, py, 2, 1);
      ctx.fillStyle = "#FFF2B2";
      ctx.fillRect(px, py, 1, 1);
    });

    // Ground carpet / glowing warm floor strip
    ctx.fillStyle = "#6B1F36";
    ctx.fillRect(0, 38, W, 6);
    ctx.fillStyle = "#FFD700";
    ctx.fillRect(0, 38, W, 1);
    ctx.fillStyle = "#FFB6C1";
    ctx.fillRect(10, 40, 32, 1);

    // Couple gentle breathing bob
    const bob = frameIdx % 2 === 0 ? 0 : 1;

    // Boy on the left, Girl on the right, standing closely together
    drawMatrix(ctx, BOY_SPRITE, COUPLE_PAL, 11, 18 + bob, 1);
    drawMatrix(ctx, GIRL_SPRITE, COUPLE_PAL, 25, 18 + bob, 1);

    // Little glowing pixel heart floating right between them
    const hy = 11 - (frameIdx % 2);
    const hx = 23;
    ctx.fillStyle = "#FF6B8B";
    ctx.fillRect(hx + 1, hy, 1, 1);
    ctx.fillRect(hx + 3, hy, 1, 1);
    ctx.fillRect(hx, hy + 1, 5, 2);
    ctx.fillRect(hx + 1, hy + 3, 3, 1);
    ctx.fillRect(hx + 2, hy + 4, 1, 1);
    // Heart highlight
    ctx.fillStyle = "#FFF2B2";
    ctx.fillRect(hx + 1, hy + 1, 1, 1);

    // Cute soft pink hands touch dot in the center
    ctx.fillStyle = "#FFDCC8";
    ctx.fillRect(25, 32 + bob, 2, 2);
  }

  // ---------------------------------------------------------------------------
  // 5. MINI-GAME PIXEL SPRITES (Meow Meow Road-Crossing)
  // ---------------------------------------------------------------------------
  function drawTreasureChest(ctx, x, y, scale, isOpen, glowTick) {
    const px = (dx, dy, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x + dx * scale), Math.round(y + dy * scale), w * scale, h * scale);
    };

    // Soft golden aura behind chest
    const auraAlpha = 0.24 + (Math.sin(glowTick * 0.14) * 0.5 + 0.5) * 0.2;
    ctx.save();
    ctx.globalAlpha = auraAlpha;
    ctx.fillStyle = "#FFD700";
    ctx.fillRect(Math.round(x - 2 * scale), Math.round(y - 2 * scale), 18 * scale, 14 * scale);
    ctx.restore();

    if (isOpen) {
      // Open lid tilted up + glowing treasure inside
      px(1, 0, 12, 1, "#2A0F1A");
      px(0, 1, 14, 3, "#B8860B");
      px(1, 1, 12, 2, "#D92332");
      px(1, 1, 12, 1, "#FFD700");
      // Radiant gold interior
      px(1, 4, 12, 3, "#FFF2B2");
      px(2, 4, 10, 2, "#FFD700");
      // Sparkling gems peeking out
      px(3, 5, 2, 1, "#FF6B8B");
      px(9, 5, 2, 1, "#38F9D7");
      // Lower wooden chest body
      px(0, 6, 14, 6, "#2A0F1A");
      px(1, 6, 12, 5, "#8F1833");
      px(1, 7, 12, 1, "#FFD700");
      px(6, 7, 2, 3, "#FFF2B2");
      px(1, 10, 12, 1, "#B8860B");
    } else {
      // Closed glowing chest
      px(1, 1, 12, 1, "#2A0F1A");
      px(0, 2, 14, 10, "#2A0F1A");
      // Lid
      px(1, 2, 12, 4, "#C92A4C");
      px(1, 2, 12, 1, "#FFD700");
      px(1, 5, 12, 1, "#FFD700");
      // Body
      px(1, 6, 12, 5, "#8F1833");
      px(1, 10, 12, 1, "#FFD700");
      // Gold corner bands
      px(2, 2, 1, 9, "#FFD700");
      px(11, 2, 1, 9, "#FFD700");
      // Center lock clasp
      px(5, 5, 4, 4, "#2A0F1A");
      px(6, 5, 2, 3, "#FFF2B2");
      px(6, 7, 2, 1, "#B8860B");
    }
  }

  function drawRoadCat(ctx, x, y, scale, bob) {
    const o = "#2A0F1A";
    const w = "#FFF4EB";
    const p = "#FF9EB5";
    const g = "#FFD700";
    const e = "#231018";
    const by = y + (bob ? -scale : 0);
    const px = (dx, dy, cw, ch, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x + dx * scale), Math.round(by + dy * scale), cw * scale, ch * scale);
    };
    // Shadow
    ctx.fillStyle = "rgba(18, 4, 10, 0.35)";
    ctx.fillRect(Math.round(x + 2 * scale), Math.round(y + 11 * scale), 10 * scale, 2 * scale);
    // Ears
    px(2, 0, 2, 2, o);
    px(10, 0, 2, 2, o);
    px(3, 1, 1, 1, p);
    px(10, 1, 1, 1, p);
    // Head
    px(1, 2, 12, 6, o);
    px(2, 2, 10, 5, w);
    // Eyes & cheeks
    px(4, 4, 1, 2, e);
    px(9, 4, 1, 2, e);
    px(3, 6, 1, 1, p);
    px(10, 6, 1, 1, p);
    // Body + tiny gold collar
    px(2, 7, 10, 4, o);
    px(3, 7, 8, 3, w);
    px(4, 7, 6, 1, g);
    // Paws
    px(3, 10, 2, 2, w);
    px(9, 10, 2, 2, w);
  }

  function drawRoadObstacle(ctx, obs) {
    const x = Math.round(obs.x);
    const y = Math.round(obs.y);
    const w = Math.round(obs.w);
    const h = Math.round(obs.h);

    if (obs.type === "car") {
      // Cute ruby-red retro pixel car
      ctx.fillStyle = "#2A0F1A";
      ctx.fillRect(x, y + 3, w, h - 5);
      ctx.fillStyle = "#D92332";
      ctx.fillRect(x + 2, y + 4, w - 4, h - 8);
      ctx.fillStyle = "#FF6B8B";
      ctx.fillRect(x + 4, y + 5, w - 8, 3);
      // Windshield
      ctx.fillStyle = "#FFF2B2";
      ctx.fillRect(x + 8, y + 6, w - 16, h - 14);
      // Wheels
      ctx.fillStyle = "#1A070F";
      ctx.fillRect(x + 4, y + h - 4, 6, 4);
      ctx.fillRect(x + w - 10, y + h - 4, 6, 4);
      // Headlight
      ctx.fillStyle = "#FFD700";
      const hx = obs.vx > 0 ? x + w - 4 : x + 2;
      ctx.fillRect(hx, y + 8, 2, 5);
    } else if (obs.type === "scooter") {
      // Cute pink-and-gold scooter
      ctx.fillStyle = "#2A0F1A";
      ctx.fillRect(x + 2, y + 6, w - 4, h - 10);
      ctx.fillStyle = "#FF6B8B";
      ctx.fillRect(x + 3, y + 7, w - 6, h - 12);
      ctx.fillStyle = "#FFD700";
      const frontX = obs.vx > 0 ? x + w - 8 : x + 3;
      ctx.fillRect(frontX, y + 3, 5, 7);
      // Wheels
      ctx.fillStyle = "#1A070F";
      ctx.fillRect(x + 4, y + h - 5, 5, 5);
      ctx.fillRect(x + w - 9, y + h - 5, 5, 5);
    } else {
      // Festive lucky red envelope (lì xì)
      ctx.fillStyle = "#2A0F1A";
      ctx.fillRect(x, y + 2, w, h - 4);
      ctx.fillStyle = "#D92332";
      ctx.fillRect(x + 2, y + 4, w - 4, h - 8);
      // Gold flap & emblem
      ctx.fillStyle = "#FFD700";
      ctx.fillRect(x + 2, y + 4, w - 4, 4);
      ctx.fillRect(Math.round(x + w / 2 - 3), Math.round(y + h / 2 - 2), 6, 6);
      ctx.fillStyle = "#FFF2B2";
      ctx.fillRect(Math.round(x + w / 2 - 1), Math.round(y + h / 2), 2, 2);
    }
  }

  window.PixelSprites = {
    drawMatrix,
    makeCanvas,
    drawCatScene,
    drawHelloKitty,
    drawSpiderMan,
    drawCouplePortrait,
    drawTreasureChest,
    drawRoadCat,
    drawRoadObstacle,
  };
})();
