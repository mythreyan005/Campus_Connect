package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "course_enrollments")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CourseEnrollment {
    @Id
    private Long id;

    private Long studentId;

    private Long sectionId;

    private Integer cia1;
    private Integer cia2;
    private Integer assignment;

    private Integer endTerm;

    private Integer total;

    private Long gradeId;

    private Integer progress;

    private LocalDateTime enrolledAt;

    public void prePersist() {
        if (enrolledAt == null) {
            enrolledAt = LocalDateTime.now();
        }
        if (cia1 == null) cia1 = 0;
        if (cia2 == null) cia2 = 0;
        if (assignment == null) assignment = 0;
        if (endTerm == null) endTerm = 0;
        if (total == null) total = 0;
        if (progress == null) progress = 0;
    }
}
