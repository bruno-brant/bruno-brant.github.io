/** 
 * @module i18n Tools for dealing with Astro's (poor) i18n support.
 */

import config from "../astro.config.ts";

/** Available locales for the site. */
export const locales = config.i18n?.locales!;
/** The default locale for the site. */
export const defaultLocale = config.i18n?.defaultLocale!;

/** A single locale. */
export type Locale = (typeof locales)[number];

/** Type-guard to check if a value is a valid locale. */
export function isLocale(value: string | undefined): value is Locale {
	// @ts-ignore
	return locales.includes(value);
}

/** 
 * Gets the locale from a path. 
 * @param path The path to extract the locale from.
 * @return The locale if found, otherwise `undefined`.
 * @example
 * ```ts
 * getLocaleFromPath("/en/blog/my-post"); // returns "en"
 * getLocaleFromPath("/pt-br/about"); // returns "pt-br"
 * getLocaleFromPath("/blog/my-post"); // returns undefined
 * ```
 */
export function getLocaleFromPath(path: string): Locale | undefined {
	const [firstSegment] = path.split("/");

	// @ts-ignore
	if (locales.includes(firstSegment)) {
		return firstSegment as Locale;
	}
}

/**
 * Builds a translation table and returns the translation for the given locale.
 * @template T Define here the strings required in the translation table.
 * @param translations The actual object with the translations.
 * @param locale The locale to retrieve translations for.
 * @returns The translations for the given locale.
 * 
 * @example
 * ```ts
 * const t = getTranslation<{
 *     languageName: string;
 *     languageSwitch: string;
 * }>({
 *     "en": {
 *         languageName: "English",
 *         languageSwitch: "read this site in: ",
 *     },
 *     "pt-br": {
 *         languageName: "Português",
 *         languageSwitch: "ler esse site em:",
 *     },
 * 	Astro.currentLocale,
 * );
 */
export function buildTranslations<T extends string[]>(
	translations: Record<(typeof locales)[number], Record<T[number], string>>,
	locale: (typeof locales)[number] | string | undefined,
): Record<T[number], string> {
	return translations[locale as (typeof locales)[number] ?? defaultLocale];
}