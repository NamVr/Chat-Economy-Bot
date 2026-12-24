/**
 * @file Pity Shop JSON Database Manager
 * @author Maghish
 * @since 3.2.0
 * @version 3.2.0
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
	getEventsDB,
	saveEventsDB,
	getOrCreateEventUser,
} = require('./events');

const pityShopPath = path.join(process.cwd(), 'database', 'pity-shop.json');
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Atomically writes UTF-8 content to disk via temp file + rename.
 * @param {string} filePath
 * @param {string} content
 */
function atomicWriteFileSync(filePath, content) {
	const dir = path.dirname(filePath);
	fs.mkdirSync(dir, { recursive: true });
	const tmpPath = path.join(
		dir,
		`.${path.basename(filePath)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`,
	);
	try {
		fs.writeFileSync(tmpPath, content, { encoding: 'utf-8' });
		fs.renameSync(tmpPath, filePath);
	} catch (err) {
		try {
			if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
		} catch {
			// Ignore cleanup error
		}
		throw err;
	}
}

/**
 * Default Pity Shop catalog.
 * @returns {import('../../typings').ShopDatabase}
 */
function createDefaultPityShopDB() {
	return [
		{
			name: '$3 Credit',
			price: 160,
			description: 'Redeem for $3 Credit!',
		},
		{
			name: '$5 Credit',
			price: 265,
			description: 'Redeem for $5 Credit!',
		},
		{
			name: '$10 Credit',
			price: 530,
			description: 'Redeem for $10 Credit!',
		},
		{
			name: '$20 Credit',
			price: 1060,
			description: 'Redeem for $20 Credit!',
		},
	];
}

/**
 * Ensures the pity shop database file exists on disk.
 */
function ensurePityShopDBFile() {
	if (!fs.existsSync(pityShopPath)) {
		atomicWriteFileSync(
			pityShopPath,
			JSON.stringify(createDefaultPityShopDB(), null, 2),
		);
	}
}

/**
 * Fetches the live pity shop database.
 * @returns {import('../../typings').ShopDatabase}
 */
function getPityShopDB() {
	ensurePityShopDBFile();

	const jsonString = fs.readFileSync(pityShopPath, { encoding: 'utf-8' });
	const parsed = JSON.parse(jsonString);

	return Array.isArray(parsed) ? parsed : [];
}

/**
 * Writes the pity shop database to disk atomically.
 * @param {import('../../typings').ShopDatabase} shopDB
 * @returns {import('../../typings').ShopDatabase}
 */
function savePityShopDB(shopDB) {
	ensurePityShopDBFile();
	atomicWriteFileSync(pityShopPath, JSON.stringify(shopDB, null, 2));
	return shopDB;
}

/**
 * Purchases an item from the Pity Shop using the user's pity points.
 * @param {string} userId Target Discord user ID.
 * @param {string} itemName Name of the item to purchase.
 * @returns {{ ok: false, reason: 'not_found' | 'insufficient_pity' | 'invalid_item', item?: import('../../typings').ShopItem, available?: number, shortBy?: number } | { ok: true, item: import('../../typings').ShopItem, previousPity: number, remainingPity: number, quantityOwned: number }}
 */
function purchasePityItem(userId, itemName) {
	const shopDB = getPityShopDB();
	const trimmed = typeof itemName === 'string' ? itemName.trim() : '';

	const shopItem =
		shopDB.find((item) => item.name === trimmed) ||
		shopDB.find(
			(item) => item.name.toLowerCase() === trimmed.toLowerCase(),
		);

	if (!shopItem) {
		return { ok: false, reason: 'not_found' };
	}

	if (
		FORBIDDEN_KEYS.has(shopItem.name) ||
		!Number.isSafeInteger(shopItem.price) ||
		shopItem.price < 0
	) {
		return { ok: false, reason: 'invalid_item', item: shopItem };
	}

	const eventsDB = getEventsDB();
	const userStats = getOrCreateEventUser(eventsDB, userId);
	if (
		!userStats.items ||
		typeof userStats.items !== 'object' ||
		Array.isArray(userStats.items)
	) {
		userStats.items = {};
	}

	const previousPity = Number.isFinite(userStats.pity_points)
		? userStats.pity_points
		: 0;
	if (previousPity < shopItem.price) {
		return {
			ok: false,
			reason: 'insufficient_pity',
			item: shopItem,
			available: previousPity,
			shortBy: shopItem.price - previousPity,
		};
	}

	userStats.pity_points = previousPity - shopItem.price;
	const currentQty = Object.prototype.hasOwnProperty.call(
		userStats.items,
		shopItem.name,
	)
		? Number(userStats.items[shopItem.name]) || 0
		: 0;
	userStats.items[shopItem.name] = currentQty + 1;

	saveEventsDB(eventsDB);

	return {
		ok: true,
		item: shopItem,
		previousPity,
		remainingPity: userStats.pity_points,
		quantityOwned: userStats.items[shopItem.name],
	};
}

module.exports = {
	getPityShopDB,
	savePityShopDB,
	purchasePityItem,
};
