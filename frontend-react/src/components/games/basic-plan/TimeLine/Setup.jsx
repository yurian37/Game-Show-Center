import React, { useState } from 'react';
import SvgEmoji from '../../../SvgEmoji';

const formatYear = (year) => {
  const y = parseInt(year, 10);
  if (isNaN(y)) return '';
  if (y < 0) return `${Math.abs(y)} BC`;
  return `${y} AD`;
};

export default function TimeLineSetup({ value, onChange, numPlayers, players }) {
  const events = value?.events || [];

  const [newTitle, setNewTitle] = useState('');
  const [newYear, setNewYear] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [search, setSearch] = useState('');

  const [timelineError, setTimelineError] = useState('');

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || newYear === '' || isNaN(parseInt(newYear, 10))) {
      setTimelineError('Please provide a valid milestone title and numerical year.');
      return;
    }
    setTimelineError('');

    const newEvent = {
      id: `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: newTitle.trim(),
      year: parseInt(newYear, 10),
      description: newDesc.trim()
    };

    const updated = [...events, newEvent];
    onChange({
      ...value,
      events: updated
    });

    setNewTitle('');
    setNewYear('');
    setNewDesc('');
  };

  const handleRemoveEvent = (idToRemove) => {
    if (events.length <= 3) {
      setTimelineError('At least 3 timeline events are required for a match.');
      return;
    }
    setTimelineError('');
    const updated = events.filter((ev) => ev.id !== idToRemove);
    onChange({
      ...value,
      events: updated
    });
  };

  const filteredEvents = events.filter((ev) => {
    const q = search.toLowerCase();
    return (
      ev.title?.toLowerCase().includes(q) ||
      ev.description?.toLowerCase().includes(q) ||
      String(ev.year).includes(q)
    );
  });

  return (
    <div className="bg-gsc-surface p-6 rounded-2xl border border-gsc-border-subtle animate-fadeIn text-gsc-text-primary">
      <div className="flex items-center gap-3 mb-2">
        <span className="text-2xl flex items-center justify-center"><SvgEmoji name="hourglass" /></span>
        <h3 className="text-xl font-black text-gsc-gold-text">TimeLine Settings</h3>
      </div>
      <p className="text-xs text-gsc-text-secondary mb-6">
        Chronological educational game without predefined rounds: the game concludes once all historical milestones have been placed on the timeline. The host awards points manually in the Arena.
      </p>

      {/* Add New Event Card Form */}
      <div className="gsc-card p-5 mb-6">
        <h4 className="text-sm font-black text-gsc-gold-text uppercase tracking-wide mb-3 flex items-center gap-2">
          <SvgEmoji name="plus" className="mr-1" /> Add Historical Milestone
        </h4>
        <form onSubmit={handleAddEvent} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-gsc-text-muted uppercase mb-1">Milestone Title</label>
              <input
                type="text"
                placeholder="e.g. Galileo's Telescope"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="gsc-input"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gsc-text-muted uppercase mb-1">Year (e.g. -500 or 1609)</label>
              <input
                type="number"
                placeholder="1609"
                value={newYear}
                onChange={(e) => setNewYear(e.target.value)}
                className="gsc-input font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gsc-text-muted uppercase mb-1">Description / Clue</label>
            <input
              type="text"
              placeholder="e.g. First astronomical observations with a refracting telescope..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="gsc-input"
            />
          </div>

          <div className="flex flex-col items-end pt-1 gap-2">
            {timelineError && <p className="text-gsc-danger-text text-xs font-semibold">{timelineError}</p>}
            <button
              type="submit"
              className="gsc-btn-gold px-5 py-2 text-xs uppercase tracking-wider"
            >
              Save Milestone
            </button>
          </div>
        </form>
      </div>

      {/* Events Bank List */}
      <div className="border-t border-gsc-border-subtle pt-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h4 className="text-sm font-black text-gsc-text-primary">
              Milestone Bank ({events.length} items configured)
            </h4>
            <span className="text-[11px] text-gsc-text-muted">All items will be utilized during the match.</span>
          </div>

          <input
            type="text"
            placeholder="Search milestone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="gsc-input sm:!w-64 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
          {filteredEvents.map((ev) => (
            <div
              key={ev.id}
              className="gsc-inset p-3.5 flex items-start justify-between gap-3"
            >
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-gsc-gold-soft border border-gsc-gold/45 text-gsc-gold-text font-mono text-xs font-black">
                    {formatYear(ev.year)}
                  </span>
                </div>
                <h5 className="text-sm font-bold text-gsc-text-primary">{ev.title}</h5>
                <p className="text-xs text-gsc-text-secondary line-clamp-2">{ev.description}</p>
              </div>

              <button
                type="button"
                onClick={() => handleRemoveEvent(ev.id)}
                className="gsc-touch-target rounded-lg bg-gsc-danger-soft text-gsc-danger-text hover:bg-gsc-danger hover:text-white border border-gsc-danger/35 transition-colors text-xs cursor-pointer inline-flex items-center justify-center shrink-0"
                title="Delete milestone"
                aria-label={`Delete milestone ${ev.title}`}
              >
                <SvgEmoji name="trash" />
              </button>
            </div>
          ))}
          {filteredEvents.length === 0 && (
            <div className="col-span-full py-8 text-center text-xs text-gsc-text-muted italic">
              No milestones match your search.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}