(function (Drupal) {

  'use strict';

  /**
   * Whether any of the elements has the class.
   */
  function anyHasClass(elements, className) {
    return elements.some(function (element) {
      return element.classList.contains(className);
    });
  }

  /**
   * Shows the CTA block again; a block when a stylesheet still hides it.
   */
  function showCtaBlock(block) {
    block.style.display = '';
    if (getComputedStyle(block).display === 'none') {
      block.style.display = 'block';
    }
  }

  /**
   * Hides every CTA block of the menu.
   */
  function hideAllCtaBlocks() {
    document.querySelectorAll('.ws-menu-cta-block').forEach(function (block) {
      block.style.display = 'none';
    });
  }

  /**
   * Handle a displaying the CTA block in dropdown for the 2nd level of the menu.
   */
  Drupal.behaviors.cta_block_in_dropdown_menu = {
    attach: function (context) {
      const headers = Array.from(context.querySelectorAll('.ws-header'));

      document.querySelectorAll('.dropdown-submenu .menu-link-item').forEach(function (link) {
        link.addEventListener('click', function (e) {
          if (link.parentElement.classList.contains('children')) {
            e.stopPropagation();
            e.preventDefault();
          }
          const container = link.parentElement.parentElement.parentElement.parentElement;
          container.querySelectorAll('.ws-menu-cta-block').forEach(function (block) {
            block.style.display = 'none';
          });
        });
      });

      context.querySelectorAll('.header-nav__links .dropdown > a').forEach(function (link) {
        link.addEventListener('click', function () {
          const dropdown = link.parentElement;
          if (anyHasClass(headers, 'desktop')) {
            dropdown.querySelectorAll('.level-3').forEach(function (submenu) {
              submenu.classList.remove('open');
            });
            dropdown.querySelectorAll('.ws-menu-cta-block').forEach(showCtaBlock);
          }
        });
      });

      // Hide the menu CTA block after resizing.
      window.addEventListener('resize', function () {
        if (anyHasClass(Array.from(context.querySelectorAll('.ws-header')), 'mobile')) {
          hideAllCtaBlocks();
        }
      });
    }
  };
})(Drupal);
