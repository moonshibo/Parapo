import {ThemeProvider} from '../components/Theme'
import type { Metadata, Viewport } from 'next'
import 'leaflet/dist/leaflet.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import './globals.css'

export const metadata: Metadata = {title:'Parapo', description:'Plan a local commute, one landmark at a time.', manifest:'/manifest.json', appleWebApp:{capable:true,title:'Parapo'}, icons:{apple:'/icon-192.png'}}
export const viewport: Viewport = {themeColor:'#182e26'}

export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body><ThemeProvider><a className="skip" href="#content">Skip to content</a>{children}<footer className="policy-links"><a href="/privacy">Privacy and account deletion</a><a href="/terms">Terms of use</a></footer></ThemeProvider></body></html>
}


