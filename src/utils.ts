/**
 * @module utils Utility functions for the project.
 * 
 * @remarks While I hate a generic named module file, 
 * this is a collection of various utility functions that don't fit
 * well into other specific modules.
 */

/**
 * Check if the given index is the last index of the array.
 * 
 * @param array The array to check against.
 * @param index The index of the item to check.
 * @returns True if the index is the last index of the array, false otherwise.
 */
export function isLast(array: unknown[], index: number): boolean {
	return index === array.length - 1;
}

/**
 * Group an array of items by a key.
 * @param list The list of items to group.
 * @param getKey A function that extracts the key from each item.
 * @returns A map where the keys are the result of `getKey` and the values are arrays of items.
 */
export function groupBy<T, K>(list: T[], getKey: (item: T) => K): Map<K, T[]> {
	const map = new Map<K, T[]>();
	for (const item of list) {
		const key = getKey(item);
		const group = map.get(key);
		if (group) {
			group.push(item);
		} else {
			map.set(key, [item]);
		}
	}
	return map;
}
