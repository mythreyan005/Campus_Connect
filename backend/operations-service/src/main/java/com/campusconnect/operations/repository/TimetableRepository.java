package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Timetable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TimetableRepository extends MongoRepository<Timetable, Long> {
    List<Timetable> findBySectionIdInAndDayOfWeek(List<Long> sectionIds, String dayOfWeek);
    List<Timetable> findBySectionId(Long sectionId);
    List<Timetable> findBySectionIdIn(List<Long> sectionIds);
}
