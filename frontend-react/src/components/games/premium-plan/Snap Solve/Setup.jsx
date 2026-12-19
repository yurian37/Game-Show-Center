import React, { useState } from 'react';
import SvgEmoji from '../../../SvgEmoji';

export const AVAILABLE_FILTERS = [
  { id: 'displacement', label: 'Displacement', icon: 'wave', desc: 'Sine wave coordinate distortion' },
  { id: 'swirl', label: 'Swirl', icon: 'vortex', desc: 'Spiral twist and vortex rotation' },
  { id: 'pixelate', label: 'Pixelate', icon: 'bricks', desc: 'Chunky mosaic pixel blocks' },
  { id: 'blur', label: 'Blur', icon: 'fog', desc: 'Progressive visual softening' }
];

export default function SnapSolveSetup({ value, onChange }) {
  const [newUrl, setNewUrl] = useState('');

  const selectedFilters = Array.isArray(value?.selected_filters) && value.selected_filters.length > 0
    ? value.selected_filters
    : ['displacement', 'swirl', 'pixelate', 'blur'];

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
    const newImageUrls = Array.from(files).map((file) => URL.createObjectURL(file));

    const pool = value?.media_pool || [];
    onChange({
      ...value,
      media_pool: [...pool, ...newImageUrls]
    });
  };

  const handleAddUrl = (e) => {
    if (e) e.preventDefault();
    const url = newUrl.trim();
    if (!url) return;

    const pool = value?.media_pool || [];
    onChange({
      ...value,
      media_pool: [...pool, url]
    });
    setNewUrl('');
  };

  const handleRemoveItem = (indexToRemove) => {
    const pool = value?.media_pool || [];
    onChange({
      ...value,
      media_pool: pool.filter((_, idx) => idx !== indexToRemove)
    });
  };

  const mediaPool = value?.media_pool || [];

  return (
    <div className="bg-gsc-surface p-6 rounded-2xl border border-gsc-border-subtle text-gsc-text-primary animate-fadeIn">
      <h3 className="text-lg font-black text-gsc-gold-text mb-2 flex items-center gap-2">
        Snap Solve Setup <span className="text-[10px] bg-gsc-gold-soft text-gsc-gold-text border border-amber-600/30 px-2 py-0.5 rounded uppercase font-bold">Premium</span>
      </h3>
      <p className="text-xs text-gsc-text-secondary mb-6">
        Configure rounds per player, enabled visual distortion filters, and manage the mystery image clue pool.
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
            Image Pool ({mediaPool.length} images)
          </label>
          <span className="text-[10px] font-bold text-gsc-accent-text bg-gsc-accent-soft px-2.5 py-1 rounded-md border border-indigo-500/30">
            <SvgEmoji name="image" className="mr-1.5 inline" /> Visual Pool
          </span>
        </div>

        {/* INPUT VIA URL */}
        <form onSubmit={handleAddUrl} className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Paste direct image URL (https://...)..."
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            className="gsc-input flex-grow text-xs font-bold"
          />
          <button
            type="submit"
            className="gsc-btn-primary px-5 text-xs uppercase tracking-wider shrink-0"
          >
            Add URL
          </button>
        </form>

        {/* VISUAL IMAGE TILES GRID */}
        <div className="flex flex-wrap gap-3 items-center max-h-[320px] overflow-y-auto gsc-inset p-4">
          {/* UPLOAD TILE */}
          <label className="w-24 h-24 shrink-0 rounded-xl bg-gsc-interactive hover:bg-gsc-interactive-hover border-2 border-dashed border-gsc-interactive-border hover:border-gsc-accent transition-colors flex flex-col items-center justify-center cursor-pointer text-gsc-text-secondary hover:text-gsc-accent-text group shadow-sm">
            <span className="text-2xl font-bold">+</span>
            <span className="text-[9px] font-bold uppercase tracking-wider">Upload Image</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleAddFiles(e.target.files)}
              className="hidden"
            />
          </label>

          {/* IMAGES THUMBNAILS LIST */}
          {mediaPool.map((img, idx) => (
            <div
              key={idx}
              className="relative w-24 h-24 rounded-xl overflow-hidden border border-gsc-border-strong bg-gsc-card group shrink-0 shadow-md"
            >
              <img
                src={img}
                alt={`Snap Solve #${idx + 1}`}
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
          ))}

          {mediaPool.length === 0 && (
            <p className="text-xs text-gsc-text-muted py-4 w-full text-center">
              Image pool is currently empty. Click "+ Upload Image" or paste direct URLs above to add puzzle images.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function serialize(value) {
  return {
    game: 'Snap_Solve',
    roundsPerPlayer: value?.rounds_per_player || 2,
    selectedFilters: value?.selected_filters || ['displacement', 'swirl', 'pixelate', 'blur'],
    mediaPool: value?.media_pool || []
  };
}