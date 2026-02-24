// Firebase Configuration
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const storage = firebase.storage();

// App State
let currentUser = null;
let currentStudent = null;
let adminCalendar = null;
let studentCalendar = null;

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadStudents();
    loadVideos();
    loadMaterials();
    loadMessages();
    updateDateTime();
    setInterval(updateDateTime, 1000);
});

// Update Date and Time
function updateDateTime() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    document.getElementById('currentDateTime').textContent = now.toLocaleDateString('en-US', options);
}

// Authentication Functions
function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.login-form').forEach(form => form.classList.remove('active'));
    
    if (tab === 'student') {
        document.querySelector('.tab-btn:first-child').classList.add('active');
        document.getElementById('studentLoginForm').classList.add('active');
    } else {
        document.querySelector('.tab-btn:last-child').classList.add('active');
        document.getElementById('adminLoginForm').classList.add('active');
    }
}

function handleStudentLogin(e) {
    e.preventDefault();
    const accessLink = document.getElementById('accessLink').value;
    
    // Show loading
    showLoading('Logging in...');
    
    // Extract student ID from access link
    const studentId = accessLink.split('/').pop();
    
    db.collection('students').doc(studentId).get()
        .then(doc => {
            hideLoading();
            if (doc.exists) {
                currentStudent = { id: doc.id, ...doc.data() };
                showStudentDashboard();
                showSuccess('Login successful!');
            } else {
                showError('Invalid access link');
            }
        })
        .catch(error => {
            hideLoading();
            console.error('Error:', error);
            showError('Login failed. Please try again.');
        });
}

function handleAdminLogin(e) {
    e.preventDefault();
    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;
    
    showLoading('Verifying credentials...');
    
    // Simple admin authentication (in production, use proper authentication)
    setTimeout(() => {
        hideLoading();
        if (username === 'admin' && password === 'mnacademy2024') {
            currentUser = { role: 'admin', username };
            showAdminDashboard();
            showSuccess('Welcome back, Admin!');
        } else {
            showError('Invalid credentials');
        }
    }, 1000);
}

function logout() {
    showConfirm('Are you sure you want to logout?', () => {
        currentUser = null;
        currentStudent = null;
        document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
        document.getElementById('loginPage').classList.add('active');
        showSuccess('Logged out successfully');
    });
}

// Notification Functions
function showLoading(message = 'Loading...') {
    // Create loading overlay if not exists
    let overlay = document.querySelector('.loading-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
            <div class="loading-spinner">
                <i class='bx bx-loader-alt bx-spin'></i>
                <p>${message}</p>
            </div>
        `;
        document.body.appendChild(overlay);
    }
}

function hideLoading() {
    const overlay = document.querySelector('.loading-overlay');
    if (overlay) {
        overlay.remove();
    }
}

function showSuccess(message) {
    showNotification(message, 'success');
}

function showError(message) {
    showNotification(message, 'error');
}

function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class='bx ${type === 'success' ? 'bx-check-circle' : 'bx-error-circle'}'></i>
        <span>${message}</span>
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

function showConfirm(message, onConfirm) {
    const confirmBox = document.createElement('div');
    confirmBox.className = 'confirm-box';
    confirmBox.innerHTML = `
        <div class="confirm-content">
            <i class='bx bx-question-mark'></i>
            <p>${message}</p>
            <div class="confirm-actions">
                <button class="confirm-no">Cancel</button>
                <button class="confirm-yes">Yes</button>
            </div>
        </div>
    `;
    document.body.appendChild(confirmBox);
    
    setTimeout(() => {
        confirmBox.classList.add('show');
    }, 100);
    
    confirmBox.querySelector('.confirm-yes').addEventListener('click', () => {
        confirmBox.classList.remove('show');
        setTimeout(() => {
            confirmBox.remove();
            onConfirm();
        }, 300);
    });
    
    confirmBox.querySelector('.confirm-no').addEventListener('click', () => {
        confirmBox.classList.remove('show');
        setTimeout(() => {
            confirmBox.remove();
        }, 300);
    });
}

// Admin Functions
function showAdminDashboard() {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById('adminDashboard').classList.add('active');
    loadStudents();
    updateStats();
    initAdminCalendar();
}

function showAdminSection(section) {
    document.querySelectorAll('.sidebar-menu li').forEach(li => li.classList.remove('active'));
    document.querySelectorAll('.admin-section').forEach(sec => sec.classList.remove('active'));
    
    event.target.closest('li').classList.add('active');
    document.getElementById(section + 'Section').classList.add('active');
    
    if (section === 'calendar') {
        initAdminCalendar();
    } else if (section === 'videos') {
        loadVideos();
    } else if (section === 'messages') {
        loadStudentsForMessage();
        loadSentMessages();
    } else if (section === 'commonServer') {
        loadMaterials();
    }
}

function updateStats() {
    // Update student count
    db.collection('students').get().then(snapshot => {
        document.getElementById('totalStudents').textContent = snapshot.size;
        document.getElementById('studentCount').textContent = snapshot.size;
    });
    
    // Update today's events
    const today = new Date().toISOString().split('T')[0];
    db.collection('events').where('date', '==', today).get().then(snapshot => {
        document.getElementById('todayEvents').textContent = snapshot.size;
    });
    
    // Update videos count
    db.collection('videos').get().then(snapshot => {
        document.getElementById('totalVideos').textContent = snapshot.size;
    });
    
    // Update unread messages
    db.collection('messages').where('read', '==', false).get().then(snapshot => {
        document.getElementById('unreadMessages').textContent = snapshot.size;
    });
}

function addStudent(e) {
    e.preventDefault();
    
    showLoading('Creating student profile...');
    
    const studentData = {
        name: document.getElementById('studentName').value,
        email: document.getElementById('studentEmail').value,
        class: document.getElementById('studentClass').value,
        roll: document.getElementById('studentRoll').value,
        parentPhone: document.getElementById('parentPhone').value,
        dob: document.getElementById('studentDob').value,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    db.collection('students').add(studentData)
        .then(docRef => {
            // Generate access link
            const accessLink = `${window.location.origin}/student/${docRef.id}`;
            return db.collection('students').doc(docRef.id).update({ accessLink });
        })
        .then(() => {
            hideLoading();
            showSuccess('Student added successfully!');
            document.getElementById('addStudentForm').reset();
            loadStudents();
            updateStats();
            showAdminSection('students');
        })
        .catch(error => {
            hideLoading();
            console.error('Error:', error);
            showError('Failed to add student');
        });
}

function loadStudents() {
    db.collection('students').orderBy('createdAt', 'desc').get()
        .then(querySnapshot => {
            const grid = document.getElementById('studentsGrid');
            grid.innerHTML = '';
            
            querySnapshot.forEach(doc => {
                const student = { id: doc.id, ...doc.data() };
                grid.appendChild(createStudentCard(student));
            });
        })
        .catch(error => {
            console.error('Error loading students:', error);
            showError('Failed to load students');
        });
}

function createStudentCard(student) {
    const card = document.createElement('div');
    card.className = 'student-card';
    
    card.innerHTML = `
        <button class="copy-link-btn" onclick="copyAccessLink('${student.accessLink}')">
            <i class='bx bx-copy'></i> Copy Link
        </button>
        
        <div class="student-avatar-large">
            <i class='bx bxs-user-circle'></i>
        </div>
        
        <div class="student-info">
            <h3>${student.name}</h3>
            <span class="class-badge">${student.class}</span>
        </div>
        
        <div class="student-details">
            <div class="detail-item">
                <i class='bx bx-envelope'></i>
                <span>${student.email}</span>
            </div>
            <div class="detail-item">
                <i class='bx bx-id-card'></i>
                <span>Roll: ${student.roll}</span>
            </div>
            <div class="detail-item">
                <i class='bx bx-phone'></i>
                <span>${student.parentPhone}</span>
            </div>
            <div class="detail-item">
                <i class='bx bx-calendar'></i>
                <span>DOB: ${student.dob || 'Not set'}</span>
            </div>
        </div>
        
        <div class="student-actions">
            <button class="action-btn edit-btn" onclick="editStudent('${student.id}')">
                <i class='bx bx-edit'></i> Edit
            </button>
            <button class="action-btn delete-btn" onclick="deleteStudent('${student.id}')">
                <i class='bx bx-trash'></i> Delete
            </button>
        </div>
    `;
    
    return card;
}

function copyAccessLink(link) {
    navigator.clipboard.writeText(link).then(() => {
        showSuccess('Access link copied to clipboard!');
    }).catch(() => {
        showError('Failed to copy link');
    });
}

function editStudent(studentId) {
    showLoading('Loading student data...');
    
    db.collection('students').doc(studentId).get()
        .then(doc => {
            hideLoading();
            if (doc.exists) {
                const student = doc.data();
                // Populate form with student data
                document.getElementById('studentName').value = student.name;
                document.getElementById('studentEmail').value = student.email;
                document.getElementById('studentClass').value = student.class;
                document.getElementById('studentRoll').value = student.roll;
                document.getElementById('parentPhone').value = student.parentPhone;
                document.getElementById('studentDob').value = student.dob || '';
                
                // Change form to update mode
                const form = document.getElementById('addStudentForm');
                form.onsubmit = function(e) {
                    e.preventDefault();
                    updateStudent(studentId);
                };
                
                // Change form header
                document.querySelector('.form-header h2').textContent = 'Edit Student';
                document.querySelector('.form-header p').textContent = 'Update student information';
                document.querySelector('.form-actions .primary-btn').innerHTML = '<i class="bx bx-save"></i> Update Student';
                
                showAdminSection('addStudent');
            }
        })
        .catch(error => {
            hideLoading();
            console.error('Error:', error);
            showError('Failed to load student data');
        });
}

function updateStudent(studentId) {
    showLoading('Updating student...');
    
    const studentData = {
        name: document.getElementById('studentName').value,
        email: document.getElementById('studentEmail').value,
        class: document.getElementById('studentClass').value,
        roll: document.getElementById('studentRoll').value,
        parentPhone: document.getElementById('parentPhone').value,
        dob: document.getElementById('studentDob').value
    };
    
    db.collection('students').doc(studentId).update(studentData)
        .then(() => {
            hideLoading();
            showSuccess('Student updated successfully!');
            loadStudents();
            updateStats();
            showAdminSection('students');
            
            // Reset form
            resetAddStudentForm();
        })
        .catch(error => {
            hideLoading();
            console.error('Error:', error);
            showError('Failed to update student');
        });
}

function resetAddStudentForm() {
    document.getElementById('addStudentForm').reset();
    document.getElementById('addStudentForm').onsubmit = addStudent;
    document.querySelector('.form-header h2').textContent = 'Add New Student';
    document.querySelector('.form-header p').textContent = 'Fill in the student details below';
    document.querySelector('.form-actions .primary-btn').innerHTML = '<i class="bx bx-save"></i> Create Student Profile';
}

function deleteStudent(studentId) {
    showConfirm('Are you sure you want to delete this student? This action cannot be undone.', () => {
        showLoading('Deleting student...');
        
        db.collection('students').doc(studentId).delete()
            .then(() => {
                hideLoading();
                showSuccess('Student deleted successfully!');
                loadStudents();
                updateStats();
            })
            .catch(error => {
                hideLoading();
                console.error('Error:', error);
                showError('Failed to delete student');
            });
    });
}

// Calendar Functions
function initAdminCalendar() {
    const calendarEl = document.getElementById('adminCalendar');
    if (calendarEl && !adminCalendar) {
        adminCalendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay'
            },
            events: loadCalendarEvents,
            eventClick: function(info) {
                showEventDetails(info.event);
            },
            dateClick: function(info) {
                document.getElementById('eventDate').value = info.dateStr;
            }
        });
        adminCalendar.render();
    } else if (adminCalendar) {
        adminCalendar.refetchEvents();
    }
    
    loadUpcomingEvents();
}

function loadCalendarEvents(fetchInfo, successCallback, failureCallback) {
    db.collection('events').orderBy('date').get()
        .then(querySnapshot => {
            const events = [];
            querySnapshot.forEach(doc => {
                const event = doc.data();
                events.push({
                    id: doc.id,
                    title: event.title,
                    start: event.date + 'T' + (event.time || '00:00'),
                    description: event.description,
                    className: event.class === 'all' ? 'event-all' : `event-${event.class.replace(' ', '-')}`
                });
            });
            successCallback(events);
        })
        .catch(error => {
            console.error('Error loading events:', error);
            failureCallback(error);
        });
}

function loadUpcomingEvents() {
    const today = new Date().toISOString().split('T')[0];
    
    db.collection('events').where('date', '>=', today).orderBy('date').limit(5).get()
        .then(querySnapshot => {
            const list = document.getElementById('upcomingEventsList');
            list.innerHTML = '';
            
            if (querySnapshot.empty) {
                list.innerHTML = '<p class="no-events">No upcoming events</p>';
                return;
            }
            
            querySnapshot.forEach(doc => {
                const event = doc.data();
                const eventDiv = document.createElement('div');
                eventDiv.className = 'upcoming-event-item';
                eventDiv.innerHTML = `
                    <div class="event-date">
                        <span class="day">${new Date(event.date).getDate()}</span>
                        <span class="month">${new Date(event.date).toLocaleString('default', { month: 'short' })}</span>
                    </div>
                    <div class="event-info">
                        <h4>${event.title}</h4>
                        <p>${event.time || 'All day'}</p>
                        <small>${event.class === 'all' ? 'All Classes' : event.class}</small>
                    </div>
                `;
                list.appendChild(eventDiv);
            });
        });
}

function showEventDetails(event) {
    showNotification(`Event: ${event.title}\n${event.extendedProps.description || ''}`, 'info');
}

function addCalendarEvent(e) {
    e.preventDefault();
    
    showLoading('Adding event...');
    
    const eventData = {
        title: document.getElementById('eventTitle').value,
        date: document.getElementById('eventDate').value,
        time: document.getElementById('eventTime').value,
        class: document.getElementById('eventClass').value,
        description: document.getElementById('eventDescription').value,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    db.collection('events').add(eventData)
        .then(() => {
            hideLoading();
            showSuccess('Event added successfully!');
            
            // Reset form
            document.getElementById('eventTitle').value = '';
            document.getElementById('eventDate').value = '';
            document.getElementById('eventTime').value = '';
            document.getElementById('eventDescription').value = '';
            
            adminCalendar.refetchEvents();
            loadUpcomingEvents();
        })
        .catch(error => {
            hideLoading();
            console.error('Error:', error);
            showError('Failed to add event');
        });
}

// Video Functions
function uploadVideo(e) {
    e.preventDefault();
    
    showLoading('Uploading video...');
    
    const videoData = {
        title: document.getElementById('videoTitle').value,
        url: document.getElementById('videoUrl').value,
        class: document.getElementById('videoClass').value,
        subject: document.getElementById('videoSubject').value || 'General',
        description: document.getElementById('videoDescription').value,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    db.collection('videos').add(videoData)
        .then(() => {
            hideLoading();
            showSuccess('Video uploaded successfully!');
            
            // Reset form
            document.getElementById('videoTitle').value = '';
            document.getElementById('videoUrl').value = '';
            document.getElementById('videoDescription').value = '';
            
            loadVideos();
            updateStats();
        })
        .catch(error => {
            hideLoading();
            console.error('Error:', error);
            showError('Failed to upload video');
        });
}

function loadVideos() {
    db.collection('videos').orderBy('createdAt', 'desc').get()
        .then(querySnapshot => {
            const list = document.getElementById('videoList');
            if (list) {
                list.innerHTML = '';
                querySnapshot.forEach(doc => {
                    const video = { id: doc.id, ...doc.data() };
                    list.appendChild(createVideoCard(video));
                });
            }
            
            // Also load videos for student view if available
            loadStudentVideos();
        })
        .catch(error => {
            console.error('Error loading videos:', error);
        });
}

function createVideoCard(video) {
    const card = document.createElement('div');
    card.className = 'video-item';
    
    // Extract YouTube video ID for thumbnail
    const videoId = extractYouTubeId(video.url);
    
    card.innerHTML = `
        <div class="video-thumbnail" style="background-image: ${videoId ? `url('https://img.youtube.com/vi/${videoId}/hqdefault.jpg')` : 'none'}">
            <i class='bx bx-play-circle'></i>
        </div>
        <div class="video-content">
            <h4>${video.title}</h4>
            <div class="video-meta">
                <span class="class-badge">${video.class}</span>
                ${video.subject ? `<span class="subject-badge">${video.subject}</span>` : ''}
            </div>
            <p class="video-description">${video.description || 'No description'}</p>
            <div class="video-actions">
                <a href="${video.url}" target="_blank" class="watch-btn">
                    <i class='bx bx-play'></i> Watch Video
                </a>
                <button onclick="deleteVideo('${video.id}')" class="delete-btn">
                    <i class='bx bx-trash'></i>
                </button>
            </div>
        </div>
    `;
    
    return card;
}

function extractYouTubeId(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

function filterVideos(className) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const videoItems = document.querySelectorAll('.video-item');
    videoItems.forEach(item => {
        const videoClass = item.querySelector('.class-badge').textContent;
        if (className === 'all' || videoClass === className) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function deleteVideo(videoId) {
    showConfirm('Are you sure you want to delete this video?', () => {
        showLoading('Deleting video...');
        
        db.collection('videos').doc(videoId).delete()
            .then(() => {
                hideLoading();
                showSuccess('Video deleted successfully!');
                loadVideos();
                updateStats();
            })
            .catch(error => {
                hideLoading();
                console.error('Error:', error);
                showError('Failed to delete video');
            });
    });
}

// Message Functions
function loadStudentsForMessage() {
    db.collection('students').orderBy('name').get()
        .then(querySnapshot => {
            const select = document.getElementById('messageRecipient');
            select.innerHTML = '<option value="">Select Recipient</option><option value="all">📢 All Students</option>';
            
            querySnapshot.forEach(doc => {
                const student = doc.data();
                const option = document.createElement('option');
                option.value = doc.id;
                option.innerHTML = `👤 ${student.name} - ${student.class} (Roll: ${student.roll})`;
                select.appendChild(option);
            });
        });
}

function sendMessage(e) {
    e.preventDefault();
    
    showLoading('Sending message...');
    
    const recipient = document.getElementById('messageRecipient').value;
    const messageData = {
        recipient: recipient,
        recipientType: recipient === 'all' ? 'all' : 'individual',
        subject: document.getElementById('messageSubject').value,
        content: document.getElementById('messageContent').value,
        sentAt: firebase.firestore.FieldValue.serverTimestamp(),
        read: false,
        readBy: []
    };
    
    db.collection('messages').add(messageData)
        .then(() => {
            hideLoading();
            showSuccess('Message sent successfully!');
            
            document.getElementById('messageSubject').value = '';
            document.getElementById('messageContent').value = '';
            
            loadSentMessages();
            updateStats();
        })
        .catch(error => {
            hideLoading();
            console.error('Error:', error);
            showError('Failed to send message');
        });
}

function loadSentMessages() {
    db.collection('messages').orderBy('sentAt', 'desc').limit(10).get()
        .then(querySnapshot => {
            const list = document.getElementById('sentMessagesList');
            list.innerHTML = '';
            
            if (querySnapshot.empty) {
                list.innerHTML = '<p class="no-messages">No messages sent yet</p>';
                return;
            }
            
            querySnapshot.forEach(doc => {
                const msg = doc.data();
                const msgDiv = document.createElement('div');
                msgDiv.className = 'message-item';
                
                const date = msg.sentAt ? new Date(msg.sentAt.toDate()) : new Date();
                
                msgDiv.innerHTML = `
                    <div class="message-header">
                        <div class="message-recipient">
                            <i class='bx ${msg.recipientType === 'all' ? 'bx-group' : 'bx-user'}'></i>
                            <span>${msg.recipientType === 'all' ? 'All Students' : 'Individual Student'}</span>
                        </div>
                        <span class="message-date">${date.toLocaleDateString()}</span>
                    </div>
                    <div class="message-body">
                        <h4>${msg.subject}</h4>
                        <p>${msg.content.substring(0, 100)}${msg.content.length > 100 ? '...' : ''}</p>
                    </div>
                    <div class="message-footer">
                        <span class="message-status ${msg.read ? 'read' : 'unread'}">
                            ${msg.read ? '✓ Read' : '✓ Sent'}
                        </span>
                    </div>
                `;
                
                list.appendChild(msgDiv);
            });
        });
}

// Material Functions
function uploadMaterial(e) {
    e.preventDefault();
    
    showLoading('Uploading material...');
    
    const materialData = {
        title: document.getElementById('materialTitle').value,
        class: document.getElementById('materialClass').value,
        type: document.getElementById('materialType').value || 'General',
        link: document.getElementById('materialLink').value,
        description: document.getElementById('materialDescription').value,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    db.collection('materials').add(materialData)
        .then(() => {
            hideLoading();
            showSuccess('Material uploaded successfully!');
            
            document.getElementById('materialTitle').value = '';
            document.getElementById('materialLink').value = '';
            document.getElementById('materialDescription').value = '';
            
            loadMaterials();
        })
        .catch(error => {
            hideLoading();
            console.error('Error:', error);
            showError('Failed to upload material');
        });
}

function loadMaterials() {
    db.collection('materials').orderBy('createdAt', 'desc').get()
        .then(querySnapshot => {
            const list = document.getElementById('materialsList');
            if (list) {
                list.innerHTML = '';
                querySnapshot.forEach(doc => {
                    const material = { id: doc.id, ...doc.data() };
                    list.appendChild(createMaterialCard(material));
                });
            }
            
            // Also load for student view
            loadStudentMaterials();
        })
        .catch(error => {
            console.error('Error loading materials:', error);
        });
}

function createMaterialCard(material) {
    const card = document.createElement('div');
    card.className = 'material-item';
    
    const icons = {
        'Notes': 'bx-note',
        'Assignment': 'bx-task',
        'Question Paper': 'bx-file',
        'Solution': 'bx-check-circle',
        'Reference': 'bx-book'
    };
    
    const icon = icons[material.type] || 'bx-file';
    
    card.innerHTML = `
        <div class="material-icon">
            <i class='bx ${icon}'></i>
        </div>
        <div class="material-content">
            <h4>${material.title}</h4>
            <div class="material-meta">
                <span class="class-badge">${material.class}</span>
                <span class="type-badge">${material.type || 'General'}</span>
            </div>
            <p class="material-description">${material.description || 'No description'}</p>
            <div class="material-actions">
                <a href="${material.link}" target="_blank" class="download-btn">
                    <i class='bx bx-download'></i> View Material
                </a>
                <button onclick="deleteMaterial('${material.id}')" class="delete-btn">
                    <i class='bx bx-trash'></i>
                </button>
            </div>
        </div>
    `;
    
    return card;
}

function deleteMaterial(materialId) {
    showConfirm('Are you sure you want to delete this material?', () => {
        showLoading('Deleting material...');
        
        db.collection('materials').doc(materialId).delete()
            .then(() => {
                hideLoading();
                showSuccess('Material deleted successfully!');
                loadMaterials();
            })
            .catch(error => {
                hideLoading();
                console.error('Error:', error);
                showError('Failed to delete material');
            });
    });
}

// Student Dashboard Functions
function showStudentDashboard() {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById('studentDashboard').classList.add('active');
    
    // Update student info
    document.getElementById('studentNameDisplay').textContent = currentStudent.name;
    document.getElementById('studentProfileName').textContent = currentStudent.name;
    document.getElementById('studentProfileClass').textContent = `Class: ${currentStudent.class}`;
    document.getElementById('studentProfileEmail').textContent = currentStudent.email;
    document.getElementById('studentProfileRoll').textContent = currentStudent.roll;
    document.getElementById('studentProfilePhone').textContent = currentStudent.parentPhone;
    document.getElementById('studentProfileDob').textContent = currentStudent.dob || 'Not set';
    document.getElementById('studentProfileLink').textContent = currentStudent.accessLink;
    
    // Load student-specific data
    initStudentCalendar();
    loadStudentVideos();
    loadStudentMaterials();
    loadStudentMessages();
    
    showSuccess(`Welcome, ${currentStudent.name}!`);
}

function showStudentSection(section) {
    document.querySelectorAll('.student-sidebar li').forEach(li => li.classList.remove('active'));
    document.querySelectorAll('.student-section').forEach(sec => sec.classList.remove('active'));
    
    event.target.closest('li').classList.add('active');
    document.getElementById('student' + section.charAt(0).toUpperCase() + section.slice(1) + 'Section').classList.add('active');
}

function copyCurrentLink() {
    copyAccessLink(currentStudent.accessLink);
}

function initStudentCalendar() {
    const calendarEl = document.getElementById('studentCalendar');
    if (calendarEl && !studentCalendar) {
        studentCalendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth'
            },
            events: loadStudentEvents,
            eventClick: function(info) {
                showEventDetails(info.event);
            }
        });
        studentCalendar.render();
    } else if (studentCalendar) {
        studentCalendar.refetchEvents();
    }
    
    loadStudentUpcomingEvents();
}

function loadStudentEvents(fetchInfo, successCallback, failureCallback) {
    if (!currentStudent) return;
    
    db.collection('events')
        .where('class', 'in', [currentStudent.class, 'all'])
        .orderBy('date')
        .get()
        .then(querySnapshot => {
            const events = [];
            querySnapshot.forEach(doc => {
                const event = doc.data();
                events.push({
                    id: doc.id,
                    title: event.title,
                    start: event.date + 'T' + (event.time || '00:00'),
                    description: event.description,
                    className: 'student-event'
                });
            });
            successCallback(events);
        })
        .catch(error => {
            console.error('Error loading events:', error);
            failureCallback(error);
        });
}

function loadStudentUpcomingEvents() {
    if (!currentStudent) return;
    
    const today = new Date().toISOString().split('T')[0];
    
    db.collection('events')
        .where('class', 'in', [currentStudent.class, 'all'])
        .where('date', '>=', today)
        .orderBy('date')
        .limit(5)
        .get()
        .then(querySnapshot => {
            const list = document.getElementById('studentUpcomingEvents');
            list.innerHTML = '';
            
            if (querySnapshot.empty) {
                list.innerHTML = '<p class="no-events">No upcoming events</p>';
                return;
            }
            
            querySnapshot.forEach(doc => {
                const event = doc.data();
                const eventDiv = document.createElement('div');
                eventDiv.className = 'upcoming-event-item';
                eventDiv.innerHTML = `
                    <div class="event-date">
                        <span class="day">${new Date(event.date).getDate()}</span>
                        <span class="month">${new Date(event.date).toLocaleString('default', { month: 'short' })}</span>
                    </div>
                    <div class="event-info">
                        <h4>${event.title}</h4>
                        <p>${event.time || 'All day'}</p>
                        <small>${event.description || ''}</small>
                    </div>
                `;
                list.appendChild(eventDiv);
            });
        });
}

function loadStudentVideos() {
    if (!currentStudent) return;
    
    db.collection('videos')
        .where('class', 'in', [currentStudent.class, 'all'])
        .orderBy('createdAt', 'desc')
        .get()
        .then(querySnapshot => {
            const grid = document.getElementById('studentVideosGrid');
            if (grid) {
                grid.innerHTML = '';
                querySnapshot.forEach(doc => {
                    const video = doc.data();
                    const videoCard = createStudentVideoCard(video);
                    grid.appendChild(videoCard);
                });
            }
        });
}

function createStudentVideoCard(video) {
    const card = document.createElement('div');
    card.className = 'video-item';
    
    const videoId = extractYouTubeId(video.url);
    
    card.innerHTML = `
        <div class="video-thumbnail" style="background-image: ${videoId ? `url('https://img.youtube.com/vi/${videoId}/hqdefault.jpg')` : 'none'}">
            <i class='bx bx-play-circle'></i>
        </div>
        <div class="video-content">
            <h4>${video.title}</h4>
            <div class="video-meta">
                <span class="subject-badge">${video.subject || 'General'}</span>
            </div>
            <p class="video-description">${video.description || 'No description'}</p>
            <a href="${video.url}" target="_blank" class="watch-btn">
                <i class='bx bx-play'></i> Watch Lesson
            </a>
        </div>
    `;
    
    return card;
}

function filterStudentVideos(subject) {
    document.querySelectorAll('.category-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const videoItems = document.querySelectorAll('#studentVideosGrid .video-item');
    videoItems.forEach(item => {
        const videoSubject = item.querySelector('.subject-badge')?.textContent;
        if (subject === 'all' || videoSubject === subject) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function loadStudentMaterials() {
    if (!currentStudent) return;
    
    db.collection('materials')
        .where('class', 'in', [currentStudent.class, 'all'])
        .orderBy('createdAt', 'desc')
        .get()
        .then(querySnapshot => {
            const grid = document.getElementById('studentMaterialsGrid');
            if (grid) {
                grid.innerHTML = '';
                querySnapshot.forEach(doc => {
                    const material = doc.data();
                    const materialCard = createStudentMaterialCard(material);
                    grid.appendChild(materialCard);
                });
            }
        });
}

function createStudentMaterialCard(material) {
    const card = document.createElement('div');
    card.className = 'material-item';
    
    const icons = {
        'Notes': 'bx-note',
        'Assignment': 'bx-task',
        'Question Paper': 'bx-file',
        'Solution': 'bx-check-circle',
        'Reference': 'bx-book'
    };
    
    const icon = icons[material.type] || 'bx-file';
    
    card.innerHTML = `
        <div class="material-icon">
            <i class='bx ${icon}'></i>
        </div>
        <div class="material-content">
            <h4>${material.title}</h4>
            <div class="material-meta">
                <span class="type-badge">${material.type || 'General'}</span>
            </div>
            <p class="material-description">${material.description || 'No description'}</p>
            <a href="${material.link}" target="_blank" class="download-btn">
                <i class='bx bx-download'></i> Access Material
            </a>
        </div>
    `;
    
    return card;
}

function filterStudentMaterials(type) {
    document.querySelectorAll('.material-filters .filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const materialItems = document.querySelectorAll('#studentMaterialsGrid .material-item');
    materialItems.forEach(item => {
        const materialType = item.querySelector('.type-badge')?.textContent;
        if (type === 'all' || materialType === type) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
}

function loadStudentMessages() {
    if (!currentStudent) return;
    
    db.collection('messages')
        .where('recipient', 'in', [currentStudent.id, 'all'])
        .orderBy('sentAt', 'desc')
        .get()
        .then(querySnapshot => {
            const list = document.getElementById('studentMessagesList');
            const count = document.getElementById('studentMessageCount');
            
            let unreadCount = 0;
            
            if (list) {
                list.innerHTML = '';
                querySnapshot.forEach(doc => {
                    const msg = doc.data();
                    if (!msg.read) unreadCount++;
                    
                    const msgDiv = createStudentMessageCard(msg, doc.id);
                    list.appendChild(msgDiv);
                });
            }
            
            if (count) {
                count.textContent = unreadCount;
                count.style.display = unreadCount > 0 ? 'inline-block' : 'none';
            }
        });
}

function createStudentMessageCard(message, messageId) {
    const card = document.createElement('div');
    card.className = `message-card ${message.read ? 'read' : 'unread'}`;
    
    const date = message.sentAt ? new Date(message.sentAt.toDate()) : new Date();
    
    card.innerHTML = `
        <div class="message-header">
            <div class="message-sender">
                <i class='bx bx-bullhorn'></i>
                <span>MN Academy</span>
            </div>
            <span class="message-time">${date.toLocaleDateString()} ${date.toLocaleTimeString()}</span>
        </div>
        <div class="message-body">
            <h4>${message.subject}</h4>
            <p>${message.content}</p>
        </div>
        <div class="message-footer">
            ${!message.read ? '<button class="mark-read-btn" onclick="markMessageAsRead(\'' + messageId + '\')">Mark as Read</button>' : ''}
        </div>
    `;
    
    return card;
}

function markMessageAsRead(messageId) {
    db.collection('messages').doc(messageId).update({
        read: true
    }).then(() => {
        loadStudentMessages();
    });
}

function showMessageTab(tab) {
    document.querySelectorAll('.message-tab').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const messages = document.querySelectorAll('#studentMessagesList .message-card');
    messages.forEach(msg => {
        if (tab === 'inbox') {
            msg.style.display = 'block';
        } else if (tab === 'unread') {
            if (msg.classList.contains('unread')) {
                msg.style.display = 'block';
            } else {
                msg.style.display = 'none';
            }
        }
    });
}