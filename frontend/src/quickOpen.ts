import { ListFiles } from '../bindings/kaze/internal/app/app';
import { onWindowEvent } from './windowstate';
import type { OpenDocument } from './document';
import type { PaletteItem } from './palette';
import { folderName, isWithin } from './sidebar';

// QuickOpenFile is one row in the palette: the file's absolute path, its name
// and the dimmed location shown beside it.
export interface QuickOpenFile {
    path: string;
    name: string;
    detail: string;
}

// QUICK_OPEN_LIMIT caps the rendered list. Typing narrows it long before a
// virtualized list would be necessary.
export const QUICK_OPEN_LIMIT = 50;

// FileList mirrors the backend's Quick Open read: the files it found and
// whether the walk stopped at the cap.
export interface FileList {
    files: string[];
    truncated: boolean;
}

// listFiles asks Go for every regular file under one window's sidebar roots.
export async function listFiles(window: string): Promise<FileList> {
    const list = await ListFiles(window);
    return { files: list?.files ?? [], truncated: list?.truncated ?? false };
}

// listenForQuickOpen runs handler when the File menu asks for the palette.
// Returns an unsubscribe function.
export function listenForQuickOpen(handler: () => void): () => void {
    return onWindowEvent('app:quick-open', () => handler());
}

// toQuickOpenFiles turns absolute paths into palette rows. The detail keeps the
// root's name, so files with the same name in different roots stay distinct.
export function toQuickOpenFiles(
    paths: readonly string[],
    roots: readonly string[],
): QuickOpenFile[] {
    return paths.map((path) => toQuickOpenFile(path, roots));
}

export function toQuickOpenFile(path: string, roots: readonly string[]): QuickOpenFile {
    const normalizedPath = stripTrailingSeparators(path);
    const name = normalizedPath.slice(normalizedPath.lastIndexOf('/') + 1);
    const root = innermostRoot(path, roots);
    if (root === '') {
        return { path, name, detail: parentOf(path) };
    }

    const relative = path.slice(root.length).replace(/^\/+/, '');
    const parent = parentOf(relative);
    const label = folderName(root);
    return { path, name, detail: parent === '' ? label : `${label}/${parent}` };
}

// fuzzyScore ranks text against query as an in-order subsequence. Boundary and
// consecutive matches win, long candidates lose, and undefined means no match.
export function fuzzyScore(query: string, text: string): number | undefined {
    if (query === '') {
        return 0;
    }
    if (text === '') {
        return undefined;
    }

    const first = query[0].toLowerCase();
    let best: number | undefined;
    // Starting from every possible first match avoids locking onto an early,
    // poorly aligned occurrence when a word boundary appears later.
    for (let index = 0; index < text.length; index++) {
        if (text[index].toLowerCase() !== first) {
            continue;
        }
        const score = greedyScore(query, text, index);
        if (score !== undefined && (best === undefined || score > best)) {
            best = score;
        }
    }
    return best;
}

function greedyScore(query: string, text: string, start: number): number | undefined {
    let score = 0;
    let previous = -1;
    let queryIndex = 0;

    for (let index = start; index < text.length && queryIndex < query.length; index++) {
        const actual = text[index];
        const expected = query[queryIndex];
        if (actual.toLowerCase() !== expected.toLowerCase()) {
            continue;
        }
        if (previous >= 0) {
            score -= (index - previous - 1) * 0.5;
        }
        if (index === previous + 1) {
            score += 6;
        }
        if (isBoundary(text, index)) {
            score += 8;
        }
        if (actual === expected) {
            score += 1;
        }
        previous = index;
        queryIndex++;
    }

    if (queryIndex < query.length) {
        return undefined;
    }
    // A short candidate is more likely the intended file than a long path that
    // happens to contain the same letters.
    return score - text.length * 0.05;
}

function isBoundary(text: string, index: number): boolean {
    if (index === 0) {
        return true;
    }
    const previous = text[index - 1];
    if (/[/\\_.\- ]/.test(previous)) {
        return true;
    }
    const current = text[index];
    return current !== current.toLowerCase() && previous === previous.toLowerCase();
}

// Rankable is one row shared by the palettes: a name and the dimmed detail
// shown beside it.
export interface Rankable {
    name: string;
    detail: string;
}

// rankCandidates matches query against each row's name and its detail/name
// path. Names rank above details, exact names above prefixes, and prefixes
// above loose matches. Both palettes share this so they order matches the same
// way.
export function rankCandidates<T extends Rankable>(
    query: string,
    candidates: readonly T[],
    limit: number = QUICK_OPEN_LIMIT,
): T[] {
    const needle = query.trim();
    if (needle === '') {
        return candidates.slice(0, limit);
    }

    const lowerNeedle = needle.toLowerCase();
    const matches: Array<{ candidate: T; score: number }> = [];

    for (const candidate of candidates) {
        const nameScore = fuzzyScore(needle, candidate.name);
        const pathScore = fuzzyScore(needle, `${candidate.detail}/${candidate.name}`);
        if (nameScore === undefined && pathScore === undefined) {
            continue;
        }

        let score = nameScore === undefined ? 0 : nameScore + 20;
        if (pathScore !== undefined) {
            score = Math.max(score, pathScore);
        }

        const lowerName = candidate.name.toLowerCase();
        if (lowerName === lowerNeedle) {
            score += 100;
        } else if (lowerName.startsWith(lowerNeedle)) {
            score += 40;
        } else if (lowerName.includes(lowerNeedle)) {
            score += 20;
        } else if (candidate.detail.toLowerCase().includes(lowerNeedle)) {
            score += 10;
        }

        matches.push({ candidate, score });
    }

    matches.sort((left, right) => {
        if (left.score !== right.score) {
            return right.score - left.score;
        }
        if (left.candidate.detail.length !== right.candidate.detail.length) {
            return left.candidate.detail.length - right.candidate.detail.length;
        }
        const byDetail = left.candidate.detail.localeCompare(right.candidate.detail);
        return byDetail !== 0 ? byDetail : left.candidate.name.localeCompare(right.candidate.name);
    });

    return matches.slice(0, limit).map((match) => match.candidate);
}

// rankQuickOpen matches query against each file's name and its path using the
// shared palette ranking.
export function rankQuickOpen(
    query: string,
    files: readonly QuickOpenFile[],
    limit: number = QUICK_OPEN_LIMIT,
): QuickOpenFile[] {
    return rankCandidates(query, files, limit);
}

// toPaletteItem maps a Quick Open row onto the palette's common shape. The path
// is the id the palette hands back, so selecting the row opens that file.
export function toPaletteItem(file: QuickOpenFile): PaletteItem {
    return { id: file.path, name: file.name, detail: file.detail };
}

// rankFileRows ranks Quick Open rows and maps them onto palette rows. The two
// palettes share Palette.svelte, so the ordering and the shape stay one step.
export function rankFileRows(query: string, files: readonly QuickOpenFile[]): PaletteItem[] {
    return rankQuickOpen(query, files).map(toPaletteItem);
}

// toRecentItems turns Open Recent's paths into palette rows. The detail keeps
// the root's name, exactly like Quick Open, so the same file reads the same way
// in both lists.
export function toRecentItems(
    paths: readonly string[],
    roots: readonly string[],
): PaletteItem[] {
    return paths.map((path) => toPaletteItem(toQuickOpenFile(path, roots)));
}

// toTabItems turns the open tabs into palette rows, in strip order. The id is
// the tab's, so a pick activates that tab; the detail is the folder Quick Open
// would show, and a buffer with no file behind it has none.
export function toTabItems(
    tabs: readonly OpenDocument[],
    roots: readonly string[],
): PaletteItem[] {
    return tabs.map((tab) => {
        const path = tab.kind === 'diff' ? (tab.sourcePath ?? '') : tab.path;
        return {
            id: tab.id,
            name: tab.name,
            detail: path === '' ? '' : toQuickOpenFile(path, roots).detail,
        };
    });
}

// rankAll ranks a fixed list in full: the command, language and indentation
// palettes scroll rather than dropping rows past a cap.
export function rankAll(query: string, items: readonly PaletteItem[]): PaletteItem[] {
    return rankCandidates(query, items, items.length);
}

function innermostRoot(path: string, roots: readonly string[]): string {
    let innermost = '';
    for (const candidate of roots) {
        const root = stripTrailingSeparators(candidate);
        if (root.length > innermost.length && isWithin(root, path)) {
            innermost = root;
        }
    }
    return innermost;
}

function stripTrailingSeparators(path: string): string {
    return path.length > 1 ? path.replace(/[\\/]+$/, '') : path;
}

function parentOf(path: string): string {
    const index = path.lastIndexOf('/');
    return index <= 0 ? '' : path.slice(0, index);
}
