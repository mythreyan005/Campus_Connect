package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Faculty;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FacultyRepository extends MongoRepository<Faculty, Long> {
    Optional<Faculty> findByEmailIgnoreCase(String email);
    Optional<Faculty> findByEmployeeId(String employeeId);
}
