package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.Report;
import com.campusconnect.operations.model.Faculty;
import com.campusconnect.operations.model.Department;
import com.campusconnect.operations.model.Notification;
import com.campusconnect.operations.repository.ReportRepository;
import com.campusconnect.operations.repository.FacultyRepository;
import com.campusconnect.operations.repository.DepartmentRepository;
import com.campusconnect.operations.repository.NotificationRepository;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/operations")
public class ReportController {

    private final ReportRepository reportRepository;
    private final FacultyRepository facultyRepository;
    private final DepartmentRepository departmentRepository;
    private final NotificationRepository notificationRepository;
    private final Path fileStorageLocation;

    public ReportController(
            ReportRepository reportRepository,
            FacultyRepository facultyRepository,
            DepartmentRepository departmentRepository,
            NotificationRepository notificationRepository
    ) {
        this.reportRepository = reportRepository;
        this.facultyRepository = facultyRepository;
        this.departmentRepository = departmentRepository;
        this.notificationRepository = notificationRepository;
        this.fileStorageLocation = Paths.get("uploads").toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where the uploaded files will be stored.", ex);
        }
    }

    private String getAuthenticatedEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private Faculty getAuthenticatedFaculty() {
        String email = getAuthenticatedEmail();
        return facultyRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Faculty profile not found for email: " + email));
    }

    // ==========================================
    // FACULTY ENDPOINTS
    // ==========================================

    @PostMapping("/faculty/reports")
    public ResponseEntity<?> submitReport(
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam("category") String category,
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("location") String location,
            @RequestParam("priority") String priority,
            @RequestParam("requestedAction") String requestedAction
    ) {
        // Validation for required fields
        if (!StringUtils.hasText(category)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Category is required."));
        }
        if (!StringUtils.hasText(title)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Title is required."));
        }
        if (!StringUtils.hasText(description)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Description is required."));
        }
        if (!StringUtils.hasText(priority)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Priority is required."));
        }

        // Validate category options
        List<String> validCategories = Arrays.asList("Infrastructure", "Academic", "Technical", "Student Related", "Administrative", "Other");
        if (!validCategories.contains(category)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid category selected."));
        }

        // Validate priority options
        List<String> validPriorities = Arrays.asList("Low", "Medium", "High", "Critical");
        if (!validPriorities.contains(priority)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid priority selected."));
        }

        // Faculty Auth details
        Faculty faculty = getAuthenticatedFaculty();
        Department department = faculty.getDepartmentId() == null ? null : departmentRepository.findById(faculty.getDepartmentId()).orElse(null);
        String deptName = department != null ? department.getName() : "General / Unknown";

        String attachmentUrl = null;
        if (file != null && !file.isEmpty()) {
            // Validation: File size check (Max 10 MB = 10 * 1024 * 1024 bytes)
            if (file.getSize() > 10 * 1024 * 1024) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Attachment exceeds maximum allowed size of 10 MB."));
            }

            // Validation: File extension check (Allow: jpg, jpeg, png, pdf, docx)
            String originalFileName = StringUtils.cleanPath(file.getOriginalFilename());
            String fileExtension = "";
            if (originalFileName.contains(".")) {
                fileExtension = originalFileName.substring(originalFileName.lastIndexOf(".")).toLowerCase();
            }
            List<String> allowedExtensions = Arrays.asList(".jpg", ".jpeg", ".png", ".pdf", ".docx");
            if (!allowedExtensions.contains(fileExtension)) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("File type not allowed. Please upload JPG, JPEG, PNG, PDF, or DOCX."));
            }

            // Save File
            String uniqueFileName = UUID.randomUUID().toString() + fileExtension;
            try {
                Path targetLocation = this.fileStorageLocation.resolve(uniqueFileName);
                Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
                attachmentUrl = "http://localhost:8082/api/materials/download/" + uniqueFileName;
            } catch (IOException ex) {
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                        .body(new MessageResponse("Could not store file. Error: " + ex.getMessage()));
            }
        }

        // Initialize status history
        Report.StatusHistory historyEntry = Report.StatusHistory.builder()
                .status("Pending")
                .updatedBy(faculty.getEmail())
                .updatedAt(LocalDateTime.now())
                .remarks("Ticket created by faculty member.")
                .build();

        Report report = Report.builder()
                .facultyId(faculty.getId())
                .facultyName(faculty.getName())
                .department(deptName)
                .category(category)
                .title(title)
                .description(description)
                .location(location)
                .priority(priority)
                .requestedAction(requestedAction)
                .attachmentUrl(attachmentUrl)
                .status("Pending")
                .statusHistory(new ArrayList<>(Collections.singletonList(historyEntry)))
                .build();

        Report savedReport = reportRepository.save(report);
        return ResponseEntity.ok(savedReport);
    }

    @GetMapping("/faculty/reports")
    public ResponseEntity<?> getFacultyReports() {
        Faculty faculty = getAuthenticatedFaculty();
        List<Report> list = reportRepository.findByFacultyId(faculty.getId());
        return ResponseEntity.ok(list);
    }

    // ==========================================
    // ADMIN ENDPOINTS
    // ==========================================

    @GetMapping("/admin/reports")
    public ResponseEntity<?> getAllReports() {
        List<Report> list = reportRepository.findAll();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/admin/reports/{id}")
    public ResponseEntity<?> getReportById(@PathVariable Long id) {
        Optional<Report> opt = reportRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Report not found."));
        }
        return ResponseEntity.ok(opt.get());
    }

    @PutMapping("/admin/reports/{id}")
    public ResponseEntity<?> updateReport(
            @PathVariable Long id,
            @RequestBody ReportUpdateRequest request
    ) {
        Optional<Report> opt = reportRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Report not found."));
        }

        Report report = opt.get();
        String oldStatus = report.getStatus();
        String newStatus = request.getStatus();

        // Validate transition status
        List<String> validStatuses = Arrays.asList("Pending", "In Progress", "Resolved", "Rejected");
        if (!validStatuses.contains(newStatus)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Invalid status update value."));
        }

        String adminEmail = SecurityContextHolder.getContext().getAuthentication().getName();

        report.setStatus(newStatus);
        report.setAdminResponse(request.getAdminResponse());
        report.setResolutionNotes(request.getResolutionNotes());

        // Manage resolution timestamps
        if ("Resolved".equalsIgnoreCase(newStatus)) {
            if (!"Resolved".equalsIgnoreCase(oldStatus)) {
                report.setResolvedAt(LocalDateTime.now());
            }
        } else {
            report.setResolvedAt(null);
        }

        // Add history tracking
        if (report.getStatusHistory() == null) {
            report.setStatusHistory(new ArrayList<>());
        }
        Report.StatusHistory historyEntry = Report.StatusHistory.builder()
                .status(newStatus)
                .updatedBy(adminEmail)
                .updatedAt(LocalDateTime.now())
                .remarks(StringUtils.hasText(request.getResolutionNotes()) ? request.getResolutionNotes() : "Status updated by admin.")
                .build();
        report.getStatusHistory().add(historyEntry);

        Report updatedReport = reportRepository.save(report);

        // Notify faculty
        Optional<Faculty> optFaculty = facultyRepository.findById(report.getFacultyId());
        if (optFaculty.isPresent()) {
            Faculty faculty = optFaculty.get();
            String title = "Report Status Updated: " + report.getReportId();
            String description;
            if ("Resolved".equalsIgnoreCase(newStatus)) {
                description = "Your report " + report.getReportId() + " has been resolved.\n\nAdmin Response:\n" + report.getAdminResponse();
            } else {
                description = "Your report " + report.getReportId() + " status has been changed to " + newStatus + ".";
            }

            notificationRepository.save(Notification.builder()
                    .recipientEmail(faculty.getEmail())
                    .senderEmail(adminEmail)
                    .senderName("System Admin")
                    .title(title)
                    .description(description)
                    .type("report")
                    .timestamp(LocalDateTime.now())
                    .isRead(false)
                    .build());
        }

        return ResponseEntity.ok(updatedReport);
    }

    // ==========================================
    // DTO / MESSAGE CLASSES
    // ==========================================

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReportUpdateRequest {
        private String status;
        private String adminResponse;
        private String resolutionNotes;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MessageResponse {
        private String message;
    }
}
