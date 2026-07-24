package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import com.campusconnect.operations.service.UniversityProjectionService;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/operations/student")
public class StudentController {

    private final StudentRepository studentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final UniversityProjectionService projectionService;
    private final ExamMaterialRepository examMaterialRepository;
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final GradeRepository gradeRepository;
    private final FacultyRepository facultyRepository;
    private final CourseRepository courseRepository;
    private final SectionRepository sectionRepository;
    private final StudentAttendanceRepository studentAttendanceRepository;
    private final SubmissionContentRepository submissionContentRepository;
    private final CalendarEventRepository calendarEventRepository;
    private final TimetableRepository timetableRepository;

    public StudentController(
            StudentRepository studentRepository,
            CourseEnrollmentRepository enrollmentRepository,
            AttendanceLogRepository attendanceLogRepository,
            AssignmentRepository assignmentRepository,
            AssignmentSubmissionRepository submissionRepository,
            UniversityProjectionService projectionService,
            ExamMaterialRepository examMaterialRepository,
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            GradeRepository gradeRepository,
            FacultyRepository facultyRepository,
            CourseRepository courseRepository,
            SectionRepository sectionRepository,
            StudentAttendanceRepository studentAttendanceRepository,
            SubmissionContentRepository submissionContentRepository,
            CalendarEventRepository calendarEventRepository,
            TimetableRepository timetableRepository
    ) {
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attendanceLogRepository = attendanceLogRepository;
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.projectionService = projectionService;
        this.examMaterialRepository = examMaterialRepository;
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.gradeRepository = gradeRepository;
        this.facultyRepository = facultyRepository;
        this.courseRepository = courseRepository;
        this.sectionRepository = sectionRepository;
        this.studentAttendanceRepository = studentAttendanceRepository;
        this.submissionContentRepository = submissionContentRepository;
        this.calendarEventRepository = calendarEventRepository;
        this.timetableRepository = timetableRepository;
    }

    private String getAuthenticatedRegNo() {
        Object details = SecurityContextHolder.getContext().getAuthentication().getDetails();
        return details instanceof String value ? value : "";
    }

    private Optional<Student> findAuthenticatedStudent() {
        String regNo = getAuthenticatedRegNo();
        if (regNo != null && !regNo.isBlank()) {
            Optional<Student> byRegNo = studentRepository.findByRegNo(regNo);
            if (byRegNo.isPresent()) {
                return byRegNo;
            }
        }

        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        if (email != null && !email.isBlank()) {
            return studentRepository.findByEmailIgnoreCase(email);
        }

        return Optional.empty();
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile() {
        Optional<Student> optStudent = findAuthenticatedStudent();
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student profile not found."));
        }
        return ResponseEntity.ok(projectionService.toStudentProfile(optStudent.get()));
    }

    @GetMapping("/snapshot")
    public ResponseEntity<?> getStudentSnapshot() {
        Optional<Student> optStudent = findAuthenticatedStudent();
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student profile not found."));
        }

        Student student = optStudent.get();
        List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());
        List<Long> sectionIds = enrollments.stream()
                .map(CourseEnrollment::getSectionId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        List<Section> sections = sectionIds.isEmpty() ? List.of() : sectionRepository.findAllById(sectionIds);
        List<Long> courseIds = sections.stream()
                .map(Section::getCourseId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        List<Course> courses = courseIds.isEmpty() ? List.of() : courseRepository.findAllById(courseIds);
        List<Assignment> assignments = sectionIds.isEmpty() ? List.of() : assignmentRepository.findBySectionIdIn(sectionIds);
        Set<Long> assignmentIds = assignments.stream()
                .map(Assignment::getId)
                .filter(Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());
        List<AssignmentSubmission> submissions = submissionRepository.findByStudentId(student.getId())
                .stream()
                .filter(submission -> assignmentIds.contains(submission.getAssignmentId()))
                .toList();
        for (AssignmentSubmission sub : submissions) {
            submissionContentRepository.findBySubmissionId(sub.getId())
                    .ifPresent(sc -> sub.setContent(sc.getContent()));
        }
        List<AttendanceLog> attendanceLogs = attendanceLogRepository.findByStudentId(student.getId());

        Set<Long> facultyIds = Stream.concat(
                        sections.stream().map(Section::getFacultyId),
                        assignments.stream().map(Assignment::getCreatedByFacultyId)
                )
                .filter(Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());
        List<Faculty> faculty = facultyIds.isEmpty() ? List.of() : facultyRepository.findAllById(facultyIds);

        List<Grade> grades = gradeRepository.findAll();

        List<Department> departments = student.getDepartmentId() == null
                ? List.of()
                : departmentRepository.findById(student.getDepartmentId()).stream().toList();
        List<Semester> semesters = student.getSemesterId() == null
                ? List.of()
                : semesterRepository.findById(student.getSemesterId()).stream().toList();

        Optional<StudentAttendance> attendance = studentAttendanceRepository.findByStudentId(student.getRegNo());
        List<StudentAttendance> attList = attendance.isPresent() ? List.of(attendance.get()) : List.of();

        List<Timetable> studentTimetable = sectionIds.isEmpty()
                ? List.of()
                : timetableRepository.findBySectionIdIn(sectionIds);

        return ResponseEntity.ok(Map.ofEntries(
                Map.entry("departments", departments),
                Map.entry("semesters", semesters),
                Map.entry("grades", grades),
                Map.entry("faculty", faculty),
                Map.entry("courses", courses),
                Map.entry("sections", sections),
                Map.entry("timetable", studentTimetable),
                Map.entry("students", List.of(student)),
                Map.entry("courseEnrollments", enrollments),
                Map.entry("assignments", assignments),
                Map.entry("assignmentSubmissions", submissions),
                Map.entry("attendanceLogs", attendanceLogs),
                Map.entry("examMaterials", visibleExamMaterialsFor(courses)),
                Map.entry("studentAttendance", attList),
                Map.entry("calendarEvents", calendarEventRepository.findAll())
        ));
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody ProfileUpdateRequest request) {
        Optional<Student> optStudent = findAuthenticatedStudent();
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student profile not found."));
        }

        Student student = optStudent.get();
        if (request.getPhone() != null) {
            student.setPhone(request.getPhone());
        }
        if (request.getAddress() != null) {
            student.setAddress(request.getAddress());
        }
        if (request.getProfilePhoto() != null) {
            student.setProfilePhoto(request.getProfilePhoto().isEmpty() ? null : request.getProfilePhoto());
        }
        studentRepository.save(student);

        return ResponseEntity.ok(projectionService.toStudentProfile(student));
    }

    @GetMapping("/courses")
    public ResponseEntity<?> getCourses() {
        Optional<Student> optStudent = findAuthenticatedStudent();
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student profile not found."));
        }

        List<UniversityProjectionService.CourseEnrollmentResponse> enrollments = enrollmentRepository
                .findByStudentId(optStudent.get().getId())
                .stream()
                .map(projectionService::toCourseEnrollment)
                .toList();
        return ResponseEntity.ok(enrollments);
    }

    @GetMapping("/attendance")
    public ResponseEntity<?> getAttendance() {
        Optional<Student> optStudent = findAuthenticatedStudent();
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student profile not found."));
        }

        List<AttendanceLog> logs = attendanceLogRepository.findByStudentId(optStudent.get().getId());
        int totalHeld = logs.size();
        long totalPresent = logs.stream().filter(l -> "P".equalsIgnoreCase(l.getStatus())).count();
        int overallPercentage = totalHeld > 0 ? (int) Math.round(((double) totalPresent / totalHeld) * 100) : 0;

        Map<String, Object> response = new HashMap<>();
        response.put("overallPercentage", overallPercentage);
        response.put("totalHeld", totalHeld);
        response.put("totalPresent", totalPresent);
        response.put("logs", logs.stream().map(projectionService::toAttendanceLog).toList());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/assignments")
    public ResponseEntity<?> getAssignments() {
        Optional<Student> optStudent = findAuthenticatedStudent();
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student not found."));
        }

        Student student = optStudent.get();
        List<Long> sectionIds = enrollmentRepository.findByStudentId(student.getId())
                .stream()
                .map(CourseEnrollment::getSectionId)
                .distinct()
                .toList();

        List<Assignment> activeAssignments = sectionIds.isEmpty()
                ? List.of()
                : assignmentRepository.findBySectionIdIn(sectionIds);

        return ResponseEntity.ok(activeAssignments.stream()
                .map(assignment -> {
                    Optional<AssignmentSubmission> subOpt = submissionRepository.findByAssignmentIdAndStudentId(assignment.getId(), student.getId());
                    subOpt.ifPresent(sub -> {
                        submissionContentRepository.findBySubmissionId(sub.getId())
                                .ifPresent(sc -> sub.setContent(sc.getContent()));
                    });
                    return projectionService.toAssignmentWithSubmission(assignment, subOpt);
                })
                .toList());
    }

    @PostMapping("/assignments/submit")
    public ResponseEntity<?> submitAssignment(@RequestBody SubmissionRequest request) {
        Optional<Student> optStudent = findAuthenticatedStudent();
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student profile not found."));
        }

        Long assignmentId = parseId(request.getAssignmentId());
        if (assignmentId == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid assignment id."));
        }

        Optional<Assignment> optAssignment = assignmentRepository.findById(assignmentId);
        if (optAssignment.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Assignment not found."));
        }

        Student student = optStudent.get();
        Assignment assignment = optAssignment.get();
        boolean enrolledInAssignmentSection = enrollmentRepository.findByStudentId(student.getId())
                .stream()
                .anyMatch(enrollment -> Objects.equals(enrollment.getSectionId(), assignment.getSectionId()));
        if (!enrolledInAssignmentSection) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("You are not enrolled in the section for this assignment."));
        }

        AssignmentSubmission submission = submissionRepository
                .findByAssignmentIdAndStudentId(assignmentId, student.getId())
                .orElseGet(AssignmentSubmission::new);

        LocalDateTime submittedAt = LocalDateTime.now();
        submission.setAssignmentId(assignmentId);
        submission.setStudentId(student.getId());
        submission.setFileName(request.getFileName());
        submission.setContent(request.getContent());
        submission.setSubmittedAt(submittedAt);
        submission.setStatus(isLate(assignment, submittedAt) ? "Late" : "Submitted");
        submission.setMarks(null);
        submission.setFeedback(null);

        final AssignmentSubmission savedSubmission = submissionRepository.save(submission);

        SubmissionContent submissionContent = submissionContentRepository
                .findBySubmissionId(savedSubmission.getId())
                .orElseGet(() -> SubmissionContent.builder().submissionId(savedSubmission.getId()).build());
        submissionContent.setContent(request.getContent());
        submissionContentRepository.save(submissionContent);

        return ResponseEntity.ok(projectionService.toAssignmentWithSubmission(assignment, Optional.of(savedSubmission)));
    }

    @DeleteMapping("/assignments/submit/{assignmentId}")
    public ResponseEntity<?> deleteAssignmentSubmission(@PathVariable String assignmentId) {
        Optional<Student> optStudent = findAuthenticatedStudent();
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student profile not found."));
        }

        Long parsedAssignmentId = parseId(assignmentId);
        if (parsedAssignmentId == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid assignment id."));
        }

        Student student = optStudent.get();
        Optional<AssignmentSubmission> optSubmission = submissionRepository.findByAssignmentIdAndStudentId(parsedAssignmentId, student.getId());
        if (optSubmission.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Submission not found."));
        }

        AssignmentSubmission submission = optSubmission.get();

        submissionContentRepository.deleteBySubmissionId(submission.getId());
        submissionRepository.delete(submission);

        return ResponseEntity.ok(new MessageResponse("Submission deleted successfully."));
    }

    @GetMapping("/exam-materials")
    public ResponseEntity<?> getExamMaterials() {
        Optional<Student> optStudent = findAuthenticatedStudent();
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student profile not found."));
        }

        List<Long> sectionIds = enrollmentRepository.findByStudentId(optStudent.get().getId())
                .stream()
                .map(CourseEnrollment::getSectionId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        List<Section> sections = sectionIds.isEmpty() ? List.of() : sectionRepository.findAllById(sectionIds);
        List<Long> courseIds = sections.stream()
                .map(Section::getCourseId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        List<Course> courses = courseIds.isEmpty() ? List.of() : courseRepository.findAllById(courseIds);

        return ResponseEntity.ok(visibleExamMaterialsFor(courses));
    }

    private List<ExamMaterial> visibleExamMaterialsFor(List<Course> courses) {
        Set<String> enrolledSubjectKeys = courses.stream()
                .flatMap(course -> Stream.of(course.getCourseCode(), course.getTitle()))
                .map(this::normalizeKey)
                .filter(value -> !value.isBlank())
                .collect(java.util.stream.Collectors.toSet());

        if (enrolledSubjectKeys.isEmpty()) {
            return List.of();
        }

        return examMaterialRepository.findAll().stream()
                .filter(material -> {
                    String subject = normalizeKey(material.getSubject());
                    if (subject.isBlank()) {
                        return false;
                    }
                    return enrolledSubjectKeys.stream().anyMatch(enrolled ->
                            enrolled.equals(subject) || enrolled.contains(subject) || subject.contains(enrolled)
                    );
                })
                .toList();
    }

    private String normalizeKey(String value) {
        return String.valueOf(value == null ? "" : value)
                .trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private boolean isLate(Assignment assignment, LocalDateTime submittedAt) {
        return assignment.getDueDate() != null && submittedAt.isAfter(assignment.getDueDate());
    }

    private Long parseId(String value) {
        try {
            return Long.parseLong(String.valueOf(value));
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProfileUpdateRequest {
        private String phone;
        private String address;
        private String profilePhoto;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubmissionRequest {
        private String assignmentId;
        private String fileName;
        private String content;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MessageResponse {
        private String message;
    }
}
