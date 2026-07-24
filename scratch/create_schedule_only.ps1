$ErrorActionPreference = "Stop"

# 1. Login as Faculty 1
Write-Host "Logging in as faculty1@campus.edu..."
$loginBody = @{
    email = "faculty1@campus.edu"
    password = "StudentPass123"
} | ConvertTo-Json

$loginResponse = Invoke-RestMethod -Uri "http://localhost:8081/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
$token = $loginResponse.token
Write-Host "Faculty logged in. Token acquired: $token"

# 2. Create a test schedule
Write-Host "Creating a test schedule..."
$newSchedule = @{
    subjectName = "Cryptography"
    dept = "Computer Science and Engineering"
    yr = "4th Year"
    semester = "VIII"
    roomNumber = "LHC-999"
    startTime = "09:00 AM"
    endTime = "10:00 AM"
    lectureDate = "Monday"
    status = "Scheduled"
} | ConvertTo-Json

$headers = @{
    Authorization = "Bearer $token"
}

$created = Invoke-RestMethod -Uri "http://localhost:8082/api/faculty/schedules" -Method Post -Headers $headers -Body $newSchedule -ContentType "application/json"
Write-Host "Created schedule: ID $($created.id), Subject: $($created.subjectName)"

node scratch/inspect_schedules.js
