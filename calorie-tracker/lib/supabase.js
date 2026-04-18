import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

export async function uploadPhoto(buffer, filename, contentType = 'image/jpeg') {
  const path = `${new Date().toISOString().slice(0, 10)}/${Date.now()}-${filename}`;
  const { data, error } = await supabase.storage
    .from('meal-photos')
    .upload(path, buffer, { contentType, upsert: false });
  if (error) throw error;
  const { data: pub } = supabase.storage.from('meal-photos').getPublicUrl(path);
  return pub.publicUrl;
}
