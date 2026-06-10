package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Document(collection = "students")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Student {
    @Id
    private Long id;

    private String regNo;

    private String name;

    private String email;

    private String phone;

    private String address;

    private Long departmentId;

    private Long semesterId;

    private Long sectionId;

    private BigDecimal cgpa;

    private String profilePhoto;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (cgpa == null) {
            cgpa = BigDecimal.ZERO.setScale(2);
        }
    }

    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
