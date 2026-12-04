import { useState } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import { ArrowRight, BookOpen, Languages, UsersRound } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { App as StaffPortal } from '../../portal-web/src/App'
import '../../portal-web/src/style.css'
import { RegistrationError, submitRegistration } from './registrations'

const fields = [
  ['prenom', 'First name', 'text', 'given-name'],
  ['nom', 'Last name', 'text', 'family-name'],
  ['cin', 'CIN', 'text', 'off'],
  ['email', 'Email address', 'email', 'email'],
  ['num_tel', 'Phone number', 'tel', 'tel'],
] as const

const required = (label: string, max: number) => z.string().trim()
  .min(1, label + ' is required.').max(max, 'Use at most ' + max + ' characters.')
const schema = z.object({
  cin: required('CIN', 20),
  nom: required('Last name', 100), prenom: required('First name', 100),
  num_tel: z.string().trim().max(20, 'Use at most 20 characters.')
    .refine(value => value === '' || /^\+?[0-9][0-9 ()-]{6,}$/.test(value), 'Enter a valid phone number.'),
  email: required('Email', 255).pipe(z.email('Enter a valid email address.')),
})

function Home() {
  return <>
    <section className="hero">
      <div>
        <p className="eyebrow">Japanese Culture Club · EMSI</p>
        <h1>Discover Japan.<br /><em>Find your community.</em></h1>
        <p>Meet fellow EMSI students and explore Japanese culture through language, arts, and shared interests.</p>
        <div className="actions"><Link className="button" to="/apply">Apply Now <ArrowRight size={17} /></Link>
          <Link className="button outline" to="/login">Staff login</Link></div>
      </div>
      <div className="art" aria-hidden="true"><span lang="ja">日本</span></div>
    </section>
    <section className="section" id="about">
      <h2>About JAPEMSI</h2>
      <p>JAPEMSI is the Japanese Culture Club at EMSI. It brings students together around a curiosity for Japan and a desire to learn from one another.</p>
    </section>
    <section className="section" id="activities">
      <h2>Explore Japanese culture</h2>
      <div className="cards">
        <article><Languages /><h3>Language</h3><p>Explore Japanese writing, vocabulary, and conversation.</p></article>
        <article><BookOpen /><h3>Arts & storytelling</h3><p>Discover traditions, manga, anime, and contemporary creative work.</p></article>
        <article><UsersRound /><h3>Student community</h3><p>Connect with students who share your interests and ideas.</p></article>
      </div>
    </section>
    <section className="section membership"><h2>Become a member</h2>
      <p>Submit your application with your EMSI student details. Your application will be submitted for membership review.</p>
      <Link className="button" to="/apply">Apply Now <ArrowRight size={17} /></Link>
    </section>
  </>
}

function Apply() {
  const [notice, setNotice] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  async function submit(data: z.infer<typeof schema>) {
    setNotice('')
    try {
      await submitRegistration(data)
      setSubmitted(true)
    } catch (error) {
      if (error instanceof RegistrationError) {
        for (const issue of error.fields) {
          const name = fields.find(([key]) => key === issue.field)?.[0]
          if (name) setError(name, { message: issue.message })
        }
      }
      setNotice(error instanceof Error ? error.message : 'Unable to submit the application.')
    }
  }

  return <section className="form-shell">
    <Link to="/">← Back to club</Link>
    <h1>Apply for membership</h1>
    {import.meta.env.VITE_REGISTRATION_ENABLED === 'false' ?
      <p role="status">Registration is currently unavailable.</p> : submitted ?
      <div className="notice" role="status"><h2>Application received</h2><p>Your membership application is pending review.</p></div> :
      <><p>Enter your details to apply. Phone number is optional.</p>
        <form noValidate onSubmit={handleSubmit(submit)} aria-busy={isSubmitting}>
          <fieldset disabled={isSubmitting}>
            <div className="form-grid">{fields.map(([name, label, type, autoComplete]) =>
              <div key={name}><label htmlFor={name}>{label}</label>
                <input id={name} type={type} autoComplete={autoComplete} {...register(name)}
                  aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? name + '-error' : undefined} />
                {errors[name] && <p className="field-error" id={name + '-error'}>{errors[name].message}</p>}
              </div>)}</div>
            {notice && <p className="field-error" role="alert">{notice}</p>}
            <button className="button" disabled={isSubmitting}>{isSubmitting ? 'Submitting…' : 'Submit application'}</button>
          </fieldset>
        </form></>}
  </section>
}

export function App() {
  const { pathname } = useLocation()
  if (/^\/(login|admin)(\/|$)/i.test(pathname)) return <StaffPortal />
  return <div className="storefront">
    <header><nav aria-label="Main navigation">
      <Link className="brand" to="/">JAPEMSI<span>.</span></Link>
      <div><a href="/#about">About</a><a href="/#activities">Activities</a><Link to="/login">Staff login</Link></div>
    </nav></header>
    <main><Routes><Route index element={<Home />} /><Route path="apply" element={<Apply />} />
      <Route path="*" element={<section className="section"><h1>Page unavailable</h1><Link to="/">Back to club</Link></section>} /></Routes></main>
    <footer>JAPEMSI <span>Japanese Culture Club at EMSI</span></footer>
  </div>
}