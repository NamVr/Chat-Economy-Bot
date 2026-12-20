/**
 * @file Unscramble The Word Event
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.1.0
 */

// Read necessary modules

const Discord = require('discord.js');

const manager = require('../functions/database');
const randomNumber = require('../functions/get/random-number');
const JSONResponse = require('../functions/get/json-response');
const stringShuffler = require('../functions/get/string-shuffler');
const ChatWin = require('../messages/embeds/chat-win');
const { DatabaseUser } = require('../functions/database/create');
const { LogTypes } = require('../functions/constants');

/**
 * @type {import('../typings').ChatTriggerEvent}
 */
module.exports = {
	name: 'Unscramble The Word',
	alias: 'unscramble_the_word',

	async execute(message) {
		/**
		 * @type {import('../typings').WordnikResponse} Wordnik Response Data.
		 */

		const baseUrl = manager.getConfigFile().apis.wordnik;
		const separator = baseUrl.includes('?') ? '&' : '?';
		const response = await JSONResponse(
			`${baseUrl}${separator}hasDictionaryDef=true&minCorpusCount=1000&maxCorpusCount=-1&minDictionaryCount=10&maxDictionaryCount=-1&minLength=5&maxLength=-1&limit=1`,
		);

		if (!Array.isArray(response) || !response[0]?.word) {
			throw new Error('Wordnik returned an empty or invalid response.');
		}

		/**
		 * @description The Actual Word & Answer.
		 */
		const answer = String(response[0].word).toLowerCase();

		/**
		 * @type {string}
		 * @description The Random Word (Scrambled).
		 */

		let word = stringShuffler(answer);
		for (let i = 0; i < 5 && word === answer; i++) {
			word = stringShuffler(answer);
		}

		// Send your question to the chat.

		const embed = new Discord.EmbedBuilder()
			.setColor(`Random`)
			.setTitle(this.name + '!')
			.setDescription(
				`I have scrambled a word, unscramble it to win some coins!\n\n> \`${word}\``,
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
									`${embed.data.description}\n\n> **Nobody answered in time!** The answer was \`${answer}\`!`,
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
								`${embed.data.description}\n\n> **${winner} was the first to answer!** The answer was \`${answer}\`!`,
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
					type: LogTypes.ChatGameUnscrambleTheWord,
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
