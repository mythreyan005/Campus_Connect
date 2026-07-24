# PowerShell script to verify student creation, update, and deletion flow

$ErrorActionPreference = "Stop"

# 1. Login as Admin
Write-Host "Logging in as admin..."
$loginBody = @{
    email = "admin@demo.com"
    password = "admin123"
} | ConvertTo-Json

$loginResponse = Invoke-RestMethod -Uri "http://localhost:8081/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
$token = $loginResponse.token
Write-Host "Admin logged in. Token acquired: $token"

# 2. Create Student
Write-Host "Creating a new student..."
$studentBody = @{
    name = "Test Student"
    email = "teststudent@campus.edu"
    password = "StudentPass123"
    phone = "+91 99999 88888"
    address = "Campus Hostel"
    department = "Computer Science and Engineering"
    semester = "VI"
    section = "A"
} | ConvertTo-Json

$headers = @{
    Authorization = "Bearer $token"
}

$student = Invoke-RestMethod -Uri "http://localhost:8082/api/operations/admin/students" -Method Post -Headers $headers -Body $studentBody -ContentType "application/json"
$studentId = $student.id
$regNo = $student.regNo
Write-Host "Student created successfully. ID: $studentId, RegNo: $regNo, Email: $($student.email)"

# 3. Verify Creation in DBs and Seeders
Write-Host "Checking if student exists in MongoDB..."
$mongoStudent = mongosh campus_connect --quiet --eval "db.students.findOne({regNo: '$regNo'})"
if ($mongoStudent -eq "null" -or -not $mongoStudent) {
    throw "Student not found in MongoDB!"
}
Write-Host "Found in MongoDB: $mongoStudent"

Write-Host "Checking if student exists in Oracle DB..."
$sql = @"
SELECT EMAIL, REGISTRATION_NO FROM USER_CREDENTIALS WHERE REGISTRATION_NO = '$regNo';
EXIT;
"@
$oracleStudent = $sql | sqlplus system/2005@localhost:1521/XE
if (-not ($oracleStudent -like "*teststudent@campus.edu*")) {
    throw "Student credentials not found in Oracle DB!"
}
Write-Host "Found in Oracle DB!"

Write-Host "Checking seeders..."
$authSeeder = Get-Content "m:\Campus_Connect\backend\auth-service\src\main\java\com\campusconnect\auth\config\AuthDataSeeder.java" -Raw
if (-not ($authSeeder -like "*$regNo*")) {
    throw "AuthDataSeeder does not contain the seeded student!"
}
Write-Host "AuthDataSeeder contains the student."

$opsSeeder = Get-Content "m:\Campus_Connect\backend\operations-service\src\main\java\com\campusconnect\operations\config\OperationsDataSeeder.java" -Raw
if (-not ($opsSeeder -like "*$regNo*")) {
    throw "OperationsDataSeeder does not contain the seeded student!"
}
Write-Host "OperationsDataSeeder contains the student."

# 4. Update Student
Write-Host "Updating student details and registration number..."
$updatedRegNo = "$regNo-UPD"
$updateBody = @{
    reg_no = $updatedRegNo
    name = "Test Student Updated"
    email = "teststudent_updated@campus.edu"
    phone = "+91 99999 77777"
    address = "Campus Hostel Updated"
    department_id = $student.departmentId
    semester_id = $student.semesterId
    section_id = $student.sectionId
} | ConvertTo-Json

$updatedStudent = Invoke-RestMethod -Uri "http://localhost:8082/api/operations/admin/students/$studentId" -Method Put -Headers $headers -Body $updateBody -ContentType "application/json"
Write-Host "Student updated successfully. New RegNo: $($updatedStudent.regNo), New Email: $($updatedStudent.email)"

# 5. Verify Update in DBs and Seeders
Write-Host "Checking update in MongoDB..."
$mongoStudentUpdated = mongosh campus_connect --quiet --eval "db.students.findOne({regNo: '$updatedRegNo'})"
if ($mongoStudentUpdated -eq "null" -or -not $mongoStudentUpdated) {
    throw "Updated student not found in MongoDB!"
}
Write-Host "Found updated in MongoDB: $mongoStudentUpdated"

Write-Host "Checking update in Oracle DB..."
$sql = @"
SELECT EMAIL, REGISTRATION_NO FROM USER_CREDENTIALS WHERE REGISTRATION_NO = '$updatedRegNo';
EXIT;
"@
$oracleStudentUpdated = $sql | sqlplus system/2005@localhost:1521/XE
if (-not ($oracleStudentUpdated -like "*teststudent_updated@campus.edu*")) {
    throw "Updated student credentials not found in Oracle DB!"
}
Write-Host "Found updated in Oracle DB!"

Write-Host "Checking updated seeders..."
$authSeeder = Get-Content "m:\Campus_Connect\backend\auth-service\src\main\java\com\campusconnect\auth\config\AuthDataSeeder.java" -Raw
if ($authSeeder -like "*`"$regNo`"*") {
    throw "AuthDataSeeder still contains the old registration number!"
}
if (-not ($authSeeder -like "*$updatedRegNo*")) {
    throw "AuthDataSeeder does not contain the updated student!"
}
Write-Host "AuthDataSeeder updated successfully."

$opsSeeder = Get-Content "m:\Campus_Connect\backend\operations-service\src\main\java\com\campusconnect\operations\config\OperationsDataSeeder.java" -Raw
if ($opsSeeder -like "*`"$regNo`"*") {
    throw "OperationsDataSeeder still contains the old registration number!"
}
if (-not ($opsSeeder -like "*$updatedRegNo*")) {
    throw "OperationsDataSeeder does not contain the updated student!"
}
Write-Host "OperationsDataSeeder updated successfully."

# 6. Delete Student
Write-Host "Deleting student..."
Invoke-RestMethod -Uri "http://localhost:8082/api/operations/admin/students/$updatedRegNo" -Method Delete -Headers $headers
Write-Host "Student deleted successfully."

# 7. Verify Deletion in DBs and Seeders
Write-Host "Verifying deletion in MongoDB..."
$mongoStudentDeleted = mongosh campus_connect --quiet --eval "db.students.findOne({regNo: '$updatedRegNo'})"
if ($mongoStudentDeleted -ne "null" -and $mongoStudentDeleted) {
    throw "Student still exists in MongoDB!"
}
Write-Host "Student deleted from MongoDB."

# Check Grades/Attendance collection cleanup
$gradesDeleted = mongosh campus_connect --quiet --eval "db.student_grades.findOne({studentId: '$updatedRegNo'})"
$attendanceDeleted = mongosh campus_connect --quiet --eval "db.student_attendance.findOne({studentId: '$updatedRegNo'})"
if (($gradesDeleted -ne "null" -and $gradesDeleted) -or ($attendanceDeleted -ne "null" -and $attendanceDeleted)) {
    throw "Student grades or attendance records were not cleaned up in MongoDB!"
}
Write-Host "Student grades and attendance records cleaned up from MongoDB."

Write-Host "Verifying deletion in Oracle DB..."
$sql = @"
SELECT EMAIL, REGISTRATION_NO FROM USER_CREDENTIALS WHERE REGISTRATION_NO = '$updatedRegNo';
EXIT;
"@
$oracleStudentDeleted = $sql | sqlplus system/2005@localhost:1521/XE
if ($oracleStudentDeleted -like "*teststudent_updated@campus.edu*") {
    throw "Student credentials still exist in Oracle DB!"
}
Write-Host "Student credentials deleted from Oracle DB."

Write-Host "Verifying deletion in seeders..."
$authSeeder = Get-Content "m:\Campus_Connect\backend\auth-service\src\main\java\com\campusconnect\auth\config\AuthDataSeeder.java" -Raw
if ($authSeeder -like "*$updatedRegNo*") {
    throw "AuthDataSeeder still contains the deleted student!"
}
$opsSeeder = Get-Content "m:\Campus_Connect\backend\operations-service\src\main\java\com\campusconnect\operations\config\OperationsDataSeeder.java" -Raw
if ($opsSeeder -like "*$updatedRegNo*") {
    throw "OperationsDataSeeder still contains the deleted student!"
}
Write-Host "Student deleted from seeders."

Write-Host "ALL TESTS PASSED SUCCESSFULLY!"
