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
public class StudentAttendanceDTO {
    private String studentId;
    private String semester;
    private String academicYear;
    private java.time.LocalDateTime createdAt;
    private java.time.LocalDateTime lastUpdated;
    private String updatedBy;
    private List<CourseAttendanceDTO> courses;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CourseAttendanceDTO {
        private Long courseId;
        private String courseCode;
        private String courseTitle;
        private Integer held;
        private Integer present;
        private Double percentage;
    }
}
