package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "study_materials")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudyMaterial {
    @Id
    private Long id;

    private String courseCode;

    private String courseName;

    private String fileName;

    private String fileType;

    private String fileUrl;

    private String uploadedBy;

    private LocalDateTime uploadDate;

    // New integration fields
    private Long facultyId;

    private String title;

    private String subject;

    private String description;

    private LocalDateTime uploadedAt;

    private Boolean isSyllabus;

    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (uploadDate == null) {
            uploadDate = now;
        }
        if (uploadedAt == null) {
            uploadedAt = now;
        }
        if (isSyllabus == null) {
            isSyllabus = false;
        }
    }
}
