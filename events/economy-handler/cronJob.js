/**
 * @file Initialize Cron Job
 * @author Naman Vrati
 * @since 1.0.0
 * @version 3.0.0
 */

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

const { settings } = require('../../config.json');
const { cooldown } = settings;

const manager = require('../../functions/database');

const fs = require('fs');
const Discord = require('discord.js');

// Main cron job application starts here.

module.exports = {
	name: Discord.Events.ClientReady,
	once: true,

	/**
	 * @description Executes the block of code when client is ready (bot initialization)
	 * @param {import('../../typings').Client} client Main Application Client
	 */

	execute(client) {
		let runningEvent = false;
		const intervalMs =
			Number.isFinite(cooldown) && cooldown >= 5000 ? cooldown : 30000;

		setInterval(async () => {
			if (runningEvent) return;

			try {
				let heat = client.economy.heat;

				// Get config file.
				const config = manager.getConfigFile();

				// Check if heat has reached its limit!

				if (heat >= config.settings.heat_max) {
					// Finds a random enabled event.

					const chat_triggers = fs
						.readdirSync('./chat-triggers')
						.filter((file) => file.endsWith('.js'));

					/**
					 * @type {Discord.Collection<string, import("../../typings").ChatTriggerEvent>}
					 */
					const modules = new Discord.Collection();

					/**
					 * Enabled modules collection.
					 * @type {Discord.Collection<string, import("../../typings").ChatTriggerEvent>}
					 */
					const enabledModules = new Discord.Collection();

					for (const trigger of chat_triggers) {
						const mod = require(`../../chat-triggers/${trigger}`);
						modules.set(mod.name, mod);
					}

					// Filter only enabled modules (from config.json).

					modules.forEach((mod) => {
						if (config.modules[mod.alias])
							enabledModules.set(mod.name, mod);
					});

					if (enabledModules.size === 0) {
						client.economy.heat = 0;
						return;
					}

					// Fetch the random event & execute the event.

					const event = enabledModules.random();
					if (!event) return;

					// Find the Heat Channel.

					let channel = client.channels.cache.get(
						config.settings.chat_channel,
					);

					// Check if your input channel is a Text-Based Channel.

					if (!channel) {
						log.error(
							`${config.settings.chat_channel} does NOT belong to any cached channel! Skipping chat event.`,
						);
						return;
					}

					if (
						channel.type != Discord.ChannelType.GuildText &&
						channel.type != Discord.ChannelType.DM
					) {
						log.error(
							`${channel.name} is NOT a Text Channel! Skipping chat event.`,
						);
						return;
					}

					// Reset heat before running event so rapid ticks cannot duplicate it.
					client.economy.heat = 0;
					runningEvent = true;

					try {
						const messages = await channel.messages.fetch({
							limit: 1,
						});
						const message = messages.first();

						if (!message) {
							return;
						}

						// @ts-ignore
						await event.execute(message);
					} catch (err) {
						log.error(
							`Chat event (${event.name}) failed to execute:`,
							err,
						);
					} finally {
						runningEvent = false;
					}
				}
			} catch (err) {
				log.error('Error in economy cronJob tick:', err);
				runningEvent = false;
			}
		}, intervalMs);
	},
};
