import path from 'path';

import type {Rule} from 'eslint';
import type {CallExpression, Property} from 'estree';

import {
    DEFAULT_CALL_EXPRESSIONS,
    DEFAULT_FILENAME_MATCHER,
    DEFAULT_MEMBER_EXPRESSIONS,
    FILENAME_MATCHER_SCHEMA_PROPERTY,
    type I18nCreateMessagesFilenamesOptions,
    createFilenamePredicate,
    isCreateMessagesCall,
} from '../shared/create-messages-call';

type MessagesNamespaceOptions = I18nCreateMessagesFilenamesOptions & {
    /**
     * How to build a namespace from the file path: the first matched pattern wins,
     * its capture groups are joined with `separator`.
     * By default the namespace is the name of the directory of the file.
     */
    namespaceMatchers?: Array<RegExp | string>;
    separator?: string;
};

const NAMESPACE_KEY = 'namespace';
const DEFAULT_SEPARATOR = '.';

const toRegExp = (matcher: RegExp | string): RegExp | null => {
    if (matcher instanceof RegExp) {
        return matcher;
    }

    try {
        return new RegExp(matcher);
    } catch {
        return null;
    }
};

export function getNamespaceByFilename(
    filename: string,
    namespaceMatchers: Array<RegExp | string> | undefined,
    separator: string,
): string {
    const normalized = filename.replaceAll('\\', '/');

    if (!namespaceMatchers || namespaceMatchers.length === 0) {
        return path.posix.basename(path.posix.dirname(normalized));
    }

    for (const matcher of namespaceMatchers) {
        const matches = toRegExp(matcher)?.exec(normalized);

        if (matches) {
            return matches.slice(1).filter(Boolean).join(separator);
        }
    }

    return '';
}

const printString = (value: string) => `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;

const getPropertyName = (property: Property) => {
    if (property.computed) {
        return null;
    }
    if (property.key.type === 'Identifier') {
        return property.key.name;
    }
    if (property.key.type === 'Literal' && typeof property.key.value === 'string') {
        return property.key.value;
    }
    return null;
};

const RULE_DESCRIPTION =
    'Require `namespace` in the second argument of `createMessages`: the public name of a message set that external translations are matched by.';

export const rule: Rule.RuleModule = {
    meta: {
        type: 'problem',
        fixable: 'code',
        docs: {
            description: RULE_DESCRIPTION,
            url: '/docs/rules/messages-namespace.md',
        },
        messages: {
            missingNamespace:
                'Message set has no `namespace`. Add `{namespace: {{namespace}}}` as the second argument.',
            cannotBuildNamespace:
                'Message set has no `namespace` and it cannot be built from the file path: no `namespaceMatchers` pattern matched. Add it manually.',
            notStringLiteral:
                '`namespace` must be a non-empty string literal in an object literal: it is read statically.',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    memberExpressions: {type: 'array'},
                    callExpressions: {type: 'array'},
                    filenameMatcher: FILENAME_MATCHER_SCHEMA_PROPERTY,
                    namespaceMatchers: {type: 'array'},
                    separator: {type: 'string'},
                },
                additionalProperties: false,
            },
        ],
    },

    create(context) {
        const options: MessagesNamespaceOptions = context.options[0] || {};
        const memberExpressions = options.memberExpressions ?? DEFAULT_MEMBER_EXPRESSIONS;
        const callExpressions = options.callExpressions ?? DEFAULT_CALL_EXPRESSIONS;
        const matchesFilename = createFilenamePredicate(
            options.filenameMatcher ?? DEFAULT_FILENAME_MATCHER,
        );

        const filename = context.filename;

        if (!matchesFilename(filename)) {
            return {};
        }

        const sourceCode = context.sourceCode;

        function reportMissing(node: CallExpression, fix: (text: string) => Rule.ReportFixer) {
            const namespace = getNamespaceByFilename(
                filename,
                options.namespaceMatchers,
                options.separator ?? DEFAULT_SEPARATOR,
            );

            if (!namespace) {
                context.report({node, messageId: 'cannotBuildNamespace'});
                return;
            }

            const text = printString(namespace);

            context.report({
                node,
                messageId: 'missingNamespace',
                data: {namespace: text},
                fix: fix(text),
            });
        }

        function visitCreateMessagesCall(node: CallExpression) {
            if (!isCreateMessagesCall(node, sourceCode, memberExpressions, callExpressions)) {
                return;
            }

            const [messages, messagesOptions] = node.arguments;

            if (!messages || messages.type === 'SpreadElement') {
                return;
            }

            if (!messagesOptions) {
                reportMissing(
                    node,
                    (text) => (fixer) =>
                        fixer.insertTextAfter(messages, `, {${NAMESPACE_KEY}: ${text}}`),
                );
                return;
            }

            if (messagesOptions.type !== 'ObjectExpression') {
                context.report({node: messagesOptions, messageId: 'notStringLiteral'});
                return;
            }

            const property = messagesOptions.properties.find(
                (item): item is Property =>
                    item.type === 'Property' && getPropertyName(item) === NAMESPACE_KEY,
            );

            if (!property) {
                // A spread may bring the namespace, but it cannot be read statically
                if (messagesOptions.properties.some((item) => item.type === 'SpreadElement')) {
                    context.report({node: messagesOptions, messageId: 'notStringLiteral'});
                    return;
                }

                reportMissing(node, (text) => (fixer) => {
                    const first = messagesOptions.properties[0];

                    return first
                        ? fixer.insertTextBefore(first, `${NAMESPACE_KEY}: ${text}, `)
                        : fixer.replaceText(messagesOptions, `{${NAMESPACE_KEY}: ${text}}`);
                });
                return;
            }

            const {value} = property;
            const isStringLiteral =
                value.type === 'Literal' && typeof value.value === 'string' && value.value !== '';

            if (!isStringLiteral) {
                context.report({node: value, messageId: 'notStringLiteral'});
            }
        }

        return {
            CallExpression: visitCreateMessagesCall,
        };
    },
};
