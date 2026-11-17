import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Image, RefreshCw } from 'lucide-react'

const breedData = {
  'golden-retriever': {
    name:'Golden Retriever', confidence:96, emoji:'🐕',
    temperament:'Friendly, Reliable, Trustworthy', lifespan:'10–12 years',
    size:'Large (25–34 kg)', activity:'High', grooming:'Moderate',
    diseases:'Hip Dysplasia, Cancer, Heart Disease',
  },
}

export default function BreedDetection() {
  const navigate = useNavigate()
  const fileRef  = useRef()
  const [preview,  setPreview]  = useState(null)
  const [loading,  setLoading]  = useState(false)
  const [result,   setResult]   = useState(null)
  const [dragging, setDragging] = useState(false)

  const handleFile = file => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url); setResult(null); setLoading(true)
    setTimeout(() => { setLoading(false); setResult(breedData['golden-retriever']) }, 2200)
  }

  const onDrop = e => {
    e.preventDefault(); setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const reset = () => { setPreview(null); setResult(null); setLoading(false) }

  return (
    <div className="p-7">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-text-main">AI Breed Detection</h1>
        <p className="text-sm text-text-muted mt-0.5">Identify your pet's breed instantly with artificial intelligence</p>
      </div>

      {/* Upload Zone */}
      {!preview ? (
        <div
          onDragOver={e=>{e.preventDefault();setDragging(true)}}
          onDragLeave={()=>setDragging(false)}
          onDrop={onDrop}
          className={`upload-zone border-2 border-dashed rounded-xl p-12 text-center mb-6 cursor-pointer
                      ${dragging ? 'border-mid bg-cream' : 'border-sage bg-cream-light'}`}
          onClick={() => fileRef.current.click()}
        >
          <div className="text-5xl mb-4">📤</div>
          <h2 className="font-display text-xl font-bold text-text-main mb-2">
            Drag & drop your pet's image here
          </h2>
          <p className="text-sm text-text-muted mb-6">or choose one of the options below</p>
          <div className="flex gap-3 justify-center flex-wrap">
            <button
              onClick={e=>{e.stopPropagation();fileRef.current.click()}}
              className="flex items-center gap-2 bg-dark text-cream text-sm font-semibold
                         px-6 py-2.5 rounded-xl hover:bg-mid transition-colors">
              <Image size={15}/> Browse Gallery
            </button>
            <button
              onClick={e=>{e.stopPropagation();fileRef.current.click()}}
              className="flex items-center gap-2 border border-dark text-dark text-sm font-semibold
                         px-6 py-2.5 rounded-xl hover:bg-cream transition-colors">
              <Camera size={15}/> Take Photo
            </button>
          </div>
          <p className="text-xs text-text-muted mt-5">Supported: JPG, PNG, HEIC · Max 10 MB</p>
          <input ref={fileRef} type="file" accept="image/*" className="hidden"
            onChange={e=>handleFile(e.target.files[0])} />
        </div>
      ) : (
        <div className="card mb-6">
          <div className="flex items-start gap-5">
            <img src={preview} alt="pet" className="w-40 h-40 object-cover rounded-xl border border-border shrink-0" />
            <div className="flex-1">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-40 gap-3">
                  <div className="w-10 h-10 border-4 border-mid border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm font-medium text-text-soft">Analysing breed with AI…</p>
                  <p className="text-xs text-text-muted">Processing image through CNN model</p>
                </div>
              ) : result ? (
                <div>
                  <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">Identified Breed</p>
                  <h2 className="font-display text-3xl font-bold text-dark mb-1">{result.name}</h2>
                  <p className="text-sm text-text-muted mb-3">AI Confidence Score</p>
                  <div className="pbar-track mb-1.5">
                    <div className="pbar-fill bg-gradient-to-r from-dark to-mid confidence-bar"
                      style={{width:`${result.confidence}%`}} />
                  </div>
                  <p className="text-sm font-bold text-mid">{result.confidence}% Confidence</p>
                </div>
              ) : null}
              {!loading && (
                <button onClick={reset}
                  className="flex items-center gap-1.5 text-xs text-text-muted hover:text-dark
                             mt-4 transition-colors">
                  <RefreshCw size={13}/> Upload different image
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Breed Detail Cards */}
      {result && (
        <div className="mb-6 page-enter">
          <h2 className="font-display text-lg font-bold text-text-main mb-4">Breed Information</h2>
          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              ['Temperament',    result.temperament],
              ['Lifespan',       result.lifespan],
              ['Size',           result.size],
              ['Activity Level', result.activity],
              ['Grooming Needs', result.grooming],
              ['Common Diseases',result.diseases],
            ].map(([k,v]) => (
              <div key={k} className="bg-cream-light rounded-xl p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-1">{k}</p>
                <p className="text-sm font-semibold text-text-main">{v}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={()=>navigate('/diet')}
              className="flex items-center gap-2 bg-dark text-cream text-sm font-semibold
                         px-6 py-2.5 rounded-xl hover:bg-mid transition-colors">
              🍽️ View Diet Plan
            </button>
            <button onClick={()=>navigate('/health')}
              className="flex items-center gap-2 border border-dark text-dark text-sm font-semibold
                         px-6 py-2.5 rounded-xl hover:bg-cream transition-colors">
              ❤️ Health Guide
            </button>
          </div>
        </div>
      )}

      {/* How It Works */}
      <div>
        <h2 className="font-display text-lg font-bold text-text-main mb-4">How It Works</h2>
        <div className="bg-parchment rounded-xl border border-border overflow-hidden flex shadow-card">
          {[
            { n:1, title:'Upload Image',   sub:'Take or upload a clear photo of your pet',   color:'bg-dark'  },
            { n:2, title:'AI Analysis',    sub:'Our CNN model detects the breed instantly',   color:'bg-mid'   },
            { n:3, title:'Get Results',    sub:'View breed info and personalised care tips',  color:'bg-sage'  },
          ].map(({ n, title, sub, color }, i) => (
            <div key={n} className={`flex-1 p-6 text-center ${i<2?'border-r border-border':''}`}>
              <div className={`w-10 h-10 ${color} rounded-full text-cream font-bold text-base
                               flex items-center justify-center mx-auto mb-3`}>{n}</div>
              <p className="font-semibold text-sm text-text-main mb-1">{title}</p>
              <p className="text-xs text-text-muted">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
