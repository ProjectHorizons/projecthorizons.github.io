import { REPO } from '../base.mjs';

const SYSTEMS = [
    { id: 'windows', name: 'Windows', file: /-windows-x64\.zip$/ },
    { id: 'macos', name: 'macOS', file: /-macOS-arm64\.zip$/ },
    { id: 'linux', name: 'Linux', file: /-linux-x64\.tar\.gz$/ },
    { id: 'android', name: 'Android', file: /-android\.apk$/ },
];

type Release = { tag_name: string; assets: { name: string; size: number; browser_download_url: string }[] };

// The latest release, asked once per build. Without an answer the links go to the releases page.
async function latest(): Promise<Release | null> {
    const token = process.env.GITHUB_TOKEN;
    try {
        const answer = await fetch(`${REPO.replace('github.com', 'api.github.com/repos')}/releases/latest`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (answer.ok) return await answer.json();
        console.warn(`latest release: ${answer.status}`);
    } catch (error) {
        console.warn('latest release:', error);
    }
    return null;
}

const release = await latest();

export const systems = SYSTEMS.map(({ file, ...system }) => {
    const asset = release?.assets.find((a) => file.test(a.name));
    return {
        ...system,
        url: asset?.browser_download_url ?? `${REPO}/releases/latest`,
        about: asset && `Version ${release!.tag_name.replace(/^v/, '')}, ${Math.round(asset.size / 1e6)} MB`,
    };
});
