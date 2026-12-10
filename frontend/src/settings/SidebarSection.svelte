<script lang="ts">
    import SettingRow from './SettingRow.svelte';

    interface Props {
        autoReveal: boolean;
        onAutoReveal: (autoReveal: boolean) => void;
    }

    let { autoReveal, onAutoReveal }: Props = $props();

    // SIDEBAR_DEFAULTS mirrors Default in internal/config/settings.go.
    const SIDEBAR_DEFAULTS = { autoReveal: true } as const;
</script>

<section class="settings__section">
    <h3>Sidebar</h3>
    <SettingRow
        name="Reveal the active file"
        description="Expand the tree to the focused tab."
        modified={autoReveal !== SIDEBAR_DEFAULTS.autoReveal}
        onReset={() => onAutoReveal(SIDEBAR_DEFAULTS.autoReveal)}
    >
        {#snippet control()}
            <input
                class="settings__switch"
                type="checkbox"
                role="switch"
                checked={autoReveal}
                onchange={(event) => onAutoReveal(event.currentTarget.checked)}
            />
        {/snippet}
    </SettingRow>
</section>
