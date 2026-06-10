package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "reports")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Report {
    @Id
    private Long id;

    private String reportId;

    private Long facultyId;

    private String facultyName;

    private String department;

    private String category;

    private String title;

    private String description;

    private String location;

    private String priority;

    private String requestedAction;

    private String attachmentUrl;

    private String status;

    private String adminResponse;

    private String resolutionNotes;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private LocalDateTime resolvedAt;

    private List<StatusHistory> statusHistory;

    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (status == null) {
            status = "Pending";
        }
    }

    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StatusHistory {
        private String status;
        private String updatedBy;
        private LocalDateTime updatedAt;
        private String remarks;
    }
}
