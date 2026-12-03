'use client'
import { useEffect,useState,type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export function useAccount() {
  const [account,setAccount]=useState<{user:User|null;loading:boolean}>({user:null,loading:!!supabase})
  useEffect(()=>{
    if(!supabase) return
    const {data}=supabase.auth.onAuthStateChange((_event,session)=>setAccount({user:session?.user??null,loading:false}))
    return ()=>data.subscription.unsubscribe()
  },[])
  return account
}

export default function Account({returnTo}:{returnTo:'/suggest'|'/admin'}) {
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  async function signIn(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(!supabase) return
    const fields=new FormData(e.currentTarget)
    const email=String(fields.get('email')).trim()
    const display_name=String(fields.get('display_name')??'').trim()
    const redirect=new URL(returnTo,window.location.origin)
    redirect.search=window.location.search
    setBusy(true);setMessage('')
    try {
      const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:redirect.href,shouldCreateUser:returnTo==='/suggest',data:{display_name}}})
      setMessage(error?.message??'Check your inbox for your sign-in link.')
    } catch {setMessage('Could not send the link. Try again.')}
    finally {setBusy(false)}
  }
  if(!supabase) return <p className="notice">This preview uses sample routes. Connect Supabase to enable sign-in and route suggestions.</p>
  return <form onSubmit={signIn} className="stack">
    <h2>Sign in with email</h2>
    {returnTo==='/suggest'&&<label>Display name <input name="display_name" maxLength={80} placeholder="Optional"/></label>}
    <label>Email address <input name="email" autoComplete="email" type="email" required maxLength={254} placeholder="you@example.com"/></label>
    <button className="primary" disabled={busy}>{busy?'Sending…':'Send sign-in link'}</button>
    {message&&<p className="notice" role="status">{message}</p>}
  </form>
}
