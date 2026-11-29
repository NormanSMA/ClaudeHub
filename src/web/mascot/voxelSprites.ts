import type { MascotFamily, MascotPose, MascotState } from './mascotState'

export const VOXEL_SIZE = 24

export type VoxelLayer = 'propBack' | 'body' | 'shadow' | 'highlight' | 'visor' | 'eye' | 'propFront' | 'fx'

export type VoxelAnim =
  | 'steam-1'
  | 'steam-2'
  | 'steam-3'
  | 'sizzle-1'
  | 'sizzle-2'
  | 'sizzle-3'
  | 'note-1'
  | 'note-2'
  | 'magnifier'
  | 'paw-l'
  | 'paw-r'
  | 'wand-star'
  | 'wand-spark'
  | 'thought-1'
  | 'thought-2'
  | 'thought-3'
  | 'halo'
  | 'sleep-z'
  | 'codex-cursor'
  | 'gemini-orbit-a'
  | 'gemini-orbit-b'

export interface VoxelRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly color: string
  readonly layer: VoxelLayer
  readonly anim?: VoxelAnim
}

interface FamilyPalette {
  readonly bodyVar: string
  readonly bodyHex: string
  readonly shadowHex: string
  readonly highlightHex: string
  readonly cheekVar: string
  readonly cheekHex: string
  readonly visorHex: string
  readonly visorBorderHex: string
  readonly eyeHex: string
  readonly eyeDimHex: string
  readonly sparkVar: string
  readonly sparkHex: string
  readonly haloHex: string
}

const FAMILY_PALETTES: Record<MascotFamily, FamilyPalette> = {
  claude: {
    bodyVar: 'var(--mascot-body, #FF784E)',
    bodyHex: '#FF784E',
    shadowHex: '#C85632',
    highlightHex: '#FF9874',
    cheekVar: 'var(--mascot-cheek, #F0A488)',
    cheekHex: '#F0A488',
    visorHex: '#FF784E',
    visorBorderHex: '#C85632',
    eyeHex: '#1F1E1D',
    eyeDimHex: '#1F1E1D',
    sparkVar: 'var(--mascot-spark, #F3C3A8)',
    sparkHex: '#F3C3A8',
    haloHex: '#F3C3A8',
  },
  codex: {
    bodyVar: 'var(--mascot-body, #4B74F5)',
    bodyHex: '#4B74F5',
    shadowHex: '#2E4BC2',
    highlightHex: '#8AB2FF',
    cheekVar: 'var(--mascot-cheek, #94B6FF)',
    cheekHex: '#94B6FF',
    visorHex: '#111A3D',
    visorBorderHex: '#2D4294',
    eyeHex: '#5CE1E6',
    eyeDimHex: '#3AA8B0',
    sparkVar: 'var(--mascot-spark, #5CE1E6)',
    sparkHex: '#5CE1E6',
    haloHex: '#5CE1E6',
  },
  gemini: {
    bodyVar: '#3B82F6',
    bodyHex: '#3B82F6',
    shadowHex: '#1E40AF',
    highlightHex: '#93C5FD',
    cheekVar: '#FDE68A',
    cheekHex: '#FDE68A',
    visorHex: '#3B82F6',
    visorBorderHex: '#1D4ED8',
    eyeHex: '#1E293B',
    eyeDimHex: '#334155',
    sparkVar: '#FDE68A',
    sparkHex: '#FDE68A',
    haloHex: '#93C5FD',
  },
  antigravity: {
    bodyVar: 'var(--mascot-body, #7C5CFF)',
    bodyHex: '#7C5CFF',
    shadowHex: '#4E32B8',
    highlightHex: '#C4B5FD',
    cheekVar: 'var(--mascot-cheek, #C4B5FD)',
    cheekHex: '#C4B5FD',
    visorHex: '#14102E',
    visorBorderHex: '#4E32B8',
    eyeHex: '#38BDF8',
    eyeDimHex: '#2288B8',
    sparkVar: 'var(--mascot-spark, #38BDF8)',
    sparkHex: '#38BDF8',
    haloHex: '#38BDF8',
  },
}

const ERROR_BODY = '#E05252'
const ERROR_SHADOW = '#B93838'
const ERROR_HIGHLIGHT = '#FFA39E'

export function resolveVoxelColor(
  colorKey: string,
  family: MascotFamily,
  isError: boolean,
  forCanvas: boolean,
): string {
  const pal = FAMILY_PALETTES[family]
  const darkVisor = family === 'codex' || family === 'antigravity'

  switch (colorKey) {
    case 'body':
      if (isError) return ERROR_BODY
      return forCanvas ? pal.bodyHex : pal.bodyVar
    case 'shadow':
      return isError ? ERROR_SHADOW : pal.shadowHex
    case 'highlight':
      return isError ? ERROR_HIGHLIGHT : pal.highlightHex
    case 'cheek':
      if (isError) return ERROR_HIGHLIGHT
      return forCanvas ? pal.cheekHex : pal.cheekVar
    case 'visor':
      if (isError) return darkVisor ? '#2B1219' : ERROR_BODY
      return pal.visorHex
    case 'visorBorder':
      return isError ? '#C93B48' : pal.visorBorderHex
    case 'eye':
      if (isError) return darkVisor ? '#FF8A80' : '#1F1E1D'
      if (family === 'claude' && !forCanvas) return 'var(--mascot-eye, #1F1E1D)'
      return pal.eyeHex
    case 'eyeDim':
      if (isError) return darkVisor ? '#FF8A80' : '#1F1E1D'
      if (family === 'claude' && !forCanvas) return 'var(--mascot-eye, #1F1E1D)'
      return pal.eyeDimHex
    case 'spark':
      if (isError) return '#FF8A80'
      return forCanvas ? pal.sparkHex : pal.sparkVar
    case 'halo':
      return isError ? '#FF8A80' : pal.haloHex
    case 'qTop':
      return '#FA4248'
    case 'qLeft':
      return isError ? ERROR_BODY : '#FBBC04'
    case 'qBottom':
      return isError ? ERROR_SHADOW : '#34A853'
    case 'qRight':
      return isError ? ERROR_HIGHLIGHT : '#3B82F6'
    case 'orbitA':
      return isError ? '#FF8A80' : '#93C5FD'
    case 'orbitB':
      return isError ? '#FA4248' : '#FDE68A'
    default:
      return colorKey
  }
}

function r(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  layer: VoxelLayer,
  anim?: VoxelAnim,
): VoxelRect {
  return anim ? { x, y, w, h, color, layer, anim } : { x, y, w, h, color, layer }
}

function gridRects(
  x0: number,
  y0: number,
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
  layerMap: Readonly<Record<string, VoxelLayer>>,
  animMap?: Readonly<Record<string, VoxelAnim>>,
): VoxelRect[] {
  const out: VoxelRect[] = []
  for (let dy = 0; dy < rows.length; dy++) {
    const row = rows[dy]
    let dx = 0
    while (dx < row.length) {
      const ch = row[dx]
      if (ch === '.') {
        dx++
        continue
      }
      let end = dx + 1
      while (end < row.length && row[end] === ch) {
        end++
      }
      const color = palette[ch]
      const layer = layerMap[ch]
      if (color && layer) {
        out.push(r(x0 + dx, y0 + dy, end - dx, 1, color, layer, animMap?.[ch]))
      }
      dx = end
    }
  }
  return out
}

const STANDING_EYE_ROWS: Record<'normal' | 'happy' | 'sleep' | 'sherlock' | 'wink' | 'cook' | 'error', readonly string[]> = {
  normal: ['E.....E', 'E.....E'],
  happy: ['.E...E.', 'E.E.E.E'],
  sleep: ['.......', 'EE...EE'],
  sherlock: ['EE.....', 'EE...EE'],
  wink: ['E....EE', 'E...EE.'],
  cook: ['.....EE', 'E....E.', 'E....E.'],
  error: ['E.E.E.E', '.E...E.'],
}

function buildEyeRects(
  x: number,
  y: number,
  pose: MascotPose,
  state: MascotState,
  dimOnSleep = false,
): VoxelRect[] {
  if (state === 'error') {
    return [
      r(x, y, 1, 1, 'eye', 'eye'),
      r(x + 2, y, 1, 1, 'eye', 'eye'),
      r(x + 1, y + 1, 1, 1, 'eye', 'eye'),
      r(x, y + 2, 1, 1, 'eye', 'eye'),
      r(x + 2, y + 2, 1, 1, 'eye', 'eye'),
      r(x + 5, y, 1, 1, 'eye', 'eye'),
      r(x + 7, y, 1, 1, 'eye', 'eye'),
      r(x + 6, y + 1, 1, 1, 'eye', 'eye'),
      r(x + 5, y + 2, 1, 1, 'eye', 'eye'),
      r(x + 7, y + 2, 1, 1, 'eye', 'eye'),
    ]
  }
  if (pose === 'sleeping') {
    const c = dimOnSleep ? 'eyeDim' : 'eye'
    return [r(x, y + 1, 2, 1, c, 'eye'), r(x + 5, y + 1, 2, 1, c, 'eye')]
  }
  if (pose === 'coffee') {
    return gridRects(x, y, STANDING_EYE_ROWS.happy, { E: 'eye' }, { E: 'eye' })
  }
  if (pose === 'headphones') {
    return [
      r(x, y + 1, 2, 1, 'eye', 'eye'),
      r(x + 5, y + 1, 2, 1, 'eye', 'eye'),
      r(x, y + 2, 1, 1, 'cheek', 'highlight'),
      r(x + 6, y + 2, 1, 1, 'cheek', 'highlight'),
    ]
  }
  if (pose === 'sherlock') {
    return gridRects(x, y, STANDING_EYE_ROWS.sherlock, { E: 'eye' }, { E: 'eye' })
  }
  if (pose === 'wizard') {
    return gridRects(x, y, STANDING_EYE_ROWS.wink, { E: 'eye' }, { E: 'eye' })
  }
  if (pose === 'cooking') {
    return gridRects(x, y - 1, STANDING_EYE_ROWS.cook, { E: 'eye' }, { E: 'eye' })
  }
  return gridRects(x, y, STANDING_EYE_ROWS.normal, { E: 'eye' }, { E: 'eye' })
}

function buildSleepingBook(x: number, y: number): VoxelRect[] {
  return gridRects(
    x,
    y,
    [
      '..LLLL....LLLL..',
      '.CCCCCC..CCCCCC.',
      'CCCCCCCCSCCCCCCC',
      'BBBBBBBBBBBBBBBB',
      '.BBBBBBSSBBBBBB.',
    ],
    {
      L: '#FFFDF7',
      C: '#FEF3C7',
      S: '#D6C3A5',
      B: '#B45309',
    },
    {
      L: 'highlight',
      C: 'propFront',
      S: 'shadow',
      B: 'propFront',
    },
  )
}

function buildSleepZ(x: number, y: number): VoxelRect[] {
  return [
    r(x, y, 3, 1, 'spark', 'fx', 'sleep-z'),
    r(x + 1, y + 1, 1, 1, 'spark', 'fx', 'sleep-z'),
    r(x, y + 2, 3, 1, 'spark', 'fx', 'sleep-z'),
  ]
}

function buildThinkingBubble(): VoxelRect[] {
  const bubble = gridRects(
    12,
    0,
    [
      '...KKKKKK..',
      '.KKWWWWWWKK',
      'KWWWWWWWWWWK',
      'KWWWWWWWWWWK',
      'KWWWWWWWWWWK',
      '.KKWWWWWWKK',
      '...KKKKKK..',
      '...KK......',
      '..KWWK.....',
      '...KK......',
      '.K.........',
    ],
    {
      K: '#1F1E1D',
      W: '#FFFFFF',
    },
    {
      K: 'propFront',
      W: 'propFront',
    },
  )
  return [
    ...bubble,
    r(15, 2, 2, 2, 'body', 'fx', 'thought-1'),
    r(18, 3, 2, 2, 'body', 'fx', 'thought-2'),
    r(16, 4, 1, 1, 'highlight', 'fx', 'thought-3'),
  ]
}

function buildLaptop(x: number, y: number): VoxelRect[] {
  return gridRects(
    x,
    y,
    [
      'TTTTTTTTTTTT',
      'DDDDDDDDDDDD',
      'DDDDLDDDLDDD',
      'DDDDDLDDDDDD',
      'DDDDLDDDLDDD',
      'DDDDDDDDDDDD',
      '.BBBBBBBBBBB',
      '..BBBBBBBBBB',
    ],
    {
      T: '#3A3A46',
      D: '#1E1E24',
      L: '#E5E7EB',
      B: '#141418',
    },
    {
      T: 'propFront',
      D: 'propFront',
      L: 'highlight',
      B: 'propFront',
    },
  )
}

function buildChefHat(x: number, y: number): VoxelRect[] {
  return gridRects(
    x,
    y,
    [
      '..WW..WWW..',
      '.WWWWWWWWWW',
      'WWWWWWWWWWW',
      'WWWWWWWWWWW',
      '.CCCCCCCCC.',
      '.HHHHHHHHH.',
      '.CCCCCCCCC.',
      '.BBBBBBBBB.',
    ],
    {
      W: '#FFFFFF',
      C: '#E5E0D8',
      H: '#FAF8F5',
      B: '#D6D0C6',
    },
    {
      W: 'propFront',
      C: 'shadow',
      H: 'propFront',
      B: 'shadow',
    },
  )
}

function buildFryingPanAndSizzle(x: number, y: number): VoxelRect[] {
  const pan = gridRects(
    x,
    y,
    [
      '..RRRRRRR',
      'HHBBBBBBB',
      '...BBBBB.',
    ],
    {
      H: '#27272A',
      R: '#3F3F46',
      B: '#18181B',
    },
    {
      H: 'propFront',
      R: 'propFront',
      B: 'propFront',
    },
  )
  return [
    ...pan,
    r(x + 2, y - 3, 1, 1, '#FBBF24', 'fx', 'sizzle-1'),
    r(x + 3, y - 4, 1, 1, '#FDE047', 'fx', 'sizzle-1'),
    r(x + 4, y - 6, 1, 1, '#FBBF24', 'fx', 'sizzle-2'),
    r(x + 5, y - 5, 1, 1, '#FDE047', 'fx', 'sizzle-2'),
    r(x + 6, y - 3, 1, 2, '#FBBF24', 'fx', 'sizzle-3'),
    r(x + 5, y - 2, 1, 1, '#FDE047', 'fx', 'sizzle-3'),
  ]
}

function buildDeerstalkerHat(x: number, y: number): VoxelRect[] {
  return gridRects(
    x,
    y,
    [
      '...K...K...',
      '..KMMMMMK..',
      '.KMMLLMMMK.',
      '.KMMMMLLMK.',
      'KMMDDDDMMMK',
      'KKKKKKKKKKK',
      'KMMMMMMMMMK',
      'KKKKKKKKKKK',
    ],
    {
      K: '#2B2523',
      M: '#5C4B42',
      L: '#786357',
      D: '#42352F',
    },
    {
      K: 'propFront',
      M: 'propFront',
      L: 'highlight',
      D: 'shadow',
    },
  )
}

function buildMagnifier(x: number, y: number): VoxelRect[] {
  return gridRects(
    x,
    y,
    [
      '..RRRR..',
      '.RGGGGGR',
      'RGGWWGGR',
      'RGGWGGR.',
      'RGGGGGR.',
      '.RRRRR..',
      '.H......',
      'H.......',
    ],
    {
      R: '#3F3F46',
      G: '#D4D4D8',
      W: '#FFFFFF',
      H: '#27272A',
    },
    {
      R: 'propFront',
      G: 'propFront',
      W: 'highlight',
      H: 'propFront',
    },
    {
      R: 'magnifier',
      G: 'magnifier',
      W: 'magnifier',
      H: 'magnifier',
    },
  )
}

function buildCoffeeMugAndSteam(x: number, y: number): VoxelRect[] {
  const mug = gridRects(
    x,
    y,
    [
      '.DDD.',
      'SCCCH',
      'SCCC.',
      'SCCCH',
      '.CCC.',
    ],
    {
      D: '#3E2723',
      S: '#D6C3A5',
      C: '#FEF3C7',
      H: '#F5E6C8',
    },
    {
      D: 'propFront',
      S: 'shadow',
      C: 'propFront',
      H: 'propFront',
    },
  )
  return [
    ...mug,
    r(x + 1, y - 2, 1, 1, '#E6C29F', 'fx', 'steam-1'),
    r(x + 2, y - 4, 1, 1, '#FDE68A', 'fx', 'steam-2'),
    r(x + 1, y - 6, 1, 1, '#E6C29F', 'fx', 'steam-3'),
  ]
}

function buildHeadphones(x: number, y: number): VoxelRect[] {
  const band = gridRects(
    x,
    y,
    [
      '...KKKKKKKKKKKK...',
      '.KKBBBBBBBBBBBBKK.',
      'KBBH..........HBBK',
      'KBK............KBK',
      'KCK............KCK',
      'KCBK..........KBCK',
      'KCBK..........KBCK',
      'KCBK..........KBCK',
      'KBBK..........KBBK',
      '.KK............KK.',
    ],
    {
      K: '#0B1B3B',
      B: '#163A7A',
      H: '#2563EB',
      C: '#2563EB',
    },
    {
      K: 'propFront',
      B: 'propFront',
      H: 'highlight',
      C: 'highlight',
    },
  )
  return [
    ...band,
    r(x + 6, y - 4, 2, 1, '#FBBF24', 'fx', 'note-1'),
    r(x + 6, y - 3, 1, 2, '#FBBF24', 'fx', 'note-1'),
    r(x + 5, y - 2, 2, 1, '#FBBF24', 'fx', 'note-1'),
    r(x + 10, y - 2, 1, 1, '#FDE047', 'fx', 'note-2'),
    r(x + 12, y - 3, 1, 1, '#FDE047', 'fx', 'note-2'),
  ]
}

function buildWizardHat(x: number, y: number): VoxelRect[] {
  return gridRects(
    x,
    y,
    [
      '...BBBB.......',
      '..BBBBB.......',
      '..B..BBB......',
      '.....BBBB.....',
      '....BBBBHB....',
      '....BBBBBB....',
      '...BBBBBBHB...',
      '...GGGGGGGG...',
      'BBBBBBBBBBBBBB',
    ],
    {
      B: '#1E3A8A',
      H: '#2563EB',
      G: '#FEF3C7',
    },
    {
      B: 'propFront',
      H: 'highlight',
      G: 'propFront',
    },
  )
}

function buildWizardWand(x: number, y: number): VoxelRect[] {
  return [
    r(x, y + 6, 1, 2, '#5C3A21', 'propFront'),
    r(x + 1, y + 4, 1, 2, '#5C3A21', 'propFront'),
    r(x + 2, y + 2, 1, 2, '#451A03', 'propFront'),
    r(x + 3, y, 1, 3, '#FBBF24', 'fx', 'wand-star'),
    r(x + 2, y + 1, 3, 1, '#FBBF24', 'fx', 'wand-star'),
    r(x + 1, y - 1, 1, 1, '#FDE047', 'fx', 'wand-spark'),
    r(x + 5, y - 1, 1, 1, '#FDE047', 'fx', 'wand-spark'),
    r(x + 1, y + 3, 1, 1, '#FDE047', 'fx', 'wand-spark'),
    r(x + 5, y + 2, 1, 1, '#FDE047', 'fx', 'wand-spark'),
  ]
}

function buildClaudeScene(pose: MascotPose, state: MascotState): VoxelRect[] {
  if (pose === 'sleeping') {
    const body = gridRects(
      4,
      11,
      [
        '..BBBBBBBBBBBBB..',
        '.SBBBBBBBBBBBBBSS',
        '.SBBBBBBBBBBBBBBB',
        '.SBBBBBBBBBBBBBBB',
        'LLBBBBBBBBBBBBBSL',
        '..BBBBBBBBBBBBSS.',
        '........BBBB.....',
      ],
      { B: 'body', S: 'shadow', L: 'highlight' },
      { B: 'body', S: 'shadow', L: 'highlight' },
    )
    const eyes = buildEyeRects(7, 13, pose, state)
    return [...body, ...eyes, ...buildSleepingBook(4, 7), ...buildSleepZ(18, 2)]
  }

  const hatPose = pose === 'cooking' || pose === 'sherlock' || pose === 'wizard'
  const bx = pose === 'cooking' || pose === 'sherlock' ? 5 : 6
  const by = hatPose ? 9 : pose === 'coffee' ? 7 : 8

  const body = [
    r(bx, by, 12, 8, 'body', 'body'),
    r(bx - 1, by + 1, 1, 7, 'shadow', 'shadow'),
    r(bx + 1, by, 10, 1, 'highlight', 'highlight'),
    // legs
    r(bx + 1, by + 8, 2, 2, 'body', 'body'),
    r(bx + 3, by + 8, 2, 2, 'shadow', 'shadow'),
    r(bx + 7, by + 8, 2, 2, 'body', 'body'),
    r(bx + 9, by + 8, 2, 2, 'shadow', 'shadow'),
  ]

  // arms
  if (pose === 'working') {
    body.push(
      r(bx - 2, by + 4, 2, 2, 'body', 'body'),
      r(bx + 12, by + 4, 2, 2, 'body', 'body'),
    )
  } else if (pose === 'thinking') {
    body.push(
      r(bx - 2, by + 4, 2, 2, 'body', 'body'),
      r(bx + 12, by + 4, 2, 2, 'body', 'body'),
      // raised chin hand
      r(bx + 8, by + 5, 3, 2, 'shadow', 'shadow'),
      r(bx + 9, by + 6, 2, 2, 'body', 'body'),
    )
  } else if (pose === 'wizard') {
    body.push(
      r(bx - 2, by + 4, 2, 2, 'body', 'body'),
      r(bx + 12, by + 3, 2, 3, 'body', 'body'),
      r(bx + 13, by + 2, 1, 2, 'highlight', 'highlight'),
    )
  } else {
    body.push(
      r(bx - 2, by + 4, 2, 2, 'body', 'body'),
      r(bx + 12, by + 4, 2, 2, 'body', 'body'),
    )
  }

  const eyes = buildEyeRects(bx + 2, by + 2, pose, state)
  const props: VoxelRect[] = []

  if (pose === 'thinking') {
    props.push(...buildThinkingBubble())
  } else if (pose === 'working') {
    props.push(
      r(bx, by + 5, 2, 2, 'body', 'propFront', 'paw-l'),
      ...buildLaptop(4, 13),
      r(13, 15, 3, 2, 'highlight', 'propFront', 'paw-r'),
      r(14, 16, 2, 2, 'body', 'propFront', 'paw-r'),
    )
  } else if (pose === 'cooking') {
    props.push(...buildChefHat(bx + 1, 1), ...buildFryingPanAndSizzle(bx + 10, by + 4))
  } else if (pose === 'sherlock') {
    props.push(...buildDeerstalkerHat(bx, 1), ...buildMagnifier(15, by + 1))
  } else if (pose === 'coffee') {
    props.push(...buildCoffeeMugAndSteam(1, 10), ...buildLaptop(11, 14))
  } else if (pose === 'headphones') {
    props.push(...buildHeadphones(3, 5))
  } else if (pose === 'wizard') {
    props.push(...buildWizardHat(5, 1), ...buildWizardWand(18, 8))
  }

  return [...body, ...eyes, ...props]
}

function buildCodexVisorContent(
  vx: number,
  vy: number,
  pose: MascotPose,
  state: MascotState,
): VoxelRect[] {
  if (state === 'error') {
    return [
      r(vx + 1, vy + 1, 1, 1, 'eye', 'eye'),
      r(vx + 3, vy + 1, 1, 1, 'eye', 'eye'),
      r(vx + 2, vy + 2, 1, 1, 'eye', 'eye'),
      r(vx + 1, vy + 3, 1, 1, 'eye', 'eye'),
      r(vx + 3, vy + 3, 1, 1, 'eye', 'eye'),
      r(vx + 6, vy + 1, 1, 1, 'eye', 'eye'),
      r(vx + 8, vy + 1, 1, 1, 'eye', 'eye'),
      r(vx + 7, vy + 2, 1, 1, 'eye', 'eye'),
      r(vx + 6, vy + 3, 1, 1, 'eye', 'eye'),
      r(vx + 8, vy + 3, 1, 1, 'eye', 'eye'),
    ]
  }
  if (pose === 'sleeping') {
    return [r(vx + 2, vy + 2, 2, 1, 'eyeDim', 'eye'), r(vx + 6, vy + 2, 2, 1, 'eyeDim', 'eye')]
  }
  if (pose === 'thinking' || state === 'thinking') {
    return [
      r(vx + 2, vy + 2, 1, 1, 'eye', 'eye'),
      r(vx + 5, vy + 2, 1, 1, 'eye', 'eye'),
      r(vx + 8, vy + 2, 1, 1, 'eye', 'eye'),
    ]
  }
  if (pose === 'coffee') {
    return buildEyeRects(vx + 1, vy + 1, pose, state)
  }
  if (pose === 'headphones') {
    return [r(vx + 1, vy + 2, 2, 1, 'eye', 'eye'), r(vx + 6, vy + 2, 2, 1, 'eye', 'eye')]
  }
  if (pose === 'sherlock') {
    return buildEyeRects(vx + 1, vy + 1, pose, state)
  }
  if (pose === 'wizard') {
    return buildEyeRects(vx + 1, vy + 1, pose, state)
  }
  if (pose === 'cooking') {
    return [
      r(vx + 2, vy + 1, 1, 2, 'eye', 'eye'),
      r(vx + 6, vy + 1, 2, 1, 'eye', 'eye'),
      r(vx + 6, vy + 2, 1, 1, 'eye', 'eye'),
    ]
  }
  // Classic >_ terminal prompt with blinking cursor
  return [
    r(vx + 2, vy + 1, 1, 1, 'eye', 'eye'),
    r(vx + 3, vy + 2, 1, 1, 'eye', 'eye'),
    r(vx + 2, vy + 3, 1, 1, 'eye', 'eye'),
    r(vx + 5, vy + 3, 3, 1, 'eye', 'eye', 'codex-cursor'),
  ]
}

function buildCodexScene(pose: MascotPose, state: MascotState): VoxelRect[] {
  if (pose === 'sleeping') {
    const cloudSleep = [
      r(5, 11, 14, 6, 'body', 'body'),
      r(4, 13, 16, 4, 'body', 'body'),
      r(6, 11, 12, 1, 'highlight', 'highlight'),
      r(5, 16, 14, 1, 'shadow', 'shadow'),
      r(7, 12, 10, 4, 'visor', 'visor'),
      ...buildCodexVisorContent(7, 12, pose, state),
      r(4, 16, 2, 2, 'shadow', 'body'),
      r(18, 16, 2, 2, 'shadow', 'body'),
    ]
    return [...cloudSleep, ...buildSleepingBook(4, 7), ...buildSleepZ(18, 2)]
  }

  const hatPose = pose === 'cooking' || pose === 'sherlock' || pose === 'wizard'
  const cx = pose === 'cooking' || pose === 'sherlock' ? 5 : 6
  const cy = hatPose ? 9 : 6

  const cloudHead = [
    r(cx + 2, cy, 8, 1, 'highlight', 'highlight'),
    r(cx + 1, cy + 1, 10, 5, 'body', 'body'),
    r(cx, cy + 2, 12, 4, 'body', 'body'),
    r(cx, cy + 5, 12, 1, 'shadow', 'shadow'),
    // dark terminal visor
    r(cx + 1, cy + 1, 10, 4, 'visor', 'visor'),
    r(cx + 2, cy + 1, 8, 1, 'visorBorder', 'visor'),
    ...buildCodexVisorContent(cx + 1, cy + 1, pose, state),
  ]

  const torso = [
    r(cx + 2, cy + 6, 8, 4, 'body', 'body'),
    r(cx + 2, cy + 9, 8, 1, 'shadow', 'shadow'),
    r(cx + 4, cy + 7, 1, 1, 'spark', 'propFront'),
    r(cx + 5, cy + 8, 2, 1, 'spark', 'propFront'),
    // legs
    r(cx + 2, cy + 10, 3, 2, 'shadow', 'body'),
    r(cx + 7, cy + 10, 3, 2, 'shadow', 'body'),
    // arms
    r(cx, cy + 6, 2, 3, 'body', 'body'),
    r(cx + 10, cy + 6, 2, 3, 'body', 'body'),
  ]

  const props: VoxelRect[] = []
  if (pose === 'thinking') {
    props.push(...buildThinkingBubble())
  } else if (pose === 'working') {
    props.push(
      r(cx, cy + 7, 2, 2, 'highlight', 'propFront', 'paw-l'),
      ...buildLaptop(4, 13),
      r(14, 15, 3, 2, 'highlight', 'propFront', 'paw-r'),
    )
  } else if (pose === 'cooking') {
    props.push(...buildChefHat(cx + 1, 1), ...buildFryingPanAndSizzle(cx + 10, cy + 6))
  } else if (pose === 'sherlock') {
    props.push(...buildDeerstalkerHat(cx, 1), ...buildMagnifier(15, cy + 3))
  } else if (pose === 'coffee') {
    props.push(...buildCoffeeMugAndSteam(1, 10), ...buildLaptop(11, 14))
  } else if (pose === 'headphones') {
    props.push(...buildHeadphones(3, 4))
  } else if (pose === 'wizard') {
    props.push(...buildWizardHat(5, 1), ...buildWizardWand(18, 8))
  }

  return [...cloudHead, ...torso, ...props]
}

function buildGeminiScene(pose: MascotPose, state: MascotState): VoxelRect[] {
  if (pose === 'sleeping') {
    const flatStar = [
      r(7, 11, 10, 2, 'qTop', 'body'),
      r(4, 13, 8, 3, 'qLeft', 'body'),
      r(12, 13, 8, 3, 'qRight', 'body'),
      r(7, 16, 10, 2, 'qBottom', 'body'),
      r(8, 12, 8, 4, 'qRight', 'body'),
      ...buildEyeRects(8, 13, pose, state),
    ]
    return [...flatStar, ...buildSleepingBook(4, 7), ...buildSleepZ(18, 2)]
  }

  const hatPose = pose === 'cooking' || pose === 'sherlock' || pose === 'wizard'
  const sx = pose === 'cooking' || pose === 'sherlock' ? 4 : 5
  const sy = hatPose ? 9 : 5

  // 4-point faceted pixel star (14x14 inside 24x24)
  const star = [
    // Top quadrant (#FA4248)
    r(sx + 6, sy, 2, 2, 'qTop', 'body'),
    r(sx + 5, sy + 2, 4, 2, 'qTop', 'body'),
    r(sx + 4, sy + 4, 6, 2, 'qTop', 'body'),
    // Left quadrant (#FBBC04)
    r(sx, sy + 6, 2, 2, 'qLeft', 'body'),
    r(sx + 2, sy + 5, 3, 4, 'qLeft', 'body'),
    r(sx + 4, sy + 5, 3, 4, 'qLeft', 'body'),
    // Right quadrant (#3B82F6)
    r(sx + 12, sy + 6, 2, 2, 'qRight', 'body'),
    r(sx + 9, sy + 5, 3, 4, 'qRight', 'body'),
    r(sx + 7, sy + 5, 3, 4, 'qRight', 'body'),
    // Bottom quadrant (#34A853)
    r(sx + 4, sy + 8, 6, 2, 'qBottom', 'body'),
    r(sx + 5, sy + 10, 4, 2, 'qBottom', 'body'),
    r(sx + 6, sy + 12, 2, 2, 'qBottom', 'body'),
    // Center bright face facet
    r(sx + 5, sy + 5, 4, 4, 'qRight', 'highlight'),
    r(sx + 5, sy + 4, 2, 1, 'highlight', 'highlight'),
  ]

  const eyes = buildEyeRects(sx + 3, sy + 5, pose, state)

  const orbits: VoxelRect[] =
    state !== 'sleeping'
      ? [
          r(20, 4, 1, 3, 'orbitA', 'fx', 'gemini-orbit-a'),
          r(19, 5, 3, 1, 'orbitA', 'fx', 'gemini-orbit-a'),
          r(3, 19, 1, 3, 'orbitB', 'fx', 'gemini-orbit-b'),
          r(2, 20, 3, 1, 'orbitB', 'fx', 'gemini-orbit-b'),
        ]
      : []

  const props: VoxelRect[] = []
  if (pose === 'thinking') {
    props.push(...buildThinkingBubble())
  } else if (pose === 'working') {
    props.push(
      r(sx + 1, sy + 8, 2, 2, 'qLeft', 'propFront', 'paw-l'),
      ...buildLaptop(4, 13),
      r(14, 15, 3, 2, 'qRight', 'propFront', 'paw-r'),
    )
  } else if (pose === 'cooking') {
    props.push(...buildChefHat(sx + 2, 1), ...buildFryingPanAndSizzle(sx + 11, sy + 6))
  } else if (pose === 'sherlock') {
    props.push(...buildDeerstalkerHat(sx + 1, 1), ...buildMagnifier(15, sy + 3))
  } else if (pose === 'coffee') {
    props.push(...buildCoffeeMugAndSteam(1, 10), ...buildLaptop(11, 14))
  } else if (pose === 'headphones') {
    props.push(...buildHeadphones(3, 4))
  } else if (pose === 'wizard') {
    props.push(...buildWizardHat(5, 1), ...buildWizardWand(18, 8))
  }

  return [...star, ...eyes, ...orbits, ...props]
}

function buildAntigravityScene(pose: MascotPose, state: MascotState): VoxelRect[] {
  if (pose === 'sleeping') {
    const botSleep = [
      r(5, 11, 14, 6, 'body', 'body'),
      r(6, 11, 12, 1, 'highlight', 'highlight'),
      r(5, 16, 14, 1, 'shadow', 'shadow'),
      r(7, 12, 10, 4, 'visor', 'visor'),
      ...buildEyeRects(8, 13, pose, state, true),
      r(7, 19, 10, 1, 'halo', 'fx', 'halo'),
    ]
    return [...botSleep, ...buildSleepingBook(4, 7), ...buildSleepZ(18, 2)]
  }

  const hatPose = pose === 'cooking' || pose === 'sherlock' || pose === 'wizard'
  const ax = pose === 'cooking' || pose === 'sherlock' ? 5 : 6
  const ay = hatPose ? 9 : 6

  const bot: VoxelRect[] = []
  if (!hatPose && pose !== 'headphones') {
    // Space antenna crest
    bot.push(r(ax + 5, ay - 2, 2, 1, 'halo', 'fx'), r(ax + 5, ay - 1, 2, 1, 'shadow', 'body'))
  }

  // Helmet + dark space visor + hovering torso
  bot.push(
    r(ax + 1, ay, 10, 7, 'body', 'body'),
    r(ax, ay + 1, 12, 5, 'body', 'body'),
    r(ax + 2, ay, 8, 1, 'highlight', 'highlight'),
    r(ax, ay + 5, 12, 1, 'shadow', 'shadow'),
    // visor
    r(ax + 1, ay + 2, 10, 3, 'visor', 'visor'),
    r(ax + 2, ay + 1, 8, 1, 'visorBorder', 'visor'),
    // torso & floating thrusters
    r(ax + 2, ay + 7, 8, 3, 'body', 'body'),
    r(ax + 3, ay + 9, 6, 1, 'shadow', 'shadow'),
    // detached floating hands
    r(ax - 2, ay + 6, 2, 2, 'highlight', 'body'),
    r(ax + 12, ay + 6, 2, 2, 'highlight', 'body'),
  )

  const eyes = buildEyeRects(ax + 2, ay + 2, pose, state)

  // Bottom cyan antigravity halo ring
  const haloY = Math.min(22, ay + 12)
  const halo = [
    r(ax + 1, haloY, 10, 1, 'halo', 'fx', 'halo'),
    r(ax + 3, haloY + 1, 6, 1, 'highlight', 'fx', 'halo'),
  ]

  const props: VoxelRect[] = []
  if (pose === 'thinking') {
    props.push(...buildThinkingBubble())
  } else if (pose === 'working') {
    props.push(
      r(ax, ay + 7, 2, 2, 'highlight', 'propFront', 'paw-l'),
      ...buildLaptop(4, 13),
      r(14, 15, 3, 2, 'highlight', 'propFront', 'paw-r'),
    )
  } else if (pose === 'cooking') {
    props.push(...buildChefHat(ax + 1, 1), ...buildFryingPanAndSizzle(ax + 10, ay + 6))
  } else if (pose === 'sherlock') {
    props.push(...buildDeerstalkerHat(ax, 1), ...buildMagnifier(15, ay + 3))
  } else if (pose === 'coffee') {
    props.push(...buildCoffeeMugAndSteam(1, 10), ...buildLaptop(11, 14))
  } else if (pose === 'headphones') {
    props.push(...buildHeadphones(3, 4))
  } else if (pose === 'wizard') {
    props.push(...buildWizardHat(5, 1), ...buildWizardWand(18, 8))
  }

  return [...bot, ...eyes, ...halo, ...props]
}

export function getVoxelScene(
  family: MascotFamily,
  pose: MascotPose,
  state: MascotState,
): readonly VoxelRect[] {
  switch (family) {
    case 'codex':
      return buildCodexScene(pose, state)
    case 'gemini':
      return buildGeminiScene(pose, state)
    case 'antigravity':
      return buildAntigravityScene(pose, state)
    case 'claude':
    default:
      return buildClaudeScene(pose, state)
  }
}
