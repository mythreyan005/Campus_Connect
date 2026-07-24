package com.campusconnect.operations.service;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class StudentGradesService {

    private final StudentGradesRepository studentGradesRepository;
    private final StudentRepository studentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final SectionRepository sectionRepository;
    private final CourseRepository courseRepository;
    private final SemesterRepository semesterRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final FacultyRepository facultyRepository;
    private final GradeRepository gradeRepository;

    public StudentGradesService(
            StudentGradesRepository studentGradesRepository,
            StudentRepository studentRepository,
            CourseEnrollmentRepository enrollmentRepository,
            SectionRepository sectionRepository,
            CourseRepository courseRepository,
            SemesterRepository semesterRepository,
            SimpMessagingTemplate messagingTemplate,
            FacultyRepository facultyRepository,
            GradeRepository gradeRepository
    ) {
        this.studentGradesRepository = studentGradesRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.sectionRepository = sectionRepository;
        this.courseRepository = courseRepository;
        this.semesterRepository = semesterRepository;
        this.messagingTemplate = messagingTemplate;
        this.facultyRepository = facultyRepository;
        this.gradeRepository = gradeRepository;
    }

    public StudentGrades getOrCreateGrades(String studentId) {
        Student student = studentRepository.findByRegNo(studentId)
                .orElseThrow(() -> new NoSuchElementException("Student not found with ID: " + studentId));

        String semesterName = "Semester VI";
        String academicYear = "2025-2026";
        if (student.getSemesterId() != null) {
            Optional<Semester> sem = semesterRepository.findById(student.getSemesterId());
            if (sem.isPresent()) {
                semesterName = "Semester " + sem.get().getTerm();
                academicYear = sem.get().getAcademicYear();
            }
        }

        List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());
        List<CourseGrade> courses = new ArrayList<>();

        for (CourseEnrollment enrollment : enrollments) {
            if (enrollment.getSectionId() != null) {
                Optional<Section> sec = sectionRepository.findById(enrollment.getSectionId());
                if (sec.isPresent() && sec.get().getCourseId() != null) {
                    Optional<Course> course = courseRepository.findById(sec.get().getCourseId());
                    if (course.isPresent()) {
                        Double i1 = enrollment.getCia1() != null ? enrollment.getCia1().doubleValue() : null;
                        Double i2 = enrollment.getCia2() != null ? enrollment.getCia2().doubleValue() : null;
                        Double es = enrollment.getEndTerm() != null ? enrollment.getEndTerm().doubleValue() : null;
                        Double total = calculateTotal(i1, i2, es);

                        courses.add(CourseGrade.builder()
                                .courseId(course.get().getId())
                                .courseCode(course.get().getCourseCode())
                                .courseTitle(course.get().getTitle())
                                .internal1(i1)
                                .internal2(i2)
                                .endSemester(es)
                                .totalAfterComputation(total)
                                .grade(resolveGradeLetter(total))
                                .build());
                    }
                }
            }
        }

        Optional<StudentGrades> existingOpt = studentGradesRepository.findByStudentId(studentId);
        StudentGrades grades;
        if (existingOpt.isPresent()) {
            grades = existingOpt.get();
            grades.setSemester(semesterName);
            grades.setAcademicYear(academicYear);
            grades.setCourses(courses);
            grades.setLastUpdated(LocalDateTime.now());
        } else {
            grades = StudentGrades.builder()
                    .studentId(studentId)
                    .semester(semesterName)
                    .academicYear(academicYear)
                    .createdAt(LocalDateTime.now())
                    .lastUpdated(LocalDateTime.now())
                    .updatedBy(getAuthenticatedUserEmail())
                    .courses(courses)
                    .build();
        }

        return studentGradesRepository.save(grades);
    }

    private String resolveGradeLetter(Double total) {
        if (total == null) return "F";
        int t = (int) Math.round(total);
        return gradeRepository.findAll().stream()
                .filter(g -> t >= Optional.ofNullable(g.getMinMarks()).orElse(0))
                .sorted((a, b) -> Integer.compare(
                        Optional.ofNullable(b.getMinMarks()).orElse(0),
                        Optional.ofNullable(a.getMinMarks()).orElse(0)
                ))
                .findFirst()
                .map(Grade::getLetter)
                .orElse("F");
    }

    public StudentGrades saveGrades(StudentGrades grades) {
        if (grades.getCourses() != null) {
            for (CourseGrade course : grades.getCourses()) {
                validateMarks(course.getInternal1());
                validateMarks(course.getInternal2());
                validateMarks(course.getEndSemester());
                course.setTotalAfterComputation(calculateTotal(
                        course.getInternal1(),
                        course.getInternal2(),
                        course.getEndSemester()
                ));
                course.setGrade(resolveGradeLetter(course.getTotalAfterComputation()));
                if (course.getCourseId() != null) {
                    courseRepository.findById(course.getCourseId()).ifPresent(c -> {
                        course.setCourseCode(c.getCourseCode());
                        course.setCourseTitle(c.getTitle());
                    });
                }
            }
        }
        if (grades.getCreatedAt() == null) {
            grades.setCreatedAt(LocalDateTime.now());
        }
        grades.setUpdatedBy(getAuthenticatedUserEmail());
        grades.setLastUpdated(LocalDateTime.now());
        StudentGrades saved = studentGradesRepository.save(grades);
        publishUpdate(saved.getStudentId());
        return saved;
    }

    public void deleteGrades(String studentId) {
        studentGradesRepository.findByStudentId(studentId).ifPresent(grades -> {
            studentGradesRepository.delete(grades);
            publishUpdate(studentId);
        });
    }

    private String getAuthenticatedUserEmail() {
        try {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getName() != null) {
                return auth.getName();
            }
        } catch (Exception ex) {
            // Context not fully set
        }
        return "system";
    }

    private void validateMarks(Double mark) {
        if (mark != null && (mark < 0 || mark > 100)) {
            throw new IllegalArgumentException("Marks must be between 0 and 100");
        }
    }

    private Double calculateTotal(Double i1, Double i2, Double es) {
        double term1 = (i1 != null ? i1 : 0.0) * 0.20;
        double term2 = (i2 != null ? i2 : 0.0) * 0.20;
        double term3 = (es != null ? es : 0.0) * 0.60;
        double total = term1 + term2 + term3;
        return Math.round(total * 100.0) / 100.0;
    }

    private void publishUpdate(String studentId) {
        Map<String, String> payload = Map.of(
                "type", "GRADE_UPDATED",
                "studentId", studentId
        );

        // Notify student topic
        messagingTemplate.convertAndSend("/topic/grades/" + studentId, payload);

        // Find student section and notify faculty teaching the sections
        try {
            studentRepository.findByRegNo(studentId).ifPresent(student -> {
                List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());
                Set<String> notifiedFaculty = new HashSet<>();
                for (CourseEnrollment e : enrollments) {
                    if (e.getSectionId() != null) {
                        sectionRepository.findById(e.getSectionId()).ifPresent(sec -> {
                            if (sec.getFacultyId() != null) {
                                facultyRepository.findById(sec.getFacultyId()).ifPresent(fac -> {
                                    if (fac.getEmployeeId() != null && notifiedFaculty.add(fac.getEmployeeId())) {
                                        messagingTemplate.convertAndSend("/topic/faculty/grades/" + fac.getEmployeeId(), payload);
                                    }
                                });
                            }
                        });
                    }
                }
            });
        } catch (Exception ex) {
            // Logging or swallowing exception to prevent API failure
        }
    }

    public StudentGradesDTO toDTO(StudentGrades grades) {
        if (grades == null) return null;
        return StudentGradesDTO.builder()
                .studentId(grades.getStudentId())
                .semester(grades.getSemester())
                .academicYear(grades.getAcademicYear())
                .createdAt(grades.getCreatedAt())
                .lastUpdated(grades.getLastUpdated())
                .updatedBy(grades.getUpdatedBy())
                .courses(grades.getCourses().stream().map(this::toCourseDTO).toList())
                .build();
    }

    private StudentGradesDTO.CourseGradeDTO toCourseDTO(CourseGrade course) {
        String currentTitle = course.getCourseTitle();
        String currentCode = course.getCourseCode();
        if (course.getCourseId() != null) {
            Optional<Course> c = courseRepository.findById(course.getCourseId());
            if (c.isPresent()) {
                currentTitle = c.get().getTitle();
                currentCode = c.get().getCourseCode();
            }
        }
        return StudentGradesDTO.CourseGradeDTO.builder()
                .courseId(course.getCourseId())
                .courseCode(currentCode)
                .courseTitle(currentTitle)
                .internal1(course.getInternal1())
                .internal2(course.getInternal2())
                .endSemester(course.getEndSemester())
                .totalAfterComputation(course.getTotalAfterComputation())
                .grade(course.getGrade())
                .build();
    }
}
