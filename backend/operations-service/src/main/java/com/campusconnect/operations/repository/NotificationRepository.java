package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends MongoRepository<Notification, Long> {
    
    List<Notification> findByRecipientEmailOrderByTimestampDesc(String recipientEmail);
    
    List<Notification> findByRecipientEmailAndIsRead(String recipientEmail, boolean isRead);
}
