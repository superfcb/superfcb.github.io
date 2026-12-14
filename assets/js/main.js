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
  const workStatus = document.querySelector('[data-work-status]');
  const getProjectCards = () => Array.from(document.querySelectorAll('.project-card'));

  const applyFilter = (filter) => {
    let visibleCount = 0;

    getProjectCards().forEach((card) => {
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

  /* ---------- 用 JSON 内容更新页面 ---------- */

  const categoryLabels = {
    project: '项目',
    article: '文章',
    experiment: '实验',
  };

  const linkLabels = {
    project: '查看项目',
    article: '阅读文章',
    experiment: '查看实验',
  };

  const asText = (value) => (value === undefined || value === null ? '' : String(value));

  const safeUrl = (value) => {
    const raw = asText(value).trim();
    if (!raw) {
      return '';
    }

    try {
      const url = new URL(raw, window.location.href);
      return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? raw : '';
    } catch (error) {
      return '';
    }
  };

  const makeElement = (tag, className, text) => {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined) {
      element.textContent = text;
    }

    return element;
  };

  const setSiteText = (data) => {
    const name = asText(data.name).trim();
    const values = {
      name,
      brandMark: name ? Array.from(name)[0] : undefined,
      statusPrimary: data.statusPrimary,
      statusSecondary: data.statusSecondary,
      heroLede: data.heroLede,
      aboutLead: data.aboutLead,
      aboutText: data.aboutText,
      workIntro: data.workIntro,
      skillsIntro: data.skillsIntro,
      contactIntro: data.contactIntro,
      email: data.email,
    };

    document.querySelectorAll('[data-site]').forEach((element) => {
      const value = values[element.dataset.site];
      if (typeof value === 'string') {
        element.textContent = value;
      }
    });

    if (name) {
      document.querySelectorAll('.brand').forEach((link) => {
        link.setAttribute('aria-label', `${name}，回到首页`);
      });
    }

    if (typeof data.siteTitle === 'string' && data.siteTitle.trim()) {
      document.title = data.siteTitle.trim();
    } else if (name) {
      document.title = `${name} · 个人网站`;
    }

    const description = document.querySelector('meta[name="description"]');
    if (description && typeof data.metaDescription === 'string') {
      description.setAttribute('content', data.metaDescription);
    }

    if (typeof data.email === 'string' && data.email.trim()) {
      const emailLink = document.querySelector('[data-contact-email]');
      if (emailLink) {
        emailLink.setAttribute('href', `mailto:${data.email.trim()}`);
      }
    }

    if (typeof data.portraitImage === 'string' && data.portraitImage.trim()) {
      const portrait = document.querySelector('.portrait img');
      if (portrait) {
        portrait.setAttribute('src', data.portraitImage.trim());
      }
    }

    if (typeof data.portraitAlt === 'string') {
      const portrait = document.querySelector('.portrait img');
      if (portrait) {
        portrait.setAttribute('alt', data.portraitAlt);
      }
    }
  };

  const appendTextWithBreaks = (container, text) => {
    text.split(/\r?\n/).forEach((line, index) => {
      if (index > 0) {
        container.append(document.createElement('br'));
      }
      if (line) {
        container.append(document.createTextNode(line));
      }
    });
  };

  const appendHighlighted = (container, text, highlight, accentClass, useLast) => {
    const mark = typeof highlight === 'string' ? highlight.trim() : '';
    const index = mark ? (useLast ? text.lastIndexOf(mark) : text.indexOf(mark)) : -1;

    if (index === -1) {
      appendTextWithBreaks(container, text);
      return;
    }

    appendTextWithBreaks(container, text.slice(0, index));
    container.append(makeElement('span', accentClass, mark));
    appendTextWithBreaks(container, text.slice(index + mark.length));
  };

  const renderTitle = (selector, lines, highlight, options = {}) => {
    const container = document.querySelector(selector);
    if (!container) {
      return;
    }

    const accentClass = options.accentClass || 'serif-accent';
    const highlightLine = options.highlightLine || 0;
    const useLast = Boolean(options.useLast);
    container.replaceChildren();

    lines.forEach((rawLine, index) => {
      if (index > 0) {
        container.append(document.createElement('br'));
      }

      const line = typeof rawLine === 'string' ? rawLine.replace(/\r\n?/g, '\n') : '';
      if (index === highlightLine) {
        appendHighlighted(container, line, highlight, accentClass, useLast);
      } else {
        appendTextWithBreaks(container, line);
      }
    });
  };

  const renderHeroTagline = (tagline, highlight) => {
    const container = document.querySelector('[data-render="hero-tagline"]');
    if (!container || typeof tagline !== 'string') {
      return;
    }

    container.replaceChildren();
    appendHighlighted(container, tagline.replace(/\r\n?/g, '\n'), highlight, 'serif-accent', false);
  };

  const renderHeroFacts = (items) => {
    const container = document.querySelector('[data-render="hero-facts"]');
    if (!container) {
      return;
    }

    const nodes = items.filter(Boolean).map((item) => {
      const wrapper = document.createElement('div');
      wrapper.append(
        makeElement('dt', '', asText(item.label)),
        makeElement('dd', '', asText(item.value))
      );
      return wrapper;
    });

    container.replaceChildren(...nodes);
  };

  const renderAboutFacts = (items) => {
    const container = document.querySelector('[data-render="about-facts"]');
    if (!container) {
      return;
    }

    const nodes = items.filter(Boolean).map((item, index) => {
      const card = makeElement('article', 'fact-card');
      card.append(
        makeElement('span', 'fact-num', String(index + 1).padStart(2, '0')),
        makeElement('h3', '', asText(item.label)),
        makeElement('p', '', asText(item.value))
      );
      return card;
    });

    container.replaceChildren(...nodes);
  };

  const renderSkills = (items) => {
    const container = document.querySelector('[data-render="skills"]');
    if (!container) {
      return;
    }

    const nodes = items.filter(Boolean).map((item, index) => {
      const card = makeElement('article', 'skill-card');
      const topline = makeElement('div', 'skill-topline');
      topline.append(
        makeElement('span', 'skill-num', String(index + 1).padStart(2, '0')),
        makeElement('span', 'skill-mark', '✳')
      );
      topline.lastElementChild.setAttribute('aria-hidden', 'true');

      const tags = makeElement('ul', 'tag-list');
      tags.setAttribute('aria-label', '相关技能');
      (Array.isArray(item.tags) ? item.tags : []).filter(Boolean).forEach((tag) => {
        tags.append(makeElement('li', '', asText(tag)));
      });

      card.append(
        topline,
        makeElement('h3', '', asText(item.title)),
        makeElement('p', '', asText(item.description)),
        tags
      );
      return card;
    });

    container.replaceChildren(...nodes);
  };

  const renderProjects = (items) => {
    const container = document.querySelector('.project-grid');
    if (!container) {
      return;
    }

    const nodes = items.filter(Boolean).map((item, index) => {
      const category = asText(item.category) || 'project';
      const categoryLabel = categoryLabels[category] || '作品';
      const title = asText(item.title);
      const card = makeElement('article', 'project-card');
      card.dataset.category = category;

      const cover = makeElement('div', 'project-cover');
      const coverSource = asText(item.cover).trim();
      if (coverSource) {
        const image = document.createElement('img');
        image.setAttribute('src', coverSource);
        image.setAttribute('alt', asText(item.coverAlt) || title);
        cover.append(image);
      }
      cover.append(makeElement('span', 'project-badge', categoryLabel));

      const body = makeElement('div', 'project-body');
      const topline = makeElement('div', 'project-topline');
      topline.append(
        makeElement('span', 'project-index', String(index + 1).padStart(2, '0')),
        makeElement('span', 'project-year', asText(item.year))
      );

      const footer = makeElement('div', 'project-footer');
      const tags = makeElement('ul', 'tag-list');
      tags.setAttribute('aria-label', '作品标签');
      (Array.isArray(item.tags) ? item.tags : []).filter(Boolean).forEach((tag) => {
        tags.append(makeElement('li', '', asText(tag)));
      });
      footer.append(tags);

      const link = safeUrl(item.link);
      if (link) {
        const anchor = makeElement('a', 'project-link', `${linkLabels[category] || '查看作品'} ↗`);
        anchor.setAttribute('href', link);
        anchor.setAttribute('target', '_blank');
        anchor.setAttribute('rel', 'noopener noreferrer');
        footer.append(anchor);
      } else {
        footer.append(makeElement('span', 'project-link is-pending', '链接待补充'));
      }

      body.append(
        topline,
        makeElement('h3', 'project-title', title),
        makeElement('p', 'project-desc', asText(item.description)),
        footer
      );
      card.append(cover, body);
      return card;
    });

    container.replaceChildren(...nodes);
  };

  const renderSocials = (items) => {
    const container = document.querySelector('[data-render="socials"]');
    if (!container) {
      return;
    }

    const nodes = [];
    items.filter(Boolean).forEach((item) => {
      const url = safeUrl(item.url);
      if (!url) {
        return;
      }

      const anchor = document.createElement('a');
      anchor.setAttribute('href', url);
      anchor.setAttribute('target', '_blank');
      anchor.setAttribute('rel', 'noopener noreferrer');

      const label = asText(item.label).trim();
      const handle = asText(item.handle).trim();
      anchor.append(document.createTextNode(label + (label && handle ? ' ' : '')));

      if (handle) {
        anchor.append(makeElement('span', 'social-handle', handle), document.createTextNode(' '));
      }

      const arrow = makeElement('span', '', '↗');
      arrow.setAttribute('aria-hidden', 'true');
      anchor.append(arrow);

      const listItem = document.createElement('li');
      listItem.append(anchor);
      nodes.push(listItem);
    });

    container.replaceChildren(...nodes);
  };

  const applySiteData = (data) => {
    if (!data || typeof data !== 'object') {
      return;
    }

    setSiteText(data);

    if (typeof data.heroTagline === 'string') {
      renderHeroTagline(data.heroTagline, data.heroHighlight);
    }

    if (typeof data.aboutTitleLine1 === 'string' && typeof data.aboutTitleLine2 === 'string') {
      renderTitle(
        '[data-render="about-title"]',
        [data.aboutTitleLine1, data.aboutTitleLine2],
        data.aboutTitleHighlight,
        { highlightLine: 1 }
      );
    }

    if (typeof data.workTitle === 'string') {
      renderTitle('[data-render="work-title"]', [data.workTitle], data.workHighlight);
    }

    if (typeof data.skillsTitle === 'string') {
      renderTitle('[data-render="skills-title"]', [data.skillsTitle], data.skillsHighlight);
    }

    if (typeof data.contactTitleLine1 === 'string' && typeof data.contactTitleLine2 === 'string') {
      renderTitle(
        '[data-render="contact-title"]',
        [data.contactTitleLine1, data.contactTitleLine2],
        data.contactTitleHighlight,
        { accentClass: 'contact-em', highlightLine: 1, useLast: true }
      );
    }

    if (Array.isArray(data.heroFacts)) {
      renderHeroFacts(data.heroFacts);
    }

    if (Array.isArray(data.aboutFacts)) {
      renderAboutFacts(data.aboutFacts);
    }

    if (Array.isArray(data.skills)) {
      renderSkills(data.skills);
    }

    if (Array.isArray(data.socials)) {
      renderSocials(data.socials);
    }
  };

  const loadJson = async (url) => {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`${url} 返回 HTTP ${response.status}`);
    }
    return response.json();
  };

  const loadContent = async () => {
    const [siteResult, projectsResult] = await Promise.allSettled([
      loadJson('assets/data/site.json'),
      loadJson('assets/data/projects.json'),
    ]);

    if (siteResult.status === 'fulfilled') {
      try {
        applySiteData(siteResult.value);
      } catch (error) {
        console.warn('个人资料内容渲染失败，继续显示 HTML 中的默认内容。', error);
      }
    } else {
      console.warn('个人资料 JSON 加载失败，继续显示 HTML 中的默认内容。', siteResult.reason);
    }

    if (projectsResult.status === 'fulfilled') {
      const projects = projectsResult.value && Array.isArray(projectsResult.value.projects)
        ? projectsResult.value.projects
        : null;

      if (projects) {
        try {
          renderProjects(projects);
          applyFilter('all');
        } catch (error) {
          console.warn('作品 JSON 渲染失败，继续显示 HTML 中的默认内容。', error);
        }
      }
    } else {
      console.warn('作品 JSON 加载失败，继续显示 HTML 中的默认内容。', projectsResult.reason);
    }
  };

  loadContent();

  root.classList.add('site-ready');
})();
