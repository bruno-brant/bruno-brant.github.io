import { getCollection } from 'astro:content';

export async function GET(context) {
	const blogPosts = await getCollection('blog');
	const aboutPages = await getCollection('about');
	
	const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${blogPosts
	.map((post) => {
		const [locale, ...slugs] = post.id.split('/');
		const slug = slugs.join('/');
		return `  <url>
    <loc>${context.site}${locale}/blog/${slug}</loc>
    <lastmod>${post.data.date.toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>`;
	})
	.join('\n')}
${aboutPages
	.map((page) => {
		const [locale, ...slugs] = page.id.split('/');
		return `  <url>
    <loc>${context.site}${locale}/about</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.3</priority>
  </url>`;
	})
	.join('\n')}
  <url>
    <loc>${context.site}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;

	return new Response(sitemap, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
		},
	});
}
