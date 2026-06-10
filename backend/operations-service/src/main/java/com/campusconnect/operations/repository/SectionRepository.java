package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Section;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface SectionRepository extends MongoRepository<Section, Long> {
    List<Section> findByCourseId(Long courseId);
    List<Section> findBySemesterIdAndSectionNameIgnoreCase(Long semesterId, String sectionName);
    List<Section> findByCourseIdAndSectionNameIgnoreCase(Long courseId, String sectionName);
    List<Section> findByCourseIdAndSemesterIdAndSectionNameIgnoreCase(Long courseId, Long semesterId, String sectionName);
    List<Section> findByCourseIdIn(Collection<Long> courseIds);
    List<Section> findByFacultyId(Long facultyId);
}
