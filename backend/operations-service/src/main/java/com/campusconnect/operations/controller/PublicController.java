package com.campusconnect.operations.controller;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/operations/public")
public class PublicController {

    @GetMapping("/calendar")
    public ResponseEntity<?> getCalendar() {
        return ResponseEntity.ok(List.of());
    }

    @GetMapping("/schema-flow")
    public ResponseEntity<?> getSchemaFlow() {
        return ResponseEntity.ok(Map.of(
                "storage", "MongoDB operations collections; Oracle is used only by auth-service login credentials",
                "collections", List.of(
                        "departments",
                        "semesters",
                        "grades",
                        "faculty",
                        "students",
                        "user_credentials",
                        "courses",
                        "sections",
                        "timetable",
                        "course_enrollments",
                        "assignments",
                        "assignment_submissions",
                        "attendance_logs",
                        "chat_messages",
                        "notifications",
                        "exam_materials"
                )
        ));
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MessageResponse {
        private String message;
    }
}
