import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { uploadMaterial, getMaterialsByCourse, deleteMaterial } from '../../../services/materialService.js'
import { formControlClassName } from '../../../lib/formStyles.js'
import { FileText, Download, Trash2, Upload, ArrowLeft, Loader2, BookOpen, AlertCircle, AlertTriangle } from 'lucide-react'
import { FILE_LIMITS, FILE_TYPES, validateFile } from '../../../lib/validation.js'

function getFileStyle(fileName, mimeType) {
  const name = String(fileName || '').toLowerCase();
  const type = String(mimeType || '').toLowerCase();
  
  if (name.endsWith('.pdf') || type.includes('pdf')) {
    return { label: 'PDF Document', color: 'text-rose-600 bg-rose-50 border-rose-200' };
  }
  if (name.endsWith('.docx') || name.endsWith('.doc') || type.includes('word') || type.includes('officedocument.wordprocessingml')) {
    return { label: 'Word Document', color: 'text-blue-600 bg-blue-50 border-blue-200' };
  }
  if (name.endsWith('.pptx') || name.endsWith('.ppt') || type.includes('powerpoint') || type.includes('officedocument.presentationml')) {
    return { label: 'PowerPoint Presentation', color: 'text-amber-600 bg-amber-50 border-amber-200' };
  }
  if (name.endsWith('.zip') || name.endsWith('.rar') || name.endsWith('.tar') || type.includes('zip') || type.includes('compressed')) {
    return { label: 'ZIP Archive', color: 'text-orange-600 bg-orange-50 border-orange-200' };
  }
  if (name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.gif') || type.includes('image')) {
    return { label: 'Image File', color: 'text-indigo-600 bg-indigo-50 border-indigo-200' };
  }
  return { label: 'Document File', color: 'text-text-muted bg-surface-muted border-border' };
}

export function StudyMaterials() {
  const { courseCode } = useParams()
  const { db } = useUniversity()
  const { token } = useAuth()

  const [materials, setMaterials] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  // Upload States
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  // Syllabus Upload States
  const [selectedSyllabusFile, setSelectedSyllabusFile] = useState(null)
  const [uploadingSyllabus, setUploadingSyllabus] = useState(false)
  const [syllabusUploadError, setSyllabusUploadError] = useState('')

  // Resolve Course Info
  const course = (db.courseCatalog || []).find(c => c.course_code?.toLowerCase() === courseCode?.toLowerCase())
  const courseTitle = course ? course.title : courseCode

  const syllabus = materials.find(m => m.isSyllabus === true);
  const studyMaterialsList = materials.filter(m => m.isSyllabus !== true);

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const loadMaterials = useCallback(async () => {
    if (!courseCode || !token) return
    setLoading(true)
    setError('')
    try {
      const data = await getMaterialsByCourse(courseCode, token)
      setMaterials(data || [])
    } catch (err) {
      console.error('Failed to load study materials:', err)
      setError('Unable to load materials. Please check server status.')
    } finally {
      setLoading(false)
    }
  }, [courseCode, token])

  useEffect(() => {
    loadMaterials()
  }, [loadMaterials])

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    setUploadError('')
    if (!file) return

    const fileError = validateFile(file, {
      label: 'Study material',
      extensions: FILE_TYPES.studyMaterial,
      maxSizeBytes: FILE_LIMITS.studyMaterial,
    })
    if (fileError) {
      setUploadError(fileError);
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    setSelectedFile(file)
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!selectedFile) {
      setUploadError('Please choose a file to upload first.')
      return
    }

    setUploading(true)
    setUploadError('')
    
    const formData = new FormData()
    formData.append('file', selectedFile)
    formData.append('courseCode', courseCode)
    formData.append('courseName', courseTitle)

    try {
      await uploadMaterial(formData, token)
      showToast(`Successfully uploaded ${selectedFile.name}!`)
      setSelectedFile(null)
      // Reset input element
      const fileInput = document.getElementById('material-file-input');
      if (fileInput) fileInput.value = '';
      loadMaterials()
    } catch (err) {
      console.error('Upload failed:', err)
      setUploadError(err.response?.data?.message || 'Failed to upload file.')
    } finally {
      setUploading(false)
    }
  }

  const handleSyllabusFileChange = (e) => {
    const file = e.target.files[0]
    setSyllabusUploadError('')
    if (!file) return

    const fileError = validateFile(file, {
      label: 'Syllabus file',
      extensions: FILE_TYPES.studyMaterial,
      maxSizeBytes: FILE_LIMITS.studyMaterial,
    })
    if (fileError) {
      setSyllabusUploadError(fileError);
      setSelectedSyllabusFile(null);
      e.target.value = '';
      return;
    }

    setSelectedSyllabusFile(file)
  }

  const handleSyllabusUpload = async (e) => {
    e.preventDefault()
    if (!selectedSyllabusFile) {
      setSyllabusUploadError('Please choose a syllabus file to upload first.')
      return
    }

    setUploadingSyllabus(true)
    setSyllabusUploadError('')
    
    const formData = new FormData()
    formData.append('file', selectedSyllabusFile)
    formData.append('courseCode', courseCode)
    formData.append('courseName', courseTitle)
    formData.append('isSyllabus', true)

    try {
      await uploadMaterial(formData, token)
      showToast(`Successfully uploaded Course Syllabus!`)
      setSelectedSyllabusFile(null)
      // Reset input element
      const fileInput = document.getElementById('syllabus-file-input');
      if (fileInput) fileInput.value = '';
      loadMaterials()
    } catch (err) {
      console.error('Syllabus upload failed:', err)
      setSyllabusUploadError(err.response?.data?.message || 'Failed to upload syllabus.')
    } finally {
      setUploadingSyllabus(false)
    }
  }

  const handleDelete = async (id, fileName) => {
    if (!window.confirm(`Are you sure you want to delete "${fileName}"?`)) return
    
    try {
      await deleteMaterial(id, token)
      showToast(`Deleted ${fileName} successfully.`, 'success')
      loadMaterials()
    } catch (err) {
      console.error('Deletion failed:', err)
      showToast(err.response?.data?.message || 'Failed to delete file.', 'error')
    }
  }

  const handleDownload = (fileUrl, fileName) => {
    const link = document.createElement('a');
    fetch(fileUrl, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    .then(res => {
      if (!res.ok) throw new Error('Download failed')
      return res.blob()
    })
    .then(blob => {
      const blobUrl = window.URL.createObjectURL(blob);
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    })
    .catch(err => {
      console.error(err);
      window.open(`${fileUrl}?token=${token}`, '_blank');
    });
  }

  return (
    <>
      <div className="mb-4">
        <Link 
          to="/faculty/classes" 
          className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-text-muted hover:text-brand transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Assigned Classes
        </Link>
      </div>

      <PageHeader 
        title="Manage Syllabus & Study Materials" 
        description={`Configure assets and files for: ${courseTitle} (${courseCode})`}
      />

      {toast && (
        <div className={`fixed top-20 right-8 z-50 rounded-md px-4 py-2.5 text-sm font-bold shadow-lg transition-all duration-300 ${
          toast.type === 'success' 
            ? 'bg-[#486b5b] text-white' 
            : 'bg-[#8B3A2A] text-white'
        }`}>
          {toast.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Side: Upload Panels */}
        <div className="lg:col-span-1 space-y-6">
          {/* Card 1: Upload Syllabus */}
          <Card className="border-t-4 border-t-brand bg-surface h-fit">
            <p className="text-xs font-bold text-accent tracking-wide uppercase font-sans">Syllabus Share</p>
            <h2 className="mt-1 font-serif text-lg font-semibold text-brand">Upload Syllabus</h2>
            
            <form onSubmit={handleSyllabusUpload} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-brand uppercase mb-2">Select Syllabus File</label>
                <input 
                  id="syllabus-file-input"
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.zip,.rar,.jpg,.jpeg,.png"
                  className={formControlClassName}
                  onChange={handleSyllabusFileChange}
                  disabled={uploadingSyllabus}
                />
                <p className="mt-2 text-[10px] text-text-muted leading-normal">
                  Supported formats: PDF, DOCX, PPTX, ZIP, Images. Max file size: 50MB.
                </p>
              </div>

              {syllabusUploadError && (
                <div className="flex items-start gap-1.5 p-2 rounded bg-[#8B3A2A]/10 text-[#8B3A2A] text-xs leading-normal">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{syllabusUploadError}</span>
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full font-bold flex items-center justify-center gap-2"
                disabled={uploadingSyllabus || !selectedSyllabusFile}
              >
                {uploadingSyllabus ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload Syllabus
                  </>
                )}
              </Button>
            </form>
          </Card>

          {/* Card 2: Upload Study Material */}
          <Card className="border-t-4 border-t-brand bg-surface h-fit">
            <p className="text-xs font-bold text-accent tracking-wide uppercase font-sans">Material Share</p>
            <h2 className="mt-1 font-serif text-lg font-semibold text-brand">Upload Study Material</h2>
            
            <form onSubmit={handleUpload} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-brand uppercase mb-2">Select Study Material</label>
                <input 
                  id="material-file-input"
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.zip,.rar,.jpg,.jpeg,.png"
                  className={formControlClassName}
                  onChange={handleFileChange}
                  disabled={uploading}
                />
                <p className="mt-2 text-[10px] text-text-muted leading-normal">
                  Supported formats: PDF, DOCX, PPTX, ZIP, Images. Max file size: 50MB.
                </p>
              </div>

              {uploadError && (
                <div className="flex items-start gap-1.5 p-2 rounded bg-[#8B3A2A]/10 text-[#8B3A2A] text-xs leading-normal">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full font-bold flex items-center justify-center gap-2"
                disabled={uploading || !selectedFile}
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload Material
                  </>
                )}
              </Button>
            </form>
          </Card>
        </div>

        {/* Right Side: Materials Management */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Syllabus Slot */}
          <Card className="border-t-4 border-t-brand">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-brand" />
                <div>
                  <h2 className="font-serif text-lg font-semibold text-brand">Course Syllabus</h2>
                  <p className="text-xs text-text-muted">Official learning plan and syllabus for this course.</p>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="py-4 flex items-center justify-center text-text-muted gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-brand" />
                <span className="text-xs font-semibold">Loading syllabus...</span>
              </div>
            ) : syllabus ? (
              (() => {
                const style = getFileStyle(syllabus.fileName, syllabus.fileType);
                return (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 rounded-md border border-border bg-white hover:border-brand/30 hover:shadow-[0_4px_12px_rgba(23,50,77,0.04)] transition">
                    <div className="flex items-start gap-3">
                      <div className="mt-1 p-2 rounded border bg-brand-light">
                        <FileText className="h-5 w-5 text-brand" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm text-text leading-tight">{syllabus.fileName}</h4>
                        <div className="mt-1 flex flex-wrap gap-2 items-center text-[11px] text-text-muted">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${style.color}`}>
                            {style.label}
                          </span>
                          <span>•</span>
                          <span>Uploaded: {syllabus.uploadDate ? new Date(syllabus.uploadDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          }) : 'Recent'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 sm:mt-0 flex justify-end gap-2 border-t border-border/50 pt-3 sm:pt-0 sm:border-t-0">
                      <Button 
                        variant="secondary"
                        className="h-8 min-h-0 text-xs px-3 font-bold flex items-center gap-1"
                        onClick={() => handleDownload(syllabus.fileUrl, syllabus.fileName)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </Button>
                      <Button 
                        variant="secondary"
                        className="h-8 min-h-0 text-xs px-3 font-bold border-[#8B3A2A]/30 text-[#8B3A2A] hover:bg-[#8B3A2A]/10 hover:text-[#8B3A2A] flex items-center gap-1"
                        onClick={() => handleDelete(syllabus.id, syllabus.fileName)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="py-6 text-center text-text-muted text-xs font-semibold bg-surface-muted/50 border border-dashed border-border rounded-md">
                No syllabus uploaded yet. Use the **Upload Syllabus** panel on the left to upload a syllabus.
              </div>
            )}
          </Card>

          {/* Card 2: Materials Management */}
          <Card>
            <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-brand" />
                <div>
                  <h2 className="font-serif text-lg font-semibold text-brand">Uploaded Study Materials</h2>
                  <p className="text-xs text-text-muted">Resources published for enrolled section students.</p>
                </div>
              </div>
              {!loading && studyMaterialsList.length > 0 && (
                <span className="rounded-full bg-brand/10 border border-brand/20 px-3 py-1 text-xs font-bold text-brand">
                  {studyMaterialsList.length} Resources
                </span>
              )}
            </div>

            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center text-text-muted gap-2">
                <Loader2 className="h-8 w-8 animate-spin text-brand" />
                <span className="text-sm font-semibold">Loading materials...</span>
              </div>
            ) : error ? (
              <div className="py-8 text-center text-error font-medium">{error}</div>
            ) : studyMaterialsList.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center justify-center text-text-muted gap-3">
                <AlertTriangle className="h-10 w-10 text-accent" />
                <div>
                  <p className="text-sm font-bold text-brand">No materials uploaded yet</p>
                  <p className="text-xs mt-1">Upload slides, PDFs, or practice archives to share them with your students.</p>
                </div>
              </div>
            ) : (
              <div className="grid gap-3">
                {studyMaterialsList.map((item) => {
                  const style = getFileStyle(item.fileName, item.fileType);
                  return (
                    <div 
                      key={item.id} 
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 rounded-md border border-border bg-white hover:border-brand/30 hover:shadow-[0_4px_12px_rgba(23,50,77,0.04)] transition"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1 p-2 rounded border bg-brand-light">
                          <FileText className="h-5 w-5 text-brand" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm text-text leading-tight">{item.fileName}</h4>
                          <div className="mt-1 flex flex-wrap gap-2 items-center text-[11px] text-text-muted">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${style.color}`}>
                              {style.label}
                            </span>
                            <span>•</span>
                            <span>Uploaded: {item.uploadDate ? new Date(item.uploadDate).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            }) : 'Recent'}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-3 sm:mt-0 flex justify-end gap-2 border-t border-border/50 pt-3 sm:pt-0 sm:border-t-0">
                        <Button 
                          variant="secondary"
                          className="h-8 min-h-0 text-xs px-3 font-bold flex items-center gap-1"
                          onClick={() => handleDownload(item.fileUrl, item.fileName)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </Button>
                        <Button 
                          variant="secondary"
                          className="h-8 min-h-0 text-xs px-3 font-bold border-[#8B3A2A]/30 text-[#8B3A2A] hover:bg-[#8B3A2A]/10 hover:text-[#8B3A2A] flex items-center gap-1"
                          onClick={() => handleDelete(item.id, item.fileName)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
