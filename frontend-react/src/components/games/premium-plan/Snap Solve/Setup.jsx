import React, { useState, useMemo } from 'react';
import SvgEmoji from '../../../SvgEmoji';

export const AVAILABLE_FILTERS = [
  { id: 'displacement', label: 'Displacement', icon: 'wave', desc: 'Sine wave coordinate distortion' },
  { id: 'swirl', label: 'Swirl', icon: 'vortex', desc: 'Spiral twist and vortex rotation' },
  { id: 'pixelate', label: 'Pixelate', icon: 'bricks', desc: 'Chunky mosaic pixel blocks' },
  { id: 'blur', label: 'Blur', icon: 'fog', desc: 'Progressive visual softening' }
];

function normalizePool(rawPool) {
  if (!Array.isArray(rawPool)) return [];
  return rawPool.map((item) => {
    if (typeof item === 'string') {
      return { image: item, text: '' };
    }
    return {
      image: item?.image || item?.url || '',
      text: item?.text ?? item?.answer ?? item?.name ?? ''
    };
  });
}

function cleanFileNameToLabel(fileName) {
  return fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function SnapSolveSetup({ value, onChange }) {
  const [newUrl, setNewUrl] = useState('');
  const [newText, setNewText] = useState('');
  const [addError, setAddError] = useState('');

  const mediaPool = useMemo(() => normalizePool(value?.media_pool), [value?.media_pool]);

  const selectedFilters = Array.isArray(value?.selected_filters) && value.selected_filters.length > 0
    ? value.selected_filters
    : ['displacement', 'swirl', 'pixelate', 'blur'];

  const duplicateKeys = useMemo(() => {
    const counts = new Map();
    for (const item of mediaPool) {
      const k = (item.text || '').trim().toLowerCase();
      if (!k) continue;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    const dups = new Set();
    for (const [k, c] of counts.entries()) {
      if (c > 1) dups.add(k);
    }
    return dups;
  }, [mediaPool]);

  const missingTextCount = useMemo(
    () => mediaPool.filter((item) => !(item.text || '').trim()).length,
    [mediaPool]
  );

  const handleRoundsChange = (val) => {
    onChange({
      ...value,
      rounds_per_player: Math.max(1, parseInt(val) || 1)
    });
  };

  const handleToggleFilter = (filterId) => {
    let updated;
    if (selectedFilters.includes(filterId)) {
      if (selectedFilters.length <= 1) return; // Prevent deselecting all
      updated = selectedFilters.filter((f) => f !== filterId);
    } else {
      updated = [...selectedFilters, filterId];
    }
    onChange({
      ...value,
      selected_filters: updated
    });
  };

  const handleAddFiles = (files) => {
    if (!files || files.length === 0) return;
    setAddError('');
    const existingKeys = new Set(
      mediaPool.map((item) => (item.text || '').trim().toLowerCase()).filter(Boolean)
    );

    const added = Array.from(files).map((file) => {
      const baseLabel = cleanFileNameToLabel(file.name);
      let label = baseLabel;
      if (label && existingKeys.has(label.toLowerCase())) {
        let suffix = 2;
        while (existingKeys.has(`${baseLabel} ${suffix}`.toLowerCase())) {
          suffix++;
        }
        label = `${baseLabel} ${suffix}`;
      }
      if (label) existingKeys.add(label.toLowerCase());
      return {
        image: URL.createObjectURL(file),
        text: label
      };
    });

    onChange({
      ...value,
      media_pool: [...mediaPool, ...added]
    });
  };

  const handleAddUrl = (e) => {
    if (e) e.preventDefault();
    const url = newUrl.trim();
    const text = newText.trim();
    if (!url) return;

    if (!text) {
      setAddError('Please enter an identifying text (answer) for this image.');
      return;
    }

    const exists = mediaPool.some(
      (item) => (item.text || '').trim().toLowerCase() === text.toLowerCase()
    );
    if (exists) {
      setAddError(`"${text}" already exists. Two images cannot have the same identifying text.`);
      return;
    }

    setAddError('');
    onChange({
      ...value,
      media_pool: [...mediaPool, { image: url, text }]
    });
    setNewUrl('');
    setNewText('');
  };

  const handleTextChange = (indexToEdit, updatedText) => {
    const nextPool = mediaPool.map((item, idx) =>
      idx === indexToEdit ? { ...item, text: updatedText } : item
    );
    onChange({
      ...value,
      media_pool: nextPool
    });
  };

  const handleRemoveItem = (indexToRemove) => {
    onChange({
      ...value,
      media_pool: mediaPool.filter((_, idx) => idx !== indexToRemove)
    });
  };

  return (
    <div className="bg-gsc-surface p-6 rounded-2xl border border-gsc-border-subtle text-gsc-text-primary animate-fadeIn">
      <h3 className="text-lg font-black text-gsc-gold-text mb-2 flex items-center gap-2">
        Snap Solve Setup <span className="text-[10px] bg-gsc-gold-soft text-gsc-gold-text border border-amber-600/30 px-2 py-0.5 rounded uppercase font-bold">Premium</span>
      </h3>
      <p className="text-xs text-gsc-text-secondary mb-6">
        Configure rounds per player, distortion filters, and the mystery image pool. Each image must have a unique identifying text (no two images may share the same text).
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* ROUNDS PER PLAYER */}
        <div className="w-full">
          <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider mb-2">
            Rounds per Player
          </label>
          <input
            type="number"
            value={value?.rounds_per_player || 2}
            onChange={(e) => handleRoundsChange(e.target.value)}
            className="gsc-input font-bold"
            min="1"
            max="20"
          />
          <span className="text-[10px] text-gsc-text-muted mt-1 block">
            Total required images = Contestants × Rounds
          </span>
        </div>

        {/* FILTERS MULTI-SELECT */}
        <div className="w-full">
          <div className="flex justify-between items-center mb-2">
            <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider">
              Available Distortion Filters ({selectedFilters.length} active)
            </label>
            <span className="text-[10px] font-bold text-gsc-gold-text">
              Minimum 1 selected
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {AVAILABLE_FILTERS.map((f) => {
              const isChecked = selectedFilters.includes(f.id);
              return (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => handleToggleFilter(f.id)}
                  aria-pressed={isChecked}
                  className={`gsc-interactive-card flex items-center gap-2.5 p-2.5 text-left ${
                    isChecked
                      ? 'bg-gsc-accent-soft border-2 border-gsc-accent text-gsc-text-primary'
                      : 'text-gsc-text-secondary'
                  }`}
                >
                  <span className="shrink-0 text-gsc-accent-text"><SvgEmoji name={f.icon} size={18} /></span>
                  <div className="min-w-0">
                    <span className="text-xs font-bold block truncate text-gsc-text-primary">{f.label}</span>
                    <span className="text-[9px] text-gsc-text-muted block truncate">{f.desc}</span>
                  </div>
                  <span className={`ml-auto text-xs font-bold ${isChecked ? 'text-gsc-accent-text' : 'text-gsc-text-muted'}`}>
                    {isChecked ? <SvgEmoji name="check" /> : <SvgEmoji name="circle-outline" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-gsc-border-subtle pt-6">
        <div className="flex justify-between items-center mb-3 gap-2 flex-wrap">
          <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider">
            Image &amp; Answer Pool ({mediaPool.length} images)
          </label>
          <span className="text-[10px] font-bold text-gsc-accent-text bg-gsc-accent-soft px-2.5 py-1 rounded-md border border-indigo-500/30">
            <SvgEmoji name="image" className="mr-1.5 inline" /> Unique Text Required Per Image
          </span>
        </div>

        {/* VALIDATION ALERTS */}
        {(duplicateKeys.size > 0 || missingTextCount > 0) && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-400 text-xs font-bold flex flex-col gap-1">
            {duplicateKeys.size > 0 && (
              <span><SvgEmoji name="warning" className="mr-1 inline" /> Duplicate identifying text detected. Two images cannot have the same text.</span>
            )}
            {missingTextCount > 0 && (
              <span><SvgEmoji name="warning" className="mr-1 inline" /> {missingTextCount} image(s) are missing their identifying text.</span>
            )}
          </div>
        )}

        {/* INPUT VIA URL + TEXT */}
        <form onSubmit={handleAddUrl} className="grid grid-cols-1 md:grid-cols-[1fr_220px_auto] gap-2 mb-2">
          <input
            type="text"
            placeholder="Paste direct image URL (https://...)..."
            value={newUrl}
            onChange={(e) => { setNewUrl(e.target.value); setAddError(''); }}
            className="gsc-input text-xs font-bold"
          />
          <input
            type="text"
            placeholder="Identifying text (answer)..."
            value={newText}
            onChange={(e) => { setNewText(e.target.value); setAddError(''); }}
            className="gsc-input text-xs font-bold"
          />
          <button
            type="submit"
            className="gsc-btn-primary px-5 text-xs uppercase tracking-wider shrink-0"
          >
            Add Entry
          </button>
        </form>

        {addError && (
          <p className="text-xs font-bold text-rose-400 mb-3">{addError}</p>
        )}

        {/* VISUAL IMAGE + TEXT TILES GRID */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[380px] overflow-y-auto gsc-inset p-4 mt-3">
          {/* UPLOAD TILE */}
          <label className="min-h-[152px] rounded-xl bg-gsc-interactive hover:bg-gsc-interactive-hover border-2 border-dashed border-gsc-interactive-border hover:border-gsc-accent transition-colors flex flex-col items-center justify-center cursor-pointer text-gsc-text-secondary hover:text-gsc-accent-text group shadow-sm p-2 text-center">
            <span className="text-2xl font-bold">+</span>
            <span className="text-[10px] font-bold uppercase tracking-wider">Upload Image</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleAddFiles(e.target.files)}
              className="hidden"
            />
          </label>

          {/* IMAGE + TEXT CARDS */}
          {mediaPool.map((item, idx) => {
            const trimmed = (item.text || '').trim();
            const isEmpty = !trimmed;
            const isDuplicate = !isEmpty && duplicateKeys.has(trimmed.toLowerCase());
            const hasError = isEmpty || isDuplicate;

            return (
              <div
                key={idx}
                className={`relative rounded-xl overflow-hidden border bg-gsc-card group shadow-md flex flex-col ${
                  hasError ? 'border-rose-500 ring-1 ring-rose-500/40' : 'border-gsc-border-strong'
                }`}
              >
                <div className="relative w-full h-24 bg-black/30 overflow-hidden">
                  <img
                    src={item.image}
                    alt={trimmed || `Snap Solve #${idx + 1}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="%2394a3b8" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
                    }}
                  />
                  <span className="absolute bottom-1 left-1 bg-black/75 backdrop-blur-xs text-white text-[9px] px-1.5 py-0.5 rounded font-mono font-bold">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="absolute top-1 right-1 bg-rose-600/90 hover:bg-rose-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition-all opacity-0 group-hover:opacity-100 shadow cursor-pointer"
                    title="Remove Image"
                  >
                    <SvgEmoji name="close" />
                  </button>
                </div>

                <div className="p-2 flex flex-col gap-1">
                  <input
                    type="text"
                    value={item.text}
                    onChange={(e) => handleTextChange(idx, e.target.value)}
                    placeholder="Answer text..."
                    className={`gsc-input text-[11px] font-bold py-1 px-2 ${
                      hasError ? 'border-rose-500 focus:border-rose-500' : ''
                    }`}
                  />
                  {isDuplicate && (
                    <span className="text-[9px] font-bold text-rose-400">Duplicate text</span>
                  )}
                  {isEmpty && (
                    <span className="text-[9px] font-bold text-rose-400">Text required</span>
                  )}
                </div>
              </div>
            );
          })}

          {mediaPool.length === 0 && (
            <p className="text-xs text-gsc-text-muted py-4 col-span-full text-center">
              Image pool is currently empty. Click "+ Upload Image" or paste a URL and text above to add puzzle images.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function serialize(value) {
  const normalized = normalizePool(value?.media_pool).map((item) => ({
    image: (item.image || '').trim(),
    text: (item.text || '').trim()
  }));

  return {
    game: 'Snap_Solve',
    roundsPerPlayer: value?.rounds_per_player || 2,
    selectedFilters: value?.selected_filters || ['displacement', 'swirl', 'pixelate', 'blur'],
    mediaPool: normalized
  };
}
