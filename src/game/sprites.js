// Top-view koi sprite sheet: public/koi_top_sheet.png
// 5 columns (stages: Egg, Baby, Medium, Kid, Large) x 12 rows (one per koi group).
// Every cell is 40x40, the fish faces UP, so rotate it to point where it swims.
export const SPRITE_SIZE = 40;
export const SHEET_COLS = 5;

// Row order of the sheet. Change a number here if you reorder your art.
export const GROUP_ROW = {
  Kohaku: 0,
  'Taisho Sanshoku': 1,
  'Showa Sanshoku': 2,
  Chagoi: 3,
  Tancho: 4,
  Utsuri: 5,
  Asagi: 6,
  Bekko: 7,
  Shusui: 8,
  Koromo: 9,
  Goshiki: 10,
  Ogon: 11,
};
export const SHEET_ROWS = Object.keys(GROUP_ROW).length;

// A variety drawn exactly as its group sprite needs no tint. Every other
// variety (Benigoi, Platinum Ogon, ...) is a recolor of its group sprite.
const BASE_VARIETY_IDS = new Set([
  'kohaku', 'taisho-sanshoku', 'showa-sanshoku', 'chagoi', 'tancho', 'shiro-utsuri', 'utsuri',
  'asagi', 'bekko', 'shusui', 'koromo', 'goshiki', 'ogon',
]);

export const spriteRow = (variety) => GROUP_ROW[variety.group] ?? 0;
export const spriteFilter = (variety) => (BASE_VARIETY_IDS.has(variety.id) ? 'none' : variety.filter);
