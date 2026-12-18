(function () {
  'use strict';

  const TABLE = 'client_favorites';
  let sb = null;
  let clientId = '';
  let favorites = new Set();

  function normalizeCode(value) {
    return String(value || '').trim();
  }

  async function init(options) {
    sb = options && options.sb ? options.sb : null;
    clientId = normalizeCode(options && options.clientId);
    favorites = new Set();
    if (!sb || !clientId) return favorites;

    const { data, error } = await sb
      .from(TABLE)
      .select('item_code')
      .eq('client_id', clientId);

    if (error) {
      console.warn('[Preferiti] Caricamento fallito:', error);
      return favorites;
    }

    for (const row of (data || [])) {
      const code = normalizeCode(row.item_code);
      if (code) favorites.add(code);
    }
    return favorites;
  }

  function isFavorite(itemCode) {
    return favorites.has(normalizeCode(itemCode));
  }

  function paintButton(button, itemCode) {
    if (!button) return;
    const active = isFavorite(itemCode);
    button.textContent = active ? '♥' : '♡';
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    button.title = active ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti';
    button.setAttribute('aria-label', button.title);
  }

  async function toggle(itemCode) {
    const code = normalizeCode(itemCode);
    if (!sb || !clientId || !code) {
      throw new Error('Preferiti non disponibili: sessione cliente non valida.');
    }

    if (favorites.has(code)) {
      const { error } = await sb
        .from(TABLE)
        .delete()
        .eq('client_id', clientId)
        .eq('item_code', code);
      if (error) throw error;
      favorites.delete(code);
      return false;
    }

    const { error } = await sb
      .from(TABLE)
      .insert({
        client_id: clientId,
        item_code: code,
        source: 'manual'
      });
    if (error) throw error;
    favorites.add(code);
    return true;
  }

  async function list() {
    if (!sb || !clientId) return [];
    const { data, error } = await sb
      .from(TABLE)
      .select('item_code, source, created_at')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  }

  window.PaperPrintFavorites = {
    init,
    isFavorite,
    paintButton,
    toggle,
    list
  };
})();
