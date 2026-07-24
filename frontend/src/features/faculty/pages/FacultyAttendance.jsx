import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import * as XLSX from 'xlsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { Upload, HelpCircle } from 'lucide-react'

export function FacultyAttendance() {
  const { db, updateAttendance, submitDailyAttendance } = useUniversity()
  const { user } = useAuth()

  const [attendanceMode, setAttendanceMode] = useState('daily') // 'daily' or 'bulk'

  const facultyRecord = (db.facultyRecords || []).find(
    (f) => f.email?.toLowerCase() === user?.email?.toLowerCase()
  )

  const assignedSections = (db.sectionRecords || []).filter(
    (section) => Number(section.faculty_id) === Number(facultyRecord?.id)
  )

  const sessions = assignedSections.map(sec => {
    const course = (db.courseCatalog || []).find(c => c.id === sec.course_id);
    const semester = (db.semesterRecords || []).find(item => item.id === sec.semester_id);
    const fullSectionName = `${semester?.term || ''}-${sec.section_name}`.replace(/^-|-$/g, '');
    return {
      sectionId: sec.id,
      courseCode: course?.course_code || '',
      courseTitle: course?.title || '',
      label: `${fullSectionName} (${course?.title || ''})`
    };
  }).filter(s => s.courseCode);

  // Daily session state
  const [selectedSectionId, setSelectedSectionId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [timeSlot, setTimeSlot] = useState('09:00 AM - 10:00 AM')

  const [roster, setRoster] = useState([])
  const [attendance, setAttendance] = useState({})
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  // Initialize selectedSectionId
  useEffect(() => {
    if (!selectedSectionId && sessions.length > 0) {
      setSelectedSectionId(sessions[0].sectionId);
    }
  }, [sessions, selectedSectionId])
  
  // Bulk upload state
  const [uploadedAttendance, setUploadedAttendance] = useState(() => {
    const stored = localStorage.getItem('faculty_bulk_attendance');
    return stored ? JSON.parse(stored) : [];
  });
  
  const [toast, setToast] = useState(null)

  const showToast = (message, type) => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  // Map class selection to course code
  const getCourseCode = () => {
    const session = sessions.find(s => String(s.sectionId) === String(selectedSectionId));
    return session ? session.courseCode : '';
  }

  // Initialize fresh attendance roster
  const initFreshAttendance = (studentList) => {
    const fresh = {}
    studentList.forEach(s => {
      fresh[s.regNo] = 'P'
    })
    setAttendance(fresh)
  }

  const loadRoster = (showSuccessToast = true) => {
    if (!selectedSectionId) return;
    const courseCode = getCourseCode();
    
    // 1. Get all enrollments for this section
    const sectionEnrollments = (db.enrollmentRecords || []).filter(
      e => String(e.section_id) === String(selectedSectionId)
    );
    
    // 2. Fetch corresponding student profiles
    const studentRoster = sectionEnrollments.map(e => {
      const rawStudent = (db.studentRecords || []).find(s => s.id === e.student_id);
      const student = (db.students || []).find(s => s.regNo === rawStudent?.reg_no);
      if (!rawStudent || !student) return null;
      return {
        regNo: rawStudent.reg_no || '',
        name: student.name,
        section: student.section
      };
    }).filter(s => s !== null);

    setRoster(studentRoster);

    // 3. Load saved session data from DB logs or init fresh
    const sessionLogs = db.attendanceLogs.filter(
      log => log.courseCode === courseCode &&
             log.date === date &&
             log.timeSlot === timeSlot
    );
    
    if (sessionLogs.length > 0) {
      const cleanedSaved = {};
      studentRoster.forEach(s => {
        const log = sessionLogs.find(l => l.studentRegNo === s.regNo);
        cleanedSaved[s.regNo] = log ? log.status : 'P';
      });
      setAttendance(cleanedSaved)
      setIsSubmitted(true)
      setIsEditing(false)
      if (showSuccessToast) showToast('Loaded previously saved session attendance.', 'success')
    } else {
      initFreshAttendance(studentRoster)
      setIsSubmitted(false)
      setIsEditing(false)
      if (showSuccessToast) showToast('Loaded fresh roster.', 'success')
    }
  }

  // Load roster initially and when parameters change or DB updates
  useEffect(() => {
    if (attendanceMode === 'daily' && selectedSectionId) {
      loadRoster(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSectionId, date, timeSlot, attendanceMode, db.attendanceLogs])

  const handleStatusChange = (regNo, status) => {
    if (isSubmitted && !isEditing) return
    setAttendance(prev => ({ ...prev, [regNo]: status }))
  }

  const markAllPresent = () => {
    if (isSubmitted && !isEditing) return
    const allP = {}
    roster.forEach(s => {
      allP[s.regNo] = 'P'
    })
    setAttendance(allP)
  }

  const submitAttendance = async () => {
    const courseCode = getCourseCode();

    const rosterList = roster.map(s => ({
      studentRegNo: s.regNo,
      status: attendance[s.regNo] || 'P'
    }));

    try {
      // Submit transactional daily log roster to central database context
      await submitDailyAttendance(rosterList, courseCode, date, timeSlot);
      setIsSubmitted(true);
      setIsEditing(false);
      showToast('Attendance successfully submitted and saved to database!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to submit attendance.', 'error');
    }
  }

  // Excel Bulk upload logic
  const handleExcelUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) {
          showToast('The uploaded sheet contains no data records.', 'error');
          return;
        }

        const normalized = jsonData.map((row, index) => {
          const nameKey = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'studentname' || k.toLowerCase().includes('name')) || 'Student Name';
          const regKey = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'registernumber' || k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'regno') || 'Register Number';
          const subKey = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'subject' || k.toLowerCase().includes('subject') || k.toLowerCase().includes('course')) || 'Subject';
          const pctKey = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'attendancepercentage' || k.toLowerCase().includes('percentage') || k.toLowerCase().includes('percent') || k.toLowerCase().includes('att')) || 'Attendance Percentage';

          return {
            id: `asm-${index}-${Date.now()}`,
            name: String(row[nameKey] || '').trim(),
            regNo: String(row[regKey] || '').trim(),
            subject: String(row[subKey] || '').trim(),
            percentage: Math.min(100, Math.max(0, Number(row[pctKey] || 0)))
          };
        });

        setUploadedAttendance(normalized);
        localStorage.setItem('faculty_bulk_attendance', JSON.stringify(normalized));
        showToast(`Parsed ${normalized.length} attendance records successfully!`, 'success');
      } catch (err) {
        console.error(err);
        showToast('Failed to parse spreadsheet file. Please check format.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handlePercentageChange = (index, val) => {
    const numeric = Math.min(100, Math.max(0, parseInt(val, 10) || 0));
    const updated = [...uploadedAttendance];
    updated[index].percentage = numeric;
    setUploadedAttendance(updated);
    localStorage.setItem('faculty_bulk_attendance', JSON.stringify(updated));
  };

  const publishBulkAttendance = () => {
    if (uploadedAttendance.length === 0) {
      showToast('No bulk records available to publish.', 'error');
      return;
    }

    uploadedAttendance.forEach(rec => {
      const matchText = rec.subject.toLowerCase();
      let courseCode = 'AI-501';
      if (matchText.includes('artificial') || matchText.includes('ai')) {
        courseCode = 'AI-501';
      } else if (matchText.includes('agile') || matchText.includes('asw')) {
        courseCode = 'ASW-502';
      } else if (matchText.includes('data') || matchText.includes('ds')) {
        courseCode = 'DS-503';
      } else if (matchText.includes('green') || matchText.includes('gc')) {
        courseCode = 'GC-504';
      } else if (matchText.includes('mern') || matchText.includes('dev')) {
        courseCode = 'MERN-505';
      } else if (matchText.includes('theory') || matchText.includes('toc')) {
        courseCode = 'TOC-506';
      }

      // Sync into main db context - held standard 40 sessions
      const held = 40;
      const present = Math.round((rec.percentage / 100) * held);
      updateAttendance(rec.regNo, courseCode, present, held);
    });

    showToast('Attendance percentages synchronized to central database!', 'success');
  };

  const clearBulkRecords = () => {
    setUploadedAttendance([]);
    localStorage.removeItem('faculty_bulk_attendance');
    showToast('Cleared uploaded session data.', 'success');
  };

  const downloadSampleTemplate = () => {
    const sampleData = [
      { 'Student Name': 'Mythreyan', 'Register Number': '21CS045', 'Subject': 'Cryptography', 'Attendance Percentage': 92 },
      { 'Student Name': 'Sajahan', 'Register Number': '21CS046', 'Subject': 'Theory of Computation', 'Attendance Percentage': 89 }
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance_Template');
    XLSX.writeFile(wb, 'attendance_upload_template.xlsx');
  };

  const getStudentCourseAttendance = (regNo) => {
    const courseCode = getCourseCode();
    const att = db.attendance.find(a => a.studentRegNo === regNo && a.courseCode === courseCode);
    if (!att) return { percent: 0, text: '0/0 (0%)' };
    const held = att.held || 0;
    const percent = att.percentage !== undefined ? Math.round(att.percentage) : 0;
    const present = held > 0 ? Math.round((percent / 100) * held) : 0;
    return {
      percent,
      text: `${present}/${held} (${percent}%)`
    };
  }

  const getStudentOverallAttendance = (regNo) => {
    const studentAttendance = db.attendance.filter(a => a.studentRegNo === regNo);
    let totalHeld = 0;
    let totalPresent = 0;
    studentAttendance.forEach(a => {
      totalHeld += a.held;
      const pct = a.percentage !== undefined ? a.percentage : 0;
      totalPresent += a.held > 0 ? Math.round((pct / 100) * a.held) : 0;
    });
    const percent = totalHeld > 0 ? Math.round((totalPresent / totalHeld) * 100) : 0;
    return {
      percent,
      text: `${percent}%`
    };
  }

  const isLocked = isSubmitted && !isEditing

  return (
    <>
      {toast && (
        <div className="fixed top-20 right-8 z-50 px-5 py-3 rounded-md shadow-lg font-semibold text-sm transition-all duration-300 bg-[#486b5b] text-white">
          {toast.message}
        </div>
      )}

      <PageHeader title="Attendance Management" />

      {/* Tabs */}
      <div className="mt-4 flex gap-6 border-b border-border pb-px">
        <button
          onClick={() => setAttendanceMode('daily')}
          className={`pb-3 text-sm font-bold uppercase tracking-wider border-b-2 transition-colors ${
            attendanceMode === 'daily'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-muted hover:text-brand'
          }`}
        >
          Daily Session Roster
        </button>
        <button
          onClick={() => setAttendanceMode('bulk')}
          className={`pb-3 text-sm font-bold uppercase tracking-wider border-b-2 transition-colors ${
            attendanceMode === 'bulk'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-muted hover:text-brand'
          }`}
        >
          Bulk Excel/CSV Upload
        </button>
      </div>

      {attendanceMode === 'daily' ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <Card className="bg-surface">
              <h2 className="font-serif text-lg font-semibold text-brand mb-4">Select Session</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Class/Section</label>
                  <select 
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                    value={selectedSectionId}
                    onChange={e => setSelectedSectionId(e.target.value)}
                  >
                    {sessions.map(s => (
                      <option key={s.sectionId} value={s.sectionId}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Date</label>
                  <input 
                    type="date" 
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text bg-surface-muted cursor-not-allowed" 
                    value={date}
                    disabled
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Time Slot</label>
                  <select 
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                    value={timeSlot}
                    onChange={e => setTimeSlot(e.target.value)}
                  >
                    <option value="09:00 AM - 10:00 AM">09:00 AM - 10:00 AM</option>
                    <option value="10:00 AM - 11:00 AM">10:00 AM - 11:00 AM</option>
                    <option value="11:00 AM - 12:00 PM">11:00 AM - 12:00 PM</option>
                    <option value="02:00 PM - 04:00 PM">02:00 PM - 04:00 PM (Lab)</option>
                  </select>
                </div>
                <Button className="w-full mt-2" onClick={() => loadRoster(true)}>Load Roster</Button>
              </div>
            </Card>
          </div>
          <div className="lg:col-span-2">
            <Card>
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-serif text-lg font-semibold text-brand">
                  Attendance Roster {isLocked && <span className="text-[10px] ml-2 bg-brand-light/40 px-2 py-1 tracking-wide rounded text-brand uppercase font-bold">Submitted</span>}
                </h2>
                <div className="flex gap-2">
                  <Button 
                    variant="secondary" 
                    className="text-xs" 
                    onClick={markAllPresent}
                    disabled={isLocked}
                  >
                    Mark All Present
                  </Button>
                </div>
              </div>
              {roster.length > 0 ? (
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                      <th className="p-3 font-bold">Reg No</th>
                      <th className="p-3 font-bold">Name</th>
                      <th className="p-3 font-bold text-center">Course Attendance</th>
                      <th className="p-3 font-bold text-center">Overall Attendance</th>
                      <th className="p-3 font-bold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roster.map(s => {
                      const courseAtt = getStudentCourseAttendance(s.regNo);
                      const overallAtt = getStudentOverallAttendance(s.regNo);
                      return (
                        <tr key={s.regNo} className="border-b border-border hover:bg-brand-light/30 transition-colors">
                          <td className="p-3 font-semibold text-brand">
                            <Link to={`/faculty/students/${s.regNo}`} className="hover:underline hover:text-accent">
                              {s.regNo}
                            </Link>
                          </td>
                          <td className="p-3 text-text font-medium">
                            <Link to={`/faculty/students/${s.regNo}`} className="hover:underline hover:text-brand">
                              {s.name}
                            </Link>
                          </td>
                          <td className="p-3 text-center text-text font-medium">
                            <span className={courseAtt.percent < 85 ? 'text-error font-bold' : 'text-brand font-bold'}>
                              {courseAtt.text}
                            </span>
                          </td>
                          <td className="p-3 text-center text-text font-medium">
                            <span className={overallAtt.percent < 85 ? 'text-error font-bold' : 'text-brand font-bold'}>
                              {overallAtt.text}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex justify-center gap-5">
                              <label className={`flex items-center gap-1.5 cursor-pointer ${isLocked ? 'opacity-60 cursor-not-allowed' : ''}`}>
                                <input 
                                  type="radio" 
                                  name={`att-${s.regNo}`} 
                                  checked={attendance[s.regNo] === 'P'}
                                  onChange={() => handleStatusChange(s.regNo, 'P')}
                                  disabled={isLocked}
                                  className="accent-[#486b5b]" 
                                />
                                <span className={`text-xs font-bold ${attendance[s.regNo] === 'P' ? 'text-[#486b5b]' : 'text-text-muted'}`}>P</span>
                              </label>
                              <label className={`flex items-center gap-1.5 cursor-pointer ${isLocked ? 'opacity-60 cursor-not-allowed' : ''}`}>
                                <input 
                                  type="radio" 
                                  name={`att-${s.regNo}`} 
                                  checked={attendance[s.regNo] === 'A'}
                                  onChange={() => handleStatusChange(s.regNo, 'A')}
                                  disabled={isLocked}
                                  className="accent-error" 
                                />
                                <span className={`text-xs font-bold ${attendance[s.regNo] === 'A' ? 'text-error' : 'text-text-muted'}`}>A</span>
                              </label>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="py-10 text-center text-text-muted">
                  No students enrolled in this course catalog.
                </div>
              )}
              <div className="mt-8 flex justify-end gap-3 border-t border-border pt-4">
                {roster.length > 0 && (
                  isLocked ? (
                    <Button onClick={() => setIsEditing(true)}>Edit Attendance</Button>
                  ) : isEditing ? (
                    <>
                      <Button variant="secondary" onClick={() => {
                        setIsEditing(false)
                        loadRoster(false)
                      }}>Cancel Edit</Button>
                      <Button onClick={submitAttendance}>Save Changes</Button>
                    </>
                  ) : (
                    <Button onClick={submitAttendance}>Submit Attendance</Button>
                  )
                )}
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-4">
          <div className="lg:col-span-1 space-y-6">
            <Card className="bg-surface">
              <h2 className="font-serif text-lg font-semibold text-brand mb-4">Bulk Import</h2>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-text-muted mb-3">
                    Upload student attendance spreadsheets. Supports standard excel sheets (.xlsx) and comma-separated sheets (.csv).
                  </p>
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-border bg-white rounded-lg p-5 cursor-pointer hover:border-accent hover:bg-surface-muted transition-colors text-center">
                    <Upload className="h-8 w-8 text-accent mb-2" />
                    <span className="text-sm font-bold text-brand">Choose Excel Sheet</span>
                    <span className="text-xs text-text-muted mt-1">.xlsx or .csv files</span>
                    <input 
                      type="file" 
                      accept=".xlsx, .csv" 
                      className="hidden" 
                      onChange={handleExcelUpload}
                    />
                  </label>
                </div>
                
                <div className="border-t border-border pt-4 space-y-2">
                  <Button variant="secondary" className="w-full text-xs" onClick={downloadSampleTemplate}>
                    Download Template
                  </Button>
                  <Button variant="ghost" className="w-full text-xs text-error hover:bg-red-50" onClick={clearBulkRecords}>
                    Clear Uploaded Sheets
                  </Button>
                </div>
              </div>
            </Card>

            <Card className="bg-[#fcfbf9] border border-border">
              <div className="flex gap-2">
                <HelpCircle className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-brand uppercase tracking-wider">Template Column Structure</h4>
                  <ul className="text-xs text-text-muted mt-2 space-y-1.5 list-disc pl-4">
                    <li><strong>Student Name:</strong> Student identity</li>
                    <li><strong>Register Number:</strong> Unique reg code (e.g. 21CS045)</li>
                    <li><strong>Subject:</strong> Subject name or elective string</li>
                    <li><strong>Attendance Percentage:</strong> Value between 0 and 100</li>
                  </ul>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-3">
            <Card>
              <div className="flex justify-between items-center mb-4 border-b border-border pb-4">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-brand">Spreadsheet Roster Preview</h2>
                  <p className="text-xs text-text-muted">Directly edit attendance percentage inline before publishing.</p>
                </div>
                {uploadedAttendance.length > 0 && (
                  <Button onClick={publishBulkAttendance} className="text-xs">
                    Publish Bulk Attendance
                  </Button>
                )}
              </div>
              
              {uploadedAttendance.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                        <th className="p-3 font-bold">Register Number</th>
                        <th className="p-3 font-bold">Student Name</th>
                        <th className="p-3 font-bold">Subject</th>
                        <th className="p-3 font-bold w-32">Attendance %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {uploadedAttendance.map((rec, index) => (
                        <tr key={rec.id} className="border-b border-border hover:bg-brand-light/30 transition-colors">
                          <td className="p-3 font-semibold text-brand">{rec.regNo}</td>
                          <td className="p-3 text-text font-medium">{rec.name}</td>
                          <td className="p-3 text-text-muted">{rec.subject}</td>
                          <td className="p-3">
                            <input 
                              type="number"
                              min="0"
                              max="100"
                              value={rec.percentage}
                              onChange={e => handlePercentageChange(index, e.target.value)}
                              className="w-20 px-2 py-1 border border-border rounded focus:border-accent text-sm text-text bg-white"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-14 text-center text-text-muted font-medium flex flex-col items-center justify-center">
                  <Upload className="h-8 w-8 text-text-muted/40 mb-3" />
                  <p className="text-sm font-semibold">No attendance sheets imported yet</p>
                  <p className="text-xs text-text-muted/70 mt-1">Please select and upload a template file to populate the records.</p>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
