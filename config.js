/**
 * ============================================================================
 *  HAPPY NEW YEAR 2027 - CONFIGURATION
 *  Edit values here to easily customize text, colors, portrait photo, and feel.
 * ============================================================================
 */
window.APP_CONFIG = {
  // Couple portrait image URL or relative path (e.g., "./couple.jpg").
  // Leave empty ("") to display the built-in animated pixel-art couple sprite.
  couplePortraitUrl: "",

  // Optional label / caption shown right under the couple portrait
  coupleCaption: "Bé Bông Mai & Anh ♥ 7 tháng+",

  // All displayed titles and button labels
  titles: {
    pageTitle: "Happy New Year 2027 ✨ Bé Bông Mai",
    petPrompt: "Vuốt ve bé mèo đi nào...",
    petHint: "Chạm, nhấn hoặc vuốt qua bé mèo",
    cardHeading: "HAPPY NEW YEAR",
    cardYear: "2027",
    cardSubBadge: "CHÚC MỪNG NĂM MỚI",
    fireworksBtn: "Bắn thêm pháo hoa",
    resetBtn: "Vuốt mèo lại",
    soundOnLabel: "SFX",
    soundOffLabel: "MUTE",
    tapToSkipHint: "Chạm vào hộp thoại để hiện hết lời chúc ✨",
  },

  // Exact verbatim New Year wish message
  wishMessage:
    "Em iu oi, anh cảm ơn em vì trong suốt 7 tháng qua đã luôn ở bên anh. Dù cho anh có hơi ấy ấy, nhiều cái chưa được tốt nhưng mà em vẫn kiên nhẫn và ở bên anh. Anh biết ơn điều đó lúm. Sang năm mới mong là hai đứa mình vẫn sẽ bên nhau, hỗ trợ nhau, cùng nhau phát triển và quan trọng nhất là càng thương nhau em nhé:33 Chúc em năm mới có thể đạt được những mục tiêu của em (như là giảm cân chẳng hạn)=)))) và luôn luôn vui vẻ um nhé. Anh iu em nhìu lúm bé bông mai👉👈",

  // Color palette (also mirrored to CSS custom properties at startup)
  palette: {
    bgTop: "#2B0F1A",
    bgBottom: "#4A1424",
    bgCard: "#381221",
    bgDialog: "#260B16",
    pinkSoft: "#FFB6C1",
    pinkBlush: "#FF6B8B",
    redFestive: "#D92332",
    redDeep: "#9E1625",
    goldBright: "#FFD700",
    goldMid: "#F4C430",
    goldCream: "#FFF2B2",
    goldDark: "#B8860B",
    textLight: "#FFF5F7",
    textMuted: "#F2C6CE",
  },

  // Interaction tuning
  petting: {
    requiredPets: 5, // 5 pets = 100% (20% per pet)
    hoverCooldownMs: 420, // Minimum gap between swipe/hover pets
    revealDelayMs: 950, // Time for cat happy jump before celebration card bounces in
  },

  // Typewriter settings
  typewriter: {
    charDelayMs: 36, // ~30-40ms per character
    punctuationPauseMs: 90, // Slight gentle pause after '.', '!', '?'
  },

  // Ambient fireworks settings
  fireworks: {
    autoLaunchIntervalMs: [1000, 1900],
    volleyCount: 6,
    maxParticles: 520,
    pixelSize: 3,
  },

  // Sound defaults
  audio: {
    defaultEnabled: true,
    bgmEnabled: true,
    sfxVolume: 0.28,
    bgmVolume: 0.085,
  },
};
