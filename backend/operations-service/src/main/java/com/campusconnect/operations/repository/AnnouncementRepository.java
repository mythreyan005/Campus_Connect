package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Announcement;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnnouncementRepository extends MongoRepository<Announcement, Long> {
    List<Announcement> findByFacultyId(Long facultyId);
}
