<script lang="ts">
    import type { OpenDocument } from './document';
    import { fileIcon } from './fileIcons';
    import { pinnedTabLabels, tabNameDetails } from './tabs';

    interface Props {
        tabs: OpenDocument[];
        activeId: string;
        // The Find in Files results view is a tab too, but it has no document
        // behind it, so it is rendered from these props instead of the list.
        searchOpen?: boolean;
        searchActive?: boolean;
        onSelect: (id: string) => void;
        onClose: (id: string) => void;
        // onTogglePin pins or unpins a tab. A pinned tab shows a pin in place
        // of the close button; clicking it unpins the tab.
        onTogglePin: (id: string) => void;
        // onContextMenu opens the tab's row menu; the tab carries the document
        // so the menu can act on the file under the pointer.
        onContextMenu?: (event: MouseEvent, tab: OpenDocument) => void;
        // onReorder drops the dragged tab before or after the target tab.
        onReorder: (id: string, targetId: string, placeAfter: boolean) => void;
        onSelectSearch?: () => void;
        onCloseSearch?: () => void;
        // showIcons draws the file-type glyph next to each label.
        showIcons?: boolean;
        iconStyle?: 'colorful' | 'monochrome';
    }

    let {
        tabs,
        activeId,
        searchOpen = false,
        searchActive = false,
        onSelect,
        onClose,
        onTogglePin,
        onContextMenu,
        onReorder,
        onSelectSearch,
        onCloseSearch,
        showIcons = true,
        iconStyle = 'colorful',
    }: Props = $props();

    // Two tabs can hold files with the same name, so each label carries the
    // folder detail that tells it apart from its namesakes.
    const details = $derived(tabNameDetails(tabs));

    function label(tab: OpenDocument): string {
        if (tab.kind === 'diff') {
            return tab.sourcePath ?? tab.name;
        }
        return tab.path !== '' ? tab.path : `${tab.name} (unsaved)`;
    }

    // A pinned tab shows a short label; the full name stays in the tooltip and
    // the accessible label.
    const pinnedLabels = $derived(pinnedTabLabels(tabs));

    // The strip scrolls once its tabs outgrow it, so the active tab is brought
    // back into view whenever it changes. A document tab stays marked active
    // behind the search results, which are always the last tab.
    let strip = $state<HTMLElement | null>(null);
    $effect(() => {
        void activeId;
        void searchActive;
        strip
            ?.querySelector(searchActive ? '.tab:last-child' : '.tab--active')
            ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });

    // hiddenBefore and hiddenAfter say which edges have tabs scrolled out of
    // sight; the strip fades there, since its scrollbar is hidden.
    let hiddenBefore = $state(false);
    let hiddenAfter = $state(false);

    function measureOverflow(): void {
        if (strip === null) {
            return;
        }
        hiddenBefore = strip.scrollLeft > 0;
        hiddenAfter = strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1;
    }

    // Tabs opening, closing or renaming and the icons toggling change the
    // strip's content width, and a window or sidebar resize changes the room
    // it has.
    $effect(() => {
        void tabs;
        void searchOpen;
        void showIcons;
        measureOverflow();
    });
    $effect(() => {
        if (strip === null) {
            return;
        }
        const observer = new ResizeObserver(measureOverflow);
        observer.observe(strip);
        return () => observer.disconnect();
    });

    // A mouse wheel only scrolls vertically, so the strip turns that into its
    // own horizontal scroll.
    function scrollStrip(event: WheelEvent): void {
        if (strip !== null && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
            strip.scrollLeft += event.deltaY;
        }
    }

    // draggedId is the tab being dragged; dropTarget is the tab whose left or
    // right edge shows the insertion line. Both clear on dragend, so an aborted
    // drag cannot leave a stale indicator behind.
    let draggedId = $state<string | null>(null);
    let dropTarget = $state<{ id: string; after: boolean } | null>(null);

    // dropAfter reads which half of the tab the pointer is over, so a drop lands
    // on the side the insertion line promised.
    function dropAfter(event: DragEvent): boolean {
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        return event.clientX > rect.left + rect.width / 2;
    }

    function startDrag(event: DragEvent, id: string): void {
        draggedId = id;
        if (event.dataTransfer !== null) {
            event.dataTransfer.effectAllowed = 'move';
            // WebKit refuses to start a drag without payload data.
            event.dataTransfer.setData('text/plain', id);
        }
    }

    function dragOver(event: DragEvent, id: string): void {
        if (draggedId === null) {
            return;
        }
        event.preventDefault();
        if (event.dataTransfer !== null) {
            event.dataTransfer.dropEffect = 'move';
        }
        dropTarget = draggedId === id ? null : { id, after: dropAfter(event) };
    }

    function dropOn(event: DragEvent, id: string): void {
        event.preventDefault();
        event.stopPropagation();
        const dragged = draggedId;
        draggedId = null;
        dropTarget = null;
        if (dragged !== null && dragged !== id) {
            onReorder(dragged, id, dropAfter(event));
        }
    }

    // The strip's empty space and the Search Results tab both mean "after the
    // last document tab", so a tab can be dragged to the far end.
    function dragOverEnd(event: DragEvent): void {
        const last = tabs[tabs.length - 1];
        if (draggedId === null || last === undefined || draggedId === last.id) {
            return;
        }
        event.preventDefault();
        if (event.dataTransfer !== null) {
            event.dataTransfer.dropEffect = 'move';
        }
        dropTarget = { id: last.id, after: true };
    }

    // The strip's empty space only accepts the drop; the indicator stays on the
    // last tab, where dragOverEnd put it. Events from a tab bubble here too, so
    // only a hit on the strip itself moves the indicator.
    function dragOverStrip(event: DragEvent): void {
        if (draggedId === null) {
            return;
        }
        event.preventDefault();
        if (event.target === event.currentTarget) {
            dragOverEnd(event);
        }
    }

    function dropAtEnd(event: DragEvent): void {
        const last = tabs[tabs.length - 1];
        const dragged = draggedId;
        draggedId = null;
        dropTarget = null;
        if (dragged === null || last === undefined || dragged === last.id) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        onReorder(dragged, last.id, true);
    }

    function endDrag(): void {
        draggedId = null;
        dropTarget = null;
    }

    // dragleave fires when the pointer crosses into a child too; only an exit
    // from the whole strip drops the indicator.
    function leaveStrip(event: DragEvent): void {
        const next = event.relatedTarget as Node | null;
        if (next === null || !(event.currentTarget as HTMLElement).contains(next)) {
            dropTarget = null;
        }
    }
</script>

{#if tabs.length > 0 || searchOpen}
    <div
        class="tabs"
        class:tabs--hidden-before={hiddenBefore}
        class:tabs--hidden-after={hiddenAfter}
        bind:this={strip}
        onscroll={measureOverflow}
        onwheel={scrollStrip}
        role="tablist"
        tabindex="-1"
        aria-label="Open files"
        ondragleave={leaveStrip}
        ondragover={dragOverStrip}
        ondrop={dropAtEnd}
    >
        {#each tabs as tab (tab.id)}
            {@const icon = fileIcon(tab.name)}
            {@const detail = details.get(tab.id) ?? ''}
            <div
                class="tab"
                role="presentation"
                class:tab--active={tab.id === activeId}
                class:tab--pinned={tab.pinned}
                class:tab--deleted={tab.deleted}
                class:tab--dragging={draggedId === tab.id}
                class:tab--drop-before={dropTarget?.id === tab.id && !dropTarget.after}
                class:tab--drop-after={dropTarget?.id === tab.id && dropTarget.after}
                draggable="true"
                ondragstart={(event) => startDrag(event, tab.id)}
                ondragover={(event) => dragOver(event, tab.id)}
                ondrop={(event) => dropOn(event, tab.id)}
                ondragend={endDrag}
                oncontextmenu={(event) => onContextMenu?.(event, tab)}
            >
                {#if showIcons}
                    <span
                        class="tab__icon"
                        aria-hidden="true"
                        style:color={iconStyle === 'monochrome' ? 'var(--fg-muted)' : icon.color}
                        style:font-family={icon.family}
                        style:font-size={`${icon.size}px`}
                        style:left={`${icon.left}px`}
                    >{icon.glyph}</span>
                {/if}
                <button
                    class="tab__label"
                    role="tab"
                    aria-selected={tab.id === activeId}
                    aria-label={tab.pinned ? tab.name : undefined}
                    title={tab.deleted ? `${label(tab)} (deleted)` : label(tab)}
                    onclick={() => onSelect(tab.id)}
                ><span class="tab__name">{tab.pinned ? (pinnedLabels.get(tab.id) ?? tab.name) : tab.name}</span>{#if detail !== '' && !tab.pinned}<span class="tab__detail" style:min-width={`${Math.min(detail.length, 3)}ch`}>{detail}</span>{/if}</button>
                {#if tab.deleted}
                    <span
                        class="tab__dot tab__dot--deleted"
                        role="img"
                        aria-label="Deleted from disk"
                        title="Deleted from disk"
                    ></span>
                {:else if tab.dirty}
                    <span class="tab__dot" role="img" aria-label="Unsaved changes" title="Unsaved changes"></span>
                {/if}
                {#if tab.pinned}
                    <button
                        class="tab__close tab__pin"
                        aria-label={`Unpin ${tab.name}`}
                        title={`Unpin ${tab.name}`}
                        onclick={() => onTogglePin(tab.id)}
                    >
                        <svg aria-hidden="true" height="12" viewBox="0 0 16 16" width="12">
                            <path
                                d="M10.1 1.3a1 1 0 0 1 1.4 0l3.2 3.2a1 1 0 0 1 0 1.4l-1.2 1.2-1.7-.4-2.5 2.5.3 1.8-1.4 1.4-2.6-2.6-3.9 3.9-1-1 3.9-3.9-2.6-2.6L3.4 4.8l1.8.3 2.5-2.5-.4-1.7 1.2-1.2Z"
                                fill="currentColor"
                            />
                        </svg>
                    </button>
                {:else}
                    <button
                        class="tab__close"
                        aria-label={`Close ${tab.name}`}
                        title={`Close ${tab.name}`}
                        onclick={() => onClose(tab.id)}
                    >
                        <svg aria-hidden="true" height="10" viewBox="0 0 10 10" width="10">
                            <path d="M1.5 1.5 L8.5 8.5 M8.5 1.5 L1.5 8.5" fill="none" stroke="currentColor" stroke-width="1.4" />
                        </svg>
                    </button>
                {/if}
            </div>
        {/each}
        {#if searchOpen}
            <div
                class="tab"
                role="presentation"
                class:tab--active={searchActive}
                ondragover={dragOverEnd}
                ondrop={dropAtEnd}
            >
                <button
                    class="tab__label"
                    role="tab"
                    aria-selected={searchActive}
                    title="Find in Files"
                    onclick={onSelectSearch}
                >Search Results</button>
                <button
                    class="tab__close"
                    aria-label="Close Search Results"
                    title="Close Search Results"
                    onclick={onCloseSearch}
                >
                    <svg aria-hidden="true" height="10" viewBox="0 0 10 10" width="10">
                        <path d="M1.5 1.5 L8.5 8.5 M8.5 1.5 L1.5 8.5" fill="none" stroke="currentColor" stroke-width="1.4" />
                    </svg>
                </button>
            </div>
        {/if}
    </div>
{/if}

<style>
    .tabs {
        display: flex;
        flex: 0 0 auto;
        height: 32px;
        background: var(--bg-raised);
        border-bottom: 1px solid var(--border);
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
        /* Keeps a tab scrolled into view clear of the edge fade. */
        scroll-padding-inline: 28px;
        -webkit-user-select: none;
        user-select: none;
    }

    .tabs::-webkit-scrollbar {
        display: none;
    }

    .tabs--hidden-before,
    .tabs--hidden-after {
        mask-image: linear-gradient(
            to right,
            transparent,
            #000 var(--fade-before, 0px),
            #000 calc(100% - var(--fade-after, 0px)),
            transparent
        );
    }

    .tabs--hidden-before {
        --fade-before: 28px;
    }

    .tabs--hidden-after {
        --fade-after: 28px;
    }

    .tab {
        display: flex;
        align-items: stretch;
        /* A tab is as wide as its label, up to the cap; the strip scrolls
           instead of squeezing the labels away. */
        flex: 0 0 auto;
        max-width: 220px;
        border-right: 1px solid var(--border);
        color: var(--fg-muted);
        background: var(--bg-raised);
    }

    .tab:hover {
        background: var(--bg-hover);
    }

    /* A pinned tab is as wide as its compact label needs, and the group ends
       with a line that sets it apart from the unpinned tabs after it. */
    .tab--pinned {
        max-width: none;
    }

    /* The last pinned tab's own separator is the divider, tinted so it reads as
       a group boundary without doubling the line. */
    .tab--pinned:has(+ .tab:not(.tab--pinned)) {
        border-right-color: color-mix(in srgb, var(--fg-muted) 45%, var(--border));
    }

    .tab--pinned .tab__label {
        padding: 0 4px 0 8px;
    }

    .tab--pinned .tab__icon {
        margin-left: 6px;
    }

    /* The pin replaces the close button, so it stays visible and leaves the
       dirty dot where the close button used to hide it. */
    .tab__close.tab__pin {
        opacity: 1;
    }

    .tab.tab--pinned:hover .tab__dot {
        display: flex;
    }

    .tab--active {
        color: var(--fg);
        background: var(--editor-bg);
        box-shadow: inset 0 1px 0 var(--fg-muted);
    }

    .tab--active:hover {
        background: var(--editor-bg);
    }

    .tab--deleted .tab__label {
        text-decoration: line-through;
    }

    .tab--dragging {
        opacity: 0.5;
    }

    /* The insertion line sits on the edge the tab will be dropped against, so
       active tabs lose their top line only while a drag hovers them. */
    .tab--drop-before {
        box-shadow: inset 2px 0 0 var(--fg);
    }

    .tab--drop-after {
        box-shadow: inset -2px 0 0 var(--fg);
    }

    .tab__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        align-self: center;
        width: 16px;
        height: 16px;
        margin-left: 8px;
        position: relative;
        line-height: 1;
        -webkit-font-smoothing: antialiased;
    }

    .tab__icon + .tab__label {
        padding-left: 4px;
    }

    .tab__label {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 1 1 auto;
        min-width: 0;
        padding: 0 8px 0 12px;
        border: none;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        overflow: hidden;
        white-space: nowrap;
        cursor: pointer;
    }

    .tab__name {
        flex: 0 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    /* The folder hint gives up its width first, so the file name keeps its
       space, but it stops at the inline minimum so namesakes never look alike;
       the tooltip still carries the whole path. It inherits the tab's colour
       and fades, so it stays dimmer than the name in both states. */
    .tab__detail {
        flex: 0 1000 auto;
        overflow: hidden;
        text-overflow: ellipsis;
        color: inherit;
        opacity: 0.6;
        font-size: 0.92em;
    }

    .tab__label:focus-visible,
    .tab__close:focus-visible {
        outline: 1px solid var(--fg-muted);
        outline-offset: -2px;
    }

    /* A modified buffer shows a dot where the close button will appear, so a
       tab keeps one width whether it can be closed or only saved. */
    .tab__dot {
        flex: 0 0 auto;
        align-self: center;
        width: 7px;
        height: 7px;
        margin-right: 8px;
        border-radius: 50%;
        background: currentColor;
    }

    /* A file removed behind the editor keeps the buffer, so the marker turns
       the deleted colour instead of the muted unsaved one. */
    .tab__dot--deleted {
        background: var(--git-deleted);
    }

    .tab:hover .tab__dot {
        display: none;
    }

    .tab__close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        align-self: center;
        position: relative;
        width: 26px;
        height: 26px;
        margin-right: 4px;
        padding: 0;
        border: none;
        border-radius: 4px;
        background: none;
        color: inherit;
        cursor: pointer;
        opacity: 0;
    }

    /* The hit target stays 26px; only an 18px chip is painted behind the glyph. */
    .tab__close::before {
        content: '';
        position: absolute;
        inset: 4px;
        border-radius: 4px;
        background: none;
    }

    .tab__close > svg {
        position: relative;
    }

    .tab:hover .tab__close,
    .tab__close:focus-visible {
        opacity: 1;
    }

    .tab__close:hover {
        color: var(--fg);
    }

    .tab__close:hover::before {
        background: var(--bg-selected);
    }
</style>
