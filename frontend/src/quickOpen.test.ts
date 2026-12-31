import { describe, expect, it } from 'vitest';
import type { OpenDocument } from './document';
import {
    fuzzyScore,
    rankAll,
    rankFileRows,
    rankQuickOpen,
    toPaletteItem,
    toQuickOpenFile,
    toQuickOpenFiles,
    toRecentItems,
    toTabItems,
    type QuickOpenFile,
} from './quickOpen';

function file(name: string, detail = 'src'): QuickOpenFile {
    return { path: `/${detail}/${name}`, name, detail };
}

describe('toQuickOpenFiles', () => {
    it('labels a file with its root and parent folders', () => {
        expect(toQuickOpenFiles(['/repo/frontend/src/App.svelte'], ['/repo'])).toEqual([
            { path: '/repo/frontend/src/App.svelte', name: 'App.svelte', detail: 'repo/frontend/src' },
        ]);
    });

    it('tolerates a trailing separator on the root', () => {
        const [entry] = toQuickOpenFiles(['/repo/notes.txt'], ['/repo/']);

        expect(entry?.detail).toBe('repo');
    });

    it('uses the innermost root when roots overlap', () => {
        const entry = toQuickOpenFile('/repo/frontend/src/App.svelte', [
            '/repo',
            '/repo/frontend',
        ]);

        expect(entry.detail).toBe('frontend/src');
    });

    it('falls back to the absolute parent when no root contains the path', () => {
        const entry = toQuickOpenFile('/elsewhere/notes.txt', ['/repo']);

        expect(entry).toEqual({ path: '/elsewhere/notes.txt', name: 'notes.txt', detail: '/elsewhere' });
    });
});

describe('fuzzyScore', () => {
    it('matches an in-order subsequence', () => {
        expect(fuzzyScore('apsv', 'App.svelte')).toBeDefined();
    });

    it('ignores case', () => {
        expect(fuzzyScore('APPS', 'App.svelte')).toBeDefined();
    });

    it('rejects out-of-order or missing characters', () => {
        expect(fuzzyScore('svap', 'App.svelte')).toBeUndefined();
        expect(fuzzyScore('zzz', 'App.svelte')).toBeUndefined();
    });

    it('rewards matches at a word boundary', () => {
        const start = fuzzyScore('app', 'app.ts');
        const inside = fuzzyScore('app', 'xapp.ts');

        expect(start).toBeDefined();
        expect(inside).toBeDefined();
        expect(start ?? 0).toBeGreaterThan(inside ?? 0);
    });
});

describe('rankQuickOpen', () => {
    it('returns the first files for an empty query', () => {
        const files = [file('a.ts'), file('b.ts'), file('c.ts')];

        expect(rankQuickOpen('', files, 2)).toEqual(files.slice(0, 2));
    });

    it('matches by file name', () => {
        const files = [file('App.svelte', 'frontend'), file('main.go', 'cmd')];

        expect(rankQuickOpen('appsv', files)[0]?.name).toBe('App.svelte');
    });

    it('matches by path', () => {
        const files = [file('App.svelte', 'frontend/src'), file('app.ts', 'backend')];

        expect(rankQuickOpen('frontend/src/app', files)[0]?.name).toBe('App.svelte');
    });

    it('prefers a name match over a folder match', () => {
        const files = [file('notes.txt', 'app'), file('app.ts', 'docs')];

        expect(rankQuickOpen('app', files)[0]?.name).toBe('app.ts');
    });

    it('ranks an exact name above a longer prefix', () => {
        const files = [file('app.tsx', 'a'), file('app.ts', 'z')];

        expect(rankQuickOpen('app.ts', files)[0]?.name).toBe('app.ts');
    });

    it('respects the limit', () => {
        const files = ['a.ts', 'b.ts', 'c.ts'].map((name) => file(name));

        expect(rankQuickOpen('ts', files, 2)).toHaveLength(2);
    });

    it('excludes files that do not match', () => {
        expect(rankQuickOpen('zzz', [file('app.ts')])).toEqual([]);
    });
});

describe('toPaletteItem', () => {
    it('uses the path as the id the palette hands back', () => {
        expect(toPaletteItem(file('app.ts', 'src'))).toEqual({
            id: '/src/app.ts',
            name: 'app.ts',
            detail: 'src',
        });
    });
});

describe('rankFileRows', () => {
    it('ranks and maps in one step', () => {
        const files = [file('main.go', 'cmd'), file('App.svelte', 'frontend')];

        expect(rankFileRows('appsv', files)).toEqual([
            { id: '/frontend/App.svelte', name: 'App.svelte', detail: 'frontend' },
        ]);
    });

    it('returns no rows when nothing matches', () => {
        expect(rankFileRows('zzz', [file('app.ts')])).toEqual([]);
    });
});

describe('toRecentItems', () => {
    it('labels a path the same way Quick Open does', () => {
        expect(toRecentItems(['/repo/src/app.ts'], ['/repo'])).toEqual([
            toPaletteItem(toQuickOpenFile('/repo/src/app.ts', ['/repo'])),
        ]);
    });

    it('keeps the opened spelling as the id', () => {
        const path = '/repo/link/../src/app.ts';

        expect(toRecentItems([path], ['/repo'])[0]?.id).toBe(path);
    });
});

describe('toTabItems', () => {
    const tab = (fields: Partial<OpenDocument>): OpenDocument => ({
        id: '',
        path: '',
        realPath: '',
        name: '',
        kind: 'text',
        content: '',
        src: '',
        modified: 0,
        dirty: false,
        bom: false,
        eol: 'lf',
        invalidUTF8: false,
        deleted: false,
        ...fields,
    });

    it('keeps the strip order and hands back tab ids', () => {
        const items = toTabItems(
            [
                tab({ id: 'b', path: '/repo/src/b.ts', name: 'b.ts' }),
                tab({ id: 'a', path: '/repo/a.ts', name: 'a.ts' }),
            ],
            ['/repo'],
        );

        expect(items).toEqual([
            { id: 'b', name: 'b.ts', detail: 'repo/src' },
            { id: 'a', name: 'a.ts', detail: 'repo' },
        ]);
    });

    it('labels a diff tab by its source and leaves an unsaved buffer bare', () => {
        const items = toTabItems(
            [
                tab({ id: 'diff', kind: 'diff', name: 'a.ts (Diff)', sourcePath: '/repo/src/a.ts' }),
                tab({ id: 'untitled:Untitled-1', name: 'Untitled-1' }),
            ],
            ['/repo'],
        );

        expect(items.map((item) => item.detail)).toEqual(['repo/src', '']);
    });
});

describe('rankAll', () => {
    it('shows the whole list for an empty query', () => {
        const items = [
            { id: 'a', name: 'Alpha', detail: '' },
            { id: 'b', name: 'Beta', detail: '' },
        ];

        expect(rankAll('', items)).toEqual(items);
    });

    it('never truncates a fixed list', () => {
        const items = Array.from({ length: 120 }, (_, index) => ({
            id: `${index}`,
            name: `Command ${index}`,
            detail: '',
        }));

        expect(rankAll('command', items)).toHaveLength(120);
    });
});
