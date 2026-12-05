'use client'
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
const Theme=createContext({dark:false,setDark:(_value:boolean)=>{}})
export const useTheme=()=>useContext(Theme)
export function ThemeProvider({children}:{children:ReactNode}){
  const [dark,update]=useState(false)
  function apply(value:boolean){
    update(value)
    document.documentElement.dataset.theme=value?'dark':'light'
  }
  useEffect(()=>{
    try{const saved=localStorage.getItem('parapo-theme')
      apply(saved?saved==='dark':JSON.parse(localStorage.getItem('parapo-map-settings')||'{}').dark===true)
    }catch{}
  },[])
  function setDark(value:boolean){apply(value);try{localStorage.setItem('parapo-theme',value?'dark':'light')}catch{}}
  return <Theme.Provider value={{dark,setDark}}>{children}</Theme.Provider>
}
export function ThemeSwitch(){
  const {dark,setDark}=useTheme()
  return <button className="theme-switch secondary" aria-label="Dark mode" aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?'☾ Dark':'☀ Light'}</button>
}
