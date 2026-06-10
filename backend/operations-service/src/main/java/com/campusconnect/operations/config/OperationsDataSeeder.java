package com.campusconnect.operations.config;

import com.campusconnect.operations.model.*;
import com.campusconnect.operations.repository.*;
import com.campusconnect.operations.service.StudentGradesService;
import com.campusconnect.operations.service.StudentAttendanceService;
import com.campusconnect.operations.service.UniversityProjectionService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

@Component
@ConditionalOnProperty(prefix = "app", name = "seed", havingValue = "true", matchIfMissing = true)
public class OperationsDataSeeder implements CommandLineRunner {
    private final DepartmentRepository departmentRepository;
    private final SemesterRepository semesterRepository;
    private final GradeRepository gradeRepository;
    private final FacultyRepository facultyRepository;
    private final CourseRepository courseRepository;
    private final SectionRepository sectionRepository;
    private final TimetableRepository timetableRepository;
    private final StudentRepository studentRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final AssignmentRepository assignmentRepository;
    private final AttendanceLogRepository attendanceLogRepository;
    private final UniversityProjectionService projectionService;
    private final StudentGradesService studentGradesService;
    private final StudentAttendanceService studentAttendanceService;
    private final CalendarEventRepository calendarEventRepository;

    public OperationsDataSeeder(
            DepartmentRepository departmentRepository,
            SemesterRepository semesterRepository,
            GradeRepository gradeRepository,
            FacultyRepository facultyRepository,
            CourseRepository courseRepository,
            SectionRepository sectionRepository,
            TimetableRepository timetableRepository,
            StudentRepository studentRepository,
            CourseEnrollmentRepository enrollmentRepository,
            AssignmentRepository assignmentRepository,
            AttendanceLogRepository attendanceLogRepository,
            UniversityProjectionService projectionService,
            StudentGradesService studentGradesService,
            StudentAttendanceService studentAttendanceService,
            CalendarEventRepository calendarEventRepository
    ) {
        this.departmentRepository = departmentRepository;
        this.semesterRepository = semesterRepository;
        this.gradeRepository = gradeRepository;
        this.facultyRepository = facultyRepository;
        this.courseRepository = courseRepository;
        this.sectionRepository = sectionRepository;
        this.timetableRepository = timetableRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.assignmentRepository = assignmentRepository;
        this.attendanceLogRepository = attendanceLogRepository;
        this.projectionService = projectionService;
        this.studentGradesService = studentGradesService;
        this.studentAttendanceService = studentAttendanceService;
        this.calendarEventRepository = calendarEventRepository;
    }

    @Override
    public void run(String... args) {
        Department cs = seedDepartment("CS", "Computer Science and Engineering", 2005);
        seedDepartment("EE", "Electrical Engineering", 2007);
        seedDepartment("ME", "Mechanical Engineering", 2009);

        Semester vi = seedSemester("2025-2026", "VI", "Active");
        Semester iv = seedSemester("2025-2026", "IV", "Active");

        seedGrade("A+", "4.00", 90);
        seedGrade("A", "3.70", 80);
        seedGrade("A-", "3.30", 75);
        seedGrade("B+", "3.00", 70);
        seedGrade("B", "2.70", 60);
        seedGrade("B-", "2.30", 50);
        seedGrade("C+", "2.00", 45);
        seedGrade("C", "1.70", 40);
        seedGrade("D", "1.00", 35);
        Grade failingGrade = seedGrade("F", "0.00", 0);

        Faculty faculty = seedFaculty("FAC001", "Faculty 1", "faculty1@campus.edu",
                "+91 94432 12345", "Professor", cs.getId());
        Faculty faculty2 = seedFaculty("FAC002", "Faculty 2", "faculty2@campus.edu",
                "+91 94432 54321", "Associate Professor", cs.getId());
        Faculty faculty3 = seedFaculty("FAC003", "Faculty 3", "faculty3@campus.edu",
                "+91 94432 99999", "Assistant Professor", cs.getId());

        List<Course> courses = List.of(
                seedCourse("AI-501", "Artificial Intelligence part- 01", 4, cs.getId(), "VI"),
                seedCourse("ASW-502", "Agile Software", 3, cs.getId(), "VI"),
                seedCourse("DS-503", "Data Structures", 4, cs.getId(), "VI"),
                seedCourse("GC-504", "Green Computing", 3, cs.getId(), "VI"),
                seedCourse("MERN-505", "MERN Stack Development", 2, cs.getId(), "VI"),
                seedCourse("TOC-506", "Theory of Computation", 3, cs.getId(), "VI")
        );

        for (int i = 0; i < courses.size(); i++) {
            Course course = courses.get(i);
            Long facId = (i == 1 || i == 3) ? faculty2.getId() : (i == 4 ? faculty3.getId() : faculty.getId());
            seedSection("A", vi.getId(), course.getId(), facId);
        }

        for (int i = 0; i < courses.size(); i++) {
            Course course = courses.get(i);
            Long facId = (i == 1 || i == 3) ? faculty2.getId() : (i == 4 ? faculty3.getId() : faculty.getId());
            seedSection("B", iv.getId(), course.getId(), facId);
        }

        seedTimetableRows();

        Student mythreyan = seedStudent("21CS045", "Mythreyan", "mythreyan@university.edu",
                "+91 98765 24110", "Hostel C, Room 214, Northbridge University Campus",
                cs.getId(), vi.getId(), courses.get(0).getId(), "A");
        Student sajahan = seedStudent("21CS046", "Sajahan", "sajahan@campus.edu",
                "+91 98765 24000", "Northbridge University Campus",
                cs.getId(), iv.getId(), courses.get(0).getId(), "B");
        Student student1 = seedStudent("STU001", "Student 1", "student1@campus.edu",
                "+91 98765 11111", "Hostel A, Northbridge University Campus",
                cs.getId(), vi.getId(), courses.get(0).getId(), "A");
        Student student2 = seedStudent("STU002", "Student 2", "student2@campus.edu",
                "+91 98765 22222", "Hostel B, Northbridge University Campus",
                cs.getId(), vi.getId(), courses.get(0).getId(), "A");

        seedEnrollments(mythreyan, vi, "A", List.of(
                marks(courses.get(0), 0, 0, 0, 0),
                marks(courses.get(1), 0, 0, 0, 0),
                marks(courses.get(2), 0, 0, 0, 0),
                marks(courses.get(3), 0, 0, 0, 0),
                marks(courses.get(4), 0, 0, 0, 0),
                marks(courses.get(5), 0, 0, 0, 0)
        ), failingGrade.getId());

        seedEnrollments(sajahan, iv, "B", List.of(
                marks(courses.get(0), 0, 0, 0, 0),
                marks(courses.get(1), 0, 0, 0, 0),
                marks(courses.get(2), 0, 0, 0, 0),
                marks(courses.get(3), 0, 0, 0, 0),
                marks(courses.get(4), 0, 0, 0, 0),
                marks(courses.get(5), 0, 0, 0, 0)
        ), failingGrade.getId());

        seedEnrollments(student1, vi, "A", List.of(
                marks(courses.get(0), 0, 0, 0, 0),
                marks(courses.get(1), 0, 0, 0, 0),
                marks(courses.get(2), 0, 0, 0, 0),
                marks(courses.get(3), 0, 0, 0, 0),
                marks(courses.get(4), 0, 0, 0, 0),
                marks(courses.get(5), 0, 0, 0, 0)
        ), failingGrade.getId());

        seedEnrollments(student2, vi, "A", List.of(
                marks(courses.get(0), 0, 0, 0, 0),
                marks(courses.get(1), 0, 0, 0, 0),
                marks(courses.get(2), 0, 0, 0, 0),
                marks(courses.get(3), 0, 0, 0, 0),
                marks(courses.get(4), 0, 0, 0, 0),
                marks(courses.get(5), 0, 0, 0, 0)
        ), failingGrade.getId());

        updateCgpa(mythreyan);
        updateCgpa(sajahan);
        updateCgpa(student1);
        updateCgpa(student2);

        seedAssignments(courses, vi, "A", faculty, faculty2, faculty3);
        seedAssignments(courses, iv, "B", faculty, faculty2, faculty3);
        seedAttendance(mythreyan, vi, "A", faculty, List.of(37, 36, 38, 35, 39, 34), courses);
        seedAttendance(sajahan, iv, "B", faculty, List.of(35, 34, 36, 33, 37, 35), courses);
        seedAttendance(student1, vi, "A", faculty, List.of(38, 35, 37, 36, 38, 35), courses);
        seedAttendance(student2, vi, "A", faculty, List.of(36, 37, 35, 38, 34, 39), courses);

        // Seed initial StudentGrades documents
        seedStudentGrades("21CS045");
        seedStudentGrades("21CS046");
        seedStudentGrades("STU001");
        seedStudentGrades("STU002");

        // Seed initial StudentAttendance documents
        seedStudentAttendance("21CS045");
        seedStudentAttendance("21CS046");
        seedStudentAttendance("STU001");
        seedStudentAttendance("STU002");

        // Seed calendar events
        seedCalendarEvents();
    }

    private void seedStudentGrades(String studentId) {
        try {
            studentGradesService.getOrCreateGrades(studentId);
        } catch (Exception e) {
            // Ignore seeder exceptions
        }
    }

    private void seedStudentAttendance(String studentId) {
        try {
            StudentAttendance existing = studentAttendanceService.getOrCreateAttendance(studentId);
            boolean isAllZero = existing.getCourses() == null || existing.getCourses().isEmpty() ||
                    existing.getCourses().stream().allMatch(c -> c.getHeld() == null || c.getHeld() == 0);
            if (isAllZero) {
                studentAttendanceService.recalculateAttendance(studentId);
            }
        } catch (Exception e) {
            // Ignore seeder exceptions
        }
    }

    private Department seedDepartment(String code, String name, int year) {
        return departmentRepository.findByCodeIgnoreCase(code).orElseGet(() ->
                departmentRepository.save(Department.builder()
                        .code(code)
                        .name(name)
                        .establishedYear(year)
                        .build()));
    }

    private Semester seedSemester(String academicYear, String term, String status) {
        return semesterRepository.findByAcademicYearAndTermIgnoreCase(academicYear, term).orElseGet(() ->
                semesterRepository.save(Semester.builder()
                        .academicYear(academicYear)
                        .term(term)
                        .status(status)
                        .build()));
    }

    private Grade seedGrade(String letter, String point, int minMarks) {
        return gradeRepository.findByLetterIgnoreCase(letter).orElseGet(() ->
                gradeRepository.save(Grade.builder()
                        .letter(letter)
                        .gradePoint(new BigDecimal(point))
                        .minMarks(minMarks)
                        .build()));
    }

    private Faculty seedFaculty(String employeeId, String name, String email, String phone, String designation, Long departmentId) {
        java.util.Optional<Faculty> existing = facultyRepository.findByEmployeeId(employeeId);
        if (existing.isPresent()) {
            return existing.get();
        }
        Faculty faculty = Faculty.builder()
                .employeeId(employeeId)
                .name(name)
                .email(email)
                .phone(phone)
                .designation(designation)
                .departmentId(departmentId)
                .build();
        return facultyRepository.save(faculty);
    }

    private Course seedCourse(String code, String title, int credits, Long departmentId, String semester) {
        return courseRepository.findByCourseCodeIgnoreCase(code).map(course -> {
            if (course.getSemester() == null) {
                course.setSemester(semester);
                return courseRepository.save(course);
            }
            return course;
        }).orElseGet(() ->
                courseRepository.save(Course.builder()
                        .courseCode(code)
                        .title(title)
                        .credits(credits)
                        .departmentId(departmentId)
                        .semester(semester)
                        .build()));
    }

    private Section seedSection(String name, Long semesterId, Long courseId, Long facultyId) {
        return sectionRepository.findByCourseIdAndSemesterIdAndSectionNameIgnoreCase(courseId, semesterId, name)
                .stream().findFirst()
                .orElseGet(() -> sectionRepository.save(Section.builder()
                        .sectionName(name)
                        .semesterId(semesterId)
                        .courseId(courseId)
                        .facultyId(facultyId)
                        .build()));
    }

    private Student seedStudent(String regNo, String name, String email, String phone, String address,
                                Long departmentId, Long semesterId, Long firstCourseId, String sectionName) {
        java.util.Optional<Student> existing = studentRepository.findByRegNo(regNo);
        if (existing.isPresent()) {
            return existing.get();
        }
        Section section = sectionRepository.findByCourseIdAndSemesterIdAndSectionNameIgnoreCase(
                firstCourseId,
                semesterId,
                sectionName
        ).stream().findFirst().orElseThrow();
        Student student = Student.builder()
                .regNo(regNo)
                .name(name)
                .email(email)
                .phone(phone)
                .address(address)
                .departmentId(departmentId)
                .semesterId(semesterId)
                .sectionId(section.getId())
                .cgpa(BigDecimal.ZERO.setScale(2))
                .build();
        return studentRepository.save(student);
    }

    private MarkSeed marks(Course course, int cia1, int cia2, int assignment, int endTerm) {
        return new MarkSeed(course, cia1, cia2, assignment, endTerm);
    }

    private void seedEnrollments(Student student, Semester semester, String sectionName, List<MarkSeed> seeds, Long fallbackGradeId) {
        if (!enrollmentRepository.findByStudentId(student.getId()).isEmpty()) {
            return;
        }
        for (MarkSeed seed : seeds) {
            Section section = sectionRepository.findByCourseIdAndSemesterIdAndSectionNameIgnoreCase(
                    seed.course().getId(),
                    semester.getId(),
                    sectionName
            ).stream().findFirst().orElseThrow();
            int total = seed.cia1() + seed.cia2() + seed.assignment() + seed.endTerm();
            Grade grade = projectionService.resolveGrade(total);
            enrollmentRepository.save(CourseEnrollment.builder()
                    .studentId(student.getId())
                    .sectionId(section.getId())
                    .cia1(seed.cia1())
                    .cia2(seed.cia2())
                    .assignment(seed.assignment())
                    .endTerm(seed.endTerm())
                    .total(total)
                    .gradeId(grade != null ? grade.getId() : fallbackGradeId)
                    .progress(total)
                    .build());
        }
    }

    private void updateCgpa(Student student) {
        student.setCgpa(projectionService.calculateStudentCgpa(student.getId()));
        studentRepository.save(student);
    }

    private void seedAssignments(List<Course> courses, Semester semester, String sectionName,
                                 Faculty faculty, Faculty faculty2, Faculty faculty3) {
        seedAssignment("Artificial Intelligence Research Paper and Implementation", courses.get(0), semester, sectionName,
                LocalDate.of(2026, 5, 29), faculty.getId());
        seedAssignment("Agile Software Project Report", courses.get(1), semester, sectionName,
                LocalDate.of(2026, 5, 30), faculty2.getId());
        seedAssignment("Data Structures and Algorithms Assignment", courses.get(2), semester, sectionName,
                LocalDate.of(2026, 6, 2), faculty.getId());
        seedAssignment("MERN Stack Practice Build", courses.get(4), semester, sectionName,
                LocalDate.of(2026, 6, 8), faculty3.getId());
    }

    private void seedAssignment(String title, Course course, Semester semester, String sectionName, LocalDate dueDate, Long facultyId) {
        Section section = sectionRepository.findByCourseIdAndSemesterIdAndSectionNameIgnoreCase(
                course.getId(),
                semester.getId(),
                sectionName
        ).stream().findFirst().orElseThrow();
        Assignment assignment = assignmentRepository.findByTitleAndSectionId(title, section.getId())
                .orElseGet(Assignment::new);
        assignment.setTitle(title);
        assignment.setSectionId(section.getId());
        assignment.setDueDate(dueDate.atTime(23, 59, 59));
        assignment.setCreatedByFacultyId(facultyId);
        assignmentRepository.save(assignment);
    }

    private void seedAttendance(Student student, Semester semester, String sectionName, Faculty faculty,
                                List<Integer> presentCounts, List<Course> courses) {
        if (!attendanceLogRepository.findByStudentId(student.getId()).isEmpty()) {
            return;
        }

        int heldCount = 40;
        for (int courseIndex = 0; courseIndex < courses.size(); courseIndex++) {
            Section section = sectionRepository.findByCourseIdAndSemesterIdAndSectionNameIgnoreCase(
                    courses.get(courseIndex).getId(),
                    semester.getId(),
                    sectionName
            ).stream().findFirst().orElseThrow();
            int presentCount = presentCounts.get(courseIndex);
            for (int day = 1; day <= heldCount; day++) {
                attendanceLogRepository.save(AttendanceLog.builder()
                        .studentId(student.getId())
                        .sectionId(section.getId())
                        .logDate(LocalDate.now().minusDays(heldCount - day))
                        .timeSlot("09:00 AM - 10:00 AM")
                        .status(day <= presentCount ? "P" : "A")
                        .markedByFacultyId(faculty.getId())
                        .build());
            }
        }
    }

    private void seedTimetableRows() {
        if (timetableRepository.count() > 0) {
            return;
        }
        List<Section> sections = sectionRepository.findAll();
        for (int i = 0; i < Math.min(6, sections.size()); i++) {
            timetableRepository.save(Timetable.builder()
                    .sectionId(sections.get(i).getId())
                    .dayOfWeek(List.of("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Monday").get(i))
                    .timeSlot(List.of(
                            "09:00 AM - 10:00 AM",
                            "10:00 AM - 11:00 AM",
                            "11:00 AM - 12:00 PM",
                            "12:00 PM - 01:00 PM",
                            "02:00 PM - 03:00 PM",
                            "03:00 PM - 04:00 PM"
                    ).get(i))
                    .classroom("LHC-" + (101 + i))
                    .build());
        }
    }

    private void seedCalendarEvents() {
        if (calendarEventRepository.count() == 0) {
            calendarEventRepository.save(CalendarEvent.builder()
                    .title("Semester Registration")
                    .description("Online course registration and fee payment for all semesters.")
                    .date(LocalDate.of(2026, 6, 1))
                    .type("academic")
                    .build());
            calendarEventRepository.save(CalendarEvent.builder()
                    .title("Mid-Term Examinations")
                    .description("Mid-semester evaluations for all courses.")
                    .date(LocalDate.of(2026, 7, 15))
                    .type("examination")
                    .build());
            calendarEventRepository.save(CalendarEvent.builder()
                    .title("Independence Day")
                    .description("National holiday - campus will remain closed.")
                    .date(LocalDate.of(2026, 8, 15))
                    .type("holiday")
                    .build());
            calendarEventRepository.save(CalendarEvent.builder()
                    .title("End-Term Practical Exams")
                    .description("Lab evaluations and project reviews.")
                    .date(LocalDate.of(2026, 9, 20))
                    .type("examination")
                    .build());
            calendarEventRepository.save(CalendarEvent.builder()
                    .title("End-Term Theory Exams")
                    .description("Written examinations for all theory courses.")
                    .date(LocalDate.of(2026, 10, 5))
                    .type("examination")
                    .build());
            calendarEventRepository.save(CalendarEvent.builder()
                    .title("Semester Break")
                    .description("Break between semesters.")
                    .date(LocalDate.of(2026, 10, 25))
                    .type("academic")
                    .build());
        }
    }

    private record MarkSeed(Course course, int cia1, int cia2, int assignment, int endTerm) {
    }
}
