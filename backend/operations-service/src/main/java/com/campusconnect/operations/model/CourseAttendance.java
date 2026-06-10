package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CourseAttendance {
    private Long courseId;
    private String courseCode;
    private String courseTitle;
    private Integer held;
    private Integer present;
    private Double percentage;
}
