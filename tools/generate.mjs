// Writes the Luau reference from the type files mods are written with (modkit/types in Horizons). Run before each dev and build.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO } from '../base.mjs';

const site = dirname(dirname(fileURLToPath(import.meta.url)));
// A checkout of Horizons
const horizons = process.env.HORIZONS ?? join(site, 'horizons');
const out = join(site, 'src/content/docs');
const blob = `${REPO}/blob/main/`;

// ---- Luau's own parser ---------------------------------------------------------------------------------------------

const LUAU = '0.751';
const [asset, sha256, exe] = {
    win32: ['luau-windows.zip', '07381c4c45006cbf4e26082729163ad89a7dea41430430c5dbb1322ab99e1752', 'luau-ast.exe'],
    darwin: ['luau-macos.zip', '446153455a46a700fd7edecb3b73df98e773735d4fb8fee7bc50c6af308d7091', 'luau-ast'],
    linux: ['luau-ubuntu.zip', '5078ded062b0fbc9a9250974b4bcaa6cd10886c24ca4cefa75ef6ab6bd4af1e9', 'luau-ast'],
}[process.platform];

async function parser() {
    const folder = join(site, '.cache', `luau-${LUAU}`);
    const path = join(folder, exe);
    if (existsSync(path)) return path;
    const answer = await fetch(`https://github.com/luau-lang/luau/releases/download/${LUAU}/${asset}`);
    if (!answer.ok) throw new Error(`${asset}: ${answer.status}`);
    const zip = Buffer.from(await answer.arrayBuffer());
    assert.equal(createHash('sha256').update(zip).digest('hex'), sha256, asset);
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, asset), zip);
    if (process.platform === 'linux') execFileSync('unzip', ['-oq', asset], { cwd: folder });
    else {
        // Git Bash puts a tar that does not read zips first
        const tar = process.platform === 'win32' ? join(process.env.SystemRoot, 'System32/tar.exe') : 'tar';
        execFileSync(tar, ['-xf', asset], { cwd: folder });
    }
    if (process.platform !== 'win32') chmodSync(path, 0o755);
    return path;
}

const luauAst = await parser();

function parse(file) {
    const path = join(horizons, 'modkit/types', file);
    const lines = readFileSync(path, 'utf8').split(/\r?\n/);
    const { root: tree } = JSON.parse(execFileSync(luauAst, [path], { maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'inherit'] }));
    const source = (node) => {
        const [from, to] = node.location.split(' - ').map((at) => at.split(',').map(Number));
        const text = lines.slice(from[0], to[0] + 1);
        text[text.length - 1] = text[text.length - 1].slice(0, to[1]);
        text[0] = text[0].slice(from[1]);
        return text.join(' ').replace(/\s+/g, ' ');
    };
    // The --- lines above it
    const doc = (node) => {
        const found = [];
        for (let i = Number(node.location.split(',')[0]) - 1; /^\s*---/.test(lines[i] ?? ''); i--)
            found.unshift(lines[i].replace(/^\s*--- ?/, ''));
        return found.join('\n');
    };
    const aliases = new Map(tree.body.filter((s) => s.type === 'AstStatTypeAlias').map((s) => [s.name, s]));
    const result = tree.body.at(-1).type === 'AstStatReturn' ? tree.body.at(-1).list[0].annotation : null;
    return { tree, source, doc, aliases, result };
}

const partsOf = (type) => (type.type === 'AstTypeIntersection' ? type.types : [type]);
const propsOf = (type) => partsOf(type).filter((t) => t.type === 'AstTypeTable').flatMap((t) => t.props);

// ---- types as text -------------------------------------------------------------------------------------------------

const pages = new Map(); // what a type's name links to
const slug = (name) => name.toLowerCase();
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function tidy(type) {
    let text = type.replace(/\b(types|classes|screen|ui|struct|events|pages|tables)\.(?=[A-Z])/g, '');
    for (let before; before !== text; ) {
        before = text;
        text = text.replace(/\{ _address: number, \[number\]: ([^{}]+|\{[^{}]*\}) \}/g, '{ $1 }').replace(/_address: number, /g, '');
    }
    return text;
}

const link = (type, own) =>
    escape(tidy(type)).replace(/(["`]).*?\1|\b[A-Z]\w*\b/g, (word) => {
        const to = own?.has(word) ? `#${slug(word)}` : pages.get(word);
        return to ? `<a href="${to}">${word}</a>` : word;
    });

// A function's arguments and result: "(item: string, count: number?) -> number"
function signature(type, source, own, method) {
    let names = type.argNames.map((n) => n?.name);
    let args = type.argTypes.types.map((t) => link(source(t), own));
    if (method) [names, args] = [names.slice(1), args.slice(1)];
    args = args.map((a, i) => (names[i] && names[i] !== '_' ? `<b>${names[i]}</b>: ${a}` : a));
    if (type.argTypes.tailType) args.push(`...${link(source(type.argTypes.tailType).replace(/^\.\.\./, ''), own)}`);
    const result = source(type.returnTypes);
    return `(${args.join(', ')})${result === '()' ? '' : ` <i>-&gt;</i> ${link(result, own)}`}`;
}

// ---- pages ---------------------------------------------------------------------------------------------------------

function write(path, front, body) {
    const file = join(out, path);
    mkdirSync(dirname(file), { recursive: true });
    const head = Object.entries(front).map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
    writeFileSync(file, `---\n${head.join('\n')}\n---\n\n${body.trim()}\n`);
}

const rows = (list) => `<dl class="fields">\n${list.map(([name, type]) => `<dt>${name}</dt><dd>${type}</dd>`).join('\n')}\n</dl>`;
const nameList = (names) => `<ul class="names">${names.map((n) => `<li>${n}</li>`).join('')}</ul>`;
// Below the guides in the search
const aside = (body) => `<div data-pagefind-weight="0.2">\n\n${body}\n\n</div>`;
const code = (html) => `<p class="sig"><code>${html}</code></p>`;

// A function or value of a module or an object, with its own heading
function member(prop, file, own, owner) {
    const { source, doc } = file;
    const type = prop.propType;
    let name = `${owner}.${prop.name}`;
    let text;
    if (type.type === 'AstTypeFunction') {
        const method = type.argNames[0]?.name === 'self';
        if (method) name = `${owner}:${prop.name}`;
        text = name + signature(type, source, own, method);
    } else text = `${name}: ${link(source(type), own)}`;
    return [`### ${name}`, code(text), doc(prop)].join('\n\n');
}

function aliasPage(alias, file, own) {
    const { source, doc } = file;
    const props = propsOf(alias.value);
    const has = partsOf(alias.value).filter((t) => t.type === 'AstTypeReference').map((t) => link(source(t), own));
    const body = [`## ${alias.name}`, doc(alias)];
    if (has.length && props.length) body.push(`Has all of ${has.join(' and ')}, and:`);
    if (!props.length) body.push(code(link(source(alias.value), own)));
    else if (props.some((p) => doc(p) && doc(p) !== doc(alias))) body.push(...props.map((p) => member(p, file, own, slug(alias.name))));
    else body.push(rows(props.map(({ name, propType: type }) => [name, type.type === 'AstTypeFunction'
        ? signature(type, source, own, type.argNames[0]?.name === 'self') : link(source(type), own)])));
    return body.join('\n\n');
}

// A library: what it returns, then its types
function modulePage(name, title, description, guide, file, others = []) {
    const files = [file, ...others];
    const own = new Set(files.flatMap((f) => [...f.aliases.values()].filter((a) => a.exported).map((a) => a.name)));
    const body = [`\`\`\`lua\nlocal ${name} = require("${title}")\n\`\`\``, guide, '## Functions'];
    for (const prop of file.result.props) body.push(member(prop, file, own, name));
    for (const f of files) for (const a of f.aliases.values()) if (a.exported) body.push(aliasPage(a, f, own));
    write(`reference/${name}.md`, { title, description, editUrl: `${blob}modkit/types/acnh/${name === 'acnh' ? 'init' : name}.luau` }, body.join('\n\n'));
}

function reference() {
    const types = parse('acnh/types.luau');
    const classes = parse('acnh/classes.luau');
    const tables = parse('acnh/tables.luau');
    const events = parse('acnh/events.luau');
    const api = Object.fromEntries(['init', 'ui', 'page', 'screen', 'phone'].map((f) => [f, parse(`acnh/${f}.luau`)]));
    const globals = parse('globals.d.luau');
    const url = (path) => `/reference/${path}/`;
    const guide = (name) => `/luau/${name}/`;

    const names = classes.aliases.get('Types').value.props.map((p) => p.name);
    const isHelper = /(Functions|State|Run|Exit|Panes)$/;
    const values = [...types.aliases.values()].filter(
        (a) => a.exported && a.value.type === 'AstTypeUnion' && !names.includes(a.name) && !isHelper.test(a.name));
    const rowTypes = [...tables.aliases.values()].filter((a) => a.name.endsWith('Row'));
    assert(names.length > 1500 && rowTypes.length > 200, 'the type files are not as they were');
    const slugs = names.map(slug);
    assert.equal(new Set(slugs).size, slugs.length, 'two classes have the same address');

    for (const name of names) pages.set(name, url(`classes/${slug(name)}`));
    for (const { name } of values) pages.set(name, `${url('classes')}#${slug(name)}`);
    for (const { name } of rowTypes) pages.set(name, url(`tables/${slug(name.slice(0, -3))}`));
    for (const [file, page] of [['page', 'ui'], ['ui', 'ui'], ['screen', 'screen'], ['init', 'acnh'], ['phone', 'phone']])
        for (const a of api[file].aliases.values()) if (a.exported && !pages.has(a.name)) pages.set(a.name, `${url(page)}#${slug(a.name)}`);
    for (const [name, page] of [['Types', 'classes'], ['Actions', 'events'], ['Queries', 'events'], ['Pages', 'classes'], ['Tables', 'tables']])
        pages.set(name, url(page));

    modulePage('acnh', '@acnh', 'The save, the world, items, villagers and the game\'s classes.',
        `The guides to [players and villagers](${guide('players-and-villagers')}) and [items](${guide('items')}) use it.`, api.init);
    modulePage('ui', '@acnh/ui', 'The game\'s pages, layouts, menus and map.',
        `The guide to [the game's pages](${guide('pages')}) uses it.`, api.ui, [api.page]);
    modulePage('screen', '@acnh/screen', 'Screens of your own, and questions to the player.',
        `The guide to [your own screens](${guide('screens')}) uses it.`, api.screen);
    modulePage('phone', '@acnh/phone', 'Apps for the NookPhone.', `The guide to [phone apps](${guide('phone')}) uses it.`, api.phone);

    // luau-ast writes a global's type over the kind of statement it is
    for (const global of globals.tree.body.filter((s) => typeof s.type === 'object')) {
        const id = global.name;
        const [extra, about] = {
            game: [['Setting', 'Scope', 'Pointer'], `The guide to [settings and saved data](${guide('settings-and-data')}) uses it.`],
            mem: [['Kind', 'Pointer'], `[The game's classes](${url('classes')}) have names for most of the game's memory. This is for the rest.`],
            overlay: [[], `[Your first mod](${guide('first-mod')}#debug-it) has an example.`],
        }[id];
        const own = new Set(extra);
        const body = [about, '## Functions', ...propsOf(global.type).map((p) => member(p, globals, own, id)), ...extra.map((e) => aliasPage(globals.aliases.get(e), globals, own))];
        write(`reference/${id}.md`, { title: id, description: globals.doc(global), editUrl: `${blob}modkit/types/globals.d.luau` }, body.join('\n\n'));
    }

    // ---- classes
    const pageProps = new Set(propsOf(types.aliases.get('PageBase').value).map((p) => p.name));
    const kinds = { Save: [], Pages: [], Sequences: [], Controls: [], Actors: [], Others: [] };
    // A class as its own type has it, without what it is based on
    const isCall = (p) => p.propType.type === 'AstTypeFunction';
    const { source } = types;
    const shapes = new Map(names.map((name) => {
        const { value } = types.aliases.get(name);
        const bases = partsOf(value).filter((t) => t.type === 'AstTypeReference').map((t) => t.name);
        let props = propsOf(value).filter((p) => p.name !== '_address');
        // Pages that have functions of their own list PageBase's again
        if (name !== 'PageBase' && [...pageProps].every((p) => p === '_address' || props.some((q) => q.name === p))) {
            bases.push('PageBase');
            props = props.filter((p) => !pageProps.has(p.name));
        }
        const isMethod = (p) => p.propType.argTypes.types[0] && ['any', name].includes(source(p.propType.argTypes.types[0]));
        // As they are called: wallet.total(player), player:hold(item)
        const call = (p) => [`${isMethod(p) ? ':' : '.'}${p.name}`, signature(p.propType, source, null, isMethod(p))];
        return [name, { bases, calls: props.filter(isCall), call, fields: props.filter((p) => !isCall(p)).map((p) => [p.name, link(source(p.propType))]) }];
    }));
    const above = (name) => shapes.get(name).bases.filter((b) => shapes.has(b)).flatMap((b) => [b, ...above(b)]);
    const to = (name) => `<a href="${pages.get(name)}">${name}</a>`;

    for (const name of names) {
        const { calls, call, fields } = shapes.get(name);
        const bases = [...new Set(above(name))];
        const hooks = new Map(propsOf(types.aliases.get(`${name}Functions`)?.value ?? { type: '' }).map((p) => [p.name, p.propType]));
        const isHooked = (p) => hooks.get(p.name)?.type === 'AstTypeIntersection';
        const body = [`\`acnh.types.${name}\`, one of [the game's classes](${url('classes')}).${bases.length ? ` It is based on ${bases.map(to).join(shapes.get(name).bases.length > 1 ? ' and ' : ', which is based on ')}.` : ''}`];
        if (fields.length) body.push('## Fields', rows(fields));
        const hooked = calls.filter(isHooked);
        const plain = calls.filter((p) => !isHooked(p));
        if (hooked.length) body.push('## Functions', rows(hooked.map(call)));
        if (plain.length) body.push('## Functions without hooks', rows(plain.map(call)));
        const states = [...hooks].filter(([, t]) => t.type === 'AstTypeReference' && /(Run|Exit)$/.test(t.name)).map(([n]) => n);
        const state = types.aliases.get(`${name}State`);
        const stateNames = state?.value.types?.filter((t) => t.type === 'AstTypeSingletonString').map((t) => t.value);
        if (stateNames?.length) body.push('## States', nameList(stateNames));
        if (states.length) body.push('## Functions of its states', nameList(states));
        const panes = types.aliases.get(`${name}Panes`);
        if (panes && propsOf(panes.value).length) body.push('## Panes', rows(propsOf(panes.value).map((p) => [p.name, link(source(p.propType))])));
        const inherited = bases.filter((b) => shapes.get(b).fields.length || shapes.get(b).calls.length);
        if (body.length === 1 && !inherited.length) body.push('None of its fields or functions are known yet.');
        // Open where the page has nothing of its own. Search finds them on the page of the class they are from
        inherited.forEach((b, i) => body.push(`<details data-pagefind-ignore${body.length === 1 && i === 0 ? ' open' : ''}><summary>From ${b}</summary>\n\n${
            rows([...shapes.get(b).fields, ...shapes.get(b).calls.map(shapes.get(b).call)])}\n\n</details>`));
        write(`reference/classes/${slug(name)}.md`, {
            title: name, description: `Fields and functions of ${name}, one of the game's classes.`, editUrl: false, tableOfContents: false, prev: false, next: false,
        }, aside(body.join('\n\n')));
        const kind = /^Save/.test(name) ? 'Save' : /Page(Base)?$/.test(name) ? 'Pages' : /Seq$/.test(name) ? 'Sequences'
            : /(Ctrl|Parts)$/.test(name) ? 'Controls' : /Actor/.test(name) ? 'Actors' : 'Others';
        kinds[kind].push(name);
    }
    const list = (items) => `<ul class="names">${items.map((n) => `<li><a href="${pages.get(n) ?? pages.get(`${n}Row`)}">${n.replace(/(?<=[a-z0-9_])(?=[A-Z])/g, '<wbr>')}</a></li>`).join('')}</ul>`;
    write('reference/classes/index.md', { title: 'Classes', description: 'The game\'s classes, as acnh.types has them.', editUrl: false }, [
        'What `acnh.types` has. A view\'s fields read and write the game\'s memory, and its functions call the game. Arrays count from 0.',
        'Functions take `:before`, `:after`, `:replace` and `:during`, and so do the functions of states. [Hooks and types](' + `/luau/hooks/` + ') shows how.',
        'A function with a dot, such as `.total` of `Wallet`, is called on the class: `acnh.types.Wallet.total(…)`. One with a colon is called on an object of it: `player:hold(…)`.',
        'A name with an offset in it, such as `ptr10` or `flag568`, is not known yet. It can be renamed once it is.',
        ...Object.entries(kinds).flatMap(([kind, of]) => [`## ${kind}`, list(of)]),
        '## Values', 'The names a field of these types has. A value with no name is a number.',
        ...values.flatMap((a) => [`### ${a.name}`, code(link(types.source(a.value)))]),
    ].join('\n\n'));

    // ---- tables
    for (const a of rowTypes)
        write(`reference/tables/${slug(a.name.slice(0, -3))}.md`, {
            title: a.name.slice(0, -3), description: `Columns of ${a.name.slice(0, -3)}, one of the game's tables.`, editUrl: false, tableOfContents: false, prev: false, next: false,
        }, aside(`One of [the game's tables](${url('tables')}).\n\n\`\`\`lua\nlocal row = tables.${a.name.slice(0, -3)}[0]\n\`\`\`\n\n## Columns\n\n${rows(propsOf(a.value).filter((p) => p.name !== '_address').map((p) => [p.name, link(tables.source(p.propType))]))}`));
    write('reference/tables/index.md', { title: 'Tables', description: 'The game\'s parameter tables and their columns.', editUrl: false }, [
        '```lua\nlocal tables = require("@acnh/tables")\n\nlocal row = tables.ItemParam:find("UniqueID", 2213)\nprint(row.Label, row.Price)\n```',
        'Rows count from 0. What a mod writes in one stays until the game closes.',
        list(rowTypes.map((a) => a.name.slice(0, -3))),
    ].join('\n\n'));

    // ---- events
    const of = (name) => propsOf(events.aliases.get(name).value).map((p) => p.name);
    write('reference/events.md', { title: 'Actions and queries', description: 'What the game\'s events do and ask.', editUrl: false }, [
        '```lua\nacnh.actions.ShopBuyDone.start:after(function(action)\n    print("bought something")\nend)\n```',
        `An action has \`isAtOnce\`, \`start\`, \`update\`, \`stop\` and \`run\`. A query has \`ask\`, which returns a number. All of them take hooks, and \`get(name)\` and \`set(name, value)\` are their parameters. [Find a name](${guide('find-names')}#an-event-and-its-parameters) shows how to list those.`,
        '## Actions', nameList(of('Actions')), '## Queries', nameList(of('Queries')),
    ].join('\n\n'));
    return names.length;
}

assert.equal(tidy('{ _address: number, [number]: types.SaveMemory }?'), '{ SaveMemory }?');

rmSync(join(out, 'reference'), { recursive: true, force: true });
console.log(`reference: ${reference()} classes`);
