package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Document(collection = "academic_calendar")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CalendarEvent {
    @Id
    private Long id;

    private String title;

    private String description;

    private LocalDate date;

    private String type; // e.g., "holiday", "examination", "academic"

    private String eventType;

    private LocalDate eventDate;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
        if (eventType == null) {
            eventType = type;
        }
        if (eventDate == null) {
            eventDate = date;
        }
        if (type == null) {
            type = eventType;
        }
        if (date == null) {
            date = eventDate;
        }
    }

    public void preUpdate() {
        updatedAt = LocalDateTime.now();
        if (eventType == null) {
            eventType = type;
        }
        if (eventDate == null) {
            eventDate = date;
        }
        if (type == null) {
            type = eventType;
        }
        if (date == null) {
            date = eventDate;
        }
    }
}
