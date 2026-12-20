/**
 * @file Object Comparer
 * @author Naman Vrati
 * @since 3.1.0
 * @version 3.1.0
 */

/**
 * Changelog Sub (Specific) Object.
 * @typedef {Object} ChangelogSpecificObject
 * @property {string | number} newValue
 * @property {string | number} oldValue
 */

function internalCompare(
	oldObj = {},
	newObj = {},
	id,
	type,
	internalChanges = [],
) {
	const keys = new Set([
		...Object.keys(oldObj || {}),
		...Object.keys(newObj || {}),
	]);

	for (const property of keys) {
		const oldVal =
			oldObj && Object.prototype.hasOwnProperty.call(oldObj, property)
				? oldObj[property]
				: undefined;
		const newVal =
			newObj && Object.prototype.hasOwnProperty.call(newObj, property)
				? newObj[property]
				: undefined;

		if (
			(typeof newVal === 'object' && newVal !== null) ||
			(typeof oldVal === 'object' && oldVal !== null)
		) {
			internalCompare(
				typeof oldVal === 'object' && oldVal !== null ? oldVal : {},
				typeof newVal === 'object' && newVal !== null ? newVal : {},
				id,
				type,
				internalChanges,
			);
		} else if (oldVal !== newVal) {
			if (type === 'user') {
				internalChanges.push({
					property: property,
					type: type,
					userId: id,
					name: property,
					newValue: newVal,
					oldValue: oldVal,
				});
			} else {
				internalChanges.push({
					property: property,
					type: type,
					name: id,
					newValue: newVal,
					oldValue: oldVal,
				});
			}
		}
	}

	if (internalChanges.length === 0) {
		return null;
	}

	return internalChanges;
}

function objectComparer(oldObj, newObj, type) {
	const changes = [];
	const oldArr = Array.isArray(oldObj) ? oldObj : [];
	const newArr = Array.isArray(newObj) ? newObj : [];

	const idKey = type === 'user' ? 'user_id' : 'name';
	const oldMap = new Map();
	for (const item of oldArr) {
		if (item && typeof item === 'object' && item[idKey] !== undefined) {
			oldMap.set(item[idKey], item);
		}
	}

	const seenIds = new Set();
	for (const item of newArr) {
		if (typeof item === 'object' && item !== null) {
			const id = item[idKey];
			seenIds.add(id);
			const prev = oldMap.get(id) || {};
			const internalChanges = internalCompare(prev, item, id, type);
			if (internalChanges !== null) {
				changes.push(...internalChanges);
			}
		}
	}

	for (const [id, oldItem] of oldMap.entries()) {
		if (!seenIds.has(id)) {
			const internalChanges = internalCompare(oldItem, {}, id, type);
			if (internalChanges !== null) {
				changes.push(...internalChanges);
			}
		}
	}

	return changes;
}

/**
 * @description Compares two objects and return changes.
 */
module.exports = objectComparer;
