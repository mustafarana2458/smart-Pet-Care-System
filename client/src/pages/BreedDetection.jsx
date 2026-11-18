/**
 * AI Breed Detection page.
 * Upload a photo → the API forwards it to the AI service → show species, breed, confidence
 * and top 3. Results are saved to the user's history and can become (or update) a pet profile.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, Image as ImageIcon, AlertTriangle, CheckCircle2, WifiOff, RefreshCw } from 'lucide-react'
import { detectionsApi } from '../api/detections'
import DetectionResult from '../components/detection/DetectionResult'
import DetectionBreedHealth from '../components/breeds/DetectionBreedHealth'
import DetectionHistory from '../components/detection/DetectionHistory'
import ApplyToPetDialog from '../components/detection/ApplyToPetDialog'
import PetFormModal from '../components/pets/PetFormModal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { Spinner } from '../components/ui/States'
import usePageTitle from '../hooks/usePageTitle'

const MAX_MB = 5
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PAGE_SIZE = 12

export default function BreedDetection() {
  usePageTitle('Breed Detection')
  const galleryRef = useRef(null)
  const cameraRef = useRef(null)

  const [aiStatus, setAiStatus] = useState(null) // 'ready' | 'loading' | 'error' | 'offline'
  const [dragging, setDragging] = useState(false)
  const [preview, setPreview] = useState(null)   // local object URL while detecting
  const [detecting, setDetecting] = useState(false)
  const [error, setError] = useState(null)       // { code, message }
  const [current, setCurrent] = useState(null)   // detection being shown
  const [notice, setNotice] = useState(null)     // { text, petId }

  const [history, setHistory] = useState({ items: [], page: 0, pages: 1, total: 0, loading: true, error: '' })
  const [createFor, setCreateFor] = useState(null)
  const [applyFor, setApplyFor] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // ── AI service status ──
  const checkStatus = useCallback(() => {
    detectionsApi.status().then(({ status }) => setAiStatus(status)).catch(() => setAiStatus('offline'))
  }, [])
  useEffect(() => { checkStatus() }, [checkStatus])

  // ── history ──
  const loadHistory = useCallback(async (page = 1) => {
    setHistory((h) => ({ ...h, loading: true, error: '' }))
    try {
      const res = await detectionsApi.list(page, PAGE_SIZE)
      setHistory((h) => ({
        // De-duplicate: new detections added at the top shift the server's pages
        items: page === 1
          ? res.detections
          : [...h.items, ...res.detections.filter((d) => !h.items.some((x) => x.id === d.id))],
        page: res.page, pages: res.pages, total: res.total, loading: false, error: '',
      }))
    } catch (err) {
      setHistory((h) => ({ ...h, loading: false, error: err.message }))
    }
  }, [])
  useEffect(() => { loadHistory(1) }, [loadHistory])

  /** Replace a detection everywhere it is shown (after linking it to a pet). */
  const updateDetection = (d) => {
    setCurrent((c) => (c?.id === d.id ? d : c))
    setHistory((h) => ({ ...h, items: h.items.map((x) => (x.id === d.id ? d : x)) }))
  }

  // ── detection ──
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const handleFile = async (file) => {
    if (!file) return
    setNotice(null)
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError({ code: 'BAD_FILE', message: 'Please choose a JPG, PNG or WebP image.' })
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError({ code: 'BAD_FILE', message: `Image is too large. Maximum size is ${MAX_MB} MB.` })
      return
    }

    setError(null)
    setCurrent(null)
    setPreview(URL.createObjectURL(file))
    setDetecting(true)
    try {
      const { detection } = await detectionsApi.detect(file)
      setCurrent(detection)
      setHistory((h) => ({ ...h, items: [detection, ...h.items], total: h.total + 1 }))
      setAiStatus('ready')
    } catch (err) {
      const code = err.status === 422 ? 'NOT_A_PET' : err.status === 503 ? 'AI_OFFLINE' : 'ERROR'
      setError({ code, message: err.message })
      if (code === 'AI_OFFLINE') checkStatus()
    } finally {
      setDetecting(false)
    }
  }

  const onInputChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow choosing the same file again
    handleFile(file)
  }

  const reset = () => { setCurrent(null); setError(null); setPreview(null); setNotice(null) }

  // ── create pet from result ──
  const createDefaults = useMemo(
    () => (createFor ? { type: createFor.species, breed: createFor.breed.slice(0, 60) } : undefined),
    [createFor]
  )
  const submitCreate = async (values, opts) => {
    const res = await detectionsApi.createPet(createFor.id, values, opts)
    updateDetection(res.detection)
    return res
  }
  const onPetCreated = (pet) => {
    setCreateFor(null)
    setNotice({ text: `Pet profile "${pet.name}" created.`, petId: pet.id })
  }

  // ── apply to existing pet ──
  const onApplied = ({ pet, detection }) => {
    updateDetection(detection)
    setApplyFor(null)
    setNotice({ text: `${pet.name} updated to ${pet.breed}.`, petId: pet.id })
  }

  // ── delete ──
  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await detectionsApi.remove(deleteTarget.id)
      setHistory((h) => ({ ...h, items: h.items.filter((x) => x.id !== deleteTarget.id), total: h.total - 1 }))
      if (current?.id === deleteTarget.id) reset()
      setDeleteTarget(null)
    } catch (err) {
      setError({ code: 'ERROR', message: err.message })
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const showUpload = !current && !detecting

  return (
    <div className="p-4 sm:p-7">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-text-main">AI Breed Detection</h1>
        <p className="text-sm text-text-muted mt-0.5">Upload a photo to identify whether it's a cat or dog, and its likely breed.</p>
      </div>

      {/* AI service status */}
      {(aiStatus === 'offline' || aiStatus === 'error') && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 mb-5 text-sm text-red-700">
          <WifiOff size={18} className="shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">The AI service is not running.</p>
            <p>Breed detection is unavailable until it is started (run <code>npm run dev</code> after <code>npm run setup:ai</code>).</p>
          </div>
          <button onClick={checkStatus} className="flex items-center gap-1 text-xs font-semibold hover:underline shrink-0">
            <RefreshCw size={12} /> Check again
          </button>
        </div>
      )}
      {aiStatus === 'loading' && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 mb-5 text-sm text-amber-800">
          <Spinner size="sm" /> The AI models are still loading. This takes a few seconds after startup.
          <button onClick={checkStatus} className="ml-auto text-xs font-semibold hover:underline">Check again</button>
        </div>
      )}

      {/* Success notice */}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 mb-5 text-sm text-green-800">
          <CheckCircle2 size={16} className="shrink-0" />
          <span className="flex-1">{notice.text}</span>
          <Link to={`/pets?id=${notice.petId}`} className="font-semibold hover:underline">View pet →</Link>
        </div>
      )}

      {/* Error from the last attempt */}
      {error && !detecting && (
        <div role="alert" className={`flex items-start gap-3 rounded-xl px-4 py-3 mb-5 text-sm border
          ${error.code === 'NOT_A_PET' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
          {error.code === 'AI_OFFLINE' ? <WifiOff size={18} className="shrink-0 mt-0.5" /> : <AlertTriangle size={18} className="shrink-0 mt-0.5" />}
          <div>
            <p className="font-semibold">{error.message}</p>
            {error.code === 'NOT_A_PET' && (
              <p className="mt-0.5">Tip: use a clear, well-lit photo where one cat or dog fills most of the picture.</p>
            )}
          </div>
        </div>
      )}

      {/* Detecting */}
      {detecting && (
        <div className="card mb-6 flex flex-col sm:flex-row items-center gap-5">
          {preview && <img src={preview} alt="Selected pet" className="w-40 h-40 object-cover rounded-xl border border-border" />}
          <div className="flex flex-col items-center sm:items-start gap-2">
            <Spinner />
            <p className="text-sm font-medium text-text-soft">Analysing your photo…</p>
            <p className="text-xs text-text-muted">Checking for a cat or dog, then identifying the breed.</p>
          </div>
        </div>
      )}

      {/* Result */}
      {current && !detecting && (
        <div className="mb-6">
          <DetectionResult detection={current} onReset={reset}
            onCreatePet={() => setCreateFor(current)} onApplyToPet={() => setApplyFor(current)} />
          <DetectionBreedHealth detection={current} />
        </div>
      )}

      {/* Upload zone */}
      {showUpload && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]) }}
          onClick={() => galleryRef.current?.click()}
          className={`upload-zone border-2 border-dashed rounded-xl p-8 sm:p-12 text-center mb-6 cursor-pointer
                      ${dragging ? 'border-mid bg-cream' : 'border-sage bg-cream-light'}`}>
          <div className="text-5xl mb-4">📤</div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-text-main mb-2">
            Drag & drop your pet's photo here
          </h2>
          <p className="text-sm text-text-muted mb-6">or choose one of the options below</p>
          <div className="flex gap-3 justify-center flex-wrap">
            <button onClick={(e) => { e.stopPropagation(); galleryRef.current?.click() }}
              className="flex items-center gap-2 bg-dark text-cream text-sm font-semibold px-6 py-2.5 rounded-xl hover:bg-mid transition-colors">
              <ImageIcon size={15} /> Browse Gallery
            </button>
            <button onClick={(e) => { e.stopPropagation(); cameraRef.current?.click() }}
              className="flex items-center gap-2 border border-dark text-dark text-sm font-semibold px-6 py-2.5 rounded-xl hover:bg-cream transition-colors">
              <Camera size={15} /> Take Photo
            </button>
          </div>
          <p className="text-xs text-text-muted mt-5">JPG, PNG or WebP · max {MAX_MB} MB · one cat or dog per photo</p>
          <input ref={galleryRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onInputChange} />
          {/* On phones, `capture` opens the camera directly */}
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onInputChange} />
        </div>
      )}

      {/* How It Works */}
      {showUpload && (
        <div className="mb-8">
          <h2 className="font-display text-lg font-bold text-text-main mb-4">How It Works</h2>
          <div className="bg-parchment rounded-xl border border-border overflow-hidden flex flex-col sm:flex-row shadow-card">
            {[
              { n: 1, title: 'Upload a photo', sub: 'A clear photo of one cat or dog, face visible', color: 'bg-dark' },
              { n: 2, title: 'AI analysis', sub: 'Detects cat vs dog, then compares it with 118 dog and 12 cat breeds', color: 'bg-mid' },
              { n: 3, title: 'Save the result', sub: 'Create a pet profile or update one of your pets', color: 'bg-sage' },
            ].map(({ n, title, sub, color }, i) => (
              <div key={n} className={`flex-1 p-5 sm:p-6 text-center ${i < 2 ? 'border-b sm:border-b-0 sm:border-r border-border' : ''}`}>
                <div className={`w-10 h-10 ${color} rounded-full text-cream font-bold flex items-center justify-center mx-auto mb-3`}>{n}</div>
                <p className="font-semibold text-sm text-text-main mb-1">{title}</p>
                <p className="text-xs text-text-muted">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <DetectionHistory
        items={history.items}
        total={history.total}
        loading={history.loading}
        error={history.error}
        hasMore={history.page < history.pages}
        onLoadMore={() => loadHistory(history.page + 1)}
        onRetry={() => loadHistory(1)}
        onView={(d) => { setCurrent(d); setError(null); setNotice(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
        onDelete={setDeleteTarget}
        activeId={current?.id}
      />

      <PetFormModal
        open={!!createFor}
        pet={null}
        title="Create pet from result"
        defaults={createDefaults}
        defaultPhotoUrl={createFor?.imageUrl}
        onSubmit={submitCreate}
        onClose={() => setCreateFor(null)}
        onSaved={onPetCreated}
      />

      {applyFor && (
        <ApplyToPetDialog detection={applyFor} onClose={() => setApplyFor(null)} onApplied={onApplied}
          onCreateInstead={() => { setCreateFor(applyFor); setApplyFor(null) }} />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this detection?"
        message="The result and its photo will be removed from your history. Pet profiles are not affected."
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
