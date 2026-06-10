package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import com.campusconnect.operations.service.UniversityProjectionService;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/operations/admin")
public class AdminController {

    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final SectionRepository sectionRepository;
    private final GradeRepository gradeRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final CourseRepository courseRepository;
    private final UniversityProjectionService projectionService;

    @Value("${services.auth-url}")
    private String authServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    public AdminController(
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            SectionRepository sectionRepository,
            GradeRepository gradeRepository,
            CourseEnrollmentRepository enrollmentRepository,
            AttendanceLogRepository attendanceLogRepository,
            AssignmentSubmissionRepository submissionRepository,
            CourseRepository courseRepository,
            UniversityProjectionService projectionService
    ) {
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.sectionRepository = sectionRepository;
        this.gradeRepository = gradeRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attendanceLogRepository = attendanceLogRepository;
        this.submissionRepository = submissionRepository;
        this.courseRepository = courseRepository;
        this.projectionService = projectionService;
    }

    @GetMapping("/students")
    public ResponseEntity<?> getAllStudents() {
        return ResponseEntity.ok(studentRepository.findAll()
                .stream()
                .map(projectionService::toStudentProfile)
                .toList());
    }

    @PostMapping("/students")
    public ResponseEntity<?> createStudent(@RequestBody StudentCreateRequest request) {
        Department department = resolveDepartment(request.getDepartment());
        Semester semester = resolveSemester(request.getSemester());
        String sectionName = defaultText(request.getSection(), "A").toUpperCase();

        List<Section> matchingSections = sectionRepository.findBySemesterIdAndSectionNameIgnoreCase(
                semester.getId(),
                sectionName
        );
        if (matchingSections.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(new MessageResponse("No course sections found for the selected semester and section."));
        }

        String email = String.valueOf(request.getEmail()).trim().toLowerCase();
        if (studentRepository.findByEmailIgnoreCase(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Student email already exists."));
        }

        String nextRegNo = generateNextRegistrationNo(department.getCode());
        Student student = Student.builder()
                .regNo(nextRegNo)
                .name(defaultText(request.getName(), email.split("@")[0]))
                .email(email)
                .phone(defaultText(request.getPhone(), "+91 98765 24000"))
                .address(defaultText(request.getAddress(), "Northbridge University Campus"))
                .departmentId(department.getId())
                .semesterId(semester.getId())
                .sectionId(matchingSections.get(0).getId())
                .cgpa(BigDecimal.ZERO.setScale(2))
                .build();

        studentRepository.save(student);

        Long failingGradeId = gradeRepository.findByLetterIgnoreCase("F")
                .map(Grade::getId)
                .orElse(null);
        for (Section section : matchingSections) {
            enrollmentRepository.save(CourseEnrollment.builder()
                    .studentId(student.getId())
                    .sectionId(section.getId())
                    .cia1(0)
                    .cia2(0)
                    .assignment(0)
                    .endTerm(0)
                    .total(0)
                    .gradeId(failingGradeId)
                    .progress(0)
                    .build());
        }

        ResponseEntity<?> syncResponse = syncCredentials(email, request.getPassword(), nextRegNo, "student");
        if (!syncResponse.getStatusCode().is2xxSuccessful()) {
            return syncResponse;
        }

        // Programmatically append to OperationsDataSeeder.java
        appendToOperationsSeeder(student, department.getCode(), semester.getTerm(), sectionName);

        return ResponseEntity.ok(projectionService.toStudentProfile(student));
    }

    @DeleteMapping("/students/{regNo}")
    public ResponseEntity<?> deleteStudent(@PathVariable String regNo) {
        Optional<Student> studentOpt = studentRepository.findByRegNo(regNo);
        if (studentOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student not found."));
        }

        Student student = studentOpt.get();
        submissionRepository.deleteByStudentId(student.getId());
        attendanceLogRepository.deleteByStudentId(student.getId());
        enrollmentRepository.deleteByStudentId(student.getId());
        studentRepository.delete(student);

        return ResponseEntity.ok(new MessageResponse("Student profile and dependent relational records deleted successfully."));
    }

    @PostMapping("/faculty")
    public ResponseEntity<?> createFaculty(@RequestBody FacultyCreateRequest request) {
        String email = String.valueOf(request.getEmail()).trim().toLowerCase();
        if (facultyRepository.findByEmailIgnoreCase(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Faculty email already exists."));
        }
        if (facultyRepository.findByEmployeeId(request.getEmployeeId()).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Faculty Employee ID already exists."));
        }

        Faculty faculty = Faculty.builder()
                .employeeId(request.getEmployeeId())
                .name(request.getName())
                .email(email)
                .phone(defaultText(request.getPhone(), "+91 94432 12345"))
                .designation(defaultText(request.getDesignation(), "Professor"))
                .departmentId(request.getDepartmentId())
                .build();

        facultyRepository.save(faculty);

        ResponseEntity<?> syncResponse = syncCredentials(email, "StudentPass123", request.getEmployeeId(), "faculty");
        if (!syncResponse.getStatusCode().is2xxSuccessful()) {
            return syncResponse;
        }

        // Programmatically append to OperationsDataSeeder.java
        appendToOperationsSeeder(faculty);

        return ResponseEntity.ok(faculty);
    }

    @DeleteMapping("/faculty/{id}")
    public ResponseEntity<?> deleteFaculty(@PathVariable Long id) {
        Optional<Faculty> facultyOpt = facultyRepository.findById(id);
        if (facultyOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Faculty not found."));
        }

        Faculty faculty = facultyOpt.get();
        facultyRepository.delete(faculty);

        return ResponseEntity.ok(new MessageResponse("Faculty profile deleted successfully."));
    }

    private ResponseEntity<?> syncCredentials(String email, String password, String regNo, String role) {
        try {
            String syncUrl = authServiceUrl + "/api/auth/sync";

            Map<String, String> syncRequest = new HashMap<>();
            syncRequest.put("email", email);
            syncRequest.put("password", defaultText(password, "StudentPass123"));
            syncRequest.put("role", role);
            syncRequest.put("registrationNo", regNo);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, String>> entity = new HttpEntity<>(syncRequest, headers);

            ResponseEntity<String> response = restTemplate.postForEntity(syncUrl, entity, String.class);
            if (!response.getStatusCode().is2xxSuccessful()) {
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                        .body(new MessageResponse("User created, but credentials sync failed."));
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("User created, but auth-service credentials sync failed: " + e.getMessage()));
        }
        return ResponseEntity.ok(new MessageResponse("Credentials synced successfully."));
    }

    private Department resolveDepartment(String value) {
        String lookup = defaultText(value, "Computer Science and Engineering");
        return departmentRepository.findByNameIgnoreCase(lookup)
                .or(() -> departmentRepository.findByCodeIgnoreCase(lookup))
                .orElseGet(() -> departmentRepository.findByCodeIgnoreCase("CS")
                        .orElseThrow(() -> new IllegalStateException("Default CS department is missing.")));
    }

    private Semester resolveSemester(String value) {
        String lookup = defaultText(value, "VI");
        return semesterRepository.findByTermIgnoreCase(lookup)
                .orElseGet(() -> semesterRepository.findByTermIgnoreCase("VI")
                        .orElseThrow(() -> new IllegalStateException("Default active semester is missing.")));
    }

    private String generateNextRegistrationNo(String departmentCode) {
        String code = defaultText(departmentCode, "CS").toUpperCase();
        int maxIndex = 44;
        String prefix = "21" + code;
        for (Student student : studentRepository.findAll()) {
            String regNo = String.valueOf(student.getRegNo()).toUpperCase();
            if (!regNo.startsWith(prefix)) {
                continue;
            }
            try {
                int number = Integer.parseInt(regNo.substring(prefix.length()));
                maxIndex = Math.max(maxIndex, number);
            } catch (NumberFormatException ignored) {
                // Ignore registration numbers that do not end in a numeric sequence.
            }
        }
        return prefix + String.format("%03d", maxIndex + 1);
    }

    private String defaultText(String value, String fallback) {
        return value == null || value.trim().isEmpty() ? fallback : value.trim();
    }

    @PostMapping("/courses")
    public ResponseEntity<?> createCourse(@RequestBody Course course) {
        if (course.getCourseCode() == null || course.getCourseCode().trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Course code is required."));
        }
        if (courseRepository.findByCourseCodeIgnoreCase(course.getCourseCode().trim()).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Course code already exists."));
        }
        Course saved = courseRepository.save(course);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/courses/{id}")
    public ResponseEntity<?> updateCourse(@PathVariable Long id, @RequestBody Course courseDetails) {
        Optional<Course> courseOpt = courseRepository.findById(id);
        if (courseOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Course not found."));
        }
        Course course = courseOpt.get();
        course.setCourseCode(courseDetails.getCourseCode());
        course.setTitle(courseDetails.getTitle());
        course.setCredits(courseDetails.getCredits());
        course.setDepartmentId(courseDetails.getDepartmentId());
        course.setSemester(courseDetails.getSemester());
        Course updated = courseRepository.save(course);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/courses/{id}")
    public ResponseEntity<?> deleteCourse(@PathVariable Long id) {
        Optional<Course> courseOpt = courseRepository.findById(id);
        if (courseOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Course not found."));
        }
        courseRepository.delete(courseOpt.get());
        return ResponseEntity.ok(new MessageResponse("Course deleted successfully."));
    }

    private void appendToOperationsSeeder(Student student, String departmentCode, String semesterTerm, String sectionName) {
        try {
            java.io.File seederFile = locateSeederFile("OperationsDataSeeder.java");
            if (seederFile == null || !seederFile.exists()) {
                return;
            }

            String content = java.nio.file.Files.readString(seederFile.toPath());

            if (content.contains("\"" + student.getRegNo() + "\"") || content.contains("\"" + student.getEmail() + "\"")) {
                return;
            }

            int runIndex = content.indexOf("public void run(");
            if (runIndex == -1) return;

            int braceCount = 0;
            int insertIndex = -1;
            for (int i = runIndex; i < content.length(); i++) {
                char c = content.charAt(i);
                if (c == '{') {
                    braceCount++;
                } else if (c == '}') {
                    braceCount--;
                    if (braceCount == 0) {
                        insertIndex = i;
                        break;
                    }
                }
            }

            if (insertIndex != -1) {
                String indent = "        ";
                String codeString = "\n" +
                    indent + String.format("seedStudent(\"%s\", \"%s\", \"%s\", \"%s\", \"%s\",\n",
                        student.getRegNo(), student.getName(), student.getEmail(), student.getPhone(), student.getAddress()) +
                    indent + indent + String.format("departmentRepository.findByCodeIgnoreCase(\"%s\").map(Department::getId).orElse(1L),\n", departmentCode) +
                    indent + indent + String.format("semesterRepository.findByTermIgnoreCase(\"%s\").map(Semester::getId).orElse(1L),\n", semesterTerm) +
                    indent + indent + "courseRepository.findAll().stream().findFirst().map(Course::getId).orElse(1L),\n" +
                    indent + indent + String.format("\"%s\");\n", sectionName) +
                    indent + String.format("seedStudentGrades(\"%s\");\n", student.getRegNo()) +
                    indent + String.format("seedStudentAttendance(\"%s\");\n", student.getRegNo());

                String newContent = content.substring(0, insertIndex) + codeString + content.substring(insertIndex);
                java.nio.file.Files.writeString(seederFile.toPath(), newContent);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void appendToOperationsSeeder(Faculty faculty) {
        try {
            java.io.File seederFile = locateSeederFile("OperationsDataSeeder.java");
            if (seederFile == null || !seederFile.exists()) {
                return;
            }

            String content = java.nio.file.Files.readString(seederFile.toPath());

            if (content.contains("\"" + faculty.getEmployeeId() + "\"") || content.contains("\"" + faculty.getEmail() + "\"")) {
                return;
            }

            int runIndex = content.indexOf("public void run(");
            if (runIndex == -1) return;

            int braceCount = 0;
            int insertIndex = -1;
            for (int i = runIndex; i < content.length(); i++) {
                char c = content.charAt(i);
                if (c == '{') {
                    braceCount++;
                } else if (c == '}') {
                    braceCount--;
                    if (braceCount == 0) {
                        insertIndex = i;
                        break;
                    }
                }
            }

            if (insertIndex != -1) {
                String indent = "        ";
                String codeString = "\n" +
                    indent + String.format("seedFaculty(\"%s\", \"%s\", \"%s\", \"%s\", \"%s\",\n",
                        faculty.getEmployeeId(), faculty.getName(), faculty.getEmail(), faculty.getPhone(), faculty.getDesignation()) +
                    indent + indent + "departmentRepository.findById(" + faculty.getDepartmentId() + "L).map(Department::getId).orElse(1L));\n";

                String newContent = content.substring(0, insertIndex) + codeString + content.substring(insertIndex);
                java.nio.file.Files.writeString(seederFile.toPath(), newContent);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private java.io.File locateSeederFile(String filename) {
        java.io.File current = new java.io.File(".").getAbsoluteFile();
        while (current != null) {
            java.io.File backend = new java.io.File(current, "backend");
            if (backend.exists() && backend.isDirectory()) {
                java.io.File found = findFileOnlyInSrc(backend, filename);
                if (found != null) return found;
            }
            java.io.File src = new java.io.File(current, "src");
            if (src.exists() && src.isDirectory()) {
                java.io.File found = findFileOnlyInSrc(src, filename);
                if (found != null) return found;
            }
            current = current.getParentFile();
        }
        return null;
    }

    private java.io.File findFileOnlyInSrc(java.io.File dir, String filename) {
        if (dir == null || !dir.exists()) return null;
        String name = dir.getName();
        if (name.equals("target") || name.equals("node_modules") || name.equals(".git") || name.equals("dist") || name.equals("build")) {
            return null;
        }
        if (dir.isFile()) {
            return name.equals(filename) ? dir : null;
        }
        java.io.File[] files = dir.listFiles();
        if (files == null) return null;
        for (java.io.File f : files) {
            java.io.File found = findFileOnlyInSrc(f, filename);
            if (found != null) return found;
        }
        return null;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StudentCreateRequest {
        private String name;
        private String email;
        private String password;
        private String phone;
        private String address;
        private String department;
        private String semester;
        private String section;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FacultyCreateRequest {
        private String employeeId;
        private String name;
        private String email;
        private String phone;
        private String designation;
        private Long departmentId;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MessageResponse {
        private String message;
    }
}
