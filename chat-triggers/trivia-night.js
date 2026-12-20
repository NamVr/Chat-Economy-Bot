/**
 * @file Trivia Night Event
 * @author Naman Vrati
 * @since 2.0.4
 * @version 3.1.0
 */

const Discord = require('discord.js');
const random = require('../functions/get/random-number');
const manager = require('../functions/database');
const ChatWin = require('../messages/embeds/chat-win');
const JSONResponse = require('../functions/get/json-response');
const arrayShuffler = require('../functions/get/array-shuffler');
const { DatabaseUser } = require('../functions/database/create');
const { LogTypes } = require('../functions/constants');

/**
 * @type {import('../typings').ChatTriggerEvent}
 */
module.exports = {
	name: 'Trivia Night',
	alias: 'trivia_night',

	async execute(message) {
		/**
		 * @type {import('../typings').OpenTDBResponse} Open Trivia Database Response Data.
		 */

		const response = await JSONResponse(
			manager.getConfigFile().apis.opentdb,
		);

		if (
			!response ||
			response.response_code !== 0 ||
			!Array.isArray(response.results) ||
			response.results.length === 0
		) {
			throw new Error('OpenTDB returned an empty or invalid response.');
		}

		// Decode base64 strings into utf-8 encoding.

		let data = response.results[0];

		for (const prop of Object.keys(data)) {
			if (
				prop == 'incorrect_answers' &&
				Array.isArray(data.incorrect_answers)
			) {
				for (const [index, value] of data.incorrect_answers.entries()) {
					data.incorrect_answers[index] = Buffer.from(
						String(value),
						'base64',
					).toString('utf-8');
				}
			} else if (typeof data[prop] === 'string') {
				data[prop] = Buffer.from(data[prop], 'base64').toString(
					'utf-8',
				);
			}
		}

		const truncateLabel = (str) =>
			str.length > 80 ? `${str.slice(0, 77)}...` : str || 'Option';

		// Send your question to the chat.

		const embed = new Discord.EmbedBuilder()
			.setColor(`Random`)
			.setTitle(this.name + '!')
			.setDescription(`**${data.question}**`)
			.addFields(
				{
					name: 'Difficulty',
					value:
						(data.difficulty?.[0]?.toUpperCase() || '') +
						(data.difficulty?.slice(1) || 'Unknown'),
					inline: true,
				},
				{
					name: 'Category',
					value: data.category || 'General',
					inline: true,
				},
			)
			.setFooter({
				text: 'You have 10 seconds to answer!',
			});

		// Build choices and shuffle BEFORE assigning opaque customIds so the correct answer is never exposed client-side.

		const rawChoices = [
			...data.incorrect_answers.map((label) => ({
				label: truncateLabel(label),
				isCorrect: false,
			})),
			{
				label: truncateLabel(data.correct_answer),
				isCorrect: true,
			},
		];

		const shuffledChoices = arrayShuffler(rawChoices);
		let correctCustomId = '';

		/**
		 * @type {Discord.ActionRowBuilder<Discord.ButtonBuilder>}
		 */
		const optionsRow = new Discord.ActionRowBuilder();

		for (const [index, choice] of shuffledChoices.entries()) {
			const customId = `trivia_opt_${index}`;
			if (choice.isCorrect) {
				correctCustomId = customId;
			}
			optionsRow.addComponents(
				new Discord.ButtonBuilder()
					.setCustomId(customId)
					.setStyle(Discord.ButtonStyle.Primary)
					.setLabel(choice.label),
			);
		}

		// Send the trivia message.

		const msg = await message.channel.send({
			embeds: [embed],
			components: [optionsRow],
		});

		// Create a collector.

		const collector = msg.createMessageComponentCollector({
			componentType: Discord.ComponentType.Button,
			filter: (i) => !i.user.bot,
			time: 10000,
		});

		/**
		 * List of disabled users (who have answered incorrectly first time).
		 * @type {Set<string>}
		 */

		const disabledUsers = new Set();
		let winner = null;

		// Whenever a user presses a button, verify answer server-side.

		collector.on('collect', async (i) => {
			try {
				if (winner) {
					await i.deferUpdate().catch(() => null);
					return;
				}

				if (disabledUsers.has(i.user.id)) {
					await i.reply({
						ephemeral: true,
						content: 'You have already answered incorrectly!',
					});
				} else if (i.customId === correctCustomId) {
					winner = i.user;
					await i.deferUpdate();
					collector.stop('answered');
				} else {
					disabledUsers.add(i.user.id);
					await i.reply({
						ephemeral: true,
						content: 'Aww! Incorrect answer!',
					});
				}
			} catch {
				// Ignore transient interaction errors
			}
		});

		// Create a new optionsRow with all buttons disabled & highlighted.

		const finishedRow = new Discord.ActionRowBuilder();

		for (const [index, choice] of shuffledChoices.entries()) {
			finishedRow.addComponents(
				new Discord.ButtonBuilder()
					.setCustomId(`trivia_opt_${index}`)
					.setStyle(
						choice.isCorrect
							? Discord.ButtonStyle.Success
							: Discord.ButtonStyle.Danger,
					)
					.setLabel(choice.label)
					.setDisabled(true),
			);
		}

		// Execute the rest of the code when the collector has been stopped.

		collector.on('end', async () => {
			try {
				// If no one answered the question :(

				if (!winner) {
					await msg
						.edit({
							embeds: [
								embed.setDescription(
									`${embed.data.description}\n\n> **Nobody answered correctly in time!** The answer was \`${data.correct_answer}\`!`,
								),
							],
							components: [finishedRow],
						})
						.catch(() => null);

					return;
				}

				// Edit the embed after the event ends.

				await msg
					.edit({
						embeds: [
							embed.setDescription(
								`${embed.data.description}\n\n> **${winner} was the first to answer!** The answer was \`${data.correct_answer}\`!`,
							),
						],
						components: [finishedRow],
					})
					.catch(() => null);

				// Fetch user database and config file.

				const userDB = manager.getUserDB();
				const config = manager.getConfigFile();

				// Find the winner user in the database.

				let user = userDB.find((f) => f.user_id == winner.id);

				// If user is not in database.

				if (!user) {
					user = new DatabaseUser(winner.id);
					userDB.push(user);
				}

				// Get random coins for the winner.

				const coins = random(
					config.settings.win_min,
					config.settings.win_max,
				);

				// Add coins & win count to the winner's balance & database.

				user.balance += coins;
				user.won_times = (user.won_times || 0) + 1;

				await manager.putUserDB(userDB, {
					type: LogTypes.ChatGameTriviaNight,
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
