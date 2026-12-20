/**
 * @file Guild Handler
 * @author Naman Vrati
 * @since 1.0.0
 * @version 3.0.0
 */

const manager = require('../../functions/database');

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

module.exports = {
	name: 'guildCreate',

	/**
	 * @description Executes when bot is invited to a new guild (server).
	 * @param {import('discord.js').Guild & { client: import('../../typings').Client }} guild
	 */

	async execute(guild) {
		const config = manager.getConfigFile();

		// Disallow incorrect guild as per configuration.

		if (config.internal.guild_id !== guild.id) {
			log.info(
				'\n ---------------------------------------------------------- \n',
			);
			log.notice('BOT IS INVITED TO AN INVALID GUILD!');
			log.warn(
				'[Automatic Server Detection] Make sure to invite your bot to the correct server, or change your server ID in config.json file.',
			);
			await guild.leave().catch((err) => log.error(err));
			log.error(`BOT LEFT ${guild.name} AUTOMATICALLY!`);
			log.info(
				'\n ---------------------------------------------------------- \n',
			);
			return;
		}

		// Check Guild Count.
		const guildCount = guild.client.guilds.cache.size;

		// Disallow more than one guild.

		if (guildCount > 1) {
			log.info(
				'\n ---------------------------------------------------------- \n',
			);
			log.notice('BOT CAN JOIN ONLY 1 SERVER TO WORK PROPERLY!');
			log.warn(
				'[Automatic Server Detection] Make sure to make your bot private, so only you can add it in your desired server.',
			);
			await guild.leave().catch((err) => log.error(err));
			log.error(`BOT LEFT ${guild.name} AUTOMATICALLY!`);
			log.info(
				'\n ---------------------------------------------------------- \n',
			);
			return;
		}
	},
};
