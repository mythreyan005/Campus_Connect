import * as XLSX from 'xlsx';
import { isValidEmail, isValidName, passwordMessage, isBlank } from './validation.js';

/**
 * Parses a CSV or Excel file on the client-side.
 * Excel parsing relies on the bundled SheetJS library.
 */
export async function parseExcelOrCSV(file) {
  if (!file) {
    throw new Error('No file selected.');
  }

  // 1. File size validation
  if (file.size === 0) {
    throw new Error('File is empty.');
  }

  // 2. Extension validation
  const filename = file.name || '';
  const extension = filename.split('.').pop().toLowerCase();

  if (extension === 'csv') {
    const text = await file.text();
    return parseCSV(text);
  } else if (extension === 'xlsx') {
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        throw new Error('The workbook contains no sheets.');
      }
      const worksheet = workbook.Sheets[firstSheetName];
      // Return 2D array representation of the sheet (header: 1)
      const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      return rows;
    } catch (err) {
      throw new Error(`Failed to parse Excel file: ${err.message}`);
    }
  } else {
    throw new Error('Unsupported file extension. Only .xlsx and .csv files are supported.');
  }
}

/**
 * Parses raw CSV string to 2D array.
 * Handles double-quotes, inner commas, and various line endings.
 */
function parseCSV(text) {
  // Dynamic delimiter detection: count commas vs semicolons in the first line
  const firstLine = text.split(/\r?\n/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semicolonCount > commaCount ? ';' : ',';

  const lines = [];
  let row = [''];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote inside quote
        row[row.length - 1] += '"';
        i++;
      } else {
        // Toggle quote block
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      row.push('');
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      lines.push(row);
      row = [''];
    } else {
      row[row.length - 1] += char;
    }
  }

  // Push final row if not empty
  if (row.length > 1 || row[0] !== '') {
    lines.push(row);
  }

  return lines;
}

/**
 * Validates and maps the 2D sheet array to normalized user objects.
 * Required columns: Name, Email/Username, Password, Role.
 */
export function mapParsedDataToUsers(rows) {
  if (!rows || rows.length === 0) {
    throw new Error('File is empty or contains no readable rows.');
  }

  // 1. Dynamic Header Row Detection
  // Scan the first 10 rows to find one that contains at least two recognizable keywords.
  let headerRowIndex = 0;
  let rawHeaders = rows[0] || [];
  
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i] || [];
    const normalizedCells = row.map(c => String(c || '').trim().toLowerCase());
    
    let matches = 0;
    if (normalizedCells.some(c => c.includes('name'))) matches++;
    if (normalizedCells.some(c => c.includes('email') || c.includes('user') || c.includes('login') || c.includes('identifier'))) matches++;
    if (normalizedCells.some(c => c.includes('pass') || c.includes('pwd'))) matches++;
    if (normalizedCells.some(c => c.includes('role') || c.includes('designation') || c.includes('type'))) matches++;
    
    if (matches >= 2) {
      headerRowIndex = i;
      rawHeaders = row;
      break;
    }
  }

  const headers = rawHeaders.map((h) => String(h || '').trim().toLowerCase());

  const nameIdx = headers.findIndex((h) => h.includes('name') && !h.includes('user'));
  const emailIdx = headers.findIndex((h) => 
    h.includes('email') || 
    h.includes('username') || 
    h.includes('user') || 
    h.includes('identifier') || 
    h.includes('login')
  );
  const passwordIdx = headers.findIndex((h) => 
    h.includes('password') || 
    h.includes('pass') || 
    h.includes('pwd')
  );
  const roleIdx = headers.findIndex((h) => 
    h.includes('role') || 
    h.includes('designation') || 
    h.includes('type')
  );
  const departmentIdx = headers.findIndex((h) => h.includes('department') || h.includes('dept') || h.includes('branch') || h.includes('course') || h.includes('subject'));
  const semesterIdx = headers.findIndex((h) => h.includes('semester') || h.includes('sem') || h.includes('year'));
  const sectionIdx = headers.findIndex((h) => h.includes('section') || h.includes('sec') || h.includes('class'));

  if (emailIdx === -1 || passwordIdx === -1 || roleIdx === -1) {
    throw new Error(
      'Required headers not found. Ensure your file contains columns for Name, Email/Username, Password, and Role.'
    );
  }

  const validUsers = [];

  // 2. Data row validation and collection (start reading after the detected header row)
  for (let i = headerRowIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0 || row.every((cell) => cell === undefined || String(cell).trim() === '')) {
      continue; // Skip empty rows
    }

    const name = nameIdx !== -1 ? String(row[nameIdx] || '').trim() : '';
    const email = String(row[emailIdx] || '').trim();
    const password = String(row[passwordIdx] || '').trim();
    const rawRole = String(row[roleIdx] || '').trim().toLowerCase();
    
    // Normalize role strings
    let role = '';
    if (rawRole.includes('student') || rawRole.includes('stu')) {
      role = 'student';
    } else if (rawRole.includes('admin') || rawRole.includes('system') || rawRole.includes('manager') || rawRole.includes('sys') || rawRole.includes('mgr')) {
      role = 'admin';
    } else if (rawRole.includes('faculty') || rawRole.includes('fac') || rawRole.includes('teacher') || rawRole.includes('prof')) {
      role = 'faculty';
    } else if (rawRole !== '') {
      role = 'faculty'; // Default fallback
    }

    const department = departmentIdx !== -1 ? String(row[departmentIdx] || '').trim() : '';
    const semester = semesterIdx !== -1 ? String(row[semesterIdx] || '').trim() : '';
    const section = sectionIdx !== -1 ? String(row[sectionIdx] || '').trim() : '';

    // Run validations
    const errors = {};
    if (isBlank(name)) {
      errors.name = 'Full Name is required.';
    } else if (!isValidName(name)) {
      errors.name = 'Full name must contain letters and spaces only.';
    }

    if (isBlank(email)) {
      errors.email = 'Email is required.';
    } else if (!isValidEmail(email)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (isBlank(password)) {
      errors.password = 'Password is required.';
    } else {
      const pwdMsg = passwordMessage(password);
      if (pwdMsg) {
        errors.password = pwdMsg;
      }
    }

    if (isBlank(rawRole)) {
      errors.role = 'Role is required.';
    } else if (!role) {
      errors.role = 'Role must be student, faculty, or admin.';
    }

    // Student-specific fields validation
    if (role === 'student') {
      if (isBlank(department)) {
        errors.department_code = 'Department is required.';
      }
      if (isBlank(semester)) {
        errors.semester_term = 'Semester is required.';
      }
      if (isBlank(section)) {
        errors.section_name = 'Section is required.';
      }
    }

    const hasErrors = Object.keys(errors).length > 0;

    validUsers.push({
      id: `uploaded-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 5)}`,
      name: name || (email ? email.split('@')[0] : 'Uploaded User'),
      email,
      password,
      role: role || rawRole || 'student',
      department: department || 'N/A',
      semester: semester || 'N/A',
      section: section || 'N/A',
      validationErrors: hasErrors ? errors : null,
    });
  }

  if (validUsers.length === 0) {
    throw new Error('No user rows were found in the uploaded file.');
  }

  return validUsers;
}

export function downloadExcelTemplate() {
  const headers = ['Name', 'Email', 'Password', 'Role', 'Department', 'Semester', 'Section'];
  const sampleData = [];
  
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template');
  
  XLSX.writeFile(workbook, 'campus_connect_template.xlsx');
}
