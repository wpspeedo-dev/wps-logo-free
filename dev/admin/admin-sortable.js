/**
 * Admin Sortable
 *
 * Hybrid drag-and-drop + editable numeric "Order" column for the native
 * WordPress admin post-list (edit.php) and term-list (edit-tags.php) screens.
 *
 * Both interactions use the same backend mode: "single_move" — i.e. the
 * picked item is moved to a new GLOBAL ordinal position (1..N) within its
 * scope (post type or taxonomy). Surrounding items shift by ±1 server-side.
 *
 * Reuses existing storage:
 *   - Posts: $wpdb->posts.menu_order
 *   - Terms: $wpdb->terms.term_order
 *
 * Loaded only on a list that can be sorted (Admin_Sortable::can_sort()).
 *
 * Hierarchical taxonomies are protected: drag does not change parent.
 * A child can only move among its siblings. Top-level terms can still pass
 * *through* another term's subtree (the gap after its last child is a valid
 * top-level slot). The numeric input bypasses this by design.
 */
import { toast } from '@core/ui/toast';

(function ($) {
    'use strict';

    if (typeof window.wpsLogoSortable === 'undefined') return;

    var cfg = window.wpsLogoSortable;
    var ctx = cfg.context || {};

    if (!ctx.type) return;

    var $table = $('table.wp-list-table').first();
    var $tbody = $table.find('tbody#the-list');

    if (!$tbody.length) return;

    /* ----------------------------------------------------------------
     * Hydrate row-level metadata from the Order input's data attributes.
     * Previously this read from the drag-handle span; the input now carries
     * all needed fields including the new data-wps-parent for terms.
     * ---------------------------------------------------------------- */
    function hydrateRows() {
        $tbody.find('tr').each(function () {
            var $row   = $(this);
            var $input = $row.find('.wps-logo--order-input').first();
            if (!$input.length) return;

            $row.data('wpsId',     parseInt($input.attr('data-wps-id'), 10) || 0);
            $row.data('wpsType',   $input.attr('data-wps-type') || ctx.type);
            $row.data('wpsParent', parseInt($input.attr('data-wps-parent'), 10) || 0);
            $row.data('wpsRank',   parseInt($input.attr('data-wps-current'), 10) || 0);
            $row.addClass('wps-logo--sortable-row');
        });
    }

    /* ----------------------------------------------------------------
     * Inject a compact drag-handle icon into td.check-column for every
     * sortable row, before the checkbox. This avoids a dedicated column,
     * saving horizontal space.
     * ---------------------------------------------------------------- */
    function injectDragHandles() {
        $tbody.find('tr.wps-logo--sortable-row').each(function () {
            // WP 7.1+ post lists use <td class="check-column"> (title is th[scope=row]).
            // Older WP and taxonomy term lists still use <th class="check-column">.
            // Match both with no tag prefix.
            var $checkCol = $(this).find('.check-column');
            // Guard: skip if column not found or handle already injected.
            if (!$checkCol.length || $checkCol.find('.wps-logo--drag-handle').length) return;

            var $handle = $('<span>')
                .addClass('wps-logo--drag-handle dashicons dashicons-menu')
                .attr({ 'aria-hidden': 'true', title: cfg.i18n.dragToReorder || 'Drag to reorder' });

            // Before the checkbox, on its line: the row stays one line tall.
            $checkCol.prepend($handle);
        });
    }

    hydrateRows();
    injectDragHandles();

    /* ----------------------------------------------------------------
     * Snapshot the visible row ranks BEFORE the user starts dragging so
     * we can derive the moved item's new position from its new DOM index:
     *
     *   newRank = sortedRanks[ newDomIndex ]
     *
     * Posts use every visible row (global 1..N). Hierarchical terms use
     * only siblings that share the same parent, so children are 1..N
     * inside their parent group.
     * ---------------------------------------------------------------- */
    function snapshotVisibleRanks() {
        var ranks = [];
        $tbody.find('tr.wps-logo--sortable-row').each(function () {
            var r = parseInt($(this).data('wpsRank'), 10);
            if (r > 0) ranks.push(r);
        });
        ranks.sort(function (a, b) { return a - b; });
        return ranks;
    }

    function siblingRows($row) {
        var parent = parseInt($row.data('wpsParent'), 10) || 0;
        return $tbody.find('tr.wps-logo--sortable-row').filter(function () {
            return (parseInt($(this).data('wpsParent'), 10) || 0) === parent;
        });
    }

    function snapshotSiblingRanks($row) {
        var ranks = [];
        siblingRows($row).each(function () {
            var r = parseInt($(this).data('wpsRank'), 10);
            if (r > 0) ranks.push(r);
        });
        ranks.sort(function (a, b) { return a - b; });
        return ranks;
    }

    function snapshotMoveRanks($row) {
        if (ctx.type === 'term' && ctx.hierarchical) {
            return snapshotSiblingRanks($row);
        }
        return snapshotVisibleRanks();
    }

    function moveIndex($row) {
        if (ctx.type === 'term' && ctx.hierarchical) {
            return siblingRows($row).index($row);
        }
        return $tbody.find('tr.wps-logo--sortable-row').index($row);
    }

    var visibleRanksSnapshot = snapshotVisibleRanks();

    /* ----------------------------------------------------------------
     * Sortable initialisation
     * ---------------------------------------------------------------- */
    $tbody.sortable({
        // The ENTIRE row is draggable. The handle icon in .check-column is
        // just a visual affordance.
        items: '> tr',
        // Exclude every interactive descendant so users can still click the
        // checkbox, the title, inline row-actions, the order input, etc.
        // without accidentally initiating a drag.
        cancel: 'input, textarea, select, button, a, label, .row-actions, .check-column input[type="checkbox"]',
        cursor: 'grabbing',
        axis: 'y',
        opacity: 0.85,
        placeholder: 'wps-logo--sortable-placeholder',
        forcePlaceholderSize: true,
        // 5 px movement threshold prevents accidental drags on cell clicks.
        distance: 5,
        tolerance: 'pointer',

        /**
         * Build a helper whose total width exactly matches the source
         * table's rendered width (so it can't cause a horizontal scroll)
         * and whose cells match the column widths exactly (so they line
         * up with the visible columns underneath while the row floats).
         *
         * Width source of truth: the <thead> cells. They reflect the live
         * column widths and won't change during drag because we lock them
         * in `start`.
         */
        helper: function (e, $tr) {
            var $table  = $tr.closest('table');
            var $thead  = $table.find('thead tr').first();
            var $hCells = $thead.children('th, td');

            // Measure header cell widths with sub-pixel precision.
            var widths = [];
            $hCells.each(function () {
                widths.push(this.getBoundingClientRect().width);
            });

            // Stash on the table so `start` can lock the <thead> with the
            // exact same numbers — guarantees zero pixel drift.
            $table.data('wpsColWidths', widths);

            var $helper = $tr.clone(true);
            $helper.children('th, td').each(function (i) {
                if (widths[i] == null) return;
                $(this).css({
                    width:     widths[i] + 'px',
                    minWidth:  widths[i] + 'px',
                    maxWidth:  widths[i] + 'px',
                    boxSizing: 'border-box'
                });
            });

            // Helper outer width = sum of cell widths = table width.
            var total = widths.reduce(function (s, w) { return s + w; }, 0);
            $helper.css({
                width:     total + 'px',
                maxWidth:  total + 'px',
                boxSizing: 'border-box'
            });

            return $helper;
        },

        start: function (e, ui) {
            var $table  = $tbody.closest('table');
            var widths  = $table.data('wpsColWidths') || [];
            var $hCells = $table.find('thead tr').first().children('th, td');

            // Lock <thead> column widths for the duration of the drag.
            // Locking the header — not the source row — means the column
            // layout is preserved regardless of which row is moving, and
            // no other row shrinks when the dragged row's contribution to
            // auto-layout column sizing temporarily changes.
            $hCells.each(function (i) {
                if (widths[i] == null) return;
                $(this).data('wpsOldStyle', $(this).attr('style') || '');
                $(this).css({
                    width:     widths[i] + 'px',
                    minWidth:  widths[i] + 'px',
                    boxSizing: 'border-box'
                });
            });

            ui.item.data('wpsStartParent', parseInt(ui.item.data('wpsParent'), 10) || 0);
            ui.item.data('wpsMoveRanks', snapshotMoveRanks(ui.item));
            ui.item.addClass('wps-logo--being-dragged');
            ui.placeholder.height(ui.item.outerHeight());
        },

        stop: function (e, ui) {
            var $table = $tbody.closest('table');

            // Restore each <thead> cell's inline style verbatim.
            $table.find('thead tr').first().children('th, td').each(function () {
                var $cell = $(this);
                var old   = $cell.data('wpsOldStyle');
                if (old !== undefined) {
                    if (old === '') {
                        $cell.removeAttr('style');
                    } else {
                        $cell.attr('style', old);
                    }
                    $cell.removeData('wpsOldStyle');
                }
            });
            $table.removeData('wpsColWidths');

            ui.item.removeClass('wps-logo--being-dragged');
        },
        update: function (e, ui) {

            // Hierarchical guard for taxonomy lists.
            if (ctx.type === 'term' && ctx.hierarchical) {
                var startParent = parseInt(ui.item.data('wpsStartParent'), 10) || 0;

                if (possibleParentsForSlot(ui.item).indexOf(startParent) === -1) {
                    $(this).sortable('cancel');
                    showToast(cfg.i18n.crossParent, { type: 'warning' });
                    return;
                }
            }

            var ranks = ui.item.data('wpsMoveRanks') || visibleRanksSnapshot;
            var newDomIndex = moveIndex(ui.item);

            if (newDomIndex < 0 || newDomIndex >= ranks.length) {
                return;
            }

            var newRank = ranks[newDomIndex];
            var movedId = parseInt(ui.item.data('wpsId'), 10);

            if (!movedId) return;

            performSingleMove(movedId, newRank, ui.item);
        }
    });

    /* ----------------------------------------------------------------
     * Inline numeric input wiring
     * ---------------------------------------------------------------- */
    $tbody.on('keydown', '.wps-logo--order-input', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            $(e.currentTarget).trigger('blur');
        } else if (e.key === 'Escape') {
            // Revert to the original value on escape.
            var current = parseInt($(e.currentTarget).data('wpsCurrent'), 10) || '';
            $(e.currentTarget).val(current);
            $(e.currentTarget).trigger('blur');
        }
    });

    $tbody.on('change blur', '.wps-logo--order-input', function (e) {
        var $input = $(e.currentTarget);
        var raw    = String($input.val() == null ? '' : $input.val()).trim();

        // Empty input: revert silently.
        if (raw === '') {
            $input.val(parseInt($input.data('wpsCurrent'), 10) || '');
            return;
        }

        var newRank = parseInt(raw, 10);
        var current = parseInt($input.data('wpsCurrent'), 10) || 0;
        var total   = parseInt($input.data('wpsTotal'), 10) || 0;
        var movedId = parseInt($input.data('wpsId'), 10);

        if (isNaN(newRank) || newRank < 1) {
            $input.val(current || '');
            showToast(cfg.i18n.invalidNumber, { type: 'warning' });
            return;
        }

        // Clamp to [1, total].
        if (total > 0 && newRank > total) newRank = total;
        $input.val(newRank);

        if (newRank === current) return;
        if (!movedId) return;

        var $row = $input.closest('tr');
        performSingleMove(movedId, newRank, $row);
    });

    // Prevent jQuery UI sortable from trying to drag from inside the input.
    $tbody.on('mousedown click', '.wps-logo--order-input', function (e) {
        e.stopPropagation();
    });

    /* ================================================================
     * MOVE EXECUTION
     * ================================================================ */

    var inflight = false;

    function performSingleMove(movedId, newRank, $row) {

        if (inflight) return;
        inflight = true;

        startLoadingState($row);

        var payload = {
            action:       cfg.action,
            nonce:        cfg.nonce,
            mode:         'single_move',
            type:         ctx.type,
            id:           movedId,
            new_position: newRank
        };

        if (ctx.type === 'post') payload.post_type = ctx.post_type;
        if (ctx.type === 'term') payload.taxonomy  = ctx.taxonomy;

        // When the listing is filtered by a single logo taxonomy term,
        // the save must persist to that term's meta (per-term ordering)
        // instead of global menu_order. The server validates this scope
        // against the active taxonomies before writing.
        if (ctx.term_scope && ctx.term_scope.taxonomy && ctx.term_scope.term_id) {
            payload['term_scope[taxonomy]'] = ctx.term_scope.taxonomy;
            payload['term_scope[term_id]']  = ctx.term_scope.term_id;
        }

        $.post(cfg.ajaxurl, payload)
            .done(function (response) {
                if (response && response.success) {
                    var data = response.data || {};
                    showToast(data.message || cfg.i18n.saved);
                    redirectToTargetPage(data);
                } else {
                    var msg = (response && response.data && response.data.message) || cfg.i18n.failed;
                    showToast(msg, { type: 'error' });
                    inflight = false;
                    stopLoadingState($row);
                }
            })
            .fail(function () {
                showToast(cfg.i18n.failed, { type: 'error' });
                inflight = false;
                stopLoadingState($row);
            });
    }

    /**
     * After a successful save, jump to the page that contains the moved
     * item. This is far more reliable than trying to live-patch all of
     * the visible numbers (which would also break pagination of the
     * surrounding rows).
     */
    function redirectToTargetPage(data) {

        var url      = new URL(window.location.href);
        var newPos   = parseInt(data.new_position, 10) || 0;
        var perPage  = parseInt(ctx.per_page, 10) || 20;
        var newPage  = parseInt(data.target_page, 10) || (newPos > 0 ? Math.ceil(newPos / perPage) : 1);

        // For posts edit.php uses ?paged=N. For terms edit-tags.php uses ?paged=N as well.
        if (newPage > 1) {
            url.searchParams.set('paged', String(newPage));
        } else {
            url.searchParams.delete('paged');
        }

        // Highlight the moved item once the page reloads (by object id,
        // because sibling groups can reuse the same 1..N ranks).
        url.searchParams.set('wpsHighlight', String(data.id || ''));

        window.location.href = url.toString();
    }

    /* ----------------------------------------------------------------
     * Optional highlight after redirect
     * ---------------------------------------------------------------- */
    (function maybeHighlight() {
        var url = new URL(window.location.href);
        var id = parseInt(url.searchParams.get('wpsHighlight'), 10);
        if (!id) return;

        var $rows = $tbody.find('tr.wps-logo--sortable-row');
        $rows.each(function () {
            if (parseInt($(this).data('wpsId'), 10) === id) {
                var $r = $(this);
                $r.addClass('wps-logo--row-highlight');
                setTimeout(function () { $r.removeClass('wps-logo--row-highlight'); }, 2400);
                return false;
            }
        });

        // Strip the param so a manual reload doesn't re-trigger the flash.
        url.searchParams.delete('wpsHighlight');
        if (window.history && window.history.replaceState) {
            window.history.replaceState({}, '', url.toString());
        }
    })();

    /* ================================================================
     * HIERARCHY GUARD
     *
     * The term list is a flattened pre-order tree (parent, then its
     * children, then the next sibling). Drag must not change parent, but
     * top-level siblings are NOT adjacent in the DOM — they are separated
     * by each other's children.
     *
     * The old neighbour-parent equality check treated the gap after a
     * last child (e.g. after "Project Manager", before "Data Analyst") as
     * invalid for everyone. That blocked a perfectly valid top-level move
     * such as "UI/UX Designer" above "Data Analyst".
     *
     * A drop slot is valid when the dragged term's current parent is one
     * of the parents that slot can represent:
     *   - between a term and its first child → that term (first-child slot)
     *   - between two siblings → their shared parent
     *   - after a subtree (level change / end of list) → any ancestor of
     *     the previous row (last-child of that ancestor, or next sibling
     *     of a higher ancestor, including top-level parent 0)
     * ================================================================ */

    function adjacentSortableRow($row, direction) {
        var $siblings = direction === 'prev' ? $row.prevAll('tr') : $row.nextAll('tr');
        var $found    = $();

        $siblings.each(function () {
            var $el = $(this);
            if ($el.hasClass('ui-sortable-placeholder')) return;
            if ($el.hasClass('ui-sortable-helper')) return;
            if (!$el.hasClass('wps-logo--sortable-row')) return;
            $found = $el;
            return false;
        });

        return $found;
    }

    function sortableRowMeta($row) {
        if (!$row || !$row.length) return null;
        return {
            id:     parseInt($row.data('wpsId'), 10) || 0,
            parent: parseInt($row.data('wpsParent'), 10) || 0
        };
    }

    function findSortableRowById(id) {
        var match = $();
        $tbody.find('tr.wps-logo--sortable-row').each(function () {
            if (parseInt($(this).data('wpsId'), 10) === id) {
                match = $(this);
                return false;
            }
        });
        return match;
    }

    /**
     * Parent ids a flattened-tree slot after `parentId`'s row can belong to:
     * that parent, then its parent, and so on up to 0.
     */
    function collectAncestorParents(parentId) {
        var parents = [];
        var pid     = parentId;
        var seen    = {};
        var guard   = 0;

        while (guard < 20) {
            if (seen[pid]) break;
            seen[pid] = true;
            parents.push(pid);
            if (pid === 0) break;

            var $ancestor = findSortableRowById(pid);
            if (!$ancestor.length) {
                if (parents.indexOf(0) === -1) parents.push(0);
                break;
            }

            pid = parseInt($ancestor.data('wpsParent'), 10) || 0;
            guard++;
        }

        return parents;
    }

    function possibleParentsForSlot($row) {
        var prev = sortableRowMeta(adjacentSortableRow($row, 'prev'));
        var next = sortableRowMeta(adjacentSortableRow($row, 'next'));

        if (!prev) return [0];

        // Between a term and its first child: first-child slot of prev.
        if (next && next.parent === prev.id) {
            return [prev.id];
        }

        // Between two siblings.
        if (next && next.parent === prev.parent) {
            return [prev.parent];
        }

        // Level change (last descendant of a subtree, or end of the list).
        return collectAncestorParents(prev.parent);
    }

    /* ================================================================
     * UI: loading state + toast
     * ================================================================ */

    function startLoadingState($row) {
        $tbody.addClass('wps-logo--sortable-saving');
        if ($row && $row.length) $row.addClass('wps-logo--row-saving');
    }

    function stopLoadingState($row) {
        $tbody.removeClass('wps-logo--sortable-saving');
        if ($row && $row.length) $row.removeClass('wps-logo--row-saving');
    }

    // The same message as on the plugin's own screens.
    function showToast(message, opts) {
        opts = opts || {};

        toast({
            type: opts.type || 'success',
            message: message,
            closeLabel: cfg.i18n.close
        });
    }

})(jQuery);
