// What Santa shakes. Every container shares the same measurements, so the hand,
// the falling items and the physics fit all of them: origin at the centre of the
// base, hand around y -243, mouth at y -285.
//   back, front: drawn behind and in front of the contents
//   lid: flies off when Santa opens it (optional)
//   clear: the contents can be seen; round: they roll in a sphere, not a box
//   soft: it stretches while shaken; mirror: flipped for Santa's other hand
const CONTAINERS = (() => {
  const glass = "M-76 -12 V-165 C-76 -215 -32 -205 -32 -245 V-285 H32 V-245 C32 -205 76 -215 76 -165 V-12 Q76 0 64 0 H-64 Q-76 0 -76 -12Z";
  const globe = "M-30 -285 V-190 A97 97 0 1 0 30 -190 V-285Z";
  const sack = "M-58 0 C-104 -6 -110 -105 -72 -158 C-50 -188 -30 -205 -26 -236 H26 C30 -205 50 -188 72 -158 C110 -105 104 -6 58 0Z";
  const sock = "M-42 -262 L-46 -88 C-48 -22 -26 0 14 0 H66 C98 0 104 -24 98 -46 C92 -72 66 -78 52 -86 C42 -92 42 -104 42 -122 V-262Z";
  return {
    jar: {
      clear: true,
      back: `<path d="${glass}" fill="#bfe3e0" fill-opacity=".38"/>`,
      front: `<path d="${glass}" fill="none" stroke="#e4f6f3" stroke-width="7" stroke-linejoin="round"/>
        <path d="M-58 -150 V-40" stroke="#fff" stroke-opacity=".75" stroke-width="8" stroke-linecap="round"/>
        <rect x="-39" y="-291" width="78" height="17" rx="7" fill="#e4f6f3"/>`,
      lid: `<path d="M-25 -289 L-29 -321 H29 L25 -289Z" fill="#c98a4b"/>`,
    },
    sack: {
      soft: true,
      back: `<ellipse cy="-294" rx="54" ry="11" fill="#5f3f1c"/>`,
      front: `<path d="${sack}" fill="#cf9f5f" stroke="#8a5f2c" stroke-width="5"/>
        <path d="M-22 -190 C-46 -150 -62 -110 -60 -60 M24 -186 C44 -150 60 -120 62 -78" fill="none" stroke="#a87a3f" stroke-width="5" stroke-linecap="round"/>
        <path d="M-26 -236 C-34 -262 -52 -276 -56 -297 Q-28 -280 0 -290 Q28 -280 56 -297 C52 -276 34 -262 26 -236Z" fill="#cf9f5f" stroke="#8a5f2c" stroke-width="5" stroke-linejoin="round"/>
        <path d="M-32 -212 Q0 -200 32 -212" fill="none" stroke="#d9352b" stroke-width="11" stroke-linecap="round"/>`,
    },
    shaker: {
      back: "",
      front: `<path d="M-54 -8 L-70 -152 H70 L54 -8 Q53 0 44 0 H-44 Q-53 0 -54 -8Z" fill="#c9d6d9"/>
        <path d="M70 -152 L54 -8 Q53 0 44 0 H14 L30 -152Z" fill="#9db0b6"/>
        <path d="M-66 -162 C-62 -205 -32 -205 -32 -240 V-285 H32 V-240 C32 -205 62 -205 66 -162Z" fill="#dde7e9"/>
        <path d="M66 -162 C62 -205 32 -205 32 -240 V-285 H12 V-240 C12 -205 30 -200 32 -162Z" fill="#b3c3c8"/>
        <rect x="-74" y="-167" width="148" height="18" rx="6" fill="#e0a23b"/>
        <path d="M-50 -132 L-40 -30" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`,
      lid: `<path d="M-36 -280 V-306 Q-36 -334 0 -334 Q36 -334 36 -306 V-280Z" fill="#c9d6d9"/><rect x="-40" y="-288" width="80" height="11" rx="5" fill="#e0a23b"/>`,
    },
    stocking: {
      soft: true, mirror: true,
      back: `<ellipse cy="-290" rx="48" ry="10" fill="#7c1d17"/>`,
      front: `<path d="${sock}" fill="#f7f7f2"/>
        <g fill="#d9352b"><path d="M-43 -218 H42 V-192 H-44Z"/><path d="M-45 -166 H42 V-140 H-45Z"/><path d="M70 0 C98 0 104 -24 98 -46 C94 -64 80 -72 68 -78 Q52 -38 70 0Z"/><path d="M-46 -88 C-48 -22 -26 0 4 0 Q0 -62 -46 -88Z"/></g>
        <path d="${sock}" fill="none" stroke="#a3231d" stroke-width="5"/>
        <rect x="-53" y="-294" width="106" height="62" rx="16" fill="#d9352b" stroke="#a3231d" stroke-width="5"/>`,
    },
    bauble: {
      clear: true, round: true,
      back: `<path d="${globe}" fill="#f3b6c2" fill-opacity=".34"/>`,
      front: `<path d="${globe}" fill="none" stroke="#fbe3e8" stroke-width="7" stroke-linejoin="round"/>
        <path d="M-74 -126 A82 82 0 0 1 -44 -166" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>
        <rect x="-39" y="-291" width="78" height="17" rx="5" fill="#e0a23b"/>`,
      lid: `<circle cy="-331" r="13" fill="none" stroke="#e0a23b" stroke-width="7"/><path d="M-34 -286 V-306 Q-34 -318 -22 -318 H22 Q34 -318 34 -306 V-286Z" fill="#f7c437"/>`,
    },
  };
})();
