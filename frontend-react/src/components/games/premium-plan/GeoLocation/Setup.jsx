import React, { useState } from 'react';
import SvgEmoji from '../../../SvgEmoji';

export default function GeoLocationSetup({ value, onChange }) {
  const [newLocName, setNewLocName] = useState('');
  const [newImageUrls, setNewImageUrls] = useState({}); // key: locIndex, value: URL string input

  const minImagesRequired = value?.images_per_round || 3;

  const handleNumericChange = (field, val) => {
    onChange({
      ...value,
      [field]: Math.max(1, parseInt(val) || 1)
    });
  };

  const handleAddLocation = (e) => {
    e.preventDefault();
    const name = newLocName.trim();
    if (!name) return;

    const locations = value?.locations || [];
    onChange({
      ...value,
      locations: [...locations, { location_name: name, images: [] }]
    });
    setNewLocName('');
  };

  const handleRemoveLocation = (locIdx) => {
    const locations = value?.locations || [];
    onChange({
      ...value,
      locations: locations.filter((_, idx) => idx !== locIdx)
    });
  };

  const handleLocationNameChange = (locIdx, newName) => {
    const locations = [...(value?.locations || [])];
    locations[locIdx].location_name = newName;
    onChange({
      ...value,
      locations
    });
  };

  const handleAddFilesToLocation = (locIdx, files) => {
    if (!files || files.length === 0) return;
    const newImageUrlsList = Array.from(files).map((file) => URL.createObjectURL(file));

    const locations = [...(value?.locations || [])];
    locations[locIdx].images = [...(locations[locIdx].images || []), ...newImageUrlsList];

    onChange({
      ...value,
      locations
    });
  };

  const handleAddUrlToLocation = (locIdx) => {
    const url = (newImageUrls[locIdx] || '').trim();
    if (!url) return;

    const locations = [...(value?.locations || [])];
    locations[locIdx].images = [...(locations[locIdx].images || []), url];

    onChange({
      ...value,
      locations
    });

    setNewImageUrls({
      ...newImageUrls,
      [locIdx]: ''
    });
  };

  const handleRemoveImageFromLocation = (locIdx, imgIdx) => {
    const locations = [...(value?.locations || [])];
    locations[locIdx].images = locations[locIdx].images.filter((_, idx) => idx !== imgIdx);
    onChange({
      ...value,
      locations
    });
  };

  return (
    <div className="bg-gsc-surface p-6 rounded-2xl border border-gsc-border-subtle text-gsc-text-primary animate-fadeIn">
      <h3 className="text-lg font-black text-gsc-gold-text mb-2 flex items-center gap-2">
        GeoLocation Setup <span className="text-[10px] bg-gsc-gold-soft text-gsc-gold-text border border-amber-600/30 px-2 py-0.5 rounded uppercase font-bold">Premium</span>
      </h3>
      <p className="text-xs text-gsc-text-secondary mb-6">
        Configure geolocation game parameters and manage locations with their visual image pools.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider mb-2">
            Rounds per Player
          </label>
          <input
            type="number"
            value={value?.rounds_per_player || 2}
            onChange={(e) => handleNumericChange('rounds_per_player', e.target.value)}
            className="gsc-input font-bold"
            min="1"
            max="10"
          />
        </div>

        <div>
          <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider mb-2">
            Min. Images per Round
          </label>
          <input
            type="number"
            value={value?.images_per_round || 3}
            onChange={(e) => handleNumericChange('images_per_round', e.target.value)}
            className="gsc-input font-bold"
            min="1"
            max="10"
          />
        </div>
      </div>

      <div className="border-t border-gsc-border-subtle pt-6">
        <h4 className="text-xs font-black text-gsc-accent-text uppercase tracking-wider mb-3">
          Add New Location
        </h4>
        <form onSubmit={handleAddLocation} className="flex gap-2 mb-6">
          <input
            type="text"
            placeholder="Location Name (e.g. Chichen Itza)..."
            value={newLocName}
            onChange={(e) => setNewLocName(e.target.value)}
            className="gsc-input flex-grow font-bold"
          />
          <button
            type="submit"
            className="gsc-btn-primary px-6 text-xs uppercase tracking-wider shrink-0"
          >
            Add Location
          </button>
        </form>

        <h4 className="text-xs font-black text-gsc-accent-text uppercase tracking-wider mb-3">
          Configured Locations ({value?.locations?.length || 0})
        </h4>

        <div className="space-y-4 max-h-[460px] overflow-y-auto gsc-inset p-4">
          {value?.locations?.map((loc, locIdx) => {
            const currentImgCount = loc.images?.length || 0;
            const isMinMet = currentImgCount >= minImagesRequired;

            return (
              <div key={locIdx} className="gsc-card p-4 space-y-4">
                <div className="flex justify-between items-center gap-4 border-b border-gsc-border-subtle pb-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <input
                      type="text"
                      value={loc.location_name}
                      onChange={(e) => handleLocationNameChange(locIdx, e.target.value)}
                      className="gsc-input w-auto py-1.5 px-3 text-sm font-black text-gsc-accent-text"
                    />
                    {isMinMet ? (
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-gsc-success-soft text-gsc-success-text border border-emerald-600/35">
                        <span className="inline-flex items-center gap-1"><SvgEmoji name="check" /> {currentImgCount} / {minImagesRequired} min</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-gsc-gold-soft text-gsc-gold-text border border-amber-600/35">
                        <span className="inline-flex items-center gap-1"><SvgEmoji name="warning" /> {currentImgCount} / {minImagesRequired} min</span> (Need {minImagesRequired - currentImgCount} more)
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveLocation(locIdx)}
                    className="gsc-btn-danger py-1.5 px-3 text-xs uppercase shrink-0"
                  >
                    Delete Location
                  </button>
                </div>

                <div className="space-y-3">
                  <label className="block text-[10px] font-bold text-gsc-text-muted uppercase tracking-wider">
                    Image Pool ({currentImgCount} images)
                  </label>

                  {/* VISUAL IMAGE TILES GRID */}
                  <div className="flex flex-wrap gap-3 items-center">
                    {/* UPLOAD TILE (LIKE PROFILE AVATAR PICKER) */}
                    <label className="w-20 h-20 shrink-0 rounded-xl bg-gsc-interactive hover:bg-gsc-interactive-hover border-2 border-dashed border-gsc-interactive-border hover:border-gsc-accent transition-colors flex flex-col items-center justify-center cursor-pointer text-gsc-text-secondary hover:text-gsc-accent-text group shadow-sm">
                      <span className="text-xl font-bold">+</span>
                      <span className="text-[9px] font-bold uppercase tracking-wider">Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleAddFilesToLocation(locIdx, e.target.files)}
                        className="hidden"
                      />
                    </label>

                    {/* IMAGES LIST */}
                    {loc.images?.map((img, imgIdx) => (
                      <div
                        key={imgIdx}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-gsc-border-strong bg-gsc-inset group shrink-0 shadow-md"
                      >
                        <img
                          src={img}
                          alt={`Location ${loc.location_name} ${imgIdx + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Fallback if URL is broken
                            e.target.onerror = null;
                            e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="%2394a3b8" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
                          }}
                        />
                        <span className="absolute bottom-1 left-1 bg-black/75 backdrop-blur-xs text-white text-[9px] px-1.5 py-0.5 rounded font-mono font-bold">
                          #{imgIdx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveImageFromLocation(locIdx, imgIdx)}
                          className="absolute top-1 right-1 bg-rose-600/90 hover:bg-rose-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition-all opacity-0 group-hover:opacity-100 shadow cursor-pointer"
                          title="Remove Image"
                        >
                          <SvgEmoji name="close" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* OPTIONAL IMAGE URL INPUT ROW */}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Or paste image URL (https://...)..."
                      value={newImageUrls[locIdx] || ''}
                      onChange={(e) => setNewImageUrls({ ...newImageUrls, [locIdx]: e.target.value })}
                      className="gsc-input flex-grow py-2 px-3 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddUrlToLocation(locIdx)}
                      className="gsc-btn-primary py-2 px-4 text-[11px] uppercase tracking-wider shrink-0"
                    >
                      Add URL
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {(!value?.locations || value.locations.length === 0) && (
            <p className="text-xs text-gsc-text-muted py-4 text-center">No locations created yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function serialize(value) {
  return {
    game: 'GeoLocation',
    roundsPerPlayer: value?.rounds_per_player || 2,
    imagesPerRound: value?.images_per_round || 3,
    locations: (value?.locations || []).map(loc => ({
      locationName: loc.location_name,
      images: loc.images || []
    }))
  };
}
