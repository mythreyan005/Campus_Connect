package com.campusconnect.operations.service;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class StudentAttendanceService {

    private final StudentAttendanceRepository studentAttendanceRepository;
    private final StudentRepository studentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final SectionRepository sectionRepository;
    private final CourseRepository courseRepository;
    private final SemesterRepository semesterRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public StudentAttendanceService(
            StudentAttendanceRepository studentAttendanceRepository,
            StudentRepository studentRepository,
            CourseEnrollmentRepository enrollmentRepository,
            SectionRepository sectionRepository,
            CourseRepository courseRepository,
            SemesterRepository semesterRepository,
            AttendanceLogRepository attendanceLogRepository,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.studentAttendanceRepository = studentAttendanceRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.sectionRepository = sectionRepository;
        this.courseRepository = courseRepository;
        this.semesterRepository = semesterRepository;
        this.attendanceLogRepository = attendanceLogRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public StudentAttendance getOrCreateAttendance(String studentId) {
        Optional<StudentAttendance> existing = studentAttendanceRepository.findByStudentId(studentId);
        if (existing.isPresent()) {
            return existing.get();
        }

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
        List<CourseAttendance> courses = new ArrayList<>();

        for (CourseEnrollment enrollment : enrollments) {
            if (enrollment.getSectionId() != null) {
                Optional<Section> sec = sectionRepository.findById(enrollment.getSectionId());
                if (sec.isPresent() && sec.get().getCourseId() != null) {
                    Optional<Course> course = courseRepository.findById(sec.get().getCourseId());
                    if (course.isPresent()) {
                        // Count daily attendance logs to bootstrap initial values
                        List<AttendanceLog> logs = attendanceLogRepository.findByStudentIdAndSectionId(student.getId(), sec.get().getId());
                        long presentCount = logs.stream().filter(l -> "P".equalsIgnoreCase(l.getStatus())).count();
                        int held = logs.size();
                        int present = (int) presentCount;
                        double pct = held > 0 ? ((double) present / held) * 100.0 : 0.0;

                        courses.add(CourseAttendance.builder()
                                .courseId(course.get().getId())
                                .courseCode(course.get().getCourseCode())
                                .courseTitle(course.get().getTitle())
                                .held(held)
                                .present(present)
                                .percentage(pct)
                                .build());
                    }
                }
            }
        }

        StudentAttendance attendance = StudentAttendance.builder()
                .studentId(studentId)
                .semester(semesterName)
                .academicYear(academicYear)
                .createdAt(LocalDateTime.now())
                .lastUpdated(LocalDateTime.now())
                .updatedBy(getAuthenticatedUserEmail())
                .courses(courses)
                .build();

        return studentAttendanceRepository.save(attendance);
    }

    public StudentAttendance saveAttendance(StudentAttendance attendance) {
        if (attendance.getCourses() != null) {
            for (CourseAttendance course : attendance.getCourses()) {
                if (course.getHeld() == null || course.getHeld() < 0) {
                    course.setHeld(0);
                }
                if (course.getPresent() == null || course.getPresent() < 0) {
                    course.setPresent(0);
                }
                if (course.getPresent() > course.getHeld()) {
                    course.setPresent(course.getHeld());
                }
                course.setPercentage(course.getHeld() > 0 ? ((double) course.getPresent() / course.getHeld()) * 100.0 : 0.0);
                if (course.getCourseId() != null) {
                    courseRepository.findById(course.getCourseId()).ifPresent(c -> {
                        course.setCourseCode(c.getCourseCode());
                        course.setCourseTitle(c.getTitle());
                    });
                }
            }
        }
        if (attendance.getCreatedAt() == null) {
            attendance.setCreatedAt(LocalDateTime.now());
        }
        attendance.setUpdatedBy(getAuthenticatedUserEmail());
        attendance.setLastUpdated(LocalDateTime.now());
        StudentAttendance saved = studentAttendanceRepository.save(attendance);
        publishUpdate(saved.getStudentId());
        return saved;
    }

    public void recalculateAttendance(String studentId) {
        Student student = studentRepository.findByRegNo(studentId).orElse(null);
        if (student == null) return;

        StudentAttendance attendance = getOrCreateAttendance(studentId);
        List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());

        for (CourseAttendance course : attendance.getCourses()) {
            for (CourseEnrollment enrollment : enrollments) {
                if (enrollment.getSectionId() != null) {
                    Optional<Section> sec = sectionRepository.findById(enrollment.getSectionId());
                    if (sec.isPresent() && sec.get().getCourseId() != null && sec.get().getCourseId().equals(course.getCourseId())) {
                        List<AttendanceLog> logs = attendanceLogRepository.findByStudentIdAndSectionId(student.getId(), sec.get().getId());
                        if (!logs.isEmpty()) {
                            long presentCount = logs.stream().filter(l -> "P".equalsIgnoreCase(l.getStatus())).count();
                            course.setHeld(logs.size());
                            course.setPresent((int) presentCount);
                            course.setPercentage(((double) presentCount / logs.size()) * 100.0);
                        }
                    }
                }
            }
        }
        attendance.setUpdatedBy("system");
        attendance.setLastUpdated(LocalDateTime.now());
        studentAttendanceRepository.save(attendance);
        publishUpdate(studentId);
    }

    public void recalculateAttendance(String studentId, String courseCode) {
        Student student = studentRepository.findByRegNo(studentId).orElse(null);
        if (student == null) return;

        StudentAttendance attendance = getOrCreateAttendance(studentId);
        List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());

        for (CourseAttendance course : attendance.getCourses()) {
            if (course.getCourseCode().equalsIgnoreCase(courseCode)) {
                for (CourseEnrollment enrollment : enrollments) {
                    if (enrollment.getSectionId() != null) {
                        Optional<Section> sec = sectionRepository.findById(enrollment.getSectionId());
                        if (sec.isPresent() && sec.get().getCourseId() != null && sec.get().getCourseId().equals(course.getCourseId())) {
                            List<AttendanceLog> logs = attendanceLogRepository.findByStudentIdAndSectionId(student.getId(), sec.get().getId());
                            if (!logs.isEmpty()) {
                                long presentCount = logs.stream().filter(l -> "P".equalsIgnoreCase(l.getStatus())).count();
                                course.setHeld(logs.size());
                                course.setPresent((int) presentCount);
                                course.setPercentage(((double) presentCount / logs.size()) * 100.0);
                            }
                        }
                    }
                }
            }
        }
        attendance.setUpdatedBy("system");
        attendance.setLastUpdated(LocalDateTime.now());
        studentAttendanceRepository.save(attendance);
        publishUpdate(studentId);
    }

    public void deleteAttendance(String studentId) {
        studentAttendanceRepository.findByStudentId(studentId).ifPresent(attendance -> {
            studentAttendanceRepository.delete(attendance);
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
            // ignore
        }
        return "system";
    }

    private void publishUpdate(String studentId) {
        Map<String, String> payload = Map.of(
                "type", "ATTENDANCE_UPDATED",
                "studentId", studentId
        );
        messagingTemplate.convertAndSend("/topic/attendance/" + studentId, payload);
    }

    public StudentAttendanceDTO toDTO(StudentAttendance attendance) {
        if (attendance == null) return null;
        return StudentAttendanceDTO.builder()
                .studentId(attendance.getStudentId())
                .semester(attendance.getSemester())
                .academicYear(attendance.getAcademicYear())
                .createdAt(attendance.getCreatedAt())
                .lastUpdated(attendance.getLastUpdated())
                .updatedBy(attendance.getUpdatedBy())
                .courses(attendance.getCourses().stream().map(this::toCourseDTO).toList())
                .build();
    }

    private StudentAttendanceDTO.CourseAttendanceDTO toCourseDTO(CourseAttendance course) {
        return StudentAttendanceDTO.CourseAttendanceDTO.builder()
                .courseId(course.getCourseId())
                .courseCode(course.getCourseCode())
                .courseTitle(course.getCourseTitle())
                .held(course.getHeld())
                .present(course.getPresent())
                .percentage(course.getPercentage())
                .build();
    }
}
