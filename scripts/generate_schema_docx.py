#!/usr/bin/env python3
"""Generate the implemented Campus Connect schema design as a black-and-white Word document."""

from pathlib import Path
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "My schema cc.docx"
LEGACY_OUTPUT = ROOT / "Campus_Connect_Database_Schema_Dictionary.docx"
SCHEMA_TEXT = ROOT / "schemafinal.txt"

TABLES_DATA = [
    {
        "name": "departments",
        "panel": "adm",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("code", "VARCHAR2_10", "UK"),
            ("name", "VARCHAR2_100", ""),
            ("established_year", "NUMBER", ""),
            ("created_at", "TIMESTAMP", ""),
            ("updated_at", "TIMESTAMP", ""),
        ]
    },
    {
        "name": "semesters",
        "panel": "adm",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("academic_year", "VARCHAR2_9", ""),
            ("term", "VARCHAR2_10", ""),
            ("status", "VARCHAR2_15", ""),
            ("created_at", "TIMESTAMP", ""),
        ]
    },
    {
        "name": "grades",
        "panel": "adm",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("letter", "VARCHAR2_2", "UK"),
            ("grade_point", "NUMBER_3_2", ""),
            ("min_marks", "NUMBER", ""),
        ]
    },
    {
        "name": "faculty",
        "panel": "adm / fac",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("employee_id", "VARCHAR2_30", "UK"),
            ("name", "VARCHAR2_100", ""),
            ("email", "VARCHAR2_100", "UK"),
            ("phone", "VARCHAR2_20", ""),
            ("designation", "VARCHAR2_50", ""),
            ("department_id", "NUMBER", "FK"),
            ("created_at", "TIMESTAMP", ""),
            ("updated_at", "TIMESTAMP", ""),
        ]
    },
    {
        "name": "students",
        "panel": "adm / fac / stu",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("reg_no", "VARCHAR2_30", "UK"),
            ("name", "VARCHAR2_100", ""),
            ("email", "VARCHAR2_100", "UK"),
            ("phone", "VARCHAR2_20", ""),
            ("address", "VARCHAR2_255", ""),
            ("department_id", "NUMBER", "FK"),
            ("semester_id", "NUMBER", "FK"),
            ("section_id", "NUMBER", "FK"),
            ("cgpa", "NUMBER_3_2", ""),
            ("created_at", "TIMESTAMP", ""),
            ("updated_at", "TIMESTAMP", ""),
        ]
    },
    {
        "name": "user_credentials",
        "panel": "adm",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("email", "VARCHAR2_100", "UK"),
            ("password_hash", "VARCHAR2_100", ""),
            ("role", "VARCHAR2_20", ""),
            ("registration_no", "VARCHAR2_30", "UK"),
            ("created_at", "TIMESTAMP", ""),
            ("updated_at", "TIMESTAMP", ""),
        ]
    },
    {
        "name": "courses",
        "panel": "adm / stu",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("course_code", "VARCHAR2_10", "UK"),
            ("title", "VARCHAR2_100", ""),
            ("credits", "NUMBER", ""),
            ("department_id", "NUMBER", "FK"),
        ]
    },
    {
        "name": "sections",
        "panel": "adm / fac",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("section_name", "VARCHAR2_5", ""),
            ("semester_id", "NUMBER", "FK"),
            ("course_id", "NUMBER", "FK"),
            ("faculty_id", "NUMBER", "FK"),
        ]
    },
    {
        "name": "timetable",
        "panel": "adm / fac / stu",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("section_id", "NUMBER", "FK"),
            ("day_of_week", "VARCHAR2_10", ""),
            ("time_slot", "VARCHAR2_30", ""),
            ("classroom", "VARCHAR2_20", ""),
        ]
    },
    {
        "name": "course_enrollments",
        "panel": "adm / fac / stu",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("student_id", "NUMBER", "FK"),
            ("section_id", "NUMBER", "FK"),
            ("cia1", "NUMBER", ""),
            ("cia2", "NUMBER", ""),
            ("assignment", "NUMBER", ""),
            ("end_term", "NUMBER", ""),
            ("total", "NUMBER", ""),
            ("grade_id", "NUMBER", "FK"),
            ("progress", "NUMBER", ""),
            ("enrolled_at", "TIMESTAMP", ""),
        ]
    },
    {
        "name": "assignments",
        "panel": "fac / stu",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("title", "VARCHAR2_100", ""),
            ("section_id", "NUMBER", "FK"),
            ("due_date", "TIMESTAMP", ""),
            ("created_by_faculty_id", "NUMBER", "FK"),
            ("created_at", "TIMESTAMP", ""),
            ("updated_at", "TIMESTAMP", ""),
        ]
    },
    {
        "name": "assignment_submissions",
        "panel": "fac / stu",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("assignment_id", "NUMBER", "FK"),
            ("student_id", "NUMBER", "FK"),
            ("file_name", "VARCHAR2_255", ""),
            ("submitted_at", "TIMESTAMP", ""),
            ("status", "VARCHAR2_20", ""),
            ("marks", "NUMBER", ""),
            ("feedback", "VARCHAR2_1000", ""),
            ("updated_at", "TIMESTAMP", ""),
        ]
    },
    {
        "name": "attendance_logs",
        "panel": "fac / stu",
        "fields": [
            ("id", "NUMBER", "PK"),
            ("student_id", "NUMBER", "FK"),
            ("section_id", "NUMBER", "FK"),
            ("log_date", "DATE", ""),
            ("time_slot", "VARCHAR2_30", ""),
            ("status", "CHAR_1", ""),
            ("marked_by_faculty_id", "NUMBER", "FK"),
        ]
    }
]

RELATIONSHIPS = [
    "departments ||--o{ faculty : \"department_id\"",
    "departments ||--o{ students : \"department_id\"",
    "departments ||--o{ courses : \"department_id\"",
    "semesters ||--o{ students : \"semester_id\"",
    "semesters ||--o{ sections : \"semester_id\"",
    "sections ||--o{ students : \"section_id\"",
    "courses ||--o{ sections : \"course_id\"",
    "faculty ||--o{ sections : \"faculty_id\"",
    "sections ||--o{ timetable : \"section_id\"",
    "students ||--o{ course_enrollments : \"student_id\"",
    "sections ||--o{ course_enrollments : \"section_id\"",
    "grades ||--o{ course_enrollments : \"grade_id\"",
    "sections ||--o{ assignments : \"section_id\"",
    "faculty ||--o{ assignments : \"created_by_faculty_id\"",
    "assignments ||--o{ assignment_submissions : \"assignment_id\"",
    "students ||--o{ assignment_submissions : \"student_id\"",
    "students ||--o{ attendance_logs : \"student_id\"",
    "sections ||--o{ attendance_logs : \"section_id\"",
    "faculty ||--o{ attendance_logs : \"marked_by_faculty_id\"",
]

MERMAID = """erDiagram
    departments {
        NUMBER id PK
        VARCHAR2_10 code UK
        VARCHAR2_100 name
        NUMBER established_year
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    semesters {
        NUMBER id PK
        VARCHAR2_9 academic_year
        VARCHAR2_10 term
        VARCHAR2_15 status
        TIMESTAMP created_at
    }
    grades {
        NUMBER id PK
        VARCHAR2_2 letter UK
        NUMBER_3_2 grade_point
        NUMBER min_marks
    }
    faculty {
        NUMBER id PK
        VARCHAR2_30 employee_id UK
        VARCHAR2_100 name
        VARCHAR2_100 email UK
        VARCHAR2_20 phone
        VARCHAR2_50 designation
        NUMBER department_id FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    students {
        NUMBER id PK
        VARCHAR2_30 reg_no UK
        VARCHAR2_100 name
        VARCHAR2_100 email UK
        VARCHAR2_20 phone
        VARCHAR2_255 address
        NUMBER department_id FK
        NUMBER semester_id FK
        NUMBER section_id FK
        NUMBER_3_2 cgpa
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    user_credentials {
        NUMBER id PK
        VARCHAR2_100 email UK
        VARCHAR2_100 password_hash
        VARCHAR2_20 role
        VARCHAR2_30 registration_no UK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    courses {
        NUMBER id PK
        VARCHAR2_10 course_code UK
        VARCHAR2_100 title
        NUMBER credits
        NUMBER department_id FK
    }
    sections {
        NUMBER id PK
        VARCHAR2_5 section_name
        NUMBER semester_id FK
        NUMBER course_id FK
        NUMBER faculty_id FK
    }
    timetable {
        NUMBER id PK
        NUMBER section_id FK
        VARCHAR2_10 day_of_week
        VARCHAR2_30 time_slot
        VARCHAR2_20 classroom
    }
    course_enrollments {
        NUMBER id PK
        NUMBER student_id FK
        NUMBER section_id FK
        NUMBER cia1
        NUMBER cia2
        NUMBER assignment
        NUMBER end_term
        NUMBER total
        NUMBER grade_id FK
        NUMBER progress
        TIMESTAMP enrolled_at
    }
    assignments {
        NUMBER id PK
        VARCHAR2_100 title
        NUMBER section_id FK
        TIMESTAMP due_date
        NUMBER created_by_faculty_id FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    assignment_submissions {
        NUMBER id PK
        NUMBER assignment_id FK
        NUMBER student_id FK
        VARCHAR2_255 file_name
        TIMESTAMP submitted_at
        VARCHAR2_20 status
        NUMBER marks
        VARCHAR2_1000 feedback
        TIMESTAMP updated_at
    }
    attendance_logs {
        NUMBER id PK
        NUMBER student_id FK
        NUMBER section_id FK
        DATE log_date
        VARCHAR2_30 time_slot
        CHAR_1 status
        NUMBER marked_by_faculty_id FK
    }
    departments ||--o{ faculty : "department_id"
    departments ||--o{ students : "department_id"
    departments ||--o{ courses : "department_id"
    semesters ||--o{ students : "semester_id"
    semesters ||--o{ sections : "semester_id"
    sections ||--o{ students : "section_id"
    courses ||--o{ sections : "course_id"
    faculty ||--o{ sections : "faculty_id"
    sections ||--o{ timetable : "section_id"
    students ||--o{ course_enrollments : "student_id"
    sections ||--o{ course_enrollments : "section_id"
    grades ||--o{ course_enrollments : "grade_id"
    sections ||--o{ assignments : "section_id"
    faculty ||--o{ assignments : "created_by_faculty_id"
    assignments ||--o{ assignment_submissions : "assignment_id"
    students ||--o{ assignment_submissions : "student_id"
    students ||--o{ attendance_logs : "student_id"
    sections ||--o{ attendance_logs : "section_id"
    faculty ||--o{ attendance_logs : "marked_by_faculty_id"
"""


def build_document() -> Document:
    doc = Document()

    # Page setup
    section = doc.sections[0]
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)

    # Configure styles to be strictly black-and-white
    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(11)
    normal.font.color.rgb = RGBColor(0, 0, 0)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.15

    # Add Title
    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run("CAMPUS CONNECT DATABASE SCHEMA")
    run.bold = True
    run.font.size = Pt(16)
    run.font.color.rgb = RGBColor(0, 0, 0)

    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = subtitle.add_run("Entity Relationship Diagram Tables (Black & White Boxes)")
    run.font.size = Pt(11)
    run.italic = True
    run.font.color.rgb = RGBColor(0, 0, 0)

    doc.add_paragraph()  # spacing

    for table_info in TABLES_DATA:
        # Table label
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after = Pt(4)
        run = p.add_run(f"Table: {table_info['name']} (Panel: {table_info['panel']})")
        run.bold = True
        run.font.size = Pt(12)
        run.font.color.rgb = RGBColor(0, 0, 0)

        # Create Table (cols: Field, Type, Constraint)
        table = doc.add_table(rows=1, cols=3)
        table.style = "Table Grid"

        # Widths
        widths = [2.5, 2.0, 2.0]
        for r in table.rows:
            for idx, w in enumerate(widths):
                r.cells[idx].width = Inches(w)

        # Header Row
        hdr_cells = table.rows[0].cells
        hdr_cells[0].text = "Field"
        hdr_cells[1].text = "Type"
        hdr_cells[2].text = "Constraint"

        # Style Header Row (Bold, Black text, White background)
        for cell in hdr_cells:
            for paragraph in cell.paragraphs:
                paragraph.runs[0].font.bold = True
                paragraph.runs[0].font.color.rgb = RGBColor(0, 0, 0)

        # Data Rows
        for field, dtype, constraint in table_info["fields"]:
            row_cells = table.add_row().cells
            row_cells[0].text = field
            row_cells[1].text = dtype
            row_cells[2].text = constraint

            # Style data rows (Regular, Black text, White background)
            for cell in row_cells:
                for paragraph in cell.paragraphs:
                    if paragraph.runs:
                        paragraph.runs[0].font.color.rgb = RGBColor(0, 0, 0)

        doc.add_paragraph()  # spacing

    # Add Relationships section at the end
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(18)
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run("Entity Relationships")
    run.bold = True
    run.font.size = Pt(14)
    run.font.color.rgb = RGBColor(0, 0, 0)

    for rel in RELATIONSHIPS:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(2)
        run = p.add_run(rel)
        run.font.name = "Consolas"
        run.font.size = Pt(9.5)
        run.font.color.rgb = RGBColor(0, 0, 0)

    return doc


def main() -> None:
    # Refresh raw schema text
    SCHEMA_TEXT.write_text(MERMAID, encoding="utf-8")

    doc = build_document()

    # 1. Save directly to project root as "My schema cc.docx"
    doc.save(OUTPUT)

    # 2. Also save to a folder named "My schema cc" inside the project root
    folder_cc = ROOT / "My schema cc"
    folder_cc.mkdir(exist_ok=True)
    doc.save(folder_cc / "My schema cc.docx")

    doc.save(LEGACY_OUTPUT)
    print(f"SUCCESS: wrote {OUTPUT}")
    print(f"SUCCESS: wrote to folder {folder_cc / 'My schema cc.docx'}")
    print(f"SUCCESS: refreshed {LEGACY_OUTPUT}")


if __name__ == "__main__":
    main()
