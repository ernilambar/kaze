import type { SearchMatch } from '../bindings/kaze/internal/find/models';
import { relativePath } from './sidebar';

// SearchFileGroup is the results list's unit: one file and every match in it.
// Grouping happens here so the panel and its tests share one shape.
export interface SearchFileGroup {
    path: string;
    name: string;
    matches: SearchMatch[];
}

// groupSearchMatches collects matches into files, preserving the order the
// backend reported them in (paths sorted, lines in file order).
export function groupSearchMatches(matches: readonly SearchMatch[]): SearchFileGroup[] {
    const groups: SearchFileGroup[] = [];
    const index = new Map<string, SearchFileGroup>();
    for (const match of matches) {
        let group = index.get(match.path);
        if (group === undefined) {
            group = { path: match.path, name: match.name, matches: [] };
            index.set(match.path, group);
            groups.push(group);
        }
        group.matches.push(match);
    }
    return groups;
}

// stepSearchResult returns the index of the next result to open. A negative
// current means nothing has been visited yet: F4 then starts at the first
// result and Shift+F4 at the last one. Both ends wrap.
export function stepSearchResult(current: number, count: number, direction: 1 | -1): number {
    if (count <= 0) {
        return -1;
    }
    if (current < 0 || current >= count) {
        return direction > 0 ? 0 : count - 1;
    }
    return (current + direction + count) % count;
}

// searchSummary is the line above the results. It reports matched files rather
// than searched files, because that is what the user can act on.
export function searchSummary(groups: number, matches: number, truncated: boolean): string {
    if (matches === 0) {
        return 'No results.';
    }
    const files = `${groups} ${groups === 1 ? 'file' : 'files'}`;
    const hits = `${matches} ${matches === 1 ? 'match' : 'matches'}`;
    return truncated ? `${hits} in ${files} (limited)` : `${hits} in ${files}`;
}

// expectedModified maps each matched file to the mtime the search read it at.
// Replace All hands this to Go so it can refuse to write a file that changed
// after the results were produced.
export function expectedModified(matches: readonly SearchMatch[]): Record<string, number> {
    const map: Record<string, number> = {};
    for (const match of matches) {
        map[match.path] = match.modified;
    }
    return map;
}

// REGEX_SPECIAL is the set of characters a literal query must escape so the
// frontend's buffer edit matches the backend's regexp.QuoteMeta behaviour.
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;

// searchExpression builds the regular expression for one query: a literal
// query is quoted so a period is a period, and the case option becomes a flag.
// This mirrors Expression in internal/find/search.go.
export function searchExpression(query: string, regex: boolean, caseSensitive: boolean): RegExp {
    const source = regex ? query : query.replace(REGEX_SPECIAL, '\\$&');
    return new RegExp(source, caseSensitive ? 'g' : 'gi');
}

// SearchHighlight is the part of the searched parameters the results panel
// needs to mark hits. It is deliberately not the live query fields: typing a
// new query must not recolour results the search has not produced yet.
export interface SearchHighlight {
    query: string;
    regex: boolean;
    caseSensitive: boolean;
}

// SearchSegment is a run of a result's preview text, flagged when it matched.
export interface SearchSegment {
    text: string;
    matched: boolean;
}

// highlightExpression compiles the expression used to mark hits in a preview
// line. An empty query or a pattern that does not compile yields null so the
// preview stays plain instead of throwing.
export function highlightExpression(
    query: string,
    regex: boolean,
    caseSensitive: boolean,
): RegExp | null {
    if (query === '') {
        return null;
    }
    try {
        return searchExpression(query, regex, caseSensitive);
    } catch {
        return null;
    }
}

// highlightSegments splits a preview line at every hit of the expression. The
// backend trims and caps the line before sending it, so hits are found again in
// the preview text rather than mapped from Column. A pattern that matches
// nothing (^ or a*) advances by one character instead of looping forever.
export function highlightSegments(text: string, expression: RegExp | null): SearchSegment[] {
    if (text === '' || expression === null) {
        return [{ text, matched: false }];
    }
    const flags = expression.flags.includes('g') ? expression.flags : `${expression.flags}g`;
    const pattern = new RegExp(expression.source, flags);
    const segments: SearchSegment[] = [];
    let last = 0;
    for (;;) {
        const match = pattern.exec(text);
        if (match === null) {
            break;
        }
        const start = match.index;
        const end = start + match[0].length;
        if (end === start) {
            pattern.lastIndex = start + 1;
            continue;
        }
        if (start > last) {
            segments.push({ text: text.slice(last, start), matched: false });
        }
        segments.push({ text: text.slice(start, end), matched: true });
        last = end;
    }
    if (last < text.length) {
        segments.push({ text: text.slice(last), matched: false });
    }
    return segments;
}

// replaceText edits one buffer the way replaceLines in internal/find/search.go edits a file:
// one line at a time, so a match never spans lines and a CRLF ending stays.
// In regex mode $1, $& and $<name> expand; a literal replacement is text.
export function replaceText(
    text: string,
    expression: RegExp,
    replacement: string,
    regex: boolean,
): string {
    return text
        .split('\n')
        .map((line) => {
            const ending = line.endsWith('\r') ? '\r' : '';
            const body = ending === '' ? line : line.slice(0, -1);
            const replaced = regex
                ? body.replace(expression, replacement)
                : body.replace(expression, () => replacement);
            return replaced + ending;
        })
        .join('\n');
}

// replaceConfirmMessage reports exactly what Replace All will touch, so the
// user can confirm with the match and file counts in front of them.
export function replaceConfirmMessage(matches: number, files: number, truncated: boolean): string {
    const hits = `${matches} ${matches === 1 ? 'match' : 'matches'}`;
    const targets = `${files} ${files === 1 ? 'file' : 'files'}`;
    const limit = truncated ? ' Results were limited, so the counts shown are a minimum.' : '';
    return `Replace ${hits} in ${targets}? Open files become unsaved edits you can undo.${limit}`;
}

// replaceNotice summarizes what Replace All did. Skipped files changed on disk
// after the search and were left untouched, so they are named in the notice.
export function replaceNotice(
    replaced: number,
    files: number,
    skipped: readonly string[],
    failed: readonly string[] = [],
): string {
    let text = `Replaced ${replaced} in ${files} ${files === 1 ? 'file' : 'files'}.`;
    if (skipped.length > 0) {
        text += ` Skipped ${skipped.length} ${skipped.length === 1 ? 'file' : 'files'} changed since the search: ${skipped.join(', ')}.`;
    }
    if (failed.length > 0) {
        text += ` Could not write ${failed.length} ${failed.length === 1 ? 'file' : 'files'}: ${failed.join(', ')}.`;
    }
    return text;
}

// folderSearchInclude is the files-to-include glob that scopes Find in Files to
// one tree folder. Search matches includes relative to each root, so a sidebar
// root itself needs no glob, and a subfolder becomes `<relative>/**`.
export function folderSearchInclude(folder: string, roots: readonly string[]): string {
    const relative = relativePath(folder, roots);
    return relative === '' || relative === folder ? '' : `${relative}/**`;
}
