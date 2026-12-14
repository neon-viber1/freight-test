import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '../auth'

export const SIGN_IN_ERROR = 'Invalid email or password'

export function SignIn() {
  const { user, signIn } = useSession()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)

  if (user) return <Navigate to="/bookings" replace />

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (signIn(email, password)) {
      navigate('/bookings', { replace: true })
    } else {
      setError(true)
      setPassword('')
    }
  }

  return (
    <form className="signin" onSubmit={onSubmit} noValidate>
      <h1>Sign in</h1>
      <p>Demo accounts only — see the README for the synthetic credentials.</p>
      {error && (
        <p id="signin-error" role="alert" className="form-error">
          {SIGN_IN_ERROR}
        </p>
      )}
      <label>
        Email
        <input type="email" aria-invalid={error || undefined} aria-describedby={error ? 'signin-error' : undefined} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
      </label>
      <label>
        Password
        <input type="password" aria-invalid={error || undefined} aria-describedby={error ? 'signin-error' : undefined} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </label>
      <button type="submit">Sign in</button>
    </form>
  )
}
