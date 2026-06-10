package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.SubmissionContent;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SubmissionContentRepository extends MongoRepository<SubmissionContent, Long> {
    Optional<SubmissionContent> findBySubmissionId(Long submissionId);
    void deleteBySubmissionId(Long submissionId);
}
