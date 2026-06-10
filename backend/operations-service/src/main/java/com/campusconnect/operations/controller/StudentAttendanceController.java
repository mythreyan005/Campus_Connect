package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import com.campusconnect.operations.service.StudentAttendanceService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/operations/student/attendance")
public class StudentAttendanceController {

    private final StudentAttendanceService studentAttendanceService;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final SectionRepository sectionRepository;
    private final CourseEnrollmentRepository enrollmentRepository;

    public StudentAttendanceController(
            StudentAttendanceService studentAttendanceService,
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            SectionRepository sectionRepository,
            CourseEnrollmentRepository enrollmentRepository
    ) {
        this.studentAttendanceService = studentAttendanceService;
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
            Optional<Faculty> optFaculty = facultyRepository.findByEmployeeId(regNo);
            if (optFaculty.isEmpty()) {
                optFaculty = facultyRepository.findByEmailIgnoreCase(email);
            }
            if (optFaculty.isEmpty()) {
                return false;
            }
            Faculty faculty = optFaculty.get();

            List<Section> sections = sectionRepository.findByFacultyId(faculty.getId());
            List<Long> sectionIds = sections.stream().map(Section::getId).toList();

            Optional<Student> optStudent = studentRepository.findByRegNo(studentId);
            if (optStudent.isEmpty()) {
                return false;
            }
            Student student = optStudent.get();

            List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());
            return enrollments.stream().anyMatch(e -> sectionIds.contains(e.getSectionId()));
        }

        return false;
    }

    @GetMapping("/{studentId}")
    public ResponseEntity<?> getAttendance(@PathVariable String studentId) {
        if (!checkAccess(studentId, false)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Access Denied: You are not authorized to view this attendance."));
        }

        try {
            StudentAttendance attendance = studentAttendanceService.getOrCreateAttendance(studentId);
            return ResponseEntity.ok(studentAttendanceService.toDTO(attendance));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse(ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new MessageResponse("Error fetching attendance."));
        }
    }

    @PutMapping("/{studentId}")
    public ResponseEntity<?> updateAttendance(@PathVariable String studentId, @RequestBody StudentAttendanceDTO dto) {
        if (!checkAccess(studentId, true)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new MessageResponse("Access Denied: You are not authorized to update attendance for this student."));
        }

        try {
            StudentAttendance attendance = studentAttendanceService.getOrCreateAttendance(studentId);

            if (dto.getCourses() != null) {
                List<CourseAttendance> courses = dto.getCourses().stream().map(c -> CourseAttendance.builder()
                        .courseId(c.getCourseId())
                        .courseCode(c.getCourseCode())
                        .courseTitle(c.getCourseTitle())
                        .held(c.getHeld())
                        .present(c.getPresent())
                        .build()).toList();
                attendance.setCourses(courses);
            }
            if (dto.getSemester() != null) {
                attendance.setSemester(dto.getSemester());
            }
            if (dto.getAcademicYear() != null) {
                attendance.setAcademicYear(dto.getAcademicYear());
            }

            StudentAttendance saved = studentAttendanceService.saveAttendance(attendance);
            return ResponseEntity.ok(studentAttendanceService.toDTO(saved));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(new MessageResponse(ex.getMessage()));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse(ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new MessageResponse("Error updating attendance."));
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
