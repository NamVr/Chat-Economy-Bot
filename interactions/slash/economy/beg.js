/**
 * @file Beg command.
 * @author Naman Vrati
 * @since 2.0.5
 * @version 3.1.0
 */

// Deconstructed the constants we need in this file.

const { EmbedBuilder } = require('discord.js');
const { SlashCommandBuilder } = require('discord.js');

const random = require('../../../functions/get/random-number');
const manager = require('../../../functions/database');
const { DatabaseUser } = require('../../../functions/database/create');
const begStrings = require('../../../messages/strings/beg.json');
const { LogTypes } = require('../../../functions/constants');

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	// The data needed to register slash commands to Discord.
	data: new SlashCommandBuilder()
		.setName('beg')
		.setDescription('Beg a stranger for money!'),
	cooldown: 60 * 60,

	async execute(interaction) {
		// Get the currency settings from the database.

		const config = manager.getConfigFile();
		const currency = config.settings.currency;
		const begConfig = config.commands.beg;

		// Create a probability of win/loss by 75/25%.

		let amount = 0;
		let string = '';

		if (random(0, 3)) {
			// Positive!

			amount = random(begConfig.positive_min, begConfig.positive_max);
			string =
				begStrings.positive[random(0, begStrings.positive.length - 1)];
		} else {
			// Negative :(

			amount = -Math.abs(
				random(begConfig.negative_min, begConfig.negative_max),
			);
			string =
				begStrings.negative[random(0, begStrings.negative.length - 1)];
		}

		// Get the user from the database.

		const userDB = manager.getUserDB();

		let user = userDB.find((f) => f.user_id == interaction.user.id);
		if (!user) {
			user = new DatabaseUser(interaction.user.id);
			userDB.push(user);
		}

		// Update the user in the user database (floor balance at 0).

		const oldBalance = user.balance;
		user.balance = Math.max(0, user.balance + amount);
		const actualDelta = user.balance - oldBalance;

		await manager.putUserDB(userDB, {
			type: LogTypes.EconomyCommandBeg,
			initiator: interaction.user,
		});

		// Display the results.

		const embed = new EmbedBuilder()
			.setColor('Random')
			.setTitle(
				begStrings.title_names[
					random(0, begStrings.title_names.length - 1)
				],
			)
			.setDescription(
				string.replace(
					'{{amount}}',
					amount > 0
						? `${amount} ${currency.name}`
						: `${Math.abs(actualDelta)} ${currency.name}`,
				),
			);

		await interaction.reply({
			embeds: [embed],
		});

		// The job is done!

		return;
	},
};
