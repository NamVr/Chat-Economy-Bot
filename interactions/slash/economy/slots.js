/**
 * @file Casino slots command.
 * @author StormPacer
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.1.0
 */

// Deconstructed the constants we need in this file.

const { EmbedBuilder } = require('discord.js');
const { SlashCommandBuilder } = require('discord.js');

const delay = require('../../../functions/delay');
const random = require('../../../functions/get/random-number');
const manager = require('../../../functions/database');
const { DatabaseUser } = require('../../../functions/database/create');
const { LogTypes } = require('../../../functions/constants');

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	// The data needed to register slash commands to Discord.
	data: new SlashCommandBuilder()
		.setName('slots')
		.setDescription('Play a game of slots for currency!')
		.addIntegerOption((option) =>
			option
				.setName('amount')
				.setDescription('The amount you want to bet.')
				.setMinValue(1)
				.setRequired(true),
		),
	cooldown: 10,

	async execute(interaction) {
		// Get the currency settings from the database.
		const currency = manager.getConfigFile().settings.currency;

		// Our constants for the random number in the getNumber function.

		const arrayRandom = random(0, 3);
		const randomRangeL = [-3, -2, -1, 0];
		const randomRangeH = [0, 1, 2, 3];

		/**
		 * Gets a random number in the range of 0-3 of the previous number.
		 * @param {Number} number The input number.
		 * @returns {Number} a number.
		 */
		function getNumber(number) {
			let num;
			if (number > 3) {
				num = number + randomRangeL[arrayRandom];
			} else {
				num = number + randomRangeH[arrayRandom];
			}
			return Math.min(7, Math.max(1, num));
		}

		// Get the amount of currency the user wants to bet and the user.

		const amount = interaction.options.getInteger('amount', true);
		const gambler = interaction.user;

		if (!Number.isSafeInteger(amount) || amount <= 0) {
			await interaction.reply({
				content: 'Bet amount must be a positive whole number!',
				ephemeral: true,
			});
			return;
		}

		const userDB = manager.getUserDB();

		// Check if the user exists in the database.
		let user = userDB.find((f) => f.user_id == gambler.id);
		if (!user) {
			user = new DatabaseUser(gambler.id);
			userDB.push(user);
		}

		// Check if the user has enough currency to bet.

		if (amount > user.balance) {
			await interaction.reply({
				content: "You don't have enough currency!",
				ephemeral: true,
			});
			return;
		}

		// Deduct the wager upfront atomically BEFORE spinning to prevent TOCTOU double-spend races.
		user.balance -= amount;
		await manager.putUserDB(userDB, {
			type: LogTypes.EconomyCommandSlots,
			initiator: interaction.user,
			comments: `Placed a slots wager of ${amount}.`,
		});

		// Get the random numbers for the slots & start the game.

		await interaction.reply({ content: '*Starting to spin...*' });
		await delay(2000);

		// Declare required variables for the game.

		let currentState = '';
		const num1 = random(1, 7);
		const num2 = getNumber(num1);
		const num3 = random(1, 7);

		const numbers = [num1, num2, num3];

		// Loop through all the numbers and change the message state accordingly.

		for (let i = 0; i < 3; i++) {
			await delay(1500);

			switch (numbers[i]) {
				case 1:
					currentState += ' 🍒';
					break;
				case 2:
					currentState += ' 🍌';
					break;
				case 3:
					currentState += ' 🍇';
					break;
				case 4:
					currentState += ' 🍊';
					break;
				case 5:
					currentState += ' 🍓';
					break;
				case 6:
					currentState += ' 🍋';
					break;
				case 7:
					currentState += ' 💸';
					break;
			}

			// Edit Interaction with a new slot.

			await interaction.editReply({ content: currentState });
		}

		// Re-fetch fresh userDB right before awarding payout so concurrent updates during spin are never overwritten.
		const latestUserDB = manager.getUserDB();
		let latestUser = latestUserDB.find((f) => f.user_id == gambler.id);
		if (!latestUser) {
			latestUser = new DatabaseUser(gambler.id);
			latestUserDB.push(latestUser);
		}

		// Check if the user won or lost & create embed.
		// Note: wager was already deducted upfront, so winning returns stake + net prize (total credit = amount + netWin).

		let embed = new EmbedBuilder().setTitle('You won!').setColor('Green');
		let totalCredit = 0;

		if (num1 == num2 && num2 == num3) {
			// User Won Mega-Prize!

			if (num1 == 7) {
				// User Won Jackpot! (net +10x, so return stake + 10x)
				const netWin = amount * 10;
				totalCredit = amount + netWin;
				latestUser.balance += totalCredit;

				embed.setDescription(
					`**You got the **jackpot**! You won \`${netWin}\` ${
						currency.name
					} ${
						currency.emoji
					}!**\nYour slots rolled: \`${currentState}\``,
				);
				embed.setFooter({
					text: `You now have ${latestUser.balance} ${currency.name}`,
				});
			} else {
				// User Won Semi-Jackpot! (net +5x, so return stake + 5x)
				const netWin = amount * 5;
				totalCredit = amount + netWin;
				latestUser.balance += totalCredit;

				embed.setDescription(
					`**You won \`${netWin}\` ${currency.name} ${
						currency.emoji
					}!**\nYour slots rolled: \`${currentState}\``,
				);
				embed.setFooter({
					text: `You now have ${latestUser.balance} ${currency.name}`,
				});
			}
		} else if (num1 == num2 || num2 == num3 || num1 == num3) {
			// User Won Mini-Prize! (net +2x, so return stake + 2x)
			const netWin = amount * 2;
			totalCredit = amount + netWin;
			latestUser.balance += totalCredit;

			embed.setDescription(
				`**You won \`${netWin}\` ${currency.name} ${
					currency.emoji
				}!**\nYour slots rolled: \`${currentState}\``,
			);
			embed.setFooter({
				text: `You now have ${latestUser.balance} ${currency.name}`,
			});
		} else {
			// User Lost :( (stake already deducted upfront)

			embed.setTitle('You lost!');
			embed.setColor('Red');
			embed.setDescription(
				`**You lost \`${amount}\` ${currency.name} ${currency.emoji}!**\nYour slots rolled: \`${currentState}\``,
			);
			embed.setFooter({
				text: `You now have ${latestUser.balance} ${currency.name}`,
			});
		}

		if (totalCredit > 0) {
			await manager.putUserDB(latestUserDB, {
				type: LogTypes.EconomyCommandSlots,
				initiator: interaction.user,
				comments: `Slots payout credited (${totalCredit}).`,
			});
		}

		await interaction.editReply({ embeds: [embed] });

		// The job is done!

		return;
	},
};
