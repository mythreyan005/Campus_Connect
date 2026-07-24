package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/operations")
public class CommunicationController {

    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final SectionRepository sectionRepository;
    private final CourseRepository courseRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final NotificationRepository notificationRepository;

    public CommunicationController(
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            CourseEnrollmentRepository enrollmentRepository,
            SectionRepository sectionRepository,
            CourseRepository courseRepository,
            ChatMessageRepository chatMessageRepository,
            NotificationRepository notificationRepository
    ) {
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.sectionRepository = sectionRepository;
        this.courseRepository = courseRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.notificationRepository = notificationRepository;
    }

    private String getAuthenticatedUserEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private String getAuthenticatedRegNo() {
        return (String) SecurityContextHolder.getContext().getAuthentication().getDetails();
    }

    // ==========================================
    // STUDENT ENDPOINTS
    // ==========================================

    @GetMapping("/student/chat/contacts")
    public ResponseEntity<?> getStudentContacts() {
        List<Faculty> facultyList = facultyRepository.findAll();
        List<Map<String, Object>> response = new ArrayList<>();
        for (int i = 0; i < facultyList.size(); i++) {
            Faculty f = facultyList.get(i);
            Map<String, Object> map = new HashMap<>();
            map.put("name", f.getName());
            map.put("email", f.getEmail());
            map.put("employeeId", f.getEmployeeId());
            map.put("designation", f.getDesignation());
            response.add(map);
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/student/chat/history")
    public ResponseEntity<?> getStudentChatHistory(@RequestParam String facultyEmail) {
        String studentEmail = getAuthenticatedUserEmail();
        List<ChatMessage> conversation = chatMessageRepository.findConversation(studentEmail, facultyEmail);
        
        // Mark received messages as read
        List<ChatMessage> unreadReceived = conversation.stream()
                .filter(m -> m.getRecipientEmail().equalsIgnoreCase(studentEmail) && !m.isRead())
                .collect(Collectors.toList());
        if (!unreadReceived.isEmpty()) {
            unreadReceived.forEach(m -> m.setRead(true));
            chatMessageRepository.saveAll(unreadReceived);
        }

        return ResponseEntity.ok(conversation);
    }

    @PostMapping("/student/chat/send")
    public ResponseEntity<?> sendStudentMessage(@RequestBody ChatSendRequest request) {
        if (request.getContent() == null || request.getContent().trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Message content cannot be empty."));
        }
        String content = request.getContent().trim();
        if (content.length() > 1000) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Message cannot exceed 1000 characters."));
        }

        String studentEmail = getAuthenticatedUserEmail();
        Optional<Student> optStudent = studentRepository.findByRegNo(getAuthenticatedRegNo());
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student profile not found."));
        }
        
        // Verify faculty member exists
        Optional<Faculty> optFaculty = facultyRepository.findByEmailIgnoreCase(request.getRecipientEmail());
        if (optFaculty.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid recipient email."));
        }

        ChatMessage message = ChatMessage.builder()
                .senderEmail(studentEmail)
                .senderRole("student")
                .senderName(optStudent.get().getName() + " (" + optStudent.get().getRegNo() + ")")
                .recipientEmail(request.getRecipientEmail())
                .content(content)
                .timestamp(LocalDateTime.now())
                .isRead(false)
                .build();

        chatMessageRepository.save(message);

        notificationRepository.save(Notification.builder()
                .recipientEmail(request.getRecipientEmail())
                .senderEmail(studentEmail)
                .senderName(optStudent.get().getName())
                .title("New Message")
                .description(content)
                .type("chat")
                .timestamp(LocalDateTime.now())
                .isRead(false)
                .build());

        return ResponseEntity.ok(message);
    }

    @GetMapping("/student/notifications")
    public ResponseEntity<?> getStudentNotifications() {
        String studentEmail = getAuthenticatedUserEmail();
        List<Notification> list = notificationRepository.findByRecipientEmailOrderByTimestampDesc(studentEmail);
        return ResponseEntity.ok(list);
    }

    @PostMapping("/student/notifications/read")
    public ResponseEntity<?> markStudentNotificationsRead(@RequestBody NotificationReadRequest request) {
        String studentEmail = getAuthenticatedUserEmail();
        List<Notification> notifications = notificationRepository.findByRecipientEmailOrderByTimestampDesc(studentEmail);
        
        if (request.getNotificationId() != null) {
            notifications.stream()
                    .filter(n -> n.getId().equals(request.getNotificationId()))
                    .findFirst()
                    .ifPresent(n -> {
                        n.setRead(true);
                        notificationRepository.save(n);
                    });
        } else {
            List<Notification> unread = notifications.stream()
                    .filter(n -> !n.isRead())
                    .collect(Collectors.toList());
            unread.forEach(n -> n.setRead(true));
            notificationRepository.saveAll(unread);
        }
        return ResponseEntity.ok(new MessageResponse("Notifications updated successfully."));
    }

    // ==========================================
    // FACULTY ENDPOINTS
    // ==========================================

    @GetMapping("/faculty/chat/contacts")
    public ResponseEntity<?> getFacultyContacts() {
        List<Student> students = studentRepository.findAll();
        return ResponseEntity.ok(students.stream().map(s -> {
            Map<String, Object> map = new HashMap<>();
            map.put("name", s.getName());
            map.put("email", s.getEmail());
            map.put("regNo", s.getRegNo());
            return map;
        }).toList());
    }

    @GetMapping("/faculty/chat/history")
    public ResponseEntity<?> getFacultyChatHistory(@RequestParam String studentEmail) {
        String facultyEmail = getAuthenticatedUserEmail();
        List<ChatMessage> conversation = chatMessageRepository.findConversation(facultyEmail, studentEmail);
        
        // Mark received messages as read
        List<ChatMessage> unreadReceived = conversation.stream()
                .filter(m -> m.getRecipientEmail().equalsIgnoreCase(facultyEmail) && !m.isRead())
                .collect(Collectors.toList());
        if (!unreadReceived.isEmpty()) {
            unreadReceived.forEach(m -> m.setRead(true));
            chatMessageRepository.saveAll(unreadReceived);
        }

        return ResponseEntity.ok(conversation);
    }

    @PostMapping("/faculty/chat/send")
    public ResponseEntity<?> sendFacultyMessage(@RequestBody ChatSendRequest request) {
        if (request.getContent() == null || request.getContent().trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Message content cannot be empty."));
        }
        String content = request.getContent().trim();
        if (content.length() > 1000) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Message cannot exceed 1000 characters."));
        }

        String facultyEmail = getAuthenticatedUserEmail();
        Optional<Faculty> optFaculty = facultyRepository.findByEmailIgnoreCase(facultyEmail);
        if (optFaculty.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Faculty profile not found."));
        }
        
        Optional<Student> optStudent = studentRepository.findByEmailIgnoreCase(request.getRecipientEmail());
        if (optStudent.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid student email."));
        }

        ChatMessage message = ChatMessage.builder()
                .senderEmail(facultyEmail)
                .senderRole("faculty")
                .senderName(optFaculty.get().getName())
                .recipientEmail(request.getRecipientEmail())
                .content(content)
                .timestamp(LocalDateTime.now())
                .isRead(false)
                .build();

        chatMessageRepository.save(message);

        notificationRepository.save(Notification.builder()
                .recipientEmail(request.getRecipientEmail())
                .senderEmail(facultyEmail)
                .senderName(optFaculty.get().getName())
                .title("New Message")
                .description(content)
                .type("chat")
                .timestamp(LocalDateTime.now())
                .isRead(false)
                .build());

        return ResponseEntity.ok(message);
    }

    @GetMapping("/faculty/notifications")
    public ResponseEntity<?> getFacultyNotifications() {
        String facultyEmail = getAuthenticatedUserEmail();
        List<Notification> list = notificationRepository.findByRecipientEmailOrderByTimestampDesc(facultyEmail);
        return ResponseEntity.ok(list);
    }

    @PostMapping("/faculty/notifications/read")
    public ResponseEntity<?> markFacultyNotificationsRead(@RequestBody NotificationReadRequest request) {
        String facultyEmail = getAuthenticatedUserEmail();
        List<Notification> notifications = notificationRepository.findByRecipientEmailOrderByTimestampDesc(facultyEmail);
        
        if (request.getNotificationId() != null) {
            notifications.stream()
                    .filter(n -> n.getId().equals(request.getNotificationId()))
                    .findFirst()
                    .ifPresent(n -> {
                        n.setRead(true);
                        notificationRepository.save(n);
                    });
        } else {
            List<Notification> unread = notifications.stream()
                    .filter(n -> !n.isRead())
                    .collect(Collectors.toList());
            unread.forEach(n -> n.setRead(true));
            notificationRepository.saveAll(unread);
        }
        return ResponseEntity.ok(new MessageResponse("Notifications updated successfully."));
    }

    @GetMapping("/admin/notifications")
    public ResponseEntity<?> getAdminNotifications() {
        String adminEmail = getAuthenticatedUserEmail();
        List<Notification> list = notificationRepository.findByRecipientEmailOrderByTimestampDesc(adminEmail);
        return ResponseEntity.ok(list);
    }

    @PostMapping("/admin/notifications/read")
    public ResponseEntity<?> markAdminNotificationsRead(@RequestBody NotificationReadRequest request) {
        String adminEmail = getAuthenticatedUserEmail();
        List<Notification> notifications = notificationRepository.findByRecipientEmailOrderByTimestampDesc(adminEmail);
        
        if (request.getNotificationId() != null) {
            notifications.stream()
                    .filter(n -> n.getId().equals(request.getNotificationId()))
                    .findFirst()
                    .ifPresent(n -> {
                        n.setRead(true);
                        notificationRepository.save(n);
                    });
        } else {
            List<Notification> unread = notifications.stream()
                    .filter(n -> !n.isRead())
                    .collect(Collectors.toList());
            unread.forEach(n -> n.setRead(true));
            notificationRepository.saveAll(unread);
        }
        return ResponseEntity.ok(new MessageResponse("Notifications updated successfully."));
    }

    @PostMapping("/faculty/notifications/send")
    public ResponseEntity<?> sendFacultyNotification(@RequestBody SendNotificationRequest request) {
        String facultyEmail = getAuthenticatedUserEmail();
        Optional<Faculty> optFaculty = facultyRepository.findByEmailIgnoreCase(facultyEmail);
        if (optFaculty.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Faculty profile not found."));
        }

        Faculty faculty = optFaculty.get();
        List<Student> recipients = new ArrayList<>();

        if (request.getRecipientEmail() != null && !request.getRecipientEmail().trim().isEmpty()) {
            // Target specific student
            studentRepository.findByEmailIgnoreCase(request.getRecipientEmail().trim())
                    .ifPresent(recipients::add);
        } else {
            // Target course or section
            List<Section> sections = sectionRepository.findByFacultyId(faculty.getId());
            if (request.getCourseCode() != null && !request.getCourseCode().trim().isEmpty()) {
                Optional<Course> optCourse = courseRepository.findByCourseCodeIgnoreCase(request.getCourseCode().trim());
                if (optCourse.isPresent()) {
                    sections = sections.stream()
                            .filter(s -> optCourse.get().getId().equals(s.getCourseId()))
                            .collect(Collectors.toList());
                }
            }
            if (request.getSectionName() != null && !request.getSectionName().trim().isEmpty()) {
                sections = sections.stream()
                        .filter(s -> s.getSectionName() != null && s.getSectionName().equalsIgnoreCase(request.getSectionName().trim()))
                        .collect(Collectors.toList());
            }

            List<Long> sectionIds = sections.stream().map(Section::getId).toList();
            if (!sectionIds.isEmpty()) {
                List<CourseEnrollment> enrollments = enrollmentRepository.findBySectionIdIn(sectionIds);
                List<Long> studentIds = enrollments.stream().map(CourseEnrollment::getStudentId).distinct().toList();
                recipients = studentRepository.findAllById(studentIds);
            }
        }

        if (recipients.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("No recipient students found matching filter criteria."));
        }

        List<Notification> notifications = recipients.stream().map(student -> Notification.builder()
                .recipientEmail(student.getEmail())
                .senderEmail(facultyEmail)
                .senderName(faculty.getName())
                .title(request.getTitle())
                .description(request.getDescription())
                .type(request.getType() != null ? request.getType() : "announcement")
                .timestamp(LocalDateTime.now())
                .isRead(false)
                .build()).collect(Collectors.toList());

        notificationRepository.saveAll(notifications);
        return ResponseEntity.ok(new MessageResponse(String.format("Notification sent successfully to %d student(s).", notifications.size())));
    }

    @DeleteMapping("/chat/message/{id}")
    public ResponseEntity<?> deleteChatMessage(@PathVariable Long id) {
        String email = getAuthenticatedUserEmail();
        Optional<ChatMessage> optMsg = chatMessageRepository.findById(id);
        if (optMsg.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Message not found."));
        }
        
        ChatMessage msg = optMsg.get();
        if (!msg.getSenderEmail().equalsIgnoreCase(email)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new MessageResponse("You can only delete your own messages."));
        }
        
        chatMessageRepository.delete(msg);
        return ResponseEntity.ok(new MessageResponse("Message deleted successfully."));
    }

    // ==========================================
    // DTO / INNER CLASSES
    // ==========================================

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChatSendRequest {
        private String recipientEmail;
        private String content;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NotificationReadRequest {
        private Long notificationId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SendNotificationRequest {
        private String recipientEmail;
        private String courseCode;
        private String sectionName;
        private String title;
        private String description;
        private String type;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MessageResponse {
        private String message;
    }
}
