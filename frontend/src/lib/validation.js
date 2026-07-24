const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const NAME_RE = /^[A-Za-z ]+$/
const USERNAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{2,29}$/
const ACADEMIC_CODE_RE = /^(?=.*[A-Za-z])[A-Za-z0-9-]+$/
const ACADEMIC_YEAR_RE = /^\d{4}-\d{4}$/

export const FILE_LIMITS = {
  assignmentPdf: 10 * 1024 * 1024,
  identityDocument: 10 * 1024 * 1024,
  profilePicture: 5 * 1024 * 1024,
  studyMaterial: 50 * 1024 * 1024,
  examMaterial: 25 * 1024 * 1024,
  spreadsheet: 10 * 1024 * 1024,
}

export const FILE_TYPES = {
  pdf: ['.pdf'],
  identityDocument: ['.pdf', '.jpg', '.jpeg', '.png'],
  profilePicture: ['.jpg', '.jpeg', '.png'],
  studyMaterial: ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.csv', '.zip', '.rar', '.jpg', '.jpeg', '.png'],
  examMaterial: ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.csv', '.jpg', '.jpeg', '.png'],
  spreadsheet: ['.xlsx', '.csv'],
  reportAttachment: ['.jpg', '.jpeg', '.png', '.pdf', '.docx'],
}

export function trimValue(value) {
  return String(value ?? '').trim()
}

export function isBlank(value) {
  return trimValue(value) === ''
}

export function isValidEmail(value) {
  const email = trimValue(value)
  return EMAIL_RE.test(email) && !email.startsWith('@') && !email.includes('..')
}

export function isValidMobile(value) {
  return /^\d{10}$/.test(trimValue(value))
}

export function isValidName(value) {
  const name = trimValue(value)
  return NAME_RE.test(name) && /[A-Za-z]/.test(name)
}

export function isValidUsername(value) {
  return USERNAME_RE.test(trimValue(value))
}

export function isValidAcademicCode(value) {
  const code = trimValue(value)
  return ACADEMIC_CODE_RE.test(code) && !/^\d+$/.test(code)
}

export function passwordErrors(value) {
  const password = String(value ?? '')
  const errors = []
  if (password.length < 8) errors.push('at least 8 characters')
  if (!/[A-Z]/.test(password)) errors.push('one uppercase letter')
  if (!/[a-z]/.test(password)) errors.push('one lowercase letter')
  if (!/\d/.test(password)) errors.push('one number')
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('one special character')
  return errors
}

export function passwordMessage(value) {
  const errors = passwordErrors(value)
  return errors.length ? `Password must contain ${errors.join(', ')}.` : ''
}

export function todayDateString() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today.toISOString().slice(0, 10)
}

export function isBeforeToday(value) {
  if (!value) return false
  const selected = new Date(`${value}T00:00:00`)
  const today = new Date(`${todayDateString()}T00:00:00`)
  return selected < today
}

export function isFutureDate(value) {
  if (!value) return false
  const selected = new Date(`${value}T00:00:00`)
  const today = new Date(`${todayDateString()}T00:00:00`)
  return selected > today
}

export function getExtension(fileOrName) {
  const name = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name
  const cleaned = String(name || '').toLowerCase()
  const index = cleaned.lastIndexOf('.')
  return index >= 0 ? cleaned.slice(index) : ''
}

export function formatFileSize(bytes) {
  if (!bytes) return '0 MB'
  return `${(bytes / (1024 * 1024)).toFixed(bytes >= 1024 * 1024 ? 1 : 2)} MB`
}

export function validateFile(file, { label = 'File', required = false, extensions = [], maxSizeBytes } = {}) {
  if (!file) {
    return required ? `${label} is required.` : ''
  }

  const ext = getExtension(file)
  if (extensions.length && !extensions.includes(ext)) {
    return `${label} must be one of: ${extensions.map((item) => item.replace('.', '').toUpperCase()).join(', ')}.`
  }

  if (maxSizeBytes && file.size > maxSizeBytes) {
    return `${label} must not exceed ${formatFileSize(maxSizeBytes)}.`
  }

  return ''
}

export function validateBase64FilePayload(fileName, content, { label = 'File', extensions = [], required = false } = {}) {
  if (required && (isBlank(fileName) || isBlank(content))) {
    return `${label} is required.`
  }
  if (!isBlank(fileName) && extensions.length && !extensions.includes(getExtension(fileName))) {
    return `${label} must be a valid ${extensions.map((item) => item.replace('.', '').toUpperCase()).join('/')} file.`
  }
  return ''
}

export function validateNumber(value, label, { min = 0, max, integer = false } = {}) {
  if (isBlank(value)) return `${label} is required.`
  if (!/^-?\d+(\.\d+)?$/.test(trimValue(value))) return `${label} must be numeric.`
  const number = Number(value)
  if (!Number.isFinite(number)) return `${label} must be numeric.`
  if (integer && !Number.isInteger(number)) return `${label} must be a whole number.`
  if (number < min) return `${label} cannot be less than ${min}.`
  if (max !== undefined && number > max) return `${label} cannot exceed ${max}.`
  return ''
}

function duplicateError(records, record, mode, keys) {
  const currentId = String(record.id ?? '').trim().toLowerCase()
  for (const key of keys) {
    const value = trimValue(record[key]).toLowerCase()
    if (!value) continue
    const duplicate = records.some((item) => {
      const sameRecord = mode === 'edit' && String(item.id ?? '').trim().toLowerCase() === currentId
      return !sameRecord && trimValue(item[key]).toLowerCase() === value
    })
    if (duplicate) {
      const label = key.replace(/_/g, ' ')
      return `${label.charAt(0).toUpperCase()}${label.slice(1)} already exists.`
    }
  }
  return ''
}

export function validateProfileFields({ name, email, phone, code, codeLabel = 'Employee ID', department, address }) {
  if (!isValidName(name)) return 'Full name must contain letters and spaces only.'
  if (email !== undefined && !isValidEmail(email)) return 'Please enter a valid email address.'
  if (phone !== undefined && !isValidMobile(phone)) return 'Mobile number must contain exactly 10 digits.'
  if (code !== undefined && !isValidAcademicCode(code)) return `${codeLabel} must contain letters with optional numbers or hyphens.`
  if (department !== undefined && isBlank(department)) return 'Department is required.'
  if (address !== undefined && isBlank(address)) return 'Address is required.'
  return ''
}

export function validateAdminRecord(record, fields, { title = 'Record', records = [], mode = 'create' } = {}) {
  for (const field of fields) {
    const value = record[field.name]
    if (field.required && isBlank(value)) {
      return `${field.label} is required.`
    }
  }

  const nameField = ['name', 'fullName', 'department_head', 'reportingAuthority'].find((key) => record[key] !== undefined)
  if (nameField && !isBlank(record[nameField]) && !isValidName(record[nameField])) {
    return `${nameField === 'name' ? 'Full name' : 'Name'} must contain letters and spaces only.`
  }

  if (record.email !== undefined && !isBlank(record.email) && !isValidEmail(record.email)) {
    return 'Please enter a valid email address.'
  }

  if (record.phone !== undefined && !isBlank(record.phone) && !isValidMobile(record.phone)) {
    return 'Mobile number must contain exactly 10 digits.'
  }

  if (record.username !== undefined && !isBlank(record.username) && !isValidUsername(record.username)) {
    return 'Username must be 3-30 characters, start with a letter or number, and use only letters, numbers, dots, underscores, or hyphens.'
  }

  if (record.password !== undefined && !isBlank(record.password)) {
    const message = passwordMessage(record.password)
    if (message) return message
  }

  const codeKeys = [
    ['reg_no', 'Registration number'],
    ['employee_id', 'Employee ID'],
    ['course_code', 'Course code'],
    ['code', 'Code'],
  ]
  for (const [key, label] of codeKeys) {
    if (record[key] !== undefined && !isBlank(record[key]) && !isValidAcademicCode(record[key])) {
      return `${label} must contain letters with optional numbers or hyphens.`
    }
  }

  if (record.academic_year !== undefined && !ACADEMIC_YEAR_RE.test(trimValue(record.academic_year))) {
    return 'Academic year must use the YYYY-YYYY format.'
  }

  const numericRanges = {
    credits: ['Credits', 1, 12, true],
    established_year: ['Established year', 1900, new Date().getFullYear(), true],
    users: ['Assigned users', 0, 100000, true],
    cia1: ['CIA 1 score', 0, 20, false],
    cia2: ['CIA 2 score', 0, 20, false],
    assignment: ['Assignment score', 0, 10, false],
    end_term: ['End Term score', 0, 50, false],
    semester: ['Semester', 1, 8, true],
    capacity: ['Student capacity', 1, 300, true],
  }
  for (const [key, [label, min, max, integer]] of Object.entries(numericRanges)) {
    if (record[key] !== undefined && !isBlank(record[key])) {
      const message = validateNumber(record[key], label, { min, max, integer })
      if (message) return message
    }
  }

  let duplicateKeys = []
  const t = title.toLowerCase()
  if (t.includes('student')) {
    duplicateKeys = ['email', 'username', 'reg_no']
  } else if (t.includes('faculty')) {
    duplicateKeys = ['email', 'username', 'employee_id']
  } else if (t.includes('user') || t.includes('role')) {
    duplicateKeys = ['email', 'username']
  } else if (t.includes('course') || t.includes('catalog')) {
    duplicateKeys = ['course_code']
  } else if (t.includes('semester') || t.includes('term')) {
    duplicateKeys = ['code']
  } else if (t.includes('department')) {
    duplicateKeys = ['code']
  }

  const duplicate = duplicateError(records, record, mode, duplicateKeys)
  if (duplicate) return duplicate

  return ''
}
