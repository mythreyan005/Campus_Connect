package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.StudyMaterial;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudyMaterialRepository extends MongoRepository<StudyMaterial, Long> {
    List<StudyMaterial> findByCourseCodeIgnoreCase(String courseCode);
    List<StudyMaterial> findByFacultyId(Long facultyId);
    List<StudyMaterial> findByUploadedByIgnoreCase(String uploadedBy);
}
