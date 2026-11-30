export type Applicant = { id_user: string; nom: string; prenom: string; num_tel: string; email: string }
export type Application = Applicant & { status: 'PENDING' | 'ACCEPTED' | 'REJECTED' }
const key = 'japemsi-demo-applications'
const session = 'japemsi-demo-staff'
export const username = 'staff'
export const password = 'japemsi-demo'

export function applications(): Application[] {
  return JSON.parse(localStorage.getItem(key) ?? '[]') as Application[]
}

export function apply({ id_user, nom, prenom, num_tel, email }: Applicant) {
  const items = applications()
  if (items.some(item => item.id_user.toLowerCase() === id_user.toLowerCase() ||
    item.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('An application already exists for this student ID or email.')
  }
  localStorage.setItem(key, JSON.stringify([...items, { id_user, nom, prenom, num_tel, email, status: 'PENDING' }]))
}

export function decide(id: string, status: 'ACCEPTED' | 'REJECTED') {
  const items = applications()
  if (!items.some(item => item.id_user === id && item.status === 'PENDING')) {
    throw new Error('This application is no longer pending.')
  }
  const updated = items.map(item => item.id_user === id ? { ...item, status } : item)
  localStorage.setItem(key, JSON.stringify(updated))
  return updated
}

export const signedIn = () => sessionStorage.getItem(session) === 'yes'
export function signIn(user: string, secret: string) {
  if (user.trim() !== username || secret !== password) return false
  sessionStorage.setItem(session, 'yes')
  return true
}
export const signOut = () => sessionStorage.removeItem(session)