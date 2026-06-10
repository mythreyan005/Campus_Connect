package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "assignment_submissions")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssignmentSubmission {
    @Id
    private Long id;

    private Long assignmentId;

    private Long studentId;

    private String fileName;

    private LocalDateTime submittedAt;

    private String status;

    private Integer marks;

    private String feedback;

    @org.springframework.data.annotation.Transient
    private String content;

    private LocalDateTime updatedAt;

    public void prePersist() {
        updatedAt = LocalDateTime.now();
    }

    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
