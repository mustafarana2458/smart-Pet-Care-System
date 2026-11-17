import { useState } from 'react'
import { Search, ChevronDown, ChevronUp } from 'lucide-react'

const categories = [
  { label:'All Diseases', count:24, emoji:'🩺', bg:'bg-[#E8F0FD]' },
  { label:'Infectious',   count:8,  emoji:'⚠️', bg:'bg-[#FFE4E4]' },
  { label:'Genetic',      count:6,  emoji:'🧬', bg:'bg-[#F3E5F5]' },
  { label:'Common',       count:10, emoji:'💚', bg:'bg-[#E8F5E9]' },
]

const diseases = [
  {
    id:1, name:'Canine Parvovirus', category:'Infectious', severity:'Critical',
    desc:'Highly contagious viral illness affecting the gastrointestinal tract of puppies and dogs.',
    emoji:'⚠️',
    symptoms:['Severe vomiting','Bloody diarrhea','Lethargy & weakness','Loss of appetite'],
    causes:['Contact with infected feces','Contaminated surfaces','Unvaccinated dogs'],
    treatment:['Immediate hospitalisation','IV fluid therapy','Antibiotic course'],
    prevention:['Complete vaccination series','Avoid infected dogs','Regular disinfection'],
  },
  {
    id:2, name:'Hip Dysplasia', category:'Genetic', severity:'Moderate',
    desc:"A skeletal condition where the hip joint doesn't fit into the hip socket properly, common in large breeds.",
    emoji:'🦴',
    symptoms:['Difficulty rising','Limping or lameness','Reluctance to exercise','Thigh muscle loss'],
    causes:['Genetic predisposition','Rapid weight gain','High-impact exercise in pups'],
    treatment:['Anti-inflammatory meds','Physical therapy','Surgical correction'],
    prevention:['Maintain healthy weight','Controlled exercise','Screen breeding dogs'],
  },
  {
    id:3, name:'Feline Upper Respiratory Infection', category:'Infectious', severity:'Moderate',
    desc:'Common cold-like illness in cats affecting the nose, throat and sinuses.',
    emoji:'😿',
    symptoms:['Sneezing','Nasal discharge','Eye discharge','Reduced appetite'],
    causes:['Herpesvirus or Calicivirus','Direct contact with sick cats','Shared food bowls'],
    treatment:['Supportive care','Antiviral medication','Antibiotics for secondary infection'],
    prevention:['Regular vaccination','Keep cats indoors','Good hygiene'],
  },
]

const SevBadge = ({ sev }) => {
  const map = { Critical:'bg-red-100 text-red-600', Moderate:'bg-yellow-100 text-yellow-700', Mild:'bg-green-100 text-green-700' }
  return <span className={`tag ${map[sev]||'bg-gray-100 text-gray-600'}`}>{sev}</span>
}

function DiseaseCard({ d }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="card mb-4">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-11 h-11 bg-cream-light rounded-xl flex items-center justify-center text-2xl shrink-0">{d.emoji}</div>
        <div className="flex-1">
          <h3 className="font-display text-lg font-bold text-text-main">{d.name}</h3>
          <p className="text-xs text-text-muted mt-0.5">{d.desc}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="tag bg-blue-100 text-blue-700 text-xs">{d.category}</span>
          <SevBadge sev={d.severity} />
          <button onClick={()=>setOpen(p=>!p)}
            className="p-1 rounded hover:bg-cream-light transition-colors text-text-muted">
            {open ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
          </button>
        </div>
      </div>

      {open && (
        <div className="grid grid-cols-4 gap-4 pt-4 border-t border-border page-enter">
          {[
            ['🔴 Symptoms',   d.symptoms  ],
            ['⚡ Causes',     d.causes    ],
            ['💊 Treatment',  d.treatment ],
            ['🛡️ Prevention', d.prevention],
          ].map(([title, items]) => (
            <div key={title}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-text-soft mb-2">{title}</p>
              <ul className="space-y-1">
                {items.map(item => (
                  <li key={item} className="text-xs text-text-soft flex items-start gap-1.5">
                    <span className="text-mid mt-0.5">•</span>{item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function HealthGuide() {
  const [query, setQuery]   = useState('')
  const [active, setActive] = useState('All Diseases')

  const filtered = diseases.filter(d => {
    const q = query.toLowerCase()
    const matchQ = !q || d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
    const matchC = active==='All Diseases' || d.category===active
    return matchQ && matchC
  })

  return (
    <div className="p-7">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-text-main">Health Guide</h1>
        <p className="text-sm text-text-muted mt-0.5">Comprehensive information about common pet diseases</p>
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 bg-parchment border border-border rounded-xl
                      px-4 py-3 mb-5 shadow-card">
        <Search size={15} className="text-text-muted shrink-0" />
        <input className="flex-1 bg-transparent outline-none text-sm text-text-main
                          placeholder:text-text-muted font-body"
          placeholder="Search diseases by name or category…"
          value={query} onChange={e=>setQuery(e.target.value)} />
      </div>

      {/* Category Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {categories.map(({ label, count, emoji, bg }) => (
          <button key={label} onClick={()=>setActive(label)}
            className={`card text-left cursor-pointer transition-all duration-150
                        hover:shadow-lg hover:-translate-y-0.5
                        ${active===label?'ring-2 ring-dark':''}`}>
            <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center text-2xl mb-3`}>{emoji}</div>
            <p className="text-sm font-semibold text-text-main">{label}</p>
            <p className="font-display text-2xl font-bold text-mid mt-1">{count}</p>
          </button>
        ))}
      </div>

      {/* Disease Cards */}
      <div>
        {filtered.length ? (
          filtered.map(d => <DiseaseCard key={d.id} d={d} />)
        ) : (
          <div className="card text-center py-12">
            <div className="text-4xl mb-3">🔍</div>
            <p className="font-semibold text-text-main">No results found</p>
            <p className="text-sm text-text-muted mt-1">Try a different search term.</p>
          </div>
        )}
      </div>
    </div>
  )
}
