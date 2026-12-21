import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const catalog = { window: {} };
runInNewContext(await readFile('js/data.js', 'utf8'), catalog, { timeout: 1000 });
const marvel = new Map(catalog.window.categoryImages.Marvels.map(url => {
    const image = new URL(url);
    return [image.origin + image.pathname, url];
}));
if (marvel.size < 8) throw new Error('At least eight Marvel poster designs are required.');
await mkdir('netlify/generated', { recursive: true });
await writeFile('netlify/generated/marvel-posters.json', JSON.stringify([...marvel.values()]));

const files = ['index.html', 'css/styles.css', 'css/tva.css', 'js/scripts.js', 'js/data.js', 'js/tva.jsx', 'js/app.js', 'assets/loki-card-artwork.png'];
await mkdir('dist', { recursive: true });
await Promise.all(files.map(file => cp(file, 'dist/' + file)));
