const API_URL = '/api/patients';
const APPT_API_URL = '/api/appointments';

// DOM Elements
const patientsTableBody = document.getElementById('patientsTableBody');
const searchInput = document.getElementById('searchInput');
const addPatientBtn = document.getElementById('addPatientBtn');
const patientModal = document.getElementById('patientModal');
const closeModal = document.querySelector('.close-modal');
const cancelBtn = document.getElementById('cancelBtn');
const patientForm = document.getElementById('patientForm');
const modalTitle = document.getElementById('modalTitle');
const originalIdInput = document.getElementById('originalId');
const totalPatientsCount = document.getElementById('totalPatients');
const exportPatientsBtn = document.getElementById('exportPatientsBtn');
const addPatientBtnMain = document.getElementById('addPatientBtnMain');

// Navigation & View Elements
const navAppointments = document.getElementById('navAppointments');
const navPatients = document.getElementById('navPatients');
const navReminders = document.getElementById('navReminders');
const navSettings = document.getElementById('navSettings');
const navLogout = document.getElementById('navLogout');
const appointmentsView = document.getElementById('appointmentsView');
const patientsView = document.getElementById('patientsView');
const remindersView = document.getElementById('remindersView');
const settingsView = document.getElementById('settingsView');
const remindersList = document.getElementById('remindersList');
const sidebarToggle = document.getElementById('sidebarToggle');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const globalSearchContainer = document.getElementById('globalSearchContainer');
const loginOverlay = document.getElementById('loginOverlay');
const appLayout = document.getElementById('appLayout');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const notificationBell = document.getElementById('notificationBell');
const notificationBadge = document.querySelector('.notification-bell .badge');
const notificationsDropdown = document.getElementById('notificationsDropdown');
const dropdownNotificationsList = document.getElementById('dropdownNotificationsList');
const viewAllNotifications = document.getElementById('viewAllNotifications');
const systemSettingsForm = document.getElementById('systemSettingsForm');
const accountSecurityForm = document.getElementById('accountSecurityForm');
const sidebarSystemName = document.getElementById('sidebarSystemName');
const sidebarLogo = document.getElementById('sidebarLogo');
const sidebarIcon = document.getElementById('sidebarIcon');
const loginSystemName = document.getElementById('loginSystemName');
const loginLogo = document.getElementById('loginLogo');
const loginIcon = document.getElementById('loginIcon');
const logoUploadInput = document.getElementById('logoUploadInput');
const addReminderBtn = document.getElementById('addReminderBtn');
const reminderModal = document.getElementById('reminderModal');
const reminderForm = document.getElementById('reminderForm');
const closeReminderModal = document.getElementById('closeReminderModal');
const cancelReminderBtn = document.getElementById('cancelReminderBtn');

// Appointment Elements
const todayAppointmentsList = document.getElementById('todayAppointments');
const upcomingAppointmentsList = document.getElementById('upcomingAppointments');
const apptModal = document.getElementById('apptModal');
const closeApptModal = document.getElementById('closeApptModal');
const cancelApptBtn = document.getElementById('cancelApptBtn');
const apptForm = document.getElementById('apptForm');
const apptPatientIdInput = document.getElementById('apptPatientId');
const apptPatientSearchInput = document.getElementById('apptPatientSearch');
const patientSearchResults = document.getElementById('patientSearchResults');
const apptPatientNameDisplay = document.getElementById('apptPatientNameDisplay');
const apptPatientNameDisplayContainer = document.getElementById('apptPatientNameDisplayContainer');
const changePatientBtn = document.getElementById('changePatientBtn');
const bookApptDashboardBtn = document.getElementById('bookApptDashboardBtn');

// State
let isEditing = false;
let allPatientsData = [];
let allAppointmentsData = [];
let currentPage = 1;
const recordsPerPage = 20;

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    fetchSettings();
    checkSession();
    fetchAppointments();
    fetchReminders();
    switchView('appointments');

    // Check deadlines every minute
    setInterval(checkAppointmentDeadlines, 60000);
});

function checkSession() {
    const user = localStorage.getItem('medicalUser');
    if (user) {
        showApp();
    } else {
        hideApp();
    }
}

function showApp() {
    loginOverlay.style.display = 'none';
    appLayout.style.display = 'flex';
    fetchPatients();
}

function hideApp() {
    loginOverlay.style.display = 'flex';
    appLayout.style.display = 'none';
}

// Event Listeners
searchInput.addEventListener('input', debounce(fetchPatients, 300));

addPatientBtn.addEventListener('click', () => {
    openModal();
});

if (addPatientBtnMain) {
    addPatientBtnMain.addEventListener('click', () => {
        openModal();
    });
}

if (exportPatientsBtn) {
    exportPatientsBtn.addEventListener('click', () => {
        window.location.href = '/api/patients/export';
    });
}

closeModal.addEventListener('click', closeModalFn);
cancelBtn.addEventListener('click', closeModalFn);

patientForm.addEventListener('submit', handleFormSubmit);

window.addEventListener('click', (e) => {
    if (e.target == patientModal) closeModalFn();
    if (e.target == apptModal) closeApptModalFn();
});

closeApptModal.addEventListener('click', closeApptModalFn);
cancelApptBtn.addEventListener('click', closeApptModalFn);
apptForm.addEventListener('submit', handleApptSubmit);
bookApptDashboardBtn.addEventListener('click', () => {
    openApptModal();
});

changePatientBtn.addEventListener('click', () => {
    apptPatientIdInput.value = '';
    apptPatientSearchInput.value = '';
    apptPatientSearchInput.style.display = 'block';
    apptPatientNameDisplayContainer.style.display = 'none';
    apptPatientSearchInput.focus();
});

apptPatientSearchInput.addEventListener('input', debounce(async (e) => {
    const query = e.target.value;
    if (query.length < 2) {
        patientSearchResults.style.display = 'none';
        return;
    }

    try {
        const response = await fetch(`${API_URL}?search=${encodeURIComponent(query)}`);
        const patients = await response.json();
        renderPatientSearchResults(patients);
    } catch (error) {
        console.error('Error searching patients:', error);
    }
}, 300));

// Close search results when clicking outside
window.addEventListener('click', (e) => {
    if (e.target !== apptPatientSearchInput) {
        patientSearchResults.style.display = 'none';
    }
});

navAppointments.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('appointments');
});

navPatients.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('patients');
});

navReminders.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('reminders');
});

navSettings.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('settings');
});

notificationBell.addEventListener('click', (e) => {
    e.stopPropagation();
    notificationsDropdown.classList.toggle('active');
    if (notificationsDropdown.classList.contains('active')) {
        fetchReminders();
    }
});

systemSettingsForm.addEventListener('submit', handleSettingsSubmit);
accountSecurityForm.addEventListener('submit', handleAccountUpdate);

logoUploadInput.addEventListener('change', handleLogoUpload);

// Responsive Sidebar Toggle
if (sidebarToggle) {
    sidebarToggle.addEventListener('click', toggleSidebar);
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', closeSidebar);
}

function toggleSidebar() {
    appLayout.classList.toggle('sidebar-active');
    sidebarOverlay.classList.toggle('active');
}

function closeSidebar() {
    appLayout.classList.remove('sidebar-active');
    if (sidebarOverlay) sidebarOverlay.classList.remove('active');
}

viewAllNotifications.addEventListener('click', (e) => {
    e.preventDefault();
    notificationsDropdown.classList.remove('active');
    switchView('reminders');
});

// Close dropdown when clicking outside
window.addEventListener('click', (e) => {
    if (!notificationBell.contains(e.target) && !notificationsDropdown.contains(e.target)) {
        notificationsDropdown.classList.remove('active');
    }
});

navLogout.addEventListener('click', (e) => {
    e.preventDefault();
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        localStorage.removeItem('medicalUser');
        hideApp();
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();
        if (data.success) {
            localStorage.setItem('medicalUser', JSON.stringify(data.user));
            showApp();
            loginForm.reset();
            loginError.style.display = 'none';
        } else {
            loginError.textContent = data.error;
            loginError.style.display = 'block';
        }
    } catch (error) {
        loginError.textContent = 'خطأ في الاتصال بالخادم';
        loginError.style.display = 'block';
    }
});

addReminderBtn.addEventListener('click', () => {
    reminderModal.style.display = 'flex';
});

closeReminderModal.addEventListener('click', () => reminderModal.style.display = 'none');
cancelReminderBtn.addEventListener('click', () => reminderModal.style.display = 'none');

reminderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = document.getElementById('reminderText').value;

    try {
        const response = await fetch('/api/reminders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });
        const data = await response.json();
        if (data.success) {
            reminderModal.style.display = 'none';
            reminderForm.reset();
            fetchReminders();
        }
    } catch (error) {
        console.error('Error adding reminder:', error);
    }
});

// Functions

function switchView(view) {
    // Update active nav state
    navAppointments.classList.remove('active');
    navPatients.classList.remove('active');
    navReminders.classList.remove('active');
    navSettings.classList.remove('active');

    // Hide all views
    appointmentsView.style.display = 'none';
    patientsView.style.display = 'none';
    remindersView.style.display = 'none';
    settingsView.style.display = 'none';

    if (view === 'appointments') {
        navAppointments.classList.add('active');
        appointmentsView.style.display = 'block';
        addPatientBtn.style.display = 'none';
        globalSearchContainer.style.visibility = 'hidden';
    } else if (view === 'patients') {
        navPatients.classList.add('active');
        patientsView.style.display = 'block';
        addPatientBtn.style.display = 'flex';
        globalSearchContainer.style.visibility = 'visible';
        fetchPatients();
    } else if (view === 'reminders') {
        navReminders.classList.add('active');
        remindersView.style.display = 'block';
        addPatientBtn.style.display = 'none';
        globalSearchContainer.style.visibility = 'hidden';
        fetchReminders();
    } else if (view === 'settings') {
        navSettings.classList.add('active');
        settingsView.style.display = 'block';
        addPatientBtn.style.display = 'none';
        globalSearchContainer.style.visibility = 'hidden';

        // Fill settings form
        fetch('/api/settings')
            .then(res => res.json())
            .then(data => {
                document.getElementById('settingSystemName').value = data.systemName;
                document.getElementById('settingLogoUrl').value = data.logoUrl;
            });
    }

    // Close sidebar on mobile after navigation
    if (window.innerWidth <= 768) {
        closeSidebar();
    }
}

async function fetchPatients() {
    const query = searchInput.value;
    const tbody = patientsTableBody;

    // Show loading state for large data sets
    if (!query && allPatientsData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 40px;"><i class="fas fa-spinner fa-spin" style="font-size: 24px; color: #0D8ABC; margin-bottom: 10px;"></i><br>جاري تحميل آلاف السجلات...</td></tr>';
    }

    try {
        const response = await fetch(`${API_URL}?search=${encodeURIComponent(query)}`);
        allPatientsData = await response.json();

        currentPage = 1; // Reset to page 1 on new search/load
        renderPatientsPage();
        updateStats(allPatientsData.length);
    } catch (error) {
        console.error('Error fetching patients:', error);
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 40px; color: #ef4444;">حدث خطأ أثناء تحميل البيانات</td></tr>';
    }
}

function updateStats(count) {
    if (totalPatientsCount) {
        totalPatientsCount.textContent = count;
    }
}

function renderPatientsPage() {
    const start = (currentPage - 1) * recordsPerPage;
    const end = start + recordsPerPage;
    const paginatedPatients = allPatientsData.slice(start, end);

    patientsTableBody.innerHTML = '';

    if (allPatientsData.length === 0) {
        patientsTableBody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 40px; color: #64748b;">لا توجد بيانات متاحة حالياً</td></tr>';
        return;
    }

    paginatedPatients.forEach((patient, index) => {
        const row = document.createElement('tr');
        row.style.animation = `modalIn 0.3s ease-out forwards ${index * 0.05}s`;
        row.style.opacity = '0';

        row.innerHTML = `
            <td style="font-weight: 700; color: #0f172a;">${patient.id}</td>
            <td style="font-weight: 600;">${patient.name}</td>
            <td style="font-weight: 600; color: #0D8ABC;">${patient.age || '-'}</td>
            <td><i class="fas fa-map-marker-alt" style="margin-left: 8px; color: #94a3b8;"></i>${patient.address || ''}</td>
            <td><i class="fas fa-phone-alt" style="margin-left: 8px; color: #94a3b8;"></i>${patient.phone || ''}</td>
            <td><i class="far fa-calendar-check" style="margin-left: 8px; color: #94a3b8;"></i>${patient.regDate || ''}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-primary btn-icon" onclick="bookAppointment('${patient.id}', '${patient.name}')" title="حجز موعد" style="background: var(--success);">
                        <i class="fas fa-calendar-plus"></i>
                    </button>
                    <button class="btn-edit btn-icon" onclick="editPatient('${patient.id}')" title="تعديل">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-danger btn-icon" onclick="deletePatient('${patient.id}')" title="حذف">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            </td>
        `;
        patientsTableBody.appendChild(row);
    });

    // Add "Load More" button if there's more data
    if (end < allPatientsData.length) {
        const loadMoreRow = document.createElement('tr');
        loadMoreRow.innerHTML = `
            <td colspan="7" style="text-align:center; padding: 20px; background: transparent;">
                <button class="btn-secondary" onclick="loadMoreRecords()" style="width: 200px; justify-content: center; margin: 0 auto;">
                    عرض المزيد...
                </button>
            </td>
        `;
        patientsTableBody.appendChild(loadMoreRow);
    }
}

window.loadMoreRecords = function () {
    currentPage++;
    const start = (currentPage - 1) * recordsPerPage;
    const end = start + recordsPerPage;
    const nextBatch = allPatientsData.slice(start, end);

    // Remove the "Load More" row
    if (patientsTableBody.lastChild) {
        patientsTableBody.removeChild(patientsTableBody.lastChild);
    }

    nextBatch.forEach((patient, index) => {
        const row = document.createElement('tr');
        row.style.animation = `modalIn 0.3s ease-out forwards ${index * 0.05}s`;
        row.style.opacity = '0';

        row.innerHTML = `
            <td style="font-weight: 700; color: #0f172a;">${patient.id}</td>
            <td style="font-weight: 600;">${patient.name}</td>
            <td style="font-weight: 600; color: #0D8ABC;">${patient.age || '-'}</td>
            <td><i class="fas fa-map-marker-alt" style="margin-left: 8px; color: #94a3b8;"></i>${patient.address || ''}</td>
            <td><i class="fas fa-phone-alt" style="margin-left: 8px; color: #94a3b8;"></i>${patient.phone || ''}</td>
            <td><i class="far fa-calendar-check" style="margin-left: 8px; color: #94a3b8;"></i>${patient.regDate || ''}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-primary btn-icon" onclick="bookAppointment('${patient.id}', '${patient.name}')" title="حجز موعد" style="background: var(--success);">
                        <i class="fas fa-calendar-plus"></i>
                    </button>
                    <button class="btn-edit btn-icon" onclick="editPatient('${patient.id}')" title="تعديل">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-danger btn-icon" onclick="deletePatient('${patient.id}')" title="حذف">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            </td>
        `;
        patientsTableBody.appendChild(row);
    });

    // Add back "Load More" button if there's still more data
    if (end < allPatientsData.length) {
        const loadMoreRow = document.createElement('tr');
        loadMoreRow.innerHTML = `
            <td colspan="7" style="text-align:center; padding: 20px; background: transparent;">
                <button class="btn-secondary" onclick="loadMoreRecords()" style="width: 200px; justify-content: center; margin: 0 auto;">
                    عرض المزيد...
                </button>
            </td>
        `;
        patientsTableBody.appendChild(loadMoreRow);
    }
}

function openModal(patient = null) {
    patientModal.style.display = 'flex';
    if (patient) {
        isEditing = true;
        modalTitle.textContent = 'تعديل بيانات المريض';
        originalIdInput.value = patient.id;

        document.getElementById('name').value = patient.name;
        document.getElementById('dob').value = patient.dob;
        document.getElementById('address').value = patient.address;
        document.getElementById('phone').value = patient.phone;
    } else {
        isEditing = false;
        modalTitle.textContent = 'إضافة مريض جديد';
        patientForm.reset();
        originalIdInput.value = '';
    }
}

function closeModalFn() {
    patientModal.style.display = 'none';
}

async function handleFormSubmit(e) {
    e.preventDefault();

    const formData = new FormData(patientForm);
    const data = Object.fromEntries(formData.entries());

    try {
        let response;
        if (isEditing) {
            const originalId = originalIdInput.value;
            response = await fetch(`${API_URL}/${originalId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } else {
            response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        }

        const result = await response.json();

        if (result.success) {
            closeModalFn();
            fetchPatients();
        } else {
            alert('خطأ: ' + (result.error || result.message || 'فشلت العملية'));
        }
    } catch (error) {
        console.error('Error saving patient:', error);
        alert('حدث خطأ أثناء الحفظ: ' + error.message);
    }
}

// Expose these to global scope for inline onclick handlers
window.editPatient = function (id) {
    const patient = allPatientsData.find(p => p.id === String(id));
    if (patient) openModal(patient);
};

window.deletePatient = async function (id) {
    if (confirm('هل أنت متأكد من حذف هذا المريض؟')) {
        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE'
            });
            const result = await response.json();

            if (result.success) {
                fetchPatients();
            } else {
                alert('فشل الحذف');
            }
        } catch (error) {
            console.error('Error deleting:', error);
        }
    }
};

// Appointment Functions

async function fetchAppointments() {
    try {
        const response = await fetch(APPT_API_URL);
        allAppointmentsData = await response.json();
        renderAppointmentsDashboard(allAppointmentsData);
        checkAppointmentDeadlines();
    } catch (error) {
        console.error('Error fetching appointments:', error);
    }
}

function renderAppointmentsDashboard(appointments) {
    todayAppointmentsList.innerHTML = '';
    upcomingAppointmentsList.innerHTML = '';

    const todayStr = new Date().toLocaleDateString('en-CA');

    const todayAppts = appointments.filter(a => a.date === todayStr);
    const upcomingAppts = appointments.filter(a => a.date > todayStr);

    if (todayAppts.length === 0) {
        todayAppointmentsList.innerHTML = '<div class="empty-state">لا توجد مواعيد لليوم</div>';
    } else {
        todayAppts.forEach(appt => todayAppointmentsList.appendChild(createApptItem(appt)));
    }

    if (upcomingAppts.length === 0) {
        upcomingAppointmentsList.innerHTML = '<div class="empty-state">لا توجد مواعيد قادمة</div>';
    } else {
        upcomingAppts.forEach(appt => upcomingAppointmentsList.appendChild(createApptItem(appt)));
    }
}

function createApptItem(appt) {
    const div = document.createElement('div');
    div.className = 'appt-item';
    div.innerHTML = `
        <div class="appt-info">
            <span class="appt-name">${appt.patientName}</span>
            <span class="appt-time">
                <i class="fas fa-clock"></i> ${appt.date} | ${appt.time}
            </span>
            ${appt.notes ? `<span style="font-size: 11px; color: #94a3b8;">${appt.notes}</span>` : ''}
        </div>
        <div class="appt-actions">
            <button class="btn-primary btn-icon btn-sm" onclick="bookAppointment('${appt.patientId}', '${appt.patientName}')" title="موعد جديد" style="background: var(--success);">
                <i class="fas fa-plus"></i>
            </button>
            <button class="btn-danger btn-icon btn-sm" onclick="deleteAppointment(${appt.id})" title="حذف الموعد">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    return div;
}

window.bookAppointment = function (id, name) {
    openApptModal(id, name);
};

function openApptModal(id = null, name = null) {
    apptModal.style.display = 'flex';
    if (id && name) {
        // Pre-selected patient
        apptPatientIdInput.value = id;
        apptPatientSearchInput.style.display = 'none';
        apptPatientNameDisplay.value = name;
        apptPatientNameDisplayContainer.style.display = 'block';
    } else {
        // Manual search choice
        apptPatientIdInput.value = '';
        apptPatientSearchInput.value = '';
        apptPatientSearchInput.style.display = 'block';
        apptPatientNameDisplayContainer.style.display = 'none';
    }
}

function renderPatientSearchResults(patients) {
    patientSearchResults.innerHTML = '';
    if (patients.length === 0) {
        patientSearchResults.innerHTML = '<div class="result-item">لا توجد نتائج</div>';
    } else {
        // Only show first 5 results for speed
        patients.slice(0, 5).forEach(patient => {
            const item = document.createElement('div');
            item.className = 'result-item';
            item.innerHTML = `
                <span class="result-name">${patient.name}</span>
                <span class="result-id">#${patient.id}</span>
            `;
            item.onclick = () => selectPatientForAppt(patient);
            patientSearchResults.appendChild(item);
        });
    }
    patientSearchResults.style.display = 'block';
}

function selectPatientForAppt(patient) {
    apptPatientIdInput.value = patient.id;
    apptPatientSearchInput.style.display = 'none';
    apptPatientNameDisplay.value = patient.name;
    apptPatientNameDisplayContainer.style.display = 'block';
    patientSearchResults.style.display = 'none';
}

function closeApptModalFn() {
    apptModal.style.display = 'none';
    apptForm.reset();
    apptPatientSearchInput.style.display = 'block';
    apptPatientNameDisplayContainer.style.display = 'none';
}

async function handleApptSubmit(e) {
    e.preventDefault();
    const formData = new FormData(apptForm);
    const data = Object.fromEntries(formData.entries());

    try {
        const response = await fetch(APPT_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (result.success) {
            closeApptModalFn();
            fetchAppointments();
        } else {
            alert('خطأ في حجز الموعد');
        }
    } catch (error) {
        console.error('Error saving appointment:', error);
    }
}

window.deleteAppointment = async function (id) {
    if (confirm('هل أنت متأكد من حذف هذا الموعد؟')) {
        try {
            const response = await fetch(`${APPT_API_URL}/${id}`, {
                method: 'DELETE'
            });
            const result = await response.json();
            if (result.success) {
                fetchAppointments();
            }
        } catch (error) {
            console.error('Error deleting appointment:', error);
        }
    }
};

async function fetchReminders() {
    try {
        const response = await fetch('/api/reminders');
        const data = await response.json();

        // Update notification badge
        if (data.length > 0) {
            notificationBadge.textContent = data.length;
            notificationBadge.style.display = 'block';
        } else {
            notificationBadge.style.display = 'none';
        }

        // Render in standalone Reminders view
        if (remindersList) {
            remindersList.innerHTML = '';
            if (data.length === 0) {
                remindersList.innerHTML = '<div class="empty-state">لا توجد تذكيرات نشطة</div>';
            } else {
                data.reverse().forEach(reminder => {
                    const item = document.createElement('div');
                    item.className = 'appt-item';
                    item.style.marginBottom = '10px';
                    item.innerHTML = `
                        <div class="appt-info">
                            <span class="appt-name" style="font-size: 14px;">${reminder.text}</span>
                        </div>
                    `;
                    remindersList.appendChild(item);
                });
            }
        }

        // Render in Header Dropdown Bubble
        if (dropdownNotificationsList) {
            dropdownNotificationsList.innerHTML = '';
            if (data.length === 0) {
                dropdownNotificationsList.innerHTML = '<div class="empty-state">لا توجد إشعارات جديدة</div>';
            } else {
                // Take only last 5 for dropdown
                const recent = [...data].reverse().slice(0, 5);
                recent.forEach(reminder => {
                    const item = document.createElement('div');
                    item.className = 'dropdown-item';
                    item.innerHTML = `
                        <div class="dropdown-item-content">${reminder.text}</div>
                    `;
                    dropdownNotificationsList.appendChild(item);
                });
            }
        }
    } catch (error) {
        console.error('Error fetching reminders:', error);
    }
}

async function checkAppointmentDeadlines() {
    if (allAppointmentsData.length === 0) return;

    const now = new Date();

    allAppointmentsData.forEach(async (appt) => {
        const apptDate = new Date(`${appt.date} ${appt.time}`);
        const diffMs = apptDate - now;
        const diffMins = diffMs / 1000 / 60;

        // Check if appointment is in the future
        if (diffMins <= 0) return;

        // 5 Hours Threshold (300 minutes)
        if (diffMins <= 300 && diffMins > 290) {
            triggerThresholdReminder(appt, '5h', '5 ساعات');
        }

        // 0.5 Hour Threshold (30 minutes)
        if (diffMins <= 30 && diffMins > 20) {
            triggerThresholdReminder(appt, '0.5h', '30 دقيقة (نصف ساعة)');
        }
    });
}

async function triggerThresholdReminder(appt, thresholdId, label) {
    const storageKey = `notified_${appt.id}_${thresholdId}`;
    if (localStorage.getItem(storageKey)) return;

    const reminderText = `تذكير: موعد ${appt.patientName} غداً/اليوم سيبدأ بعد ${label}`;

    try {
        const response = await fetch('/api/reminders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: reminderText })
        });
        const data = await response.json();
        if (data.success) {
            localStorage.setItem(storageKey, 'true');
            fetchReminders();
        }
    } catch (error) {
        console.error('Error triggering auto-reminder:', error);
    }
}

async function fetchSettings() {
    try {
        const res = await fetch('/api/settings');
        const data = await res.json();
        applyBranding(data);
    } catch (e) { console.error('Error fetching settings'); }
}

function applyBranding(settings) {
    const { systemName, logoUrl } = settings;

    // Update labels
    if (sidebarSystemName) sidebarSystemName.textContent = systemName;
    if (loginSystemName) loginSystemName.textContent = systemName;
    document.title = `${systemName} | نظام الإدارة المتكامل`;

    // Update logos
    if (logoUrl) {
        [sidebarLogo, loginLogo].forEach(img => {
            if (img) {
                img.src = logoUrl;
                img.style.display = 'block';
            }
        });
        [sidebarIcon, loginIcon].forEach(icon => {
            if (icon) icon.style.display = 'none';
        });
    } else {
        [sidebarLogo, loginLogo].forEach(img => {
            if (img) img.style.display = 'none';
        });
        [sidebarIcon, loginIcon].forEach(icon => {
            if (icon) icon.style.display = 'block';
        });
    }
}

async function handleSettingsSubmit(e) {
    e.preventDefault();
    const systemName = document.getElementById('settingSystemName').value;
    const logoUrl = document.getElementById('settingLogoUrl').value;

    try {
        const response = await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ systemName, logoUrl })
        });
        const data = await response.json();
        if (data.success) {
            applyBranding(data.settings);
            alert('تم حفظ إعدادات النظام بنجاح');
        }
    } catch (error) {
        alert('حدث خطأ أثناء حفظ الإعدادات');
    }
}

async function handleAccountUpdate(e) {
    e.preventDefault();
    const userStr = localStorage.getItem('medicalUser');
    if (!userStr) return;

    const currentUsername = JSON.parse(userStr).username;
    const newUsername = document.getElementById('settingUsername').value;
    const newPassword = document.getElementById('settingPassword').value;

    if (!newUsername && !newPassword) {
        alert('يرجى إدخال اسم مستخدم أو كلمة مرور للتحديث');
        return;
    }

    try {
        const response = await fetch('/api/auth/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentUsername, newUsername, newPassword })
        });
        const data = await response.json();
        if (data.success) {
            localStorage.setItem('medicalUser', JSON.stringify(data.user));
            document.getElementById('settingUsername').value = '';
            document.getElementById('settingPassword').value = '';
            alert('تمت تحديث بيانات الدخول بنجاح. يرجى استخدام البيانات الجديدة في المرة القادمة.');
        } else {
            alert('خطأ: ' + data.error);
        }
    } catch (error) {
        alert('حدث خطأ أثناء تحديث الحساب');
    }
}

function handleLogoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
        alert('حجم الصورة كبير جداً. يرجى اختيار صورة أقل من 2 ميجابايت.');
        e.target.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = function (event) {
        const base64String = event.target.result;
        document.getElementById('settingLogoUrl').value = base64String;

        // Preview immediately
        applyBranding({
            systemName: document.getElementById('settingSystemName').value,
            logoUrl: base64String
        });
    };
    reader.readAsDataURL(file);
}

// Utils
function debounce(func, wait) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}
