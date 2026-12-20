/**
 * @file Transfer balance command.
 * @author Naman Vrati
 * @since 1.0.0
 * @version 3.1.0
 */

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

// Deconstructed the constants we need in this file.

const { EmbedBuilder } = require('discord.js');
const { SlashCommandBuilder } = require('discord.js');

const manager = require('../../../functions/database');
const { DatabaseUser } = require('../../../functions/database/create');
const { LogTypes } = require('../../../functions/constants');

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	// The data needed to register slash commands to Discord.
	data: new SlashCommandBuilder()
		.setName('transfer')
		.setDescription('Shares your user balance after taxes.')
		.addUserOption((option) =>
			option
				.setName('user')
				.setRequired(true)
				.setDescription('The user you are trying to send money.'),
		)
		.addIntegerOption((option) =>
			option
				.setName('amount')
				.setRequired(true)
				.setMinValue(1)
				.setDescription('The total amount you are trying to share.'),
		),
	cooldown: 5,

	async execute(interaction) {
		/**
		 * @description The "user" argument
		 */
		let user = interaction.options.getUser('user', true);

		/**
		 * @description the "amount" argument
		 */
		let amount = interaction.options.getInteger('amount', true);

		if (!Number.isSafeInteger(amount) || amount <= 0) {
			await interaction.reply({
				content: 'Transfer amount must be a positive whole number!',
				ephemeral: true,
			});

			return;
		}

		if (user.id == interaction.user.id) {
			await interaction.reply({
				content: "You can't transfer money to yourself, idiot.",
				ephemeral: true,
			});

			return;
		}

		if (user.bot) {
			await interaction.reply({
				content: "You can't transfer money to a bot!",
				ephemeral: true,
			});

			return;
		}

		const userDB = manager.getUserDB();

		// Find the user (index) in the database.

		let dbUserSender = userDB.find(
			(m) => m.user_id == interaction.user.id,
		);
		if (!dbUserSender) {
			dbUserSender = new DatabaseUser(interaction.user.id);
			userDB.push(dbUserSender);
		}
		let dbUserReceiver = userDB.find((m) => m.user_id == user.id);

		if (!dbUserReceiver) dbUserReceiver = new DatabaseUser(user.id);

		if (amount > dbUserSender.balance) {
			// ERROR: Insufficient balance!

			await interaction.reply({
				content: 'You have insufficient balance to share/transfer!',
				ephemeral: true,
			});

			return;
		} else {
			// Sufficient balance, process the transaction.

			/**
			 * @description The "tax percent" from configuration
			 */
			const rawTaxPercent = Number(
				manager.getConfigFile().commands.transfer.tax,
			);
			const tax_percent = Number.isFinite(rawTaxPercent)
				? Math.min(100, Math.max(0, rawTaxPercent))
				: 0;

			/**
			 * @description The "tax" on transfer amount
			 */
			const tax = Math.min(
				amount,
				Math.max(0, Math.ceil(amount * (tax_percent / 100))),
			);

			/**
			 * @description The "final amount" to be transferred (after taxes)
			 */
			const final_amount = amount - tax;

			dbUserSender.balance = dbUserSender.balance - amount;
			dbUserReceiver.balance = dbUserReceiver.balance + final_amount;

			userDB.indexOf(dbUserSender) != -1
				? (userDB[userDB.indexOf(dbUserSender)] = dbUserSender)
				: userDB.push(dbUserSender);

			userDB.indexOf(dbUserReceiver) != -1
				? (userDB[userDB.indexOf(dbUserReceiver)] = dbUserReceiver)
				: userDB.push(dbUserReceiver);

			await manager.putUserDB(userDB, {
				type: LogTypes.CurrencyCommandTransfer,
				initiator: interaction.user,
				comments: `<@${interaction.user.id}> transferred money to <@${user.id}>.`,
			});

			// Get currency name & emoji.

			const config_currency = manager.getConfigFile().settings.currency;
			const { name, emoji } = config_currency;

			// Make a stylish embed result!

			const embed = new EmbedBuilder()
				.setTitle(`Transfer Successful!`)
				.setColor('Green')
				.setDescription(
					`You have successfully transfered **${final_amount} ${emoji} ${name}** to ${user}.`,
				)
				.addFields([
					{
						name: 'Taxation Details:',
						value: `Transfer Amount: ${amount} ${emoji}\nTransaction Tax: ${tax} ${emoji} (${tax_percent}% Tax)`,
						inline: true,
					},
					{
						name: 'Transaction Details:',
						value: `Your balance = ${dbUserSender.balance} ${emoji}\n${user.username}'s balance = ${dbUserReceiver.balance} ${emoji}`,
						inline: true,
					},
				])
				.setTimestamp();

			await interaction.reply({
				embeds: [embed],
			});

			return;
		}
	},
};
