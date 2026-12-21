import { cp, mkdir } from 'node:fs/promises';

const files = ['index.html', 'css/styles.css', 'css/tva.css', 'js/scripts.js', 'js/data.js', 'js/tva.jsx', 'js/app.js'];
await mkdir('dist', { recursive: true });
await Promise.all(files.map(file => cp(file, 'dist/' + file)));
