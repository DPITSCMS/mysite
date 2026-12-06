/* Custom JavaScript for Django Admin DPIT-CMS */

document.addEventListener('DOMContentLoaded', function() {
    // 1. Плавное появление элементов без блокировки CSS :hover трансформаций
    const cards = document.querySelectorAll('.admin-dashboard .card, .admin-dashboard .small-box');
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(12px)';
        card.style.transition = 'opacity 0.35s ease, transform 0.35s ease';

        const delay = Math.min(35 * index, 320);
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
            // После завершения анимации очищаем inline-стили, чтобы работали CSS :hover эффекты
            setTimeout(() => {
                card.style.opacity = '';
                card.style.transform = '';
                card.style.transition = '';
            }, 380);
        }, delay);
    });

    // 2. Анимация числовых показателей в KPI-карточках
    const animateValue = (obj, start, end, duration) => {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            obj.textContent = Math.floor(eased * (end - start) + start);
            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                obj.textContent = end;
            }
        };
        window.requestAnimationFrame(step);
    };

    const statsNumbers = document.querySelectorAll('.small-box .kpi-value');
    statsNumbers.forEach(num => {
        const raw = num.textContent.trim();
        if (/^\d+$/.test(raw)) {
            const val = parseInt(raw, 10);
            if (val > 0) {
                animateValue(num, 0, val, 900);
            }
        }
    });
});
