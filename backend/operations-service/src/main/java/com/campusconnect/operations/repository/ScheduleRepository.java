package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Schedule;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ScheduleRepository extends MongoRepository<Schedule, Long> {
    List<Schedule> findByFacultyId(Long facultyId);
}
