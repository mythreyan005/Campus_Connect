package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.StudentGrades;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudentGradesRepository extends MongoRepository<StudentGrades, String> {
    Optional<StudentGrades> findByStudentId(String studentId);
    boolean existsByStudentId(String studentId);
}
