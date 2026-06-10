import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { AdminManagementPage } from '../components/AdminManagementPage.jsx'

export function TimetableManagement() {
  const { db, addTimetableSlot, updateTimetableSlot, deleteTimetableSlot } = useUniversity()

  // Generate options format: "SectionID - Name (CourseTitle)"
  const sectionChoices = (db.sectionRecords || []).map(s => {
    const course = db.courseCatalog?.find(c => Number(c.id) === Number(s.course_id));
    const term = db.semesterRecords?.find(sm => Number(sm.id) === Number(s.semester_id));
    return `${s.id} - Sec ${s.section_name} - ${course?.title || 'Course'} (${term?.term || ''})`;
  })

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const timeSlots = [
    '09:00 AM - 10:00 AM',
    '10:00 AM - 11:00 AM',
    '11:15 AM - 12:15 PM',
    '01:00 PM - 02:00 PM',
    '02:00 PM - 03:00 PM',
    '03:00 PM - 04:00 PM'
  ]

  const fields = [
    {
      name: 'section_display',
      label: 'Class Allocation Section',
      required: true,
      type: 'select',
      options: sectionChoices
    },
    {
      name: 'day_of_week',
      label: 'Day of Week',
      required: true,
      type: 'select',
      options: days
    },
    {
      name: 'time_slot',
      label: 'Scheduled Time Slot',
      required: true,
      type: 'select',
      options: timeSlots
    },
    { name: 'classroom', label: 'Classroom / Lecture Hall', required: true }
  ]

  const columns = [
    {
      key: 'section_display',
      label: 'Class Allocation Section',
      render: (record) => {
        const parts = record.section_display?.split(' - ') || []
        const course = parts.slice(2).join(' - ')
        return (
          <div>
            <p className="font-semibold text-brand">{course}</p>
            <p className="text-xs text-text-muted">{parts[0]} {parts[1]}</p>
          </div>
        )
      }
    },
    { key: 'day_of_week', label: 'Day' },
    { key: 'time_slot', label: 'Time Slot' },
    {
      key: 'classroom',
      label: 'Classroom / Lecture Hall',
      render: (record) => (
        <span className="inline-flex rounded-md bg-[#486B5B]/10 px-2.5 py-1 text-xs font-bold text-[#2f5546]">
          {record.classroom}
        </span>
      )
    },
  ]

  const records = (db.timetableRecords || []).map(t => {
    const section = db.sectionRecords?.find(s => Number(s.id) === Number(t.section_id));
    const course = section ? db.courseCatalog?.find(c => Number(c.id) === Number(section.course_id)) : null;
    const term = section ? db.semesterRecords?.find(sm => Number(sm.id) === Number(section.semester_id)) : null;
    
    return {
      ...t,
      section_display: section 
        ? `${t.section_id} - Sec ${section.section_name} - ${course?.title || 'Course'} (${term?.term || ''})` 
        : `Section ID: ${t.section_id}`,
    }
  })

  const handleSave = (record, mode) => {
    let section_id = record.section_display;
    if (typeof section_id === 'string' && section_id.includes(' - ')) {
      section_id = section_id.split(' - ')[0];
    }

    const payload = {
      id: record.id,
      section_id: Number(section_id),
      day_of_week: record.day_of_week,
      time_slot: record.time_slot,
      classroom: record.classroom
    }

    if (mode === 'edit') {
      updateTimetableSlot(record.id, payload)
    } else {
      addTimetableSlot(payload)
    }
  }

  const handleDelete = (record) => {
    deleteTimetableSlot(record.id)
  }

  return (
    <AdminManagementPage
      columns={columns}
      createButtonLabel="Add schedule slot"
      emptyRecord={{
        section_display: sectionChoices[0] || '',
        day_of_week: days[0],
        time_slot: timeSlots[0],
        classroom: 'LHC-101',
      }}
      fields={fields}
      filters={days}
      getRecordLabel={(record) => `${record.day_of_week} ${record.time_slot} at ${record.classroom}`}
      records={records}
      onSave={handleSave}
      onDelete={handleDelete}
      searchKeys={['id', 'section_display', 'day_of_week', 'time_slot', 'classroom']}
      title="Academic Timetable"
    />
  )
}
