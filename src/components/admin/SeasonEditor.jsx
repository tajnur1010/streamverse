import { Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { uid } from '../../utils/format.js';
import { cx } from '../../utils/format.js';
import ImageInput from './ImageInput.jsx';

/**
 * Editor for a series' seasons + episodes. `value` is the seasons array
 * ([{ season, episodes: [{ id, episode, title, runtime, description, videoUrl, thumbnailUrl }] }]).
 * Calls `onChange(nextSeasons)` on every edit.
 */
export default function SeasonEditor({ value = [], onChange }) {
  const seasons = value;
  const [openSeason, setOpenSeason] = useState(0);

  const patch = (next) => onChange(next);

  const addSeason = () => {
    const nextNumber = seasons.length ? Math.max(...seasons.map((s) => s.season)) + 1 : 1;
    patch([...seasons, { season: nextNumber, episodes: [] }]);
    setOpenSeason(seasons.length);
  };

  const removeSeason = (idx) => {
    patch(seasons.filter((_, i) => i !== idx));
  };

  const addEpisode = (sIdx) => {
    const season = seasons[sIdx];
    const nextEp = season.episodes.length
      ? Math.max(...season.episodes.map((e) => e.episode)) + 1
      : 1;
    const episode = {
      id: uid('ep'),
      episode: nextEp,
      title: '',
      runtime: 45,
      description: '',
      videoUrl: '',
      thumbnailUrl: '',
    };
    updateSeason(sIdx, { ...season, episodes: [...season.episodes, episode] });
  };

  const updateSeason = (sIdx, nextSeason) => {
    patch(seasons.map((s, i) => (i === sIdx ? nextSeason : s)));
  };

  const updateEpisode = (sIdx, eIdx, field, val) => {
    const season = seasons[sIdx];
    const episodes = season.episodes.map((e, i) => (i === eIdx ? { ...e, [field]: val } : e));
    updateSeason(sIdx, { ...season, episodes });
  };

  const removeEpisode = (sIdx, eIdx) => {
    const season = seasons[sIdx];
    updateSeason(sIdx, { ...season, episodes: season.episodes.filter((_, i) => i !== eIdx) });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-white">Seasons &amp; Episodes</p>
        <button
          type="button"
          onClick={addSeason}
          className="inline-flex items-center gap-1.5 rounded-lg border border-surface-600 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-brand-400 hover:text-brand-300"
        >
          <Plus size={14} /> Add season
        </button>
      </div>

      {seasons.length === 0 && (
        <p className="rounded-lg border border-dashed border-surface-600 bg-surface-900/40 px-4 py-6 text-center text-sm text-slate-500">
          No seasons yet. Add one to start building the episode list.
        </p>
      )}

      {seasons.map((season, sIdx) => {
        const open = openSeason === sIdx;
        return (
          <div key={season.season} className="overflow-hidden rounded-xl border border-surface-700/60 bg-surface-900/40">
            <div className="flex items-center justify-between gap-2 px-3 py-2.5">
              <button
                type="button"
                onClick={() => setOpenSeason(open ? -1 : sIdx)}
                className="flex flex-1 items-center gap-2 text-left text-sm font-semibold text-white"
              >
                {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                Season {season.season}
                <span className="text-xs font-normal text-slate-500">
                  ({season.episodes.length} ep{season.episodes.length !== 1 ? 's' : ''})
                </span>
              </button>
              <button
                type="button"
                onClick={() => removeSeason(sIdx)}
                className="rounded p-1.5 text-slate-500 transition hover:bg-red-500/10 hover:text-red-300"
                aria-label={`Delete season ${season.season}`}
              >
                <Trash2 size={15} />
              </button>
            </div>

            {open && (
              <div className="space-y-3 border-t border-surface-700/60 p-3">
                {season.episodes.map((ep, eIdx) => (
                  <div key={ep.id} className="rounded-lg border border-surface-700/60 bg-surface-800/50 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-brand-400">
                        Episode {ep.episode}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeEpisode(sIdx, eIdx)}
                        className="rounded p-1 text-slate-500 transition hover:bg-red-500/10 hover:text-red-300"
                        aria-label="Delete episode"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <Mini label="Episode #" >
                        <input
                          type="number"
                          min={1}
                          value={ep.episode}
                          onChange={(e) => updateEpisode(sIdx, eIdx, 'episode', Number(e.target.value))}
                          className="input"
                        />
                      </Mini>
                      <Mini label="Runtime (min)">
                        <input
                          type="number"
                          min={1}
                          value={ep.runtime}
                          onChange={(e) => updateEpisode(sIdx, eIdx, 'runtime', Number(e.target.value))}
                          className="input"
                        />
                      </Mini>
                      <Mini label="Title" full>
                        <input
                          value={ep.title}
                          onChange={(e) => updateEpisode(sIdx, eIdx, 'title', e.target.value)}
                          placeholder="Episode title"
                          className="input"
                        />
                      </Mini>
                      <Mini label="Description" full>
                        <textarea
                          value={ep.description}
                          onChange={(e) => updateEpisode(sIdx, eIdx, 'description', e.target.value)}
                          rows={2}
                          placeholder="Short synopsis"
                          className="input resize-y"
                        />
                      </Mini>
                      <Mini label="Video URL (MP4 / HLS / YouTube / Vimeo / Drive / MEGA)" full>
                        <input
                          value={ep.videoUrl}
                          onChange={(e) => updateEpisode(sIdx, eIdx, 'videoUrl', e.target.value)}
                          placeholder="episode.mp4  •  .m3u8  •  youtube.com/…  •  drive.google.com/…  •  mega.nz/…"
                          className="input"
                        />
                      </Mini>
                      <Mini label="Thumbnail" full>
                        <ImageInput
                          label=""
                          value={ep.thumbnailUrl}
                          onChange={(url) => updateEpisode(sIdx, eIdx, 'thumbnailUrl', url)}
                          folder="thumbnails"
                          aspect="video"
                          hint="Episode still (16:9). Paste a URL or upload."
                        />
                      </Mini>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => addEpisode(sIdx)}
                  className={cx(
                    'inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-surface-600 py-2.5 text-sm font-medium text-slate-300 transition hover:border-brand-400 hover:text-brand-300'
                  )}
                >
                  <Plus size={15} /> Add episode
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Mini({ label, children, full }) {
  return (
    <label className={cx('block', full && 'sm:col-span-2')}>
      <span className="mb-1 block text-xs font-medium text-slate-400">{label}</span>
      {children}
    </label>
  );
}
