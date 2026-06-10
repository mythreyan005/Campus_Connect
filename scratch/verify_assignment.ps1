# 1. Login as faculty to get token
Write-Host "Logging in as faculty..."
$facBody = @{
    email = "faculty1@campus.edu"
    password = "FacultyPass123"
} | ConvertTo-Json

$facRes = Invoke-RestMethod -Uri "http://localhost:8081/api/auth/login" -Method Post -Body $facBody -ContentType "application/json"
$facToken = $facRes.token
Write-Host "Faculty Token: $facToken"

# 2. Create assignment as faculty
Write-Host "Creating assignment as faculty..."
$asmBody = @{
    title = "Test CRY-501 Homework"
    courseCode = "CRY-501"
    dueDate = "2026-06-12"
    section = "A"
} | ConvertTo-Json

$headers = @{
    Authorization = "Bearer $facToken"
}

$asmRes = Invoke-RestMethod -Uri "http://localhost:8082/api/operations/faculty/assignments" -Method Post -Body $asmBody -ContentType "application/json" -Headers $headers
Write-Host "Assignment Created: $($asmRes | ConvertTo-Json -Depth 5)"

# 3. Login as student to get token
Write-Host "Logging in as student1..."
$stdBody = @{
    email = "student1@campus.edu"
    password = "StudentPass123"
} | ConvertTo-Json

$stdRes = Invoke-RestMethod -Uri "http://localhost:8081/api/auth/login" -Method Post -Body $stdBody -ContentType "application/json"
$stdToken = $stdRes.token
Write-Host "Student Token: $stdToken"

# 4. Get assignments as student
Write-Host "Fetching assignments as student..."
$stdHeaders = @{
    Authorization = "Bearer $stdToken"
}

$stdAsmRes = Invoke-RestMethod -Uri "http://localhost:8082/api/operations/student/assignments" -Method Get -Headers $stdHeaders
Write-Host "Student Assignments response: $($stdAsmRes | ConvertTo-Json -Depth 5)"

# Find the test assignment
$found = $stdAsmRes | Where-Object { $_.title -eq "Test CRY-501 Homework" }
if ($found) {
    Write-Host "SUCCESS: Found the assignment in student view!" -ForegroundColor Green
    Write-Host "Assignment Section ID: $($found.sectionId)"
    Write-Host "Assignment Section Name: $($found.section)"
    Write-Host "Assignment Course Code: $($found.courseCode)"
} else {
    Write-Host "FAILED: Assignment not found in student view." -ForegroundColor Red
}
