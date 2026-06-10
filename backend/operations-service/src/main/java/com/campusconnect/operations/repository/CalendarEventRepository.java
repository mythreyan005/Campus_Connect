package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.CalendarEvent;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CalendarEventRepository extends MongoRepository<CalendarEvent, Long> {
}
