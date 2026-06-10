package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Assignment;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface AssignmentRepository extends MongoRepository<Assignment, Long> {
    List<Assignment> findBySectionId(Long sectionId);
    List<Assignment> findBySectionIdIn(Collection<Long> sectionIds);
    List<Assignment> findByCreatedByFacultyId(Long createdByFacultyId);
    Optional<Assignment> findByTitleAndSectionId(String title, Long sectionId);
}
