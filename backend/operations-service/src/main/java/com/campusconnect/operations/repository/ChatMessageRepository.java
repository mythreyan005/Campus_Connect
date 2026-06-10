package com.campusconnect.operations.repository;

import com.campusconnect.operations.model.ChatMessage;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends MongoRepository<ChatMessage, Long> {
    
    @Query(value = "{ '$or': [ { 'senderEmail': ?0, 'recipientEmail': ?1 }, { 'senderEmail': ?1, 'recipientEmail': ?0 } ] }", sort = "{ 'timestamp': 1 }")
    List<ChatMessage> findConversation(String email1, String email2);

    List<ChatMessage> findByRecipientEmailAndIsReadFalse(String email);
}
