/**
 * @file JSON Database Manager
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.1.0
 */

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Discord = require('discord.js');
const client = require('../../functions/client');
const objectComparer = require('../get/object-comparer');

const shopPath = './database/shop.json';
const userPath = './database/users.json';
const configPath = './config.json';

/**
 * Truncates a string to fit within Discord embed field limits.
 * @param {unknown} value
 * @param {number} maxLen
 * @returns {string}
 */
function safeFieldStr(value, maxLen = 480) {
	const str = value === undefined ? 'undefined' : String(value);
	return str.length > maxLen ? `${str.slice(0, maxLen - 3)}...` : str;
}

/**
 * Method to fetch the live shop database.
 * @returns {import('../../typings').ShopDatabase} The Shop Database.
 */
function getShopDB() {
	// Read the required database file.

	try {
		var jsonString = fs.readFileSync(shopPath, {
			encoding: 'utf-8',
		});
	} catch (error) {
		log.error(error);
		return process.exit(1);
	}

	// Parse the required database file.

	try {
		/**
		 * @type {import('../../typings').ShopDatabase}
		 */
		var shopDB = JSON.parse(jsonString);
	} catch (error) {
		log.error(error);
		return process.exit(1);
	}

	// Return the live database!

	return shopDB;
}

/**
 * Method to fetch the live user database.
 * @returns {import('../../typings').UserDatabase} The User Database.
 */
function getUserDB() {
	// Read the required database file.

	try {
		var jsonString = fs.readFileSync(userPath, {
			encoding: 'utf-8',
		});
	} catch (error) {
		log.error(error);
		return process.exit(1);
	}

	// Parse the required database file.

	try {
		/**
		 * @type {import('../../typings').UserDatabase}
		 */
		var userDB = JSON.parse(jsonString);
	} catch (error) {
		log.error(error);
		return process.exit(1);
	}

	// Return the live database!

	return userDB;
}

/**
 * Method to fetch the live config file.
 * @returns {import('../../typings').ConfigurationFile} The Config File.
 */
function getConfigFile() {
	// Read the required config file.

	try {
		var jsonString = fs.readFileSync(configPath, {
			encoding: 'utf-8',
		});
	} catch (error) {
		log.error(error);
		return process.exit(1);
	}

	// Parse the required config file.

	try {
		/**
		 * @type {import('../../typings').ConfigurationFile}
		 */
		var config = JSON.parse(jsonString);
	} catch (error) {
		log.error(error);
		return process.exit(1);
	}

	// Return the live file!

	return config;
}

// ********************************************************** //

/**
 * Sends the designated log (function).
 * @param {import('../../typings').UserDatabase | import('../../typings').ShopDatabase} oldDB Previous Database (fetched).
 * @param {import('../../typings').UserDatabase | import('../../typings').ShopDatabase} newDB New Database (with changes).
 * @param {import('../../typings').LogReasonData} logReasonData The data for this logging.
 */
async function logDatabaseUpdate(oldDB, newDB, logReasonData) {
	try {
		// Import config, we will need it.
		const config = getConfigFile();

		// We will log this update only if logging is enabled.

		if (!config.internal.log_channel_id) return;

		// We will check validity of log channel ID.

		const guild = client.guilds.cache.get(config.internal.guild_id);
		if (!guild) {
			log.warn(
				'Skipping database log: configured guild is not cached yet.',
			);
			return;
		}

		const channel = guild.channels.cache.get(
			config.internal.log_channel_id,
		);

		if (!channel) {
			log.error(
				'Error posting log: Log channel is invalid.\nPlease enter a correct channel ID in config.json file!\n\nAlternatively, you can disable logging completely by deleting entry of "log_channel_id" in config.json!',
			);
			return;
		}

		if (channel.type !== Discord.ChannelType.GuildText) {
			log.error(
				'Error posting log: Log channel is not a text channel.\nPlease enter a valid text channel ID in config.json file!\n\nAlternatively, you can disable logging completely by deleting entry of "log_channel_id" in config.json!',
			);
			return;
		}

		const changes = objectComparer(oldDB, newDB, logReasonData.compareType);

		if (changes.length === 0) return;

		// Log embed creation.

		const authorOptions = {
			name: logReasonData.initiator
				? logReasonData.initiator.username
				: 'System',
		};
		const avatarUrl = logReasonData.initiator
			? logReasonData.initiator.displayAvatarURL()
			: 'https://cloud.namanvrati.cf/favicon.png';
		if (avatarUrl) {
			authorOptions.iconURL = avatarUrl;
		}

		const logEmbed = new Discord.EmbedBuilder()
			.setAuthor(authorOptions)
			.setTitle(safeFieldStr(logReasonData.type, 256))
			.setColor('Random')
			.setFooter({
				text: `Powered by NamVr Chat Economy`,
			})
			.setTimestamp();

		// If there are comments, add it to description.
		if (logReasonData.comments) {
			logEmbed.setDescription(safeFieldStr(logReasonData.comments, 4096));
		}

		// Discord embeds support at most 25 fields.
		const maxFields = changes.length > 25 ? 24 : changes.length;
		for (let i = 0; i < maxFields; i++) {
			const change = changes[i];
			logEmbed.addFields({
				name: safeFieldStr(change.property, 256),
				value: `**Now:** ${safeFieldStr(change.newValue, 480)}\n**Was:** ${safeFieldStr(change.oldValue, 480)}`,
			});
		}

		if (changes.length > 25) {
			logEmbed.addFields({
				name: 'Additional Changes',
				value: `...and ${changes.length - 24} more change(s) omitted due to Discord embed limits.`,
			});
		}

		await channel.send({
			embeds: [logEmbed],
		});
	} catch (err) {
		log.error('Failed to send database update log:', err);
	}
}

// ********************************************************** //

/**
 * Atomically writes a database to local storage via temp file + rename.
 * @param {string} targetPath The path of the database.
 * @param {import('../../typings').ShopDatabase | import('../../typings').UserDatabase | import('../../typings').ConfigurationFile} database A database to write.
 * @param {{ mode?: number }} [options] Optional file write options.
 * @returns {import('../../typings').ShopDatabase | import('../../typings').UserDatabase | import('../../typings').ConfigurationFile} The database.
 */
function writeDatabase(targetPath, database, options = {}) {
	const dir = path.dirname(targetPath);
	const tmpPath = path.join(
		dir,
		`.${path.basename(targetPath)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`,
	);
	try {
		fs.mkdirSync(dir, { recursive: true });
		/** @type {fs.WriteFileOptions} */
		const writeOptions = {
			encoding: 'utf-8',
			flag: 'wx',
		};
		if (options.mode !== undefined) {
			writeOptions.mode = options.mode;
		}
		fs.writeFileSync(
			tmpPath,
			JSON.stringify(database, null, 2),
			writeOptions,
		);
		if (options.mode !== undefined) {
			fs.chmodSync(tmpPath, options.mode);
		}
		fs.renameSync(tmpPath, targetPath);
	} catch (err) {
		try {
			if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
		} catch {
			// Ignore cleanup error
		}
		log.error('Error writing file:', err);
		throw err;
	}
	return database;
}

/**
 * Method to write shop database.
 * @param {import('../../typings').ShopDatabase} shopDB The Shop Database.
 * @param {import('../../typings').LogReasonData} logReasonData The data for this logging.
 * @returns {Promise<import("../../typings").ShopDatabase>}
 */
async function putShopDB(shopDB, logReasonData) {
	// Capture previous state and persist atomically first so a logging failure never aborts persistence.

	const oldShopDB = getShopDB();
	writeDatabase(shopPath, shopDB);

	await logDatabaseUpdate(oldShopDB, shopDB, {
		...logReasonData,
		compareType: 'shop',
	});

	return shopDB;
}

/**
 * Method to write user database.
 * @param {import('../../typings').UserDatabase} userDB The User Database.
 * @param {import('../../typings').LogReasonData} logReasonData The data for this logging.
 * @returns {Promise<import("../../typings").UserDatabase>}
 */
async function putUserDB(userDB, logReasonData) {
	// Capture previous state and persist atomically first so a logging failure never aborts persistence.

	const oldUserDB = getUserDB();
	writeDatabase(userPath, userDB);

	await logDatabaseUpdate(oldUserDB, userDB, {
		...logReasonData,
		compareType: 'user',
	});

	return userDB;
}

/**
 * Method to write config file.
 * @param {import('../../typings').ConfigurationFile} configFile The Config File.
 * @returns {Promise<import("../../typings").ConfigurationFile>}
 */
async function putConfigFile(configFile) {
	writeDatabase(configPath, configFile, { mode: 0o600 });
	return configFile;
}

/**
 * @description JSON Database Manager
 */
module.exports = {
	getShopDB,
	getUserDB,
	getConfigFile,
	putShopDB,
	putUserDB,
	putConfigFile,
};
