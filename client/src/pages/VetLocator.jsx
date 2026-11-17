import { useState } from 'react'
import { Search, MapPin, Phone, Star, Navigation } from 'lucide-react'

const clinics = [
  {
    id:1, name:'Pet City Veterinary Clinic', dist:0.8, rating:4.8, reviews:156,
    address:'Main Boulevard, Gulberg III, Lahore',
    phone:'+92 42 3587 4521',
    tags:['Emergency Care','24/7 Service','Surgery'],
    open:true,
  },
  {
    id:2, name:'Lahore Veterinary Hospital', dist:1.2, rating:4.9, reviews:203,
    address:'DHA Phase 4, Lahore',
    phone:'+92 42 3523 1100',
    tags:['Pet Grooming','X-Ray','Dentistry'],
    open:true,
  },
  {
    id:3, name:'DHA Pet Clinic', dist:2.1, rating:4.5, reviews:88,
    address:'DHA Phase 6, Lahore',
    phone:'+92 42 3711 0099',
    tags:['Vaccination','Lab Tests'],
    open:false,
  },
  {
    id:4, name:'Model Town Animal Hospital', dist:2.8, rating:4.7, reviews:142,
    address:'Model Town Link Road, Lahore',
    phone:'+92 42 3516 0055',
    tags:['Surgery','Orthopaedics','Boarding'],
    open:true,
  },
]

function Stars({ rating }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} size={12}
          className={i<=Math.round(rating)?'fill-yellow-400 text-yellow-400':'text-gray-300'}/>
      ))}
    </span>
  )
}

export default function VetLocator() {
  const [query,    setQuery]    = useState('')
  const [selected, setSelected] = useState(null)

  const filtered = clinics.filter(c =>
    !query || c.name.toLowerCase().includes(query.toLowerCase()) ||
    c.address.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="p-7">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-text-main">Vet Locator</h1>
        <p className="text-sm text-text-muted mt-0.5">Find nearby veterinary clinics and animal hospitals</p>
      </div>

      {/* Search Row */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 flex items-center gap-2 bg-parchment border border-border
                        rounded-xl px-4 py-3 shadow-card">
          <Search size={15} className="text-text-muted shrink-0" />
          <input className="flex-1 bg-transparent outline-none text-sm text-text-main
                            placeholder:text-text-muted font-body"
            placeholder="Search by clinic name, service, or location…"
            value={query} onChange={e=>setQuery(e.target.value)} />
        </div>
        <button className="flex items-center gap-2 bg-dark text-cream text-sm font-semibold
                           px-5 py-3 rounded-xl hover:bg-mid transition-colors whitespace-nowrap">
          <MapPin size={15}/> Use My Location
        </button>
      </div>

      {/* Layout */}
      <div className="grid grid-cols-[1fr_360px] gap-5">
        {/* List */}
        <div>
          <h2 className="font-display text-base font-bold text-text-main mb-4">
            Nearby Veterinary Clinics
            <span className="ml-2 text-sm font-normal text-text-muted">({filtered.length} found)</span>
          </h2>
          <div className="space-y-3">
            {filtered.map(c => (
              <div key={c.id}
                onClick={() => setSelected(c.id===selected ? null : c.id)}
                className={`card cursor-pointer transition-all duration-150
                            hover:shadow-lg hover:border-sage
                            ${selected===c.id ? 'ring-2 ring-dark border-dark' : ''}`}>
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-12 h-12 bg-cream-light rounded-xl flex items-center
                                  justify-center text-2xl shrink-0">🏥</div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm text-text-main">{c.name}</h3>
                      <span className="text-xs font-bold text-mid bg-cream-light px-2 py-1 rounded-full shrink-0">
                        {c.dist} km
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Stars rating={c.rating}/>
                      <span className="text-xs font-semibold text-text-main">{c.rating}</span>
                      <span className="text-xs text-text-muted">({c.reviews} reviews)</span>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
                                        ${c.open?'bg-green-100 text-green-700':'bg-red-100 text-red-600'}`}>
                        {c.open?'Open':'Closed'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-text-muted mb-1">
                  <MapPin size={11} className="text-sage shrink-0"/> {c.address}
                </div>
                <div className="flex items-center gap-2 text-xs text-text-muted mb-3">
                  <Phone size={11} className="text-sage shrink-0"/> {c.phone}
                </div>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {c.tags.map(t => (
                    <span key={t} className="text-xs font-medium px-2.5 py-1 bg-cream-light
                                             rounded-full text-text-soft">{t}</span>
                  ))}
                </div>

                <button
                  onClick={e=>{ e.stopPropagation(); alert(`Opening directions to ${c.name}`) }}
                  className="w-full flex items-center justify-center gap-2 bg-dark text-cream
                             text-sm font-semibold py-2.5 rounded-xl hover:bg-mid transition-colors">
                  <Navigation size={14}/> Get Directions
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Map Panel */}
        <div className="space-y-4">
          <div className="card p-0 overflow-hidden">
            {/* Map Placeholder */}
            <div className="h-64 flex flex-col items-center justify-center text-center p-6"
              style={{background:'linear-gradient(160deg,#F5EED8 0%,#E4D6A9 50%,#C9B87A 100%)'}}>
              <div className="text-5xl mb-3">📍</div>
              <p className="font-display text-lg font-bold text-text-main">Interactive Map</p>
              <p className="text-xs text-text-muted mt-1">Powered by Google Maps API</p>
              <p className="text-xs text-text-muted mt-0.5">Connect Google Maps API key to enable</p>
            </div>

            {/* Clinic list in map */}
            <div className="p-4 grid grid-cols-2 gap-2">
              {clinics.slice(0,4).map((c, i) => (
                <div key={c.id}
                  onClick={() => setSelected(c.id===selected?null:c.id)}
                  className={`flex items-center gap-2 bg-cream-light rounded-xl p-3 cursor-pointer
                               transition-colors hover:bg-cream ${selected===c.id?'ring-2 ring-dark':''}`}>
                  <div className="w-6 h-6 bg-dark rounded-full text-cream text-xs font-bold
                                  flex items-center justify-center shrink-0">{i+1}</div>
                  <div>
                    <p className="text-xs font-semibold text-text-main leading-tight">{c.name.split(' ').slice(0,2).join(' ')}</p>
                    <p className="text-[10px] text-text-muted">{c.dist} km</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Filter Tags */}
          <div className="card">
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Filter by Service</p>
            <div className="flex flex-wrap gap-2">
              {['All','Emergency','Surgery','Grooming','Vaccination','X-Ray','24/7'].map(s => (
                <button key={s}
                  className="filter-btn text-xs px-3 py-1.5">{s}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
