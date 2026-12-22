import { describe, expect, it } from 'vitest';
import * as monaco from 'monaco-editor';
import './editor';
import { PHP_LANGUAGE_ID } from './phpLanguage';

function tokensOf(line: number, text: string): string[] {
    return monaco.editor.tokenize(text, PHP_LANGUAGE_ID)[line].map((token) => token.type);
}

describe('php grammar heredoc', () => {
    it('keeps a nowdoc body a string across comment-like and keyword text', () => {
        const text = [
            '<?php',
            "$help = $usage . <<<'HELP'",
            '',
            'Run every case in cases/*.php against one or more models.',
            '  --base-url=URL      Default: http://localhost:11434/v1 (Ollama).',
            'HELP;',
            '$after = 1;',
        ].join('\n');

        expect(tokensOf(1, text)).toEqual([
            'variable.php',
            '',
            'delimiter.php',
            '',
            'variable.php',
            '',
            'delimiter.php',
            '',
            'string.php',
        ]);
        expect(tokensOf(2, text)).toEqual([]);
        for (const line of [3, 4]) {
            const tokens = tokensOf(line, text);
            expect(tokens.length).toBeGreaterThan(0);
            expect(tokens.every((token) => token === 'string.php')).toBe(true);
        }
        // The closing label ends the body and the semicolon is PHP again.
        expect(tokensOf(5, text)).toEqual(['string.php', 'delimiter.php']);
        expect(tokensOf(6, text)).toEqual([
            'variable.php',
            '',
            'delimiter.php',
            '',
            'number.php',
            'delimiter.php',
        ]);
    });

    it('accepts an indented closing label and a double-quoted opener', () => {
        const text = [
            '<?php',
            'function f() {',
            '    $text = <<<"EOT"',
            '        HELPx is not the marker',
            '        last line',
            '    EOT;',
            '    return $text;',
            '}',
        ].join('\n');

        expect(tokensOf(2, text).at(-1)).toBe('string.php');
        for (const line of [3, 4]) {
            expect(tokensOf(line, text).every((token) => token === 'string.php')).toBe(true);
        }
        expect(tokensOf(5, text)).toEqual(['string.php', 'delimiter.php']);
        expect(tokensOf(6, text)).toContain('keyword.php');
    });

    it('closes a bare-label heredoc before trailing punctuation', () => {
        const text = ['<?php', '$a = [<<<EOT', 'body', 'EOT, 2];'].join('\n');

        expect(tokensOf(3, text)).toEqual([
            'string.php',
            'delimiter.php',
            '',
            'number.php',
            'delimiter.array.php',
            'delimiter.php',
        ]);
    });
});
