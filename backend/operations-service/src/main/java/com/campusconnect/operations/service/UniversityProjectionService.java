package com.campusconnect.operations.service;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

@Service
public class UniversityProjectionService {
    private static final DateTimeFormatter DISPLAY_TIMESTAMP = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final SectionRepository sectionRepository;
    private final CourseRepository courseRepository;
    private final FacultyRepository facultyRepository;
    private final GradeRepository gradeRepository;
    private final StudentRepository studentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;

    public UniversityProjectionService(
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            SectionRepository sectionRepository,
            CourseRepository courseRepository,
            FacultyRepository facultyRepository,
            GradeRepository gradeRepository,
            StudentRepository studentRepository,
            CourseEnrollmentRepository enrollmentRepository
    ) {
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.sectionRepository = sectionRepository;
        this.courseRepository = courseRepository;
        this.facultyRepository = facultyRepository;
        this.gradeRepository = gradeRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    public StudentProfileResponse toStudentProfile(Student student) {
        Department department = student.getDepartmentId() == null
                ? null
                : departmentRepository.findById(student.getDepartmentId()).orElse(null);
        Semester semester = student.getSemesterId() == null
                ? null
                : semesterRepository.findById(student.getSemesterId()).orElse(null);
        Section section = student.getSectionId() == null
                ? null
                : sectionRepository.findById(student.getSectionId()).orElse(null);

        return new StudentProfileResponse(
                student.getId(),
                student.getRegNo(),
                student.getName(),
                student.getEmail(),
                student.getPhone(),
                student.getAddress(),
                department != null ? department.getName() : "",
                semester != null ? semester.getTerm() : "",
                section != null ? section.getSectionName() : "",
                student.getCgpa(),
                student.getDepartmentId(),
                student.getSemesterId(),
                student.getSectionId(),
                student.getProfilePhoto(),
                student.getCreatedAt(),
                student.getUpdatedAt()
        );
    }

    public CourseEnrollmentResponse toCourseEnrollment(CourseEnrollment enrollment) {
        Student student = enrollment.getStudentId() == null
                ? null
                : studentRepository.findById(enrollment.getStudentId()).orElse(null);
        Section section = enrollment.getSectionId() == null
                ? null
                : sectionRepository.findById(enrollment.getSectionId()).orElse(null);
        Course course = section == null || section.getCourseId() == null
                ? null
                : courseRepository.findById(section.getCourseId()).orElse(null);
        Grade grade = enrollment.getGradeId() == null
                ? null
                : gradeRepository.findById(enrollment.getGradeId()).orElse(null);

        return new CourseEnrollmentResponse(
                enrollment.getId(),
                student != null ? student.getRegNo() : "",
                enrollment.getStudentId(),
                enrollment.getSectionId(),
                course != null ? course.getCourseCode() : "",
                course != null ? course.getTitle() : "",
                course != null ? course.getCredits() : 0,
                enrollment.getCia1(),
                enrollment.getCia2(),
                enrollment.getAssignment(),
                enrollment.getEndTerm(),
                enrollment.getTotal(),
                grade != null ? grade.getLetter() : "F",
                grade != null ? grade.getGradePoint() : BigDecimal.ZERO.setScale(2),
                enrollment.getGradeId(),
                enrollment.getProgress(),
                enrollment.getEnrolledAt()
        );
    }

    public AttendanceLogResponse toAttendanceLog(AttendanceLog log) {
        Student student = log.getStudentId() == null
                ? null
                : studentRepository.findById(log.getStudentId()).orElse(null);
        Section section = log.getSectionId() == null
                ? null
                : sectionRepository.findById(log.getSectionId()).orElse(null);
        Course course = section == null || section.getCourseId() == null
                ? null
                : courseRepository.findById(section.getCourseId()).orElse(null);
        Faculty faculty = log.getMarkedByFacultyId() == null
                ? null
                : facultyRepository.findById(log.getMarkedByFacultyId()).orElse(null);

        return new AttendanceLogResponse(
                log.getId(),
                student != null ? student.getRegNo() : "",
                log.getStudentId(),
                log.getSectionId(),
                course != null ? course.getCourseCode() : "",
                log.getLogDate() != null ? log.getLogDate().toString() : "",
                log.getTimeSlot(),
                log.getStatus(),
                faculty != null ? faculty.getEmail() : "",
                log.getMarkedByFacultyId()
        );
    }

    public AssignmentResponse toAssignment(Assignment assignment) {
        Section section = assignment.getSectionId() == null
                ? null
                : sectionRepository.findById(assignment.getSectionId()).orElse(null);
        Course course = section == null || section.getCourseId() == null
                ? null
                : courseRepository.findById(section.getCourseId()).orElse(null);
        Faculty faculty = assignment.getCreatedByFacultyId() == null
                ? null
                : facultyRepository.findById(assignment.getCreatedByFacultyId()).orElse(null);

        return new AssignmentResponse(
                assignment.getId(),
                assignment.getTitle(),
                assignment.getSectionId(),
                course != null ? course.getCourseCode() : "",
                assignment.getDueDate() != null ? assignment.getDueDate().toLocalDate().toString() : "",
                section != null ? section.getSectionName() : "",
                faculty != null ? faculty.getEmail() : "",
                assignment.getCreatedByFacultyId(),
                assignment.getCreatedAt(),
                assignment.getUpdatedAt(),
                assignment.getQuestionFileName(),
                assignment.getQuestionContent()
        );
    }

    public AssignmentWithSubmissionResponse toAssignmentWithSubmission(
            Assignment assignment,
            Optional<AssignmentSubmission> submission
    ) {
        AssignmentResponse base = toAssignment(assignment);
        if (submission.isEmpty()) {
            return new AssignmentWithSubmissionResponse(
                    base.id(), base.title(), base.sectionId(), base.courseCode(), base.dueDate(), base.section(),
                    base.createdBy(), base.createdByFacultyId(), null, "Pending", null, null, null, null, null,
                    base.questionFileName(), base.questionContent()
            );
        }

        AssignmentSubmission sub = submission.get();
        return new AssignmentWithSubmissionResponse(
                base.id(),
                base.title(),
                base.sectionId(),
                base.courseCode(),
                base.dueDate(),
                base.section(),
                base.createdBy(),
                base.createdByFacultyId(),
                sub.getId(),
                sub.getStatus(),
                sub.getFileName(),
                sub.getSubmittedAt() != null ? sub.getSubmittedAt().format(DISPLAY_TIMESTAMP) : null,
                sub.getMarks(),
                sub.getFeedback(),
                sub.getContent(),
                base.questionFileName(),
                base.questionContent()
        );
    }

    public Grade resolveGrade(int total) {
        return gradeRepository.findAll().stream()
                .filter(g -> total >= Optional.ofNullable(g.getMinMarks()).orElse(0))
                .sorted((a, b) -> Integer.compare(
                        Optional.ofNullable(b.getMinMarks()).orElse(0),
                        Optional.ofNullable(a.getMinMarks()).orElse(0)
                ))
                .findFirst()
                .orElseGet(() -> gradeRepository.findByLetterIgnoreCase("F").orElse(null));
    }

    public BigDecimal calculateStudentCgpa(Long studentId) {
        List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentId(studentId);
        BigDecimal totalPoints = BigDecimal.ZERO;
        int totalCredits = 0;

        for (CourseEnrollment enrollment : enrollments) {
            Section section = enrollment.getSectionId() == null
                    ? null
                    : sectionRepository.findById(enrollment.getSectionId()).orElse(null);
            Course course = section == null || section.getCourseId() == null
                    ? null
                    : courseRepository.findById(section.getCourseId()).orElse(null);
            Grade grade = enrollment.getGradeId() == null
                    ? null
                    : gradeRepository.findById(enrollment.getGradeId()).orElse(null);
            if (course == null || grade == null || course.getCredits() == null) {
                continue;
            }
            totalCredits += course.getCredits();
            totalPoints = totalPoints.add(grade.getGradePoint().multiply(BigDecimal.valueOf(course.getCredits())));
        }

        if (totalCredits == 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return totalPoints.divide(BigDecimal.valueOf(totalCredits), 2, RoundingMode.HALF_UP);
    }

    public record StudentProfileResponse(
            Long id,
            String regNo,
            String name,
            String email,
            String phone,
            String address,
            String department,
            String semester,
            String section,
            BigDecimal cgpa,
            Long departmentId,
            Long semesterId,
            Long sectionId,
            String profilePhoto,
            java.time.LocalDateTime createdAt,
            java.time.LocalDateTime updatedAt
    ) {
    }

    public record CourseEnrollmentResponse(
            Long id,
            String studentRegNo,
            Long studentId,
            Long sectionId,
            String courseCode,
            String courseTitle,
            Integer credits,
            Integer cia1,
            Integer cia2,
            Integer assignment,
            Integer endTerm,
            Integer total,
            String grade,
            BigDecimal gradePoint,
            Long gradeId,
            Integer progress,
            java.time.LocalDateTime enrolledAt
    ) {
    }

    public record AttendanceLogResponse(
            Long id,
            String studentRegNo,
            Long studentId,
            Long sectionId,
            String courseCode,
            String date,
            String timeSlot,
            String status,
            String markedBy,
            Long markedByFacultyId
    ) {
    }

    public record AssignmentResponse(
            Long id,
            String title,
            Long sectionId,
            String courseCode,
            String dueDate,
            String section,
            String createdBy,
            Long createdByFacultyId,
            java.time.LocalDateTime createdAt,
            java.time.LocalDateTime updatedAt,
            String questionFileName,
            String questionContent
    ) {
    }

    public record AssignmentWithSubmissionResponse(
            Long id,
            String title,
            Long sectionId,
            String courseCode,
            String dueDate,
            String section,
            String createdBy,
            Long createdByFacultyId,
            Long submissionId,
            String status,
            String fileName,
            String submittedAt,
            Integer marks,
            String feedback,
            String content,
            String questionFileName,
            String questionContent
    ) {
    }
}
