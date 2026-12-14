import { useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import AuthScreen from './components/AuthScreen.jsx'
import Dashboard from './Dashboard.jsx'
import { auth, firebaseEnabled } from './lib/firebase.js'
import { firestoreStore, localStore } from './lib/store.js'

function LocalApp() {
  const store = useMemo(() => localStore(), [])
  return <Dashboard store={store} />
}

function CloudApp() {
  const [user, setUser] = useState(undefined) // undefined = still checking
  useEffect(() => onAuthStateChanged(auth, setUser), [])
  const store = useMemo(() => (user ? firestoreStore(user.uid) : null), [user])

  if (user === undefined) {
    return (
      <div className="auth-page">
        <p className="muted">Loading…</p>
      </div>
    )
  }
  if (!user) return <AuthScreen />
  return <Dashboard key={user.uid} store={store} user={user} onSignOut={() => signOut(auth)} />
}

export default function App() {
  return firebaseEnabled ? <CloudApp /> : <LocalApp />
}
