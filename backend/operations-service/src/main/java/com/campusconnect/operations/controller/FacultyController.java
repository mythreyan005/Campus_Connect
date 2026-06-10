package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import com.campusconnect.operations.service.UniversityProjectionService;
import com.campusconnect.operations.service.StudentAttendanceService;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/operations/faculty")
public class FacultyController {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final SectionRepository sectionRepository;
    private final FacultyRepository facultyRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final UniversityProjectionService projectionService;
    private final ExamMaterialRepository examMaterialRepository;
    private final StudentAttendanceService studentAttendanceService;
    private final SubmissionContentRepository submissionContentRepository;

    public FacultyController(
            StudentRepository studentRepository,
            CourseRepository courseRepository,
            SectionRepository sectionRepository,
            FacultyRepository facultyRepository,
            CourseEnrollmentRepository enrollmentRepository,
            AttendanceLogRepository attendanceLogRepository,
            AssignmentRepository assignmentRepository,
            AssignmentSubmissionRepository submissionRepository,
            UniversityProjectionService projectionService,
            ExamMaterialRepository examMaterialRepository,
            StudentAttendanceService studentAttendanceService,
            SubmissionContentRepository submissionContentRepository
    ) {
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.sectionRepository = sectionRepository;
        this.facultyRepository = facultyRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attendanceLogRepository = attendanceLogRepository;
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.projectionService = projectionService;
        this.examMaterialRepository = examMaterialRepository;
        this.studentAttendanceService = studentAttendanceService;
        this.submissionContentRepository = submissionContentRepository;
    }

    private String getAuthenticatedFacultyEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    @GetMapping("/roster")
    public ResponseEntity<?> getRoster(@RequestParam String courseCode, @RequestParam String section) {
        Optional<Course> optCourse = courseRepository.findByCourseCodeIgnoreCase(courseCode);
        if (optCourse.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Course not found."));
        }

        List<Long> sectionIds = sectionRepository.findByCourseId(optCourse.get().getId())
                .stream()
                .filter(s -> s.getSectionName() != null && s.getSectionName().equalsIgnoreCase(section))
                .map(Section::getId)
                .toList();

        List<StudentRosterResponse> roster = sectionIds.isEmpty()
                ? List.of()
                : enrollmentRepository.findBySectionIdIn(sectionIds).stream()
                        .map(enrollment -> studentRepository.findById(enrollment.getStudentId())
                                .map(student -> new StudentRosterResponse(
                                        student.getRegNo(),
                                        student.getName(),
                                        enrollment.getCia1(),
                                        enrollment.getCia2(),
                                        enrollment.getAssignment(),
                                        enrollment.getEndTerm()
                                ))
                                .orElse(null))
                        .filter(item -> item != null)
                        .toList();

        return ResponseEntity.ok(roster);
    }

    @PostMapping("/attendance")
    public ResponseEntity<?> markAttendance(@RequestBody AttendanceSubmissionRequest request) {
        LocalDate logDate;
        try {
            logDate = LocalDate.parse(request.getDate());
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Date must use yyyy-MM-dd format."));
        }

        Long facultyId = facultyRepository.findByEmailIgnoreCase(getAuthenticatedFacultyEmail())
                .map(Faculty::getId)
                .orElseGet(this::defaultFacultyId);

        for (AttendanceRosterItem item : request.getRoster()) {
            Optional<Student> optStudent = studentRepository.findByRegNo(item.getStudentRegNo());
            if (optStudent.isEmpty()) {
                continue;
            }
            Optional<CourseEnrollment> optEnrollment = findEnrollmentForCourse(optStudent.get().getId(), request.getCourseCode());
            if (optEnrollment.isEmpty()) {
                continue;
            }

            CourseEnrollment enrollment = optEnrollment.get();
            AttendanceLog log = attendanceLogRepository
                    .findByStudentIdAndSectionIdAndLogDateAndTimeSlot(
                            optStudent.get().getId(),
                            enrollment.getSectionId(),
                            logDate,
                            request.getTimeSlot()
                    )
                    .orElseGet(AttendanceLog::new);

            log.setStudentId(optStudent.get().getId());
            log.setSectionId(enrollment.getSectionId());
            log.setLogDate(logDate);
            log.setTimeSlot(request.getTimeSlot());
            log.setStatus(normalizeAttendanceStatus(item.getStatus()));
            log.setMarkedByFacultyId(facultyId);

            attendanceLogRepository.save(log);
            
            studentAttendanceService.recalculateAttendance(item.getStudentRegNo());
        }

        return ResponseEntity.ok(new MessageResponse("Attendance roster submitted successfully."));
    }

    @PostMapping("/marks")
    public ResponseEntity<?> updateMarks(@RequestBody MarksUpdateRequest request) {
        Optional<Student> optStudent = studentRepository.findByRegNo(request.getStudentRegNo());
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student not found."));
        }

        Optional<CourseEnrollment> optEnrollment = findEnrollmentForCourse(optStudent.get().getId(), request.getCourseCode());
        if (optEnrollment.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Enrollment not found."));
        }

        CourseEnrollment enrollment = optEnrollment.get();
        switch (request.getComponent().toLowerCase()) {
            case "cia1" -> enrollment.setCia1(clamp(request.getMarks(), 0, 15));
            case "cia2" -> enrollment.setCia2(clamp(request.getMarks(), 0, 15));
            case "assignment" -> enrollment.setAssignment(clamp(request.getMarks(), 0, 20));
            case "endterm", "end_term" -> enrollment.setEndTerm(clamp(request.getMarks(), 0, 50));
            default -> {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid assessment component."));
            }
        }

        int total = value(enrollment.getCia1()) + value(enrollment.getCia2())
                + value(enrollment.getAssignment()) + value(enrollment.getEndTerm());
        enrollment.setTotal(total);
        enrollment.setProgress(total);
        Grade grade = projectionService.resolveGrade(total);
        if (grade != null) {
            enrollment.setGradeId(grade.getId());
        }
        enrollmentRepository.save(enrollment);

        Student student = optStudent.get();
        BigDecimal nextCgpa = projectionService.calculateStudentCgpa(student.getId());
        student.setCgpa(nextCgpa);
        studentRepository.save(student);

        return ResponseEntity.ok(projectionService.toCourseEnrollment(enrollment));
    }

    @PostMapping("/assignments")
    public ResponseEntity<?> createAssignment(@RequestBody AssignmentCreateRequest request) {
        Optional<Course> optCourse = courseRepository.findByCourseCodeIgnoreCase(request.getCourseCode());
        if (optCourse.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Course not found."));
        }

        Optional<Section> optSection = sectionRepository.findByCourseIdAndSectionNameIgnoreCase(
                optCourse.get().getId(),
                request.getSection()
        ).stream().findFirst();
        if (optSection.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Section not found for course."));
        }

        Long facultyId = facultyRepository.findByEmailIgnoreCase(getAuthenticatedFacultyEmail())
                .map(Faculty::getId)
                .orElse(optSection.get().getFacultyId());

        Assignment assignment = Assignment.builder()
                .title(request.getTitle())
                .sectionId(optSection.get().getId())
                .dueDate(parseDueDate(request.getDueDate()))
                .createdByFacultyId(facultyId)
                .build();

        assignmentRepository.save(assignment);
        return ResponseEntity.ok(projectionService.toAssignment(assignment));
    }

    @GetMapping("/assignments/submissions")
    public ResponseEntity<?> getSubmissions(@RequestParam String assignmentId) {
        Long id = parseId(assignmentId);
        if (id == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid assignment id."));
        }
        List<AssignmentSubmission> submissions = submissionRepository.findByAssignmentId(id);
        for (AssignmentSubmission sub : submissions) {
            submissionContentRepository.findBySubmissionId(sub.getId())
                    .ifPresent(sc -> sub.setContent(sc.getContent()));
        }
        return ResponseEntity.ok(submissions);
    }

    @PostMapping("/assignments/grade")
    public ResponseEntity<?> gradeSubmission(@RequestBody GradeRequest request) {
        Long submissionId = parseId(request.getSubmissionId());
        if (submissionId == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid submission id."));
        }

        Optional<AssignmentSubmission> optSub = submissionRepository.findById(submissionId);
        if (optSub.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Submission record not found."));
        }

        AssignmentSubmission sub = optSub.get();
        sub.setStatus("Graded");
        sub.setMarks(clamp(request.getMarks(), 0, 100));
        sub.setFeedback(request.getFeedback());

        submissionRepository.save(sub);

        submissionContentRepository.findBySubmissionId(sub.getId())
                .ifPresent(sc -> sub.setContent(sc.getContent()));

        return ResponseEntity.ok(sub);
    }

    @GetMapping("/assignments")
    public ResponseEntity<?> getAssignments() {
        Optional<Faculty> optFaculty = facultyRepository.findByEmailIgnoreCase(getAuthenticatedFacultyEmail());
        if (optFaculty.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Faculty profile not found."));
        }
        
        List<Assignment> assignments = assignmentRepository.findByCreatedByFacultyId(optFaculty.get().getId());
        return ResponseEntity.ok(assignments.stream().map(projectionService::toAssignment).toList());
    }

    @GetMapping("/exam-materials")
    public ResponseEntity<?> getExamMaterials() {
        return ResponseEntity.ok(examMaterialRepository.findAll());
    }

    @PostMapping("/exam-materials")
    public ResponseEntity<?> createExamMaterial(@RequestBody ExamMaterialCreateRequest request) {
        ExamMaterial material = ExamMaterial.builder()
                .name(request.getName())
                .subject(request.getSubject())
                .size(request.getSize())
                .type(request.getType())
                .content(request.getContent())
                .build();
        examMaterialRepository.save(material);
        return ResponseEntity.ok(material);
    }

    @DeleteMapping("/exam-materials/{id}")
    public ResponseEntity<?> deleteExamMaterial(@PathVariable Long id) {
        if (examMaterialRepository.existsById(id)) {
            examMaterialRepository.deleteById(id);
            return ResponseEntity.ok(new MessageResponse("Exam material removed successfully."));
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Exam material not found."));
    }

    private Optional<CourseEnrollment> findEnrollmentForCourse(Long studentId, String courseCode) {
        Optional<Course> optCourse = courseRepository.findByCourseCodeIgnoreCase(courseCode);
        if (optCourse.isEmpty()) {
            return Optional.empty();
        }
        List<Long> courseSectionIds = sectionRepository.findByCourseId(optCourse.get().getId())
                .stream()
                .map(Section::getId)
                .toList();
        return enrollmentRepository.findByStudentId(studentId).stream()
                .filter(enrollment -> courseSectionIds.contains(enrollment.getSectionId()))
                .findFirst();
    }

    private LocalDateTime parseDueDate(String dueDate) {
        try {
            return LocalDate.parse(dueDate).atTime(23, 59, 59);
        } catch (Exception ex) {
            return LocalDateTime.now().plusDays(7).withHour(23).withMinute(59).withSecond(59);
        }
    }

    private String normalizeAttendanceStatus(String status) {
        String normalized = String.valueOf(status == null ? "A" : status).trim().toUpperCase();
        return switch (normalized) {
            case "P", "A", "L" -> normalized;
            default -> "A";
        };
    }

    private int clamp(int value, int min, int max) {
        return Math.max(min, Math.min(max, value));
    }

    private int value(Integer number) {
        return number == null ? 0 : number;
    }

    private Long defaultFacultyId() {
        return facultyRepository.findAll().stream().findFirst().map(Faculty::getId).orElse(null);
    }

    private Long parseId(String value) {
        try {
            return Long.parseLong(String.valueOf(value));
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class StudentRosterResponse {
        private String regNo;
        private String name;
        private Integer cia1;
        private Integer cia2;
        private Integer assignment;
        private Integer endTerm;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AttendanceSubmissionRequest {
        private String courseCode;
        private String date;
        private String timeSlot;
        private List<AttendanceRosterItem> roster;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AttendanceRosterItem {
        private String studentRegNo;
        private String status;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MarksUpdateRequest {
        private String studentRegNo;
        private String courseCode;
        private String component;
        private int marks;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AssignmentCreateRequest {
        private String title;
        private String courseCode;
        private String dueDate;
        private String section;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GradeRequest {
        private String submissionId;
        private int marks;
        private String feedback;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MessageResponse {
        private String message;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExamMaterialCreateRequest {
        private String name;
        private String subject;
        private Long size;
        private String type;
        private String content;
    }
}
