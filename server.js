const express = require('express');
const bodyParser = require('body-parser');
const XLSX = require('xlsx');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3001;
const FILE_PATH = 'patients-data.xlsx';
const APPOINTMENTS_PATH = 'appointments.xlsx';
const USERS_PATH = 'users.xlsx';
const SETTINGS_PATH = 'settings.json';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Users Helpers
function readUsers() {
    if (!fs.existsSync(USERS_PATH)) {
        // Create initial admin user if not exists
        const adminPass = 'admin123';
        const hashedPassword = bcrypt.hashSync(adminPass, 10);
        const initialUsers = [{
            username: 'admin',
            password: hashedPassword,
            role: 'مدير'
        }];
        writeUsers(initialUsers);
        return initialUsers;
    }
    const workbook = XLSX.readFile(USERS_PATH);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    return XLSX.utils.sheet_to_json(worksheet);
}

function writeUsers(data) {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Users');
    XLSX.writeFile(workbook, USERS_PATH);
}

// Settings Helpers
function readSettings() {
    const defaultSettings = { systemName: 'مديكال بلس', logoUrl: '' };
    if (!fs.existsSync(SETTINGS_PATH)) {
        writeSettings(defaultSettings);
        return defaultSettings;
    }
    try {
        const data = fs.readFileSync(SETTINGS_PATH, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        return defaultSettings;
    }
}

function writeSettings(settings) {
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2), 'utf8');
}

// Header Normalization Map
const HEADER_MAP = {
    id: ['الرقم', 'رقم المريض', 'رقم الملف', 'id', 'ID'],
    name: ['الاسم', 'اسم المريض', 'الاسم الكامل', 'name', 'Name'],
    address: ['السكن', 'العنوان', 'المدينة', 'address', 'Address', 'city', 'City'],
    dob: ['تاريخ الميلاد', 'تاريخ ميلاد', 'dob', 'DOB'],
    age: ['العمر', 'age', 'Age'],
    regDate: ['تاريخ التسجيل', 'تاريخ الاضافة', 'regDate', 'RegDate']
};

function normalizeRow(row) {
    const normalized = {};
    for (const [key, aliases] of Object.entries(HEADER_MAP)) {
        const aliasFound = aliases.find(alias => row.hasOwnProperty(alias));
        normalized[key] = aliasFound !== undefined ? String(row[aliasFound]).trim() : '';
    }
    normalized.phone = row['رقم الهاتف'] || row['الهاتف'] || row['phone'] || row['Phone'] || '';
    return normalized;
}

function calculateAge(dob) {
    if (!dob) return '';
    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) return '';
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}

// Patients Helper: Read
function readData() {
    if (!fs.existsSync(FILE_PATH)) return [];
    const workbook = XLSX.readFile(FILE_PATH);
    let allPatients = [];
    workbook.SheetNames.forEach(sheetName => {
        const worksheet = workbook.Sheets[sheetName];
        const rawData = XLSX.utils.sheet_to_json(worksheet);
        const normalizedData = rawData.map(row => {
            const norm = normalizeRow(row);
            if (!norm.age && norm.dob) norm.age = calculateAge(norm.dob);
            return norm;
        });
        allPatients = allPatients.concat(normalizedData);
    });
    return allPatients;
}

// Patients Helper: Get next ID
function getNextId(patients) {
    if (patients.length === 0) return 1;
    let maxId = 0;
    patients.forEach(p => {
        const idNum = parseInt(p.id);
        if (!isNaN(idNum) && idNum > maxId) maxId = idNum;
    });
    return maxId + 1;
}

// Patients Helper: Get Sheet
function getSheetName(name) {
    if (!name) return 'ي';
    const firstChar = name.trim().charAt(0);
    const arabicAlphabet = ['أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي'];
    if (arabicAlphabet.includes(firstChar)) return firstChar;
    if (['إ', 'آ', 'ا'].includes(firstChar)) return 'أ';
    return 'أ';
}

// Patients Helper: Write
function writeData(data) {
    const workbook = XLSX.utils.book_new();
    const sheets = {};
    const saveMapping = { id: 'الرقم', name: 'الاسم', dob: 'تاريخ الميلاد', address: 'السكن', phone: 'رقم الهاتف', age: 'العمر', regDate: 'تاريخ التسجيل' };
    const arabicAlphabet = ['أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي'];
    arabicAlphabet.forEach(letter => sheets[letter] = []);
    data.forEach(item => {
        const sheetName = getSheetName(item.name);
        sheets[sheetName].push({
            [saveMapping.id]: item.id,
            [saveMapping.name]: item.name,
            [saveMapping.dob]: item.dob,
            [saveMapping.address]: item.address,
            [saveMapping.phone]: item.phone,
            [saveMapping.age]: item.age,
            [saveMapping.regDate]: item.regDate
        });
    });
    Object.keys(sheets).sort().forEach(sheetName => {
        const worksheet = XLSX.utils.json_to_sheet(sheets[sheetName]);
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    });
    XLSX.writeFile(workbook, FILE_PATH);
}

// Appointments Helpers
function readAppointments() {
    if (!fs.existsSync(APPOINTMENTS_PATH)) return [];
    const workbook = XLSX.readFile(APPOINTMENTS_PATH);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    return XLSX.utils.sheet_to_json(worksheet);
}

function writeAppointments(data) {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Appointments');
    XLSX.writeFile(workbook, APPOINTMENTS_PATH);
}

// API: Patients
app.get('/api/patients', (req, res) => {
    try {
        let patients = readData();
        const search = req.query.search ? req.query.search.toLowerCase() : '';
        if (search) {
            patients = patients.filter(p => p.name.toLowerCase().includes(search) || p.id.toLowerCase().includes(search) || (p.address && p.address.toLowerCase().includes(search)) || p.phone.toLowerCase().includes(search));
        }
        res.json(patients);
    } catch (error) {
        console.error('Error in GET /api/patients:', error);
        res.status(500).json({ error: 'Failed to read patients' });
    }
});

app.post('/api/patients', (req, res) => {
    try {
        const patients = readData();
        const newPatient = req.body;
        if (!newPatient.name) return res.status(400).json({ error: 'Name is required' });
        newPatient.id = String(getNextId(patients));
        if (newPatient.dob) newPatient.age = String(calculateAge(newPatient.dob));
        newPatient.regDate = new Date().toLocaleDateString('en-CA');
        patients.push(newPatient);
        writeData(patients);
        res.json({ success: true, patient: newPatient });
    } catch (error) {
        console.error('Error in POST /api/patients:', error);
        res.status(500).json({ error: 'Failed to save patient' });
    }
});

app.put('/api/patients/:id', (req, res) => {
    try {
        const patients = readData();
        const { id } = req.params;
        const updatedData = req.body;
        const index = patients.findIndex(p => p.id === String(id));

        if (index === -1) return res.status(404).json({ error: 'Patient not found' });

        // Update fields
        patients[index] = { ...patients[index], ...updatedData };

        // Recalculate age if dob is provided
        if (updatedData.dob) {
            patients[index].age = String(calculateAge(updatedData.dob));
        }

        writeData(patients);
        res.json({ success: true, patient: patients[index] });
    } catch (error) {
        console.error('Error in PUT /api/patients:', error);
        res.status(500).json({ error: 'Failed to update patient: ' + error.message });
    }
});

app.delete('/api/patients/:id', (req, res) => {
    try {
        let patients = readData();
        const { id } = req.params;
        const filtered = patients.filter(p => p.id !== String(id));

        if (patients.length === filtered.length) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        writeData(filtered);
        res.json({ success: true });
    } catch (error) {
        console.error('Error in DELETE /api/patients:', error);
        res.status(500).json({ error: 'Failed to delete patient' });
    }
});

app.get('/api/patients/export', (req, res) => {
    try {
        if (!fs.existsSync(FILE_PATH)) {
            return res.status(404).json({ error: 'File not found' });
        }
        res.download(FILE_PATH, 'patients-data.xlsx');
    } catch (error) {
        console.error('Error exporting patients:', error);
        res.status(500).json({ error: 'Failed to export patients' });
    }
});

// API: Appointments
app.get('/api/appointments', (req, res) => {
    try {
        const appointments = readAppointments();
        const patients = readData();

        // Enrich appointments with patient names
        const enriched = appointments.map(appt => {
            const patient = patients.find(p => p.id === String(appt.patientId));
            return {
                ...appt,
                patientName: patient ? patient.name : 'Unknown'
            };
        });

        // Sort by date and time
        enriched.sort((a, b) => {
            const dateA = new Date(`${a.date} ${a.time}`);
            const dateB = new Date(`${b.date} ${b.time}`);
            return dateA - dateB;
        });

        res.json(enriched);
    } catch (error) { res.status(500).json({ error: 'Failed to fetch appointments' }); }
});

app.post('/api/appointments', (req, res) => {
    try {
        const appointments = readAppointments();
        const newAppt = req.body;
        if (!newAppt.patientId || !newAppt.date || !newAppt.time) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        newAppt.id = Date.now(); // Simple unique ID
        appointments.push(newAppt);
        writeAppointments(appointments);
        res.json({ success: true, appointment: newAppt });
    } catch (error) { res.status(500).json({ error: 'Failed to save appointment' }); }
});

app.delete('/api/appointments/:id', (req, res) => {
    try {
        let appointments = readAppointments();
        const targetId = Number(req.params.id);
        const filtered = appointments.filter(a => a.id !== targetId);
        if (appointments.length === filtered.length) return res.status(404).json({ error: 'Not found' });
        writeAppointments(filtered);
        res.json({ success: true });
    } catch (error) { res.status(500).json({ error: 'Failed to delete' }); }
});

// API: Auth
app.post('/api/auth/login', (req, res) => {
    try {
        const { username, password } = req.body;
        const users = readUsers();
        const user = users.find(u => u.username === username);

        if (!user) {
            return res.status(401).json({ success: false, error: 'المستخدم غير موجود' });
        }

        const isMatch = bcrypt.compareSync(password, user.password);
        if (isMatch) {
            // In a real app we'd use JWT, but for this demo simple success is enough
            res.json({ success: true, user: { username: user.username, role: user.role } });
        } else {
            res.status(401).json({ success: false, error: 'كلمة المرور خاطئة' });
        }
    } catch (error) { res.status(500).json({ error: 'خطأ في المصادقة' }); }
});

app.post('/api/auth/update', (req, res) => {
    try {
        const { currentUsername, newUsername, newPassword } = req.body;
        const users = readUsers();
        const userIndex = users.findIndex(u => u.username === currentUsername);

        if (userIndex === -1) {
            return res.status(404).json({ success: false, error: 'المستخدم غير موجود' });
        }

        if (newUsername) users[userIndex].username = newUsername;
        if (newPassword) {
            users[userIndex].password = bcrypt.hashSync(newPassword, 10);
        }

        writeUsers(users);
        res.json({ success: true, user: { username: users[userIndex].username, role: users[userIndex].role } });
    } catch (error) {
        res.status(500).json({ error: 'فشل تحديث البيانات' });
    }
});

// API: System Settings
app.get('/api/settings', (req, res) => {
    res.json(readSettings());
});

app.post('/api/settings', (req, res) => {
    try {
        const { systemName, logoUrl } = req.body;
        const settings = readSettings();
        if (systemName) settings.systemName = systemName;
        if (logoUrl !== undefined) settings.logoUrl = logoUrl;
        writeSettings(settings);
        res.json({ success: true, settings });
    } catch (error) {
        res.status(500).json({ error: 'فشل حفظ الإعدادات' });
    }
});

// Reminders (Simple memory-based for now or we could add another XLSX)
let reminders = [];

app.get('/api/reminders', (req, res) => {
    res.json(reminders);
});

app.post('/api/reminders', (req, res) => {
    const newReminder = req.body;
    newReminder.id = Date.now();
    reminders.push(newReminder);
    res.json({ success: true, reminder: newReminder });
});

// Serve frontend
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    // Initialize users on start
    readUsers();
});
