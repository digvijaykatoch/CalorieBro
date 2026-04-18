// Parses free-form meal text into {qty, unit, name} tuples.
// Input examples:
//   "2 roti, 1 katori dal, 1 tsp ghee"
//   "2 rotis and 1 katori of dal tadka"
//   "1 banana"
//   "chai"   (no qty → assume 1)
//   "3 eggs, 2 slice bread"

const UNIT_ALIASES = {
  // volume / serving
  'katori': 'katori', 'katoris': 'katori', 'bowl': 'katori', 'bowls': 'katori',
  'cup': 'cup', 'cups': 'cup',
  'glass': 'glass', 'glasses': 'glass',
  'plate': 'plate', 'plates': 'plate',
  // countable
  'piece': 'piece', 'pieces': 'piece', 'pc': 'piece', 'pcs': 'piece',
  'slice': 'slice', 'slices': 'slice',
  'roti': 'roti', 'rotis': 'roti', 'chapati': 'roti', 'chapatis': 'roti', 'phulka': 'roti',
  'egg': 'piece', 'eggs': 'piece',
  'banana': 'piece', 'apple': 'piece',
  'pack': 'pack', 'packs': 'pack', 'packet': 'pack',
  // spoons
  'tsp': 'tsp', 'teaspoon': 'tsp', 'teaspoons': 'tsp',
  'tbsp': 'tbsp', 'tablespoon': 'tbsp', 'tablespoons': 'tbsp',
  // weight
  'g': 'g', 'gm': 'g', 'gms': 'g', 'gram': 'g', 'grams': 'g',
  'kg': 'kg',
  'ml': 'ml', 'l': 'l', 'litre': 'l', 'liter': 'l'
};

// Convert fractions like "1/2" and words like "half" to numbers
function parseQty(s) {
  if (!s) return 1;
  const t = s.trim().toLowerCase();
  if (t === 'half') return 0.5;
  if (t === 'one') return 1;
  if (t === 'two') return 2;
  if (t === 'three') return 3;
  if (t === 'four') return 4;
  if (t.includes('/')) {
    const [a, b] = t.split('/').map(Number);
    return a / b;
  }
  const n = parseFloat(t);
  return isNaN(n) ? 1 : n;
}

// Split into entries by comma / "and" / newline
function splitEntries(text) {
  return text
    .split(/[,;\n]+|(?:\s+and\s+)|(?:\s+&\s+)|(?:\s*\+\s*)/i)
    .map(s => s.trim())
    .filter(Boolean);
}

// Parse one entry: "2 katori dal" → {qty:2, unit:'katori', name:'dal'}
export function parseEntry(raw) {
  const cleaned = raw.replace(/\bof\b/gi, ' ').replace(/\s+/g, ' ').trim();
  // Match: [qty] [unit] [food name]
  //        qty optional (default 1), unit optional (food-defined default)
  const qtyRe = /^([\d./]+|half|one|two|three|four)\s+(.*)$/i;
  const m = cleaned.match(qtyRe);

  let qty = 1;
  let rest = cleaned;
  if (m) {
    qty = parseQty(m[1]);
    rest = m[2].trim();
  }

  // Check if first word is a known unit
  const words = rest.split(' ');
  let unit = null;
  if (words.length > 1 && UNIT_ALIASES[words[0].toLowerCase()]) {
    unit = UNIT_ALIASES[words[0].toLowerCase()];
    words.shift();
  }

  const name = words.join(' ').toLowerCase().trim();
  return { qty, unit, name, raw: cleaned };
}

export function parseMealText(text) {
  return splitEntries(text).map(parseEntry);
}

// Match parsed entry against foods DB. Returns best match or null.
export function matchFood(entry, foodsDb) {
  const q = entry.name.toLowerCase();
  // exact name match
  let hit = foodsDb.find(f => f.name.toLowerCase() === q);
  if (hit) return hit;
  // alias match
  hit = foodsDb.find(f => (f.aliases || []).some(a => a.toLowerCase() === q));
  if (hit) return hit;
  // contains match (last resort)
  hit = foodsDb.find(f =>
    f.name.toLowerCase().includes(q) ||
    (f.aliases || []).some(a => a.toLowerCase().includes(q))
  );
  return hit || null;
}

// Compute macros for a parsed entry given the matched food
export function computeMacros(entry, food) {
  // scale = how many "unit_qty" packs of the food does this entry equal?
  // If entry has no explicit unit, use food's unit as-is
  const scale = entry.qty / food.unit_qty;
  return {
    food_id: food.id,
    name: food.name,
    qty: entry.qty,
    unit: entry.unit || food.unit,
    kcal: +(food.kcal * scale).toFixed(1),
    p: +(food.protein * scale).toFixed(1),
    c: +(food.carbs * scale).toFixed(1),
    f: +(food.fat * scale).toFixed(1),
    fiber: +(food.fiber * scale).toFixed(1)
  };
}
