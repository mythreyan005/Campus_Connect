import { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { useAuth } from '../../../hooks/useAuth.js'
import { Upload, HelpCircle } from 'lucide-react'
import { FILE_LIMITS, FILE_TYPES, isValidAcademicCode, validateFile, validateNumber } from '../../../lib/validation.js'

export function FacultyMarks() {
  const { db, updateMarks } = useUniversity()
  const { user } = useAuth()
  
  const [marksMode, setMarksMode] = useState('daily') // 'daily' or 'bulk'
  const [assessmentType, setAssessmentType] = useState('cia1') // 'cia1', 'cia2', 'assignment', 'endTerm'
  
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

  // Daily roster state
  const [selectedSectionId, setSelectedSectionId] = useState('')
  const [roster, setRoster] = useState([])
  const [marksState, setMarksState] = useState({}) // key: regNo, value: marks
  const [editingRows, setEditingRows] = useState({}) // key: regNo, value: boolean

  const toggleEditRow = (regNo) => {
    setEditingRows(prev => ({ ...prev, [regNo]: !prev[regNo] }));
  };
  
  // Initialize selectedSectionId
  useEffect(() => {
    if (!selectedSectionId && sessions.length > 0) {
      setSelectedSectionId(sessions[0].sectionId);
    }
  }, [sessions, selectedSectionId])

  // Bulk upload state
  const [uploadedMarks, setUploadedMarks] = useState(() => {
    const stored = localStorage.getItem('faculty_bulk_marks');
    return stored ? JSON.parse(stored) : [];
  });
  
  const [toast, setToast] = useState(null)

  const getMaxMarks = (type) => {
    return 100;
  }

  // Map class selection to course code
  const getCourseCode = () => {
    const session = sessions.find(s => String(s.sectionId) === String(selectedSectionId));
    return session ? session.courseCode : '';
  }

  const getEnrollmentMark = (enrollment, type) => {
    if (type === 'endTerm') return enrollment.end_term;
    return enrollment[type];
  }

  const loadRoster = (showToastMsg = true) => {
    if (!selectedSectionId) return;
    const courseCode = getCourseCode();
    
    // 1. Get all enrollments for this section
    const sectionEnrollments = (db.enrollmentRecords || []).filter(
      e => String(e.section_id) === String(selectedSectionId)
    );
    
    // 2. Fetch corresponding student profiles and existing marks
    const studentRoster = sectionEnrollments.map(e => {
      const rawStudent = (db.studentRecords || []).find(s => s.id === e.student_id);
      const student = (db.students || []).find(s => s.regNo === rawStudent?.reg_no);
      if (!rawStudent || !student) return null;
      const currentMarkVal = getEnrollmentMark(e, assessmentType);
      return {
        regNo: rawStudent.reg_no || '',
        name: student.name,
        section: student.section,
        currentMarks: currentMarkVal !== undefined && currentMarkVal !== null ? currentMarkVal : ''
      };
    }).filter(s => s !== null);

    setRoster(studentRoster);
    setEditingRows({});

    // 3. Prepopulate local marks state
    const initialMarks = {};
    studentRoster.forEach(s => {
      initialMarks[s.regNo] = s.currentMarks !== undefined ? s.currentMarks : '';
    });
    setMarksState(initialMarks);

    if (showToastMsg && courseCode) {
      showToast(`Loaded roster for ${courseCode} (${studentRoster.length} students)`, 'success');
    }
  }

  // Load roster initially and when selection changes
  useEffect(() => {
    if (marksMode === 'daily' && selectedSectionId) {
      loadRoster(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSectionId, marksMode, assessmentType]);

  const handleMarkChange = (regNo, val) => {
    setMarksState(prev => ({ ...prev, [regNo]: val }));
  }

  const showToast = (message, type) => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handlePublish = () => {
    const courseCode = getCourseCode();
    if (!courseCode) {
      showToast('Please select a valid class before publishing marks.', 'error');
      return;
    }
    for (const s of roster) {
      const marksVal = marksState[s.regNo];
      const message = validateNumber(marksVal, `${s.regNo} marks`, { min: 0, max: getMaxMarks(assessmentType) });
      if (message) {
        showToast(message, 'error');
        return;
      }
    }
    
    // Save all marks to central database
    roster.forEach(s => {
      const marksVal = marksState[s.regNo] !== '' ? Number(marksState[s.regNo]) : 0;
      updateMarks(s.regNo, courseCode, assessmentType, marksVal);
    });

    showToast(`Successfully published ${assessmentType.toUpperCase()} marks for ${courseCode}!`, 'success');
  }

  // Excel Bulk upload logic
  const handleExcelUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fileError = validateFile(file, {
      label: 'Marks spreadsheet',
      required: true,
      extensions: FILE_TYPES.spreadsheet,
      maxSizeBytes: FILE_LIMITS.spreadsheet,
    });
    if (fileError) {
      showToast(fileError, 'error');
      e.target.value = '';
      return;
    }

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
          
          const cia1Key = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'cia1' || k.toLowerCase().includes('cia1') || k.toLowerCase().includes('cia 1')) || 'CIA 1';
          const cia2Key = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'cia2' || k.toLowerCase().includes('cia2') || k.toLowerCase().includes('cia 2')) || 'CIA 2';
          const assignKey = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'assignmentmark' || k.toLowerCase().includes('assign') || k.toLowerCase().includes('assignment')) || 'Assignment Mark';
          const endTermKey = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '').includes('endsemester') || k.toLowerCase().includes('end term') || k.toLowerCase().includes('end semester') || k.toLowerCase().includes('exam')) || 'End Semester';

          const cia1 = Number(row[cia1Key]);
          const cia2 = Number(row[cia2Key]);
          const assign = Number(row[assignKey]);
          const endTerm = Number(row[endTermKey]);
          const regNo = String(row[regKey] || '').trim();
          const name = String(row[nameKey] || '').trim();
          const subject = String(row[subKey] || '').trim();

          if (!name) throw new Error(`Row ${index + 2}: Student name is required.`);
          if (!isValidAcademicCode(regNo)) throw new Error(`Row ${index + 2}: Register number is invalid.`);
          if (!subject) throw new Error(`Row ${index + 2}: Subject is required.`);
          for (const [label, value] of [['CIA 1', cia1], ['CIA 2', cia2], ['Assignment', assign], ['End Semester', endTerm]]) {
            if (!Number.isFinite(value) || value < 0 || value > 100) {
              throw new Error(`Row ${index + 2}: ${label} must be numeric and between 0 and 100.`);
            }
          }
          
          // Weighted total: cia1 * 0.20 + cia2 * 0.20 + endTerm * 0.60
          const total = Math.round(cia1 * 0.20 + cia2 * 0.20 + endTerm * 0.60);

          return {
            id: `mrk-${index}-${Date.now()}`,
            name,
            regNo,
            subject,
            cia1,
            cia2,
            assign,
            endTerm,
            total
          };
        });

        setUploadedMarks(normalized);
        localStorage.setItem('faculty_bulk_marks', JSON.stringify(normalized));
        showToast(`Parsed ${normalized.length} student marks records successfully!`, 'success');
      } catch (err) {
        console.error(err);
        showToast(err.message || 'Failed to parse spreadsheet file. Please check format.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleInlineFieldChange = (index, field, val) => {
    const numeric = Number(val);

    const updated = [...uploadedMarks];
    if (field === 'cia1') {
      updated[index].cia1 = val === '' || !Number.isFinite(numeric) ? val : numeric;
    } else if (field === 'cia2') {
      updated[index].cia2 = val === '' || !Number.isFinite(numeric) ? val : numeric;
    } else if (field === 'assign') {
      updated[index].assign = val === '' || !Number.isFinite(numeric) ? val : numeric;
    } else if (field === 'endTerm') {
      updated[index].endTerm = val === '' || !Number.isFinite(numeric) ? val : numeric;
    }
    
    const values = [updated[index].cia1, updated[index].cia2, updated[index].assign, updated[index].endTerm].map(Number);
    if (values.every((item) => Number.isFinite(item) && item >= 0 && item <= 100)) {
      updated[index].total = Math.round(
        Number(updated[index].cia1) * 0.20 +
        Number(updated[index].cia2) * 0.20 +
        Number(updated[index].endTerm) * 0.60
      );
    }

    setUploadedMarks(updated);
    localStorage.setItem('faculty_bulk_marks', JSON.stringify(updated));
  };

  const publishBulkMarks = () => {
    if (uploadedMarks.length === 0) {
      showToast('No bulk records available to publish.', 'error');
      return;
    }
    for (const rec of uploadedMarks) {
      if (!isValidAcademicCode(rec.regNo)) {
        showToast(`Register number ${rec.regNo || '(blank)'} is invalid.`, 'error');
        return;
      }
      for (const [label, value] of [['CIA 1', rec.cia1], ['CIA 2', rec.cia2], ['Assignment', rec.assign], ['End Term', rec.endTerm]]) {
        const message = validateNumber(value, `${rec.regNo} ${label}`, { min: 0, max: 100 });
        if (message) {
          showToast(message, 'error');
          return;
        }
      }
    }

    uploadedMarks.forEach(rec => {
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

      // Sync bulk marks by updating cia1, cia2, assignment, and dynamic endTerm
      updateMarks(rec.regNo, courseCode, 'cia1', rec.cia1);
      updateMarks(rec.regNo, courseCode, 'cia2', rec.cia2);
      updateMarks(rec.regNo, courseCode, 'assignment', rec.assign);
      updateMarks(rec.regNo, courseCode, 'endTerm', rec.endTerm);
    });

    showToast('Component marks synchronized and published to central database!', 'success');
  };

  const clearBulkRecords = () => {
    setUploadedMarks([]);
    localStorage.removeItem('faculty_bulk_marks');
    showToast('Cleared uploaded marks.', 'success');
  };

  const downloadSampleTemplate = () => {
    const sampleData = [
      { 'Student Name': 'Mythreyan', 'Register Number': '21CS045', 'Subject': 'Artificial Intelligence part- 01', 'CIA 1': 85, 'CIA 2': 90, 'Assignment Mark': 95, 'End Semester': 88 },
      { 'Student Name': 'Sajahan', 'Register Number': '21CS046', 'Subject': 'Theory of Computation', 'CIA 1': 75, 'CIA 2': 80, 'Assignment Mark': 85, 'End Semester': 82 }
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Marks_Template');
    XLSX.writeFile(wb, 'marks_upload_template.xlsx');
  };

  return (
    <>
      {toast && (
        <div className="fixed top-20 right-8 z-50 bg-[#486b5b] text-white px-5 py-3 rounded-md shadow-lg font-semibold text-sm">
          {toast.message}
        </div>
      )}

      <PageHeader 
        title="Internal Marks Upload" 
      />

      {/* Tabs */}
      <div className="mt-4 flex gap-6 border-b border-border pb-px">
        <button
          onClick={() => setMarksMode('daily')}
          className={`pb-3 text-sm font-bold uppercase tracking-wider border-b-2 transition-colors ${
            marksMode === 'daily'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-muted hover:text-brand'
          }`}
        >
          Daily Marks Roster
        </button>
        <button
          onClick={() => setMarksMode('bulk')}
          className={`pb-3 text-sm font-bold uppercase tracking-wider border-b-2 transition-colors ${
            marksMode === 'bulk'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-muted hover:text-brand'
          }`}
        >
          Bulk Excel/CSV Upload
        </button>
      </div>

      {marksMode === 'daily' ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-4">
          <div className="lg:col-span-1 space-y-6">
            <Card className="bg-surface">
              <h2 className="font-serif text-lg font-semibold text-brand mb-4">Assessment Details</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Class/Section</label>
                  <select 
                    value={selectedSectionId}
                    onChange={e => setSelectedSectionId(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                  >
                    {sessions.map(s => (
                      <option key={s.sectionId} value={s.sectionId}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Assessment Component</label>
                  <select 
                    value={assessmentType}
                    onChange={e => setAssessmentType(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                  >
                    <option value="cia1">CIA - 1 (Internal Exam)</option>
                    <option value="cia2">CIA - 2 (Internal Exam)</option>
                    <option value="endTerm">End-Term Examination</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text mb-1">Max Marks</label>
                  <input 
                    type="number" 
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text bg-surface-muted" 
                    value={getMaxMarks(assessmentType)} 
                    disabled 
                  />
                </div>
                <Button className="w-full mt-2" onClick={() => loadRoster(true)}>Load Roster</Button>
              </div>
            </Card>
          </div>
          <div className="lg:col-span-3">
            <Card>
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-serif text-lg font-semibold text-brand">Marks Entry</h2>
              </div>
              {roster.length > 0 ? (
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                      <th className="p-3 font-bold w-32">Reg No</th>
                      <th className="p-3 font-bold">Name</th>
                      <th className="p-3 font-bold w-32">Marks Obtained</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roster.map(s => (
                      <tr key={s.regNo} className="border-b border-border hover:bg-brand-light/30 transition-colors">
                        <td className="p-3 font-semibold text-brand">{s.regNo}</td>
                        <td className="p-3 text-text font-medium">{s.name}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2 max-w-xs">
                            {editingRows[s.regNo] ? (
                              <input 
                                type="number" 
                                max={getMaxMarks(assessmentType)} 
                                min="0"
                                value={marksState[s.regNo] ?? ''}
                                onChange={e => handleMarkChange(s.regNo, e.target.value)}
                                className="w-24 px-3 py-1 border border-border rounded-md text-sm focus:border-accent bg-white text-text" 
                                placeholder={`0-${getMaxMarks(assessmentType)}`} 
                                autoFocus
                              />
                            ) : (
                              <span className="inline-block w-24 px-3 py-1 font-semibold text-text bg-surface-muted border border-border rounded-md text-center">
                                {marksState[s.regNo] !== '' && marksState[s.regNo] !== undefined ? marksState[s.regNo] : '-'}
                              </span>
                            )}
                            <Button 
                              variant={editingRows[s.regNo] ? "primary" : "secondary"} 
                              className="min-h-0 h-8 text-xs py-1 px-3 shrink-0"
                              onClick={() => toggleEditRow(s.regNo)}
                            >
                              {editingRows[s.regNo] ? "Done" : "Edit"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="py-10 text-center text-text-muted">
                  No students enrolled in this course catalog.
                </div>
              )}
              <div className="mt-6 flex justify-end gap-3">
                <Button variant="secondary" onClick={() => loadRoster(false)}>Reset Changes</Button>
                <Button onClick={handlePublish}>Publish Marks</Button>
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
                    Upload student internal marks spreadsheets. Supports standard excel sheets (.xlsx) and comma-separated sheets (.csv).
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
                    <li><strong>Register Number:</strong> Unique reg code</li>
                    <li><strong>Subject:</strong> Course name / elective title</li>
                    <li><strong>CIA 1:</strong> Internal exam 1 marks (0 - 100)</li>
                    <li><strong>CIA 2:</strong> Internal exam 2 marks (0 - 100)</li>
                    <li><strong>Assignment Mark:</strong> Marks obtained (0 - 100)</li>
                    <li><strong>End Semester:</strong> End semester exam marks (0 - 100)</li>
                  </ul>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-3">
            <Card>
              <div className="flex justify-between items-center mb-4 border-b border-border pb-4">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-brand">Spreadsheet Marks Preview</h2>
                  <p className="text-xs text-text-muted">Directly edit CIA exam, assignment, or total marks inline before publishing.</p>
                </div>
                {uploadedMarks.length > 0 && (
                  <Button onClick={publishBulkMarks} className="text-xs">
                    Publish Bulk Marks
                  </Button>
                )}
              </div>
              
              {uploadedMarks.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                        <th className="p-3 font-bold">Register Number</th>
                        <th className="p-3 font-bold">Student Name</th>
                        <th className="p-3 font-bold">Subject</th>
                        <th className="p-3 font-bold w-20">CIA 1 (100)</th>
                        <th className="p-3 font-bold w-20">CIA 2 (100)</th>
                        <th className="p-3 font-bold w-20">Assign (100)</th>
                        <th className="p-3 font-bold w-20">End Sem (100)</th>
                        <th className="p-3 font-bold w-20">Total (100)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {uploadedMarks.map((rec, index) => (
                        <tr key={rec.id} className="border-b border-border hover:bg-brand-light/30 transition-colors">
                          <td className="p-3 font-semibold text-brand">{rec.regNo}</td>
                          <td className="p-3 text-text font-medium">{rec.name}</td>
                          <td className="p-3 text-text-muted text-xs">{rec.subject}</td>
                          <td className="p-3">
                            <input 
                              type="number"
                              min="0"
                              max="100"
                              value={rec.cia1}
                              onChange={e => handleInlineFieldChange(index, 'cia1', e.target.value)}
                              className="w-14 px-1 py-1 border border-border rounded focus:border-accent text-sm text-text bg-white"
                            />
                          </td>
                          <td className="p-3">
                            <input 
                              type="number"
                              min="0"
                              max="100"
                              value={rec.cia2}
                              onChange={e => handleInlineFieldChange(index, 'cia2', e.target.value)}
                              className="w-14 px-1 py-1 border border-border rounded focus:border-accent text-sm text-text bg-white"
                            />
                          </td>
                          <td className="p-3">
                            <input 
                              type="number"
                              min="0"
                              max="100"
                              value={rec.assign}
                              onChange={e => handleInlineFieldChange(index, 'assign', e.target.value)}
                              className="w-14 px-1 py-1 border border-border rounded focus:border-accent text-sm text-text bg-white"
                            />
                          </td>
                          <td className="p-3">
                            <input 
                              type="number"
                              min="0"
                              max="100"
                              value={rec.endTerm}
                              onChange={e => handleInlineFieldChange(index, 'endTerm', e.target.value)}
                              className="w-14 px-1 py-1 border border-border rounded focus:border-accent text-sm text-text bg-white"
                            />
                          </td>
                          <td className="p-3 text-center">
                            <span className="w-16 px-1 py-1 text-sm text-brand font-bold bg-[#fdfcfb] block">
                              {rec.total}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-14 text-center text-text-muted font-medium flex flex-col items-center justify-center">
                  <Upload className="h-8 w-8 text-text-muted/40 mb-3" />
                  <p className="text-sm font-semibold">No student marks spreadsheet uploaded yet</p>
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
