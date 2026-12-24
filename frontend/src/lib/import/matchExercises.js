/**
 * Relaciona los ejercicios de otra app con los de MyHomeGym (RN-6.19). Solo por igualdad: el mismo nombre,
 * las mismas palabras o una equivalencia revisada a mano. Nunca por parecido: "Bench Press (Band)" se
 * parece a "Bench Press (Barbell)", y mezclar sus kilos estropearía el historial y los récords (ADR-0008).
 */

/** Nombres de Hevy y Strong que se escriben de otra forma en el catálogo. */
export const EQUIVALENTS = {
  // Pecho
  'Bench Press (Barbell)': 'Barbell_Bench_Press_-_Medium_Grip',
  'Incline Bench Press (Barbell)': 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'Incline Bench Press (Dumbbell)': 'Incline_Dumbbell_Press',
  'Chest Press (Machine)': 'Machine_Bench_Press',
  'Iso-Lateral Chest Press (Machine)': 'Leverage_Chest_Press',
  'Incline Chest Press (Machine)': 'Leverage_Incline_Chest_Press',
  'Decline Bench Press (Machine)': 'Leverage_Decline_Chest_Press',
  'Chest Fly (Dumbbell)': 'Dumbbell_Flyes',
  'Incline Chest Fly (Dumbbell)': 'Incline_Dumbbell_Flyes',
  'Chest Fly (Machine)': 'Butterfly',
  'Butterfly (Pec Deck)': 'Butterfly',
  'Pec Deck (Machine)': 'Butterfly',
  'Cable Fly Crossovers': 'Cable_Crossover',
  'Chest Dip': 'Dips_-_Chest_Version',
  // Espalda
  'Dumbbell Row': 'One-Arm_Dumbbell_Row',
  'Bent Over One Arm Row (Dumbbell)': 'One-Arm_Dumbbell_Row',
  'Bent Over Row (Dumbbell)': 'Bent_Over_Two-Dumbbell_Row',
  'Bent Over Row - Underhand (Barbell)': 'Reverse_Grip_Bent-Over_Rows',
  'Chest Supported Incline Row (Dumbbell)': 'Dumbbell_Incline_Row',
  'T Bar Row': 'T-Bar_Row_with_Handle',
  'Seated Row (Cable)': 'Seated_Cable_Rows',
  'Seated Cable Row - V Grip (Cable)': 'Seated_Cable_Rows',
  'Iso-Lateral Row (Machine)': 'Leverage_Iso_Row',
  'Iso-Lateral High Row (Machine)': 'Leverage_High_Row',
  'Lat Pulldown (Cable)': 'Wide-Grip_Lat_Pulldown',
  'Lat Pulldown - Wide Grip (Cable)': 'Wide-Grip_Lat_Pulldown',
  'Lat Pulldown - Close Grip (Cable)': 'Close-Grip_Front_Lat_Pulldown',
  'Lat Pulldown - Underhand (Cable)': 'Underhand_Cable_Pulldowns',
  'Reverse Grip Lat Pulldown (Cable)': 'Underhand_Cable_Pulldowns',
  'Straight Arm Lat Pulldown (Cable)': 'Straight-Arm_Pulldown',
  'Back Extension': 'Hyperextensions_Back_Extensions',
  // Piernas y glúteos
  'Front Squat': 'Front_Barbell_Squat',
  'Full Squat': 'Barbell_Full_Squat',
  'Hack Squat (Machine)': 'Hack_Squat',
  'Kettlebell Goblet Squat': 'Goblet_Squat',
  'Goblet Squat (Kettlebell)': 'Goblet_Squat',
  'Bulgarian Split Squat': 'Split_Squat_with_Dumbbells',
  'Romanian Deadlift (Barbell)': 'Romanian_Deadlift',
  'Good Morning (Barbell)': 'Good_Morning',
  'Leg Press (Machine)': 'Leg_Press',
  'Leg Extension (Machine)': 'Leg_Extensions',
  'Seated Leg Curl (Machine)': 'Seated_Leg_Curl',
  'Lying Leg Curl (Machine)': 'Lying_Leg_Curls',
  'Standing Leg Curl (Machine)': 'Standing_Leg_Curl',
  'Hip Abduction (Machine)': 'Thigh_Abductor',
  'Hip Abductor (Machine)': 'Thigh_Abductor',
  'Hip Adduction (Machine)': 'Thigh_Adductor',
  'Hip Adductor (Machine)': 'Thigh_Adductor',
  'Cable Pull Through': 'Pull_Through',
  'Glute Bridge': 'Butt_Lift_Bridge',
  'Glute Kickback on Floor': 'Glute_Kickback',
  'Standing Cable Glute Kickbacks': 'One-Legged_Cable_Kickback',
  'Calf Press (Machine)': 'Calf_Press_On_The_Leg_Press_Machine',
  'Calf Press on Leg Press': 'Calf_Press_On_The_Leg_Press_Machine',
  'Seated Calf Raise (Machine)': 'Seated_Calf_Raise',
  'Standing Calf Raise (Machine)': 'Standing_Calf_Raises',
  // Hombros
  'Overhead Press (Barbell)': 'Standing_Military_Press',
  'Standing Military Press (Barbell)': 'Standing_Military_Press',
  'Strict Military Press (Barbell)': 'Standing_Military_Press',
  'Seated Overhead Press (Barbell)': 'Seated_Barbell_Military_Press',
  'Overhead Press (Dumbbell)': 'Standing_Dumbbell_Press',
  'Seated Overhead Press (Dumbbell)': 'Seated_Dumbbell_Press',
  'Overhead Press (Smith Machine)': 'Smith_Machine_Overhead_Shoulder_Press',
  'Shoulder Press (Machine)': 'Machine_Shoulder_Military_Press',
  'Seated Shoulder Press (Machine)': 'Machine_Shoulder_Military_Press',
  'Lateral Raise (Dumbbell)': 'Side_Lateral_Raise',
  'Upright Row (Dumbbell)': 'Standing_Dumbbell_Upright_Row',
  'Face Pull (Cable)': 'Face_Pull',
  'Rear Delt Reverse Fly (Machine)': 'Reverse_Machine_Flyes',
  'Reverse Fly (Machine)': 'Reverse_Machine_Flyes',
  // Brazos
  'Bicep Curl (Barbell)': 'Barbell_Curl',
  'Bicep Curl (Cable)': 'Standing_Biceps_Cable_Curl',
  'EZ Bar Biceps Curl': 'EZ-Bar_Curl',
  'Hammer Curl (Dumbbell)': 'Hammer_Curls',
  'Hammer Curl (Cable)': 'Cable_Hammer_Curls_-_Rope_Attachment',
  'Seated Incline Curl (Dumbbell)': 'Incline_Dumbbell_Curl',
  'Preacher Curl (Barbell)': 'Preacher_Curl',
  'Concentration Curl (Dumbbell)': 'Concentration_Curls',
  'Zottman Curl (Dumbbell)': 'Zottman_Curl',
  'Triceps Dip': 'Dips_-_Triceps_Version',
  'Triceps Pressdown': 'Triceps_Pushdown',
  'Triceps Pushdown (Cable - Straight Bar)': 'Triceps_Pushdown',
  'Triceps Rope Pushdown': 'Triceps_Pushdown_-_Rope_Attachment',
  'Overhead Triceps Extension (Cable)': 'Triceps_Overhead_Extension_with_Rope',
  'Triceps Extension (Dumbbell)': 'Standing_Dumbbell_Triceps_Extension',
  'Skullcrusher (Barbell)': 'Lying_Triceps_Press',
  'Skullcrusher (Dumbbell)': 'Lying_Dumbbell_Tricep_Extension',
  'Seated Wrist Curl (Barbell)': 'Seated_Palm-Up_Barbell_Wrist_Curl',
  'Seated Wrist Extension (Barbell)': 'Seated_Palms-Down_Barbell_Wrist_Curl',
  // Abdomen
  Crunch: 'Crunches',
  'Crunch (Machine)': 'Ab_Crunch_Machine',
  'Bicycle Crunch': 'Air_Bike',
  'Ab Wheel': 'Ab_Roller',
  'Knee Raise Parallel Bars': 'Knee_Hip_Raise_On_Parallel_Bars',
  "Knee Raise (Captain's Chair)": 'Knee_Hip_Raise_On_Parallel_Bars',
  'Russian Twist (Bodyweight)': 'Russian_Twist',
  'Side Plank': 'Side_Bridge',
  // Cardio. "Treadmill" a secas no: en el catálogo hay tres (caminar, trotar y correr).
  Cycling: 'Bicycling',
  'Cycling (Indoor)': 'Bicycling_Stationary',
  'Rowing Machine': 'Rowing_Stationary',
  'Rowing (Machine)': 'Rowing_Stationary',
  'Elliptical Machine': 'Elliptical_Trainer',
  'Jump Rope': 'Rope_Jumping',
  'Battle Ropes': 'Battling_Ropes',
}

/** Se llaman igual que uno del catálogo, pero son otra cosa: en Hevy, "Air Bike" es una bicicleta. */
const DIFFERENT = new Set(['air bike'])

const plain = (name) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Las palabras de un nombre, sin orden ni plurales: "Deadlift (Barbell)" y "Barbell Deadlifts" coinciden. */
function wordsKey(name) {
  return plain(name)
    .replace(/['’]/g, '')
    .replace(/\b(pull|chin|push|sit|step)[ -]up/g, '$1up')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.replace(/s$/, ''))
    .sort()
    .join(' ')
}

const byPlainName = new Map(Object.entries(EQUIVALENTS).map(([name, id]) => [plain(name), id]))

/** Grupo muscular que se propone para un ejercicio nuevo. Es solo un punto de partida: se elige en pantalla. */
const GROUP_HINTS = [
  ['antebrazos', /wrist|forearm|grip|muneca|antebrazo/],
  ['triceps', /tricep|skull|pushdown|pressdown|\bdip|fondos/],
  [
    'piernas',
    /\bleg\b|squat|lunge|calf|glute|hip |ham(string)?s?\b|quad|deadlift|adduct|abduct|step.?up|wall.?sit|treadmill|running|walking|cycling|spinning|bike|pierna|sentadilla|gemelo|femoral|zancada|peso muerto/,
  ],
  ['biceps', /curl|bicep/],
  [
    'hombros',
    /shoulder|lateral raise|overhead|delt|military|arnold|front raise|face pull|upright|hombro|militar/,
  ],
  ['espalda', /\brows?\b|pull|\blats?\b|chin.?up|back|shrug|dead hang|remo|jalon|dominada|espalda|dorsal/],
  ['pecho', /bench|chest|push.?up|\bfly|\bpec|press|pecho|banca|flexion|apertura/],
]

export function guessMuscleGroup(name) {
  return GROUP_HINTS.find(([, pattern]) => pattern.test(plain(name)))?.[0] ?? 'core'
}

/**
 * Para cada nombre, el ejercicio de MyHomeGym que le corresponde o null si hay que crearlo:
 * [{name, exerciseId, group}]. Primero los ejercicios propios, que alguien nombró a propósito.
 */
export function matchExercises(names, exercises) {
  const own = new Map(
    exercises.filter((item) => item.esPersonalizado).map((item) => [plain(item.nombre), item.id]),
  )
  const catalog = new Map()
  for (const item of exercises.filter((candidate) => !candidate.esPersonalizado)) {
    for (const key of new Set([wordsKey(item.nombre), wordsKey(item.nombreOriginal ?? item.nombre)])) {
      // Dos ejercicios distintos con las mismas palabras: no se elige ninguno.
      catalog.set(key, catalog.has(key) && catalog.get(key) !== item.id ? null : item.id)
    }
  }
  const ids = new Set(exercises.map((item) => item.id))
  const find = (name) => {
    if (own.has(plain(name))) return own.get(plain(name))
    const known = byPlainName.get(plain(name))
    if (ids.has(known)) return known
    return DIFFERENT.has(plain(name)) ? null : (catalog.get(wordsKey(name)) ?? null)
  }
  return names.map((name) => ({ name, exerciseId: find(name), group: guessMuscleGroup(name) }))
}
