# 1. Login as faculty to get token
Write-Host "Logging in as faculty..."
$facBody = @{
    email = "faculty1@campus.edu"
    password = "faculty123"
} | ConvertTo-Json

$facRes = Invoke-RestMethod -Uri "http://localhost:8081/api/auth/login" -Method Post -Body $facBody -ContentType "application/json"
$facToken = $facRes.token
Write-Host "Faculty Token: $facToken"

# 2. Create assignment as faculty
Write-Host "Creating assignment as faculty..."
$asmBody = @{
    title = "Test ASW-502 Homework"
    courseCode = "ASW-502"
    dueDate = "2026-06-12"
    section = "A"
    questionFileName = "test_questions.pdf"
    questionContent = "data:application/pdf;base64,JVBERi0xLjQKJcFSna8KMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFIKPj4KZW5kb2JqCjIgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUl0KL0NvdW50IDEKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL1BhZ2UKL1BhcmVudCAyIDAgUgovTWVkaWFCb3ggWzAgMCA1OTUgODQyXQovQ29udGVudHMgNCAwIFIKPj4KZW5kb2JqCjQgMCBvYmoKPDwKL0xlbmd0aCA4NQo+PgpzdHJlYW0KQlQgL0YxIDEyIFRmIDUwIDcwMCBUZCAoU2FtcGxlIEFzc2lnbm1lbnQgUXVlc3Rpb25zKSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA1CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxNyAwMDAwMCBuIAowMDAwMDAwMDcwIDAwMDAwIG4gCjAwMDAwMDAxMjAgMDAwMDAgbiAKMDAwMDAwMDIxMiAwMDAwMCBuIAp0cmFpbGVyCjw8Ci9TaXplIDUKL1Jvb3QgMSAwIFIKPj4Kc3RhcnR4cmVmCjM0NwolJUVPRg=="
} | ConvertTo-Json

$headers = @{
    Authorization = "Bearer $facToken"
}

$asmRes = Invoke-RestMethod -Uri "http://localhost:8082/api/operations/faculty/assignments" -Method Post -Body $asmBody -ContentType "application/json" -Headers $headers
Write-Host "Assignment Created: $($asmRes | ConvertTo-Json -Depth 5)"

# 3. Login as student to get token
Write-Host "Logging in as student1..."
$stdBody = @{
    email = "student1@campus"
    password = "student123"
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
$found = $stdAsmRes | Where-Object { $_.title -eq "Test ASW-502 Homework" }
if ($found) {
    Write-Host "SUCCESS: Found the assignment in student view!" -ForegroundColor Green
    Write-Host "Assignment Section ID: $($found.sectionId)"
    Write-Host "Assignment Section Name: $($found.section)"
    Write-Host "Assignment Course Code: $($found.courseCode)"
} else {
    Write-Host "FAILED: Assignment not found in student view." -ForegroundColor Red
}
