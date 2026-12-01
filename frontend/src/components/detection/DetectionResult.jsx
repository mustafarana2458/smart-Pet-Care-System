/**
 * Shows one detection: photo, species, breed, confidence bar, top 3, the
 * "possibly a mixed or local breed" warning, and the create/update pet actions.
 */
import { Link } from 'react-router-dom'
import { AlertTriangle, HeartPulse, PawPrint, PlusCircle, RefreshCw } from 'lucide-react'
import { assetUrl } from '../../api/http'
import { PET_TYPE_EMOJI, PET_TYPE_LABEL } from '../../utils/pets'

const pct = (x) => `${Math.round(x * 100)}%`

export default function DetectionResult({ detection, onCreatePet, onApplyToPet, onReset }) {
  const { species, breed, confidence, top3, lowConfidence, pet } = detection
  return (
    <div className="card pop-in">
      <div className="flex flex-col sm:flex-row items-start gap-5">
        <img src={assetUrl(detection.imageUrl)} alt="Uploaded pet"
          className="w-full sm:w-44 h-56 sm:h-44 object-cover rounded-xl border border-border shrink-0" />

        <div className="flex-1 min-w-0 w-full">
          <div className="flex items-center gap-2 mb-2">
            <span className={`tag ${species === 'dog' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
              {PET_TYPE_EMOJI[species]} {PET_TYPE_LABEL[species]}
            </span>
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">Identified breed</p>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-dark mb-3 break-words">{breed}</h2>

          <div className="pbar-track mb-1.5">
            <div className="pbar-fill bg-gradient-to-r from-dark to-mid confidence-bar" style={{ width: pct(confidence) }} />
          </div>
          <p className="text-sm font-bold text-mid">{pct(confidence)} confidence</p>

          {lowConfidence && (
            <div className="flex items-start gap-2 mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>
                <strong>Low confidence: possibly a mixed or local breed.</strong> Many cats and dogs in Pakistan
                are mixed or local (desi) breeds that no model fully covers, so treat this as a best guess.
              </span>
            </div>
          )}

          {/* Top 3 */}
          <div className="mt-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-2">Top 3 predictions</p>
            <ol className="space-y-1.5">
              {top3.map((p, i) => (
                <li key={p.breed} className="flex items-center gap-3 text-sm">
                  <span className="w-5 text-text-muted font-semibold">{i + 1}.</span>
                  <span className="flex-1 truncate text-text-main">{p.breed}</span>
                  <span className="w-24 h-1.5 bg-cream rounded-full overflow-hidden hidden sm:block">
                    <span className="block h-full bg-mid rounded-full confidence-bar" style={{ width: pct(p.confidence) }} />
                  </span>
                  <span className="w-10 text-right text-text-soft font-medium">{pct(p.confidence)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row flex-wrap gap-3 mt-5 pt-5 border-t border-border">
        {pet && (
          <p className="text-sm text-text-soft flex items-center gap-1.5 sm:mr-auto">
            <PawPrint size={14} className="text-mid" /> Linked to <strong>{pet.name}</strong>
          </p>
        )}
        <button onClick={onCreatePet}
          className="flex items-center justify-center gap-2 bg-dark text-cream text-sm font-semibold
                     px-5 py-2.5 rounded-xl hover:bg-mid transition-colors">
          <PlusCircle size={15} /> Create pet profile
        </button>
        <button onClick={onApplyToPet}
          className="flex items-center justify-center gap-2 border border-dark text-dark text-sm font-semibold
                     px-5 py-2.5 rounded-xl hover:bg-cream transition-colors">
          <PawPrint size={15} /> Update existing pet
        </button>
        <Link to={`/health?species=${species}`}
          className="flex items-center justify-center gap-1.5 text-sm font-semibold text-mid hover:text-dark px-3 py-2.5">
          <HeartPulse size={15} /> Health guide for {species === 'dog' ? 'dogs' : 'cats'}
        </Link>
        {onReset && (
          <button onClick={onReset}
            className="flex items-center justify-center gap-1.5 text-sm text-text-muted hover:text-dark px-3 py-2.5">
            <RefreshCw size={14} /> Check another photo
          </button>
        )}
      </div>
    </div>
  )
}
