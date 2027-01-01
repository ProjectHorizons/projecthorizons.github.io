import { satteri } from '@astrojs/markdown-satteri';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import linksValidator from 'starlight-links-validator';
import sidebarTopics from 'starlight-sidebar-topics';
import { REPO, SITE, SITE_REPO } from './base.mjs';

const pages = (folder, names) => names.map((name) => `${folder}/${name}`);

export default defineConfig({
    site: SITE,
    trailingSlash: 'always',
    markdown: { processor: satteri({ features: { smartPunctuation: false } }) }, // as the titles and the landing page
    integrations: [
        starlight({
            title: 'Project Horizons',
            logo: { src: './public/icon.png', alt: '' },
            favicon: '/icon.png',
            customCss: ['@fontsource-variable/nunito', '@fontsource/zilla-slab/700.css', './src/styles/docs.css'],
            components: { PageTitle: './src/components/PageTitle.astro' },
            editLink: { baseUrl: `${SITE_REPO}/edit/main/` },
            social: [
                { icon: 'discord', label: 'Discord', href: 'https://discord.gg/BfkxwynZBM' },
                { icon: 'github', label: 'GitHub', href: REPO },
            ],
            expressiveCode: {
                themes: ['night-owl'],
                defaultProps: { overridesByLang: { 'sh,bash,powershell': { frame: 'none' } } },
                styleOverrides: {
                    borderRadius: '14px',
                    borderColor: 'transparent',
                    codeBackground: 'var(--code)',
                    frames: {
                        shadowColor: 'transparent',
                        editorTabBarBackground: 'var(--code)',
                        editorActiveTabBackground: 'var(--code)',
                        editorActiveTabIndicatorTopColor: 'transparent',
                        editorActiveTabIndicatorBottomColor: 'var(--bar)',
                    },
                },
            },
            head: [
                { tag: 'meta', attrs: { property: 'og:image', content: `${SITE}/og.jpg` } },
                { tag: 'meta', attrs: { property: 'og:image:alt', content: 'The Project Horizons ticket over an island beach' } },
            ],
            plugins: [
                linksValidator({ exclude: ['/'] }), // the landing page is not Starlight's
                sidebarTopics(
                    [
                        {
                            label: 'Play',
                            link: '/play/install/',
                            items: pages('play', ['install', 'android', 'settings', 'saves', 'mods', 'online', 'local-play', 'troubleshooting', 'credits']),
                        },
                        {
                            label: 'Write a mod',
                            link: '/luau/first-mod/',
                            items: pages('luau', ['first-mod', 'hooks', 'find-names', 'settings-and-data', 'players-and-villagers', 'items', 'screens', 'phone', 'pages']),
                        },
                        {
                            id: 'reference',
                            label: 'Luau reference',
                            link: '/reference/acnh/',
                            items: [
                                { label: 'Libraries', items: pages('reference', ['acnh', 'ui', 'screen', 'phone']) },
                                { label: 'Always there', items: pages('reference', ['game', 'mem', 'overlay']) },
                                { label: "The game's own", items: pages('reference', ['classes', 'tables', 'events']) },
                            ],
                        },
                    ],
                    { topics: { reference: ['/reference/**'] } },
                ),
            ],
        }),
    ],
});
