import { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { Button } from '../../../components/common/Button.jsx'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'
import { Upload, HelpCircle } from 'lucide-react'

export function FacultyMarks() {
  const { db, updateMarks } = useUniversity()
  
  const [marksMode, setMarksMode] = useState('daily') // 'daily' or 'bulk'
  const [assessmentType, setAssessmentType] = useState('cia1') // 'cia1', 'cia2', 'assignment', 'endTerm'
  
  // Daily roster state
  const [classSection, setClassSection] = useState('VI-A')
  const [roster, setRoster] = useState([])
  const [marksState, setMarksState] = useState({}) // key: regNo, value: marks
  
  // Bulk upload state
  const [uploadedMarks, setUploadedMarks] = useState(() => {
    const stored = localStorage.getItem('faculty_bulk_marks');
    return stored ? JSON.parse(stored) : [];
  });
  
  const [toast, setToast] = useState(null)

  const getMaxMarks = (type) => {
    if (type === 'cia1' || type === 'cia2') return 15;
    if (type === 'assignment') return 20;
    if (type === 'endTerm') return 50;
    return 50;
  }

  // Map class selection to course code
  const getCourseCode = () => {
    return classSection === 'VI-A' ? 'AI-501' : 'ASW-502';
  }

  const loadRoster = (showToastMsg = true) => {
    const courseCode = getCourseCode();
    const selectedSection = classSection.split('-')[1] || 'A';
    // 1. Get all enrollments for this course
    const enrollments = db.courses.filter(c => c.courseCode === courseCode);
    
    // 2. Fetch corresponding student profiles
    const studentRoster = enrollments.map(e => {
      const student = db.students.find(s => s.regNo === e.studentRegNo) || { name: 'Unknown Student' };
      return {
        regNo: e.studentRegNo,
        name: student.name,
        section: student.section,
        currentMarks: e[assessmentType] !== undefined ? e[assessmentType] : ''
      };
    }).filter(student => student.section === selectedSection);

    setRoster(studentRoster);

    // 3. Prepopulate local marks state
    const initialMarks = {};
    studentRoster.forEach(s => {
      initialMarks[s.regNo] = s.currentMarks !== undefined ? s.currentMarks : '';
    });
    setMarksState(initialMarks);

    if (showToastMsg) {
      showToast(`Loaded roster for ${courseCode} (${studentRoster.length} students)`, 'success');
    }
  }

  // Load roster initially and when selection changes
  useEffect(() => {
    if (marksMode === 'daily') {
      loadRoster(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classSection, marksMode, assessmentType]);

  const handleMarkChange = (regNo, val) => {
    let numeric = parseInt(val, 10);
    if (isNaN(numeric)) {
      setMarksState(prev => ({ ...prev, [regNo]: '' }));
      return;
    }
    const max = getMaxMarks(assessmentType);
    numeric = Math.max(0, Math.min(max, numeric));
    setMarksState(prev => ({ ...prev, [regNo]: numeric }));
  }

  const showToast = (message, type) => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handlePublish = () => {
    const courseCode = getCourseCode();
    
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
          const totalKey = Object.keys(row).find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === 'internaltotal' || k.toLowerCase().includes('total') || k.toLowerCase().includes('internal')) || 'Internal Total';

          const cia1 = Math.min(15, Math.max(0, parseInt(row[cia1Key], 10) || 0));
          const cia2 = Math.min(15, Math.max(0, parseInt(row[cia2Key], 10) || 0));
          const assign = Math.min(20, Math.max(0, parseInt(row[assignKey], 10) || 0));
          
          // Auto sum if total not supplied
          const defaultSum = cia1 + cia2 + assign;
          const parsedTotal = parseInt(row[totalKey], 10);
          const total = isNaN(parsedTotal) ? defaultSum : Math.min(50, Math.max(0, parsedTotal));

          return {
            id: `mrk-${index}-${Date.now()}`,
            name: String(row[nameKey] || '').trim(),
            regNo: String(row[regKey] || '').trim(),
            subject: String(row[subKey] || '').trim(),
            cia1,
            cia2,
            assign,
            total
          };
        });

        setUploadedMarks(normalized);
        localStorage.setItem('faculty_bulk_marks', JSON.stringify(normalized));
        showToast(`Parsed ${normalized.length} student marks records successfully!`, 'success');
      } catch (err) {
        console.error(err);
        showToast('Failed to parse spreadsheet file. Please check format.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleInlineFieldChange = (index, field, val) => {
    let numeric = parseInt(val, 10);
    if (isNaN(numeric)) numeric = 0;

    const updated = [...uploadedMarks];
    if (field === 'cia1') {
      updated[index].cia1 = Math.min(15, Math.max(0, numeric));
      updated[index].total = Math.min(50, updated[index].cia1 + updated[index].cia2 + updated[index].assign);
    } else if (field === 'cia2') {
      updated[index].cia2 = Math.min(15, Math.max(0, numeric));
      updated[index].total = Math.min(50, updated[index].cia1 + updated[index].cia2 + updated[index].assign);
    } else if (field === 'assign') {
      updated[index].assign = Math.min(20, Math.max(0, numeric));
      updated[index].total = Math.min(50, updated[index].cia1 + updated[index].cia2 + updated[index].assign);
    } else if (field === 'total') {
      updated[index].total = Math.min(50, Math.max(0, numeric));
    }

    setUploadedMarks(updated);
    localStorage.setItem('faculty_bulk_marks', JSON.stringify(updated));
  };

  const publishBulkMarks = () => {
    if (uploadedMarks.length === 0) {
      showToast('No bulk records available to publish.', 'error');
      return;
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
      
      const calculatedInternal = rec.cia1 + rec.cia2 + rec.assign;
      const endTerm = Math.max(0, rec.total - calculatedInternal);
      updateMarks(rec.regNo, courseCode, 'endTerm', endTerm);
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
      { 'Student Name': 'Mythreyan', 'Register Number': '21CS045', 'Subject': 'Artificial Intelligence part- 01', 'CIA 1': 12, 'CIA 2': 13, 'Assignment Mark': 17, 'Internal Total': 42 },
      { 'Student Name': 'Sajahan', 'Register Number': '21CS046', 'Subject': 'Theory of Computation', 'CIA 1': 11, 'CIA 2': 10, 'Assignment Mark': 14, 'Internal Total': 35 }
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
                    value={classSection}
                    onChange={e => setClassSection(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm text-text focus:border-accent bg-white"
                  >
                    <option value="VI-A">VI-A (Cryptography)</option>
                    <option value="VI-B">VI-B (Agile Software)</option>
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
                    <option value="assignment">Assignment / Seminar</option>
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
                          <input 
                            type="number" 
                            max={getMaxMarks(assessmentType)} 
                            min="0"
                            value={marksState[s.regNo] ?? ''}
                            onChange={e => handleMarkChange(s.regNo, e.target.value)}
                            className="w-full px-3 py-1 border border-border rounded-md text-sm focus:border-accent bg-white text-text" 
                            placeholder={`0-${getMaxMarks(assessmentType)}`} 
                          />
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
                    <li><strong>CIA 1:</strong> Internal exam 1 marks (0 - 15)</li>
                    <li><strong>CIA 2:</strong> Internal exam 2 marks (0 - 15)</li>
                    <li><strong>Assignment Mark:</strong> Marks obtained (0 - 20)</li>
                    <li><strong>Internal Total:</strong> Calculated auto-sum total (0 - 50)</li>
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
                  <table className="w-full text-left text-sm border-collapse min-w-[700px]">
                    <thead>
                      <tr className="border-b border-border bg-surface-muted text-brand uppercase text-xs">
                        <th className="p-3 font-bold">Register Number</th>
                        <th className="p-3 font-bold">Student Name</th>
                        <th className="p-3 font-bold">Subject</th>
                        <th className="p-3 font-bold w-20">CIA 1 (15)</th>
                        <th className="p-3 font-bold w-20">CIA 2 (15)</th>
                        <th className="p-3 font-bold w-20">Assign (20)</th>
                        <th className="p-3 font-bold w-20">Total (50)</th>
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
                              max="15"
                              value={rec.cia1}
                              onChange={e => handleInlineFieldChange(index, 'cia1', e.target.value)}
                              className="w-14 px-1 py-1 border border-border rounded focus:border-accent text-sm text-text bg-white"
                            />
                          </td>
                          <td className="p-3">
                            <input 
                              type="number"
                              min="0"
                              max="15"
                              value={rec.cia2}
                              onChange={e => handleInlineFieldChange(index, 'cia2', e.target.value)}
                              className="w-14 px-1 py-1 border border-border rounded focus:border-accent text-sm text-text bg-white"
                            />
                          </td>
                          <td className="p-3">
                            <input 
                              type="number"
                              min="0"
                              max="20"
                              value={rec.assign}
                              onChange={e => handleInlineFieldChange(index, 'assign', e.target.value)}
                              className="w-14 px-1 py-1 border border-border rounded focus:border-accent text-sm text-text bg-white"
                            />
                          </td>
                          <td className="p-3">
                            <input 
                              type="number"
                              min="0"
                              max="50"
                              value={rec.total}
                              onChange={e => handleInlineFieldChange(index, 'total', e.target.value)}
                              className="w-16 px-1 py-1 border border-border rounded focus:border-accent text-sm text-brand font-bold bg-[#fdfcfb]"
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
