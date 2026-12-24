/**
 * @file Speed Typer Event
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.1.0
 */

// Read necessary modules

const Discord = require('discord.js');

const manager = require('../functions/database');
const randomNumber = require('../functions/get/random-number');
const JSONResponse = require('../functions/get/json-response');
const ChatWin = require('../messages/embeds/chat-win');
const { DatabaseUser } = require('../functions/database/create');
const { LogTypes } = require('../functions/constants');

/**
 * @type {import('../typings').ChatTriggerEvent}
 */
module.exports = {
	name: 'Speed Typer',
	alias: 'speed_typer',

	async execute(message) {
		/**
		 * @type {import('../typings').WordnikResponse} Wordnik Response Data.
		 */

		const baseUrl = manager.getConfigFile().apis.wordnik;
		const separator = baseUrl.includes('?') ? '&' : '?';
		const response = await JSONResponse(
			`${baseUrl}${separator}minLength=5&maxLength=10&limit=4`,
		);

		if (!Array.isArray(response) || response.length === 0) {
			throw new Error('Wordnik returned an empty or invalid response.');
		}

		/**
		 * @description The Actual Text & Answer.
		 */
		const answer = response.map((r) => String(r.word).toLowerCase()).join(' ');

		/**
		 * @description The Sussyfied Text (Question).
		 */
		const text = answer.split('').join('​');

		// Send your question to the chat.

		const embed = new Discord.EmbedBuilder()
			.setColor(`Random`)
			.setTitle(this.name + '!')
			.setDescription(
				`There's one sussy message below, the first person to type it wins!\n\n> \`${text}\``,
			)
			.setFooter({
				text: 'Be the first one to say the answer to earn some coins for the shop!',
			});

		const msg = await message.channel.send({
			embeds: [embed],
		});

		// Create a chat filter & collector (ignoring bots).

		const filter = (m) =>
			!m.author.bot && m.content.trim().toLowerCase() === answer;
		const collector = message.channel.createMessageCollector({
			filter,
			max: 1,
			time: 30000,
		});

		// Execute the rest of the code when the collector has been stopped.

		collector.on('end', async (m) => {
			try {
				const winnerMsg = m.first();
				if (!winnerMsg) {
					await msg
						.edit({
							embeds: [
								embed.setDescription(
									`${embed.data.description}\n\n> **Nobody typed in time!** Was it that difficult?`,
								),
							],
						})
						.catch(() => null);

					return;
				}

				const winner = winnerMsg.author;

				await msg
					.edit({
						embeds: [
							embed.setDescription(
								`${embed.data.description}\n\n> **${winner} was the first to type!** GG!`,
							),
						],
					})
					.catch(() => null);

				// Fetch user database and config file.

				const userDB = manager.getUserDB();
				const config = manager.getConfigFile();

				// Find the winner user in the database.

				let user = userDB.find((f) => f.user_id == winner.id);

				if (!user) {
					user = new DatabaseUser(winner.id);
					userDB.push(user);
				}

				// Get random coins for the winner.

				const coins = randomNumber(
					config.settings.win_min,
					config.settings.win_max,
				);

				// Add coins & win count to the winner's balance & database.

				user.balance += coins;
				user.won_times = (user.won_times || 0) + 1;

				await manager.putUserDB(userDB, {
					type: LogTypes.ChatGameSpeedTyper,
					initiator: winner,
				});

				// Send output of winning.

				await message.channel
					.send({
						embeds: [ChatWin(winner, this.name, coins)],
					})
					.catch(() => null);
			} catch {
				// Ignore transient errors during game wrap-up
			}
		});
	},
};
