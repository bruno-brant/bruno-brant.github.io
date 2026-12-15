import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
	// Load Markdown and MDX files in the `src/content/blog/` directory.
	loader: glob({ base: './src/content/blog', pattern: ['**/*.{md,mdx}', '!**/*.draft.{md,mdx}'] }),
	// Type-check frontmatter using a schema
	schema: () =>
		z.object({
			title: z.string(),
			date: z.coerce.date(),
			categories: z.array(z.string()).optional(),
			tags: z.array(z.string()).optional(),
			excerpt_separator: z.string().optional(),
			link: z.string().url().optional(),
		}),
});

const about = defineCollection({
	// Load Markdown and MDX files in the `src/content/about/` directory.
	loader: glob({ base: './src/content/about', pattern: ['**/*.{md,mdx}', '!**/*.draft.{md,mdx}'] }),
	// Type-check frontmatter using a schema
	schema: () =>
		z.object({}),
});

export const collections = { blog, about };
