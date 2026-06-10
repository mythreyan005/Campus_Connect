package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Semester;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SemesterRepository extends MongoRepository<Semester, Long> {
    Optional<Semester> findByTermIgnoreCase(String term);
    Optional<Semester> findByAcademicYearAndTermIgnoreCase(String academicYear, String term);
}
