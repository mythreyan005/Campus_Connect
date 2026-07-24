package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.StudyMaterial;
import com.campusconnect.operations.repository.StudyMaterialRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/materials")
public class StudyMaterialController {

    private final StudyMaterialRepository studyMaterialRepository;
    private final com.campusconnect.operations.repository.FacultyRepository facultyRepository;
    private final com.campusconnect.operations.repository.CourseRepository courseRepository;
    private final com.campusconnect.operations.repository.SectionRepository sectionRepository;
    private final java.nio.file.Path fileStorageLocation;

    public StudyMaterialController(
            StudyMaterialRepository studyMaterialRepository,
            com.campusconnect.operations.repository.FacultyRepository facultyRepository,
            com.campusconnect.operations.repository.CourseRepository courseRepository,
            com.campusconnect.operations.repository.SectionRepository sectionRepository
    ) {
        this.studyMaterialRepository = studyMaterialRepository;
        this.facultyRepository = facultyRepository;
        this.courseRepository = courseRepository;
        this.sectionRepository = sectionRepository;
        this.fileStorageLocation = java.nio.file.Paths.get("uploads").toAbsolutePath().normalize();
        try {
            java.nio.file.Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where the uploaded files will be stored.", ex);
        }
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam("courseCode") String courseCode,
            @RequestParam("courseName") String courseName
    ) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        
        Optional<com.campusconnect.operations.model.Faculty> optFaculty = facultyRepository.findByEmailIgnoreCase(email);
        if (optFaculty.isPresent()) {
            com.campusconnect.operations.model.Faculty faculty = optFaculty.get();
            Optional<com.campusconnect.operations.model.Course> optCourse = courseRepository.findByCourseCodeIgnoreCase(courseCode);
            if (optCourse.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Course not found."));
            }
            List<com.campusconnect.operations.model.Section> facultySections = sectionRepository.findByFacultyId(faculty.getId()).stream()
                    .filter(s -> s.getCourseId().equals(optCourse.get().getId()))
                    .toList();
            if (facultySections.isEmpty()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new MessageResponse("You are not authorized to upload materials for this course."));
            }
        }
        
        String originalFileName = org.springframework.util.StringUtils.cleanPath(file.getOriginalFilename());
        
        String fileExtension = "";
        if (originalFileName.contains(".")) {
            fileExtension = originalFileName.substring(originalFileName.lastIndexOf("."));
        }
        String uniqueFileName = java.util.UUID.randomUUID().toString() + fileExtension;

        try {
            java.nio.file.Path targetLocation = this.fileStorageLocation.resolve(uniqueFileName);
            java.nio.file.Files.copy(file.getInputStream(), targetLocation, java.nio.file.StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "http://localhost:8082/api/materials/download/" + uniqueFileName;
            
            StudyMaterial material = StudyMaterial.builder()
                    .courseCode(courseCode)
                    .courseName(courseName)
                    .fileName(originalFileName)
                    .fileType(file.getContentType())
                    .fileUrl(fileUrl)
                    .uploadedBy(email)
                    .build();

            StudyMaterial saved = studyMaterialRepository.save(material);
            return ResponseEntity.ok(saved);
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Could not store file. Error: " + ex.getMessage()));
        }
    }

    @GetMapping("/course/{courseCode}")
    public ResponseEntity<?> getMaterialsByCourse(@PathVariable String courseCode) {
        List<StudyMaterial> list = studyMaterialRepository.findByCourseCodeIgnoreCase(courseCode);
        return ResponseEntity.ok(list);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteMaterial(@PathVariable Long id) {
        Optional<StudyMaterial> optMaterial = studyMaterialRepository.findById(id);
        if (optMaterial.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Study material not found."));
        }

        StudyMaterial material = optMaterial.get();
        try {
            String fileUrl = material.getFileUrl();
            String uniqueFileName = fileUrl.substring(fileUrl.lastIndexOf("/") + 1);

            java.nio.file.Path filePath = this.fileStorageLocation.resolve(uniqueFileName).normalize();
            java.nio.file.Files.deleteIfExists(filePath);

            studyMaterialRepository.deleteById(id);

            return ResponseEntity.ok(new MessageResponse("Study material deleted successfully."));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Could not delete file. Error: " + ex.getMessage()));
        }
    }

    @GetMapping("/download/{fileName:.+}")
    public ResponseEntity<?> downloadFile(@PathVariable String fileName, HttpServletRequest request) {
        try {
            java.nio.file.Path filePath = this.fileStorageLocation.resolve(fileName).normalize();
            org.springframework.core.io.Resource resource = new org.springframework.core.io.UrlResource(filePath.toUri());
            
            if (resource.exists()) {
                String contentType = request.getServletContext().getMimeType(resource.getFile().getAbsolutePath());
                if (contentType == null) {
                    contentType = "application/octet-stream";
                }

                Optional<StudyMaterial> optMaterial = studyMaterialRepository.findAll().stream()
                        .filter(m -> m.getFileUrl().endsWith(fileName))
                        .findFirst();
                String downloadName = optMaterial.isPresent() ? optMaterial.get().getFileName() : resource.getFilename();

                return ResponseEntity.ok()
                        .contentType(org.springframework.http.MediaType.parseMediaType(contentType))
                        .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + downloadName + "\"")
                        .body(resource);
            } else {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("File not found."));
            }
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new MessageResponse("Could not download file."));
        }
    }

    public static class MessageResponse {
        private String message;
        public MessageResponse(String message) { this.message = message; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
    }
}
