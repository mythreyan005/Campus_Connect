package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.AssignmentSubmission;
import com.campusconnect.operations.model.SubmissionContent;
import com.campusconnect.operations.model.CalendarEvent;
import com.campusconnect.operations.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/operations")
public class SnapshotController {
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final GradeRepository gradeRepository;
    private final FacultyRepository facultyRepository;
    private final CourseRepository courseRepository;
    private final SectionRepository sectionRepository;
    private final TimetableRepository timetableRepository;
    private final StudentRepository studentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final ExamMaterialRepository examMaterialRepository;
    private final StudentAttendanceRepository studentAttendanceRepository;
    private final SubmissionContentRepository submissionContentRepository;
    private final CalendarEventRepository calendarEventRepository;
    private final ReportRepository reportRepository;

    public SnapshotController(
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            GradeRepository gradeRepository,
            FacultyRepository facultyRepository,
            CourseRepository courseRepository,
            SectionRepository sectionRepository,
            TimetableRepository timetableRepository,
            StudentRepository studentRepository,
            CourseEnrollmentRepository enrollmentRepository,
            AssignmentRepository assignmentRepository,
            AssignmentSubmissionRepository submissionRepository,
            AttendanceLogRepository attendanceLogRepository,
            ExamMaterialRepository examMaterialRepository,
            StudentAttendanceRepository studentAttendanceRepository,
            SubmissionContentRepository submissionContentRepository,
            CalendarEventRepository calendarEventRepository,
            ReportRepository reportRepository
    ) {
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.gradeRepository = gradeRepository;
        this.facultyRepository = facultyRepository;
        this.courseRepository = courseRepository;
        this.sectionRepository = sectionRepository;
        this.timetableRepository = timetableRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.attendanceLogRepository = attendanceLogRepository;
        this.examMaterialRepository = examMaterialRepository;
        this.studentAttendanceRepository = studentAttendanceRepository;
        this.submissionContentRepository = submissionContentRepository;
        this.calendarEventRepository = calendarEventRepository;
        this.reportRepository = reportRepository;
    }

    @GetMapping("/snapshot")
    public ResponseEntity<?> getSnapshot() {
        List<AssignmentSubmission> submissions = submissionRepository.findAll();
        for (AssignmentSubmission sub : submissions) {
            submissionContentRepository.findBySubmissionId(sub.getId())
                    .ifPresent(sc -> sub.setContent(sc.getContent()));
        }

        return ResponseEntity.ok(Map.ofEntries(
                Map.entry("departments", departmentRepository.findAll()),
                Map.entry("semesters", semesterRepository.findAll()),
                Map.entry("grades", gradeRepository.findAll()),
                Map.entry("faculty", facultyRepository.findAll()),
                Map.entry("courses", courseRepository.findAll()),
                Map.entry("sections", sectionRepository.findAll()),
                Map.entry("timetable", timetableRepository.findAll()),
                Map.entry("students", studentRepository.findAll()),
                Map.entry("courseEnrollments", enrollmentRepository.findAll()),
                Map.entry("assignments", assignmentRepository.findAll()),
                Map.entry("assignmentSubmissions", submissions),
                Map.entry("attendanceLogs", attendanceLogRepository.findAll()),
                Map.entry("examMaterials", examMaterialRepository.findAll()),
                Map.entry("studentAttendance", studentAttendanceRepository.findAll()),
                Map.entry("calendarEvents", calendarEventRepository.findAll()),
                Map.entry("reports", reportRepository.findAll())
        ));
    }
}
