import { supabase, uploadPhoto } from '../../lib/supabase.js';
import { parseMealText, matchFood, computeMacros } from '../../lib/parser.js';

export default async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const body = await req.json();
    const { text, meal_type, photo_base64, photo_mime, note } = body;

    if (!text || !text.trim()) {
      return json({ error: 'text is required' }, 400);
    }

    // 1. Load foods DB
    const { data: foods, error: foodsErr } = await supabase
      .from('foods').select('*');
    if (foodsErr) throw foodsErr;

    // 2. Parse input text
    const entries = parseMealText(text);

    // 3. Match each against DB
    const matched = [];
    const unknowns = [];
    for (const entry of entries) {
      const food = matchFood(entry, foods);
      if (food) {
        matched.push(computeMacros(entry, food));
      } else {
        unknowns.push(entry);
      }
    }

    // 4. If unknowns exist, return early — client prompts user for macros
    if (unknowns.length > 0) {
      return json({
        status: 'needs_info',
        matched,
        unknowns,
        message: `Need macros for: ${unknowns.map(u => u.name).join(', ')}`
      });
    }

    // 5. Upload photo if provided
    let photo_url = null;
    if (photo_base64) {
      const buf = Buffer.from(photo_base64, 'base64');
      photo_url = await uploadPhoto(buf, 'meal.jpg', photo_mime || 'image/jpeg');
    }

    // 6. Compute totals
    const totals = matched.reduce(
      (t, i) => ({
        kcal: t.kcal + i.kcal,
        p: t.p + i.p,
        c: t.c + i.c,
        f: t.f + i.f,
        fiber: t.fiber + i.fiber
      }),
      { kcal: 0, p: 0, c: 0, f: 0, fiber: 0 }
    );

    // 7. Insert meal
    const { data: meal, error: mealErr } = await supabase
      .from('meals')
      .insert({
        meal_type: meal_type || guessMealType(),
        photo_url,
        items: matched,
        total_kcal: totals.kcal,
        total_p: totals.p,
        total_c: totals.c,
        total_f: totals.f,
        total_fiber: totals.fiber,
        raw_input: text,
        note: note || null
      })
      .select()
      .single();
    if (mealErr) throw mealErr;

    // 8. Bump times_used on each food (helps "frequent foods" UI later)
    const ids = matched.map(m => m.food_id).filter(Boolean);
    if (ids.length) {
      await supabase.rpc('increment_food_usage', { food_ids: ids }).catch(() => {
        // fallback: no RPC, do it inline
        for (const id of ids) {
          supabase.from('foods').update({ times_used: supabase.raw('times_used + 1') }).eq('id', id);
        }
      });
    }

    return json({ status: 'ok', meal, totals });
  } catch (e) {
    console.error(e);
    return json({ error: e.message }, 500);
  }
};

function guessMealType() {
  const h = new Date().getUTCHours() + 5.5; // IST offset, rough
  const hr = ((h % 24) + 24) % 24;
  if (hr < 11) return 'breakfast';
  if (hr < 15) return 'lunch';
  if (hr < 18) return 'snack';
  return 'dinner';
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}
