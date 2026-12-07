# messages-namespace

In files matched by `filenameMatcher`, requires `namespace` in the second argument of `createMessages` / `declareMessages`:

```ts
export const {t} = intl.createMessages(
    {send: {ru: 'Отправить', en: 'Send'}},
    {namespace: 'InviteDialog'},
);
```

`namespace` is the public name of a message set. Translations registered from outside (`intl.registerMessages`) are matched by `namespace` + key, and `i18n-cli generate-types` builds the dictionary type from it.

The rule auto-fixes a missing `namespace`: it is built from the file path. An existing `namespace` is never changed and is not compared with the file path: it is a public contract and must survive moving the file.

What the rule does not check: uniqueness of `namespace` across files. `i18n-cli generate-types` fails on a duplicate and names both files.

## Setup

```javascript
export default [
    {
        rules: {
            '@gravity-ui/i18n/messages-namespace': 'error',
        },
    },
];
```

## Options

- `namespaceMatchers`: array of regular expressions (`RegExp` or a pattern string) applied to the normalized file path (with `/` separators). The first matched one wins, its capture groups are joined with `separator`. Without this option the namespace is the name of the directory of the file: `src/components/InviteDialog/i18n.ts` → `InviteDialog`. If the option is set and nothing matched, the rule reports the file without a fix.

- `separator`: string between capture groups. Default: `'.'`.

- `memberExpressions`, `callExpressions`, `filenameMatcher`: the same as in [sort-message-locales](./sort-message-locales.md).

```javascript
export default [
    {
        rules: {
            '@gravity-ui/i18n/messages-namespace': [
                'error',
                {
                    namespaceMatchers: [
                        /src\/units\/([^/]+)\/components\/([^/]+)/,
                        /src\/components\/([^/]+)/,
                    ],
                },
            ],
        },
    },
];
```

## Examples

Incorrect:

```ts
// ⛔️ no namespace, fixed automatically
export const {t} = intl.createMessages({send: {ru: 'Отправить', en: 'Send'}});

// ⛔️ namespace cannot be read statically, not fixed
export const {t} = intl.createMessages({send: {ru: 'Отправить', en: 'Send'}}, {namespace: NAME});
```

Correct:

```ts
export const {t} = intl.createMessages(
    {send: {ru: 'Отправить', en: 'Send'}},
    {namespace: 'InviteDialog'},
);
```
