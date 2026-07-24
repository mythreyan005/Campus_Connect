package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.Notification;
import com.campusconnect.operations.repository.NotificationRepository;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/operations/public")
public class PublicController {

    private final NotificationRepository notificationRepository;

    public PublicController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @GetMapping("/calendar")
    public ResponseEntity<?> getCalendar() {
        return ResponseEntity.ok(List.of());
    }

    @GetMapping("/schema-flow")
    public ResponseEntity<?> getSchemaFlow() {
        return ResponseEntity.ok(Map.of(
                "storage", "MongoDB operations collections; Oracle is used only by auth-service login credentials",
                "collections", List.of(
                        "departments",
                        "semesters",
                        "grades",
                        "faculty",
                        "students",
                        "user_credentials",
                        "courses",
                        "sections",
                        "timetable",
                        "course_enrollments",
                        "assignments",
                        "assignment_submissions",
                        "attendance_logs",
                        "chat_messages",
                        "notifications",
                        "exam_materials"
                )
        ));
    }

    @PostMapping("/request-access")
    public ResponseEntity<?> requestAccess(@RequestBody AccessRequest request) {
        if (request.getFullName() == null || !request.getFullName().trim().matches("^[a-zA-Z\\s]+$")) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST).body(Map.of("message", "Full Name must contain letters and spaces only."));
        }
        if (request.getEmail() == null || !request.getEmail().trim().matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST).body(Map.of("message", "Please enter a valid university email address."));
        }
        if (request.getPhone() == null) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST).body(Map.of("message", "Phone number is required."));
        }
        String cleanPhone = request.getPhone().replaceAll("[^0-9]", "");
        if (!request.getPhone().trim().matches("^\\+?[0-9\\s\\-()]+$") || cleanPhone.length() < 10 || cleanPhone.length() > 15) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST).body(Map.of("message", "Please enter a valid phone number (10 to 15 digits)."));
        }

        String description = String.format(
            "Student %s (%s) requested account creation.\n" +
            "Department: %s\n" +
            "Semester: %s, Section: %s\n" +
            "University Email: %s\n" +
            "Contact Phone: %s\n" +
            "Local Address: %s",
            request.getFullName(),
            request.getRegNo(),
            request.getDepartment(),
            request.getSemester(),
            request.getSection(),
            request.getEmail(),
            request.getPhone(),
            request.getAddress()
        );

        Notification notification = Notification.builder()
                .recipientEmail("admin@demo.com")
                .senderEmail(request.getEmail())
                .senderName(request.getFullName())
                .title("New Access Request")
                .description(description)
                .type("access_request")
                .timestamp(LocalDateTime.now())
                .isRead(false)
                .build();

        notificationRepository.save(notification);

        return ResponseEntity.ok(Map.of("message", "Access request submitted successfully."));
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AccessRequest {
        private String fullName;
        private String regNo;
        private String department;
        private String semester;
        private String section;
        private String email;
        private String phone;
        private String address;
    }
}
