package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import com.campusconnect.operations.service.StudentGradesService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/student/grades")
public class StudentGradesController {

    private final StudentGradesService studentGradesService;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final SectionRepository sectionRepository;
    private final CourseEnrollmentRepository enrollmentRepository;

    public StudentGradesController(
            StudentGradesService studentGradesService,
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            SectionRepository sectionRepository,
            CourseEnrollmentRepository enrollmentRepository
    ) {
        this.studentGradesService = studentGradesService;
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.sectionRepository = sectionRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    private boolean checkAccess(String studentId, boolean writeAccess) {
        String role = SecurityContextHolder.getContext().getAuthentication().getAuthorities().iterator().next().getAuthority();
        String regNo = (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
        String email = SecurityContextHolder.getContext().getAuthentication().getName();

        if ("ROLE_ADMIN".equals(role)) {
            return true;
        }

        if ("ROLE_STUDENT".equals(role)) {
            return !writeAccess && regNo != null && regNo.equalsIgnoreCase(studentId);
        }

        if ("ROLE_FACULTY".equals(role)) {
            // Find faculty
            Optional<Faculty> optFaculty = facultyRepository.findByEmployeeId(regNo);
            if (optFaculty.isEmpty()) {
                optFaculty = facultyRepository.findByEmailIgnoreCase(email);
            }
            if (optFaculty.isEmpty()) {
                return false;
            }
            Faculty faculty = optFaculty.get();

            // Find sections taught by faculty
            List<Section> sections = sectionRepository.findByFacultyId(faculty.getId());
            List<Long> sectionIds = sections.stream().map(Section::getId).toList();

            // Find student
            Optional<Student> optStudent = studentRepository.findByRegNo(studentId);
            if (optStudent.isEmpty()) {
                return false;
            }
            Student student = optStudent.get();

            // Check if student is enrolled in any section taught by faculty
            List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());
            return enrollments.stream().anyMatch(e -> sectionIds.contains(e.getSectionId()));
        }

        return false;
    }

    @GetMapping("/{studentId}")
    public ResponseEntity<?> getGrades(@PathVariable String studentId) {
        if (!checkAccess(studentId, false)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Access Denied: You are not authorized to view these grades."));
        }

        try {
            StudentGrades grades = studentGradesService.getOrCreateGrades(studentId);
            return ResponseEntity.ok(studentGradesService.toDTO(grades));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse(ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new MessageResponse("Error fetching grades."));
        }
    }

    @PostMapping
    public ResponseEntity<?> createGrades(@RequestBody StudentGradesDTO dto) {
        if (dto.getStudentId() == null || dto.getStudentId().isBlank()) {
            return ResponseEntity.badRequest().body(new MessageResponse("Student ID is required."));
        }

        if (!checkAccess(dto.getStudentId(), true)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Access Denied: You are not authorized to create grades for this student."));
        }

        try {
            List<CourseGrade> courses = new ArrayList<>();
            if (dto.getCourses() != null) {
                courses = dto.getCourses().stream().map(c -> CourseGrade.builder()
                        .courseId(c.getCourseId())
                        .courseCode(c.getCourseCode())
                        .courseTitle(c.getCourseTitle())
                        .internal1(c.getInternal1())
                        .internal2(c.getInternal2())
                        .endSemester(c.getEndSemester())
                        .build()).toList();
            }

            StudentGrades grades = StudentGrades.builder()
                    .studentId(dto.getStudentId())
                    .semester(dto.getSemester())
                    .academicYear(dto.getAcademicYear())
                    .courses(courses)
                    .build();

            StudentGrades saved = studentGradesService.saveGrades(grades);
            return ResponseEntity.status(HttpStatus.CREATED).body(studentGradesService.toDTO(saved));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(new MessageResponse(ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new MessageResponse("Error creating grades."));
        }
    }

    @PutMapping("/{studentId}")
    public ResponseEntity<?> updateGrades(@PathVariable String studentId, @RequestBody StudentGradesDTO dto) {
        if (!checkAccess(studentId, true)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Access Denied: You are not authorized to update grades for this student."));
        }

        try {
            StudentGrades grades = studentGradesService.getOrCreateGrades(studentId);

            if (dto.getCourses() != null) {
                List<CourseGrade> courses = dto.getCourses().stream().map(c -> CourseGrade.builder()
                        .courseId(c.getCourseId())
                        .courseCode(c.getCourseCode())
                        .courseTitle(c.getCourseTitle())
                        .internal1(c.getInternal1())
                        .internal2(c.getInternal2())
                        .endSemester(c.getEndSemester())
                        .build()).toList();
                grades.setCourses(courses);
            }
            if (dto.getSemester() != null) {
                grades.setSemester(dto.getSemester());
            }
            if (dto.getAcademicYear() != null) {
                grades.setAcademicYear(dto.getAcademicYear());
            }

            StudentGrades saved = studentGradesService.saveGrades(grades);
            return ResponseEntity.ok(studentGradesService.toDTO(saved));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(new MessageResponse(ex.getMessage()));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse(ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new MessageResponse("Error updating grades."));
        }
    }

    @DeleteMapping("/{studentId}")
    public ResponseEntity<?> deleteGrades(@PathVariable String studentId) {
        String role = SecurityContextHolder.getContext().getAuthentication().getAuthorities().iterator().next().getAuthority();
        if (!"ROLE_ADMIN".equals(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Access Denied: Only Admins can delete grade records."));
        }

        try {
            studentGradesService.deleteGrades(studentId);
            return ResponseEntity.ok(new MessageResponse("Grades deleted successfully."));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new MessageResponse("Error deleting grades."));
        }
    }

    public static class MessageResponse {
        private String message;

        public MessageResponse(String message) {
            this.message = message;
        }

        public String getMessage() {
            return message;
        }

        public void setMessage(String message) {
            this.message = message;
        }
    }
}
