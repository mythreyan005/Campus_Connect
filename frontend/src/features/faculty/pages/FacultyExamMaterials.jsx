import { useRef, useState } from 'react'
import { FileText, Trash2, UploadCloud } from 'lucide-react'
import { Button } from '../../../components/common/Button.jsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { cn } from '../../../lib/utils.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { FILE_LIMITS, FILE_TYPES, validateFile } from '../../../lib/validation.js'

const subjects = [
  'Cryptography',
  'Agile Software',
  'Data Structures',
  'Green Computing',
  'MERN Stack Development',
  'Theory of Computation',
]

function formatFileSize(bytes) {
  if (!bytes) {
    return '0 KB'
  }

  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getFileType(file) {
  return file.type || 'General file'
}

export function FacultyExamMaterials() {
  const inputRef = useRef(null)
  const { db, uploadExamMaterial, deleteExamMaterial } = useUniversity()
  const [selectedSubject, setSelectedSubject] = useState(subjects[0])
  const [isDragging, setIsDragging] = useState(false)
  const [toast, setToast] = useState(null)

  const materials = (db.examMaterials || []).map(m => ({
    id: String(m.id),
    name: m.name,
    subject: m.subject,
    size: m.size,
    type: m.type,
    uploadedAt: m.uploadedAt ? new Date(m.uploadedAt).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).replace(/,/g, '') : 'Recent'
  }));

  const showToastMsg = (message, type) => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  async function addFiles(fileList) {
    const selectedFiles = Array.from(fileList || [])

    if (selectedFiles.length === 0) {
      return
    }

    const readFileAsBase64 = (file) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
      });
    };

    let savedCount = 0
    for (const file of selectedFiles) {
      try {
        const fileError = validateFile(file, {
          label: file.name,
          extensions: FILE_TYPES.examMaterial,
          maxSizeBytes: FILE_LIMITS.examMaterial,
        })
        if (fileError) {
          showToastMsg(fileError, 'error')
          continue
        }
        const base64Data = await readFileAsBase64(file);
        const saved = await uploadExamMaterial({
          name: file.name,
          size: file.size,
          type: getFileType(file),
          subject: selectedSubject,
          content: base64Data
        });
        if (saved) {
          savedCount += 1
        }
      } catch (err) {
        console.error('Failed to read file:', err);
      }
    }

    if (savedCount > 0) {
      showToastMsg(`Successfully uploaded ${savedCount} resource(s) for ${selectedSubject}!`, 'success')
    } else {
      showToastMsg('No resources were saved. Please try again.', 'error')
    }
  }

  function handleUploadChange(event) {
    addFiles(event.target.files)
    event.target.value = ''
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    addFiles(event.dataTransfer.files)
  }

  function removeMaterial(id, name) {
    if (!window.confirm(`Are you sure you want to delete the exam material "${name}"?`)) {
      return
    }
    deleteExamMaterial(id)
    showToastMsg('Exam material removed successfully.', 'success')
  }

  return (
    <>
      {toast && (
        <div className={`fixed top-20 right-8 z-50 px-5 py-3 rounded-md shadow-lg font-semibold text-sm transition-all duration-300 ${
          toast.type === 'success' ? 'bg-[#486b5b] text-white' : 'bg-[#8B3A2A] text-white'
        }`}>
          {toast.message}
        </div>
      )}

      <PageHeader
        title="Exam Materials"
        description="Upload question papers, notes, answer keys, images, spreadsheets, or any other exam files for the selected subject."
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <h2 className="font-serif text-lg font-semibold text-brand">Upload Details</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-semibold text-text" htmlFor="material-subject">
                Subject
              </label>
              <select
                id="material-subject"
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-text focus:border-accent focus:outline-none"
                value={selectedSubject}
                onChange={(event) => setSelectedSubject(event.target.value)}
              >
                {subjects.map((subject) => (
                  <option key={subject}>{subject}</option>
                ))}
              </select>
            </div>

            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.jpg,.jpeg,.png"
              className="sr-only"
              onChange={handleUploadChange}
              aria-label="Upload exam materials"
            />

            <button
              type="button"
              className={cn(
                'flex min-h-56 w-full flex-col items-center justify-center rounded-md border-2 border-dashed px-5 text-center transition-colors',
                isDragging
                  ? 'border-accent bg-surface-muted text-brand'
                  : 'border-border bg-white text-text-muted hover:border-accent hover:bg-surface-muted',
              )}
              onClick={() => inputRef.current?.click()}
              onDragEnter={(event) => {
                event.preventDefault()
                setIsDragging(true)
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <UploadCloud className="mb-3 h-10 w-10 text-accent" aria-hidden="true" />
              <span className="text-base font-semibold text-brand">Choose files</span>
              <span className="mt-2 text-sm leading-6">Drop files here or click to upload</span>
              <span className="mt-1 text-xs uppercase tracking-wider text-text-muted">PDF, Office, spreadsheet, JPG, or PNG</span>
            </button>
          </div>
        </Card>

        <Card>
          <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-serif text-lg font-semibold text-brand">Uploaded Materials</h2>
              <p className="mt-1 text-sm text-text-muted">{materials.length} file{materials.length === 1 ? '' : 's'} selected</p>
            </div>
            <Button variant="secondary" onClick={() => inputRef.current?.click()}>
              Add Files
            </Button>
          </div>

          {materials.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-md bg-surface-muted p-6 text-center">
              <FileText className="mb-3 h-10 w-10 text-text-muted" aria-hidden="true" />
              <p className="text-sm font-semibold text-brand">No exam materials uploaded yet</p>
            </div>
          ) : (
            <div className="mt-4 overflow-hidden rounded-md border border-border">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-muted text-xs uppercase text-brand">
                    <th className="p-3 font-bold">File</th>
                    <th className="p-3 font-bold">Subject</th>
                    <th className="p-3 font-bold">Type</th>
                    <th className="p-3 font-bold">Size</th>
                    <th className="p-3 font-bold">Uploaded</th>
                    <th className="p-3 text-right font-bold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {materials.map((material) => (
                    <tr key={material.id} className="border-b border-border last:border-b-0">
                      <td className="p-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                          <span className="truncate font-semibold text-text">{material.name}</span>
                        </div>
                      </td>
                      <td className="p-3 text-text">{material.subject}</td>
                      <td className="p-3 text-text-muted">{material.type}</td>
                      <td className="p-3 text-text">{formatFileSize(material.size)}</td>
                      <td className="p-3 text-text-muted">{material.uploadedAt}</td>
                      <td className="p-3 text-right">
                        <button
                          className="p-1.5 rounded-md hover:bg-surface-muted text-[#8B3A2A] transition-colors inline-flex items-center justify-center"
                          onClick={() => removeMaterial(material.id, material.name)}
                          aria-label={`Remove ${material.name}`}
                          title={`Remove ${material.name}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  )
}
