/**
 * @file Pity Shop JSON Database Manager
 * @author Maghish
 * @since 3.2.0
 * @version 3.2.0
 */

const fs = require('fs');
const path = require('path');
const {
	getEventsDB,
	saveEventsDB,
	getOrCreateEventUser,
} = require('./events');

const pityShopPath = path.join(process.cwd(), 'database', 'pity-shop.json');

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
		fs.mkdirSync(path.dirname(pityShopPath), { recursive: true });
		fs.writeFileSync(
			pityShopPath,
			JSON.stringify(createDefaultPityShopDB(), null, 2),
			{ encoding: 'utf-8' },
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
 * Writes the pity shop database to disk.
 * @param {import('../../typings').ShopDatabase} shopDB
 * @returns {import('../../typings').ShopDatabase}
 */
function savePityShopDB(shopDB) {
	ensurePityShopDBFile();
	fs.writeFileSync(pityShopPath, JSON.stringify(shopDB, null, 2), {
		encoding: 'utf-8',
	});
	return shopDB;
}

/**
 * Purchases an item from the Pity Shop using the user's pity points.
 * @param {string} userId Target Discord user ID.
 * @param {string} itemName Name of the item to purchase.
 * @returns {{ ok: false, reason: 'not_found' | 'insufficient_pity', item?: import('../../typings').ShopItem, available?: number, shortBy?: number } | { ok: true, item: import('../../typings').ShopItem, previousPity: number, remainingPity: number, quantityOwned: number }}
 */
function purchasePityItem(userId, itemName) {
	const shopDB = getPityShopDB();
	const trimmed = itemName.trim();

	const shopItem =
		shopDB.find((item) => item.name === trimmed) ||
		shopDB.find(
			(item) => item.name.toLowerCase() === trimmed.toLowerCase(),
		);

	if (!shopItem) {
		return { ok: false, reason: 'not_found' };
	}

	const eventsDB = getEventsDB();
	const userStats = getOrCreateEventUser(eventsDB, userId);
	if (!userStats.items || typeof userStats.items !== 'object') {
		userStats.items = {};
	}

	const previousPity = userStats.pity_points || 0;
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
	userStats.items[shopItem.name] = (userStats.items[shopItem.name] || 0) + 1;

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
