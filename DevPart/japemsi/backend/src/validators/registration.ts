import { z } from 'zod'

const required = (label: string, max: number) => z.string().trim()
  .min(1, label + ' is required.').max(max, 'Use at most ' + max + ' characters.')

export const registrationSchema = z.strictObject({
  cin: required('CIN', 20),
  nom: required('Last name', 100),
  prenom: required('First name', 100),
  email: required('Email', 255).pipe(z.email('Enter a valid email address.')),
  num_tel: z.string().trim().max(20, 'Use at most 20 characters.')
    .refine(value => value === '' || /^\+?[0-9][0-9 ()-]{6,}$/.test(value), 'Enter a valid phone number.')
    .optional().transform(value => value || null),
})

export type RegistrationInput = z.infer<typeof registrationSchema>
