/**
 * @file Message Based Commands Handler
 * @author Naman Vrati
 * @since 1.0.0
 * @version 3.0.0
 */

const Discord = require('discord.js');

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

const manager = require('../../functions/database');

// Prefix regex, we will use to match in mention prefix.

const escapeRegex = (string) => {
	return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

module.exports = {
	name: Discord.Events.MessageCreate,

	/**
	 * @description Executes when a message is created and handle it.
	 * @author Naman Vrati
	 * @param {import("discord.js").Message & { client: import('../../typings').Client}} message The message which was created.
	 */

	async execute(message) {
		// Ignore bot messages immediately before reading config from disk.
		if (message.author.bot) return;

		// Declares const to be used.

		const { client, content } = message;

		const config = manager.getConfigFile();

		const prefix = config.settings.prefix;

		// Checks if the bot is mentioned in the message all alone and triggers onMention trigger.
		// You can change the behavior as per your liking at ./messages/onMention.js

		if (
			message.content == `<@${client.user.id}>` ||
			message.content == `<@!${client.user.id}>`
		) {
			await require('../../messages/onMention')
				.execute(message)
				.catch((err) => log.error(err));
			return;
		}

		if (!prefix) return;

		/**
		 * @description Converts prefix to lowercase.
		 * @type {String}
		 */

		const checkPrefix = prefix.toLowerCase();

		/**
		 * @description Regex expression for mention prefix
		 */

		const prefixRegex = new RegExp(
			`^(<@!?${client.user.id}>|${escapeRegex(checkPrefix)})\\s*`,
		);

		// Checks if message content in lower case starts with bot's mention.

		if (!prefixRegex.test(content.toLowerCase())) return;

		/**
		 * @description Checks and returned matched prefix, either mention or prefix in config.
		 */

		const [matchedPrefix] = content.toLowerCase().match(prefixRegex);

		/**
		 * @type {String[]}
		 * @description The Message Content of the received message seperated by spaces (' ') in an array, this excludes prefix and command/alias itself.
		 */

		const args = content.slice(matchedPrefix.length).trim().split(/ +/);

		/**
		 * @type {String}
		 * @description Name of the command received from first argument of the args array.
		 */

		const commandName = (args.shift() || '').toLowerCase();
		if (!commandName) return;

		/**
		 * @description The message command object.
		 * @type {import('../../typings').LegacyCommand}
		 */

		const command =
			client.commands.get(commandName) ||
			client.commands.find(
				(cmd) => cmd.aliases && cmd.aliases.includes(commandName),
			);

		// It it's not a command, return :)

		if (!command) return;

		// Owner Only Property, add in your command properties if true.

		if (
			command.ownerOnly &&
			message.author.id !== config.internal.owner_id
		) {
			return message.reply({
				embeds: [
					new Discord.EmbedBuilder()
						.setTitle(`:x: Access Denied!`)
						.setDescription(
							`You can't run this command! Please refrain from trying.`,
						)
						.setColor('Red'),
				],
			});
		}

		// Guild Only Property, add in your command properties if true.

		if (
			command.guildOnly &&
			message.channel.type === Discord.ChannelType.DM
		) {
			return message.reply({
				embeds: [
					new Discord.EmbedBuilder()
						.setTitle(`:x: Access Denied!`)
						.setDescription(`You can't run this command in DMs!`)
						.setColor('Red'),
				],
			});
		}

		// Check if the command is an event, if yes, disable calling it directly.
		if (message.channel.id !== config.settings.bot_channel) {
			return message.channel.send({
				embeds: [
					new Discord.EmbedBuilder()
						.setTitle(`:x: Access Denied!`)
						.setDescription(
							`You can't execute economy commands here! We have a special channel => <#${config.settings.bot_channel}>!`,
						)
						.setColor('Red'),
				],
			});
		}

		// Author perms property

		if (
			command.permissions &&
			message.channel.type !== Discord.ChannelType.DM
		) {
			const authorPerms = message.channel.permissionsFor(message.author);
			if (!authorPerms || !authorPerms.has(command.permissions)) {
				return message.reply({
					embeds: [
						new Discord.EmbedBuilder()
							.setTitle(`:x: Access Denied!`)
							.setDescription(
								`You don't have enough permissions to run this command! Try contacting an admin?`,
							)
							.setColor('Red'),
					],
				});
			}
		}

		// Args missing

		if (command.args && !args.length) {
			var reply = `You didn't provide any arguments, ${message.author}!`;

			if (command.usage) {
				reply += `\nThe proper usage would be: \`${config.settings.prefix}${command.name} ${command.usage}\``;
			}

			return message.channel.send({
				embeds: [
					new Discord.EmbedBuilder()
						.setTitle(`:x: Arguments Error!`)
						.setDescription(reply)
						.setColor('Red'),
				],
			});
		}

		// Cooldowns

		const { cooldowns } = client;

		if (!cooldowns.has(command.name)) {
			cooldowns.set(command.name, new Discord.Collection());
		}

		const now = Date.now();
		const timestamps = cooldowns.get(command.name);
		const cooldownAmount = (command.cooldown || 3) * 1000;

		if (timestamps.has(message.author.id)) {
			const expirationTime =
				timestamps.get(message.author.id) + cooldownAmount;

			if (now < expirationTime) {
				return message.reply({
					embeds: [
						new Discord.EmbedBuilder()
							.setTitle(`:x: Spam is never cool, dude.`)
							.setColor('Red')
							.setDescription(
								`Please wait, you can reuse the \`${
									command.name
								}\` command <t:${
									(expirationTime / 1000) | 0
								}:R>.`,
							),
					],
				});
			}
		}

		timestamps.set(message.author.id, now);
		setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);

		// Rest your creativity is below.

		// execute the final command. Put everything above this.
		try {
			await command.execute(message, args);
		} catch (error) {
			log.error(error);
			await message
				.reply({
					content:
						'There was an error trying to execute that command!',
				})
				.catch(() => null);
		}
	},
};
