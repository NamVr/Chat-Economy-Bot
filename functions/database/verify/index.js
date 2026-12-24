/**
 * @file Application Startup Database Verification.
 * @author Naman Vrati
 * @since 2.0.3
 * @version 3.1.0
 */

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

// Import Database Constants.

const { LogTypes } = require('../../../functions/constants');
const manager = require('../index');
const { DatabaseUser, DatabaseShopItem } = require('../create');

/**
 * Startup Database Verifier
 * @returns {Promise<void>}
 */
module.exports = async () => {
	// Get current databases.

	const shopDB = manager.getShopDB();
	const userDB = manager.getUserDB();

	// Cross-verify properties from fresh constructors so nested objects are never shared.

	for (let i = 0; i < shopDB.length; i++) {
		const dummyShopItem = new DatabaseShopItem('name', 10, 'description');
		shopDB[i] = { ...dummyShopItem, ...shopDB[i] };
	}

	// Write in the database.

	await manager.putShopDB(shopDB, {
		type: LogTypes.SystemUpdate,
		comments: 'System Initialization Update.',
	});

	for (let i = 0; i < userDB.length; i++) {
		const userItem = userDB[i];
		const dummyUserItem = new DatabaseUser(userItem.user_id || '0');
		userDB[i] = {
			...dummyUserItem,
			...userItem,
			time_data: {
				...dummyUserItem.time_data,
				...(userItem.time_data && typeof userItem.time_data === 'object'
					? userItem.time_data
					: {}),
				daily: {
					...dummyUserItem.time_data.daily,
					...(userItem.time_data?.daily &&
					typeof userItem.time_data.daily === 'object'
						? userItem.time_data.daily
						: {}),
				},
			},
			items:
				userItem.items && typeof userItem.items === 'object'
					? { ...userItem.items }
					: {},
		};
	}

	// Write in the database.

	await manager.putUserDB(userDB, {
		type: LogTypes.SystemUpdate,
		comments: 'System Initialization Update.',
	});

	// Display Success Message & Return.

	log.success('Database Verification Done Successfully!' + '\n');

	return;
};
