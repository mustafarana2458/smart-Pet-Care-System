import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2, X, Save } from 'lucide-react'

const initialPets = [
  { id:1, emoji:'🐕', name:'Max',   species:'Dog', breed:'Golden Retriever', age:3, weight:28, gender:'Male'  },
  { id:2, emoji:'🐈', name:'Luna',  species:'Cat', breed:'Persian Cat',      age:2, weight:4,  gender:'Female'},
  { id:3, emoji:'🐩', name:'Buddy', species:'Dog', breed:'Labrador',         age:1, weight:20, gender:'Male'  },
]

const blank = { name:'', species:'Dog', breed:'', age:'', weight:'', gender:'Male' }

export default function PetProfile() {
  const navigate    = useNavigate()
  const [pets, setPets]     = useState(initialPets)
  const [selected, setSelected] = useState(initialPets[0])
  const [modal, setModal]   = useState(false)
  const [form, setForm]     = useState(blank)
  const [editing, setEditing] = useState(null)

  const openAdd  = () => { setForm(blank); setEditing(null); setModal(true) }
  const openEdit = pet => { setForm({...pet}); setEditing(pet.id); setModal(true) }

  const save = () => {
    if (editing) {
      setPets(p => p.map(x => x.id===editing ? {...form,id:editing,emoji:form.species==='Cat'?'🐈':'🐕'} : x))
      if (selected?.id===editing) setSelected({...form,id:editing,emoji:form.species==='Cat'?'🐈':'🐕'})
    } else {
      const newPet = {...form,id:Date.now(),emoji:form.species==='Cat'?'🐈':'🐕'}
      setPets(p=>[...p,newPet]); setSelected(newPet)
    }
    setModal(false)
  }

  const remove = id => {
    const updated = pets.filter(p=>p.id!==id)
    setPets(updated)
    if (selected?.id===id) setSelected(updated[0]||null)
  }

  return (
    <div className="p-7">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-main">Pet Profile Manager</h1>
          <p className="text-sm text-text-muted mt-0.5">Manage all your pets' information in one place.</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 bg-dark text-cream text-sm font-semibold
                     px-4 py-2.5 rounded-xl hover:bg-mid transition-colors">
          <Plus size={15}/> Add New Pet
        </button>
      </div>

      <div className="grid grid-cols-[260px_1fr] gap-5">
        {/* Pet List */}
        <div className="card">
          <p className="font-display font-bold text-sm text-text-main mb-3">My Pets ({pets.length})</p>
          <div className="space-y-1">
            {pets.map(pet => (
              <div key={pet.id}
                onClick={() => setSelected(pet)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all
                            ${selected?.id===pet.id ? 'bg-dark text-cream' : 'hover:bg-cream-light'}`}>
                <div className="w-9 h-9 bg-cream-light rounded-lg flex items-center justify-center text-lg shrink-0">{pet.emoji}</div>
                <div className="min-w-0">
                  <p className={`text-sm font-semibold truncate ${selected?.id===pet.id?'text-cream':'text-text-main'}`}>{pet.name}</p>
                  <p className={`text-xs truncate ${selected?.id===pet.id?'text-cream/70':'text-text-muted'}`}>{pet.breed}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Add placeholder */}
          <button onClick={openAdd}
            className="mt-3 w-full border-2 border-dashed border-border rounded-xl p-3 text-center
                       text-text-muted text-xs hover:border-sage hover:text-sage transition-colors">
            <Plus size={16} className="mx-auto mb-1"/><span>Add New Pet</span>
          </button>
        </div>

        {/* Detail */}
        {selected ? (
          <div className="space-y-4">
            {/* Card */}
            <div className="card text-center">
              <div className="w-28 h-28 bg-gradient-to-br from-cream to-sage rounded-full mx-auto mb-4
                              flex items-center justify-center text-5xl border-4 border-border">
                {selected.emoji}
              </div>
              <h2 className="font-display text-2xl font-bold text-text-main">{selected.name}</h2>
              <p className="text-sm text-text-muted mt-1 mb-4">{selected.breed}</p>
              <div className="flex justify-center gap-2 flex-wrap mb-5">
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream-light rounded-full text-xs font-medium text-text-soft">
                  🐾 {selected.species}
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream-light rounded-full text-xs font-medium text-text-soft">
                  {selected.gender==='Male'?'♂️':'♀️'} {selected.gender}
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream-light rounded-full text-xs font-medium text-text-soft">
                  ✅ Vaccinated
                </span>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-4 gap-3 text-left">
                {[
                  ['Age',     `${selected.age} Years`],
                  ['Weight',  `${selected.weight} kg`],
                  ['Species', selected.species],
                  ['Gender',  selected.gender],
                ].map(([k,v]) => (
                  <div key={k} className="bg-cream-light rounded-xl p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-1">{k}</p>
                    <p className="text-sm font-bold text-text-main">{v}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 mt-5">
                <button onClick={() => openEdit(selected)}
                  className="flex-1 flex items-center justify-center gap-2 bg-dark text-cream text-sm font-semibold
                             py-2.5 rounded-xl hover:bg-mid transition-colors">
                  <Pencil size={14}/> Edit Profile
                </button>
                <button onClick={() => remove(selected.id)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm
                             font-medium text-red-500 hover:bg-red-50 hover:border-red-200 transition-colors">
                  <Trash2 size={14}/> Delete
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { emoji:'📷', label:'Breed Detection', path:'/detect' },
                { emoji:'🍽️', label:'Diet Plan',       path:'/diet'   },
                { emoji:'❤️', label:'Health Guide',    path:'/health' },
              ].map(({ emoji, label, path }) => (
                <button key={label} onClick={() => navigate(path)} className="qa-card text-center py-4">
                  <div className="text-2xl mb-2">{emoji}</div>
                  <p className="text-xs font-semibold text-text-main">{label}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="card flex items-center justify-center text-center py-20">
            <div>
              <div className="text-5xl mb-3">🐾</div>
              <p className="font-semibold text-text-main">No pets yet</p>
              <p className="text-sm text-text-muted mt-1">Add your first pet to get started.</p>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-parchment rounded-2xl border border-border shadow-lg w-full max-w-md p-7">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-xl font-bold text-text-main">
                {editing ? 'Edit Pet' : 'Add New Pet'}
              </h2>
              <button onClick={()=>setModal(false)} className="text-text-muted hover:text-text-main">
                <X size={18}/>
              </button>
            </div>

            <div className="space-y-4">
              {[
                ['Pet Name',    'text',   'name',   'e.g. Max'],
                ['Breed',       'text',   'breed',  'e.g. Golden Retriever'],
                ['Age (years)', 'number', 'age',    'e.g. 3'],
                ['Weight (kg)', 'number', 'weight', 'e.g. 28'],
              ].map(([label, type, name, ph]) => (
                <div key={name}>
                  <label className="block text-xs font-semibold text-text-main mb-1.5">{label}</label>
                  <input type={type} value={form[name]} onChange={e=>setForm(p=>({...p,[name]:e.target.value}))}
                    placeholder={ph} className="auth-input" />
                </div>
              ))}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text-main mb-1.5">Species</label>
                  <select value={form.species} onChange={e=>setForm(p=>({...p,species:e.target.value}))}
                    className="auth-input">
                    <option>Dog</option><option>Cat</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-main mb-1.5">Gender</label>
                  <select value={form.gender} onChange={e=>setForm(p=>({...p,gender:e.target.value}))}
                    className="auth-input">
                    <option>Male</option><option>Female</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={()=>setModal(false)} className="flex-1 btn-outline">Cancel</button>
              <button onClick={save}
                className="flex-1 flex items-center justify-center gap-2 bg-dark text-cream text-sm
                           font-semibold py-2.5 rounded-xl hover:bg-mid transition-colors">
                <Save size={14}/> {editing ? 'Save Changes' : 'Add Pet'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
