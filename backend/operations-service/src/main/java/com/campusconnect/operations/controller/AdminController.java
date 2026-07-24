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
    private final StudentAttendanceRepository studentAttendanceRepository;
    private final StudentGradesRepository studentGradesRepository;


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
            UniversityProjectionService projectionService,
            StudentAttendanceRepository studentAttendanceRepository,
            StudentGradesRepository studentGradesRepository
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
        this.studentAttendanceRepository = studentAttendanceRepository;
        this.studentGradesRepository = studentGradesRepository;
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
        if (request.getName() == null || !request.getName().trim().matches("^[a-zA-Z\\s]+$")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Full Name must contain letters and spaces only."));
        }
        if (request.getEmail() == null || !request.getEmail().trim().matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Please enter a valid university email address."));
        }
        if (request.getPhone() != null && !request.getPhone().trim().isEmpty()) {
            String cleanPhone = request.getPhone().replaceAll("[^0-9]", "");
            if (!request.getPhone().trim().matches("^\\+?[0-9\\s\\-()]+$") || cleanPhone.length() < 10 || cleanPhone.length() > 15) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Please enter a valid phone number (10 to 15 digits)."));
            }
        }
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

        studentAttendanceRepository.findByStudentId(regNo).ifPresent(studentAttendanceRepository::delete);
        studentGradesRepository.findByStudentId(regNo).ifPresent(studentGradesRepository::delete);

        try {
            restTemplate.delete(authServiceUrl + "/api/auth/delete/" + regNo);
        } catch (Exception e) {
            System.err.println("Failed to delete from auth service: " + e.getMessage());
        }
        removeFromOperationsSeeder(regNo);

        return ResponseEntity.ok(new MessageResponse("Student profile and dependent relational records deleted successfully."));
    }

    @PostMapping("/faculty")
    public ResponseEntity<?> createFaculty(@RequestBody FacultyCreateRequest request) {
        if (request.getName() == null || !request.getName().trim().matches("^[a-zA-Z\\s]+$")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Full Name must contain letters and spaces only."));
        }
        if (request.getEmail() == null || !request.getEmail().trim().matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Please enter a valid university email address."));
        }
        if (request.getPhone() != null && !request.getPhone().trim().isEmpty()) {
            String cleanPhone = request.getPhone().replaceAll("[^0-9]", "");
            if (!request.getPhone().trim().matches("^\\+?[0-9\\s\\-()]+$") || cleanPhone.length() < 10 || cleanPhone.length() > 15) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Please enter a valid phone number (10 to 15 digits)."));
            }
        }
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

        ResponseEntity<?> syncResponse = syncCredentials(email, "faculty123", request.getEmployeeId(), "faculty");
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
        String employeeId = faculty.getEmployeeId();
        facultyRepository.delete(faculty);

        try {
            restTemplate.delete(authServiceUrl + "/api/auth/delete/" + employeeId);
        } catch (Exception e) {
            System.err.println("Failed to delete from auth service: " + e.getMessage());
        }
        removeFromOperationsSeeder(employeeId);

        return ResponseEntity.ok(new MessageResponse("Faculty profile deleted successfully."));
    }

    private ResponseEntity<?> syncCredentials(String email, String password, String regNo, String role) {
        try {
            String syncUrl = authServiceUrl + "/api/auth/sync";

            Map<String, String> syncRequest = new HashMap<>();
            syncRequest.put("email", email);

            String defaultPassword = "student123";
            if ("faculty".equalsIgnoreCase(role)) {
                defaultPassword = "faculty123";
            } else if ("admin".equalsIgnoreCase(role)) {
                defaultPassword = "admin123";
            }
            syncRequest.put("password", defaultText(password, defaultPassword));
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
        if (course.getCourseCode() == null || !course.getCourseCode().trim().matches("^[a-zA-Z0-9\\-]+$")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Course code must be alphanumeric (letters, numbers, and hyphens only)."));
        }
        if (course.getCredits() == null || course.getCredits() < 1 || course.getCredits() > 12) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Course credits must be between 1 and 12."));
        }
        if (courseRepository.findByCourseCodeIgnoreCase(course.getCourseCode().trim()).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Course code already exists."));
        }
        Course saved = courseRepository.save(course);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/courses/{id}")
    public ResponseEntity<?> updateCourse(@PathVariable Long id, @RequestBody Course courseDetails) {
        if (courseDetails.getCourseCode() == null || !courseDetails.getCourseCode().trim().matches("^[a-zA-Z0-9\\-]+$")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Course code must be alphanumeric (letters, numbers, and hyphens only)."));
        }
        if (courseDetails.getCredits() == null || courseDetails.getCredits() < 1 || courseDetails.getCredits() > 12) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Course credits must be between 1 and 12."));
        }
        Optional<Course> courseOpt = courseRepository.findById(id);
        if (courseOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Course not found."));
        }
        Course course = courseOpt.get();
        course.setCourseCode(courseDetails.getCourseCode().trim());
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

    private void removeFromOperationsSeeder(String uniqueIdentifier) {
        try {
            java.io.File seederFile = locateSeederFile("OperationsDataSeeder.java");
            if (seederFile == null || !seederFile.exists()) {
                return;
            }

            String content = java.nio.file.Files.readString(seederFile.toPath());
            String newContent = content;

            // Remove enrollments, attendance, and cgpa if student assigned to a variable
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("Student\\s+(\\w+)\\s*=\\s*seedStudent\\(\"" + uniqueIdentifier + "\"").matcher(newContent);
            if (m.find()) {
                String varName = m.group(1);
                newContent = newContent.replaceAll("(?s)\\s*seedEnrollments\\(" + varName + ",.*?\\);", "");
                newContent = newContent.replaceAll("(?s)\\s*updateCgpa\\(" + varName + "\\);", "");
                newContent = newContent.replaceAll("(?s)\\s*seedAttendance\\(" + varName + ",.*?\\);", "");
            }

            // Remove main seedStudent and seedFaculty blocks
            newContent = newContent.replaceAll("(?s)\\s*(?:Student\\s+\\w+\\s*=\\s*)?seedStudent\\(\"" + uniqueIdentifier + "\".*?\\);", "");
            newContent = newContent.replaceAll("(?s)\\s*(?:Faculty\\s+\\w+\\s*=\\s*)?seedFaculty\\(\"" + uniqueIdentifier + "\".*?\\);", "");

            // Remove secondary functions
            newContent = newContent.replaceAll("(?s)\\s*seedStudentGrades\\(\"" + uniqueIdentifier + "\"\\);", "");
            newContent = newContent.replaceAll("(?s)\\s*seedStudentAttendance\\(\"" + uniqueIdentifier + "\"\\);", "");

            java.nio.file.Files.writeString(seederFile.toPath(), newContent);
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

    @PutMapping("/students/{id}")
    public ResponseEntity<?> updateStudent(@PathVariable Long id, @RequestBody StudentUpdateRequest request) {
        Optional<Student> studentOpt = studentRepository.findById(id);
        if (studentOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student not found."));
        }
        Student student = studentOpt.get();
        String oldRegNo = student.getRegNo();
        String newRegNo = request.getReg_no();

        student.setRegNo(newRegNo);
        student.setName(request.getName());
        student.setEmail(request.getEmail().trim().toLowerCase());
        student.setPhone(request.getPhone());
        student.setAddress(request.getAddress());
        student.setDepartmentId(request.getDepartment_id());
        student.setSemesterId(request.getSemester_id());
        student.setSectionId(request.getSection_id());
        studentRepository.save(student);

        // Update StudentAttendance studentId if regNo changed
        if (!oldRegNo.equalsIgnoreCase(newRegNo)) {
            studentAttendanceRepository.findByStudentId(oldRegNo).ifPresent(attendance -> {
                attendance.setStudentId(newRegNo);
                studentAttendanceRepository.save(attendance);
            });
            studentGradesRepository.findByStudentId(oldRegNo).ifPresent(grades -> {
                grades.setStudentId(newRegNo);
                studentGradesRepository.save(grades);
            });
        }

        // Sync credentials in auth-service
        try {
            Map<String, String> syncReq = new HashMap<>();
            syncReq.put("email", student.getEmail());
            syncReq.put("registrationNo", student.getRegNo());

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, String>> entity = new HttpEntity<>(syncReq, headers);

            restTemplate.exchange(
                authServiceUrl + "/api/auth/update/" + oldRegNo,
                HttpMethod.PUT,
                entity,
                String.class
            );
        } catch (Exception e) {
            System.err.println("Failed to update credentials in auth-service: " + e.getMessage());
        }

        // Remove old seeder entry
        removeFromOperationsSeeder(oldRegNo);

        // Append new seeder entry
        String deptCode = departmentRepository.findById(student.getDepartmentId()).map(Department::getCode).orElse("CS");
        String semTerm = semesterRepository.findById(student.getSemesterId()).map(Semester::getTerm).orElse("VI");
        String secName = sectionRepository.findById(student.getSectionId()).map(Section::getSectionName).orElse("A");
        appendToOperationsSeeder(student, deptCode, semTerm, secName);

        return ResponseEntity.ok(projectionService.toStudentProfile(student));
    }

    @PutMapping("/faculty/{id}")
    public ResponseEntity<?> updateFaculty(@PathVariable Long id, @RequestBody FacultyUpdateRequest request) {
        Optional<Faculty> facultyOpt = facultyRepository.findById(id);
        if (facultyOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Faculty not found."));
        }
        Faculty faculty = facultyOpt.get();
        String oldEmployeeId = faculty.getEmployeeId();

        faculty.setEmployeeId(request.getEmployeeId());
        faculty.setName(request.getName());
        faculty.setEmail(request.getEmail().trim().toLowerCase());
        faculty.setPhone(request.getPhone());
        faculty.setDesignation(request.getDesignation());
        faculty.setDepartmentId(request.getDepartmentId());
        facultyRepository.save(faculty);

        // Sync credentials in auth-service
        try {
            Map<String, String> syncReq = new HashMap<>();
            syncReq.put("email", faculty.getEmail());
            syncReq.put("registrationNo", faculty.getEmployeeId());

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, String>> entity = new HttpEntity<>(syncReq, headers);

            restTemplate.exchange(
                authServiceUrl + "/api/auth/update/" + oldEmployeeId,
                HttpMethod.PUT,
                entity,
                String.class
            );
        } catch (Exception e) {
            System.err.println("Failed to update credentials in auth-service: " + e.getMessage());
        }

        // Remove old seeder entry
        removeFromOperationsSeeder(oldEmployeeId);

        // Append new seeder entry
        appendToOperationsSeeder(faculty);

        return ResponseEntity.ok(faculty);
    }

    @PostMapping("/students/{studentId}/enroll")
    public ResponseEntity<?> enrollStudent(@PathVariable Long studentId, @RequestBody Map<String, Long> body) {
        Long courseId = body.get("courseId");
        if (courseId == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("courseId is required."));
        }

        Optional<Student> studentOpt = studentRepository.findById(studentId);
        if (studentOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student not found."));
        }
        Student student = studentOpt.get();

        Optional<Course> courseOpt = courseRepository.findById(courseId);
        if (courseOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Course not found."));
        }

        // Find if already enrolled
        List<Section> courseSections = sectionRepository.findByCourseId(courseId);
        List<Long> sectionIds = courseSections.stream().map(Section::getId).toList();
        List<CourseEnrollment> existingEnrollments = enrollmentRepository.findByStudentId(student.getId()).stream()
                .filter(e -> sectionIds.contains(e.getSectionId()))
                .toList();

        if (!existingEnrollments.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("Student is already enrolled in this course."));
        }

        // Find section for student's semester and section name
        String sectionName = "A";
        if (student.getSectionId() != null) {
            sectionName = sectionRepository.findById(student.getSectionId()).map(Section::getSectionName).orElse("A");
        }

        final String finalSectionName = sectionName;
        Optional<Section> targetSection = courseSections.stream()
                .filter(s -> s.getSemesterId().equals(student.getSemesterId()) && s.getSectionName().equalsIgnoreCase(finalSectionName))
                .findFirst();

        if (targetSection.isEmpty()) {
            targetSection = courseSections.stream()
                    .filter(s -> s.getSemesterId().equals(student.getSemesterId()))
                    .findFirst();
        }

        if (targetSection.isEmpty()) {
            if (!courseSections.isEmpty()) {
                targetSection = Optional.of(courseSections.get(0));
            } else {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("No sections found for this course. Please assign faculty/section first."));
            }
        }

        Long failingGradeId = gradeRepository.findByLetterIgnoreCase("F")
                .map(Grade::getId)
                .orElse(null);

        CourseEnrollment enrollment = CourseEnrollment.builder()
                .studentId(student.getId())
                .sectionId(targetSection.get().getId())
                .cia1(0)
                .cia2(0)
                .assignment(0)
                .endTerm(0)
                .total(0)
                .gradeId(failingGradeId)
                .progress(0)
                .build();

        enrollmentRepository.save(enrollment);

        return ResponseEntity.ok(projectionService.toStudentProfile(student));
    }

    @PostMapping("/students/{studentId}/unenroll")
    public ResponseEntity<?> unenrollStudent(@PathVariable Long studentId, @RequestBody Map<String, Long> body) {
        Long courseId = body.get("courseId");
        if (courseId == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new MessageResponse("courseId is required."));
        }

        Optional<Student> studentOpt = studentRepository.findById(studentId);
        if (studentOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student not found."));
        }
        Student student = studentOpt.get();

        List<Section> courseSections = sectionRepository.findByCourseId(courseId);
        List<Long> sectionIds = courseSections.stream().map(Section::getId).toList();

        List<CourseEnrollment> enrollments = enrollmentRepository.findByStudentId(student.getId()).stream()
                .filter(e -> sectionIds.contains(e.getSectionId()))
                .toList();

        if (enrollments.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Student is not enrolled in this course."));
        }

        enrollmentRepository.deleteAll(enrollments);

        return ResponseEntity.ok(projectionService.toStudentProfile(student));
    }

    @PutMapping("/faculty/{facultyId}/courses")
    public ResponseEntity<?> updateFacultyCourses(@PathVariable Long facultyId, @RequestBody List<Long> courseIds) {
        Optional<Faculty> facultyOpt = facultyRepository.findById(facultyId);
        if (facultyOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Faculty not found."));
        }
        Faculty faculty = facultyOpt.get();

        // 1. Get all sections currently assigned to this faculty
        List<Section> currentSections = sectionRepository.findByFacultyId(facultyId);

        // 2. Clear facultyId from sections of courses not in the new list
        for (Section sec : currentSections) {
            if (!courseIds.contains(sec.getCourseId())) {
                sec.setFacultyId(null);
                sectionRepository.save(sec);
            }
        }

        // 3. Set facultyId to this faculty for all sections of courses in the new list
        for (Long courseId : courseIds) {
            List<Section> courseSections = sectionRepository.findByCourseId(courseId);
            for (Section sec : courseSections) {
                if (!facultyId.equals(sec.getFacultyId())) {
                    sec.setFacultyId(facultyId);
                    sectionRepository.save(sec);
                }
            }
        }

        return ResponseEntity.ok(faculty);
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MessageResponse {
        private String message;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StudentUpdateRequest {
        private String reg_no;
        private String name;
        private String email;
        private String phone;
        private String address;
        private Long department_id;
        private Long semester_id;
        private Long section_id;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FacultyUpdateRequest {
        private String employeeId;
        private String name;
        private String email;
        private String phone;
        private String designation;
        private Long departmentId;
    }
}
