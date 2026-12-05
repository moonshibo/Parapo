'use client'
import { useEffect,useState,type FormEvent } from 'react'
import { ArrowRight,Signpost } from 'lucide-react'
import Header from '../../components/Header'
import Account,{useAccount} from '../../components/Account'
import { categories,modes } from '../../lib/planner'
import { supabase } from '../../lib/supabase'

export default function Suggest() {
  const {user,loading}=useAccount()
  const [prefill,setPrefill]=useState('')
  const [result,setResult]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    const query=new URLSearchParams(window.location.search)
    setPrefill([query.get('from'),query.get('to')].filter(Boolean).join(' → ').slice(0,120))
  },[])
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(!supabase||!user) return
    const form=e.currentTarget
    const fields=new FormData(form)
    const landmarks=String(fields.get('landmarks')).split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
    if(landmarks.length<2 || landmarks.length>20){setResult('Enter 2–20 landmarks, one per line.');return}
    const fare=String(fields.get('fare')).trim()
    setBusy(true);setResult('')
    try {
      const {error}=await supabase.from('route_suggestions').insert({
        mode:fields.get('mode'),route_name:String(fields.get('route_name')).trim(),alias:String(fields.get('alias')).trim(),
        category:fields.get('category'),path_description:String(fields.get('path_description')).trim(),
        landmarks,fare_estimate:fare?Number(fare):null
      })
      if(error){setResult(error.message);return}
      setResult('Submitted for review. Your suggestion will appear in trip planning after the team verifies and publishes it.')
      form.reset()
    } catch {setResult('Could not submit. Try again.')}
    finally {setBusy(false)}
  }
  return <><Header active="suggest"/><main id="content" tabIndex={-1} className="shell narrow">
    <div className="page-title"><span className="section-icon"><Signpost size={22}/></span><h1>Suggest a route</h1><p>Tell us where riders board, what the signboard says, and where to get off.</p></div>
    <section className="card form-card">{loading?<p>Checking your session…</p>:!user?<Account returnTo="/suggest"/>:
      <form className="stack" onSubmit={submit}>
        <div className="account-row"><p className="muted">Signed in as {user.email}</p><button type="button" className="sample-link" onClick={()=>void supabase?.auth.signOut()}>Sign out</button></div>
        <label>Category <select name="category">{Object.entries(categories).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
        <div className="field-grid">
          <label>Transport mode <select name="mode">{Object.entries(modes).filter(([value])=>value!=="uv").map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
          <label>Estimated fare (₱) <input type="number" min="0" max="999999.99" step="0.01" name="fare" placeholder="Optional"/></label>
        </div>
        <label>Route name <input key={prefill} defaultValue={prefill} name="route_name" required maxLength={120} placeholder="e.g. Taytay → Over the Top, Angono"/></label>
        <label>Alias or signboard <input name="alias" maxLength={80} placeholder="Optional"/></label>
        <label>How do you get there? <textarea name="path_description" required maxLength={2000} rows={4} placeholder="Where do you board? Which streets, transfers, or signs should riders look for?"/></label>
        <label>Landmarks in order <textarea name="landmarks" required maxLength={2000} rows={4} placeholder={'Starting landmark\nDrop-off landmark'}/><small>Enter one landmark per line.</small></label>
        <p>Share public landmarks only. Leave out names, private addresses and phone numbers. Read the <a href="/terms">terms of use</a>.</p><label className="check-row"><input type="checkbox" required/>I agree that the team may review and publish my route details.</label><button className="primary" disabled={busy}>{busy?'Submitting…':'Submit for review'}<ArrowRight size={18}/></button>
        {result&&<p role="status" className="notice">{result}</p>}
      </form>}
    </section>
  </main></>
}
