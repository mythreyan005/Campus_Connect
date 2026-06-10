package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CourseGrade {
    private Long courseId;
    private String courseCode;
    private String courseTitle;
    private Double internal1;
    private Double internal2;
    private Double endSemester;
    private Double totalAfterComputation;
    private String grade;
}
