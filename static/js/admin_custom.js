/* ==========================================================================
   DPIT-CMS Admin Interactive Layer
   Command Palette (Ctrl+K), Sidebar Filter, Tab Persistence,
   Live Image Previews, Unsaved Guard & Ctrl+S
   ========================================================================== */

document.addEventListener('DOMContentLoaded', function() {
    initToastHelper();
    initCommandPalette();
    initSidebarFilter();
    initChangeFormEnhancements();
    initDashboardCounters();
});

/* ---------- Toast Notification Helper ---------- */
let toastTimer = null;
function showAdminToast(message) {
    const toast = document.getElementById('dpitToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
}

function initToastHelper() {
    window.dpitToast = showAdminToast;
}

/* ---------- 1. Global Command Palette (Ctrl+K / Cmd+K) ---------- */
function initCommandPalette() {
    const overlay = document.getElementById('dpitCmdOverlay');
    const input = document.getElementById('dpitCmdInput');
    const resultsBox = document.getElementById('dpitCmdResults');
    if (!overlay || !input || !resultsBox) return;

    // Inject trigger button into top navbar
    const navLeft = document.querySelector('#jazzy-navbar .navbar-nav');
    if (navLeft && !document.getElementById('dpitCmdTrigger')) {
        const li = document.createElement('li');
        li.className = 'nav-item d-flex align-items-center';
        li.innerHTML =
            '<button type="button" id="dpitCmdTrigger" class="dpit-cmd-trigger" title="Командная палитра (Ctrl+K)">' +
            '<i class="fas fa-search"></i><span>Быстрый переход...</span><kbd class="dpit-kbd">Ctrl K</kbd>' +
            '</button>';
        navLeft.appendChild(li);
        li.querySelector('button').addEventListener('click', openPalette);
    }

    // Also bind any custom button with [data-open-cmd]
    document.querySelectorAll('[data-open-cmd]').forEach(btn => {
        btn.addEventListener('click', openPalette);
    });

    // Collect items from Jazzmin sidebar + built-in quick actions
    const items = [];
    const seenUrls = new Set();

    function addItem(title, subtitle, url, icon, group, newWindow) {
        if (!url || url === '#' || url.startsWith('javascript:')) return;
        const key = url + '|' + title;
        if (seenUrls.has(key)) return;
        seenUrls.add(key);
        items.push({ title, subtitle, url, icon: icon || 'fas fa-arrow-right', group, newWindow: !!newWindow });
    }

    // Built-in quick commands
    addItem('Панель управления', 'Главная страница админки', '/admin/', 'fas fa-tachometer-alt', 'Быстрые команды');
    addItem('Аналитика проекта', 'Графики и финансовая статистика', '/admin/dashboard/', 'fas fa-chart-line', 'Быстрые команды');
    addItem('Настройки сайта', 'Глобальная конфигурация DPIT-CMS', '/admin/main/sitesettings/', 'fas fa-cogs', 'Быстрые команды');
    addItem('Добавить новость', 'Создать новую публикацию', '/admin/news/news/add/', 'fas fa-plus-circle', 'Быстрое создание');
    addItem('Добавить проект', 'Новое портфолио', '/admin/portfolio/portfolio/add/', 'fas fa-plus-circle', 'Быстрое создание');
    addItem('Добавить услугу', 'Новая позиция каталога', '/admin/services/service/add/', 'fas fa-plus-circle', 'Быстрое создание');
    addItem('Системные логи', 'Журналы сервера', '/admin/logfiles/logfile/', 'fas fa-file-alt', 'Быстрые команды');
    addItem('Открыть публичный сайт', 'Перейти на главную страницу', '/', 'fas fa-external-link-alt', 'Быстрые команды', true);

    // Index Jazzmin sidebar navigation
    const nav = document.getElementById('jazzy-navigation');
    if (nav) {
        let currentApp = 'Разделы';
        nav.querySelectorAll('li').forEach(li => {
            if (li.classList.contains('nav-header')) {
                currentApp = li.textContent.trim();
                return;
            }
            if (li.classList.contains('has-treeview')) {
                const parentLink = li.querySelector(':scope > a');
                const parentName = parentLink ? parentLink.textContent.trim() : 'Раздел';
                li.querySelectorAll('.nav-treeview a.nav-link').forEach(a => {
                    const iconEl = a.querySelector('i');
                    const icon = iconEl ? iconEl.className.replace('nav-icon', '').trim() : 'fas fa-circle';
                    addItem(a.textContent.trim(), parentName, a.getAttribute('href'), icon, 'Модели и разделы');
                });
                return;
            }
            const directLink = li.querySelector(':scope > a.nav-link');
            if (directLink && !li.closest('.nav-treeview')) {
                const href = directLink.getAttribute('href');
                const iconEl = directLink.querySelector('i');
                const icon = iconEl ? iconEl.className.replace('nav-icon', '').trim() : 'fas fa-link';
                addItem(directLink.textContent.trim(), currentApp, href, icon, 'Модели и разделы');
            }
        });
    }

    let filtered = [];
    let activeIdx = 0;

    function render(query) {
        const q = (query || '').toLowerCase().trim();
        filtered = q
            ? items.filter(it =>
                it.title.toLowerCase().includes(q) ||
                it.subtitle.toLowerCase().includes(q) ||
                it.group.toLowerCase().includes(q)
              )
            : items.slice(0, 14);

        activeIdx = 0;
        if (filtered.length === 0) {
            resultsBox.innerHTML = '<div class="dpit-cmd-empty"><i class="fas fa-search-minus me-2"></i>Ничего не найдено</div>';
            return;
        }

        let html = '';
        let lastGroup = '';
        filtered.forEach((it, idx) => {
            if (it.group !== lastGroup) {
                html += `<div class="dpit-cmd-group-label">${it.group}</div>`;
                lastGroup = it.group;
            }
            const activeClass = idx === 0 ? ' is-active' : '';
            const targetAttr = it.newWindow ? ' target="_blank" rel="noopener"' : '';
            html +=
                `<a href="${it.url}" class="dpit-cmd-item${activeClass}" data-idx="${idx}" role="option"${targetAttr}>` +
                `<div class="dpit-cmd-item-left">` +
                `<span class="dpit-cmd-item-icon"><i class="${it.icon}"></i></span>` +
                `<div><div class="dpit-cmd-item-title">${it.title}</div><div class="dpit-cmd-item-sub">${it.subtitle}</div></div>` +
                `</div>` +
                `<i class="fas fa-level-down-alt fa-rotate-90 text-muted" style="font-size:0.72rem;"></i>` +
                `</a>`;
        });
        resultsBox.innerHTML = html;

        resultsBox.querySelectorAll('.dpit-cmd-item').forEach(el => {
            el.addEventListener('mouseenter', () => setActive(parseInt(el.dataset.idx, 10)));
        });
    }

    function setActive(idx) {
        const els = resultsBox.querySelectorAll('.dpit-cmd-item');
        if (!els.length) return;
        activeIdx = (idx + els.length) % els.length;
        els.forEach((el, i) => el.classList.toggle('is-active', i === activeIdx));
        els[activeIdx].scrollIntoView({ block: 'nearest' });
    }

    function openPalette() {
        overlay.hidden = false;
        overlay.setAttribute('aria-hidden', 'false');
        input.value = '';
        render('');
        setTimeout(() => input.focus(), 10);
    }

    function closePalette() {
        overlay.hidden = true;
        overlay.setAttribute('aria-hidden', 'true');
    }

    input.addEventListener('input', () => render(input.value));
    input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive(activeIdx + 1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive(activeIdx - 1);
        } else if (e.key === 'Enter') {
            const activeEl = resultsBox.querySelector('.dpit-cmd-item.is-active');
            if (activeEl) {
                e.preventDefault();
                if (activeEl.target === '_blank') {
                    window.open(activeEl.href, '_blank', 'noopener');
                    closePalette();
                } else {
                    window.location.href = activeEl.href;
                }
            }
        } else if (e.key === 'Escape') {
            closePalette();
        }
    });

    overlay.addEventListener('click', e => {
        if (e.target === overlay) closePalette();
    });

    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (overlay.hidden) openPalette();
            else closePalette();
        } else if (e.key === 'Escape' && !overlay.hidden) {
            closePalette();
        }
    });
}

/* ---------- 2. Sidebar Quick Filter ---------- */
function initSidebarFilter() {
    const nav = document.getElementById('jazzy-navigation');
    if (!nav || document.getElementById('dpitSidebarFilter')) return;

    const wrap = document.createElement('div');
    wrap.className = 'dpit-sidebar-filter-wrap';
    wrap.innerHTML =
        '<i class="fas fa-filter"></i>' +
        '<input type="text" id="dpitSidebarFilter" class="dpit-sidebar-filter" placeholder="Фильтр меню..." autocomplete="off">';
    nav.parentNode.insertBefore(wrap, nav);

    const filterInput = wrap.querySelector('input');
    filterInput.addEventListener('input', function() {
        const term = this.value.toLowerCase().trim();
        const topItems = nav.querySelectorAll(':scope > li.nav-item');

        topItems.forEach(item => {
            if (!term) {
                item.style.display = '';
                item.querySelectorAll('.nav-treeview > li').forEach(sub => (sub.style.display = ''));
                return;
            }
            const subItems = item.querySelectorAll('.nav-treeview > li');
            if (subItems.length > 0) {
                let anyMatch = false;
                const parentText = (item.querySelector(':scope > a')?.textContent || '').toLowerCase();
                subItems.forEach(sub => {
                    const match = parentText.includes(term) || sub.textContent.toLowerCase().includes(term);
                    sub.style.display = match ? '' : 'none';
                    if (match) anyMatch = true;
                });
                item.style.display = anyMatch ? '' : 'none';
                if (anyMatch) item.classList.add('menu-open');
            } else {
                const match = item.textContent.toLowerCase().includes(term);
                item.style.display = match ? '' : 'none';
            }
        });
    });
}

/* ---------- 3. Change Form Enhancements (Tabs, Ctrl+S, Dirty State, Image Previews) ---------- */
function initChangeFormEnhancements() {
    if (!document.body.classList.contains('change-form')) return;

    // 3a. Persist active tab across "Save and continue editing"
    const tabsEl = document.getElementById('jazzy-tabs');
    if (tabsEl) {
        const storageKey = 'dpit_active_tab_' + window.location.pathname;
        const savedTab = sessionStorage.getItem(storageKey);
        if (savedTab) {
            const targetLink = tabsEl.querySelector(`a[href="${savedTab}"]`);
            if (targetLink && typeof bootstrap !== 'undefined' && bootstrap.Tab) {
                new bootstrap.Tab(targetLink).show();
            }
        }
        tabsEl.querySelectorAll('a[data-bs-toggle]').forEach(link => {
            link.addEventListener('shown.bs.tab', () => {
                sessionStorage.setItem(storageKey, link.getAttribute('href'));
            });
            link.addEventListener('click', () => {
                sessionStorage.setItem(storageKey, link.getAttribute('href'));
            });
        });
    }

    // 3b. Unsaved changes indicator in #jazzy-actions
    const form = document.querySelector('#content-main form');
    const actionsPanel = document.getElementById('jazzy-actions');
    if (form && actionsPanel) {
        const badge = document.createElement('div');
        badge.className = 'dpit-dirty-badge';
        badge.innerHTML = '<i class="fas fa-circle" style="font-size:0.5rem;"></i> Есть несохранённые изменения';
        actionsPanel.prepend(badge);

        const markDirty = () => actionsPanel.classList.add('is-dirty');
        form.addEventListener('input', markDirty);
        form.addEventListener('change', markDirty);
        form.addEventListener('submit', () => actionsPanel.classList.remove('is-dirty'));
    }

    // 3c. Ctrl+S shortcut to save form
    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
            const saveBtn =
                document.querySelector('#jazzy-actions input[name="_continue"]') ||
                document.querySelector('#jazzy-actions input[name="_save"]') ||
                document.querySelector('.submit-row input[name="_save"]');
            if (saveBtn) {
                e.preventDefault();
                showAdminToast('Сохранение изменений...');
                saveBtn.click();
            }
        }
    });

    // 3d. Live image previews inside p.file-upload
    const imgPattern = /\.(png|jpe?g|webp|gif|svg|ico)(\?.*)?$/i;
    document.querySelectorAll('p.file-upload').forEach(p => {
        const link = p.querySelector('a[href]');
        const fileInput = p.querySelector('input[type="file"]');

        let previewWrap = null;
        const ensurePreview = (src, alt) => {
            if (!previewWrap) {
                previewWrap = document.createElement('div');
                previewWrap.className = 'dpit-file-preview';
                previewWrap.innerHTML = '<img alt="">';
                p.prepend(previewWrap);
            }
            const img = previewWrap.querySelector('img');
            img.src = src;
            img.alt = alt || 'Превью';
        };

        if (link && imgPattern.test(link.getAttribute('href'))) {
            ensurePreview(link.href, link.textContent.trim());
        }

        if (fileInput) {
            fileInput.addEventListener('change', () => {
                const file = fileInput.files && fileInput.files[0];
                if (file && file.type.startsWith('image/')) {
                    const reader = new FileReader();
                    reader.onload = ev => ensurePreview(ev.target.result, file.name);
                    reader.readAsDataURL(file);
                }
            });
        }
    });
}

/* ---------- 4. Dashboard KPI Counter Animation ---------- */
function initDashboardCounters() {
    const statsNumbers = document.querySelectorAll('.small-box .kpi-value');
    if (!statsNumbers.length) return;

    const animateValue = (obj, end, duration) => {
        let startTimestamp = null;
        const step = timestamp => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            obj.textContent = Math.floor(eased * end);
            if (progress < 1) window.requestAnimationFrame(step);
            else obj.textContent = end;
        };
        window.requestAnimationFrame(step);
    };

    statsNumbers.forEach(num => {
        const raw = num.textContent.trim();
        if (/^\d+$/.test(raw)) {
            const val = parseInt(raw, 10);
            if (val > 0) animateValue(num, val, 750);
        }
    });
}
