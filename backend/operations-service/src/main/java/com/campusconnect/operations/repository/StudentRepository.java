package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Student;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudentRepository extends MongoRepository<Student, Long> {
    Optional<Student> findByRegNo(String regNo);
    Optional<Student> findByEmailIgnoreCase(String email);
}
