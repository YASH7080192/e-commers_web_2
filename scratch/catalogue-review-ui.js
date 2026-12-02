(() => {
  'use strict';
  const storageKey = 'pjpw-catalogue-review-v1';
  let saved = {};
  let storageAvailable = true;
  try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch { storageAvailable = false; }
  const cards = [...document.querySelectorAll('.product-review')];
  const saveLocal = () => {
    try { localStorage.setItem(storageKey, JSON.stringify(saved)); return true; }
    catch { storageAvailable = false; return false; }
  };
  const valueOf = card => Object.fromEntries([...card.querySelectorAll('[data-field]')].map(input => [input.dataset.field, input.value.trim()]));
  for (const card of cards) {
    const name = card.dataset.product;
    const status = card.querySelector('.review-status');
    const checkbox = card.querySelector('[data-confirm]');
    const existing = saved[name];
    if (existing && existing.id === card.dataset.id && existing.fields) {
      for (const input of card.querySelectorAll('[data-field]')) if (typeof existing.fields[input.dataset.field] === 'string') input.value = existing.fields[input.dataset.field];
      checkbox.checked = existing.confirmed === true;
      status.textContent = checkbox.checked ? 'Confirmed in this browser; share the summary in chat.' : 'Draft saved locally; not confirmed.';
    }
    for (const input of card.querySelectorAll('[data-field]')) input.addEventListener('input', () => {
      checkbox.checked = false;
      delete saved[name];
      saveLocal();
      status.textContent = 'Changes not saved; review confirmation cleared.';
    });
    checkbox.addEventListener('change', () => {
      delete saved[name];
      saveLocal();
      status.textContent = 'Decision not saved yet.';
    });
    card.querySelector('[data-save]').addEventListener('click', () => {
      const fields = valueOf(card);
      const price = Number(fields.price), stock = Number(fields.stock);
      if (!fields.name || !fields.category || !fields.description || !fields.seoTitle || !fields.price || !Number.isFinite(price) || price <= 0 || !fields.stock || !Number.isInteger(stock) || stock < 0) {
        status.textContent = 'Enter a name, category, description, SEO title, valid price and whole-number stock before saving.';
        return;
      }
      saved[name] = {id:card.dataset.id, fields, confirmed:checkbox.checked, savedAt:new Date().toISOString()};
      if (!saveLocal()) status.textContent = 'Browser storage unavailable; decision cannot be saved. The summary is available for this session.';
      else status.textContent = checkbox.checked ? 'Confirmed in this browser; share the summary in chat.' : 'Draft saved locally; not confirmed.';
    });
  }
  document.querySelector('#make-summary').addEventListener('click', () => {
    const decisions = cards.map(card => {
      const entry = saved[card.dataset.product];
      return {existingName:card.dataset.product, productId:card.dataset.id, status:entry?.confirmed ? 'owner-confirmed locally' : entry ? 'draft only' : 'not reviewed', proposed:entry?.fields ?? valueOf(card)};
    });
    document.querySelector('#review-summary').value = JSON.stringify({note:'Local review only. No production database or images have been changed. Separate approval is required before any production write.', decisions}, null, 2);
    document.querySelector('#summary-status').textContent = storageAvailable ? 'Summary ready to copy into chat.' : 'Summary ready for this session; browser storage is unavailable.';
  });
})();
