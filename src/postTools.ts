/**
 * Tools for handling blog posts, including fetching, processing, and organizing
 * posts by locale.
 */
import { getCollection, type CollectionEntry } from "astro:content";
import { marked } from "marked";
import { defaultLocale, isLocale, type Locale } from "./i18n";

/** Identifier for a blog post that is language neutral. */
export type LocaleNeutralId = string;

/**
 * Get the post excerpt from the content.
 * @param content The 
 * @param excerptSeparator 
 * @returns 
 */
export async function getPostExcerpt(blogPost: CollectionEntry<"blog">): Promise<string> {
	const content = blogPost.body

	if (!content) throw "Post content is empty";

	// Return full content if no excerpt separator defined
	if (!blogPost.data.excerpt_separator) {
		console.warn(`No excerpt_separator defined in post '${blogPost.id}'. Using full content as excerpt.`);
		return await marked(blogPost.body ?? "");
	}

	// Remove frontmatter if present
	const bodyContent = content.replace(/^---[\s\S]*?---/, "").trim();

	// Find the excerpt separator
	const separatorIndex = bodyContent.indexOf(blogPost.data.excerpt_separator);

	if (separatorIndex !== -1) {
		// Return everything before the separator
		const excerpt = bodyContent.substring(0, separatorIndex).trim();
		return await marked(excerpt)
	} else {
		console.error(`Excerpt separator '${blogPost.data.excerpt_separator}' not found in post '${blogPost.id}'`);
		return await marked(bodyContent);
	}
}

/**
 * An enhanced blog post with additional optional properties.
 */
export type EnhancedBlogPost = CollectionEntry<"blog"> & Partial<{
	/** The excerpt of the blog post in HTML format */
	excerptHtml: string;
	/** The localized URL of the blog post */
	localizedUrl: string;
}>;

/**
 * A blog post grouped by its locale-neutral ID, containing versions for each locale.
 */
type BlogPostByLocale = {
	localeNeutralId: LocaleNeutralId;
	blogPost: Record<Locale, EnhancedBlogPost>;
};

/**
 * Gets the url for a blog post in the specified locale.
 * @param blogPost The blog post entry.
 * @param currentLocale The current locale
 * @returns 
 */
export function getPostUrl(blogPost: CollectionEntry<"blog">, currentLocale: Locale): string {
	const parts = blogPost.id.split("/");
	
	// Remove the locale part (if present)
	if (isLocale(parts[0])) {
		parts.shift();
	}

	const slug = parts.join("/");

	return `/${currentLocale}/blog/${slug}`;
};

/** Gets the blog post collection, already split by Locale, and sorted by id */
export async function getBlogCollection(currentLocale: Locale): Promise<BlogPostByLocale[]> {
	const allPosts = (await getCollection("blog"))
		// Group by id (without language)
		.reduce(
			(previousValue, currentValue) => {
				const [locale, ...slugs] = currentValue.id.split("/");
				const neutralId = slugs.join("/");

				if (!isLocale(locale)) {
					console.warn(`Unknown locale '${locale}' in post id '${currentValue.id}'`);
					return previousValue;
				}

				if (!previousValue[neutralId]) {
					previousValue[neutralId] = {
						localeNeutralId: neutralId,
						blogPost: {} as Record<Locale, EnhancedBlogPost>,
					};
				}

				previousValue[neutralId].blogPost[locale] = currentValue;

				return previousValue;
			},
			{} as Record<LocaleNeutralId, BlogPostByLocale>,
		);

	const postList: BlogPostByLocale[] = await Promise.all(Object.values(allPosts)
		// Posts without a translation for this locale are not listed in it
		.filter((post) => post.blogPost[currentLocale])
		// Sort posts by date (newest first)`- use the DEFAULT_LOCALE dates
		.toSorted(
			(a, b) =>
				(b.blogPost[defaultLocale].data.date.valueOf() ?? 0) -
				(a.blogPost[defaultLocale].data.date.valueOf() ?? 0),
		)
		.map(async (post) => {
			// For each locale, add excerptHtml and localizedUrl
			for (const [locale, postForLocale] of Object.entries(post.blogPost)) {
				if (!isLocale(locale)) {
					console.error(`Unknown locale '${locale}' in post id '${post.localeNeutralId}'`);
					return post;
				}

				post.blogPost[locale] = {
					...postForLocale,
					excerptHtml: await getPostExcerpt(postForLocale),
					localizedUrl: getPostUrl(postForLocale, currentLocale),
				}
			}

			return post;
		}));

	return postList;
}

export function slugify(text: string): string {
	return text
		.toLowerCase()
		.replace(/[^\w\s-]/g, "")
		.replace(/[\s_-]+/g, "-")
		.replace(/^-+|-+$/g, "");
}