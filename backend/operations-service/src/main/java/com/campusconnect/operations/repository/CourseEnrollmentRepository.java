package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.CourseEnrollment;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface CourseEnrollmentRepository extends MongoRepository<CourseEnrollment, Long> {
    List<CourseEnrollment> findByStudentId(Long studentId);
    List<CourseEnrollment> findBySectionId(Long sectionId);
    List<CourseEnrollment> findBySectionIdIn(Collection<Long> sectionIds);
    Optional<CourseEnrollment> findByStudentIdAndSectionId(Long studentId, Long sectionId);
    void deleteByStudentId(Long studentId);
}
