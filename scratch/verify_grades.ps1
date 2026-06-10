# 1. Helper function to login and get token
function Login($email, $password) {
    $body = @{
        email = $email
        password = $password
    } | ConvertTo-Json
    try {
        $res = Invoke-RestMethod -Uri "http://localhost:8081/api/auth/login" -Method Post -Body $body -ContentType "application/json"
        return $res.token
    } catch {
        Write-Error "Failed to login for $($email): $($_.Exception.Message)"
        return $null
    }
}

# 2. Helper function to invoke API
function Call-API($uri, $method, $token, $body = $null) {
    $headers = @{}
    if ($token) {
        $headers.Add("Authorization", "Bearer $token")
    }
    
    $params = @{
        Uri = $uri
        Method = $method
        Headers = $headers
        ContentType = "application/json"
    }
    if ($body) {
        $params.Add("Body", ($body | ConvertTo-Json -Depth 5))
    }

    try {
        $res = Invoke-WebRequest @params
        $json = $res.Content | ConvertFrom-Json
        return [PSCustomObject]@{
            StatusCode = $res.StatusCode
            Content = $json
        }
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        $errContent = $null
        if ($_.Exception.Response) {
            $stream = $_.Exception.Response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($stream)
            $raw = $reader.ReadToEnd()
            try { $errContent = $raw | ConvertFrom-Json } catch { $errContent = $raw }
        }
        return [PSCustomObject]@{
            StatusCode = $statusCode
            Content = $errContent
        }
    }
}

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "STARTING STUDENT GRADES REST API VERIFICATION" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# Login as Student 1 (STU001)
Write-Host "Logging in as Student 1 (student1@campus.edu)..."
$stu1Token = Login "student1@campus.edu" "StudentPass123"
Write-Host "Token obtained." -ForegroundColor Green

# Login as Student 2 (STU002)
Write-Host "Logging in as Student 2 (student2@campus.edu)..."
$stu2Token = Login "student2@campus.edu" "StudentPass123"
Write-Host "Token obtained." -ForegroundColor Green

# Login as Faculty 1 (FAC001)
Write-Host "Logging in as Faculty 1 (faculty1@campus.edu)..."
$fac1Token = Login "faculty1@campus.edu" "FacultyPass123"
Write-Host "Token obtained." -ForegroundColor Green

# Login as Admin
Write-Host "Logging in as Admin (admin@demo.com)..."
$adminToken = Login "admin@demo.com" "admin123"
Write-Host "Token obtained." -ForegroundColor Green

# 1. Verify GET own grades as Student 1
Write-Host "`n--- Test 1: Student 1 fetching own grades (STU001) ---"
$res = Call-API "http://localhost:8082/api/student/grades/STU001" "GET" $stu1Token
Write-Host "Status Code: $($res.StatusCode)"
if ($res.StatusCode -eq 200) {
    Write-Host "SUCCESS: Fetched own grades. StudentId: $($res.Content.studentId), Semester: $($res.Content.semester), Courses Count: $($res.Content.courses.Count)" -ForegroundColor Green
    Write-Host "CreatedAt: $($res.Content.createdAt), Mapped updatedBy: $($res.Content.updatedBy)"
} else {
    Write-Host "FAILED: $($res.Content)" -ForegroundColor Red
}

# 2. Verify GET other student's grades as Student 1 (Forbidden)
Write-Host "`n--- Test 2: Student 1 fetching Student 2's grades (STU002) ---"
$res = Call-API "http://localhost:8082/api/student/grades/STU002" "GET" $stu1Token
Write-Host "Status Code: $($res.StatusCode) (Expected: 403)"
if ($res.StatusCode -eq 403) {
    Write-Host "SUCCESS: Access denied as expected." -ForegroundColor Green
} else {
    Write-Host "FAILED: Expected 403 but got $($res.StatusCode)" -ForegroundColor Red
}

# 3. Verify POST/PUT as Student 1 (Forbidden)
Write-Host "`n--- Test 3: Student 1 attempting to update grades ---"
$updatePayload = @{
    studentId = "STU001"
    courses = @(
        @{
            courseCode = "CRY-501"
            courseTitle = "Cryptography"
            internal1 = 95.0
            internal2 = 90.0
            endSemester = 85.0
        }
    )
}
$res = Call-API "http://localhost:8082/api/student/grades/STU001" "PUT" $stu1Token $updatePayload
Write-Host "Status Code: $($res.StatusCode) (Expected: 403)"
if ($res.StatusCode -eq 403) {
    Write-Host "SUCCESS: Update denied for Student as expected." -ForegroundColor Green
} else {
    Write-Host "FAILED: Expected 403 but got $($res.StatusCode)" -ForegroundColor Red
}

# 4. Verify Faculty 1 fetching Student 2 grades (Allowed since STU002 is in section A taught by FAC001)
Write-Host "`n--- Test 4: Faculty 1 fetching grades for Student 2 (STU002) ---"
$res = Call-API "http://localhost:8082/api/student/grades/STU002" "GET" $fac1Token
Write-Host "Status Code: $($res.StatusCode)"
if ($res.StatusCode -eq 200) {
    Write-Host "SUCCESS: Faculty fetched student grades." -ForegroundColor Green
} else {
    Write-Host "FAILED: $($res.Content)" -ForegroundColor Red
}

# 5. Verify PUT grades as Faculty 1 for Student 2 (Should perform calculations & audits)
Write-Host "`n--- Test 5: Faculty 1 updating grades for Student 2 (STU002) ---"
# Fetch current grades first to preserve other course fields
$resGet = Call-API "http://localhost:8082/api/student/grades/STU002" "GET" $fac1Token
$grades = $resGet.Content

# Update first course grades
$grades.courses[0].internal1 = 80.0
$grades.courses[0].internal2 = 90.0
$grades.courses[0].endSemester = 70.0

$resPut = Call-API "http://localhost:8082/api/student/grades/STU002" "PUT" $fac1Token $grades
Write-Host "Status Code: $($resPut.StatusCode)"
if ($resPut.StatusCode -eq 200) {
    $updatedGrades = $resPut.Content
    $course = $updatedGrades.courses[0]
    Write-Host "SUCCESS: Grade updated." -ForegroundColor Green
    Write-Host "Calculated Total: $($course.totalAfterComputation) (Expected: 80.0)"
    Write-Host "Audit fields: lastUpdated=$($updatedGrades.lastUpdated), updatedBy=$($updatedGrades.updatedBy) (Expected: faculty1@campus.edu)"
    if ($course.totalAfterComputation -eq 80.0 -and $updatedGrades.updatedBy -eq "faculty1@campus.edu") {
        Write-Host "Calculations and Auditing fields are CORRECT!" -ForegroundColor Green
    } else {
        Write-Host "Verification of calculation or audit fields FAILED!" -ForegroundColor Red
    }
} else {
    Write-Host "FAILED: $($resPut.Content)" -ForegroundColor Red
}

# 6. Verify Admin can fetch and delete grades
Write-Host "`n--- Test 6: Admin deleting and fetching grades for Student 2 (STU002) ---"
$resDelete = Call-API "http://localhost:8082/api/student/grades/STU002" "DELETE" $adminToken
Write-Host "Delete Status Code: $($resDelete.StatusCode) (Expected: 200)"
if ($resDelete.StatusCode -eq 200) {
    Write-Host "SUCCESS: Admin successfully deleted grades." -ForegroundColor Green
} else {
    Write-Host "FAILED: $($resDelete.Content)" -ForegroundColor Red
}

# Fetch again to verify dynamic bootstrap recreating record from enrollments
Write-Host "`n--- Test 7: Fetching deleted record to verify Dynamic Bootstrap ---"
$resGetAgain = Call-API "http://localhost:8082/api/student/grades/STU002" "GET" $adminToken
Write-Host "GET Status Code: $($resGetAgain.StatusCode) (Expected: 200)"
if ($resGetAgain.StatusCode -eq 200) {
    $bootstrapped = $resGetAgain.Content
    Write-Host "SUCCESS: Dynamically bootstrapped." -ForegroundColor Green
    Write-Host "Bootstrapped courses count: $($bootstrapped.courses.Count)"
    Write-Host "Bootstrapped first course internal1: $($bootstrapped.courses[0].internal1) (Expected: 0.0 or null/scaled value)"
} else {
    Write-Host "FAILED: $($resGetAgain.Content)" -ForegroundColor Red
}

Write-Host "`n==================================================" -ForegroundColor Cyan
Write-Host "VERIFICATION COMPLETED" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
