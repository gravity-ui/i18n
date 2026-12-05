import fs from 'fs';
import path from 'path';

import type {Rule} from 'eslint';

import {I18N_FILE_NAME} from './constants';

type RuleOptions = {
    i18nFileName?: string;
    exclusions?: {
        aliases?: string[];
        filePathsMatchers?: RegExp[];
    };
};

const installedPackagesCache = new Map<string, boolean>();

const getPackageName = (importPath: string) => {
    const [first, second] = importPath.split('/');

    if (!first || first.startsWith('.')) {
        return null;
    }

    if (first.startsWith('@')) {
        return second ? `${first}/${second}` : null;
    }

    return first;
};

/**
 * `some-library/i18n` is a public entry of an installed package, not an `i18n.ts` file
 * of the project. A project alias (`@shared/i18n`) has no package in `node_modules`.
 */
const isInstalledPackageImport = (importPath: string, filename: string) => {
    const packageName = getPackageName(importPath);

    if (!packageName || path.isAbsolute(importPath)) {
        return false;
    }

    let dir = path.dirname(filename);

    while (true) {
        const cacheKey = `${dir}\0${packageName}`;
        let isInstalled = installedPackagesCache.get(cacheKey);

        if (typeof isInstalled === 'undefined') {
            isInstalled = fs.existsSync(
                path.join(dir, 'node_modules', packageName, 'package.json'),
            );
            installedPackagesCache.set(cacheKey, isInstalled);
        }

        if (isInstalled) {
            return true;
        }

        const parent = path.dirname(dir);

        if (parent === dir) {
            return false;
        }

        dir = parent;
    }
};

export const rule: Rule.RuleModule = {
    meta: {
        fixable: 'code',
        type: 'problem',
        docs: {
            description: 'Prevent importing i18n.ts files from other nesting levels',
            url: '/docs/rules/restrict-i18n-imports.md',
            recommended: false,
        },
        schema: [
            {
                type: 'object',
                properties: {
                    i18nFileName: {type: 'string'},
                    exclusionsAliases: {type: 'object'},
                },
            },
        ],
    },

    create(context) {
        return {
            ImportDeclaration(node) {
                const {
                    i18nFileName = I18N_FILE_NAME,
                    exclusions = {aliases: [], filePathsMatchers: []},
                }: RuleOptions = context.options[0] || {};

                const importPath = node.source.value;

                if (!importPath || typeof importPath !== 'string') {
                    return;
                }

                const isI18nFile =
                    importPath.endsWith(`/${i18nFileName}.ts`) ||
                    importPath.endsWith(`/${i18nFileName}`);

                if (!isI18nFile) {
                    return;
                }

                if (importPath === `./${i18nFileName}` || importPath === `./${i18nFileName}.ts`) {
                    return;
                }

                if (exclusions.aliases?.includes(importPath)) {
                    return;
                }

                if (isInstalledPackageImport(importPath, context.filename)) {
                    return;
                }

                if (exclusions.filePathsMatchers) {
                    let filePath = importPath;
                    const filename = context.filename;
                    if (importPath.startsWith('.')) {
                        filePath = path.resolve(path.dirname(filename), importPath);
                    }

                    const isMatch = exclusions.filePathsMatchers.some((matcher) =>
                        filePath.match(matcher),
                    );

                    if (isMatch) {
                        return;
                    }
                }

                context.report({
                    node,
                    message: `${i18nFileName}.ts files can only be imported from the same directory.\nImport translations using "import {} from './${i18nFileName}" syntax.`,
                });
            },
        };
    },
};
