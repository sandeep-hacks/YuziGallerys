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

const files = ['css/styles.css', 'css/tva.css', 'js/scripts.js', 'js/data.js', 'js/card-catalog.js', 'js/tva.jsx', 'js/card-shop.jsx', 'js/poster-shop.jsx', 'js/app.js', 'assets', 'qr.jpg'];
await mkdir('dist', { recursive: true });
await Promise.all(files.map(file => cp(file, 'dist/' + file, { recursive: true })));

const site = new URL(process.env.URL || 'https://yuzigallery.netlify.app').origin;
const product = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Loki TVA ID Card',
    description: 'Choose a ready-made Loki Edition or a PVC TVA card with your own portrait. Add more cards or four-poster Marvel packs to reach the ₹170 minimum order.',
    image: [site + '/assets/loki-card-artwork.png'],
    offers: {
        '@type': 'Offer',
        url: site + '/',
        priceCurrency: 'INR',
        price: 130,
        availability: 'https://schema.org/InStock',
        seller: { '@type': 'Organization', name: 'Yuzi Gallery' }
    }
};
const pages = [
    {
        path: '/',
        title: 'TVA and Oscorp ID Cards in India | Yuzi Gallery',
        heading: 'Shop TVA and Oscorp collector cards.',
        description: 'Shop Loki TVA, custom photo and Spider-Man-inspired Oscorp ID cards. Cards cost ₹130 and Marvel poster packs cost ₹40. Minimum order ₹170.',
        image: product.image[0],
        imageAlt: 'Front and back of the copper Loki TVA ID card',
        otherPath: '/posters/',
        otherLabel: 'Shop anime, Marvel and wall posters',
        product
    },
    {
        path: '/posters/',
        title: 'Anime, Marvel & Wall Posters Online in India | Yuzi Gallery',
        heading: 'Anime, Marvel & Wall Posters',
        description: 'Shop wall posters in India at Yuzi Gallery. Explore anime, Marvel, gaming and sports prints, or order a custom poster.',
        image: 'https://ik.imagekit.io/gbhkmaml0k/posters-cover-image.png',
        imageAlt: 'Yuzi Gallery wall poster collection',
        otherPath: '/',
        otherLabel: 'Shop Loki and custom-photo TVA cards'
    }
];

const template = await readFile('index.html', 'utf8');
const html = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
await mkdir('dist/posters', { recursive: true });
for (const page of pages) {
    const url = site + page.path;
    const metadata = [
        `<title>${html(page.title)}</title>`,
        `<meta name="description" content="${html(page.description)}">`,
        `<link rel="canonical" href="${url}">`,
        '<meta property="og:site_name" content="Yuzi Gallery">',
        '<meta property="og:type" content="website">',
        `<meta property="og:title" content="${html(page.title)}">`,
        `<meta property="og:description" content="${html(page.description)}">`,
        `<meta property="og:url" content="${url}">`,
        `<meta property="og:image" content="${page.image}">`,
        `<meta property="og:image:alt" content="${html(page.imageAlt)}">`,
        '<meta name="twitter:card" content="summary_large_image">'
    ];
    if (page.product) {
        metadata.push(`<script type="application/ld+json">${JSON.stringify(page.product)}</script>`);
    }
    const intro = `<main style="max-width:40rem;margin:2rem auto;padding:0 1rem">
        <h1 style="font-size:2rem;font-weight:bold">${html(page.heading)}</h1>
        <p>${html(page.description)}</p>
        ${page.product ? `<p>₹${page.product.offers.price}</p>` : ''}
        <p><a href="${page.otherPath}" style="text-decoration:underline">${html(page.otherLabel)}</a></p>
        <noscript><p>Enable JavaScript to shop and place an order.</p></noscript>
    </main>`;
    const output = template
        .replace(/<!-- storefront-metadata -->[\s\S]*?<!-- \/storefront-metadata -->/, metadata.join('\n    '))
        .replace('<!-- storefront-intro -->', intro);
    await writeFile(`dist${page.path}index.html`, output);
}

const sitemap = pages.map(page => `    <url><loc>${site}${page.path}</loc></url>`).join('\n');
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap}\n</urlset>\n`);
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
