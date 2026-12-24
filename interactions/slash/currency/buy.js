/**
 * @file Buy command.
 * @author Naman Vrati
 * @since 1.0.0
 * @version 3.1.0
 */

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

// Deconstructed the constants we need in this file.

const { EmbedBuilder, ChannelType } = require('discord.js');
const { SlashCommandBuilder } = require('discord.js');

const manager = require('../../../functions/database');
const { DatabaseUser } = require('../../../functions/database/create');
const { LogTypes } = require('../../../functions/constants');
const { purchasePityItem } = require('../../../functions/database/pityShop');

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	// The data needed to register slash commands to Discord.
	data: new SlashCommandBuilder()
		.setName('buy')
		.setDescription('Purchase something from the shop.')
		.addSubcommand((subcommand) =>
			subcommand
				.setName('economy')
				.setDescription('Purchase an item from the economy shop.')
				.addStringOption((option) =>
					option
						.setName('item')
						.setDescription(
							'Select your desired item you want to purchase.',
						)
						.setRequired(true)
						.setAutocomplete(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('pity')
				.setDescription(
					'Purchase an item from the Pity Shop using pity points.',
				)
				.addStringOption((option) =>
					option
						.setName('item')
						.setDescription(
							'Select the Pity Shop item you want to purchase.',
						)
						.setRequired(true)
						.setAutocomplete(true),
				),
		),
	cooldown: 5,

	async execute(interaction) {
		const subcommand = interaction.options.getSubcommand();

		/**
		 * @description The "item" argument
		 */
		const item_name = interaction.options.getString('item', true);

		if (subcommand === 'pity') {
			const result = purchasePityItem(interaction.user.id, item_name);

			if (!result.ok) {
				if (result.reason === 'not_found') {
					await interaction.reply({
						content:
							'This Pity Shop item does not exist. Use `/shop pity` to view available items!',
						ephemeral: true,
					});
					return;
				}

				if (result.reason === 'insufficient_pity') {
					await interaction.reply({
						content: `You have insufficient pity points to purchase **${result.item.name}**.\nYou have **${result.available}** pity points, which is **${result.shortBy}** short of **${result.item.price}** pity points!`,
						ephemeral: true,
					});
					return;
				}

				await interaction.reply({
					content:
						'This Pity Shop item is currently unavailable due to invalid item configuration.',
					ephemeral: true,
				});
				return;
			}

			const embed = new EmbedBuilder()
				.setTitle('Pity Shop — Successful Purchase!')
				.setDescription(
					`You have successfully purchased **${result.item.name}** for **${result.item.price} pity points**!`,
				)
				.addFields({
					name: 'Transaction Details:',
					value: `Old Pity Points: **${result.previousPity}**\nNew Pity Points: **${result.remainingPity}**\nOwned (${result.item.name}): **${result.quantityOwned}**`,
				})
				.setColor('Green')
				.setTimestamp();

			// Confirm the purchase immediately before awaiting log channel I/O so slow/rate-limited logs cannot miss the 3s reply deadline.
			await interaction.reply({
				embeds: [embed],
			});

			try {
				const config = manager.getConfigFile();
				if (config.internal.log_channel_id && interaction.guild) {
					const logChannel = interaction.guild.channels.cache.get(
						config.internal.log_channel_id,
					);
					if (
						logChannel &&
						logChannel.type === ChannelType.GuildText
					) {
						const logEmbed = new EmbedBuilder()
							.setAuthor({
								name: interaction.user.username,
								iconURL: interaction.user.displayAvatarURL(),
							})
							.setTitle('Pity Shop Purchase')
							.setDescription(
								`<@${interaction.user.id}> purchased **${result.item.name}** for **${result.item.price} pity points**.`,
							)
							.addFields({
								name: 'Pity Balance',
								value: `${result.previousPity} → **${result.remainingPity}** pity points`,
							})
							.setColor('Gold')
							.setTimestamp();

						await logChannel.send({ embeds: [logEmbed] });
					}
				}
			} catch {
				// Ignore log channel errors since the purchase confirmation has already been sent.
			}

			return;
		}

		const shopDB = manager.getShopDB();
		const userDB = manager.getUserDB();

		// Find the user (index) in the database.

		let dbUser = userDB.find((m) => m.user_id == interaction.user.id);
		if (!dbUser) {
			dbUser = new DatabaseUser(interaction.user.id);
			userDB.push(dbUser);
		}
		if (
			!dbUser.items ||
			typeof dbUser.items !== 'object' ||
			Array.isArray(dbUser.items)
		) {
			dbUser.items = {};
		}

		// Find the shop item (index) in the database.

		const ShopItem = shopDB.find((item) => item.name == item_name);

		if (!ShopItem) {
			// ERROR: Shop Item does not exists, what are you buying?

			await interaction.reply({
				content:
					'This shop item does not exists. What are you trying to buy?',
				ephemeral: true,
			});

			return;
		}

		if (
			FORBIDDEN_KEYS.has(ShopItem.name) ||
			!Number.isSafeInteger(ShopItem.price) ||
			ShopItem.price < 0
		) {
			await interaction.reply({
				content:
					'This shop item is currently unavailable due to invalid item configuration.',
				ephemeral: true,
			});

			return;
		}

		// Shop Item exists, check user balance and compare.

		if (dbUser.balance < ShopItem.price) {
			// ERROR: Insufficient balance to purchase!

			await interaction.reply({
				content: `You have insufficient balance to purchase this item.\nYou have ${
					dbUser.balance
				} balance, which is ${
					ShopItem.price - dbUser.balance
				} short to buy ${ShopItem.name} (${ShopItem.price})!`,
				ephemeral: true,
			});

			return;
		}

		// Defer before saving + logging so a slow log channel cannot cause the confirmation reply to time out.
		await interaction.deferReply();

		// Re-read live DBs after deferring to prevent TOCTOU races across concurrent purchases.
		const liveShopDB = manager.getShopDB();
		const liveUserDB = manager.getUserDB();

		let liveUser = liveUserDB.find((m) => m.user_id == interaction.user.id);
		if (!liveUser) {
			liveUser = new DatabaseUser(interaction.user.id);
			liveUserDB.push(liveUser);
		}
		if (
			!liveUser.items ||
			typeof liveUser.items !== 'object' ||
			Array.isArray(liveUser.items)
		) {
			liveUser.items = {};
		}

		const liveShopItem = liveShopDB.find((item) => item.name == item_name);
		if (
			!liveShopItem ||
			FORBIDDEN_KEYS.has(liveShopItem.name) ||
			!Number.isSafeInteger(liveShopItem.price) ||
			liveShopItem.price < 0
		) {
			await interaction.editReply({
				content:
					'This shop item is currently unavailable. Please try again.',
			});
			return;
		}

		if (liveUser.balance < liveShopItem.price) {
			await interaction.editReply({
				content: `You have insufficient balance to purchase this item.\nYou have ${
					liveUser.balance
				} balance, which is ${
					liveShopItem.price - liveUser.balance
				} short to buy ${liveShopItem.name} (${liveShopItem.price})!`,
			});
			return;
		}

		// Sufficient balance, process the transaction.

		const oldBalance = liveUser.balance;
		liveUser.balance = liveUser.balance - liveShopItem.price;
		const currentQty = Object.prototype.hasOwnProperty.call(
			liveUser.items,
			liveShopItem.name,
		)
			? Number(liveUser.items[liveShopItem.name]) || 0
			: 0;
		liveUser.items[liveShopItem.name] = currentQty + 1;

		await manager.putUserDB(liveUserDB, {
			type: LogTypes.CurrencyCommandBuy,
			initiator: interaction.user,
		});

		// Get currency name & emoji.

		const config_currency = manager.getConfigFile().settings.currency;
		const { name, emoji } = config_currency;

		// Make a stylish embed result!

		const embed = new EmbedBuilder()
			.setTitle(`Successful Purchase!`)
			.setDescription(
				`You have successfully purchased ${liveShopItem.name} for **${liveShopItem.price} ${emoji} ${name}**!`,
			)
			.addFields({
				name: 'Transaction Details:',
				value: `Old Balance: ${oldBalance} ${emoji}\nNew Balance: ${liveUser.balance} ${emoji}`,
			})
			.setColor('Green')
			.setTimestamp();

		await interaction.editReply({
			embeds: [embed],
		});

		return;
	},
};
