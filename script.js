document.addEventListener('DOMContentLoaded', () => {
    const card = document.getElementById('invitationCard');
    const doors = document.getElementById('gatefoldDoors');
    const wrapper = document.querySelector('.invitation-wrapper');
    const rotateOverlay = document.getElementById('rotateScreenOverlay');
    let hintTimer;

    // ================= ESCALADO ADAPTATIVO =================
    // animate = true solo al abrir/cerrar; al redimensionar o girar no se anima
    function scaleInvitation(animate = false) {
        if (!card || !wrapper) return;

        const body = document.body;
        const cs = getComputedStyle(body);
        const availW = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const availH = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        if (availW <= 0 || availH <= 0) return;

        // Cerrada solo se ve la portada (50 %); abierta, el tríptico completo
        const contentW = card.classList.contains('open') ? 900 : 450;
        const contentH = 636;

        const margin = Math.min(availW, availH) < 500 ? 8 : 24;
        const scale = Math.min(
            (availW - margin * 2) / contentW,
            (availH - margin * 2) / contentH,
            1.4
        );

        if (!animate) card.style.transition = 'none';
        card.style.transform = `scale(${scale})`;
        wrapper.style.width = `${contentW * scale}px`;
        wrapper.style.height = `${contentH * scale}px`;

        if (!animate) {
            void card.offsetWidth;          // fuerza el reflow sin animación
            card.style.transition = '';     // restaura la transición del CSS
        }
    }

    // ================= AVISO DE GIRAR (solo al abrir, en vertical y móvil) =================
    function showRotateHint() {
        if (!rotateOverlay) return;
        const portrait = window.matchMedia('(orientation: portrait)').matches;
        if (!portrait || window.innerWidth > 768) return;

        clearTimeout(hintTimer);
        rotateOverlay.classList.remove('fade-out');   // las animaciones arrancan desde 0 aquí
        hintTimer = setTimeout(() => rotateOverlay.classList.add('fade-out'), 3500);
    }

    function hideRotateHint() {
        clearTimeout(hintTimer);
        if (rotateOverlay) rotateOverlay.classList.add('fade-out');
    }

    if (rotateOverlay) {
        rotateOverlay.addEventListener('click', () => {
            hideRotateHint();
            try {
                const el = document.documentElement;
                (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
            } catch (e) {}
        });
    }
        // ================= PANTALLA COMPLETA (Android; en iPhone no existe) =================
    function enterFullscreen() {
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (!req || document.fullscreenElement) return Promise.resolve(false);
        return Promise.resolve(req.call(el))
            .then(() => {
                // Bloquea en horizontal: así ya no hace falta girar el móvil
                screen.orientation?.lock?.('landscape').catch(() => {});
                return true;
            })
            .catch(() => false);
    }

    // ================= ABRIR / CERRAR LA TARJETA =================
        if (doors && card) {
        doors.addEventListener('click', () => {
            card.classList.add('open');
            scaleInvitation(true);
            // Si no hay pantalla completa (iPhone), se muestra el aviso de girar
            enterFullscreen().then((ok) => { if (!ok) showRotateHint(); });
        });
    }

    const panelCenter = document.querySelector('.panel-center');
    if (panelCenter && card) {
        panelCenter.addEventListener('click', (e) => {
            // No cerrar si se pulsa el enlace del mapa
            if (e.target.closest('a')) return;
            hideRotateHint();
            card.classList.remove('open');
            scaleInvitation(true);
        });
    }

    // ================= REDIMENSIÓN / GIRO / PANTALLA COMPLETA =================
    let rafId;
    const rescale = () => {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => scaleInvitation(false));
    };

    if ('ResizeObserver' in window) {
        new ResizeObserver(rescale).observe(document.body);
    }
    window.addEventListener('resize', rescale);
    window.addEventListener('fullscreenchange', rescale);
    window.addEventListener('webkitfullscreenchange', rescale);
    window.visualViewport?.addEventListener('resize', rescale);

    window.addEventListener('orientationchange', () => {
        hideRotateHint();
        rescale();
        setTimeout(rescale, 300);   // red de seguridad para Safari
    });

    scaleInvitation(false);
});
