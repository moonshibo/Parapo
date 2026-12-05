import Header from '../../components/Header'
import Deletion from '../../components/Deletion'
export default function Page(){
 const contact=process.env.PRIVACY_CONTACT_EMAIL
 return <><Header/><main id="content" tabIndex={-1} className="shell narrow stack"><h1>Privacy and device storage</h1><p>{process.env.PROJECT_OPERATOR_NAME || 'The Parapo project team'} operates this planner. You can plan trips without signing in.</p>
<h2>Landmarks and maps</h2><p>Use public landmarks when searching. Supabase can receive landmark searches and trip coordinates. The app sends additional place searches through its host to Photon. OpenFreeMap and OpenStreetMap tile servers receive your IP address and the area you view. Full-screen tracking updates your marker while the map is open. Stop tracking or close the map to end updates. Choosing “Use my location” asks your browser for your starting coordinates.</p>
<h2>Accounts and contributions</h2><p>Supabase handles sign-in email, sessions, suggestions and private reviewer evidence. Reviewers can inspect contributions and publish route information. Hosting and database providers may process request logs.</p>
<h2>Cookies and browser storage</h2><p>The app stores your sign-in session in browser storage and caches app files for offline loading. You can sign out and clear site data in browser settings. The app code includes no advertising or analytics integration.</p>
<h2>Delete your account</h2><p>Sign in to request removal of your account and associated personal data. Public route facts may remain after identifying details are removed.</p><Deletion/>
{contact && <p>For access, correction or other privacy requests, email <a href={'mailto:'+contact}>{contact}</a>.</p>}</main></>
}
