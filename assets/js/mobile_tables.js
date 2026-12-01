(function (Drupal) {

  const TABLE_SELECTOR = '.body.field-item table:not(.tablesaw), .field-body table:not(.tablesaw)';
  const WRAPPER_SELECTOR = '.body.field-item .wrapper-table, .field-body .wrapper-table';

  /**
   * Wraps one table in the table controls.
   */
  function wrapTable(table) {
    table.outerHTML = '<div class="wrapper-table">' +
      '<div class="control-table">' +
      '<div class="prevButton"><span></span></div>' +
      '<div class="body-control"></div>' +
      '<div class="nextButton"><span></span></div>' +
      '</div>' +
      '<div class="table-content">' + table.outerHTML + '</div>' +
      '</div>';
  }

  /**
   * Scrolls the table to the given left offset.
   */
  function scrollTableTo(tableContent, left) {
    // The browser sets the duration of the smooth scroll.
    tableContent.scrollTo({ left: left, behavior: 'smooth' });
  }

  /**
   * Scrolls to the first column that is not fully left of the visible area.
   */
  function scrollToNextColumn(tableContent, columns) {
    let scroll = 0;
    columns.some(function (column) {
      scroll += column.offsetWidth;
      if (scroll > tableContent.scrollLeft) {
        scrollTableTo(tableContent, scroll);
        return true;
      }
      return false;
    });
  }

  /**
   * Scrolls to the column before the one at the left edge.
   */
  function scrollToPrevColumn(tableContent, columns) {
    let scroll = 0;
    columns.some(function (column) {
      if (scroll + column.offsetWidth >= tableContent.scrollLeft) {
        scrollTableTo(tableContent, scroll);
        return true;
      }
      scroll += column.offsetWidth;
      return false;
    });
  }

  /**
   * Shows or hides the controls and the previous and next buttons.
   */
  function initButton(table, tableContent, prevButton, nextButton, control) {

    if (tableContent.offsetWidth === table.offsetWidth) {
      control.classList.add('d-none');
    }
    else {
      control.classList.remove('d-none');
    }

    if (tableContent.scrollLeft === 0) {
      prevButton.classList.add('disabled');
    }
    else {
      prevButton.classList.remove('disabled');
    }

    if (tableContent.offsetWidth + tableContent.scrollLeft === table.offsetWidth) {
      nextButton.classList.add('disabled');
    }
    else {
      nextButton.classList.remove('disabled');
    }
  }

  /**
   * Connects the controls of one wrapped table.
   */
  function bindControls(wrapperTable) {
    const prevButton = wrapperTable.querySelector('.prevButton');
    const nextButton = wrapperTable.querySelector('.nextButton');
    const tableContent = wrapperTable.querySelector('.table-content');
    const table = wrapperTable.querySelector('table');
    const control = wrapperTable.querySelector('.control-table');
    const columns = [...tableContent.querySelectorAll('tr:nth-child(1) > td')];
    const refresh = function () {
      initButton(table, tableContent, prevButton, nextButton, control);
    };

    refresh();
    tableContent.addEventListener('scroll', refresh);
    window.addEventListener('resize', refresh);
    nextButton.addEventListener('click', function () {
      scrollToNextColumn(tableContent, columns);
    });
    prevButton.addEventListener('click', function () {
      scrollToPrevColumn(tableContent, columns);
    });
  }

  Drupal.behaviors.mobile_tables = {
    attach: function (context, settings) {
      once('initControlTable', TABLE_SELECTOR).forEach(wrapTable);
      once('controlTable', WRAPPER_SELECTOR).forEach(bindControls);
    }
  };

})(Drupal);
