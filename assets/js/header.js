(function (Drupal) {

  'use strict';

  /**
   * Elements that match the selector inside the context (the document by default).
   */
  function query(selector, context) {
    return Array.from((context || document).querySelectorAll(selector));
  }

  /**
   * Elements that match the selector inside any of the elements.
   */
  function queryWithin(elements, selector) {
    return elements.flatMap(function (element) {
      return query(selector, element);
    });
  }

  /**
   * The element with the id, as a list; empty when there is none.
   */
  function byId(id) {
    const element = id === null ? null : document.getElementById(id);
    return element ? [element] : [];
  }

  /**
   * The element that is `levels` steps up, as a list; empty when there is none.
   */
  function ancestor(element, levels) {
    let current = element;
    for (let step = 0; step < levels && current; step++) {
      current = current.parentElement;
    }
    return current ? [current] : [];
  }

  /**
   * The other children of the element's parent.
   */
  function siblings(element) {
    return Array.from(element.parentElement.children).filter(function (child) {
      return child !== element;
    });
  }

  function addClass(elements, className) {
    elements.forEach(function (element) {
      element.classList.add(className);
    });
  }

  function removeClass(elements, className) {
    elements.forEach(function (element) {
      element.classList.remove(className);
    });
  }

  function toggleClass(elements, className) {
    elements.forEach(function (element) {
      element.classList.toggle(className);
    });
  }

  /**
   * Whether any of the elements has the class.
   */
  function hasClass(elements, className) {
    return elements.some(function (element) {
      return element.classList.contains(className);
    });
  }

  function setStyle(elements, property, value) {
    elements.forEach(function (element) {
      element.style.setProperty(property, value);
    });
  }

  function setAriaExpanded(elements, expanded) {
    elements.forEach(function (element) {
      element.setAttribute('aria-expanded', String(expanded));
    });
  }

  function hideElements(elements) {
    elements.forEach(function (element) {
      element.style.display = 'none';
    });
  }

  /**
   * The display an element of this tag has without any style of ours.
   */
  function defaultDisplay(element) {
    const probe = document.createElement(element.nodeName);
    document.body.appendChild(probe);
    const display = getComputedStyle(probe).display;
    probe.remove();
    return display;
  }

  /**
   * Shows elements again; the default display when a stylesheet still hides them.
   */
  function showElements(elements) {
    elements.forEach(function (element) {
      element.style.display = '';
      if (getComputedStyle(element).display === 'none') {
        element.style.display = defaultDisplay(element);
      }
    });
  }

  /**
   * Moves the Google Translate widget of one header position to the other.
   */
  function moveGoogleTranslate(targetSelector, sourceSelector) {
    const sources = query(sourceSelector);
    query(targetSelector).forEach(function (target) {
      target.replaceWith(...sources);
    });
  }

  /**
   * Measures top-level items only: an open dropdown would inflate scrollWidth.
   */
  function menuFits(main_menu) {
    const rects = Array.from(main_menu.querySelectorAll('nav ul.row-level-1 > li'))
      .map(function (item) { return item.getBoundingClientRect(); })
      .filter(function (rect) { return rect.width > 0; });
    if (rects.length === 0) {
      return true;
    }
    const one_row = rects.every(function (rect) { return rect.top < rects[0].bottom; });
    const width = rects[rects.length - 1].right - rects[0].left;
    return one_row && width <= main_menu.offsetWidth;
  }

  /**
   * Chooses the desktop or the mobile header by whether the main menu fits.
   */
  function switchMainMenuType() {
    const headers = query('.ws-header');

    // Always measure against the desktop layout. In the mobile layout the
    // columns are forced to full width and their nav is hidden, so widths
    // read there say nothing about whether the menu fits.
    removeClass(headers, 'mobile');
    addClass(headers, 'desktop');

    const main_menu = document.querySelector('.header--bottom-middle-column');
    if (main_menu && !menuFits(main_menu)) {
      removeClass(headers, 'desktop');
      addClass(headers, 'mobile');
    }
  }

  /**
   * Measures the menu again when the admin sidebar changes the page width.
   *
   * The sidebar of core Navigation sets its offset after the first measure and
   * moves it when an editor collapses or expands it; neither fires `resize`.
   * The wait lets the sidebar's own 150 ms transition end first.
   */
  function watchViewportOffset() {
    const root = document.documentElement;
    const offset = function () {
      return getComputedStyle(root).getPropertyValue('--drupal-displace-offset-left');
    };
    let last_offset = offset();
    let timer = null;
    new MutationObserver(function () {
      if (offset() === last_offset) {
        return;
      }
      last_offset = offset();
      clearTimeout(timer);
      timer = setTimeout(switchMainMenuType, 200);
    }).observe(root, { attributes: true, attributeFilter: ['style'] });
  }

  /**
   * Opens the mobile menu.
   */
  function openMobileMenu(menu) {
    addClass(menu.header, 'open');
    addClass(menu.userMenu, 'container');
    setAriaExpanded(menu.toggles, true);
    setStyle(menu.body, 'overflow', 'hidden');
    setStyle(query('.header--bottom'), 'position', 'absolute');
    setStyle(menu.header, 'overflow-y', 'auto');
    moveGoogleTranslate('.mobile-header--top-right-column .openy-google-translate', '.header--top-right-column .openy-google-translate');
  }

  /**
   * Closes the mobile menu.
   */
  function closeMobileMenu(menu) {
    removeClass(menu.header, 'open');
    setAriaExpanded(menu.toggles, false);
    setStyle(menu.body, 'overflow', 'auto');
    removeClass(menu.submenu, 'open');
    removeClass(menu.userMenu, 'container');
    setStyle(query('.header--bottom'), 'position', 'relative');
    setStyle(menu.header, 'overflow-y', 'revert');
    showElements(query('a.highlighted'));
    moveGoogleTranslate('.header--top-right-column .openy-google-translate', '.mobile-header--top-right-column .openy-google-translate');
  }

  /**
   * Opens the 3rd level of the menu that the 2nd level link points to.
   */
  function handleSecondLevelClick(e, link, header) {
    const parentLink = link.parentElement;
    const href = link.getAttribute('href');
    if (href !== null && parentLink.classList.contains('active')) {
      window.location.href = href;
    }
    else if (parentLink.classList.contains('children')) {
      e.stopPropagation();
      e.preventDefault();
    }
    const subMenuTarget = link.getAttribute('data-submenu-target');
    const subMenus = byId(subMenuTarget);

    // Manage states of 3rd level popups.
    query('.header-nav__submenu.level-3').forEach(function (menu) {
      menu.classList.remove('open');
      if (menu.getAttribute('id') !== subMenuTarget) {
        menu.classList.remove('active');
      }
    });

    // Set active 2nd level item and remove the state from siblings.
    parentLink.classList.add('active');
    removeClass(siblings(parentLink), 'active');
    if (hasClass(header, 'mobile')) {
      toggleClass([parentLink.parentElement], 'open');
      toggleClass(ancestor(parentLink, 2), 'open');
    }
    addClass(subMenus, 'open');
    // When we enter the 3rd level, move focus to it. Tabindex is required to be focusable by js.
    subMenus.forEach(function (menu) {
      menu.setAttribute('tabindex', '-1');
      menu.focus();
    });
  }

  /**
   * Opens or closes the 2nd level of the menu in the mobile header.
   */
  function handleFirstLevelClick(e, link, header) {
    if (hasClass(header, 'mobile')) {
      if (link.parentElement.classList.contains('children')) {
        e.preventDefault();
      }

      const submenus = siblings(link).filter(function (sibling) {
        return sibling.matches('.header-nav__submenu');
      });
      if (hasClass(submenus, 'open')) {
        removeClass(submenus, 'open');
      }
      else {
        addClass(submenus, 'open');
        hideElements(query('a.highlighted'));
      }
      if (hasClass(header, 'scrolled')) {
        setStyle(query('.header--bottom'), 'position', 'fixed');
      }
      setStyle(header, 'overflow-y', 'hidden');
    }
    removeClass(queryWithin([link.parentElement], 'li.active'), 'active');
  }

  /**
   * Steps the mobile menu back one level from the back link.
   */
  function handleBackClick(back, header) {
    const levelOne = ancestor(back, 5);
    if (hasClass(levelOne, 'open')) {
      removeClass(levelOne, 'open');
      setStyle(query('.header--bottom'), 'position', 'absolute');
      if (hasClass(header, 'open')) {
        setStyle(header, 'overflow-y', 'auto');
      }
      showElements(query('a.highlighted'));
    }
    if (hasClass(levelOne, 'show')) {
      removeClass(levelOne, 'show');
    }
    const levelTwo = ancestor(back, 4);
    if (hasClass(levelTwo, 'open')) {
      removeClass(levelTwo, 'open');
    }
    if (hasClass(levelTwo, 'show')) {
      removeClass(levelTwo, 'show');
    }
  }

  /**
   * Handle open mobile menu.
   */
  Drupal.behaviors.mobile_menu_toggle = {
    attach: function (context) {
      const header = query('.ws-header', context);
      const body = query('body', context);
      const submenu = query('.header-nav__submenu', context);
      const userMenu = query('.block-system-menu-blockaccount', context);
      const toggles = query('.header-navbar-toggler', context);
      const menu = { header: header, body: body, submenu: submenu, userMenu: userMenu, toggles: toggles };

      once('mobile-menu-toggle', '.header-navbar-toggler', context).forEach(function (toggle) {
        toggle.addEventListener('click', function () {
          if (hasClass(header, 'open')) {
            closeMobileMenu(menu);
          }
          else {
            openMobileMenu(menu);
          }
        });
      });

      // A wider fallback font can make the menu look too wide, flipping the
      // header to mobile and back once the webfont loads. fonts.ready can
      // resolve before any webfont is requested, so measure again on loadingdone.
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(switchMainMenuType);
        document.fonts.addEventListener('loadingdone', switchMainMenuType);
      }
      else {
        switchMainMenuType();
      }

      once('header-viewport-offset', 'html', context).forEach(watchViewportOffset);

      let last_width = window.innerWidth;
      window.addEventListener('resize', function () {
        // Mobile browsers fire resize when the address bar shows or hides;
        // only a width change can change whether the menu fits.
        if (window.innerWidth === last_width) {
          return;
        }
        last_width = window.innerWidth;
        if (hasClass(header, 'desktop')) {
          removeClass(header, 'open');
          setAriaExpanded(toggles, false);
          setStyle(body, 'overflow', 'auto');
        }
        switchMainMenuType();
      });

      // A fix for a small mobile screen.
      header.forEach(function (element) {
        element.addEventListener('scroll', function () {
          element.classList.toggle('scrolled', element.scrollTop > 0);
        });
      });

      // Hide main menu items until page is ready.
      setStyle(queryWithin(header, 'nav'), 'visibility', 'visible');
      setStyle(queryWithin(header, '.block-ws-search-bar'), 'visibility', 'visible');
      setStyle(queryWithin(header, '.block-ws-site-logo'), 'visibility', 'visible');
    }
  };

  /**
   * Handle dropdown for the 2nd level of the menu.
   */
  Drupal.behaviors.header_dropdown_menu = {
    attach: function (context) {
      const header = query('.ws-header', context);

      query('.dropdown-submenu .menu-link-item').forEach(function (link) {
        link.addEventListener('click', function (e) {
          handleSecondLevelClick(e, link, header);
        });
      });

      query('.header-nav__links .dropdown > a', context).forEach(function (link) {
        link.addEventListener('click', function (e) {
          handleFirstLevelClick(e, link, header);
        });
      });

      query('.back', context).forEach(function (back) {
        back.addEventListener('click', function () {
          handleBackClick(back, header);
        });
      });

      window.addEventListener('resize', function () {
        if (hasClass(header, 'desktop')) {
          removeClass(query('.header-nav__submenu'), 'open');
          removeClass(query('.header-nav__submenu'), 'show');
          removeClass(query('.dropdown'), 'show');
        }
      });

      // Set top position for submenus in mobile screen.
      const bottom = document.querySelector('.header--bottom');
      if (bottom) {
        setStyle(query('.header-nav__submenu'), 'top', bottom.offsetHeight + 'px');
      }
    }
  };

})(Drupal);
