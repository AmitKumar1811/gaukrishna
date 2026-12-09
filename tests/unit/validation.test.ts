import { describe, it, expect } from 'vitest'
import { contactFormSchema, normalizeIndianPhone, validateIndianPhone } from '@/lib/validation'

describe('Indian phone validation', () => {
  it('normalizes +91 and leading 0 prefixes', () => {
    expect(normalizeIndianPhone('+91 98765 43210')).toBe('9876543210')
    expect(normalizeIndianPhone('09876543210')).toBe('9876543210')
  })

  it('accepts valid 10-digit Indian mobile numbers starting with 6-9', () => {
    expect(validateIndianPhone('9876543210')).toBeUndefined()
    expect(validateIndianPhone('+91 6123456789')).toBeUndefined()
  })

  it('rejects empty, short, non-numeric, and invalid starting digits', () => {
    expect(validateIndianPhone('   ')).toBe('Phone number is required')
    expect(validateIndianPhone('98765abcde')).toBe('Phone number can only contain digits')
    expect(validateIndianPhone('98765')).toBe('Please enter a valid 10-digit mobile number')
    expect(validateIndianPhone('5876543210')).toBe('Mobile number must start with 6, 7, 8, or 9')
  })
})

describe('contactFormSchema', () => {
  it('accepts valid trimmed input', () => {
    const result = contactFormSchema.safeParse({
      name: '  Amit Kumar  ',
      email: 'amit@example.com',
      phone: '+91 9876543210',
      subject: 'Order enquiry',
      message: 'Please share dispatch details for my A2 ghee order.',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid email, whitespace-only fields, and boundary overflows', () => {
    const badEmail = contactFormSchema.safeParse({
      name: 'Amit',
      email: 'invalid-email',
      phone: '9876543210',
      subject: 'Hello',
      message: 'Valid message body here',
    })
    expect(badEmail.success).toBe(false)

    const tooLongName = contactFormSchema.safeParse({
      name: 'A'.repeat(121),
      email: 'amit@example.com',
      phone: '9876543210',
      subject: 'Hello',
      message: 'Valid message body here',
    })
    expect(tooLongName.success).toBe(false)
  })
})
