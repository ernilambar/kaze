import type * as models from '../bindings/kaze/internal/git/models';
import { GetGitBaseline, GetGitDiff, GetGitStatus } from '../bindings/kaze/internal/app/app';
import { isWithin, relativePath } from './sidebar';

// The status vocabulary mirrors internal/git/git.go. `modified` covers staged and unstaged
// edits; `untracked` files are unseen by HEAD entirely.
export type GitStatusKind =
    | 'modified'
    | 'added'
    | 'deleted'
    | 'untracked'
    | 'renamed'
    | 'copied'
    | 'conflicted';

export interface GitRepo {
    root: string;
    branch: string;
    ahead: number;
    behind: number;
}

export interface GitChange {
    path: string;
    root: string;
    status: GitStatusKind;
}

export interface GitState {
    repos: GitRepo[];
    changes: GitChange[];
}

export interface GitBaseline {
    inRepo: boolean;
    tracked: boolean;
    ignored: boolean;
    content: string;
}

// SidebarView is which list the sidebar shows. The status bar switches between
// the two, matching how a Git-aware editor exposes its changes.
export type SidebarView = 'explorer' | 'changes';

export const emptyGitState: GitState = { repos: [], changes: [] };

function toStatusKind(status: string): GitStatusKind {
    switch (status) {
        case 'added':
        case 'deleted':
        case 'untracked':
        case 'renamed':
        case 'copied':
        case 'conflicted':
            return status;
        default:
            return 'modified';
    }
}

function toRepo(repo: models.GitRepo): GitRepo {
    return {
        root: repo.root,
        branch: repo.branch,
        ahead: repo.ahead,
        behind: repo.behind,
    };
}

function toChange(change: models.GitChange): GitChange {
    return {
        path: change.path,
        root: change.root,
        status: toStatusKind(change.status),
    };
}

// loadGitStatus reads the repository state behind the sidebar roots. A root
// that is a container of repositories is walked on the Go side, so a nested
// repository's changes appear without the tree having to expand it. A folder
// outside a repository is simply absent from the result, not an error.
export async function loadGitStatus(folders: readonly string[]): Promise<GitState> {
    const snapshot = await GetGitStatus(folders.slice());
    return {
        repos: (snapshot?.repos ?? []).map(toRepo),
        changes: (snapshot?.changes ?? []).map(toChange),
    };
}

export async function readGitBaseline(path: string): Promise<GitBaseline> {
    const baseline = await GetGitBaseline(path);
    return {
        inRepo: baseline?.in_repo ?? false,
        tracked: baseline?.tracked ?? false,
        ignored: baseline?.ignored ?? false,
        content: baseline?.content ?? '',
    };
}

// readGitDiff returns the unified diff for one file. An empty string means the
// file matches HEAD, which the caller turns into a short explanation.
export async function readGitDiff(path: string): Promise<string> {
    return (await GetGitDiff(path)) ?? '';
}

// repoForPath picks the repository containing the active file. No match is
// undefined: a file outside every repository has no branch to show, and with
// nothing open there is no file to pick one from.
export function repoForPath(repos: readonly GitRepo[], path: string): GitRepo | undefined {
    if (path === '') {
        return undefined;
    }
    let match: GitRepo | undefined;
    for (const repo of repos) {
        if (isWithin(repo.root, path) && (match === undefined || repo.root.length > match.root.length)) {
            match = repo;
        }
    }
    return match;
}

// branchLabel is what the status bar prints: the branch plus the counts that
// matter when it has an upstream.
export function branchLabel(repo: GitRepo | undefined): string {
    if (repo === undefined || repo.branch === '') {
        return '';
    }
    let label = repo.branch;
    if (repo.ahead > 0) {
        label += ` ↑${repo.ahead}`;
    }
    if (repo.behind > 0) {
        label += ` ↓${repo.behind}`;
    }
    return label;
}

// branchFor is the status bar's branch: the active file's repository, or the
// workspace's only repository when no file is open. Several repositories with
// no active file give no branch, because choosing one would be arbitrary.
export function branchFor(repos: readonly GitRepo[], activeRepo: GitRepo | undefined): string {
    if (activeRepo !== undefined) {
        return branchLabel(activeRepo);
    }
    return repos.length === 1 ? branchLabel(repos[0]) : '';
}

// statusMark is the one-letter mark the explorer and the changes list show.
export function statusMark(status: GitStatusKind): string {
    switch (status) {
        case 'added':
            return 'A';
        case 'deleted':
            return 'D';
        case 'untracked':
            return 'U';
        case 'renamed':
            return 'R';
        case 'copied':
            return 'C';
        case 'conflicted':
            return '!';
        default:
            return 'M';
    }
}

export function statusLabel(status: GitStatusKind): string {
    switch (status) {
        case 'added':
            return 'Added';
        case 'deleted':
            return 'Deleted';
        case 'untracked':
            return 'Untracked';
        case 'renamed':
            return 'Renamed';
        case 'copied':
            return 'Copied';
        case 'conflicted':
            return 'Conflicted';
        default:
            return 'Modified';
    }
}

// parentDirectory is the folder above path. A root such as "/" or "C:\" has no
// parent here, which ends the walk.
function parentDirectory(path: string): string {
    const trimmed = path.replace(/[\\/]+$/, '');
    const cut = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
    if (cut <= 0) {
        return '';
    }
    return trimmed.slice(0, cut);
}

// STATUS_RANK orders statuses when one folder holds several changes. The folder
// takes the most significant one, so its colour points at what to review first.
// `deleted` is never propagated: it has no tree row to reveal, so the changes
// list is where it belongs. Its entry keeps the record exhaustive.
const STATUS_RANK: Record<GitStatusKind, number> = {
    conflicted: 6,
    deleted: 5,
    modified: 4,
    added: 3,
    untracked: 2,
    renamed: 1,
    copied: 0,
};

// changedFolders maps every folder that contains at least one change to the
// most significant status beneath it, so a folder row can mark itself with the
// matching colour and a collapsed folder still says it hides work. The
// change's own path is included too: git reports an untracked directory as one
// change, and that directory is itself a tree row. Paths outside every sidebar
// root are skipped, because the tree cannot show them. Deletions are skipped:
// the path is gone, so colouring its ancestors would mark nothing the tree can
// reveal and would outrank the changes that are still visible.
export function changedFolders(
    changes: readonly GitChange[],
    roots: readonly string[],
): Map<string, GitStatusKind> {
    const folders = new Map<string, GitStatusKind>();
    for (const change of changes) {
        if (change.status === 'deleted') {
            continue;
        }
        let path = change.path;
        while (path !== '' && roots.some((root) => path === root || isWithin(root, path))) {
            const previous = folders.get(path);
            if (previous === undefined || STATUS_RANK[change.status] > STATUS_RANK[previous]) {
                folders.set(path, change.status);
            }
            const parent = parentDirectory(path);
            if (parent === path) {
                break;
            }
            path = parent;
        }
    }
    return folders;
}

// changePath is the path shown in the changes list: relative to its repository
// root, so a deep change stays readable.
export function changePath(change: GitChange): string {
    const relative = relativePath(change.path, [change.root]);
    return relative === '' ? change.path : relative;
}
