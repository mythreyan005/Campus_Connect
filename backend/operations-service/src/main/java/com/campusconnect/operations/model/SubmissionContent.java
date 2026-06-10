package com.campusconnect.operations.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "submission_contents")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubmissionContent {
    @Id
    private Long id;

    private Long submissionId;

    private String content;
}
