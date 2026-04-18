// Add a new food to the personal DB (when AI doesn't know it yet... err, when YOU haven't taught it yet)
import { supabase } from '../../lib/supabase.js';

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  try {
    const body = await req.json();
    const { name, aliases = [], unit, unit_qty = 1, kcal, protein = 0, carbs = 0, fat = 0, fiber = 0 } = body;
    if (!name || !unit || kcal == null) {
      return json({ error: 'name, unit, kcal required' }, 400);
    }
    const { data, error } = await supabase
      .from('foods')
      .insert({ name: name.toLowerCase().trim(), aliases, unit, unit_qty, kcal, protein, carbs, fat, fiber })
      .select().single();
    if (error) throw error;
    return json({ status: 'ok', food: data });
  } catch (e) {
    return json({ error: e.message }, 500);
  }
};

function json(o, s = 200) {
  return new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
}
