import { describe, expect, it } from 'vitest';
import * as monaco from 'monaco-editor';
import './editor';
import { BLOOD_LANGUAGE_ID } from './bloodLanguage';

// Monarch appends the tokenPostfix to each type; strip the `.blood` suffix so
// the assertions read like the grammar's own token names.
function tokensOf(line: number, text: string): string[] {
    return monaco.editor.tokenize(text, BLOOD_LANGUAGE_ID)[line].map((token) =>
        token.type.endsWith(`.${BLOOD_LANGUAGE_ID}`)
            ? token.type.slice(0, -BLOOD_LANGUAGE_ID.length - 1)
            : token.type,
    );
}

describe('blood grammar', () => {
    it('tokenizes declarations, numbers and comments', () => {
        const text = [
            'fn total(x: u64) -> u64 {',
            '    let n = 0xff + 2u8 + 1.5f32',
            '    assert true',
            '}',
            '// sum',
            '/// docs',
        ].join('\n');

        expect(tokensOf(0, text)).toContain('keyword');
        expect(tokensOf(0, text)).toContain('type');
        expect(tokensOf(1, text).filter((token) => token === 'number')).toHaveLength(3);
        expect(tokensOf(2, text)).toContain('constant');
        expect(tokensOf(4, text)).toEqual(['comment']);
        expect(tokensOf(5, text)).toEqual(['comment.doc']);
    });

    it('highlights attributes and named arguments', () => {
        const tokens = tokensOf(0, '@cli.Command(short: "n")\n');

        expect(tokens[0]).toBe('attribute.name');
        expect(tokens).toContain('key');
        expect(tokens).toContain('string');
    });

    it('interpolates an expression inside a string and returns to it', () => {
        const text = 'let msg = "hi ${name}!"\n';
        const tokens = tokensOf(0, text);

        expect(tokens).toContain('keyword');
        expect(tokens.filter((token) => token === 'variable')).toHaveLength(2);
        expect(tokens[tokens.length - 1]).toBe('string');
    });

    it('balances nested braces and strings inside interpolation', () => {
        const text = 'let s = "a ${f({ x: 1 })} b"\n';
        const tokens = tokensOf(0, text);

        expect(tokens).toContain('variable');
        expect(tokens[tokens.length - 1]).toBe('string');
    });

    it('keeps a block string one string until its closing line', () => {
        const text = [
            'let text = """',
            '    cases/*.php // not a comment',
            '"""',
            'let after = 1',
        ].join('\n');

        expect(tokensOf(0, text)).toContain('string');
        expect(tokensOf(1, text)).toEqual(['string']);
        expect(tokensOf(2, text)).toEqual(['string']);
        expect(tokensOf(3, text)).toContain('keyword');
        expect(tokensOf(3, text)).toContain('number');
    });

    it('returns to a block string after an interpolation expression', () => {
        const text = [
            'let text = """',
            'value ${x} // still string',
            '"""',
            'let after = 1',
        ].join('\n');

        expect(tokensOf(1, text)).toContain('variable');
        expect(tokensOf(1, text)[tokensOf(1, text).length - 1]).toBe('string');
        expect(tokensOf(3, text)).toContain('keyword');
    });

    it('keeps bytes strings and char literals as strings', () => {
        const text = 'let body = b"hi\\n"\nlet c = \'x\'\n';

        expect(tokensOf(0, text)).toContain('string');
        expect(tokensOf(0, text)).not.toContain('variable');
        expect(tokensOf(1, text)).toContain('string');
    });

    it('keeps a raw string one string, without comments or interpolation', () => {
        const text = 'let raw = r#"a // b ${x}"#\n';
        const tokens = tokensOf(0, text);

        expect(tokens).not.toContain('comment');
        expect(tokens).not.toContain('variable');
        expect(tokens).toContain('string');
    });

    it('treats raw identifiers as variables, not keywords', () => {
        const tokens = tokensOf(0, 'let r#fn = 1\n');

        expect(tokens.filter((token) => token === 'keyword')).toHaveLength(1);
        expect(tokens).toContain('variable');
    });

    it('highlights concurrency words only in their header position', () => {
        const text = 'race {\nlet race = 1\n';

        expect(tokensOf(0, text)).toContain('keyword');
        expect(tokensOf(1, text).filter((token) => token === 'keyword')).toHaveLength(1);
    });

    it('highlights variant members and type names', () => {
        const tokens = tokensOf(0, 'let opt: Option<u64> = .None\n');

        expect(tokens).toContain('type');
        expect(tokens).toContain('variable');
    });
});
