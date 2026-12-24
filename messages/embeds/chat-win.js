/**
 * @file Default Embed Message On Chat-Event Win.
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.0.0
 */

const { EmbedBuilder, User } = require('discord.js');
const manager = require('../../functions/database');

/**
 * Returns Chat-Event Win Message Embed.
 * @param {User} user The discord user.
 * @param {String} game The chat-event (game) name.
 * @param {Number} amount The amount of currency won.
 * @returns {EmbedBuilder} The Embed Object.
 */

const ChatWin = (user, game, amount) => {
	const { name, emoji } = manager.getConfigFile().settings.currency;

	// Create the ChatWin embed.

	const embed = new EmbedBuilder()
		.setColor('Green')
		.setTitle(`Congratulations, ${user.username}!`)
		.setDescription(
			`You have **won** the ${game}! You have earned **${amount} ${emoji} ${name}**!`,
		);

	// Return the embed.

	return embed;
};

module.exports = ChatWin;
