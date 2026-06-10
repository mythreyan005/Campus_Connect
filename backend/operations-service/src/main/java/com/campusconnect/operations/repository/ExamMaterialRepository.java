package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.ExamMaterial;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExamMaterialRepository extends MongoRepository<ExamMaterial, Long> {
    List<ExamMaterial> findBySubjectIgnoreCase(String subject);
}
