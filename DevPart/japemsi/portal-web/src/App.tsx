import { type FormEvent, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router'
import { applications, decide, password, signedIn, signIn, signOut, username } from './demo'

function Login() {
  const [error, setError] = useState('')
  const navigate = useNavigate()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (signIn(String(form.get('username')), String(form.get('password')))) {
      navigate('/admin/applications', { replace: true })
    } else {
      setError('Use the demo staff credentials shown above.')
    }
  }

  if (signedIn()) return <Navigate to="/admin/applications" replace />
  return <section className="panel login">
    <h1>Staff login</h1>
    <p>Demo account. Username <strong>{username}</strong>, password <strong>{password}</strong>.</p>
    <form onSubmit={submit}>
      <label htmlFor="username">Username</label>
      <input id="username" name="username" autoComplete="username" required />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      {error && <p className="error" role="alert">{error}</p>}
      <button>Sign in</button>
    </form>
    <Link to="/">Back to storefront</Link>
  </section>
}

function Dashboard() {
  const navigate = useNavigate()
  const [items, setItems] = useState(applications)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  function review(id: string, status: 'ACCEPTED' | 'REJECTED') {
    if (!window.confirm(status === 'ACCEPTED' ? 'Accept this application?' : 'Reject this application?')) return
    setError('')
    setNotice('')
    try {
      setItems(decide(id, status))
      setNotice(status === 'ACCEPTED' ? 'Application accepted.' : 'Application rejected.')
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The decision could not be saved.')
    }
  }

  return <>
    <div className="session-bar"><h1>Application dashboard</h1>
      <button onClick={() => { signOut(); navigate('/login', { replace: true }) }}>Sign out</button>
    </div>
    <p>Demo dashboard. Only sample applications stored in this browser are displayed.</p>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert" className="error">{error}</p>}
    {!items.length && <p>No applications yet. <Link to="/apply">Open the application form</Link></p>}
    <div className="stats">
      {(['PENDING', 'ACCEPTED', 'REJECTED'] as const).map(status =>
        <article className="panel" key={status}>
          <h2>{status.toLowerCase()}</h2><strong>{items.filter(item => item.status === status).length}</strong>
        </article>)}
    </div>
    {items.map(item => <article className="panel" key={item.id_user}>
      <h2>{item.prenom} {item.nom}</h2>
      <dl>
        <div><dt>CIN</dt><dd>{item.cin || '—'}</dd></div>
        <div><dt>Email</dt><dd>{item.email}</dd></div>
        <div><dt>Telephone</dt><dd>{item.num_tel}</dd></div>
        <div><dt>Status</dt><dd>{item.status}</dd></div>
      </dl>
      {item.status === 'PENDING' && <div className="actions">
        <button onClick={() => review(item.id_user, 'ACCEPTED')}>Accept</button>
        <button className="secondary" onClick={() => review(item.id_user, 'REJECTED')}>Reject</button>
      </div>}
    </article>)}
  </>
}

function StaffOnly() { return signedIn() ? <Dashboard /> : <Navigate to="/login" replace /> }

export function App() {
  return <div className="staff-portal">
    <header><div><Link to="/" className="brand">JAPEMSI<span>.</span></Link><span>Staff</span></div></header>
    <main><Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<StaffOnly />} />
      <Route path="/admin/applications" element={<StaffOnly />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes></main>
  </div>
}