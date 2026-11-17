/**
 * The user's past detections (newest first) with "load more", view and delete.
 */
import { Trash2, PawPrint } from 'lucide-react'
import { assetUrl } from '../../api/http'
import { PET_TYPE_EMOJI } from '../../utils/pets'
import { Spinner } from '../ui/States'

const formatDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function DetectionHistory({ items, total, loading, error, hasMore, onLoadMore, onRetry, onView, onDelete, activeId }) {
  return (
    <div>
      <h2 className="font-display text-lg font-bold text-text-main mb-4">
        Detection History {total > 0 && <span className="text-sm font-normal text-text-muted">({total})</span>}
      </h2>

      {error && (
        <div className="card text-sm text-red-600 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button onClick={onRetry} className="btn-outline !py-1.5">Retry</button>
        </div>
      )}

      {!error && items.length === 0 && !loading && (
        <div className="card text-center py-10">
          <div className="text-4xl mb-2">🔬</div>
          <p className="font-semibold text-text-main">No detections yet</p>
          <p className="text-sm text-text-muted mt-1">Your breed detection results will appear here.</p>
        </div>
      )}

      {items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {items.map((d) => (
            <div key={d.id}
              className={`card !p-3 flex gap-3 items-center ${activeId === d.id ? 'ring-2 ring-dark' : ''}`}>
              <button onClick={() => onView(d)} className="shrink-0" aria-label={`View ${d.breed} result`}>
                <img src={assetUrl(d.imageUrl)} alt="" className="w-16 h-16 rounded-lg object-cover border border-border" />
              </button>
              <button onClick={() => onView(d)} className="flex-1 min-w-0 text-left">
                <p className="text-sm font-semibold text-text-main truncate">
                  {PET_TYPE_EMOJI[d.species]} {d.breed}
                </p>
                <p className="text-xs text-text-muted">
                  {Math.round(d.confidence * 100)}% confidence{d.lowConfidence && ' · possibly mixed/local'}
                </p>
                <p className="text-[11px] text-text-muted">{formatDate(d.createdAt)}</p>
                {d.pet && (
                  <p className="text-[11px] text-mid font-medium flex items-center gap-1 truncate">
                    <PawPrint size={10} /> {d.pet.name}
                  </p>
                )}
              </button>
              <button onClick={() => onDelete(d)} aria-label="Delete detection"
                className="p-2 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 transition-colors shrink-0">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {loading && <div className="flex justify-center py-6"><Spinner /></div>}

      {hasMore && !loading && (
        <div className="text-center mt-4">
          <button onClick={onLoadMore} className="btn-outline">Load more</button>
        </div>
      )}
    </div>
  )
}
