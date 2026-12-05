import {mkdir, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';

import {loadProjectConfig} from '../../config/loadProjectConfig';
import {
    collectNamespaces,
    generateTranslationsManifest,
    generateTranslationsTypesContent,
} from '../../generateTranslationsTypes';
import {parseProjectTranslations} from '../../parseProjectTranslations';
import {formatCode, log, toAbsolutePath, toRelativePath} from '../../shared';
import {Commands} from '../constants';
import {Command} from '../types';
import {createCommand} from '../utils';

type Options = {
    path: string;
    output: string;
    typeName: string;
    manifest?: string;
};

const writeOutput = async (path: string, content: string) => {
    const absolutePath = toAbsolutePath(path);

    await mkdir(dirname(absolutePath), {recursive: true});
    await writeFile(absolutePath, content);
};

const runGenerateTypes = async (argv: Options) => {
    const files = await parseProjectTranslations([argv.path]);
    const namespaces = collectNamespaces(files);

    files
        .filter((file) => !file.namespace)
        .forEach((file) => {
            log(`no namespace, skipped: ${toRelativePath(file.filePath)}`);
        });

    const {allowedLocales} = loadProjectConfig();
    const content = generateTranslationsTypesContent(namespaces, {
        typeName: argv.typeName,
        locales: allowedLocales,
    });
    await writeOutput(argv.output, await formatCode(content, toAbsolutePath(argv.output)));

    const keysCount = namespaces.reduce((acc, {messages}) => acc + messages.length, 0);
    log(`${argv.output} generated: ${namespaces.length} namespaces, ${keysCount} keys`);

    if (argv.manifest) {
        const manifest = generateTranslationsManifest(namespaces);
        await writeOutput(argv.manifest, JSON.stringify(manifest, null, 4) + '\n');
        log(`${argv.manifest} generated`);
    }
};

const DESCRIPTION = `Генерирует тип словаря для переводов, которые сервис регистрирует снаружи:
неймспейсы и ключи всех i18n-файлов с namespace в переданной директории,
а также список локалей пакета из allowedLocales конфига.`;

export const generateTypes: Command<Commands.GenerateTypes, Options> = createCommand(() => ({
    command: `${Commands.GenerateTypes} [path]`,
    description: DESCRIPTION,
    options(yargs) {
        yargs
            .positional('path', {
                describe: 'Директория, в которой нужно собрать i18n-файлы',
                default: 'src',
                type: 'string',
                demandOption: false,
            })
            .option('output', {
                alias: 'o',
                describe: 'Путь к генерируемому файлу с типом',
                default: 'src/i18n/translations.generated.ts',
                type: 'string',
            })
            .option('type-name', {
                describe: 'Имя генерируемого типа',
                default: 'PartialTranslations',
                type: 'string',
            })
            .option('manifest', {
                alias: 'm',
                describe: 'Путь к JSON-файлу со списком ключей и исходными текстами',
                type: 'string',
            });
    },
    action(args) {
        return runGenerateTypes(args);
    },
}));
