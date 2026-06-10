package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Grade;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface GradeRepository extends MongoRepository<Grade, Long> {
    Optional<Grade> findByLetterIgnoreCase(String letter);
}
