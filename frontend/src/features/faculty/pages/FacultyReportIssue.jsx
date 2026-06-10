import { useState, useEffect } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { Loader2, AlertCircle, Upload, Eye, FileText, CheckCircle, Clock } from 'lucide-react'

export function FacultyReportIssue() {
  const { user } = useAuth()
  const { db, submitReport, loading, error } = useUniversity()

  // Find the faculty record for auto-fill
  const facultyRecord = (db?.facultyRecords || []).find(
    f => f.email?.toLowerCase() === user?.email?.toLowerCase()
  )
  const departmentObj = db?.departmentRecords?.find(d => d.id === facultyRecord?.department_id)
  const deptName = departmentObj ? departmentObj.name : 'General'

  // Own reports list
  const reports = (db?.reports || []).filter(
    r => r.facultyId === facultyRecord?.id
  )

  // Form states
  const [formData, setFormData] = useState({
    category: 'Infrastructure',
    title: '',
    description: '',
    location: '',
    priority: 'Low',
    requestedAction: ''
  })
  const [file, setFile] = useState(null)
  const [validationError, setValidationError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [selectedReport, setSelectedReport] = useState(null)

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    setValidationError('')
    
    if (!selectedFile) {
      setFile(null)
      return
    }

    // Size check: Max 10 MB
    if (selectedFile.size > 10 * 1024 * 1024) {
      setValidationError('File size exceeds the 10 MB limit.')
      setFile(null)
      e.target.value = ''
      return
    }

    // Extension check: jpg, jpeg, png, pdf, docx
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.pdf', '.docx']
    const ext = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase()
    if (!allowedExtensions.includes(ext)) {
      setValidationError('Only JPG, JPEG, PNG, PDF, and DOCX files are allowed.')
      setFile(null)
      e.target.value = ''
      return
    }

    setFile(selectedFile)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setValidationError('')
    setSuccessMsg('')

    if (!formData.title.trim()) {
      setValidationError('Issue title is required.')
      return
    }
    if (!formData.description.trim()) {
      setValidationError('Issue description is required.')
      return
    }

    // Prepare multipart form data
    const submissionForm = new FormData()
    submissionForm.append('category', formData.category)
    submissionForm.append('title', formData.title)
    submissionForm.append('description', formData.description)
    submissionForm.append('location', formData.location)
    submissionForm.append('priority', formData.priority)
    submissionForm.append('requestedAction', formData.requestedAction)
    if (file) {
      submissionForm.append('file', file)
    }

    try {
      await submitReport(submissionForm)
      setSuccessMsg('Issue report submitted successfully!')
      // Reset form
      setFormData({
        category: 'Infrastructure',
        title: '',
        description: '',
        location: '',
        priority: 'Low',
        requestedAction: ''
      })
      setFile(null)
      // Reset file input
      const fileInput = document.getElementById('report_file')
      if (fileInput) fileInput.value = ''
    } catch (err) {
      setValidationError(err.message || 'Failed to submit report. Please try again.')
    }
  }

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'pending': return 'border-accent/40 bg-accent/15 text-brand'
      case 'in progress': return 'border-[#17324d]/30 bg-[#17324d]/10 text-[#17324d]'
      case 'resolved': return 'border-[#486B5B]/30 bg-[#486B5B]/10 text-[#2f5546]'
      case 'rejected': return 'border-error/40 bg-error/10 text-[#8B3A2A]'
      default: return 'border-border bg-surface-muted text-text-muted'
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'low': return 'border-border bg-surface-muted text-text-muted'
      case 'medium': return 'border-accent/40 bg-accent/15 text-brand'
      case 'high': return 'border-error/30 bg-error/10 text-error'
      case 'critical': return 'border-error/85 bg-error text-white font-bold animate-pulse'
      default: return 'border-border bg-surface-muted text-text-muted'
    }
  }

  const fieldClassName =
    'w-full rounded-md border border-border bg-white px-3 py-2 text-sm text-text outline-none transition focus:border-accent'

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6">
      <PageHeader 
        title="Helpdesk & Ticketing" 
        subtitle="Submit issues to admin and track resolution status"
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* REPORT SUBMISSION FORM */}
        <div className="lg:col-span-2 space-y-4">
          <Card title="Submit New Issue Report" className="bg-white">
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              
              {/* Auto-filled details */}
              <div className="grid grid-cols-2 gap-3 bg-surface border border-border/60 p-4 rounded-md text-xs">
                <div>
                  <span className="text-text-muted uppercase font-bold text-xxs block">Reporter</span>
                  <span className="font-semibold text-brand text-sm mt-0.5 inline-block">{facultyRecord?.name || user?.email}</span>
                </div>
                <div>
                  <span className="text-text-muted uppercase font-bold text-xxs block">Faculty ID</span>
                  <span className="font-semibold text-brand text-sm mt-0.5 inline-block">{facultyRecord?.employee_id || 'N/A'}</span>
                </div>
                <div className="col-span-2 pt-2 border-t border-border/40 mt-1">
                  <span className="text-text-muted uppercase font-bold text-xxs block">Department</span>
                  <span className="font-semibold text-brand text-sm mt-0.5 inline-block">{deptName}</span>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-text-muted mb-1.5">Issue Title *</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Summarize the issue"
                  className={fieldClassName}
                  required
                />
              </div>

              {/* Category & Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-text-muted mb-1.5">Category *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className={fieldClassName}
                  >
                    <option value="Infrastructure">Infrastructure</option>
                    <option value="Academic">Academic</option>
                    <option value="Technical">Technical</option>
                    <option value="Student Related">Student Related</option>
                    <option value="Administrative">Administrative</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-text-muted mb-1.5">Priority *</label>
                  <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleInputChange}
                    className={fieldClassName}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-text-muted mb-1.5">Location / Venue</label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="e.g. Lab 3, Block A, 2nd floor"
                  className={fieldClassName}
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-text-muted mb-1.5">Issue Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Provide detailed information about the issue..."
                  rows="3"
                  className={`${fieldClassName} min-h-20 resize-y py-2`}
                  required
                ></textarea>
              </div>

              {/* Requested Action */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-text-muted mb-1.5">Requested Action</label>
                <input
                  type="text"
                  name="requestedAction"
                  value={formData.requestedAction}
                  onChange={handleInputChange}
                  placeholder="e.g. Repair or replace projector"
                  className={fieldClassName}
                />
              </div>

              {/* Supporting Evidence File Upload */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-text-muted mb-1.5">Supporting Evidence (JPG, PNG, PDF, DOCX - Max 10MB)</label>
                <div className="flex items-center gap-2 border border-dashed border-border bg-surface-muted/40 p-2.5 rounded-md">
                  <Upload size={16} className="text-text-muted shrink-0" />
                  <input
                    type="file"
                    id="report_file"
                    onChange={handleFileChange}
                    className="text-xs w-full file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-border/30 file:text-text hover:file:cursor-pointer"
                  />
                </div>
              </div>

              {/* Warnings and messages */}
              {validationError && (
                <div className="flex items-center gap-2 p-3 border border-error/40 bg-error/10 text-[#8B3A2A] rounded-md text-xs font-semibold">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}
              
              {successMsg && (
                <div className="flex items-center gap-2 p-3 border border-[#486B5B]/35 bg-[#486B5B]/10 text-[#2f5546] rounded-md text-xs font-semibold">
                  <CheckCircle size={14} className="shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 p-3 border border-error/40 bg-error/10 text-[#8B3A2A] rounded-md text-xs font-semibold">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" className="w-full flex justify-center items-center gap-2 cursor-pointer mt-2">
                {loading ? <Loader2 size={16} className="animate-spin" /> : 'Submit Issue Report'}
              </Button>
            </form>
          </Card>
        </div>

        {/* MY REPORTS LIST */}
        <div className="lg:col-span-3 space-y-4">
          <Card title="Your Submitted Reports" className="bg-white">
            <div className="overflow-x-auto pt-2">
              {reports.length === 0 ? (
                <div className="p-10 text-center text-text-muted">
                  <FileText size={44} className="mx-auto mb-3 opacity-40 text-brand" />
                  <p className="font-semibold text-brand">No issue reports found</p>
                  <p className="text-sm mt-1">You have not submitted any issue reports yet.</p>
                </div>
              ) : (
                <table className="w-full min-w-[650px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
                      <th className="px-4 py-3 font-bold">Report ID</th>
                      <th className="px-4 py-3 font-bold">Title</th>
                      <th className="px-4 py-3 font-bold">Priority</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                      <th className="px-4 py-3 font-bold">Submitted</th>
                      <th className="px-4 py-3 text-right font-bold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report) => (
                      <tr key={report.id} className="border-b border-border bg-white hover:bg-brand-light transition">
                        <td className="px-4 py-4 font-bold text-brand">{report.reportId}</td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-text">{report.title}</p>
                          <span className="inline-block text-xxs font-bold text-brand bg-brand-light/75 border border-brand/10 px-1.5 py-0.5 rounded-md mt-1">{report.category}</span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`border px-2.5 py-1 rounded-md text-xxs font-bold uppercase tracking-wider ${getPriorityColor(report.priority)}`}>
                            {report.priority}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`border px-2.5 py-1 rounded-md text-xxs font-bold uppercase tracking-wider ${getStatusColor(report.status)}`}>
                            {report.status}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs text-text-muted font-medium">
                          {report.createdAt ? new Date(report.createdAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Button
                            onClick={() => setSelectedReport(report)}
                            variant="secondary"
                            className="min-h-9 px-3 text-xs gap-1.5 cursor-pointer"
                          >
                            <Eye size={13} />
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* DETAIL MODAL PANEL */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand/55 px-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative bg-surface border border-border w-full max-w-3xl rounded-md shadow-[0_22px_60px_rgba(16,38,61,0.28)] flex flex-col max-h-[85vh] overflow-hidden">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 md:px-8 py-4 border-b border-border/40 bg-surface-muted/40">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Issue Details</span>
                <h3 className="font-serif text-brand text-xl font-semibold mt-1 flex items-center gap-3">
                  <span>{selectedReport.reportId}</span>
                  <span className={`border rounded-md px-2 py-0.5 text-xxs font-bold uppercase tracking-wider ${getStatusColor(selectedReport.status)}`}>
                    {selectedReport.status}
                  </span>
                </h3>
                <p className="text-xs text-text-muted mt-1">
                  Submitted on {selectedReport.createdAt ? new Date(selectedReport.createdAt).toLocaleString() : 'N/A'}
                </p>
              </div>
              <button 
                onClick={() => setSelectedReport(null)}
                className="text-text-muted hover:text-brand text-2xl font-semibold p-1 cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 md:p-8 overflow-y-auto space-y-6 text-sm text-text">
              
              {/* Category, Location, Priority */}
              <div className="grid grid-cols-3 gap-4 bg-white border border-border/80 p-4 rounded-md shadow-[0_4px_12px_rgba(23,50,77,0.03)]">
                <div>
                  <span className="text-xs text-text-muted block uppercase font-bold tracking-wide">Category</span>
                  <span className="font-semibold text-brand text-sm mt-1 inline-block">{selectedReport.category}</span>
                </div>
                <div>
                  <span className="text-xs text-text-muted block uppercase font-bold tracking-wide">Priority</span>
                  <span className={`border px-2 py-0.5 rounded-md text-xxs font-bold uppercase tracking-wider mt-1 inline-block ${getPriorityColor(selectedReport.priority)}`}>
                    {selectedReport.priority}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-text-muted block uppercase font-bold tracking-wide">Location</span>
                  <span className="font-semibold text-brand text-sm mt-1 inline-block">{selectedReport.location || 'N/A'}</span>
                </div>
              </div>

              {/* Title & Description */}
              <div className="space-y-3">
                <h4 className="font-serif text-brand text-lg font-semibold">{selectedReport.title}</h4>
                <div className="bg-white border border-border/85 p-5 rounded-md text-text leading-relaxed whitespace-pre-wrap shadow-[inset_0_2px_4px_rgba(23,50,77,0.01)]">
                  {selectedReport.description}
                </div>
              </div>

              {/* Requested Action */}
              {selectedReport.requestedAction && (
                <div className="bg-[#c89b3c]/5 border-l-4 border-accent p-4 rounded-r-md">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-brand block mb-1">Requested Action</span>
                  <p className="text-text italic">{selectedReport.requestedAction}</p>
                </div>
              )}

              {/* Attachment link */}
              {selectedReport.attachmentUrl && (
                <div className="pt-2">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted block mb-2">Supporting Documents</span>
                  <a 
                    href={selectedReport.attachmentUrl} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="inline-flex items-center gap-2 text-xs font-bold text-[#2f5546] border border-[#486B5B]/30 bg-[#486B5B]/10 px-4 py-2 rounded-md hover:bg-[#486B5B]/20 transition"
                  >
                    <FileText size={14} />
                    View Uploaded Attachment
                  </a>
                </div>
              )}

              {/* Admin Response Section */}
              {(selectedReport.adminResponse || selectedReport.resolutionNotes) && (
                <div className="border border-border/80 bg-white p-5 rounded-md shadow-[0_4px_12px_rgba(23,50,77,0.03)] space-y-4">
                  <h4 className="font-serif text-brand text-base font-semibold border-b border-border/40 pb-2">Admin Response & Resolution Details</h4>
                  
                  {selectedReport.adminResponse && (
                    <div>
                      <span className="text-xxs font-bold text-text-muted uppercase tracking-wider">Comments</span>
                      <p className="text-text mt-1.5 whitespace-pre-wrap font-medium leading-relaxed">{selectedReport.adminResponse}</p>
                    </div>
                  )}

                  {selectedReport.resolutionNotes && (
                    <div className="bg-surface-muted/50 p-3 rounded-md border border-border/40 text-xs">
                      <span className="text-xxs font-bold text-text-muted uppercase tracking-wider">Internal Notes (Visible only to Admin)</span>
                      <p className="text-text-muted mt-1 whitespace-pre-wrap font-medium">{selectedReport.resolutionNotes}</p>
                    </div>
                  )}

                  {selectedReport.resolvedAt && (
                    <div className="text-xxs text-text-muted text-right pt-2 border-t border-border/20">
                      Resolved on {new Date(selectedReport.resolvedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              )}

              {/* Status History Timeline */}
              {selectedReport.statusHistory && selectedReport.statusHistory.length > 0 && (
                <div className="border-t border-border/60 pt-5">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted block mb-4">Ticket Status Timeline</span>
                  <div className="space-y-5 relative border-l border-border ml-2 pl-5 pt-1">
                    {selectedReport.statusHistory.map((hist, index) => (
                      <div key={index} className="relative text-sm">
                        <div className="absolute -left-[25px] top-1 bg-accent w-2.5 h-2.5 rounded-full border-2 border-surface shadow-sm"></div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className={`border rounded-md px-1.5 py-0.5 text-xxs font-bold uppercase tracking-wider ${getStatusColor(hist.status)}`}>
                            {hist.status}
                          </span>
                          <span className="text-xxs text-text-muted">{new Date(hist.updatedAt).toLocaleString()}</span>
                        </div>
                        <p className="text-text-muted text-xs mt-1">Updated by: <span className="font-semibold text-text">{hist.updatedBy}</span></p>
                        {hist.remarks && (
                          <div className="text-text italic mt-1.5 pl-3 border-l-2 border-border/80 text-xs">
                            "{hist.remarks}"
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="px-6 md:px-8 py-4 border-t border-border bg-surface-muted/30 text-right">
              <Button onClick={() => setSelectedReport(null)} variant="secondary" className="cursor-pointer">
                Close
              </Button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
