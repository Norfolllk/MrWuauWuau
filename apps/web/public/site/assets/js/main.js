// Mr. WuauWuau — JS compartido en todas las páginas

document.addEventListener('DOMContentLoaded', () => {

    /* ---- Custom cursor ---- */
    const cursorInner = document.querySelector('.cursor-inner');
    const cursorOuter = document.querySelector('.cursor-outer');
    let cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    let ox = cx, oy = cy;

    if (cursorInner && cursorOuter && window.matchMedia('(min-width: 861px)').matches) {
        window.addEventListener('mousemove', (e) => {
            cx = e.clientX; cy = e.clientY;
            cursorInner.style.left = cx + 'px';
            cursorInner.style.top = cy + 'px';
        });

        document.querySelectorAll('a, button, .faq-q, input, textarea, select, .nav-toggle')
            .forEach(el => {
                el.addEventListener('mouseenter', () => cursorOuter.classList.add('hover'));
                el.addEventListener('mouseleave', () => cursorOuter.classList.remove('hover'));
            });

        function tick() {
            ox += (cx - ox) * 0.2;
            oy += (cy - oy) * 0.2;
            cursorOuter.style.left = ox + 'px';
            cursorOuter.style.top = oy + 'px';
            requestAnimationFrame(tick);
        }
        tick();
    }

    /* ---- Mobile nav toggle ---- */
    const navToggle = document.querySelector('.nav-toggle');
    const siteNav = document.querySelector('.site-nav');
    if (navToggle && siteNav) {
        navToggle.addEventListener('click', () => {
            siteNav.classList.toggle('open');
            navToggle.classList.toggle('open');
        });
        siteNav.querySelectorAll('a').forEach(a => {
            a.addEventListener('click', () => siteNav.classList.remove('open'));
        });
    }

    /* ---- Scroll reveal ---- */
    const revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && revealEls.length) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });
        revealEls.forEach(el => io.observe(el));
    } else {
        revealEls.forEach(el => el.classList.add('visible'));
    }

    /* ---- FAQ accordion ---- */
    document.querySelectorAll('.faq-item').forEach(item => {
        const q = item.querySelector('.faq-q');
        const a = item.querySelector('.faq-a');
        if (!q || !a) return;
        q.addEventListener('click', () => {
            const isOpen = item.classList.contains('open');
            item.parentElement.querySelectorAll('.faq-item').forEach(other => {
                other.classList.remove('open');
                other.querySelector('.faq-a').style.maxHeight = null;
            });
            if (!isOpen) {
                item.classList.add('open');
                a.style.maxHeight = a.scrollHeight + 'px';
            }
        });
    });

    /* ---- Simple static-form handler (no backend: confirms + optional WhatsApp hand-off) ---- */
    document.querySelectorAll('form[data-whatsapp]').forEach(form => {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const phone = form.dataset.whatsapp;
            const data = new FormData(form);
            let msg = (form.dataset.intro || 'Hola, quiero más información:') + '\n';
            data.forEach((value, key) => { if (value) msg += `• ${key}: ${value}\n`; });
            const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
            const note = form.querySelector('.form-success');
            if (note) note.style.display = 'block';
        });
    });
});
