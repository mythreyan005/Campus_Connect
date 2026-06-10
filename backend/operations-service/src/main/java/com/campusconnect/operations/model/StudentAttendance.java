package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "student_attendance")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentAttendance {
    @Id
    private String id;

    @Indexed(unique = true)
    private String studentId; // registration number, e.g. STU001

    private String semester;
    private String academicYear;
    private LocalDateTime createdAt;
    private LocalDateTime lastUpdated;
    private String updatedBy;
    private List<CourseAttendance> courses;
}
