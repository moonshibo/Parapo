import {ThemeSwitch} from './Theme'
import Link from 'next/link'
import { BusFront,Navigation,Plus } from 'lucide-react'

export default function Header({active='plan'}:{active?:'plan'|'suggest'|'admin'}) {
  return <header className="site-header"><div className="header-inner">
    <Link href="/" className="brand"><span className="brand-icon"><BusFront size={22}/></span><span>Para<span className="brand-accent">po</span></span></Link>
    <nav aria-label="Main navigation">
      <Link className={active==='plan'?'nav-active':''} href="/"><Navigation size={16}/> <span>Trip planner</span></Link>
      <Link className={active==='suggest'?'nav-active':''} href="/suggest"><Plus size={18}/> <span>Suggest a route</span></Link>
      <Link className={active==='admin'?'nav-active':''} href="/admin">Review</Link>
    </nav><ThemeSwitch/>
  </div></header>
}
