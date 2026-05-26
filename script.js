class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentView = 'today';
        this.currentCategory = null;
        this.searchQuery = '';
        this.editingId = null;
        this.darkMode = localStorage.getItem('darkMode') === 'true';
        this.init();
    }

    init() {
        this.loadTasks();
        this.setupEventListeners();
        this.setDateDisplay();
        this.applyTheme();
        this.render();
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });

        // View navigation
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                this.currentView = e.currentTarget.dataset.view;
                this.currentCategory = null;
                this.updateViewTitle();
                this.render();
            });
        });

        // Category filter
        document.querySelectorAll('.tag-filter').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tag-filter').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                this.currentCategory = e.currentTarget.dataset.category;
                this.render();
            });
        });

        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.render();
        });

        // Stats button
        document.getElementById('statsBtn').addEventListener('click', () => {
            this.showStats();
        });

        // Modal close
        document.querySelector('.modal-close').addEventListener('click', () => {
            document.getElementById('statsModal').style.display = 'none';
        });

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });
    }

    setDateDisplay() {
        const today = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('viewDate').textContent = today.toLocaleDateString('en-US', options);
    }

    updateViewTitle() {
        const titles = {
            today: "Today's Tasks",
            upcoming: 'Upcoming Tasks',
            all: 'All Tasks',
            completed: 'Completed Tasks'
        };
        document.getElementById('viewTitle').textContent = titles[this.currentView];
    }

    addTask() {
        const input = document.getElementById('taskInput');
        const priority = document.getElementById('prioritySelect').value;
        const dueDate = document.getElementById('dueDateInput').value;
        const category = document.getElementById('categorySelect').value;
        const repeat = document.getElementById('repeatSelect').value;
        const text = input.value.trim();

        if (!text) {
            alert('Please enter a task');
            return;
        }

        const newTask = {
            id: Date.now(),
            text,
            priority,
            dueDate,
            category,
            repeat,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(newTask);
        this.saveTasks();
        input.value = '';
        document.getElementById('prioritySelect').value = 'medium';
        document.getElementById('dueDateInput').value = '';
        document.getElementById('categorySelect').value = 'work';
        document.getElementById('repeatSelect').value = 'none';
        input.focus();
        this.render();
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.render();
        }
    }

    deleteTask(id) {
        if (confirm('Delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveTasks();
            this.render();
        }
    }

    editTask(id) {
        this.editingId = id;
        this.render();
        setTimeout(() => {
            const input = document.querySelector(`input[data-edit-id="${id}"]`);
            if (input) input.focus();
        }, 0);
    }

    saveEdit(id) {
        const input = document.querySelector(`input[data-edit-id="${id}"]`);
        const newText = input?.value.trim();

        if (!newText) {
            alert('Task cannot be empty');
            return;
        }

        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.text = newText;
            this.editingId = null;
            this.saveTasks();
            this.render();
        }
    }

    cancelEdit() {
        this.editingId = null;
        this.render();
    }

    getFilteredTasks() {
        let filtered = this.tasks;
        const today = new Date().toISOString().split('T')[0];

        // Apply view filter
        switch (this.currentView) {
            case 'today':
                filtered = filtered.filter(t => !t.completed && t.dueDate === today);
                break;
            case 'upcoming':
                filtered = filtered.filter(t => !t.completed && t.dueDate > today && t.dueDate);
                break;
            case 'completed':
                filtered = filtered.filter(t => t.completed);
                break;
        }

        // Apply category filter
        if (this.currentCategory) {
            filtered = filtered.filter(t => t.category === this.currentCategory);
        }

        // Apply search filter
        if (this.searchQuery) {
            filtered = filtered.filter(t => 
                t.text.toLowerCase().includes(this.searchQuery) ||
                t.category.toLowerCase().includes(this.searchQuery)
            );
        }

        return filtered;
    }

    formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr + 'T00:00:00');
        const today = new Date().toISOString().split('T')[0];
        const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

        if (dateStr === today) return 'Today';
        if (dateStr === tomorrow) return 'Tomorrow';

        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    getCategoryIcon(category) {
        const icons = {
            work: '💼',
            personal: '🎯',
            shopping: '🛒',
            health: '🏥'
        };
        return icons[category] || '📌';
    }

    getRepeatIcon(repeat) {
        const icons = {
            daily: '📆 Daily',
            weekly: '📆 Weekly',
            monthly: '📆 Monthly'
        };
        return icons[repeat];
    }

    updateProgress() {
        const total = this.tasks.filter(t => !t.completed).length;
        const completed = this.tasks.filter(t => t.completed).length;
        const percentage = total > 0 ? (completed / (completed + total)) * 100 : 0;

        document.getElementById('progressFill').style.width = percentage + '%';
        document.getElementById('progressText').textContent = `${completed}/${completed + total} tasks`;

        // Update badges
        const todayTasks = this.tasks.filter(t => !t.completed && t.dueDate === new Date().toISOString().split('T')[0]);
        const upcomingTasks = this.tasks.filter(t => !t.completed && t.dueDate > new Date().toISOString().split('T')[0]);
        document.getElementById('todayBadge').textContent = todayTasks.length;
        document.getElementById('upcomingBadge').textContent = upcomingTasks.length;
    }

    showStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const remaining = total - completed;
        const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

        document.getElementById('statTotal').textContent = total;
        document.getElementById('statCompleted').textContent = completed;
        document.getElementById('statRemaining').textContent = remaining;
        document.getElementById('statCompletionRate').textContent = rate + '%';

        // Priority chart
        const high = this.tasks.filter(t => t.priority === 'high').length;
        const medium = this.tasks.filter(t => t.priority === 'medium').length;
        const low = this.tasks.filter(t => t.priority === 'low').length;
        const maxTasks = Math.max(high, medium, low, 1);

        document.getElementById('chartHigh').style.width = ((high / maxTasks) * 100) + '%';
        document.getElementById('chartMedium').style.width = ((medium / maxTasks) * 100) + '%';
        document.getElementById('chartLow').style.width = ((low / maxTasks) * 100) + '%';

        document.getElementById('statsModal').style.display = 'flex';
    }

    render() {
        const filtered = this.getFilteredTasks();
        const container = document.getElementById('tasksContainer');
        const emptyState = document.getElementById('emptyState');

        // Remove all task items but keep emptyState
        const taskItems = container.querySelectorAll('.task-item');
        taskItems.forEach(item => item.remove());

        if (filtered.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
        } else {
            if (emptyState) emptyState.style.display = 'none';

            filtered.forEach(task => {
                const taskEl = document.createElement('div');
                taskEl.className = `task-item ${task.completed ? 'completed' : ''} ${this.editingId === task.id ? 'editing' : ''}`;

                if (this.editingId === task.id) {
                    taskEl.innerHTML = `
                        <input type="text" class="edit-input" data-edit-id="${task.id}" value="${this.escapeHtml(task.text)}">
                        <div class="task-actions">
                            <button class="btn-action" onclick="taskManager.saveEdit(${task.id})" title="Save">💾</button>
                            <button class="btn-action" onclick="taskManager.cancelEdit()" title="Cancel">✕</button>
                        </div>
                    `;
                } else {
                    taskEl.innerHTML = `
                        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} 
                            onchange="taskManager.toggleTask(${task.id})">
                        <div class="task-priority ${task.priority}"></div>
                        <div class="task-content">
                            <span class="task-text">${this.escapeHtml(task.text)}</span>
                            <div class="task-meta">
                                <span class="task-category">${this.getCategoryIcon(task.category)} ${task.category}</span>
                                ${task.dueDate ? `<span class="task-date">📅 ${this.formatDate(task.dueDate)}</span>` : ''}
                                ${task.repeat !== 'none' ? `<span class="task-repeat">${this.getRepeatIcon(task.repeat)}</span>` : ''}
                            </div>
                        </div>
                        <div class="task-actions">
                            <button class="btn-action" onclick="taskManager.editTask(${task.id})" title="Edit">✏️</button>
                            <button class="btn-action delete" onclick="taskManager.deleteTask(${task.id})" title="Delete">🗑️</button>
                        </div>
                    `;
                }

                container.appendChild(taskEl);
            });
        }

        this.updateProgress();
    }

    toggleTheme() {
        this.darkMode = !this.darkMode;
        this.applyTheme();
        localStorage.setItem('darkMode', this.darkMode);
    }

    applyTheme() {
        if (this.darkMode) {
            document.documentElement.classList.add('dark-mode');
            document.getElementById('themeToggle').textContent = '☀️ Light Mode';
        } else {
            document.documentElement.classList.remove('dark-mode');
            document.getElementById('themeToggle').textContent = '🌙 Dark Mode';
        }
    }

    saveTasks() {
        localStorage.setItem('taskflow_tasks', JSON.stringify(this.tasks));
    }

    loadTasks() {
        const stored = localStorage.getItem('taskflow_tasks');
        this.tasks = stored ? JSON.parse(stored) : [];
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
});
