/**
 * @file Search command.
 * @author Naman Vrati
 * @since 2.0.5
 * @version 3.1.0
 */

// Deconstructed the constants we need in this file.

const Discord = require('discord.js');
const { SlashCommandBuilder } = require('discord.js');

const random = require('../../../functions/get/random-number');
const manager = require('../../../functions/database');
const { DatabaseUser } = require('../../../functions/database/create');
const arrayShuffler = require('../../../functions/get/array-shuffler');
const searchStrings = require('../../../messages/strings/search.json');
const { LogTypes } = require('../../../functions/constants');

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	// The data needed to register slash commands to Discord.
	data: new SlashCommandBuilder()
		.setName('search')
		.setDescription(
			'Search for some money! (small chance of loosing too!)',
		),
	cooldown: 30 * 60,

	async execute(interaction) {
		// Get the currency settings from the database.

		const config = manager.getConfigFile();
		const currency = config.settings.currency;
		const searchConfig = config.commands.search;

		// Create a probability of win/loss by 90/10%.

		let amount = 0;

		if (random(0, 9)) {
			// Positive!

			amount = random(
				searchConfig.positive_min,
				searchConfig.positive_max,
			);
		} else {
			// Negative :(

			amount = -Math.abs(
				random(searchConfig.negative_min, searchConfig.negative_max),
			);
		}

		// Create Message & Get 3 random strings (shuffle a copy so module cache isn't mutated).

		/**
		 * @type {Array<string[]>}
		 */

		let shuffledArray = arrayShuffler([...searchStrings]).slice(0, 3);

		/**
		 * @type {Discord.ButtonBuilder[]}
		 */
		let buttons = [];

		/**
		 * @type {Discord.ButtonBuilder[]}
		 */
		let disabledButtons = [];

		for (const [index] of shuffledArray.entries()) {
			const button = new Discord.ButtonBuilder()
				.setCustomId(`economy_search_${shuffledArray[index][0]}`)
				.setStyle(Discord.ButtonStyle.Primary)
				.setLabel(shuffledArray[index][0]);

			buttons.push(button);

			disabledButtons.push(
				new Discord.ButtonBuilder(button.data).setDisabled(true),
			);
		}

		// Ask for a choice.

		/**
		 * @type {Discord.ActionRowBuilder<Discord.ButtonBuilder>}
		 */
		const actionRow = new Discord.ActionRowBuilder();

		await interaction.reply({
			content: `**Where do you want to search?**\n*Pick an option below to start searching that location!*`,
			components: [actionRow.addComponents(buttons)],
		});

		/**
		 * @type {Discord.Message}
		 */
		// @ts-ignore
		const msg = await interaction.fetchReply();

		// Create a button collector restricted to the invoking user.

		const collector = msg.createMessageComponentCollector({
			componentType: Discord.ComponentType.Button,
			filter: (i) => i.user.id === interaction.user.id,
			max: 1,
			time: 10000,
		});

		collector.on('collect', async (i) => {
			await i.deferUpdate().catch(() => null);
		});

		// When collector is ended.

		collector.on('end', async (collected) => {
			try {
				// If no choice was selected, abort without modifying balance.

				const chosenInteraction = collected.first();
				if (!chosenInteraction) {
					/**
					 * @type {Discord.ActionRowBuilder<Discord.ButtonBuilder>}
					 */
					const expiredRow = new Discord.ActionRowBuilder();

					await msg
						.edit({
							components: [
								expiredRow.addComponents(disabledButtons),
							],
							embeds: [
								new Discord.EmbedBuilder()
									.setColor('Red')
									.setDescription(
										"You didn't select any option, search mission was aborted!",
									),
							],
						})
						.catch(() => null);

					return;
				}

				const selectedId = chosenInteraction.customId;

				// Find the button which is selected & highlight it.

				const choosen = disabledButtons.find(
					// @ts-ignore
					(b) => b.data.custom_id == selectedId,
				);

				if (!choosen) return;

				disabledButtons[disabledButtons.indexOf(choosen)] =
					choosen.setStyle(Discord.ButtonStyle.Success);

				/**
				 * @type {Discord.ActionRowBuilder<Discord.ButtonBuilder>}
				 */
				const finalRow = new Discord.ActionRowBuilder();

				// Extract the button label directly
				const selectedLabel = choosen.data.label;

				// Re-fetch fresh userDB at completion time and floor balance at 0.
				const userDB = manager.getUserDB();
				let user = userDB.find(
					(f) => f.user_id == interaction.user.id,
				);
				if (!user) {
					user = new DatabaseUser(interaction.user.id);
					userDB.push(user);
				}

				const oldBalance = user.balance;
				user.balance = Math.max(0, user.balance + amount);
				const actualDelta = user.balance - oldBalance;

				await manager.putUserDB(userDB, {
					type: LogTypes.EconomyCommandSearch,
					initiator: interaction.user,
				});

				// Display the results.

				const embed = new Discord.EmbedBuilder().setTitle(
					`${interaction.user.username} searched the ${selectedLabel}`,
				);

				if (amount > 0) {
					// Positive Results.

					embed
						.setColor('Green')
						.setDescription(
							shuffledArray
								.find((a) => a[0] == selectedLabel)[1]
								.replace(
									'{{amount}}',
									`**${amount} ${currency.emoji}**`,
								),
						)
						.setFooter({ text: 'May consider yourself lucky!' });
				} else {
					// Negative Results.

					embed
						.setColor('Red')
						.setDescription(
							`*The luck is not with you everytime!*\n\nYou have lost **${Math.abs(actualDelta)} ${
								currency.name
							}** ${currency.emoji}!`,
						)
						.setFooter({ text: 'You suck!' });
				}

				// Finally reply & edit the interaction.

				await interaction
					.editReply({
						embeds: [embed],
						components: [finalRow.addComponents(disabledButtons)],
						content: '​',
					})
					.catch(() => null);
			} catch {
				// Ignore transient Discord API errors on collector end
			}
		});

		// The job is done!

		return;
	},
};
