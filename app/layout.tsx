import {ThemeProvider} from '../components/Theme'
import type { Metadata, Viewport } from 'next'
import 'leaflet/dist/leaflet.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'ParaPo · Your commute guide',
  description: 'Alam mo na kung saan sasakay Find the right karatula, where to get off and what to say to the driver on selected routes in Rizal and Metro Manila.',
  openGraph: {
    title: 'ParaPo · Alam mo na kung saan sasakay',
    description: 'Karatula, landmarks, at kung ano ang sasabihin sa driver. Try a route in Rizal or Metro Manila.',
    images: [{url:'https://parapo-virid.vercel.app/parapo-commute.png',width:1200,height:630,alt:'ParaPo sample ride from Taytay Tiangge to Sta. Lucia via Tropical'}]
  }, manifest:'/manifest.json', appleWebApp:{capable:true,title:'ParaPo'}, icons:{apple:'/icon-192.png'}}
export const viewport: Viewport = {themeColor:'#182e26',interactiveWidget:'resizes-content'}

export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body><ThemeProvider><a className="skip" href="#content">Skip to content</a>{children}<footer className="policy-links"><a href="/privacy">Privacy and account deletion</a><a href="/terms">Terms of use</a></footer></ThemeProvider></body></html>
}


