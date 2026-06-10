package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.StudentAttendance;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface StudentAttendanceRepository extends MongoRepository<StudentAttendance, String> {
    Optional<StudentAttendance> findByStudentId(String studentId);
}
