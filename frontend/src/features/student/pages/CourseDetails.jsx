import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { getMaterialsByCourse } from '../../../services/materialService.js'
import { FileText, File, Download, ArrowLeft, Loader2, BookOpen } from 'lucide-react'

// Helper to resolve clean file type display names and icons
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

export function CourseDetails() {
  const { courseCode } = useParams()
  const { db } = useUniversity()
  const { token, user } = useAuth()
  
  const [materials, setMaterials] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Find course catalog info
  const course = db.courses.find(c => c.courseCode?.toLowerCase() === courseCode?.toLowerCase())

  const syllabus = materials.find(m => m.isSyllabus === true);
  const studyMaterialsList = materials.filter(m => m.isSyllabus !== true);

  const loadMaterials = useCallback(async () => {
    if (!courseCode || !token) return
    setLoading(true)
    setError('')
    try {
      const data = await getMaterialsByCourse(courseCode, token)
      setMaterials(data || [])
    } catch (err) {
      console.error('Failed to load study materials:', err)
      setError('Unable to fetch study materials. Please try again later.')
    } finally {
      setLoading(false)
    }
  }, [courseCode, token])

  useEffect(() => {
    loadMaterials()
  }, [loadMaterials])

  const handleDownload = (fileUrl, fileName) => {
    // Navigate directly to download endpoint
    const link = document.createElement('a');
    // Direct token authentication via query parameter if needed, but since it is a GET resource download
    // we can open it in a new window or trigger download via axios if auth is strictly needed.
    // For seamless UX, we can fetch the file as blob with Auth headers, then save it locally!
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
      // Fallback: open in new tab
      window.open(`${fileUrl}?token=${token}`, '_blank');
    });
  }

  if (!course) {
    return (
      <>
        <PageHeader title="Course Details" />
        <Card className="text-center py-10">
          <p className="text-sm font-semibold text-text-muted">Course details not found or you are not enrolled in this course.</p>
          <Button as={Link} to="/student/courses" className="mt-4" variant="secondary">
            Back to My Courses
          </Button>
        </Card>
      </>
    )
  }

  return (
    <>
      <div className="mb-4">
        <Link 
          to="/student/courses" 
          className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-text-muted hover:text-brand transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to My Courses
        </Link>
      </div>

      <PageHeader 
        title={course.courseTitle} 
        description={`Course Code: ${course.courseCode} | Credits: ${course.credits}`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Side: Course Info */}
        <Card className="lg:col-span-1 border-t-4 border-t-brand h-fit">
          <p className="text-xs font-bold text-accent tracking-wide uppercase">Class Overview</p>
          <h2 className="mt-1 font-serif text-lg font-semibold text-brand">Academic Details</h2>
          <div className="mt-5 space-y-4 text-sm text-text-muted">
            <div className="flex justify-between border-b border-border/50 pb-2">
              <span>Subject:</span>
              <span className="font-semibold text-text">{course.courseCode}</span>
            </div>
            <div className="flex justify-between border-b border-border/50 pb-2">
              <span>Credits:</span>
              <span className="font-semibold text-text">{course.credits} Credits</span>
            </div>
            <div className="flex justify-between border-b border-border/50 pb-2">
              <span>Internal Assessment:</span>
              <span className="font-semibold text-text">{course.internalMarks || 0} / 50</span>
            </div>
            <div className="flex justify-between border-b border-border/50 pb-2">
              <span>Grade Standing:</span>
              <span className="font-semibold text-text px-2 py-0.5 rounded bg-brand/10 text-brand text-xs font-extrabold">{course.grade || 'F'}</span>
            </div>
            <div className="flex justify-between pb-1">
              <span>Academic Period:</span>
              <span className="font-semibold text-text">{course.progress ? 'Semester VI' : 'Semester VI'}</span>
            </div>
          </div>
        </Card>

        {/* Right Side: Syllabus and Study Materials */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Course Syllabus */}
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
                          <span>By: {syllabus.uploadedBy}</span>
                          <span>•</span>
                          <span>Uploaded: {syllabus.uploadDate ? new Date(syllabus.uploadDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          }) : 'Recent'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 sm:mt-0 flex justify-end border-t border-border/50 pt-3 sm:pt-0 sm:border-t-0">
                      <Button 
                        variant="secondary"
                        className="h-8 min-h-0 text-xs px-3 font-bold flex items-center gap-1"
                        onClick={() => handleDownload(syllabus.fileUrl, syllabus.fileName)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </Button>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="py-6 text-center text-text-muted text-xs font-semibold bg-surface-muted/50 border border-dashed border-border rounded-md">
                No syllabus uploaded yet by the course instructor.
              </div>
            )}
          </Card>

          {/* Card 2: Study Materials */}
          <Card>
            <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-brand" />
                <div>
                  <h2 className="font-serif text-lg font-semibold text-brand">Study Materials & Notes</h2>
                  <p className="text-xs text-text-muted">Lectures slides, notes, and revision papers.</p>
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
                <File className="h-10 w-10 text-brand/30" />
                <div>
                  <p className="text-sm font-bold text-brand">No materials uploaded yet</p>
                  <p className="text-xs mt-1">Study materials uploaded by your professors for this class will show up here.</p>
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
                            <span>By: {item.uploadedBy}</span>
                            <span>•</span>
                            <span>Uploaded: {item.uploadDate ? new Date(item.uploadDate).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            }) : 'Recent'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 sm:mt-0 flex justify-end border-t border-border/50 pt-3 sm:pt-0 sm:border-t-0">
                        <Button 
                          variant="secondary"
                          className="h-8 min-h-0 text-xs px-3 font-bold flex items-center gap-1"
                          onClick={() => handleDownload(item.fileUrl, item.fileName)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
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
