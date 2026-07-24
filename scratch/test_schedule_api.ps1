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

# 2. Get existing schedules
$headers = @{
    Authorization = "Bearer $token"
}
Write-Host "Fetching schedules..."
$schedules = Invoke-RestMethod -Uri "http://localhost:8082/api/faculty/schedules" -Method Get -Headers $headers
Write-Host "Schedules found: ($($schedules.Length))"
$schedules | Format-Table -Property id, subjectName, dept, yr, semester, roomNumber, startTime, endTime, lectureDate

# 3. Create a test schedule
Write-Host "Creating a test schedule..."
$newSchedule = @{
    subjectName = "Cryptography"
    dept = "Computer Science and Engineering"
    yr = "4th Year"
    semester = "VIII"
    roomNumber = "LHC-202"
    startTime = "09:00 AM"
    endTime = "10:00 AM"
    lectureDate = "Monday"
    status = "Scheduled"
} | ConvertTo-Json

$created = Invoke-RestMethod -Uri "http://localhost:8082/api/faculty/schedules" -Method Post -Headers $headers -Body $newSchedule -ContentType "application/json"
Write-Host "Created schedule: ID $($created.id), Subject: $($created.subjectName)"

# 4. Update the test schedule
Write-Host "Updating the test schedule..."
$updatedSchedule = @{
    id = $created.id
    subjectName = "Cryptography"
    dept = "Computer Science and Engineering"
    yr = "4th Year"
    semester = "VIII"
    roomNumber = "LHC-202-UPD"
    startTime = "09:00 AM"
    endTime = "10:00 AM"
    lectureDate = "Monday"
    status = "Scheduled"
} | ConvertTo-Json

$updated = Invoke-RestMethod -Uri "http://localhost:8082/api/faculty/schedules/$($created.id)" -Method Put -Headers $headers -Body $updatedSchedule -ContentType "application/json"
Write-Host "Updated schedule room to: $($updated.roomNumber)"

# 5. Delete the test schedule
Write-Host "Deleting the test schedule..."
$deleted = Invoke-RestMethod -Uri "http://localhost:8082/api/faculty/schedules/$($created.id)" -Method Delete -Headers $headers
Write-Host "Deletion response: $($deleted.message)"

Write-Host "API CRUD tests completed successfully!"
