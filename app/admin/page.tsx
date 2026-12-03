'use client'
import { useEffect,useState,type FormEvent } from 'react'
import { ShieldCheck } from 'lucide-react'
import Header from '../../components/Header'
import Account,{useAccount} from '../../components/Account'
import { categories,modes,type Mode } from '../../lib/planner'
import { supabase } from '../../lib/supabase'

type Suggestion = {id:string;route_name:string;alias:string;mode:Mode;category:keyof typeof categories;path_description:string;landmarks:string[];fare_estimate:number|null;source_url:string|null}
type Evidence = {name:string}

function ReviewCard({item,onDone}:{item:Suggestion;onDone:(text:string)=>void}) {
  const publishes=item.category==='missing_route'||item.category==='rail_connection'
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [evidence,setEvidence]=useState<Evidence[]>([])
  const [show,setShow]=useState(false)
  async function refreshEvidence() {
    const response=await supabase!.storage.from('route-evidence').list(item.id)
    if(response.error) setMessage(response.error.message)
    else setEvidence(response.data)
  }
  async function review(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields=new FormData(e.currentTarget)
    if(!fields.has('confirm')){setMessage('Confirm that your team checked this route.');return}
    if(!publishes){await decide(true);return}
    let points,stops
    try {points=JSON.parse(String(fields.get('path')));stops=JSON.parse(String(fields.get('stops')))}
    catch {setMessage('Enter valid JSON for the path and stops.');return}
    await decide(true,points,stops)
  }
  async function decide(approve:boolean,points?:unknown,stops?:unknown) {
    setBusy(true);setMessage('')
    try {
      const {error}=await supabase!.rpc('review_suggestion',{suggestion_key:item.id,approve,path_points:points??null,ordered_stops:stops??null})
      if(error){setMessage(error.message);return}
      onDone(approve?(publishes?'Route approved and published.':'Report verified.'):'Suggestion rejected.')
    } catch {setMessage('Review failed. Refresh the queue to check its status.')}
    finally {setBusy(false)}
  }
  async function upload(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form=e.currentTarget
    const file=new FormData(form).get('file')
    if(!(file instanceof File)||!file.size||file.size>5_000_000||!['image/png','image/jpeg','application/pdf'].includes(file.type)){
      setMessage('Choose a PNG, JPEG, or PDF up to 5 MB.');return
    }
    setBusy(true);setMessage('')
    try {
      const name=crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100)
      const {error}=await supabase!.storage.from('route-evidence').upload(item.id+'/'+name,file)
      if(error) setMessage(error.message)
      else {form.reset();await refreshEvidence()}
    } catch {setMessage('Evidence upload failed. Try again.')}
    finally {setBusy(false)}
  }
  async function openEvidence(name:string) {
    const {data,error}=await supabase!.storage.from('route-evidence').download(item.id+'/'+name)
    if(error||!data){setMessage(error?.message??'Could not download evidence.');return}
    const url=URL.createObjectURL(data)
    const anchor=document.createElement('a')
    anchor.href=url;anchor.download=name;anchor.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <article className="card form-card stack">
    <div><span className="badge">Needs review</span><h2 className="review-title">{item.route_name}</h2><p className="muted">{modes[item.mode]} · {categories[item.category]} · {item.fare_estimate===null?'Fare unknown':'₱'+item.fare_estimate}{item.alias?' · Signboard '+item.alias:''}</p></div>
    <p className="preserve">{item.path_description}</p>
    <ol className="review-landmarks">{item.landmarks.map((landmark,i)=><li key={i}>{landmark}</li>)}</ol>
    {item.source_url?.startsWith('https://')&&<a className="sample-link" href={item.source_url} target="_blank" rel="noreferrer">Read source anecdote ↗</a>}
    <button type="button" className="secondary" aria-expanded={show} onClick={()=>{setShow(!show);if(!show)void refreshEvidence()}}>{show?'Close review':'Review suggestion'}</button>
    {show&&<>
      <form className="evidence-form stack" onSubmit={upload}>
        <label>Private review evidence <input name="file" type="file" accept="image/png,image/jpeg,application/pdf" required/></label>
        <button className="secondary" disabled={busy}>Attach file</button>
        {evidence.map(file=><button key={file.name} type="button" className="sample-link" onClick={()=>void openEvidence(file.name)}>Download {file.name.slice(37)}</button>)}
      </form>
      <form className="stack" onSubmit={review}>
        {publishes?<><label>Verified path JSON <textarea name="path" rows={3} required placeholder='[[121.1372,14.5586],[121.0568,14.6193]]'/><small>Enter traced points in travel order as [longitude, latitude].</small></label>
        <label>Ordered stop JSON <textarea name="stops" rows={5} required placeholder='[{"name":"Boarding stop","landmark":"Near the terminal","lng":121.1372,"lat":14.5586}]'/><small>Include at least two verified stops with a boarding or drop-off landmark.</small></label>
        </>:<p className="hint">Apply confirmed changes to the existing route or stop in Supabase before closing this report.</p>}
        <label className="check-row"><input name="confirm" type="checkbox" required/> {publishes?'I checked the path, stops and fare estimate with local evidence.':'I checked this report with local evidence.'}</label>
        <div className="review-actions"><button disabled={busy} className="primary">{publishes?'Approve and publish':'Mark as verified'}</button><button type="button" disabled={busy} className="secondary reject" onClick={()=>{if(window.confirm('Reject this suggestion and close its review?'))void decide(false)}}>Reject</button></div>
      </form>
    </>}
    {message&&<p role="status" className="notice">{message}</p>}
  </article>
}

export default function Admin() {
  const {user,loading}=useAccount()
  const [queue,setQueue]=useState<Suggestion[]>()
  const [allowed,setAllowed]=useState(false)
  const [error,setError]=useState('')
  const [decision,setDecision]=useState('')
  useEffect(()=>{
    setAllowed(false);setQueue(undefined);setError('');setDecision('')
    if(!user||!supabase) return
    let current=true
    const client=supabase
    async function list(){
      const gate=await client.rpc('is_reviewer')
      if(!current) return
      if(gate.error){setError(gate.error.message);return}
      setAllowed(gate.data===true)
      if(gate.data!==true){setQueue([]);return}
      const {data,error}=await client.from('route_suggestions').select('id,route_name,alias,mode,category,path_description,landmarks,fare_estimate,source_url').eq('status','pending').order('created_at')
      if(!current) return
      if(error){setError(error.message);return}
      setQueue((data??[]) as Suggestion[])
    }
    void list().catch(()=>{if(current)setError('Could not load the review queue.')})
    return ()=>{current=false}
  },[user])
  return <><Header active="admin"/><main id="content" tabIndex={-1} className="shell narrow">
    <div className="page-title"><span className="section-icon"><ShieldCheck size={22}/></span><h1>Review suggestions</h1><p>Check local route details before publishing them to the planner.</p></div>
    {loading?<p>Checking your session…</p>:!user?<section className="card form-card"><Account returnTo="/admin"/></section>:<>
      <div className="account-row"><p className="muted">Signed in as {user.email}</p><button type="button" className="sample-link" onClick={()=>void supabase?.auth.signOut()}>Sign out</button></div>
      {error?<p className="notice" role="alert">{error}</p>:!queue?<p>Checking review access…</p>:!allowed?<p className="notice">This account does not have reviewer access.</p>:<div className="stack">
        {decision&&<p className="notice" role="status">{decision}</p>}
        {queue.length?queue.map(item=><ReviewCard key={item.id} item={item} onDone={text=>{setDecision(text);setQueue(current=>current?.filter(s=>s.id!==item.id))}}/>):<p className="notice">No pending suggestions.</p>}
      </div>}
    </>}
  </main></>
}
