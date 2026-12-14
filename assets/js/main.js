/* =========================================================
   个人网站 · 交互
   1. 深浅主题切换（会记住选择）
   2. 移动端导航
   3. 导航高亮与滚动出现动效
   4. 作品筛选
   5. 占位链接提示
   ========================================================= */

(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const header = document.querySelector('[data-header]');
  const themeToggle = document.querySelector('[data-theme-toggle]');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const themeKey = 'personal-site-theme';

  /* ---------- 深浅主题 ---------- */

  const syncThemeUI = () => {
    const isDark = root.dataset.theme === 'dark';

    if (themeToggle) {
      themeToggle.setAttribute('aria-label', isDark ? '切换到浅色模式' : '切换到深色模式');
      themeToggle.setAttribute('aria-pressed', String(isDark));
    }

    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#12110e' : '#f4efe4');
    }
  };

  syncThemeUI();

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = nextTheme;

      try {
        localStorage.setItem(themeKey, nextTheme);
      } catch (error) {
        /* 本地存储不可用时，只在当前页面切换主题 */
      }

      syncThemeUI();
    });
  }

  /* ---------- 移动端导航 ---------- */

  const menuToggle = document.querySelector('[data-menu-toggle]');
  const nav = document.getElementById('primary-nav');

  const setMenu = (isOpen) => {
    body.classList.toggle('nav-open', isOpen);

    if (!menuToggle) {
      return;
    }

    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? '关闭导航菜单' : '打开导航菜单');
  };

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      setMenu(!body.classList.contains('nav-open'));
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('click', (event) => {
      if (!body.classList.contains('nav-open')) {
        return;
      }

      if (header && !header.contains(event.target)) {
        setMenu(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && body.classList.contains('nav-open')) {
        setMenu(false);
        menuToggle.focus();
      }
    });
  }

  const desktopMedia = window.matchMedia('(min-width: 861px)');
  const handleDesktopChange = (event) => {
    if (event.matches) {
      setMenu(false);
    }
  };

  if (typeof desktopMedia.addEventListener === 'function') {
    desktopMedia.addEventListener('change', handleDesktopChange);
  } else if (typeof desktopMedia.addListener === 'function') {
    desktopMedia.addListener(handleDesktopChange);
  }

  /* ---------- 导航高亮 + 顶部状态 ---------- */

  const navLinks = nav ? Array.from(nav.querySelectorAll('a[href^="#"]')) : [];
  const navSections = navLinks
    .map((link) => {
      const id = link.getAttribute('href');
      return id && id.length > 1 ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  const syncActiveNav = () => {
    if (!navLinks.length || !navSections.length) {
      return;
    }

    const marker = window.scrollY + window.innerHeight * 0.35;
    let activeId = '';

    navSections.forEach((section) => {
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      if (sectionTop <= marker) {
        activeId = section.id;
      }
    });

    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom) {
      activeId = navSections[navSections.length - 1].id;
    }

    navLinks.forEach((link) => {
      if (activeId && link.getAttribute('href') === `#${activeId}`) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const syncHeader = () => {
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    }
  };

  let ticking = false;
  const handleScroll = () => {
    if (ticking) {
      return;
    }

    ticking = true;
    window.requestAnimationFrame(() => {
      syncHeader();
      syncActiveNav();
      ticking = false;
    });
  };

  syncHeader();
  syncActiveNav();
  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('resize', handleScroll);

  /* ---------- 滚动出现动效 ---------- */

  const revealItems = Array.from(document.querySelectorAll('.reveal'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!('IntersectionObserver' in window) || reduceMotion) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -6% 0px',
      }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* ---------- 作品筛选 ---------- */

  const filterButtons = Array.from(document.querySelectorAll('[data-filter]'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const workStatus = document.querySelector('[data-work-status]');

  const applyFilter = (filter) => {
    let visibleCount = 0;

    projectCards.forEach((card) => {
      const matches = filter === 'all' || card.dataset.category === filter;
      card.hidden = !matches;

      if (matches) {
        visibleCount += 1;
      }
    });

    filterButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    });

    if (workStatus) {
      workStatus.textContent = `显示 ${visibleCount} 个作品`;
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      applyFilter(button.dataset.filter || 'all');
    });
  });

  applyFilter('all');

  /* ---------- 占位链接提示 ---------- */

  const toast = document.querySelector('[data-toast]');
  let toastTimer = 0;

  const showToast = (message) => {
    if (!toast) {
      return;
    }

    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 3200);
  };

  document.querySelectorAll('a[data-placeholder]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      showToast(link.dataset.placeholder || '这个链接还是占位，换成真实地址后就能打开了。');
    });
  });

  /* ---------- 页脚年份 ---------- */

  const year = document.querySelector('[data-year]');
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  root.classList.add('site-ready');
})();
