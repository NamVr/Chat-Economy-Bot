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
const { LogTypes } = require('../../../functions/constants');
const { purchasePityItem } = require('../../../functions/database/pityShop');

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
			}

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
				// Ignore log channel errors so user purchase confirmation still sends cleanly.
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

			await interaction.reply({
				embeds: [embed],
			});

			return;
		}

		const shopDB = manager.getShopDB();
		const userDB = manager.getUserDB();

		// Find the user (index) in the database.

		const dbUser = userDB.find((m) => m.user_id == interaction.user.id);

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
		} else if (ShopItem) {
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
			} else if (dbUser.balance >= ShopItem.price) {
				// Sufficient balance, process the transaction.

				dbUser.balance = dbUser.balance - ShopItem.price;
				if (!dbUser.items[ShopItem.name]) {
					dbUser.items[ShopItem.name] = 0;
				}
				dbUser.items[ShopItem.name] += 1;

				userDB.indexOf(dbUser) != -1
					? (userDB[userDB.indexOf(dbUser)] = dbUser)
					: userDB.push(dbUser);

				// We will reply to this interaction later after confirming the transaction.
			}
		}

		await manager.putShopDB(shopDB, {
			type: LogTypes.CurrencyCommandBuy,
			initiator: interaction.user,
		});
		await manager.putUserDB(userDB, {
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
				`You have successfully purchased ${ShopItem.name} for **${ShopItem.price} ${emoji} ${name}**!`,
			)
			.addFields({
				name: 'Transaction Details:',
				value: `Old Balance: ${
					ShopItem.price + dbUser.balance
				} ${emoji}\nNew Balance: ${dbUser.balance} ${emoji}`,
			})
			.setColor('Green')
			.setTimestamp();

		await interaction.reply({
			embeds: [embed],
		});

		return;
	},
};
