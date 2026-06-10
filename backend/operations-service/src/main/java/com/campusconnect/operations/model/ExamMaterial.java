package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "exam_materials")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExamMaterial {
    @Id
    private Long id;

    private String name;

    private String subject;

    private LocalDateTime uploadedAt;

    private Long size;

    private String type;

    private String content;

    public void normalizeUploadedAt() {
        if (uploadedAt == null) {
            uploadedAt = LocalDateTime.now();
        }
    }
}
