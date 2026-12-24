/**
 * @file Main trigger handler file.
 * @author Naman Vrati
 * @since 1.0.0
 * @version 3.0.0
 */

const Discord = require('discord.js');

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

module.exports = {
	name: Discord.Events.MessageCreate,

	/**
	 * @description Executes when a message is created and handle it.
	 * @author Naman Vrati
	 * @param {import('discord.js').Message & { client: import('../../typings').Client }} message The message which was created.
	 */

	async execute(message) {
		// Checks if the trigger author is a bot.

		if (message.author.bot) return;

		/**
		 * @type {String[]}
		 * @description The Message Content of the received message seperated by spaces (' ') in an array.
		 */

		const args = message.content.split(/ +/);

		// Check all triggers and stop after the first matching trigger executes.

		for (const trigger of message.client.triggers.values()) {
			if (!Array.isArray(trigger.name)) continue;

			const matched = trigger.name.some((name) =>
				message.content.includes(name),
			);

			if (matched) {
				try {
					await trigger.execute(message, args);
				} catch (error) {
					log.error(error);
					await message
						.reply({
							content:
								'There was an error trying to execute that trigger!',
						})
						.catch(() => null);
				}
				return;
			}
		}
	},
};
