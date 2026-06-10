import * as XLSX from 'xlsx';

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
    
    // Normalize role strings (be highly forgiving: unrecognized non-empty roles default to faculty)
    let rawRole = String(row[roleIdx] || '').trim().toLowerCase();
    let role = '';
    if (rawRole.includes('student') || rawRole.includes('stu')) {
      role = 'student';
    } else if (rawRole.includes('admin') || rawRole.includes('system') || rawRole.includes('manager') || rawRole.includes('sys') || rawRole.includes('mgr')) {
      role = 'admin';
    } else if (rawRole !== '') {
      role = 'faculty';
    }

    // Reject rows missing critical fields
    if (!email || !password || !role) {
      continue; // Skip invalid rows silently
    }

    const department = departmentIdx !== -1 ? String(row[departmentIdx] || '').trim() : '';
    const semester = semesterIdx !== -1 ? String(row[semesterIdx] || '').trim() : '';
    const section = sectionIdx !== -1 ? String(row[sectionIdx] || '').trim() : '';

    validUsers.push({
      id: `uploaded-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 5)}`,
      name: name || email.split('@')[0], // Fallback name
      email,
      password,
      role,
      department: department || 'Cryptography',
      semester: semester || 'VI',
      section: section || 'A',
    });
  }

  if (validUsers.length === 0) {
    throw new Error('No valid user rows containing email, password, and student/faculty roles were found.');
  }

  return validUsers;
}
