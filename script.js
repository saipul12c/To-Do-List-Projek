document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const taskInput = document.getElementById('taskInput');
    const taskPriority = document.getElementById('taskPriority');
    const taskDate = document.getElementById('taskDate');
    const addBtn = document.getElementById('addBtn');
    const taskList = document.getElementById('taskList');
    const taskCount = document.getElementById('taskCount');
    const clearCompleted = document.getElementById('clearCompleted');
    const progressBar = document.getElementById('progressBar');
    const themeToggle = document.getElementById('themeToggle');
    const searchInput = document.getElementById('searchInput');
    const filterTabs = document.querySelectorAll('.filter-tab');
    const emptyState = document.getElementById('emptyState');
    const taskCategory = document.getElementById('taskCategory');
    const sortSelect = document.getElementById('sortSelect');

    // Timer Elements
    const timerMinutes = document.getElementById('timerMinutes');
    const timerSeconds = document.getElementById('timerSeconds');
    const timerStart = document.getElementById('timerStart');
    const timerReset = document.getElementById('timerReset');

    // Edit Modal Elements
    const editModal = document.getElementById('editModal');
    const editTaskInput = document.getElementById('editTaskInput');
    const saveEdit = document.getElementById('saveEdit');
    const cancelEdit = document.getElementById('cancelEdit');

    let tasks = JSON.parse(localStorage.getItem('fokus_tasks_premium')) || [];
    let currentFilter = 'all';
    let currentSearch = '';
    let currentSort = 'newest';
    let editingTaskId = null;
    let timerInterval = null;
    let timeLeft = 25 * 60;
    let isTimerRunning = false;

    // Initialize
    initTheme();
    renderTasks();

    // Event Listeners
    addBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    themeToggle.addEventListener('click', toggleTheme);

    searchInput.addEventListener('input', (e) => {
        currentSearch = e.target.value.toLowerCase();
        renderTasks();
    });

    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.filter;
            renderTasks();
        });
    });

    clearCompleted.addEventListener('click', () => {
        tasks = tasks.filter(task => !task.completed);
        saveAndRender();
    });

    sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        renderTasks();
    });

    // Timer Events
    timerStart.addEventListener('click', toggleTimer);
    timerReset.addEventListener('click', resetTimer);

    // Modal Events
    saveEdit.addEventListener('click', saveTaskEdit);
    cancelEdit.addEventListener('click', () => editModal.classList.remove('show'));
    editTaskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') saveTaskEdit();
    });

    // Functions
    function addTask() {
        const text = taskInput.value.trim();
        if (text === '') return;

        const newTask = {
            id: Date.now(),
            text: text,
            completed: false,
            priority: taskPriority.value,
            category: taskCategory.value,
            date: taskDate.value || null,
            createdAt: new Date().toISOString()
        };

        tasks.unshift(newTask);
        taskInput.value = '';
        taskDate.value = '';
        saveAndRender();
    }

    function toggleTask(id) {
        tasks = tasks.map(task => {
            if (task.id === id) {
                const newStatus = !task.completed;
                if (newStatus) triggerConfetti();
                return { ...task, completed: newStatus };
            }
            return task;
        });
        saveAndRender();
    }

    function triggerConfetti() {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#E07A5F', '#81B29A', '#F2CC8F']
        });
    }

    // Timer Functions
    function toggleTimer() {
        if (isTimerRunning) {
            clearInterval(timerInterval);
            timerStart.textContent = 'Mulai Fokus';
            timerStart.classList.remove('active');
        } else {
            timerInterval = setInterval(updateTimer, 1000);
            timerStart.textContent = 'Jeda';
            timerStart.classList.add('active');
        }
        isTimerRunning = !isTimerRunning;
    }

    function updateTimer() {
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            isTimerRunning = false;
            timerStart.textContent = 'Mulai Fokus';
            alert('Waktu fokus selesai! Istirahatlah sejenak.');
            resetTimer();
            return;
        }
        timeLeft--;
        const mins = Math.floor(timeLeft / 60);
        const secs = timeLeft % 60;
        timerMinutes.textContent = mins.toString().padStart(2, '0');
        timerSeconds.textContent = secs.toString().padStart(2, '0');
    }

    function resetTimer() {
        clearInterval(timerInterval);
        isTimerRunning = false;
        timeLeft = 25 * 60;
        timerMinutes.textContent = '25';
        timerSeconds.textContent = '00';
        timerStart.textContent = 'Mulai Fokus';
    }

    function deleteTask(id, element) {
        element.classList.add('exit');
        element.addEventListener('animationend', () => {
            tasks = tasks.filter(task => task.id !== id);
            saveAndRender();
        }, { once: true });
    }

    function openEditModal(id, currentText) {
        editingTaskId = id;
        editTaskInput.value = currentText;
        editModal.classList.add('show');
        editTaskInput.focus();
    }

    function saveTaskEdit() {
        const newText = editTaskInput.value.trim();
        if (newText && editingTaskId) {
            tasks = tasks.map(task => {
                if (task.id === editingTaskId) {
                    return { ...task, text: newText };
                }
                return task;
            });
            editModal.classList.remove('show');
            saveAndRender();
        }
    }

    function renderTasks() {
        taskList.innerHTML = '';
        
        let filteredTasks = tasks.filter(task => {
            const matchesFilter = 
                currentFilter === 'all' ? true :
                currentFilter === 'active' ? !task.completed :
                task.completed;
            
            const matchesSearch = task.text.toLowerCase().includes(currentSearch);
            
            return matchesFilter && matchesSearch;
        });

        // Sorting Logic
        filteredTasks.sort((a, b) => {
            if (currentSort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
            if (currentSort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
            if (currentSort === 'priority') {
                const pMap = { high: 3, medium: 2, low: 1 };
                return pMap[b.priority] - pMap[a.priority];
            }
            if (currentSort === 'deadline') {
                if (!a.date) return 1;
                if (!b.date) return -1;
                return new Date(a.date) - new Date(b.date);
            }
            return 0;
        });

        if (filteredTasks.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
        }

        filteredTasks.forEach((task, index) => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.style.animationDelay = `${index * 0.05}s`;
            
            const dateStr = task.date ? formatDate(task.date) : '';
            const categoryLabel = getCategoryLabel(task.category);
            
            li.innerHTML = `
                <div class="checkbox" onclick="event.stopPropagation()"></div>
                <div class="task-content">
                    <span class="task-text">${task.text}</span>
                    <div class="task-meta">
                        <span class="priority-badge priority-${task.priority}">${getPriorityLabel(task.priority)}</span>
                        <span class="category-tag">${categoryLabel}</span>
                        ${dateStr ? `<span class="date-tag">📅 ${dateStr}</span>` : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="action-btn edit-btn" title="Edit">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="action-btn delete-btn" title="Hapus">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </div>
            `;

            li.querySelector('.task-content').addEventListener('click', () => toggleTask(task.id));
            li.querySelector('.checkbox').addEventListener('click', (e) => {
                e.stopPropagation();
                toggleTask(task.id);
            });
            
            li.querySelector('.edit-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                openEditModal(task.id, task.text);
            });

            li.querySelector('.delete-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                deleteTask(task.id, li);
            });

            taskList.appendChild(li);
        });

        updateStats();
    }

    function updateStats() {
        const activeTasks = tasks.filter(task => !task.completed).length;
        const totalTasks = tasks.length;
        taskCount.textContent = activeTasks;

        const progress = totalTasks === 0 ? 0 : ((totalTasks - activeTasks) / totalTasks) * 100;
        progressBar.style.width = `${progress}%`;
    }

    function saveAndRender() {
        localStorage.setItem('fokus_tasks_premium', JSON.stringify(tasks));
        renderTasks();
    }

    // Theme logic
    function initTheme() {
        const savedTheme = localStorage.getItem('fokus_theme') || 'light';
        document.body.className = `${savedTheme}-theme`;
    }

    function toggleTheme() {
        const isDark = document.body.classList.contains('dark-theme');
        const newTheme = isDark ? 'light' : 'dark';
        document.body.className = `${newTheme}-theme`;
        localStorage.setItem('fokus_theme', newTheme);
    }

    // Helpers
    function getPriorityLabel(p) {
        const labels = { low: 'Rendah', medium: 'Sedang', high: 'Tinggi' };
        return labels[p] || p;
    }

    function getCategoryLabel(c) {
        const labels = {
            umum: 'General',
            kerja: '💼 Kerja',
            pribadi: '🏠 Pribadi',
            belajar: '📚 Belajar',
            kesehatan: '🧘 Kesehatan'
        };
        return labels[c] || 'General';
    }

    function formatDate(dateString) {
        const options = { day: 'numeric', month: 'short' };
        return new Date(dateString).toLocaleDateString('id-ID', options);
    }
});
