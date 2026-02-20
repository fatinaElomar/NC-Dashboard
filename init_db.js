const XLSX = require('xlsx');
const fs = require('fs');

const FILE_PATH = 'patients.xlsx';

// Arabic Headers
// ID: رقم الهوية
// Name: الاسم
// DateOfBirth: تاريخ الميلاد
// City: المدينة
// Phone: رقم الهاتف

const headers = [
    'رقم الهوية', 
    'الاسم', 
    'تاريخ الميلاد', 
    'المدينة', 
    'رقم الهاتف'
];

if (!fs.existsSync(FILE_PATH)) {
    // Create a new workbook and worksheet
    const wb = XLSX.utils.book_new();
    // Create an empty sheet with headers
    // We add one empty row with headers to define columns
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    
    XLSX.utils.book_append_sheet(wb, ws, 'Patients');
    XLSX.writeFile(wb, FILE_PATH);
    console.log(`Created ${FILE_PATH} with Arabic headers.`);
} else {
    console.log(`${FILE_PATH} already exists.`);
}
