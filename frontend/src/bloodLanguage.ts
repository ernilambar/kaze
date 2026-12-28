import type * as monaco from 'monaco-editor';

// BLOOD_LANGUAGE_ID is the id Monaco registers, and the one the status bar and
// Change Language Mode list read back from the registry.
export const BLOOD_LANGUAGE_ID = 'blood';

// BLOOD_EXTENSIONS is what Auto Detect matches. Everything else (the palette
// entry, the status label) follows from the registration in editor.ts.
export const BLOOD_EXTENSIONS = ['.blood'];

// bloodConf matches Blood's editor language configuration: `//` line comments,
// nested brackets and brace indentation.
export const bloodConf: monaco.languages.LanguageConfiguration = {
    comments: { lineComment: '//' },
    brackets: [
        ['(', ')'],
        ['[', ']'],
        ['{', '}'],
    ],
    autoClosingPairs: [
        { open: '(', close: ')' },
        { open: '[', close: ']' },
        { open: '{', close: '}' },
        { open: '"', close: '"', notIn: ['string'] },
    ],
    surroundingPairs: [
        { open: '(', close: ')' },
        { open: '[', close: ']' },
        { open: '{', close: '}' },
        { open: '"', close: '"' },
    ],
    indentationRules: {
        increaseIndentPattern: /\{\s*$/,
        decreaseIndentPattern: /^\s*\}/,
    },
};

// Valid escapes per Blood's string scanner: `\n`-style characters, hex bytes
// and `\u{...}` code points. `\$` is refused; write `$$` instead.
const ESCAPE = /\\(?:["'\\nrt0]|x[0-9a-fA-F]{2}|u\{\+?[0-9a-fA-F]+\})/;

// A char literal is one character or one escape, never empty and never across
// a line.
const CHAR = /'(?:\\(?:["'\\nrt0]|x[0-9a-fA-F]{2}|u\{\+?[0-9a-fA-F]+\})|[^\\'\n\r])'/;

// `$name`, `$(name)` and `$$` are the quote holes and splices inside strings.
const HOLE_NAME = /\$[A-Za-z_][A-Za-z0-9_]*/;
const HOLE_PAREN = /\$\([A-Za-z_][A-Za-z0-9_]*\)/;

// Integer literals in the four radixes, each with an optional explicit-width
// suffix, and floats with an optional exponent and f32/f64 suffix.
const HEX = /\b0[xX][0-9a-fA-F](?:[0-9a-fA-F_]*[0-9a-fA-F])?(?:u8|u16|u32|u64|i8|i16|i32|i64)?\b/;
const OCTAL = /\b0[oO][0-7](?:[0-7_]*[0-7])?(?:u8|u16|u32|u64|i8|i16|i32|i64)?\b/;
const BINARY = /\b0[bB][01](?:[01_]*[01])?(?:u8|u16|u32|u64|i8|i16|i32|i64)?\b/;
const FLOAT =
    /\b[0-9](?:[0-9_]*[0-9])?(?:\.[0-9](?:[0-9_]*[0-9])?)?(?:[eE][+-]?[0-9](?:[0-9_]*[0-9])?)?_?(?:f32|f64)\b/;
const INTEGER =
    /\b[0-9](?:[0-9_]*[0-9])?(?:\.[0-9](?:[0-9_]*[0-9])?(?:[eE][+-]?[0-9](?:[0-9_]*[0-9])?)?|[eE][+-]?[0-9](?:[0-9_]*[0-9])?|u8|u16|u32|u64|i8|i16|i32|i64)?\b/;

// Concurrency words are keywords only in their header position (`scope {`,
// `race {`, `with_timeout(`), so they stay ordinary identifiers elsewhere.
const CONCURRENCY_KEYWORDS =
    /\b(?:scope(?=\s*(?:\{|\(\s*max_concurrency\s*=))|with_timeout(?=\s*\()|fork(?=\s*\{)|all(?=\s*\{)|race_ok(?=\s*\{)|race(?=\s*\{))/;

const KEYWORDS =
    /\b(?:fn|struct|enum|trait|impl|service|layer|bundle|type|test|prop|namespace|pub|priv|mut|move|view|linear|shareable|extern|default|dyn|if|else|match|loop|while|for|in|continue|return|break|try|catch|defer|errdefer|provide|let|const|requires|ensures|needs|fails|where|from|is|assert|fail|quote)\b/;

const CONSTANTS = /\b(?:true|false)\b/;
const SELF_WORD = /\b(?:self|Self)\b/;
const SCALAR_TYPES = /\b(?:bool|str|u8|u16|u32|u64|i8|i16|i32|i64|f16|f32|f64)\b/;

// Longest operator first, so `..=` never reads as `..` and `=`. `.Variant`
// members are matched before this rule in `code`.
const OPERATOR =
    /(?:->|=>|==|!=|<=|>=|<<=|>>=|<<|>>|&&|\|\||\?\?|\.\.\.|\.\.=|\.\.|[+\-*\/%&|^]=|[+\-*\/%&|^!~=<>.?])/;

// bloodLanguage is a Monarch grammar for Blood: keywords, typed declarations,
// attributes, quote interpolation, raw and block strings, char literals,
// numbers and line comments. Token names are the ones syntaxRules in theme.ts
// styles, so every theme colors it: keywords are `keyword`, type names and
// scalars `type`, comments `comment`/`comment.doc`, attributes `attribute.name`
// and labels `key`.
export const bloodLanguage: monaco.languages.IMonarchLanguage = {
    defaultToken: '',
    tokenPostfix: '.blood',
    brackets: [
        { token: 'delimiter.bracket', open: '{', close: '}' },
        { token: 'delimiter.bracket', open: '[', close: ']' },
        { token: 'delimiter.bracket', open: '(', close: ')' },
    ],
    tokenizer: {
        root: [
            { include: '@comments' },
            { include: '@strings' },
            { include: '@code' },
        ],
        comments: [
            [/^#!.*$/, 'comment'],
            [/\/\/\/.*/, 'comment.doc'],
            [/\/\/.*/, 'comment'],
        ],
        strings: [
            // Raw identifiers (`r#fn`, `r#test`) are plain variables, not
            // keywords and not string openers.
            [/\br#[A-Za-z_][A-Za-z0-9_]*/, 'variable'],
            [/\br##"/, 'string', '@raw2'],
            [/\br#"/, 'string', '@raw1'],
            [/\br"/, 'string', '@raw0'],
            [CHAR, 'string'],
            // A block string opener ends its line; the closer starts a line.
            [/"""(?=[ \t]*$)/, 'string', '@blockString'],
            // `b"..."` and `c"..."` take escapes but no `$` interpolation.
            [/\b[bc]"(?!")/, 'string', '@bytesString'],
            [/"/, 'string', '@string'],
        ],
        code: [
            [/\s+/, ''],
            [/@[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*/, 'attribute.name'],
            [/\.(?:[A-Z][A-Za-z0-9_]*)/, 'variable'],
            [HEX, 'number'],
            [OCTAL, 'number'],
            [BINARY, 'number'],
            [FLOAT, 'number'],
            [INTEGER, 'number'],
            [/[a-z_][A-Za-z0-9_]*(?=\s*:)/, 'key'],
            [CONCURRENCY_KEYWORDS, 'keyword'],
            [KEYWORDS, 'keyword'],
            [CONSTANTS, 'constant'],
            [SELF_WORD, 'variable'],
            [SCALAR_TYPES, 'type'],
            [/\b(?:simd|buf)(?=\s*<)/, 'type'],
            [/[A-Z][A-Za-z0-9_]*/, 'type'],
            [/[A-Za-z_][A-Za-z0-9_]*/, ''],
            [/[{}()\[\]]/, 'delimiter.bracket'],
            [/[,;:]/, 'delimiter'],
            [OPERATOR, 'operator'],
        ],
        // A plain string: escapes, quote holes and nested `${...}` expressions
        // stay one token until the closing quote.
        string: [
            [/\$\{/, 'variable', '@interpolation'],
            [/\$\$/, 'string'],
            [HOLE_PAREN, 'variable'],
            [HOLE_NAME, 'variable'],
            [ESCAPE, 'string'],
            [/[^"\\$]+/, 'string'],
            [/"/, 'string', '@pop'],
            [/[$\\]/, 'string'],
        ],
        // Block strings highlight escapes and `$$` and interpolate `${...}`
        // like plain strings; the closer is the first line starting `"""`.
        blockString: [
            [/^[ \t]*"""(?!")/, 'string', '@pop'],
            [/\$\{/, 'variable', '@interpolation'],
            [/\$\$/, 'string'],
            [ESCAPE, 'string'],
            [/[^"$\\]+/, 'string'],
            [/[$"\\]/, 'string'],
        ],
        // `b"..."` and `c"..."`: only escapes, no interpolation or holes.
        bytesString: [
            [ESCAPE, 'string'],
            [/[^"\\]+/, 'string'],
            [/"/, 'string', '@pop'],
            [/\\/, 'string'],
        ],
        // Raw strings take no escapes or interpolation; a hash count picks the
        // closing quote (`r"` ends at `"`, `r#"` at `"#`).
        raw0: [
            [/[^"]+/, 'string'],
            [/"/, 'string', '@pop'],
        ],
        raw1: [
            [/"#/, 'string', '@pop'],
            [/[^"]+/, 'string'],
            [/"/, 'string'],
        ],
        raw2: [
            [/"##/, 'string', '@pop'],
            [/[^"]+/, 'string'],
            [/"/, 'string'],
        ],
        // `${expr}`: the closing `}` returns to the string. Nested braces push
        // `brace` so only the matching `}` ends each group.
        interpolation: [
            [/\}/, 'variable', '@pop'],
            [/\{/, 'delimiter.bracket', '@brace'],
            { include: '@comments' },
            { include: '@strings' },
            { include: '@code' },
        ],
        brace: [
            [/\{/, 'delimiter.bracket', '@push'],
            [/\}/, 'delimiter.bracket', '@pop'],
            { include: '@comments' },
            { include: '@strings' },
            { include: '@code' },
        ],
    },
};
