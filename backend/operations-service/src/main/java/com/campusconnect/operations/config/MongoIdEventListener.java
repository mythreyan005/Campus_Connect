package com.campusconnect.operations.config;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.service.MongoSequenceService;
import org.springframework.context.ApplicationListener;
import org.springframework.data.mongodb.core.mapping.event.BeforeConvertEvent;
import org.springframework.stereotype.Component;

@Component
public class MongoIdEventListener implements ApplicationListener<BeforeConvertEvent<Object>> {
    private final MongoSequenceService sequenceService;

    public MongoIdEventListener(MongoSequenceService sequenceService) {
        this.sequenceService = sequenceService;
    }

    @Override
    public void onApplicationEvent(BeforeConvertEvent<Object> event) {
        Object source = event.getSource();

        if (source instanceof Department item) {
            boolean isNew = item.getId() == null;
            if (isNew) item.setId(sequenceService.next("departments"));
            if (isNew) item.prePersist(); else item.preUpdate();
        } else if (source instanceof CalendarEvent item) {
            boolean isNew = item.getId() == null;
            if (isNew) item.setId(sequenceService.next("academic_calendar"));
            if (isNew) item.prePersist(); else item.preUpdate();
        } else if (source instanceof Semester item) {
            if (item.getId() == null) item.setId(sequenceService.next("semesters"));
            item.prePersist();
        } else if (source instanceof Grade item) {
            if (item.getId() == null) item.setId(sequenceService.next("grades"));
        } else if (source instanceof Faculty item) {
            boolean isNew = item.getId() == null;
            if (isNew) item.setId(sequenceService.next("faculty"));
            if (isNew) item.prePersist(); else item.preUpdate();
        } else if (source instanceof Student item) {
            boolean isNew = item.getId() == null;
            if (isNew) item.setId(sequenceService.next("students"));
            if (isNew) item.prePersist(); else item.preUpdate();
        } else if (source instanceof Course item) {
            if (item.getId() == null) item.setId(sequenceService.next("courses"));
        } else if (source instanceof Section item) {
            if (item.getId() == null) item.setId(sequenceService.next("sections"));
        } else if (source instanceof Timetable item) {
            if (item.getId() == null) item.setId(sequenceService.next("timetable"));
        } else if (source instanceof CourseEnrollment item) {
            if (item.getId() == null) {
                item.setId(sequenceService.next("course_enrollments"));
                item.prePersist();
            }
        } else if (source instanceof AttendanceLog item) {
            if (item.getId() == null) item.setId(sequenceService.next("attendance_logs"));
        } else if (source instanceof Assignment item) {
            boolean isNew = item.getId() == null;
            if (isNew) item.setId(sequenceService.next("assignments"));
            if (isNew) item.prePersist(); else item.preUpdate();
        } else if (source instanceof AssignmentSubmission item) {
            if (item.getId() == null) item.setId(sequenceService.next("assignment_submissions"));
            item.preUpdate();
        } else if (source instanceof SubmissionContent item) {
            if (item.getId() == null) item.setId(sequenceService.next("submission_contents"));
        } else if (source instanceof ChatMessage item) {
            if (item.getId() == null) item.setId(sequenceService.next("chat_messages"));
            item.normalizeTimestamp();
        } else if (source instanceof Notification item) {
            if (item.getId() == null) item.setId(sequenceService.next("notifications"));
            item.normalizeTimestamp();
        } else if (source instanceof ExamMaterial item) {
            if (item.getId() == null) item.setId(sequenceService.next("exam_materials"));
            item.normalizeUploadedAt();
        } else if (source instanceof StudyMaterial item) {
            if (item.getId() == null) item.setId(sequenceService.next("study_materials"));
            item.prePersist();
        } else if (source instanceof Report item) {
            boolean isNew = item.getId() == null;
            if (isNew) {
                long nextId = sequenceService.next("reports");
                item.setId(nextId);
                item.setReportId("REP-" + String.format("%04d", nextId));
                item.prePersist();
            } else {
                item.preUpdate();
            }
        } else if (source instanceof Schedule item) {
            boolean isNew = item.getId() == null;
            if (isNew) item.setId(sequenceService.next("schedules"));
            if (isNew) item.prePersist(); else item.preUpdate();
        } else if (source instanceof Announcement item) {
            boolean isNew = item.getId() == null;
            if (isNew) item.setId(sequenceService.next("announcements"));
            if (isNew) item.prePersist(); else item.preUpdate();
        }
    }
}
