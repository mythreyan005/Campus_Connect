import { useState } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { formControlClassName } from '../../../lib/formStyles.js'
import { createCalendarEvent, updateCalendarEvent, deleteCalendarEvent } from '../../../services/calendarService.js'
import { Calendar, Flag, BookOpen, Clock, Info, Plus, Trash2, Edit, X } from 'lucide-react'

export function AcademicCalendar() {
  const { db, refresh } = useUniversity()
  const { role, token } = useAuth()
  
  const [filterType, setFilterType] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    eventDate: '',
    eventType: 'Academic'
  })

  const isManagementAllowed = role === 'admin'

  // Filter events dynamically
  const filteredEvents = (db.calendarEvents || []).filter(event => {
    if (filterType === 'All') return true
    const type = event.eventType || event.type || ''
    return type.toLowerCase() === filterType.toLowerCase()
  })

  // Sort events chronologically by date
  const sortedEvents = [...filteredEvents].sort((a, b) => {
    const dateA = a.eventDate || a.date
    const dateB = b.eventDate || b.date
    return new Date(dateA) - new Date(dateB)
  })

  const getEventIcon = (type = 'academic') => {
    switch (type.toLowerCase()) {
      case 'holiday':
        return <Flag className="h-5 w-5 text-[#8B3A2A]" />
      case 'examination':
        return <Clock className="h-5 w-5 text-accent" />
      case 'academic':
      default:
        return <BookOpen className="h-5 w-5 text-brand" />
    }
  }

  const getEventBadgeClass = (type = 'academic') => {
    switch (type.toLowerCase()) {
      case 'holiday':
        return 'bg-[#8B3A2A]/10 text-[#8B3A2A]'
      case 'examination':
        return 'bg-accent/15 text-brand'
      case 'academic':
      default:
        return 'bg-brand-light text-brand'
    }
  }

  // Format dates e.g. "2026-05-11" -> "11 May 2026"
  const formatDateString = (dateStr) => {
    if (!dateStr) return 'Recent'
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const { title, description, eventDate, eventType } = formData
    if (!title.trim() || !description.trim() || !eventDate || !eventType) {
      alert('Please fill out all fields.')
      return
    }

    try {
      if (editingId) {
        await updateCalendarEvent(editingId, formData, token)
        alert('Academic event updated successfully!')
      } else {
        await createCalendarEvent(formData, token)
        alert('Academic event created successfully!')
      }
      setShowForm(false)
      setEditingId(null)
      setFormData({
        title: '',
        description: '',
        eventDate: '',
        eventType: 'Academic'
      })
      refresh()
    } catch (err) {
      alert('Failed to save calendar event: ' + err.message)
    }
  }

  const handleEdit = (event) => {
    setEditingId(event.id)
    setFormData({
      title: event.title || '',
      description: event.description || '',
      eventDate: event.eventDate || event.date || '',
      eventType: event.eventType || event.type || 'Academic'
    })
    setShowForm(true)
  }

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete the event "${title}"?`)) return
    try {
      await deleteCalendarEvent(id, token)
      alert('Academic event deleted successfully.')
      refresh()
    } catch (err) {
      alert('Failed to delete event: ' + err.message)
    }
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData({
      title: '',
      description: '',
      eventDate: '',
      eventType: 'Academic'
    })
  }

  return (
    <>
      <PageHeader 
        title="Academic Calendar" 
        description="View administrative schedules, holidays, and examination milestones for the current semester."
      />

      {isManagementAllowed && (
        <div className="flex justify-end mb-4">
          {!showForm && (
            <Button 
              onClick={() => setShowForm(true)} 
              className="flex items-center gap-1.5 font-bold"
            >
              <Plus className="h-4 w-4" />
              Add Calendar Event
            </Button>
          )}
        </div>
      )}

      {showForm && (
        <Card className="bg-surface mb-6 border-t-4 border-t-brand max-w-xl mx-auto">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-serif text-lg font-semibold text-brand">
              {editingId ? 'Edit Calendar Event' : 'Add New Calendar Event'}
            </h2>
            <button onClick={handleCancel} className="text-text-muted hover:text-brand">
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-text mb-1">Event Title</label>
              <input 
                type="text" 
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent"
                placeholder="e.g. End-Term Theory Exams"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text mb-1">Description</label>
              <textarea 
                rows="3"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent"
                placeholder="Details about the event..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-text mb-1">Event Date</label>
                <input 
                  type="date" 
                  name="eventDate"
                  value={formData.eventDate}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-text mb-1">Event Category</label>
                <select 
                  name="eventType"
                  value={formData.eventType}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent"
                >
                  <option value="Academic">Academic</option>
                  <option value="Holiday">Holiday</option>
                  <option value="Examination">Examination</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button 
                type="button" 
                variant="secondary"
                onClick={handleCancel}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingId ? 'Update Event' : 'Add Event'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        {/* Interactive Filter Control */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-brand" />
            <span className="text-sm font-bold text-brand uppercase tracking-wider">
              Calendar Schedule
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-text-muted uppercase">Filter Type:</span>
            <select
              className={`${formControlClassName} !py-1.5 !w-auto text-xs font-semibold`}
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Academic">Academic</option>
              <option value="Holiday">Holidays</option>
              <option value="Examination">Examinations</option>
            </select>
          </div>
        </div>

        {/* Timeline Layout */}
        <div className="relative border-l border-border ml-3 md:ml-6 space-y-6 pb-4">
          {sortedEvents.length > 0 ? (
            sortedEvents.map((event) => {
              const type = event.eventType || event.type || 'Academic'
              const date = event.eventDate || event.date
              return (
                <div key={event.id} className="relative pl-6 md:pl-10">
                  {/* Dot marker */}
                  <span className="absolute -left-[11px] top-1 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-white shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-brand" />
                  </span>

                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between rounded-lg border border-border bg-white p-4 hover:border-brand/40 transition">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-md p-1.5 bg-brand-light">
                        {getEventIcon(type)}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-text">{event.title}</h4>
                        <p className="mt-1 text-xs text-text-muted font-medium leading-relaxed">
                          {event.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:flex-col md:items-end gap-2 border-t border-border pt-2 md:border-none md:pt-0">
                      <div className="flex gap-2 items-center">
                        {isManagementAllowed && (
                          <div className="flex gap-1 mr-2 border-r border-border pr-2">
                            <button 
                              onClick={() => handleEdit(event)}
                              className="text-xs font-semibold text-brand hover:underline p-1 flex items-center"
                              title="Edit event"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button 
                              onClick={() => handleDelete(event.id, event.title)}
                              className="text-xs font-semibold text-[#8B3A2A] hover:underline p-1 flex items-center"
                              title="Delete event"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <span className="text-xs font-bold text-brand bg-brand-light/30 px-2.5 py-1 rounded">
                          {formatDateString(date)}
                        </span>
                      </div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getEventBadgeClass(type)}`}>
                        {type}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="pl-6 text-text-muted font-medium flex items-center gap-1.5 text-sm py-4">
              <Info className="h-4 w-4" />
              No schedule milestones found matching this category.
            </div>
          )}
        </div>
      </Card>
    </>
  )
}
