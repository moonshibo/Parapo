'use client'
import {useState} from 'react'
import Account,{useAccount} from './Account'
import {supabase} from '../lib/supabase'

export default function Deletion(){
  const {user,loading}=useAccount()
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  if(loading)return <p>Checking session…</p>
  if(!supabase)return <p>Accounts are unavailable in this preview.</p>
  if(!user)return <Account returnTo="/privacy"/>
  async function request(){
    if(!supabase||!user||busy)return
    setBusy(true)
    try{
      const {error}=await supabase.from('account_deletion_requests').insert({user_id:user.id})
      setMessage(!error||error.code==='23505'?'Your deletion request is recorded for team review.':'Could not record your request. Please try again.')
    }catch{setMessage('Could not record your request. Please try again.')}
    finally{setBusy(false)}
  }
  return <div><button className="secondary" disabled={busy} onClick={request}>Request deletion for {user.email}</button><p role="status">{message}</p></div>
}
