package com.campusconnect.operations.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.io.ByteArrayInputStream;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class GroqService {

    @Value("${groq.api.key:}")
    private String apiKey;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final RestTemplate restTemplate = new RestTemplate();

    public EvaluationResult evaluateAssignment(
            String assignmentTitle,
            String assignmentQuestion,
            String submissionFileName,
            String submissionContent
    ) throws Exception {

        if (apiKey == null || apiKey.trim().isEmpty()) {
            throw new IllegalStateException("Groq API Key is not configured. Please set the GROQ_API_KEY environment variable.");
        }

        log.info("Evaluating assignment submission using Groq: file={}, title={}", submissionFileName, assignmentTitle);

        // Extract text from the faculty's uploaded question paper PDF
        String questionText = extractTextFromContent(assignmentQuestion, "application/pdf", "Assignment Question Paper");

        // Extract text from the student's submission PDF/file
        String studentText = extractTextFromContent(submissionContent, "application/pdf", "Student Submission");

        // 3. Build the prompts for Groq
        String systemPrompt = "You are an expert academic evaluator. You grade student assignments out of 100. " +
                "You must evaluate the student's answer by matching it against the assignment question paper/rubric uploaded by the faculty. " +
                "You must respond with a JSON object containing the keys 'marks' (an integer from 0 to 100) and 'feedback' (a string with detailed feedback). " +
                "Do not include any explanation, formatting, or markdown backticks outside the JSON object. The response must be valid JSON." +
                "The end response in feedback must be like the academic evaluator typed";

        String userPrompt = "Assignment Title: " + assignmentTitle + "\n\n" +
                "--- FACULTY QUESTION PAPER / RUBRIC ---\n" +
                questionText + "\n" +
                "---------------------------------------\n\n" +
                "Student's Submitted File Name: " + submissionFileName + "\n\n" +
                "--- STUDENT'S SUBMISSION (EXTRACTED ANSWER TEXT) ---\n" +
                studentText + "\n" +
                "----------------------------------------------------\n\n" +
                "Please carefully evaluate the student's submission against the question paper/rubric. " +
                "Assess if the student answered the questions accurately and completely. " +
                "Grade the submission on a scale of 0 to 100. " +
                "Provide detailed, constructive feedback detailing what was done well, what was incorrect or missing according to the question paper, and how they can improve.";

        // 4. Build payload for Groq OpenAI-compatible Chat Completions
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", "llama-3.3-70b-versatile");

        Map<String, String> systemMessage = new HashMap<>();
        systemMessage.put("role", "system");
        systemMessage.put("content", systemPrompt);

        Map<String, String> userMessage = new HashMap<>();
        userMessage.put("role", "user");
        userMessage.put("content", userPrompt);

        requestBody.put("messages", List.of(systemMessage, userMessage));

        Map<String, String> responseFormat = new HashMap<>();
        responseFormat.put("type", "json_object");
        requestBody.put("response_format", responseFormat);

        // 5. Send POST request
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Bearer " + apiKey);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
        String url = "https://api.groq.com/openai/v1/chat/completions";

        try {
            ResponseEntity<String> response = restTemplate.postForEntity(url, entity, String.class);

            // 6. Parse response
            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode choices = root.path("choices");
            if (choices.isArray() && choices.size() > 0) {
                String jsonText = choices.get(0).path("message").path("content").asText();

                JsonNode resultNode = objectMapper.readTree(jsonText.trim());
                int marks = resultNode.path("marks").asInt(0);
                String feedback = resultNode.path("feedback").asText("");

                return new EvaluationResult(marks, feedback);
            }
            throw new RuntimeException("Unexpected response format from Groq API");
        } catch (Exception ex) {
            log.error("Failed to communicate with Groq API", ex);
            throw new RuntimeException("Error communicating with Groq API: " + ex.getMessage(), ex);
        }
    }

    private String extractTextFromContent(String content, String defaultMimeType, String fieldDescription) {
        if (content == null || content.trim().isEmpty()) {
            return "[No content provided for " + fieldDescription + "]";
        }

        String base64Data = content;
        String mimeType = defaultMimeType;

        if (content.startsWith("data:")) {
            int commaIndex = content.indexOf(",");
            if (commaIndex != -1) {
                String header = content.substring(0, commaIndex);
                base64Data = content.substring(commaIndex + 1);

                // Extract mime type (e.g., data:application/pdf;base64)
                int colonIndex = header.indexOf(":");
                int semiIndex = header.indexOf(";");
                if (colonIndex != -1 && semiIndex != -1 && semiIndex > colonIndex) {
                    mimeType = header.substring(colonIndex + 1, semiIndex);
                }
            }
        }

        try {
            byte[] fileBytes = Base64.getDecoder().decode(base64Data.trim());
            if ("application/pdf".equalsIgnoreCase(mimeType)) {
                log.info("Extracting text from PDF for {} using Apache PDFBox...", fieldDescription);
                try (PDDocument document = PDDocument.load(new ByteArrayInputStream(fileBytes))) {
                    PDFTextStripper stripper = new PDFTextStripper();
                    String extracted = stripper.getText(document);
                    if (extracted == null || extracted.trim().isEmpty()) {
                        return "[Could not extract text from " + fieldDescription + " PDF. The PDF may be scanned or empty.]";
                    }
                    return extracted;
                }
            } else {
                return new String(fileBytes, "UTF-8");
            }
        } catch (Exception e) {
            log.error("Failed to decode base64 or extract text for " + fieldDescription, e);
            return "[Failed to extract " + fieldDescription + " text: " + e.getMessage() + "]";
        }
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class EvaluationResult {
        private int marks;
        private String feedback;
    }
}
