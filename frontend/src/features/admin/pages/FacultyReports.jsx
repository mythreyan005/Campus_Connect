import { useState } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { Loader2, AlertCircle, Eye, Search, FileText, CheckCircle, Clock, Check, RefreshCw } from 'lucide-react'

export function FacultyReports() {
  const { db, updateReport, loading, error } = useUniversity()

  const reports = db?.reports || []

  // Statistics
  const totalReports = reports.length
  const pendingReports = reports.filter(r => r.status?.toLowerCase() === 'pending').length
  const inProgressReports = reports.filter(r => r.status?.toLowerCase() === 'in progress').length
  const resolvedReports = reports.filter(r => r.status?.toLowerCase() === 'resolved').length
  const rejectedReports = reports.filter(r => r.status?.toLowerCase() === 'rejected').length

  // Filter States
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('All')
  const [filterCategory, setFilterCategory] = useState('All')
  const [filterPriority, setFilterPriority] = useState('All')
  const [filterDepartment, setFilterDepartment] = useState('All')

  // Review State
  const [selectedReport, setSelectedReport] = useState(null)
  const [adminForm, setAdminForm] = useState({
    status: 'Pending',
    adminResponse: '',
    resolutionNotes: ''
  })
  const [updateSuccess, setUpdateSuccess] = useState('')
  const [updateError, setUpdateError] = useState('')

  // Unique departments for filter dropdown
  const departments = Array.from(new Set(reports.map(r => r.department).filter(Boolean)))

  // Filter Logic
  const filteredReports = reports.filter(report => {
    const matchesSearch = 
      report.reportId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.facultyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.department?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.title?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = filterStatus === 'All' || report.status === filterStatus
    const matchesCategory = filterCategory === 'All' || report.category === filterCategory
    const matchesPriority = filterPriority === 'All' || report.priority === filterPriority
    const matchesDept = filterDepartment === 'All' || report.department === filterDepartment

    return matchesSearch && matchesStatus && matchesCategory && matchesPriority && matchesDept
  })

  const handleOpenReview = (report) => {
    setSelectedReport(report)
    setAdminForm({
      status: report.status || 'Pending',
      adminResponse: report.adminResponse || '',
      resolutionNotes: report.resolutionNotes || ''
    })
    setUpdateSuccess('')
    setUpdateError('')
  }

  const handleAdminFormChange = (e) => {
    setAdminForm({
      ...adminForm,
      [e.target.name]: e.target.value
    })
  }

  const handleUpdateStatus = async (e) => {
    e.preventDefault()
    setUpdateSuccess('')
    setUpdateError('')

    const validStatuses = ['Pending', 'In Progress', 'Resolved', 'Rejected']
    if (!validStatuses.includes(adminForm.status)) {
      setUpdateError('Please select a valid ticket status.')
      return
    }
    if (!adminForm.adminResponse.trim()) {
      setUpdateError('Admin response is required.')
      return
    }
    if (['Resolved', 'Rejected'].includes(adminForm.status) && !adminForm.resolutionNotes.trim()) {
      setUpdateError('Resolution remarks are required before closing a ticket.')
      return
    }

    try {
      const updated = await updateReport(selectedReport.id, {
        status: adminForm.status,
        adminResponse: adminForm.adminResponse.trim(),
        resolutionNotes: adminForm.resolutionNotes.trim(),
      })
      setUpdateSuccess('Ticket status updated successfully!')
      
      // Update selected report view locally with fresh data from backend (including history logs)
      if (updated) {
        setSelectedReport(updated)
      } else {
        setSelectedReport({
          ...selectedReport,
          status: adminForm.status,
          adminResponse: adminForm.adminResponse,
          resolutionNotes: adminForm.resolutionNotes
        })
      }
    } catch (err) {
      setUpdateError(err.message || 'Failed to update ticket status.')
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
        title="Helpdesk & Issue Reports" 
        subtitle="Manage faculty issue tickets, update statuses, and log resolution comments"
      />

      {/* DASHBOARD STATISTICS */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-surface border border-border/80 rounded-md p-5 shadow-[0_12px_30px_rgba(23,50,77,0.06)] hover:border-brand/40 transition">
          <span className="text-xxs uppercase font-bold tracking-wider text-text-muted">Total Tickets</span>
          <p className="text-3xl font-bold font-serif text-brand mt-1">{totalReports}</p>
        </div>
        <div className="bg-surface border border-border/80 border-l-4 border-l-accent rounded-md p-5 shadow-[0_12px_30px_rgba(23,50,77,0.06)] hover:border-l-accent/80 transition">
          <span className="text-xxs uppercase font-bold tracking-wider text-accent">Pending</span>
          <p className="text-3xl font-bold font-serif text-brand mt-1">{pendingReports}</p>
        </div>
        <div className="bg-surface border border-border/80 border-l-4 border-l-[#2f5546] rounded-md p-5 shadow-[0_12px_30px_rgba(23,50,77,0.06)] hover:border-l-[#2f5546]/80 transition">
          <span className="text-xxs uppercase font-bold tracking-wider text-[#2f5546]">In Progress</span>
          <p className="text-3xl font-bold font-serif text-brand mt-1">{inProgressReports}</p>
        </div>
        <div className="bg-surface border border-border/80 border-l-4 border-l-[#486B5B] rounded-md p-5 shadow-[0_12px_30px_rgba(23,50,77,0.06)] hover:border-l-[#486B5B]/80 transition">
          <span className="text-xxs uppercase font-bold tracking-wider text-[#486B5B]">Resolved</span>
          <p className="text-3xl font-bold font-serif text-brand mt-1">{resolvedReports}</p>
        </div>
        <div className="bg-surface border border-border/80 border-l-4 border-l-error rounded-md p-5 shadow-[0_12px_30px_rgba(23,50,77,0.06)] hover:border-l-error/80 transition col-span-2 md:col-span-1">
          <span className="text-xxs uppercase font-bold tracking-wider text-error">Rejected</span>
          <p className="text-3xl font-bold font-serif text-brand mt-1">{rejectedReports}</p>
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <Card title="Search & Filter Tickets" className="bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 pt-2">
          
          {/* Search text box */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
              <Search size={16} />
            </span>
            <input
              type="text"
              placeholder="Search by ID, title, name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${fieldClassName} pl-9`}
            />
          </div>

          {/* Status filter */}
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className={fieldClassName}
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {/* Category filter */}
          <div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className={fieldClassName}
            >
              <option value="All">All Categories</option>
              <option value="Infrastructure">Infrastructure</option>
              <option value="Academic">Academic</option>
              <option value="Technical">Technical</option>
              <option value="Student Related">Student Related</option>
              <option value="Administrative">Administrative</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Priority filter */}
          <div>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className={fieldClassName}
            >
              <option value="All">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          {/* Department filter */}
          <div>
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className={fieldClassName}
            >
              <option value="All">All Departments</option>
              {departments.map((dept, index) => (
                <option key={index} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

        </div>
      </Card>

      {/* TICKETS LIST */}
      <Card title={`${filteredReports.length} Ticket(s) found`} className="bg-white">
        <div className="overflow-x-auto pt-2">
          {filteredReports.length === 0 ? (
            <div className="p-10 text-center text-text-muted">
              <FileText size={44} className="mx-auto mb-3 opacity-40 text-brand" />
              <p className="font-semibold text-brand">No issue reports found</p>
              <p className="text-sm mt-1">Adjust your search or filter parameters.</p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
                  <th className="px-4 py-3 font-bold">Report ID</th>
                  <th className="px-4 py-3 font-bold">Faculty / Reporter</th>
                  <th className="px-4 py-3 font-bold">Title</th>
                  <th className="px-4 py-3 font-bold">Category</th>
                  <th className="px-4 py-3 font-bold">Priority</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Submitted</th>
                  <th className="px-4 py-3 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report) => (
                  <tr key={report.id} className="border-b border-border bg-white hover:bg-brand-light transition">
                    <td className="px-4 py-4 font-bold text-brand">{report.reportId}</td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-text">{report.facultyName}</p>
                      <span className="text-xs text-text-muted">{report.department}</span>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-brand line-clamp-1">{report.title}</p>
                      {report.location && <span className="text-xs text-text-muted">Location: {report.location}</span>}
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-text">{report.category}</td>
                    <td className="px-4 py-4">
                      <span className={`border px-2.5 py-1 rounded-md text-xxs font-bold uppercase tracking-wider ${getPriorityColor(report.priority)}`}>
                        {report.priority}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`border px-2.5 py-1 rounded-md text-xxs font-bold uppercase tracking-wider whitespace-nowrap ${getStatusColor(report.status)}`}>
                        {report.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-text-muted">
                      {report.createdAt ? new Date(report.createdAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button
                        onClick={() => handleOpenReview(report)}
                        variant="secondary"
                        className="min-h-9 px-3 text-xs gap-1.5 cursor-pointer"
                      >
                        <Eye size={13} />
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {/* DETAIL MODAL PANEL */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand/55 px-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative bg-surface border border-border w-full max-w-5xl rounded-md shadow-[0_22px_60px_rgba(16,38,61,0.28)] flex flex-col md:flex-row h-[85vh] max-h-[85vh] overflow-hidden">
            
            {/* Left Column - Details */}
            <div className="w-full md:w-3/5 flex-1 md:flex-none md:h-full min-h-0 p-6 md:p-8 overflow-y-auto space-y-6 text-sm text-text">
              <div className="flex justify-between items-start border-b border-border/40 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">Faculty Issue Ticket</span>
                  <h3 className="font-serif text-brand text-2xl font-semibold mt-1 flex items-center gap-3">
                    <span>{selectedReport.reportId}</span>
                  </h3>
                  <p className="text-xs text-text-muted mt-1">
                    Submitted on {selectedReport.createdAt ? new Date(selectedReport.createdAt).toLocaleString() : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Reporter Info Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-border/80 p-4 rounded-md shadow-[0_4px_12px_rgba(23,50,77,0.03)]">
                  <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-2">Reporter Details</h4>
                  <div className="space-y-1">
                    <div>
                      <span className="text-xxs text-text-muted uppercase">Faculty Name:</span>
                      <p className="font-semibold text-brand">{selectedReport.facultyName}</p>
                    </div>
                    <div>
                      <span className="text-xxs text-text-muted uppercase">Department:</span>
                      <p className="font-semibold text-brand">{selectedReport.department}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-border/80 p-4 rounded-md shadow-[0_4px_12px_rgba(23,50,77,0.03)]">
                  <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted mb-2">Ticket Metadata</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-xxs text-text-muted uppercase">Category:</span>
                      <p className="font-semibold text-brand text-xs">{selectedReport.category}</p>
                    </div>
                    <div>
                      <span className="text-xxs text-text-muted uppercase">Location:</span>
                      <p className="font-semibold text-brand text-xs">{selectedReport.location || 'N/A'}</p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-xxs text-text-muted uppercase block mb-0.5">Priority:</span>
                      <span className={`border px-2 py-0.5 rounded-md text-xxs font-bold uppercase tracking-wider ${getPriorityColor(selectedReport.priority)}`}>
                        {selectedReport.priority}
                      </span>
                    </div>
                  </div>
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

              {/* Status History Timeline */}
              {selectedReport.statusHistory && selectedReport.statusHistory.length > 0 && (
                <div className="border-t border-border/60 pt-5">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-text-muted block mb-4">Status History & Resolution Logs</span>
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
                        <p className="text-text-muted text-xs mt-1">Action logged by: <span className="font-semibold text-text">{hist.updatedBy}</span></p>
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

            {/* Right Column - Admin Form Actions */}
            <div className="w-full md:w-2/5 flex-1 md:flex-none md:h-full min-h-0 p-6 md:p-8 bg-surface-muted/60 border-t md:border-t-0 md:border-l border-border flex flex-col justify-between overflow-y-auto">
              
              <div className="space-y-6">
                <div className="flex justify-between items-center border-b border-border/80 pb-3">
                  <h4 className="font-serif text-brand text-lg font-semibold">Update Resolution</h4>
                  <button 
                    onClick={() => setSelectedReport(null)}
                    className="text-text-muted hover:text-brand text-2xl font-semibold p-1 cursor-pointer transition-colors"
                  >
                    &times;
                  </button>
                </div>

                <form onSubmit={handleUpdateStatus} className="space-y-5">
                  {/* Status Dropdown */}
                  <div>
                    <label className="block">
                      <span className="text-xs font-bold uppercase tracking-wide text-text-muted">Set Ticket Status *</span>
                      <select
                        name="status"
                        value={adminForm.status}
                        onChange={handleAdminFormChange}
                        className={`${fieldClassName} mt-1.5`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </label>
                  </div>

                  {/* Admin Response Text Area */}
                  <div>
                    <label className="block">
                      <span className="text-xs font-bold uppercase tracking-wide text-text-muted">Admin Response (Visible to Faculty) *</span>
                      <textarea
                        name="adminResponse"
                        value={adminForm.adminResponse}
                        onChange={handleAdminFormChange}
                        placeholder="Response comments sent to reporter..."
                        rows="4"
                        className={`${fieldClassName} mt-1.5 min-h-24 resize-y py-2`}
                        required
                      ></textarea>
                    </label>
                  </div>

                  {/* Resolution Notes Text Area */}
                  <div>
                    <label className="block">
                      <span className="text-xs font-bold uppercase tracking-wide text-text-muted">Internal Resolution Notes</span>
                      <textarea
                        name="resolutionNotes"
                        value={adminForm.resolutionNotes}
                        onChange={handleAdminFormChange}
                        placeholder="Private notes describing resolution actions..."
                        rows="3"
                        className={`${fieldClassName} mt-1.5 min-h-20 resize-y py-2`}
                      ></textarea>
                    </label>
                  </div>

                  {/* Error & Success Messages */}
                  {updateSuccess && (
                    <div className="flex items-center gap-2 p-3 border border-[#486B5B]/35 bg-[#486B5B]/10 text-[#2f5546] rounded-md text-xs font-semibold">
                      <CheckCircle size={14} className="shrink-0" />
                      <span>{updateSuccess}</span>
                    </div>
                  )}

                  {updateError && (
                    <div className="flex items-center gap-2 p-3 border border-error/40 bg-error/10 text-[#8B3A2A] rounded-md text-xs font-semibold">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{updateError}</span>
                    </div>
                  )}

                  {error && (
                    <div className="flex items-center gap-2 p-3 border border-error/40 bg-error/10 text-[#8B3A2A] rounded-md text-xs font-semibold">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <Button type="submit" className="w-full flex justify-center items-center gap-2 cursor-pointer mt-2">
                    {loading ? <Loader2 size={16} className="animate-spin" /> : 'Save Ticket Status'}
                  </Button>
                </form>
              </div>

              <div className="mt-6 pt-4 border-t border-border/80">
                <Button onClick={() => setSelectedReport(null)} variant="secondary" className="w-full cursor-pointer">
                  Close Review
                </Button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  )
}
