/**
 * AetherTodo — 프리미엄 할 일 관리 시스템 JS 로직
 */

document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------------------
    // 1. DATA STATE & CONFIGURATION
    // -------------------------------------------------------------------------
    
    // Default categories
    const DEFAULT_CATEGORIES = [
        { id: 'all', name: '전체 할 일', color: 'var(--primary-color)' },
        { id: 'work', name: '업무', color: '#6366f1' },
        { id: 'personal', name: '개인', color: '#10b981' },
        { id: 'shopping', name: '쇼핑', color: '#f59e0b' }
    ];

    let tasks = [];
    let categories = [];
    let activeCategoryId = 'all';
    let activeFilter = 'all'; // 'all', 'active', 'completed'
    let currentTheme = 'dark';

    // -------------------------------------------------------------------------
    // 2. DOM ELEMENT SELECTORS
    // -------------------------------------------------------------------------
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const btnEmptyAdd = document.getElementById('btn-empty-add');
    const currentCategoryTitle = document.getElementById('current-category-title');
    const currentDateEl = document.getElementById('current-date');
    const searchInput = document.getElementById('search-input');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const sortSelect = document.getElementById('sort-select');
    
    // Progress Dashboard
    const progressCircle = document.getElementById('progress-circle');
    const progressPercent = document.getElementById('progress-percent');
    const statsRemaining = document.getElementById('stats-remaining');
    const statsCompleted = document.getElementById('stats-completed');
    
    // Modals
    const taskModal = document.getElementById('task-modal');
    const categoryModal = document.getElementById('category-modal');
    const btnOpenAddModal = document.getElementById('btn-open-add-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCloseCategoryModal = document.getElementById('btn-close-category-modal');
    const btnCancelTask = document.getElementById('btn-cancel-task');
    const btnCancelCategory = document.getElementById('btn-cancel-category');
    
    // Forms
    const taskForm = document.getElementById('task-form');
    const categoryForm = document.getElementById('category-form');
    const btnAddCategory = document.getElementById('btn-add-category');
    const categoryListEl = document.getElementById('category-list');
    const taskCategorySelect = document.getElementById('task-category');
    
    // Theme Toggle
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const themeText = document.getElementById('theme-text');

    // Toast Container
    const toastContainer = document.getElementById('toast-container');

    // -------------------------------------------------------------------------
    // 3. INITIALIZATION & LOCAL STORAGE
    // -------------------------------------------------------------------------
    function init() {
        // Load data from LocalStorage
        const savedTasks = localStorage.getItem('aether_tasks');
        const savedCategories = localStorage.getItem('aether_categories');
        const savedTheme = localStorage.getItem('aether_theme');

        // Restore Theme
        if (savedTheme) {
            currentTheme = savedTheme;
        } else {
            // Check system preference
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            currentTheme = prefersDark ? 'dark' : 'light';
        }
        setTheme(currentTheme);

        // Restore Categories
        if (savedCategories) {
            categories = JSON.parse(savedCategories);
        } else {
            categories = [...DEFAULT_CATEGORIES];
            saveCategoriesToStorage();
        }

        // Restore Tasks
        if (savedTasks) {
            tasks = JSON.parse(savedTasks);
        } else {
            // Add some welcome tasks if it's the very first time
            tasks = [
                {
                    id: 'welcome-1',
                    title: 'AetherTodo에 오신 것을 환영합니다',
                    description: '모던하고 프리미엄 디자인이 가미된 할 일 목록 앱입니다. 이 카드를 완료로 체크해 보세요.',
                    categoryId: 'personal',
                    priority: 'medium',
                    dueDate: getFormattedDateOffset(0),
                    completed: false,
                    createdAt: Date.now()
                },
                {
                    id: 'welcome-2',
                    title: '우측 상단 [할 일 추가] 버튼으로 새 일정 만들기',
                    description: '제목, 상세 정보, 우선순위, 마감일까지 함께 정할 수 있어 보다 정교한 관리가 가능합니다.',
                    categoryId: 'work',
                    priority: 'high',
                    dueDate: getFormattedDateOffset(1),
                    completed: false,
                    createdAt: Date.now() - 1000
                }
            ];
            saveTasksToStorage();
        }

        // Set up static UI texts
        updateHeaderDate();
        
        // Render base categories lists
        renderCategories();
        
        // Initial render
        renderTasks();

        // Register core event handlers
        registerEventListeners();
    }

    // -------------------------------------------------------------------------
    // 4. STORAGE HELPERS
    // -------------------------------------------------------------------------
    function saveTasksToStorage() {
        localStorage.setItem('aether_tasks', JSON.stringify(tasks));
    }

    function saveCategoriesToStorage() {
        localStorage.setItem('aether_categories', JSON.stringify(categories));
    }

    // -------------------------------------------------------------------------
    // 5. TOAST NOTIFICATION UTILITY
    // -------------------------------------------------------------------------
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        // Choose SVG icon based on type
        let iconSvg = '';
        if (type === 'success') {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>`;
        } else if (type === 'error') {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>`;
        } else {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>`;
        }

        toast.innerHTML = `
            ${iconSvg}
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        // Remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'fadeIn 0.3s reverse forwards';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    }

    // -------------------------------------------------------------------------
    // 6. UI RENDER ENGINE (TASKS & CATEGORIES)
    // -------------------------------------------------------------------------
    
    // Render Left Categories Menu & Modal Options
    function renderCategories() {
        categoryListEl.innerHTML = '';
        taskCategorySelect.innerHTML = '';

        categories.forEach(cat => {
            const isAll = cat.id === 'all';
            
            // Calculate item counts dynamically
            const catTaskCount = isAll 
                ? tasks.length 
                : tasks.filter(t => t.categoryId === cat.id).length;

            // 1. Sidebar Category Element
            const li = document.createElement('li');
            li.className = `category-item ${activeCategoryId === cat.id ? 'active' : ''}`;
            li.dataset.id = cat.id;

            // Dot style
            const dotStyle = isAll 
                ? `background: linear-gradient(135deg, var(--primary-color), var(--accent-color));`
                : `background-color: ${cat.color};`;

            li.innerHTML = `
                <div class="category-meta">
                    <span class="category-color-dot" style="${dotStyle}"></span>
                    <span>${cat.name}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span class="category-count">${catTaskCount}</span>
                    ${!isAll && cat.id !== 'work' && cat.id !== 'personal' && cat.id !== 'shopping' ? `
                        <button class="category-delete-btn" data-id="${cat.id}" aria-label="카테고리 삭제">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    ` : ''}
                </div>
            `;
            
            categoryListEl.appendChild(li);

            // 2. Modal Dropdown Options (Skip 'all' as it is a virtual filter)
            if (!isAll) {
                const option = document.createElement('option');
                option.value = cat.id;
                option.textContent = cat.name;
                taskCategorySelect.appendChild(option);
            }
        });

        // Add Category Delete click binders
        const catDeleteBtns = categoryListEl.querySelectorAll('.category-delete-btn');
        catDeleteBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                deleteCategory(id);
            });
        });
    }

    // Render Core Task Cards
    function renderTasks() {
        taskList.innerHTML = '';

        // Filter & Search tasks
        const query = searchInput.value.toLowerCase().trim();
        
        let filteredTasks = tasks.filter(task => {
            // Category filter
            const matchCategory = activeCategoryId === 'all' || task.categoryId === activeCategoryId;
            
            // Search query filter
            const matchQuery = !query || 
                task.title.toLowerCase().includes(query) || 
                (task.description && task.description.toLowerCase().includes(query));
            
            // Progress filter (all/active/completed)
            let matchStatus = true;
            if (activeFilter === 'active') matchStatus = !task.completed;
            if (activeFilter === 'completed') matchStatus = task.completed;

            return matchCategory && matchQuery && matchStatus;
        });

        // Sort Tasks
        const sortValue = sortSelect.value;
        filteredTasks.sort((a, b) => {
            if (sortValue === 'created-desc') return b.createdAt - a.createdAt;
            if (sortValue === 'created-asc') return a.createdAt - b.createdAt;
            
            if (sortValue === 'due-asc') {
                // Keep tasks without due dates at the bottom
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                return new Date(a.dueDate) - new Date(b.dueDate);
            }
            
            if (sortValue === 'priority-desc') {
                const priorityWeight = { high: 3, medium: 2, low: 1 };
                return priorityWeight[b.priority] - priorityWeight[a.priority];
            }
            return 0;
        });

        // Display Tasks or Empty State
        if (filteredTasks.length === 0) {
            taskList.style.display = 'none';
            emptyState.style.display = 'flex';
        } else {
            taskList.style.display = 'flex';
            emptyState.style.display = 'none';
            
            filteredTasks.forEach(task => {
                const card = createTaskCard(task);
                taskList.appendChild(card);
            });
        }

        // Update active category title header text
        const currentCat = categories.find(c => c.id === activeCategoryId);
        currentCategoryTitle.textContent = currentCat ? currentCat.name : '전체 할 일';

        // Update statistics metrics
        updateStatistics();
    }

    // Task Card DOM generator
    function createTaskCard(task) {
        const card = document.createElement('div');
        card.className = `task-card ${task.completed ? 'completed' : ''}`;
        card.dataset.id = task.id;

        // Find Category Details
        const category = categories.find(c => c.id === task.categoryId) || categories[1]; // default 'personal'
        const hasDescription = task.description && task.description.trim() !== '';

        // Overdue status check
        let isOverdue = false;
        let formattedDateText = '마감일 없음';
        
        if (task.dueDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const due = new Date(task.dueDate);
            due.setHours(0, 0, 0, 0);
            
            isOverdue = !task.completed && (due < today);
            
            const dateObj = new Date(task.dueDate);
            formattedDateText = `${dateObj.getFullYear()}년 ${dateObj.getMonth() + 1}월 ${dateObj.getDate()}일`;
        }

        // Priority Korean label mapping
        const priorityLabels = { high: '높음', medium: '보통', low: '낮음' };

        card.innerHTML = `
            <!-- Checkbox wrapper -->
            <label class="task-checkbox-container" aria-label="할 일 완료">
                <input type="checkbox" class="task-toggle-checkbox" ${task.completed ? 'checked' : ''}>
                <span class="checkmark"></span>
            </label>

            <!-- Card Details container -->
            <div class="task-details">
                <div class="task-card-header">
                    <span class="task-title">${escapeHTML(task.title)}</span>
                    <span class="task-priority-badge ${task.priority}">${priorityLabels[task.priority]}</span>
                </div>
                
                ${hasDescription ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}
                
                <div class="task-meta-row">
                    <!-- Due Date Indicator -->
                    <span class="task-meta-item ${isOverdue ? 'overdue' : ''}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="16" y1="2" x2="16" y2="6"></line>
                            <line x1="8" y1="2" x2="8" y2="6"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                        <span>${formattedDateText}${isOverdue ? ' (기한 지남)' : ''}</span>
                    </span>

                    <!-- Category Tag indicator -->
                    <span class="task-category-tag" style="color: ${category.color}; border-color: ${category.color}25; background-color: ${category.color}08;">
                        <span class="task-category-dot" style="background-color: ${category.color};"></span>
                        <span>${category.name}</span>
                    </span>
                </div>
            </div>

            <!-- Action buttons wrapper -->
            <div class="task-actions">
                <button class="action-btn edit-task-btn" aria-label="수정">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                </button>
                <button class="action-btn delete delete-task-btn" aria-label="삭제">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                    </svg>
                </button>
            </div>
        `;

        // BIND CARD FUNCTIONALITIES DIRECTLY
        const checkbox = card.querySelector('.task-toggle-checkbox');
        checkbox.addEventListener('change', () => toggleTaskStatus(task.id));

        const editBtn = card.querySelector('.edit-task-btn');
        editBtn.addEventListener('click', () => openEditTaskModal(task));

        const deleteBtn = card.querySelector('.delete-task-btn');
        deleteBtn.addEventListener('click', () => {
            // Pre-deletion smooth fade animation
            card.classList.add('removing');
            setTimeout(() => {
                deleteTask(task.id);
            }, 300);
        });

        return card;
    }

    // -------------------------------------------------------------------------
    // 7. TASK STATE ACTIONS & HANDLERS
    // -------------------------------------------------------------------------
    
    // Toggle Complete Checkbox
    function toggleTaskStatus(id) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            saveTasksToStorage();
            
            // Re-render UI with mini delay to enjoy completion sound/animation flow
            renderTasks();
            renderCategories();

            if (task.completed) {
                showToast(`"${task.title}" 완료하였습니다.`);
            }
        }
    }

    // Delete Task handler
    function deleteTask(id) {
        const index = tasks.findIndex(t => t.id === id);
        if (index > -1) {
            const deletedTitle = tasks[index].title;
            tasks.splice(index, 1);
            saveTasksToStorage();
            
            renderTasks();
            renderCategories();
            showToast(`"${deletedTitle}" 삭제되었습니다.`, 'info');
        }
    }

    // -------------------------------------------------------------------------
    // 8. DASHBOARD STATISTICS CALCULATOR
    // -------------------------------------------------------------------------
    function updateStatistics() {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const remaining = total - completed;

        statsRemaining.textContent = remaining;
        statsCompleted.textContent = completed;

        // Progress percentage calculation
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        progressPercent.textContent = `${percent}%`;

        // Circumference calculation details
        // Radius of circular SVG = 32, C = 2 * PI * r = 201.06
        const strokeCircumference = 201.06;
        const strokeOffset = strokeCircumference - (percent / 100 * strokeCircumference);
        
        progressCircle.style.strokeDashoffset = strokeOffset;
    }

    // -------------------------------------------------------------------------
    // 9. NEW & EDIT TASK MODAL CONTROLLER
    // -------------------------------------------------------------------------
    function openAddTaskModal() {
        taskForm.reset();
        document.getElementById('task-id').value = '';
        document.getElementById('modal-title').textContent = '새 할 일 추가';
        
        // Reset inputs values defaults
        document.getElementById('task-due').value = '';
        document.getElementById('task-priority').value = 'medium';
        
        // Default category pre-selection to active category (unless it is 'all')
        if (activeCategoryId !== 'all') {
            document.getElementById('task-category').value = activeCategoryId;
        }

        taskModal.style.display = 'flex';
        document.getElementById('task-title').focus();
    }

    function openEditTaskModal(task) {
        document.getElementById('task-id').value = task.id;
        document.getElementById('modal-title').textContent = '할 일 수정';
        
        document.getElementById('task-title').value = task.title;
        document.getElementById('task-desc').value = task.description || '';
        document.getElementById('task-category').value = task.categoryId;
        document.getElementById('task-priority').value = task.priority;
        document.getElementById('task-due').value = task.dueDate || '';

        taskModal.style.display = 'flex';
        document.getElementById('task-title').focus();
    }

    function closeTaskModal() {
        taskModal.style.display = 'none';
        taskForm.reset();
    }

    // Handle Form submission for Add / Save Tasks
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const id = document.getElementById('task-id').value;
        const title = document.getElementById('task-title').value.trim();
        const description = document.getElementById('task-desc').value.trim();
        const categoryId = document.getElementById('task-category').value;
        const priority = document.getElementById('task-priority').value;
        const dueDate = document.getElementById('task-due').value;

        if (id) {
            // Edit Mode
            const task = tasks.find(t => t.id === id);
            if (task) {
                task.title = title;
                task.description = description;
                task.categoryId = categoryId;
                task.priority = priority;
                task.dueDate = dueDate;
                
                saveTasksToStorage();
                showToast('할 일이 성공적으로 수정되었습니다.');
            }
        } else {
            // Add Mode
            const newTask = {
                id: 'task-' + Date.now(),
                title: title,
                description: description,
                categoryId: categoryId,
                priority: priority,
                dueDate: dueDate,
                completed: false,
                createdAt: Date.now()
            };
            
            tasks.unshift(newTask);
            saveTasksToStorage();
            showToast('새 할 일이 추가되었습니다.');
        }

        closeTaskModal();
        renderTasks();
        renderCategories();
    });

    // -------------------------------------------------------------------------
    // 10. NEW CATEGORY CONTROLLER
    // -------------------------------------------------------------------------
    function openCategoryModal() {
        categoryForm.reset();
        categoryModal.style.display = 'flex';
        document.getElementById('category-name').focus();
    }

    function closeCategoryModal() {
        categoryModal.style.display = 'none';
        categoryForm.reset();
    }

    categoryForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = document.getElementById('category-name').value.trim();
        const color = document.querySelector('input[name="category-color"]:checked').value;

        // Check duplicates names
        const exists = categories.some(c => c.name.toLowerCase() === name.toLowerCase());
        if (exists) {
            showToast('이미 존재하는 카테고리 이름입니다.', 'error');
            return;
        }

        const newId = 'cat-' + Date.now();
        const newCat = {
            id: newId,
            name: name,
            color: color
        };

        categories.push(newCat);
        saveCategoriesToStorage();

        renderCategories();
        closeCategoryModal();
        showToast(`카테고리 "${name}" 추가되었습니다.`);
    });

    // Delete custom Category
    function deleteCategory(id) {
        // Safe check
        const protectedIds = ['all', 'work', 'personal', 'shopping'];
        if (protectedIds.includes(id)) return;

        if (confirm('이 카테고리를 삭제하시겠습니까? 관련 할 일들은 삭제되지 않고 개인 카테고리로 변경됩니다.')) {
            // Re-assign tasks with deleted category to default category 'personal'
            tasks.forEach(task => {
                if (task.categoryId === id) {
                    task.categoryId = 'personal';
                }
            });
            saveTasksToStorage();

            // Filter out category
            const index = categories.findIndex(c => c.id === id);
            if (index > -1) {
                categories.splice(index, 1);
                saveCategoriesToStorage();
            }

            // If active view was the deleted category, fallback to 'all'
            if (activeCategoryId === id) {
                activeCategoryId = 'all';
            }

            renderCategories();
            renderTasks();
            showToast('카테고리가 삭제되었습니다.', 'info');
        }
    }

    // -------------------------------------------------------------------------
    // 11. THEME CONTROLLER (DARK / LIGHT)
    // -------------------------------------------------------------------------
    function setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('aether_theme', theme);
        currentTheme = theme;
        
        if (theme === 'dark') {
            themeText.textContent = '라이트 모드';
        } else {
            themeText.textContent = '다크 모드';
        }
    }

    function toggleTheme() {
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        setTheme(nextTheme);
        showToast(`${nextTheme === 'dark' ? '다크 모드' : '라이트 모드'} 활성화되었습니다.`, 'info');
    }

    // -------------------------------------------------------------------------
    // 12. EVENT LISTENERS SETUP
    // -------------------------------------------------------------------------
    function registerEventListeners() {
        // Modal toggling click handlers
        btnOpenAddModal.addEventListener('click', openAddTaskModal);
        btnEmptyAdd.addEventListener('click', openAddTaskModal);
        
        btnCloseModal.addEventListener('click', closeTaskModal);
        btnCancelTask.addEventListener('click', closeTaskModal);

        btnCancelCategory.addEventListener('click', closeCategoryModal);
        btnCloseCategoryModal.addEventListener('click', closeCategoryModal);
        btnAllCategoryAdd = btnAddCategory.addEventListener('click', openCategoryModal);

        // Sidebar category selection clicks
        categoryListEl.addEventListener('click', (e) => {
            const item = e.target.closest('.category-item');
            if (item) {
                activeCategoryId = item.dataset.id;
                
                // Toggle active styling
                categoryListEl.querySelectorAll('.category-item').forEach(el => el.classList.remove('active'));
                item.classList.add('active');
                
                renderTasks();
            }
        });

        // Search action keypresses
        searchInput.addEventListener('input', () => {
            renderTasks();
        });

        // Filter tabs clicks
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeFilter = btn.dataset.filter;
                renderTasks();
            });
        });

        // Sort selector updates
        sortSelect.addEventListener('change', () => {
            renderTasks();
        });

        // Theme toggle action click
        themeToggleBtn.addEventListener('click', toggleTheme);

        // Escape keys listener for closing modals
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeTaskModal();
                closeCategoryModal();
            }
        });

        // Backdrop click modals closer
        taskModal.addEventListener('click', (e) => {
            if (e.target === taskModal) closeTaskModal();
        });

        categoryModal.addEventListener('click', (e) => {
            if (e.target === categoryModal) closeCategoryModal();
        });
    }

    // -------------------------------------------------------------------------
    // 13. DATA HELPERS UTILITIES
    // -------------------------------------------------------------------------
    function updateHeaderDate() {
        const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const date = now.getDate();
        const day = days[now.getDay()];
        
        currentDateEl.textContent = `${year}년 ${month}월 ${date}일 ${day}`;
    }

    function getFormattedDateOffset(daysOffset) {
        const date = new Date();
        date.setDate(date.getDate() + daysOffset);
        
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        
        return `${yyyy}-${mm}-${dd}`;
    }

    function escapeHTML(str) {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // -------------------------------------------------------------------------
    // RUN APPLICATION
    // -------------------------------------------------------------------------
    init();
});
