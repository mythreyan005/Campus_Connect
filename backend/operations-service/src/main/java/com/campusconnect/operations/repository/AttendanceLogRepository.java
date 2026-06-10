package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.AttendanceLog;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceLogRepository extends MongoRepository<AttendanceLog, Long> {
    List<AttendanceLog> findByStudentId(Long studentId);
    List<AttendanceLog> findByStudentIdAndSectionId(Long studentId, Long sectionId);
    Optional<AttendanceLog> findByStudentIdAndSectionIdAndLogDateAndTimeSlot(
            Long studentId, Long sectionId, LocalDate logDate, String timeSlot
    );
    void deleteByStudentId(Long studentId);
}
