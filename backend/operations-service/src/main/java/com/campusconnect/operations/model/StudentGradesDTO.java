package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentGradesDTO {
    private String studentId;
    private String semester;
    private String academicYear;
    private java.time.LocalDateTime createdAt;
    private java.time.LocalDateTime lastUpdated;
    private String updatedBy;
    private List<CourseGradeDTO> courses;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CourseGradeDTO {
        private Long courseId;
        private String courseCode;
        private String courseTitle;
        private Double internal1;
        private Double internal2;
        private Double endSemester;
        private Double totalAfterComputation;
        private String grade;
    }
}
