import { useMemo, useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router'
import { Button } from '../../../components/common/Button.jsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { parseExcelOrCSV, mapParsedDataToUsers, downloadExcelTemplate } from '../../../lib/excelParser.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { FILE_LIMITS, FILE_TYPES, validateAdminRecord, validateFile } from '../../../lib/validation.js'
import { cn } from '../../../lib/utils.js'

const fieldClassName =
  'mt-1 w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-text outline-none transition focus:border-accent'

function StatusBadge({ tone = 'neutral', children }) {
  const tones = {
    success: 'border-[#486B5B]/30 bg-[#486B5B]/10 text-[#2f5546]',
    warning: 'border-accent/40 bg-accent/15 text-brand',
    danger: 'border-error/40 bg-error/10 text-[#8B3A2A]',
    neutral: 'border-border bg-surface-muted text-text-muted',
  }

  return (
    <span className={`inline-flex rounded-md border px-2 py-1 text-xs font-bold ${tones[tone] || tones.neutral}`}>
      {children}
    </span>
  )
}

function getStatusTone(value) {
  const normalized = String(value || '').toLowerCase()

  if (normalized.includes('active') || normalized.includes('published') || normalized.includes('confirmed')) {
    return 'success'
  }

  if (normalized.includes('pending') || normalized.includes('draft') || normalized.includes('reset')) {
    return 'warning'
  }

  if (normalized.includes('inactive') || normalized.includes('blocked') || normalized.includes('not saved')) {
    return 'danger'
  }

  return 'neutral'
}

function AdminNotification({ notification, onDismiss }) {
  if (!notification) {
    return null
  }

  const isError = notification.type === 'error'

  return (
    <div
      className={`mb-4 flex items-start justify-between gap-3 rounded-md border px-4 py-3 text-sm ${
        isError ? 'border-error/40 bg-error/10 text-[#8B3A2A]' : 'border-[#486B5B]/35 bg-[#486B5B]/10 text-[#2f5546]'
      }`}
      role="status"
    >
      <span>{notification.message}</span>
      <button className="font-bold text-current" onClick={onDismiss} type="button">
        Dismiss
      </button>
    </div>
  )
}

function ConfirmModal({ recordLabel, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-brand/55 px-4">
      <div className="w-full max-w-md rounded-md border border-border bg-surface p-6 shadow-[0_22px_60px_rgba(16,38,61,0.28)]">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-error">Confirm delete</p>
        <h2 className="mt-2 font-serif text-2xl font-semibold text-brand">Remove this record?</h2>
        <p className="mt-3 text-sm leading-6 text-text-muted">
          This will remove <span className="font-semibold text-text">{recordLabel}</span> from the demo admin list.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={onCancel} type="button" variant="secondary">
            Cancel
          </Button>
          <Button className="bg-error hover:bg-[#c66b45]" onClick={onConfirm} type="button">
            Delete
          </Button>
        </div>
      </div>
    </div>
  )
}

function AdminRecordForm({ errors = {}, fields, formPanelVariant, formState, mode, onCancel, onChange, onSubmit }) {
  const isWide = formPanelVariant === 'wide'
  const formFieldClassName = isWide
    ? 'mt-2 h-11 w-full rounded-md border border-border bg-white px-3 text-sm text-text outline-none transition focus:border-accent'
    : fieldClassName

  return (
    <Card className={isWide ? 'min-w-[320px] rounded-md bg-white p-7' : 'bg-white'}>
      <div className={isWide ? 'flex max-w-[310px] flex-col gap-2' : 'flex flex-col gap-1'}>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">
          {mode === 'edit' ? 'Edit record' : 'Create record'}
        </p>
        <h2 className={isWide ? 'font-serif text-xl font-semibold leading-snug text-brand' : 'font-serif text-xl font-semibold text-brand'}>
          {mode === 'edit' ? 'Update selected details' : 'Enter management details'}
        </h2>
      </div>

      <form className={isWide ? 'mt-6 grid grid-cols-2 gap-5' : 'mt-5 grid gap-4 md:grid-cols-2'} onSubmit={onSubmit}>
        {fields.map((field) => {
          const fieldId = `admin-field-${field.name}`
          const value = formState[field.name] || ''

          return (
            <label
              className={field.full ? 'block md:col-span-2' : isWide ? 'block min-w-0' : 'block'}
              htmlFor={fieldId}
              key={field.name}
            >
              <span className="text-sm font-semibold text-text">{field.label}</span>
              {field.type === 'select' ? (
                <select
                  aria-invalid={Boolean(errors[field.name])}
                  className={`${formFieldClassName} ${errors[field.name] ? 'border-error focus:border-error' : ''}`}
                  id={fieldId}
                  name={field.name}
                  onChange={onChange}
                  required={field.required}
                  value={value}
                >
                  <option value="" disabled hidden>Select</option>
                  {field.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : field.type === 'textarea' ? (
                <textarea
                  aria-invalid={Boolean(errors[field.name])}
                  className={`${formFieldClassName} min-h-24 resize-y py-2 ${errors[field.name] ? 'border-error focus:border-error' : ''}`}
                  id={fieldId}
                  name={field.name}
                  onChange={onChange}
                  required={field.required}
                  value={value}
                />
              ) : (
                <input
                  aria-invalid={Boolean(errors[field.name])}
                  className={`${formFieldClassName} ${errors[field.name] ? 'border-error focus:border-error' : ''}`}
                  id={fieldId}
                  name={field.name}
                  onChange={onChange}
                  required={field.required}
                  type={field.type || 'text'}
                  value={value}
                />
              )}
              {errors[field.name] ? (
                <span className="mt-1 block text-xs font-semibold text-error">{errors[field.name]}</span>
              ) : null}
            </label>
          )
        })}

        <div className={isWide ? 'col-span-2 flex flex-wrap justify-end gap-3 pt-1' : 'flex flex-wrap justify-end gap-2 md:col-span-2'}>
          <Button onClick={onCancel} type="button" variant="secondary">
            Clear
          </Button>
          <Button type="submit">{mode === 'edit' ? 'Update record' : 'Create record'}</Button>
        </div>
      </form>
    </Card>
  )
}

function AdminRecordTable({ columns, getRecordLabel, onDelete, onEdit, records, onViewDetails, onManageCourses }) {
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 5

  useEffect(() => {
    setCurrentPage(1)
  }, [records.length])

  const totalRecords = records.length
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize))
  const startIndex = (currentPage - 1) * pageSize
  const paginatedRecords = records.slice(startIndex, startIndex + pageSize)

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
              {columns.map((column) => (
                <th className="px-3 py-3 font-bold" key={column.key}>
                  {column.label}
                </th>
              ))}
              <th className="px-3 py-3 text-right font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRecords.map((record) => {
              const hasErrors = !!record.validationErrors
              return (
                <tr
                  className="border-b border-border bg-white transition-colors hover:bg-brand-light"
                  key={record.id}
                >
                  {columns.map((column) => {
                    const value = record[column.key]
                    const errorMsg = record.validationErrors?.[column.key]
                    return (
                      <td className={`px-3 py-3 align-top text-text ${errorMsg ? 'text-error font-semibold' : ''}`} key={column.key}>
                        {column.isStatus ? <StatusBadge tone={getStatusTone(value)}>{value}</StatusBadge> : column.render?.(record) || value}
                        {errorMsg && (
                          <p className="text-xs text-error font-semibold mt-1">
                            {errorMsg}
                          </p>
                        )}
                      </td>
                    )
                  })}
                  <td className="px-3 py-3 text-right">
                    <div className="flex justify-end items-center gap-2">

                      {onManageCourses && (
                        <Button className="min-h-9 px-3 bg-accent hover:bg-accent/90 text-brand font-bold cursor-pointer" onClick={() => onManageCourses(record)} type="button">
                          Manage Courses
                        </Button>
                      )}
                      <Button className="min-h-9 px-3 cursor-pointer" onClick={() => onEdit(record)} type="button" variant="primary">
                        Edit
                      </Button>
                      <Button className="min-h-9 px-3 text-error cursor-pointer" onClick={() => onDelete(record)} type="button" variant="ghost">
                        Delete
                      </Button>
                    </div>
                    <span className="sr-only">{getRecordLabel(record)}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-border px-1 py-4 sm:flex-row text-xs font-semibold text-text-muted">
          <div>
            Showing <span className="font-bold text-brand">{startIndex + 1}</span> to{' '}
            <span className="font-bold text-brand">{Math.min(startIndex + pageSize, totalRecords)}</span> of{' '}
            <span className="font-bold text-brand">{totalRecords}</span> records
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <Button
              variant="secondary"
              className="px-3 py-1 min-h-8 cursor-pointer text-xs disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
            >
              First
            </Button>
            <Button
              variant="secondary"
              className="px-3 py-1 min-h-8 cursor-pointer text-xs disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Prev
            </Button>
            
            {Array.from({ length: totalPages }).map((_, idx) => {
              const pageNum = idx + 1
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? 'primary' : 'secondary'}
                  className="w-8 h-8 p-0 min-h-8 min-w-8 cursor-pointer text-xs font-bold"
                  onClick={() => setCurrentPage(pageNum)}
                >
                  {pageNum}
                </Button>
              )
            })}
            
            <Button
              variant="secondary"
              className="px-3 py-1 min-h-8 cursor-pointer text-xs disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
            <Button
              variant="secondary"
              className="px-3 py-1 min-h-8 cursor-pointer text-xs disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
            >
              Last
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export function AdminManagementPage({
  columns,
  createButtonLabel,
  description,
  emptyRecord,
  fields,
  filters = [],
  formPanelVariant = 'default',
  getRecordLabel,
  initialRecords,
  records: externalRecords,
  onSave,
  onDelete: externalOnDelete,
  searchKeys,
  title,
  onManageCourses,
  hideHeader = false,
})
{
  const { db, addStudent, deleteStudent, resetDatabase, updateProfile } = useUniversity()
  const navigate = useNavigate()
  const location = useLocation()

  const isStudentMgmt = title === 'Student Management';
  const isFacultyMgmt = title === 'Faculty Management';
  const isUserMgmt = title === 'User Management' || isStudentMgmt || isFacultyMgmt;

  // Determine the actual default record (autofill if navigating from access request notification)
  const defaultRecord = useMemo(() => {
    if (isStudentMgmt && location.state?.autofillStudent) {
      const autofill = location.state.autofillStudent;
      const matchedDept = db.departmentRecords?.find(d => d.name === autofill.department || d.code === autofill.department);
      const deptCode = matchedDept ? matchedDept.code : '';
      const term = String(autofill.semester || '').replace('Semester ', '').trim();
      const sec = String(autofill.section || '').replace('Sec ', '').trim();

      return {
        reg_no: autofill.regNo || '',
        name: autofill.name || '',
        email: autofill.email || '',
        phone: autofill.phone || '',
        address: autofill.address || '',
        department_code: deptCode,
        semester_term: term,
        section_name: sec,
        username: autofill.email ? autofill.email.split('@')[0] : '',
        authStatus: 'Active',
      };
    }
    return emptyRecord;
  }, [isStudentMgmt, location.state, emptyRecord, db.departmentRecords])

  useEffect(() => {
    if (isStudentMgmt && location.state?.autofillStudent) {
      const autofill = location.state.autofillStudent;
      const matchedDept = db.departmentRecords?.find(d => d.name === autofill.department || d.code === autofill.department);
      const deptCode = matchedDept ? matchedDept.code : '';
      const term = String(autofill.semester || '').replace('Semester ', '').trim();
      const sec = String(autofill.section || '').replace('Sec ', '').trim();

      setFormState({
        reg_no: autofill.regNo || '',
        name: autofill.name || '',
        email: autofill.email || '',
        phone: autofill.phone || '',
        address: autofill.address || '',
        department_code: deptCode,
        semester_term: term,
        section_name: sec,
        username: autofill.email ? autofill.email.split('@')[0] : '',
        authStatus: 'Active',
      });
      setMode('create');

      // Clear location state so that future updates/resets don't reload autofill data
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [isStudentMgmt, location.state, db.departmentRecords, location.pathname, navigate]);

  const isExternal = externalRecords !== undefined;

  const handleViewDetails = (record) => {
    navigate(`/admin/students/${record.email}`)
  }

  const [uploadedRecords, setUploadedRecords] = useState(() => {
    if (!isUserMgmt) return []
    const raw = localStorage.getItem('uploaded_users')
    if (raw) {
      try {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          return parsed.map((u) => {
            const emailPrefix = u.email ? u.email.split('@')[0] : 'user'
            const idVal = u.reg_no || u.employee_id || u.id || `uploaded-${u.email}`
            return {
              id: idVal,
              name: u.name || 'User',
              email: u.email,
              role: String(u.role).charAt(0).toUpperCase() + String(u.role).slice(1).toLowerCase(),
              department_code: u.department || u.department_code || 'N/A',
              semester_term: u.semester || u.semester_term || 'N/A',
              section_name: u.section || u.section_name || 'N/A',
              reg_no: u.reg_no || idVal,
              employee_id: u.employee_id || idVal,
              username: emailPrefix,
              authStatus: u.validationErrors ? 'Not Saved' : 'Active',
              designation: u.designation || 'Professor',
              validationErrors: u.validationErrors,
            }
          })
        }
      } catch (e) {
        console.error('Error loading uploaded users initially:', e)
      }
    }
    return []
  })

  const [localRecords, setLocalRecords] = useState(() => {
    if (isExternal) return []
    let allRecords = initialRecords
    if (isUserMgmt) {
      const uploadedUsersRaw = localStorage.getItem('uploaded_users')
      if (uploadedUsersRaw) {
        try {
          const parsed = JSON.parse(uploadedUsersRaw)
          if (Array.isArray(parsed) && parsed.length > 0) {
            allRecords = parsed.map((u) => {
              const emailPrefix = u.email ? u.email.split('@')[0] : 'user'
              const idVal = u.reg_no || u.employee_id || u.id || `uploaded-${u.email}`
              return {
                id: idVal,
                name: u.name || 'User',
                email: u.email,
                role: String(u.role).charAt(0).toUpperCase() + String(u.role).slice(1).toLowerCase(),
                department_code: u.department || u.department_code || 'N/A',
                semester_term: u.semester || u.semester_term || 'N/A',
                section_name: u.section || u.section_name || 'N/A',
                reg_no: u.reg_no || idVal,
                employee_id: u.employee_id || idVal,
                username: emailPrefix,
                authStatus: u.validationErrors ? 'Not Saved' : 'Active',
                designation: u.designation || 'Professor',
                validationErrors: u.validationErrors,
              }
            })
          }
        } catch (e) {
          console.error('Error loading uploaded users initially:', e)
        }
      }
    }
    
    if (isStudentMgmt) {
      return allRecords.filter((r) => String(r.role).toLowerCase() === 'student')
    }
    if (isFacultyMgmt) {
      return allRecords.filter((r) => String(r.role).toLowerCase() === 'faculty')
    }
    return allRecords
  })

  const records = useMemo(() => {
    const base = isExternal ? externalRecords : localRecords;
    if (!isUserMgmt) return base;

    let roleFiltered = uploadedRecords;
    if (isStudentMgmt) {
      roleFiltered = uploadedRecords.filter((r) => String(r.role).toLowerCase() === 'student')
    } else if (isFacultyMgmt) {
      roleFiltered = uploadedRecords.filter((r) => String(r.role).toLowerCase() === 'faculty')
    }

    const baseEmails = new Set(base.map(r => String(r.email || '').trim().toLowerCase()));
    const extra = roleFiltered.filter(r => {
      const email = String(r.email || '').trim().toLowerCase();
      return r.validationErrors || !baseEmails.has(email);
    });

    let resultRecords = [...extra, ...base];
    
    const validDepartments = db.departmentRecords ? db.departmentRecords.map(d => d.code.toLowerCase()) : []
    const validSemesters = db.semesterRecords ? db.semesterRecords.map(s => s.term.toLowerCase()) : []
    const validSections = db.sectionRecords ? db.sectionRecords.map(s => s.section_name.toLowerCase()) : []

    resultRecords = resultRecords.map(u => {
      if (String(u.id).startsWith('uploaded-') && String(u.role).toLowerCase() === 'student') {
        const d = String(u.department_code || '').toLowerCase()
        const s = String(u.semester_term || '').toLowerCase()
        const sec = String(u.section_name || '').toLowerCase()
        
        let dbErrors = {}
        if (d && d !== 'n/a' && validDepartments.length > 0 && !validDepartments.includes(d)) dbErrors.department_code = "Not in database."
        if (s && s !== 'n/a' && validSemesters.length > 0 && !validSemesters.includes(s)) dbErrors.semester_term = "Not in database."
        if (sec && sec !== 'n/a' && validSections.length > 0 && !validSections.includes(sec)) dbErrors.section_name = "Not in database."
        
        if (Object.keys(dbErrors).length > 0) {
          const newErrors = { ...(u.validationErrors || {}), ...dbErrors }
          return {
            ...u,
            validationErrors: newErrors,
            authStatus: 'Not Saved'
          }
        }
      }
      return u
    })

    return resultRecords;
  }, [isExternal, externalRecords, localRecords, uploadedRecords, isUserMgmt, isStudentMgmt, isFacultyMgmt, db.departmentRecords, db.semesterRecords, db.sectionRecords]);

  const setRecords = isExternal ? () => {} : setLocalRecords;

  const [formState, setFormState] = useState(defaultRecord)
  const [mode, setMode] = useState('create')
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('All')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false)
  const [notification, setNotification] = useState(null)
  const [formErrors, setFormErrors] = useState({})
  const [hasUploadedUsers, setHasUploadedUsers] = useState(() => {
    if (isUserMgmt) {
      const raw = localStorage.getItem('uploaded_users')
      if (raw) {
        try {
          const parsed = JSON.parse(raw)
          return Array.isArray(parsed) && parsed.length > 0
        } catch {
          return false
        }
      }
    }
    return false
  })

  const filterOptions = useMemo(() => {
    return ['All', ...filters]
  }, [filters])

  const filteredRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return records.filter((record) => {
      const matchesFilter =
        activeFilter === 'All' ||
        Object.values(record).some((value) => String(value).toLowerCase() === activeFilter.toLowerCase())
      const matchesSearch =
        !normalizedQuery ||
        searchKeys.some((key) => String(record[key] || '').toLowerCase().includes(normalizedQuery))

      return matchesFilter && matchesSearch
    })
  }, [activeFilter, query, records, searchKeys])

  function resetForm() {
    setFormState(emptyRecord)
    setMode('create')
    setFormErrors({})
  }

  function handleChange(event) {
    const { name, value } = event.target
    setFormState((current) => ({ ...current, [name]: value }))
    setFormErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  function handleSubmit(event) {
    event.preventDefault()

    const validationMessage = validateAdminRecord(formState, fields, { title, records, mode })
    if (validationMessage) {
      const relatedField = fields.find((field) => validationMessage.toLowerCase().includes(field.label.toLowerCase()))
      setFormErrors(relatedField ? { [relatedField.name]: validationMessage } : {})
      setNotification({ type: 'error', message: validationMessage })
      return
    }

    if (!isExternal && (!formState.id || !String(formState.id).trim())) {
      setNotification({ type: 'error', message: 'Record ID is required before saving.' })
      return
    }

    if (isExternal) {
      if (onSave) {
        try {
          onSave(formState, mode)
          setNotification({ type: 'success', message: `${getRecordLabel(formState)} saved successfully.` })
          resetForm()
        } catch (e) {
          setNotification({ type: 'error', message: e.message || 'Error saving record.' })
        }
      }
    } else {
      if (mode === 'edit') {
        const originalRecord = records.find((r) => r.id === formState.id)
        const wasInvalid = originalRecord && originalRecord.validationErrors

        setRecords((current) => current.map((record) => (record.id === formState.id ? { ...formState, validationErrors: null } : record)))
        setUploadedRecords((current) => current.map((record) => (record.id === formState.id ? { ...formState, validationErrors: null } : record)))
        
        // Sync manual edits back to localStorage
        const existingRaw = localStorage.getItem('uploaded_users')
        if (existingRaw) {
          try {
            const parsed = JSON.parse(existingRaw)
            if (Array.isArray(parsed)) {
              const updated = parsed.map((u) => {
                if (u.id === formState.id || u.email === formState.email) {
                  return {
                    ...u,
                    name: formState.name,
                    email: formState.email,
                    role: String(formState.role).toLowerCase(),
                    department: formState.department,
                    semester: formState.semester,
                    section: formState.section,
                    validationErrors: null,
                  }
                }
                return u
              })
              localStorage.setItem('uploaded_users', JSON.stringify(updated))
            }
          } catch (e) {
            console.error('Error updating edited user in localStorage:', e)
          }
        }

        setNotification({ type: 'success', message: `${getRecordLabel(formState)} updated successfully.` })

        // Sync manual edits back to the centralized DB for student profiles
        if (isUserMgmt && String(formState.role).toLowerCase() === 'student') {
          if (wasInvalid) {
            addStudent({
              name: formState.name,
              email: formState.email,
              department: formState.department,
              semester: formState.semester,
              section: formState.section
            })
          } else {
            updateProfile(formState.email, {
              name: formState.name,
              department: formState.department,
              semester: formState.semester,
              section: formState.section
            })
          }
        }
      } else {
        const duplicate = records.some((record) => record.id.toLowerCase() === formState.id.toLowerCase())

        if (duplicate) {
          setNotification({ type: 'error', message: 'A record with this ID already exists.' })
          return
        }

        setRecords((current) => [formState, ...current])
        setNotification({ type: 'success', message: `${getRecordLabel(formState)} created successfully.` })

        // Sync manual addition of students to UniversityContext and save custom credential to uploaded_users in localStorage
        if (isUserMgmt) {
          const existingUploadedRaw = localStorage.getItem('uploaded_users')
          let existingUploaded = []
          if (existingUploadedRaw) {
            try {
              existingUploaded = JSON.parse(existingUploadedRaw)
              if (!Array.isArray(existingUploaded)) existingUploaded = []
            } catch {
              existingUploaded = []
            }
          }
          
          const newManualCred = {
            id: formState.id,
            name: formState.name,
            email: formState.email,
            role: String(formState.role).toLowerCase(),
            password: formState.password || 'password123',
            department: formState.department || 'N/A',
            semester: formState.semester || 'N/A',
            section: formState.section || 'N/A'
          };
          
          localStorage.setItem('uploaded_users', JSON.stringify([...existingUploaded, newManualCred]));
          
          if (String(formState.role).toLowerCase() === 'student') {
            addStudent({
              name: formState.name,
              email: formState.email,
              department: formState.department,
              semester: formState.semester,
              section: formState.section
            });
          }
        }
      }
      resetForm()
    }
  }

  function handleEdit(record) {
    setFormState(record)
    setMode('edit')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDeleteAll = () => {
    console.log('--- Clearing all custom uploaded users ---')
    // 1. Clear localStorage custom users and reset centralized DB
    if (isUserMgmt) {
      localStorage.removeItem('uploaded_users')
      setHasUploadedUsers(false)
      resetDatabase()
      
      let defaultRecords = initialRecords
      if (isStudentMgmt) {
        defaultRecords = initialRecords.filter((r) => String(r.role).toLowerCase() === 'student')
      } else if (isFacultyMgmt) {
        defaultRecords = initialRecords.filter((r) => String(r.role).toLowerCase() === 'faculty')
      }
      setRecords(defaultRecords)
    } else {
      setRecords([])
    }

    // 2. Show notification
    setNotification({
      type: 'success',
      message: 'All custom spreadsheet credentials and records have been cleared, resetting to seeded clean defaults.',
    })

    // 3. Close confirmation modal
    setShowClearAllConfirm(false)
  }

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const fileError = validateFile(file, {
      label: 'Spreadsheet upload',
      required: true,
      extensions: FILE_TYPES.spreadsheet,
      maxSizeBytes: FILE_LIMITS.spreadsheet,
    })
    if (fileError) {
      setNotification({ type: 'error', message: fileError })
      event.target.value = ''
      return
    }

    try {
      console.log('--- Started file upload handler ---')
      console.log('File info:', { name: file.name, size: file.size, type: file.type })
      
      setNotification({ type: 'info', message: 'Parsing uploaded file...' })
      
      const parsedRows = await parseExcelOrCSV(file)
      console.log('Raw parsed rows from spreadsheet:', parsedRows)
      
      const newUsers = mapParsedDataToUsers(parsedRows)
      console.log('Mapped and validated users:', newUsers)

      const validDepartments = db.departmentRecords ? db.departmentRecords.map(d => d.code.toLowerCase()) : []
      const validSemesters = db.semesterRecords ? db.semesterRecords.map(s => s.term.toLowerCase()) : []
      const validSections = db.sectionRecords ? db.sectionRecords.map(s => s.section_name.toLowerCase()) : []

      newUsers.forEach(u => {
        if (String(u.role).toLowerCase() === 'student') {
           const d = String(u.department || '').toLowerCase()
           const s = String(u.semester || '').toLowerCase()
           const sec = String(u.section || '').toLowerCase()
           
           let dbErrors = {}
           if (d && validDepartments.length > 0 && !validDepartments.includes(d)) dbErrors.department_code = "Not in database."
           if (s && validSemesters.length > 0 && !validSemesters.includes(s)) dbErrors.semester_term = "Not in database."
           if (sec && validSections.length > 0 && !validSections.includes(sec)) dbErrors.section_name = "Not in database."
           
           if (Object.keys(dbErrors).length > 0) {
             u.validationErrors = { ...(u.validationErrors || {}), ...dbErrors }
           }
        }
      })

      // Save to localStorage temporarily for demo purposes
      const existingUploadedRaw = localStorage.getItem('uploaded_users')
      let existingUploaded = []
      if (existingUploadedRaw) {
        try {
          existingUploaded = JSON.parse(existingUploadedRaw)
          if (!Array.isArray(existingUploaded)) {
            existingUploaded = []
          }
        } catch (e) {
          console.error('Error parsing existing uploaded users from localStorage:', e)
          existingUploaded = []
        }
      }

      // Duplicate-handling: overwrite old record with the same email
      const newEmails = new Set(newUsers.map((u) => String(u.email || '').trim().toLowerCase()))
      const filteredExistingUploaded = existingUploaded.filter(
        (u) => !newEmails.has(String(u.email || '').trim().toLowerCase())
      )
      const updatedUploadedList = [...filteredExistingUploaded, ...newUsers]

      localStorage.setItem('uploaded_users', JSON.stringify(updatedUploadedList))
      setHasUploadedUsers(updatedUploadedList.length > 0)
      console.log('Successfully saved to localStorage. Total users:', updatedUploadedList.length)

      // Sync new student records into the centralized UniversityContext database (only valid ones)
      if (isUserMgmt) {
        newUsers.forEach((u) => {
          if (!u.validationErrors && String(u.role).toLowerCase() === 'student') {
            addStudent({
              name: u.name,
              email: u.email,
              department: u.department,
              semester: u.semester,
              section: u.section
            });
          }
        });
      }

      // Merge new users with the React table state (overwrite duplicates with same email, preserving all roles in the UI)
      const newTableRecords = newUsers.map((u) => {
        const emailPrefix = u.email ? u.email.split('@')[0] : 'user'
        const idVal = u.reg_no || u.id || `uploaded-${u.email}`
        return {
          id: idVal,
          name: u.name,
          email: u.email,
          role: String(u.role).charAt(0).toUpperCase() + String(u.role).slice(1).toLowerCase(),
          department_code: u.department || 'N/A',
          semester_term: u.semester || 'N/A',
          section_name: u.section || 'N/A',
          reg_no: idVal,
          employee_id: idVal,
          username: emailPrefix,
          authStatus: u.validationErrors ? 'Not Saved' : 'Active',
          designation: 'Professor',
          validationErrors: u.validationErrors,
        }
      })
      
      console.log('New table records mapped:', newTableRecords)

      setUploadedRecords((current) => {
        const nextUploaded = [
          ...newTableRecords,
          ...current.filter((r) => !newEmails.has(String(r.email || '').trim().toLowerCase()))
        ]
        return nextUploaded
      })

      setRecords((current) => {
        const currentFiltered = current.filter(
          (r) => !newEmails.has(String(r.email || '').trim().toLowerCase())
        )
        
        let nextTableRecords = newTableRecords
        if (isStudentMgmt) {
          nextTableRecords = newTableRecords.filter((r) => String(r.role).toLowerCase() === 'student')
        } else if (isFacultyMgmt) {
          nextTableRecords = newTableRecords.filter((r) => String(r.role).toLowerCase() === 'faculty')
        }
        
        const nextRecords = [...nextTableRecords, ...currentFiltered]
        console.log('Updated records state:', nextRecords)
        return nextRecords
      })

      setNotification({
        type: 'success',
        message: `Successfully uploaded ${newUsers.length} user credential(s) from ${file.name}.`,
      })
    } catch (err) {
      console.error('Spreadsheet upload failed with error:', err)
      setNotification({
        type: 'error',
        message: err.message || 'An error occurred while uploading user credentials.',
      })
    } finally {
      // Reset input value so same file can be uploaded again
      event.target.value = ''
    }
  }

  function confirmDelete() {
    if (pendingDelete) {
      setUploadedRecords((current) => current.filter((record) => record.id !== pendingDelete.id && String(record.email || '').toLowerCase() !== String(pendingDelete.email || '').toLowerCase()))

      if (isUserMgmt) {
        try {
          const uploadedUsersRaw = localStorage.getItem('uploaded_users')
          if (uploadedUsersRaw) {
            const uploaded = JSON.parse(uploadedUsersRaw)
            if (Array.isArray(uploaded)) {
              const updated = uploaded.filter(
                (u) =>
                  String(u.id || '').trim().toLowerCase() !== String(pendingDelete.id || '').trim().toLowerCase() &&
                  String(u.email || '').trim().toLowerCase() !== String(pendingDelete.email || '').trim().toLowerCase()
              )
              localStorage.setItem('uploaded_users', JSON.stringify(updated))
              setHasUploadedUsers(updated.length > 0)
            }
          }
        } catch (e) {
          console.error('Error deleting uploaded user:', e)
        }
      }
    }

    if (isExternal) {
      if (externalOnDelete) {
        try {
          externalOnDelete(pendingDelete)
          setNotification({ type: 'success', message: `${getRecordLabel(pendingDelete)} deleted successfully.` })
        } catch (e) {
          setNotification({ type: 'error', message: e.message || 'Error deleting record.' })
        }
      }
      setPendingDelete(null)
    } else {
      setRecords((current) => current.filter((record) => record.id !== pendingDelete.id))
      
      if (isUserMgmt) {
        if (String(pendingDelete.role).toLowerCase() === 'student') {
          deleteStudent(pendingDelete.email);
        }
      }

      setNotification({ type: 'success', message: `${getRecordLabel(pendingDelete)} deleted successfully.` })
      setPendingDelete(null)
    }
  }

  return (
    <>
      {!hideHeader ? (
        <PageHeader
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {isUserMgmt && (
                <>
                  <Button
                    onClick={downloadExcelTemplate}
                    type="button"
                    variant="outline"
                    className="cursor-pointer"
                  >
                    Download Template
                  </Button>
                  <Button
                    as="label"
                    htmlFor={`excel-upload-input-${title.replace(/\s+/g, '-').toLowerCase()}`}
                    className="cursor-pointer"
                    variant="secondary"
                  >
                    Upload Excel/CSV
                    <input
                      accept=".xlsx,.csv"
                      className="hidden"
                      id={`excel-upload-input-${title.replace(/\s+/g, '-').toLowerCase()}`}
                      onChange={handleFileUpload}
                      type="file"
                    />
                  </Button>
                  {records.length > 0 && (
                    <Button
                      onClick={() => setShowClearAllConfirm(true)}
                      type="button"
                      className="bg-error hover:bg-[#c66b45] text-white cursor-pointer"
                    >
                      Delete All
                    </Button>
                  )}
                </>
              )}
            </div>
          }
          description={description}
          title={title}
        />
      ) : (
        <div className="mb-4 flex flex-wrap justify-end gap-2">
          {isUserMgmt && (
            <>
              <Button
                onClick={downloadExcelTemplate}
                type="button"
                variant="outline"
                className="cursor-pointer"
              >
                Download Template
              </Button>
              <Button
                as="label"
                htmlFor={`excel-upload-input-${title.replace(/\s+/g, '-').toLowerCase()}`}
                className="cursor-pointer"
                variant="secondary"
              >
                Upload Excel/CSV
                <input
                  accept=".xlsx,.csv"
                  className="hidden"
                  id={`excel-upload-input-${title.replace(/\s+/g, '-').toLowerCase()}`}
                  onChange={handleFileUpload}
                  type="file"
                />
              </Button>
              {records.length > 0 && (
                <Button
                  onClick={() => setShowClearAllConfirm(true)}
                  type="button"
                  className="bg-error hover:bg-[#c66b45] text-white cursor-pointer"
                >
                  Delete All
                </Button>
              )}
            </>
          )}
        </div>
      )}

      <AdminNotification notification={notification} onDismiss={() => setNotification(null)} />

      <section className={formPanelVariant === 'wide' ? 'grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]' : 'grid gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]'}>
        <AdminRecordForm
          errors={formErrors}
          fields={fields}
          formPanelVariant={formPanelVariant}
          formState={formState}
          mode={mode}
          onCancel={resetForm}
          onChange={handleChange}
          onSubmit={handleSubmit}
        />

        <Card>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Records</p>
              <h2 className="mt-1 font-serif text-xl font-semibold text-brand">{filteredRecords.length} shown</h2>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wide text-text-muted">Search</span>
                <input
                  className={fieldClassName}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search records"
                  type="search"
                  value={query}
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wide text-text-muted">Filter</span>
                <select className={fieldClassName} onChange={(event) => setActiveFilter(event.target.value)} value={activeFilter}>
                  {filterOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="mt-5">
            {filteredRecords.length ? (
              <AdminRecordTable
                columns={columns}
                getRecordLabel={getRecordLabel}
                onDelete={setPendingDelete}
                onEdit={handleEdit}
                onViewDetails={handleViewDetails}
                onManageCourses={onManageCourses}
                records={filteredRecords}
              />
            ) : (
              <div className="rounded-md border border-dashed border-border bg-white px-4 py-10 text-center">
                <p className="font-semibold text-brand">No records found</p>
                <p className="mt-1 text-sm text-text-muted">Adjust the search or filter to continue managing records.</p>
              </div>
            )}
          </div>
        </Card>
      </section>

      {pendingDelete ? (
        <ConfirmModal
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
          recordLabel={getRecordLabel(pendingDelete)}
        />
      ) : null}

      {showClearAllConfirm ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-brand/55 px-4">
          <div className="w-full max-w-md rounded-md border border-border bg-surface p-6 shadow-[0_22px_60px_rgba(16,38,61,0.28)]">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-error">Warning</p>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-brand">Delete All Records?</h2>
            <p className="mt-3 text-sm leading-6 text-text-muted">
              This will permanently remove **all custom uploaded spreadsheet credentials** (both student and faculty accounts) from browser storage and clear the table.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button onClick={() => setShowClearAllConfirm(false)} type="button" variant="secondary">
                Cancel
              </Button>
              <Button className="bg-error hover:bg-[#c66b45] text-white cursor-pointer" onClick={handleDeleteAll} type="button">
                Yes, Delete All
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
