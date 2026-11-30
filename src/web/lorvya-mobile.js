(function () {
  function initLorvyaMobile() {
    if (!document.getElementById('lvMobileNavBtn')) {
      const navBtn = document.createElement('button');
      navBtn.id = 'lvMobileNavBtn';
      navBtn.type = 'button';
      navBtn.setAttribute('aria-label', 'Open navigation menu');
      navBtn.innerHTML = '&#9776;';
      navBtn.addEventListener('click', () => {
        document.body.classList.remove('lv-mobile-workspace-open');
        document.body.classList.toggle('lv-mobile-sidebar-open');
      });
      document.body.appendChild(navBtn);
    }

    if (!document.getElementById('lvMobileWorkspaceBtn')) {
      const wsBtn = document.createElement('button');
      wsBtn.id = 'lvMobileWorkspaceBtn';
      wsBtn.type = 'button';
      wsBtn.setAttribute('aria-label', 'Toggle workspace panel');
      wsBtn.textContent = 'Files / Code';
      wsBtn.addEventListener('click', () => {
        document.body.classList.remove('lv-mobile-sidebar-open');
        document.body.classList.toggle('lv-mobile-workspace-open');
      });
      document.body.appendChild(wsBtn);
    }

    if (!document.getElementById('lvMobileBackdrop')) {
      const backdrop = document.createElement('div');
      backdrop.id = 'lvMobileBackdrop';
      backdrop.addEventListener('click', () => {
        document.body.classList.remove('lv-mobile-sidebar-open', 'lv-mobile-workspace-open');
      });
      document.body.appendChild(backdrop);
    }

    // Close mobile sidebar automatically when a nav item or chat is selected
    document.addEventListener('click', (e) => {
      const target = e.target;
      if (target && target.closest && target.closest('.sidebar a, .sidebar button, .nav-item, .chat-history-item')) {
        if (window.innerWidth <= 1100) {
          document.body.classList.remove('lv-mobile-sidebar-open');
        }
      }
    });

    // Keyboard overlap protection via VisualViewport API
    if (window.visualViewport) {
      const adjustForKeyboard = () => {
        if (window.innerWidth > 1100) return;
        const vv = window.visualViewport;
        const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        const composer = document.querySelector('.composer-shell, .composer-wrap, .composer-area');
        if (composer) {
          composer.style.transform = offset > 0 ? 'translateY(-' + offset + 'px)' : '';
        }
      };
      window.visualViewport.addEventListener('resize', adjustForKeyboard);
      window.visualViewport.addEventListener('scroll', adjustForKeyboard);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLorvyaMobile);
  } else {
    initLorvyaMobile();
  }
})();