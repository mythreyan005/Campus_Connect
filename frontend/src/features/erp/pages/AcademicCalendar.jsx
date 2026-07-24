import { useState } from 'react'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { formControlClassName } from '../../../lib/formStyles.js'
import { createCalendarEvent, updateCalendarEvent, deleteCalendarEvent } from '../../../services/calendarService.js'
import { Calendar, Flag, BookOpen, Clock, Info, Plus, Trash2, Edit, X, ChevronLeft, ChevronRight } from 'lucide-react'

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

  const [error, setError] = useState('')
  const isManagementAllowed = role === 'admin'
  const [currentDate, setCurrentDate] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return today
  })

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

  // Helper to safely parse event date strings into local date objects to avoid timezone offset shifts
  const parseEventDate = (dateStr) => {
    if (!dateStr) return null
    const parts = dateStr.split('T')[0].split('-')
    if (parts.length === 3) {
      return {
        year: parseInt(parts[0], 10),
        month: parseInt(parts[1], 10) - 1,
        day: parseInt(parts[2], 10)
      }
    }
    const d = new Date(dateStr)
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate()
    }
  }

  // Generate calendar grid dates
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDayOfMonth = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells = []

  // Padding days before the 1st
  for (let i = 0; i < firstDayOfMonth; i++) {
    cells.push({
      date: null,
      isCurrentMonth: false
    })
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      date: new Date(year, month, d),
      isCurrentMonth: true
    })
  }

  // Padding days after last day of month to complete grid row
  const totalSlots = cells.length
  const remaining = totalSlots % 7 === 0 ? 0 : 7 - (totalSlots % 7)
  for (let i = 0; i < remaining; i++) {
    cells.push({
      date: null,
      isCurrentMonth: false
    })
  }

  const getEventsForDate = (dateObj) => {
    if (!dateObj) return []
    const cellYear = dateObj.getFullYear()
    const cellMonth = dateObj.getMonth()
    const cellDay = dateObj.getDate()

    return filteredEvents.filter(event => {
      const dateInfo = parseEventDate(event.eventDate || event.date)
      return dateInfo && 
             dateInfo.year === cellYear && 
             dateInfo.month === cellMonth && 
             dateInfo.day === cellDay
    })
  }

  const handleCellClick = (dateObj) => {
    if (!dateObj) return
    setSelectedDate(dateObj)
    
    // Reset form to ADD mode for the selected date, clearing any previous edit states
    setEditingId(null)
    setFormData({
      title: '',
      description: '',
      eventDate: getLocalDateString(dateObj),
      eventType: 'Academic'
    })
  }

  const handlePrevMonth = () => {
    const prevMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
    const today = new Date()
    const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    
    if (prevMonthDate >= currentMonthStart) {
      setCurrentDate(prevMonthDate)
      
      // If navigating back to current month, select today to avoid invalid selection
      if (prevMonthDate.getFullYear() === today.getFullYear() && prevMonthDate.getMonth() === today.getMonth()) {
        setSelectedDate(today)
      } else {
        setSelectedDate(prevMonthDate)
      }
    }
  }

  const handleNextMonth = () => {
    const nextMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    setCurrentDate(nextMonthDate)
    setSelectedDate(nextMonthDate)
  }

  const getLocalDateString = (dateObj) => {
    if (!dateObj) return ''
    const y = dateObj.getFullYear()
    const m = String(dateObj.getMonth() + 1).padStart(2, '0')
    const d = String(dateObj.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const handleAddEventForSelected = () => {
    setError('')
    setEditingId(null)
    setFormData({
      title: '',
      description: '',
      eventDate: getLocalDateString(selectedDate),
      eventType: 'Academic'
    })
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const { title, description, eventDate, eventType } = formData
    if (!title.trim() || !description.trim() || !eventDate || !eventType) {
      setError('All fields are required.')
      return
    }

    try {
      if (editingId) {
        await updateCalendarEvent(editingId, formData, token)
      } else {
        await createCalendarEvent(formData, token)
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
      setError(err.message || 'Failed to save calendar event.')
    }
  }

  const handleEdit = (event) => {
    setError('')
    setEditingId(event.id)
    setFormData({
      title: event.title || '',
      description: event.description || '',
      eventDate: event.eventDate || event.date || '',
      eventType: event.eventType || event.type || 'Academic'
    })
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete the event "${title}"?`)) return
    try {
      await deleteCalendarEvent(id, token)
      refresh()
    } catch (err) {
      alert('Failed to delete event: ' + err.message)
    }
  }

  const handleCancel = () => {
    setError('')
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
          {error && (
            <div className="mb-4 p-3 bg-[#8B3A2A]/10 border border-[#8B3A2A]/20 text-[#8B3A2A] rounded text-xs font-semibold">
              {error}
            </div>
          )}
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid Section */}
        <Card className="lg:col-span-2 bg-white">
          {/* Header Controls */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-brand" />
              <span className="text-sm font-bold text-brand uppercase tracking-wider">
                Academic Calendar
              </span>
            </div>

            {/* Month Nav */}
            <div className="flex items-center gap-4 justify-center">
              <button 
                onClick={handlePrevMonth}
                disabled={currentDate.getFullYear() === new Date().getFullYear() && currentDate.getMonth() === new Date().getMonth()}
                className="p-1 rounded-md hover:bg-slate-100 text-text hover:text-brand transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                title="Previous Month"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="text-base font-bold text-text min-w-[120px] text-center capitalize">
                {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
              <button 
                onClick={handleNextMonth}
                className="p-1 rounded-md hover:bg-slate-100 text-text hover:text-brand transition cursor-pointer"
                title="Next Month"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-text-muted uppercase">Filter:</span>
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

          {/* Grid Headers */}
          <div className="grid grid-cols-7 text-center font-bold text-xs uppercase text-text-muted mb-2 tracking-wider">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 border-t border-l border-border rounded-md overflow-hidden bg-white shadow-sm">
            {cells.map((cell, idx) => {
              const { date, isCurrentMonth } = cell
              if (!isCurrentMonth || !date) {
                return (
                  <div 
                    key={`empty-${idx}`} 
                    className="border-r border-b border-border bg-slate-50 min-h-[100px]"
                  />
                )
              }

              const today = new Date()
              today.setHours(0, 0, 0, 0)
              const cellDate = new Date(date)
              cellDate.setHours(0, 0, 0, 0)
              const isPastDate = cellDate < today

              const cellEvents = isPastDate ? [] : getEventsForDate(date)
              const hasEvents = cellEvents.length > 0
              const isSelected = selectedDate && 
                                 selectedDate.getFullYear() === date.getFullYear() && 
                                 selectedDate.getMonth() === date.getMonth() && 
                                 selectedDate.getDate() === date.getDate()

              // Determine header styles
              let headerBg = 'bg-slate-100 text-text-muted font-semibold'
              if (isPastDate) {
                headerBg = 'bg-slate-50 text-slate-300 font-normal'
              } else if (isSelected) {
                headerBg = 'bg-brand text-white font-bold'
              } else if (hasEvents) {
                headerBg = 'bg-surface-muted text-brand font-bold'
              }

              return (
                <button
                  type="button"
                  key={`cell-${date.getDate()}`}
                  onClick={() => !isPastDate && handleCellClick(date)}
                  disabled={isPastDate}
                  className={`relative border-r border-b border-border min-h-[100px] flex flex-col text-left transition ${
                    isPastDate 
                      ? 'bg-slate-50/50 cursor-not-allowed opacity-50' 
                      : isSelected 
                        ? 'ring-2 ring-brand ring-inset z-10 bg-white cursor-pointer' 
                        : 'bg-white hover:bg-slate-50/50 cursor-pointer'
                  }`}
                >
                  {/* Day Date Header Banner */}
                  <div className={`py-1 text-[11px] text-center border-b border-border w-full ${headerBg}`}>
                    {date.getDate()}
                  </div>

                  {/* Day Events Body */}
                  <div className="p-1 flex-1 flex flex-col gap-1 overflow-y-auto max-h-[72px] w-full">
                    {cellEvents.map((event, eventIdx) => (
                      <div 
                        key={event.id} 
                        className={`text-[9px] font-semibold text-text truncate leading-tight text-left ${
                          eventIdx > 0 ? 'border-t border-border/40 pt-1' : ''
                        }`}
                        title={event.title}
                      >
                        {event.title}
                      </div>
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
        </Card>

        {/* Selected Day Details Section */}
        <Card className="bg-white">
          <div className="border-b border-border pb-4 mb-4 flex justify-between items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-text-muted">Day Details</p>
              <h3 className="font-serif text-lg font-bold text-brand mt-1 capitalize">
                {selectedDate ? selectedDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric', weekday: 'long' }) : 'No Date Selected'}
              </h3>
            </div>
            {isManagementAllowed && selectedDate && (
              <Button 
                onClick={handleAddEventForSelected}
                size="sm"
                className="flex items-center gap-1 font-bold text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Event
              </Button>
            )}
          </div>

          <div className="space-y-4 max-h-[450px] overflow-y-auto pr-1">
            {selectedDate && getEventsForDate(selectedDate).length > 0 ? (
              getEventsForDate(selectedDate).map((event) => {
                const type = event.eventType || event.type || 'Academic'
                return (
                  <div 
                    key={event.id} 
                    className="p-4 rounded-lg border border-border bg-slate-50 hover:border-brand/40 transition relative"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${getEventBadgeClass(type)}`}>
                        {type}
                      </span>
                      {isManagementAllowed && (
                        <div className="flex gap-1.5">
                          <button 
                            onClick={() => handleEdit(event)}
                            className="text-brand hover:text-brand-hover p-1"
                            title="Edit event"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(event.id, event.title)}
                            className="text-[#8B3A2A] hover:text-[#8B3A2A]/80 p-1"
                            title="Delete event"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-brand">{event.title}</h4>
                    <p className="mt-1 text-xs text-text-muted font-medium leading-relaxed">
                      {event.description}
                    </p>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-10 text-text-muted font-medium text-xs">
                <Info className="h-6 w-6 mx-auto mb-2 opacity-50 text-text-muted" />
                No events scheduled for this day.
              </div>
            )}
          </div>
        </Card>
      </div>
    </>
  )
}
