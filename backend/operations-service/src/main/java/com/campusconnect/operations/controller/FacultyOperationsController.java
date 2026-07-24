package com.campusconnect.operations.controller;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/faculty")
public class FacultyOperationsController {

    private final FacultyRepository facultyRepository;
    private final SectionRepository sectionRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final TimetableRepository timetableRepository;
    private final ScheduleRepository scheduleRepository;
    private final AnnouncementRepository announcementRepository;
    private final CalendarEventRepository calendarEventRepository;
    private final StudyMaterialRepository studyMaterialRepository;
    private final CourseRepository courseRepository;
    private final com.campusconnect.operations.service.MongoSequenceService sequenceService;
    private final Path fileStorageLocation;

    public FacultyOperationsController(
            FacultyRepository facultyRepository,
            SectionRepository sectionRepository,
            CourseEnrollmentRepository enrollmentRepository,
            TimetableRepository timetableRepository,
            ScheduleRepository scheduleRepository,
            AnnouncementRepository announcementRepository,
            CalendarEventRepository calendarEventRepository,
            StudyMaterialRepository studyMaterialRepository,
            CourseRepository courseRepository,
            com.campusconnect.operations.service.MongoSequenceService sequenceService
    ) {
        this.facultyRepository = facultyRepository;
        this.sectionRepository = sectionRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.timetableRepository = timetableRepository;
        this.scheduleRepository = scheduleRepository;
        this.announcementRepository = announcementRepository;
        this.calendarEventRepository = calendarEventRepository;
        this.studyMaterialRepository = studyMaterialRepository;
        this.courseRepository = courseRepository;
        this.sequenceService = sequenceService;
        this.fileStorageLocation = Paths.get("uploads").toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where the uploaded files will be stored.", ex);
        }
    }

    private String getAuthenticatedEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private Faculty getAuthenticatedFaculty() {
        String email = getAuthenticatedEmail();
        return facultyRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RuntimeException("Faculty profile not found for email: " + email));
    }

    // ==========================================
    // STEP 3 - DASHBOARD INTEGRATION
    // ==========================================
    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboardData() {
        Faculty faculty;
        try {
            faculty = getAuthenticatedFaculty();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new MessageResponse(e.getMessage()));
        }

        List<Section> sections = sectionRepository.findByFacultyId(faculty.getId());
        List<Long> sectionIds = sections.stream().map(Section::getId).toList();

        // 1. Assigned Classes (distinct courses count)
        int assignedClasses = (int) sections.stream()
                .map(Section::getCourseId)
                .distinct()
                .count();

        // 2. Total Students (Unique students under faculty sections)
        long totalStudents = 0;
        List<CourseEnrollment> enrollments = new ArrayList<>();
        if (!sectionIds.isEmpty()) {
            enrollments = enrollmentRepository.findBySectionIdIn(sectionIds);
            totalStudents = enrollments.stream()
                    .map(CourseEnrollment::getStudentId)
                    .distinct()
                    .count();
        }

        // 3. Upcoming Lectures (today's future lectures)
        long upcomingLectures = 0;
        String todayDay = LocalDate.now().getDayOfWeek().name();
        todayDay = todayDay.substring(0, 1).toUpperCase() + todayDay.substring(1).toLowerCase();
        if (!sectionIds.isEmpty()) {
            List<Timetable> todaySlots = timetableRepository.findBySectionIdInAndDayOfWeek(sectionIds, todayDay);
            upcomingLectures = todaySlots.stream()
                    .filter(slot -> isFutureTime(slot.getTimeSlot()))
                    .count();
        }

        // Stats format matching frontend expected array
        List<Map<String, String>> stats = List.of(
                Map.of("label", "Assigned Classes", "value", String.valueOf(assignedClasses), "note", "Current semester"),
                Map.of("label", "Total Students", "value", String.valueOf(totalStudents), "note", "Across all sections"),
                Map.of("label", "Upcoming Lectures", "value", String.valueOf(upcomingLectures), "note", "Today")
        );

        // Fetch recent announcements
        List<Announcement> recentAnnouncements = announcementRepository.findByFacultyId(faculty.getId());
        // Sort by id desc (newest first)
        recentAnnouncements.sort((a, b) -> b.getId().compareTo(a.getId()));
        if (recentAnnouncements.size() > 5) {
            recentAnnouncements = recentAnnouncements.subList(0, 5);
        }

        // Fetch today's schedules
        final String currentDay = todayDay;
        List<Schedule> todaySchedules = scheduleRepository.findByFacultyId(faculty.getId()).stream()
                .filter(s -> s.getLectureDate() != null && s.getLectureDate().equalsIgnoreCase(currentDay))
                .toList();

        // Fetch academic calendar events
        List<CalendarEvent> calendarEvents = calendarEventRepository.findAll();

        Map<String, Object> response = new HashMap<>();
        response.put("stats", stats);
        response.put("todaySchedule", todaySchedules);
        response.put("recentAnnouncements", recentAnnouncements);
        response.put("academicCalendar", calendarEvents);

        return ResponseEntity.ok(response);
    }

    private boolean isFutureTime(String timeSlot) {
        try {
            if (timeSlot == null || !timeSlot.contains("-")) return true;
            String[] parts = timeSlot.split("-");
            if (parts.length < 2) return true;
            String endStr = parts[1].trim(); // e.g. "10:00 AM" or "12:30 PM"
            
            DateTimeFormatter dtf = DateTimeFormatter.ofPattern("hh:mm a", Locale.US);
            LocalTime endTime = LocalTime.parse(endStr, dtf);
            return endTime.isAfter(LocalTime.now());
        } catch (Exception e) {
            return true;
        }
    }

    // ==========================================
    // STEP 4 - SCHEDULE MODULE
    // ==========================================
    @PostMapping("/schedules")
    public ResponseEntity<?> createSchedule(@RequestBody Schedule schedule) {
        Faculty faculty = getAuthenticatedFaculty();
        schedule.setFacultyId(faculty.getId());
        Schedule saved = scheduleRepository.save(schedule);
        syncScheduleToTimetable(saved, faculty);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/schedules")
    public ResponseEntity<?> getSchedules() {
        Faculty faculty = getAuthenticatedFaculty();
        List<Schedule> list = scheduleRepository.findByFacultyId(faculty.getId());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/schedules/{id}")
    public ResponseEntity<?> getScheduleById(@PathVariable Long id) {
        Faculty faculty = getAuthenticatedFaculty();
        Optional<Schedule> opt = scheduleRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Schedule not found."));
        }
        Schedule s = opt.get();
        if (!s.getFacultyId().equals(faculty.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new MessageResponse("Access Denied."));
        }
        return ResponseEntity.ok(s);
    }

    @PutMapping("/schedules/{id}")
    public ResponseEntity<?> updateSchedule(@PathVariable Long id, @RequestBody Schedule scheduleDetails) {
        Faculty faculty = getAuthenticatedFaculty();
        Optional<Schedule> opt = scheduleRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Schedule not found."));
        }
        Schedule s = opt.get();
        if (!s.getFacultyId().equals(faculty.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new MessageResponse("Access Denied."));
        }

        // Delete old timetable entry first (in case day or time slot has changed)
        deleteTimetableForSchedule(s, faculty);

        s.setSubjectName(scheduleDetails.getSubjectName());
        s.setSection(scheduleDetails.getSection());
        s.setDept(scheduleDetails.getDept());
        s.setYr(scheduleDetails.getYr());
        s.setSemester(scheduleDetails.getSemester());
        s.setRoomNumber(scheduleDetails.getRoomNumber());
        s.setStartTime(scheduleDetails.getStartTime());
        s.setEndTime(scheduleDetails.getEndTime());
        s.setLectureDate(scheduleDetails.getLectureDate());
        s.setStatus(scheduleDetails.getStatus());

        Schedule updated = scheduleRepository.save(s);
        syncScheduleToTimetable(updated, faculty);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/schedules/{id}")
    public ResponseEntity<?> deleteSchedule(@PathVariable Long id) {
        Faculty faculty = getAuthenticatedFaculty();
        Optional<Schedule> opt = scheduleRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Schedule not found."));
        }
        Schedule s = opt.get();
        if (!s.getFacultyId().equals(faculty.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new MessageResponse("Access Denied."));
        }
        deleteTimetableForSchedule(s, faculty);
        scheduleRepository.delete(s);
        return ResponseEntity.ok(new MessageResponse("Schedule deleted successfully."));
    }

    private void deleteTimetableForSchedule(Schedule s, Faculty faculty) {
        try {
            Optional<Course> optCourse = courseRepository.findAll().stream()
                    .filter(c -> c.getTitle().trim().equalsIgnoreCase(s.getSubjectName().trim()))
                    .findFirst();
            if (optCourse.isPresent()) {
                Optional<Section> optSection = sectionRepository.findByFacultyId(faculty.getId()).stream()
                        .filter(sec -> sec.getCourseId().equals(optCourse.get().getId()))
                        .filter(sec -> {
                            if (StringUtils.hasText(s.getSection())) {
                                return sec.getSectionName().equalsIgnoreCase(s.getSection().trim());
                            }
                            return true;
                        })
                        .findFirst();
                if (optSection.isPresent()) {
                    String timeSlotStr = s.getStartTime() + " - " + s.getEndTime();
                    timetableRepository.findBySectionId(optSection.get().getId()).stream()
                            .filter(t -> t.getDayOfWeek().equalsIgnoreCase(s.getLectureDate()) 
                                    && t.getTimeSlot().equalsIgnoreCase(timeSlotStr))
                            .findFirst()
                            .ifPresent(timetableRepository::delete);
                }
            }
        } catch (Exception e) {
            System.err.println("Warning: failed to delete timetable entry: " + e.getMessage());
        }
    }

    private void syncScheduleToTimetable(Schedule s, Faculty faculty) {
        try {
            Optional<Course> optCourse = courseRepository.findAll().stream()
                    .filter(c -> c.getTitle().trim().equalsIgnoreCase(s.getSubjectName().trim()))
                    .findFirst();
            if (optCourse.isPresent()) {
                Optional<Section> optSection = sectionRepository.findByFacultyId(faculty.getId()).stream()
                        .filter(sec -> sec.getCourseId().equals(optCourse.get().getId()))
                        .filter(sec -> {
                            if (StringUtils.hasText(s.getSection())) {
                                return sec.getSectionName().equalsIgnoreCase(s.getSection().trim());
                            }
                            return true;
                        })
                        .findFirst();
                if (optSection.isPresent()) {
                    Long sectionId = optSection.get().getId();
                    String timeSlotStr = s.getStartTime() + " - " + s.getEndTime();
                    Optional<Timetable> optTimetable = timetableRepository.findBySectionId(sectionId).stream()
                            .filter(t -> t.getDayOfWeek().equalsIgnoreCase(s.getLectureDate()) 
                                    && t.getTimeSlot().equalsIgnoreCase(timeSlotStr))
                            .findFirst();
                    
                    Timetable timetable;
                    if (optTimetable.isPresent()) {
                        timetable = optTimetable.get();
                    } else {
                        timetable = new Timetable();
                        timetable.setId(sequenceService.next("timetable"));
                        timetable.setSectionId(sectionId);
                        timetable.setDayOfWeek(s.getLectureDate());
                        timetable.setTimeSlot(timeSlotStr);
                    }
                    timetable.setClassroom(s.getRoomNumber());
                    timetableRepository.save(timetable);
                }
            }
        } catch (Exception e) {
            System.err.println("Warning: failed to sync schedule to timetable: " + e.getMessage());
        }
    }

    // ==========================================
    // STEP 5 - ANNOUNCEMENTS MODULE
    // ==========================================
    @PostMapping("/announcements")
    public ResponseEntity<?> createAnnouncement(@RequestBody Announcement announcement) {
        Faculty faculty = getAuthenticatedFaculty();
        announcement.setFacultyId(faculty.getId());
        Announcement saved = announcementRepository.save(announcement);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/announcements")
    public ResponseEntity<?> getAnnouncements() {
        Faculty faculty = getAuthenticatedFaculty();
        List<Announcement> list = announcementRepository.findByFacultyId(faculty.getId());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/announcements/{id}")
    public ResponseEntity<?> getAnnouncementById(@PathVariable Long id) {
        Faculty faculty = getAuthenticatedFaculty();
        Optional<Announcement> opt = announcementRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Announcement not found."));
        }
        Announcement a = opt.get();
        if (!a.getFacultyId().equals(faculty.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new MessageResponse("Access Denied."));
        }
        return ResponseEntity.ok(a);
    }

    @PutMapping("/announcements/{id}")
    public ResponseEntity<?> updateAnnouncement(@PathVariable Long id, @RequestBody Announcement announcementDetails) {
        Faculty faculty = getAuthenticatedFaculty();
        Optional<Announcement> opt = announcementRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Announcement not found."));
        }
        Announcement a = opt.get();
        if (!a.getFacultyId().equals(faculty.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new MessageResponse("Access Denied."));
        }

        a.setTitle(announcementDetails.getTitle());
        a.setDescription(announcementDetails.getDescription());
        a.setDepartment(announcementDetails.getDepartment());

        Announcement updated = announcementRepository.save(a);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/announcements/{id}")
    public ResponseEntity<?> deleteAnnouncement(@PathVariable Long id) {
        Faculty faculty = getAuthenticatedFaculty();
        Optional<Announcement> opt = announcementRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Announcement not found."));
        }
        Announcement a = opt.get();
        if (!a.getFacultyId().equals(faculty.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new MessageResponse("Access Denied."));
        }
        announcementRepository.delete(a);
        return ResponseEntity.ok(new MessageResponse("Announcement deleted successfully."));
    }

    // ==========================================
    // STEP 6 - ACADEMIC CALENDAR
    // ==========================================
    @PostMapping("/calendar")
    public ResponseEntity<?> createCalendarEvent(@RequestBody CalendarEvent event) {
        CalendarEvent saved = calendarEventRepository.save(event);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/calendar")
    public ResponseEntity<?> getCalendarEvents() {
        return ResponseEntity.ok(calendarEventRepository.findAll());
    }

    @GetMapping("/calendar/{id}")
    public ResponseEntity<?> getCalendarEventById(@PathVariable Long id) {
        Optional<CalendarEvent> opt = calendarEventRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Calendar event not found."));
        }
        return ResponseEntity.ok(opt.get());
    }

    @PutMapping("/calendar/{id}")
    public ResponseEntity<?> updateCalendarEvent(@PathVariable Long id, @RequestBody CalendarEvent eventDetails) {
        Optional<CalendarEvent> opt = calendarEventRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Calendar event not found."));
        }
        CalendarEvent e = opt.get();
        e.setTitle(eventDetails.getTitle());
        e.setDescription(eventDetails.getDescription());
        e.setEventDate(eventDetails.getEventDate());
        e.setEventType(eventDetails.getEventType());
        e.setDate(eventDetails.getEventDate());
        e.setType(eventDetails.getEventType());

        CalendarEvent updated = calendarEventRepository.save(e);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/calendar/{id}")
    public ResponseEntity<?> deleteCalendarEvent(@PathVariable Long id) {
        Optional<CalendarEvent> opt = calendarEventRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Calendar event not found."));
        }
        calendarEventRepository.delete(opt.get());
        return ResponseEntity.ok(new MessageResponse("Calendar event deleted successfully."));
    }

    // ==========================================
    // STEP 7 - STUDY MATERIALS
    // ==========================================
    @PostMapping("/materials")
    public ResponseEntity<?> uploadMaterial(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "subject", required = false) String subject,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "courseCode", required = false) String courseCode,
            @RequestParam(value = "courseName", required = false) String courseName,
            @RequestParam(value = "isSyllabus", required = false) Boolean isSyllabus
    ) {
        Faculty faculty;
        try {
            faculty = getAuthenticatedFaculty();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new MessageResponse(e.getMessage()));
        }

        String email = faculty.getEmail();
        String originalFileName = StringUtils.cleanPath(file.getOriginalFilename());

        String fileExtension = "";
        if (originalFileName.contains(".")) {
            fileExtension = originalFileName.substring(originalFileName.lastIndexOf("."));
        }
        String uniqueFileName = UUID.randomUUID().toString() + fileExtension;

        try {
            Path targetLocation = this.fileStorageLocation.resolve(uniqueFileName);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "http://localhost:8082/api/materials/download/" + uniqueFileName;

            // Resolve values for dual-field compatibility
            String finalTitle = StringUtils.hasText(title) ? title : originalFileName;
            String finalSubject = StringUtils.hasText(subject) ? subject : courseCode;
            String finalCourseCode = StringUtils.hasText(courseCode) ? courseCode : subject;
            String finalCourseName = StringUtils.hasText(courseName) ? courseName : finalSubject;
            String finalDescription = StringUtils.hasText(description) ? description : "Course study material";

            boolean syllabusFlag = isSyllabus != null && isSyllabus;

            if (syllabusFlag) {
                // Find existing syllabus for this course and delete them
                List<StudyMaterial> existingSyllabuses = studyMaterialRepository.findByCourseCodeIgnoreCase(finalCourseCode).stream()
                        .filter(m -> m.getIsSyllabus() != null && m.getIsSyllabus())
                        .toList();
                for (StudyMaterial existing : existingSyllabuses) {
                    try {
                        String oldUrl = existing.getFileUrl();
                        String oldUniqueFileName = oldUrl.substring(oldUrl.lastIndexOf("/") + 1);
                        Path oldFilePath = this.fileStorageLocation.resolve(oldUniqueFileName).normalize();
                        Files.deleteIfExists(oldFilePath);
                    } catch (Exception e) {
                        System.err.println("Warning: failed to delete old syllabus file: " + e.getMessage());
                    }
                    studyMaterialRepository.delete(existing);
                }
            }

            StudyMaterial material = StudyMaterial.builder()
                    .facultyId(faculty.getId())
                    .title(finalTitle)
                    .subject(finalSubject)
                    .description(finalDescription)
                    .courseCode(finalCourseCode)
                    .courseName(finalCourseName)
                    .fileName(originalFileName)
                    .fileType(file.getContentType())
                    .fileUrl(fileUrl)
                    .uploadedBy(email)
                    .uploadedAt(LocalDateTime.now())
                    .uploadDate(LocalDateTime.now())
                    .isSyllabus(syllabusFlag)
                    .build();

            StudyMaterial saved = studyMaterialRepository.save(material);
            return ResponseEntity.ok(saved);
        } catch (IOException ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Could not store file. Error: " + ex.getMessage()));
        }
    }

    @GetMapping("/materials")
    public ResponseEntity<?> getMaterials(@RequestParam(value = "courseCode", required = false) String courseCode) {
        Faculty faculty = getAuthenticatedFaculty();
        List<StudyMaterial> list;
        if (StringUtils.hasText(courseCode)) {
            list = studyMaterialRepository.findByCourseCodeIgnoreCase(courseCode).stream()
                    .filter(m -> m.getFacultyId() != null && m.getFacultyId().equals(faculty.getId()))
                    .toList();
        } else {
            list = studyMaterialRepository.findByFacultyId(faculty.getId());
        }
        return ResponseEntity.ok(list);
    }

    @DeleteMapping("/materials/{id}")
    public ResponseEntity<?> deleteMaterial(@PathVariable Long id) {
        Faculty faculty = getAuthenticatedFaculty();
        Optional<StudyMaterial> optMaterial = studyMaterialRepository.findById(id);
        if (optMaterial.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new MessageResponse("Study material not found."));
        }

        StudyMaterial material = optMaterial.get();
        if (material.getFacultyId() != null && !material.getFacultyId().equals(faculty.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new MessageResponse("Access Denied."));
        }

        try {
            String fileUrl = material.getFileUrl();
            String uniqueFileName = fileUrl.substring(fileUrl.lastIndexOf("/") + 1);

            Path filePath = this.fileStorageLocation.resolve(uniqueFileName).normalize();
            Files.deleteIfExists(filePath);

            studyMaterialRepository.deleteById(id);

            return ResponseEntity.ok(new MessageResponse("Study material deleted successfully."));
        } catch (IOException ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new MessageResponse("Could not delete file. Error: " + ex.getMessage()));
        }
    }

    public static class MessageResponse {
        private String message;
        public MessageResponse(String message) { this.message = message; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
    }
}
