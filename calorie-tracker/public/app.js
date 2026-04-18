// CalorieBro — log meal page
const $ = (id) => document.getElementById(id);
let currentMeal = null;
let photoBase64 = null;
let photoMime = null;
let pendingText = '';
let pendingMatched = [];
let pendingUnknowns = [];
let currentUnknownIdx = 0;

// --- Photo handling ---
$('pickPhoto').addEventListener('click', () => $('photoInput').click());
$('photoInput').addEventListener('change', handlePhoto);
$('clearPhoto').addEventListener('click', () => {
  photoBase64 = null;
  photoMime = null;
  $('preview').classList.add('hidden');
  $('preview').src = '';
  $('clearPhoto').classList.add('hidden');
  $('photoInput').value = '';
});

async function handlePhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  photoMime = file.type;
  // Compress to max 1024px width to keep upload fast
  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  const maxW = 1024;
  const scale = Math.min(1, maxW / img.width);
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
  photoBase64 = dataUrl.split(',')[1];
  $('preview').src = dataUrl;
  $('preview').classList.remove('hidden');
  $('clearPhoto').classList.remove('hidden');
}

function loadImage(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = r.result;
    };
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

// --- Meal type chips ---
document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    currentMeal = chip.dataset.meal;
  });
});

// --- Log meal flow ---
$('logBtn').addEventListener('click', submitMeal);

async function submitMeal() {
  const text = $('text').value.trim();
  if (!text) {
    showResult('Type what you ate first, bro.', 'err');
    return;
  }
  $('logBtn').disabled = true;
  $('logBtn').textContent = 'Logging…';

  try {
    const resp = await fetch('/api/log-meal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        text,
        meal_type: currentMeal,
        photo_base64: photoBase64,
        photo_mime: photoMime
      })
    });
    const data = await resp.json();

    if (data.status === 'needs_info') {
      // Queue up teaching flow for each unknown
      pendingText = text;
      pendingMatched = data.matched;
      pendingUnknowns = data.unknowns;
      currentUnknownIdx = 0;
      openUnknownModal();
      return;
    }

    if (data.error) {
      showResult(`Error: ${data.error}`, 'err');
      return;
    }

    renderResult(data);
    $('text').value = '';
    if (!photoBase64) currentMeal = null;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    $('clearPhoto').click();
  } catch (e) {
    showResult(`Network error: ${e.message}`, 'err');
  } finally {
    $('logBtn').disabled = false;
    $('logBtn').textContent = 'Log meal';
  }
}

function renderResult(data) {
  const t = data.totals;
  const items = data.meal.items.map(i =>
    `<div>• ${i.qty} ${i.unit} ${i.name} <span class="muted">— ${Math.round(i.kcal)} kcal</span></div>`
  ).join('');
  $('result').classList.remove('hidden', 'err', 'warn');
  $('result').innerHTML = `
    <h3>✅ Logged</h3>
    <div class="items">${items}</div>
    <div class="totals">
      <div>kcal<strong>${Math.round(t.kcal)}</strong></div>
      <div>P<strong>${t.p.toFixed(0)}g</strong></div>
      <div>C<strong>${t.c.toFixed(0)}g</strong></div>
      <div>F<strong>${t.f.toFixed(0)}g</strong></div>
      <div>Fiber<strong>${t.fiber.toFixed(0)}g</strong></div>
    </div>
  `;
}

function showResult(msg, cls = '') {
  $('result').classList.remove('hidden', 'err', 'warn');
  if (cls) $('result').classList.add(cls);
  $('result').innerHTML = `<h3>${msg}</h3>`;
}

// --- Unknown food teaching flow ---
function openUnknownModal() {
  const u = pendingUnknowns[currentUnknownIdx];
  if (!u) { finishAfterTeaching(); return; }
  $('unknownName').textContent = `"${u.raw}" — I don't know this yet.`;
  $('nfUnit').value = u.unit || '';
  $('nfQty').value = 1;
  $('nfKcal').value = '';
  $('nfP').value = 0;
  $('nfC').value = 0;
  $('nfF').value = 0;
  $('nfFiber').value = 0;
  $('unknownModal').classList.remove('hidden');
}

$('saveFoodBtn').addEventListener('click', async () => {
  const u = pendingUnknowns[currentUnknownIdx];
  const payload = {
    name: u.name,
    unit: $('nfUnit').value.trim() || 'piece',
    unit_qty: parseFloat($('nfQty').value) || 1,
    kcal: parseFloat($('nfKcal').value) || 0,
    protein: parseFloat($('nfP').value) || 0,
    carbs: parseFloat($('nfC').value) || 0,
    fat: parseFloat($('nfF').value) || 0,
    fiber: parseFloat($('nfFiber').value) || 0
  };
  if (!payload.kcal) { alert('Enter kcal'); return; }

  try {
    const r = await fetch('/api/add-food', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await r.json();
    if (d.error) { alert(d.error); return; }
    currentUnknownIdx++;
    $('unknownModal').classList.add('hidden');
    if (currentUnknownIdx < pendingUnknowns.length) {
      openUnknownModal();
    } else {
      finishAfterTeaching();
    }
  } catch (e) {
    alert(`Error: ${e.message}`);
  }
});

$('cancelFoodBtn').addEventListener('click', () => {
  $('unknownModal').classList.add('hidden');
  showResult('Cancelled — nothing logged. Add the missing food and try again.', 'warn');
});

async function finishAfterTeaching() {
  // Re-submit the original meal now that DB has all foods
  $('logBtn').click();
}
