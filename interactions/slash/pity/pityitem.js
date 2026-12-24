/**
 * @file Pity Shop item manager command (Owner only).
 * @author Maghish
 * @since 3.2.0
 * @version 3.2.0
 */

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const {
	getPityShopDB,
	savePityShopDB,
} = require('../../../functions/database/pityShop');

/**
 * @type {import('../../../typings').SlashInteractionCommand}
 */
module.exports = {
	data: new SlashCommandBuilder()
		.setName('pity_item')
		.setDescription('Manage items in the Pity Shop! (Owner only)')
		.addSubcommand((subcommand) =>
			subcommand
				.setName('add')
				.setDescription('Add an item to the Pity Shop.')
				.addStringOption((option) =>
					option
						.setName('name')
						.setDescription('The name of the item.')
						.setRequired(true),
				)
				.addIntegerOption((option) =>
					option
						.setName('price')
						.setDescription('The price of the item in pity points.')
						.setMinValue(1)
						.setMaxValue(100000)
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('description')
						.setDescription('The description of the item.')
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('delete')
				.setDescription('Delete an item from the Pity Shop.')
				.addStringOption((option) =>
					option
						.setName('name')
						.setDescription('The name of the item to be deleted.')
						.setRequired(true)
						.setAutocomplete(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('info')
				.setDescription('Get information of an item in the Pity Shop.')
				.addStringOption((option) =>
					option
						.setName('name')
						.setDescription('The name of the item to be shown.')
						.setRequired(true)
						.setAutocomplete(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('update')
				.setDescription('Update an item in the Pity Shop.')
				.addStringOption((option) =>
					option
						.setName('name')
						.setDescription('The name of the item to be updated.')
						.setRequired(true)
						.setAutocomplete(true),
				)
				.addIntegerOption((option) =>
					option
						.setName('price')
						.setDescription(
							'The new price of the item in pity points.',
						)
						.setMinValue(1)
						.setMaxValue(100000)
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('description')
						.setDescription('The new description of the item.')
						.setRequired(true),
				),
		),

	ownerOnly: true,
	async execute(interaction) {
		const { options } = interaction;
		const subCommand = options.getSubcommand();
		const shopDB = getPityShopDB();

		const FORBIDDEN_KEYS = new Set([
			'__proto__',
			'constructor',
			'prototype',
		]);

		const values = {};

		if (subCommand === 'add' || subCommand === 'update') {
			values.name = options.getString('name', true).trim();
			values.price = options.getInteger('price', true);
			values.description = options.getString('description', true).trim();

			if (
				!values.name ||
				values.name.length > 100 ||
				FORBIDDEN_KEYS.has(values.name)
			) {
				return await interaction.reply({
					ephemeral: true,
					content:
						'ERROR: Item name must be 1–100 characters and cannot use a reserved name.',
				});
			}

			if (!values.description || values.description.length > 1024) {
				return await interaction.reply({
					ephemeral: true,
					content:
						'ERROR: Item description must be 1–1024 characters.',
				});
			}

			const existingItem = shopDB.find(
				(item) =>
					item.name.toLowerCase() === values.name.toLowerCase(),
			);

			if (subCommand === 'add') {
				if (existingItem) {
					return await interaction.reply({
						ephemeral: true,
						content:
							'ERROR: An item with that name already exists in the Pity Shop!',
					});
				}

				shopDB.push({
					name: values.name,
					price: values.price,
					description: values.description,
				});
			} else if (subCommand === 'update') {
				if (!existingItem) {
					return await interaction.reply({
						ephemeral: true,
						content:
							'ERROR: The Pity Shop item you are trying to update does not exist!',
					});
				}

				existingItem.price = values.price;
				existingItem.description = values.description;
			}
		}

		if (subCommand === 'delete' || subCommand === 'info') {
			values.name = options.getString('name', true).trim();

			const existingItem = shopDB.find(
				(item) =>
					item.name.toLowerCase() === values.name.toLowerCase(),
			);

			if (!existingItem) {
				return await interaction.reply({
					ephemeral: true,
					content: `ERROR: The Pity Shop item ${
						subCommand === 'info'
							? 'you asked about'
							: 'you want to delete'
					} does not exist!`,
				});
			}

			if (subCommand === 'delete') {
				shopDB.splice(shopDB.indexOf(existingItem), 1);
			} else if (subCommand === 'info') {
				return await interaction.reply({
					embeds: [
						new EmbedBuilder()
							.setTitle(`${existingItem.name}`)
							.setDescription(`${existingItem.description}`)
							.setColor('Gold')
							.addFields({
								name: 'Price:',
								value: `**${existingItem.price}** pity points`,
								inline: true,
							}),
					],
				});
			}
		}

		savePityShopDB(shopDB);

		const actionVerb = subCommand === 'add' ? 'added' : `${subCommand}d`;

		await interaction.reply({
			content: `Success! The Pity Shop item **${values.name}** has been successfully ${actionVerb}.`,
			ephemeral: true,
		});
	},
};
