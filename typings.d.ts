/**
 * @file Typings File.
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.1.0
 */

import * as Discord from 'discord.js';
import * as Constants from './functions/constants';

/**
 * Represents a chat-based Message Command.
 */
export interface LegacyCommand {
	/**
	 * The name of the command.
	 */
	name: string;

	/**
	 * Aliases or similar names for the command.
	 */
	aliases?: string[];

	/**
	 * The description of the command.
	 */
	description?: string;

	/**
	 * The usage of the command.
	 */
	usage?: string;

	/**
	 * The permissions required by a discord user to run this command.
	 */
	permissions?: Discord.PermissionResolvable;

	/**
	 * Whether this command is only a guild-based command.
	 */
	guildOnly?: boolean;

	/**
	 * Whether this command requires arguments.
	 */
	args?: boolean;

	/**
	 * The cooldown in seconds of this command.
	 */
	cooldown?: number;

	/**
	 * Whether this command is only a bot owner-based command.
	 */
	ownerOnly?: boolean;

	/**
	 * The command executor when it is called by the template handler.
	 * @param message The message that triggered this command.
	 * @param args The message arguments of the command (seperated by spaces (' ') in an array, this excludes prefix and command/alias itself).
	 */
	execute(
		message: Discord.Message & { client: Client },
		args: string[],
	): void | Promise<void>;
}

/**
 * Represents an Application Command (Slash Command).
 */
export interface SlashInteractionCommand {
	/**
	 * The data of Application Command Interaction (Slash Command).
	 */
	data: Discord.SlashCommandBuilder;
	options: Array<
		| Discord.SlashCommandStringOption
		| Discord.SlashCommandNumberOption
		| Discord.SlashCommandRoleOption
		| Discord.SlashCommandUserOption
		| Discord.SlashCommandBooleanOption
		| Discord.SlashCommandChannelOption
		| Discord.SlashCommandIntegerOption
	>;

	/**
	 * Represents whether this command is an owner only command.
	 */
	ownerOnly: boolean;

	/**
	 * The cooldown in seconds of this command.
	 */
	cooldown?: number;

	/**
	 * The interaction executor when it is called by the template handler.
	 * @param interaction The interaction that triggered this command.
	 */
	execute(
		interaction: Discord.ChatInputCommandInteraction & { client: Client },
	): void | Promise<void>;
}

/**
 * Represents a Button Interaction.
 */
export interface ButtonInteractionCommand {
	/**
	 * The custom ID of the button which was interacted with.
	 */
	id: string;

	/**
	 * The interaction executor when it is called by the template handler.
	 * @param interaction The interaction that triggered this command.
	 */
	execute(
		interaction: Discord.ButtonInteraction & { client: Client },
	): void | Promise<void>;
}

/**
 * Represents a Select Interaction.
 */
export interface SelectInteractionCommand {
	/**
	 * The custom ID of the select (menu option) which was interacted with.
	 */
	id: string;

	/**
	 * The interaction executor when it is called by the template handler.
	 * @param interaction The interaction that triggered this command.
	 */
	execute(
		interaction: Discord.SelectMenuInteraction & { client: Client },
	): void | Promise<void>;
}

/**
 * The data of Context Menu Interaction Command.
 */
export interface ContextInteractionCommandData {
	/**
	 * The name of the context (menu option) which was interacted with.
	 */
	name: string;

	/**
	 * The type of the context (menu option) which was interacted with.
	 * 2: User Based Context Menu Option.
	 * 3: Message Based Context Menu Option.
	 */
	type: 2 | 3;
}

/**
 * Represents a Context Interaction.
 */
export interface ContextInteractionCommand {
	/**
	 * The data of Context Menu Interaction Command.
	 */
	data: ContextInteractionCommandData;

	/**
	 * The interaction executor when it is called by the template handler.
	 * @param interaction The interaction that triggered this command.
	 */
	execute(
		interaction: Discord.ContextMenuCommandInteraction & { client: Client },
	): void | Promise<void>;
}

/**
 * Represents a ModalSubmit Interaction.
 */
export interface ModalInteractionCommand {
	/**
	 * The custom ID of the modal (submit) which was interacted with.
	 */
	id: string;

	/**
	 * The interaction executor when it is called by the template handler.
	 * @param interaction The interaction that triggered this command.
	 */
	execute(
		interaction: Discord.ModalSubmitInteraction & { client: Client },
	): void | Promise<void>;
}

/**
 * Represents a chat-based Trigger Command.
 */
export interface TriggerCommand {
	/**
	 * The names / aliases of the trigger command.
	 */
	name: string[];
	/**
	 * The command executor when it is called by the template handler.
	 * @param message The message that triggered this command.
	 * @param args The message arguments of the command (seperated by spaces (' ') in an array).
	 */
	execute(
		message: Discord.Message & { client: Client },
		args: string[],
	): void | Promise<void>;
}

/**
 * Modified in-built Client that includes support for command/event handlers.
 */
export interface Client extends Discord.Client {
	/**
	 * Represents a collection of chat-based Message Commands.
	 */
	commands: Discord.Collection<string, LegacyCommand>;

	/**
	 * Represents a collection of Application Commands (Slash Commands).
	 */
	slashCommands: Discord.Collection<string, SlashInteractionCommand>;

	/**
	 * Represents a collection of Button Interactions.
	 */
	buttonCommands: Discord.Collection<string, ButtonInteractionCommand>;

	/**
	 * Represents a collection of Select Interactions.
	 */
	selectCommands: Discord.Collection<string, SelectInteractionCommand>;

	/**
	 * Represents a collection of Context Interactions.
	 */
	contextCommands: Discord.Collection<string, ContextInteractionCommand>;

	/**
	 * Represents a collection of ModalSubmit Interactions.
	 */
	modalCommands: Discord.Collection<string, ModalInteractionCommand>;

	/**
	 * Represents cooldown collection for Legacy Commands.
	 */
	cooldowns: Discord.Collection<string, Discord.Collection<string, number>>;

	/**
	 * Represents a collection of chat-based Trigger Commands.
	 */
	triggers: Discord.Collection<string, TriggerCommand>;

	/**
	 * Represents a collection of autocomplete interactions.
	 */
	autocompleteInteractions: Discord.Collection<
		string,
		AutocompleteInteraction
	>;

	/**
	 * Represents Economy Cache Handling.
	 */
	economy: {
		/**
		 * Represents Cache Heat.
		 */
		heat: number;
	};
}

// Custom Typings for NamVr Chat Economy!

/**
 * Represents a Autocomplete Interaction.
 */
export interface AutocompleteInteraction {
	/**
	 * The command name of the autocomplete interaction which was interacted with.
	 */
	name: string;

	/**
	 * The interaction executor when it is called by the template handler.
	 * @param interaction The interaction that triggered this command.
	 */
	execute(
		interaction: Discord.AutocompleteInteraction & { client: Client },
	): void | Promise<void>;
}

/**
 * Represents an Item of Shop Database.
 */
export interface ShopItem {
	/**
	 * Name of the item
	 */
	name: string;

	/**
	 * Price/Cost of the item (10-100000)
	 */
	price: number;

	/**
	 * Description of the item
	 */
	description: string;
}

/**
 * Represents a User of User Database.
 */
export interface UserItem {
	/**
	 * User ID of the User.
	 */
	user_id: Discord.Snowflake;

	/**
	 * Balance of the User.
	 */
	balance: number;

	/**
	 * Number of times the user has won a chat event.
	 */
	won_times: number;

	/**
	 * Represents Time-Based Data (daily/weekly commands).
	 */
	time_data: {
		/**
		 * Represents Data for Daily Command.
		 */
		daily: {
			/**
			 * Timestamp of the last daily "command" claim.
			 */
			last: number;

			/**
			 * Streak count of daily "command" claim.
			 */
			streak: number;
		};
	};

	/**
	 * Storage of Quantity of Items (item_name: number)
	 */
	items: Object;
}

/**
 * Represents User Database (Users Array).
 */
export interface UserDatabase extends Array<UserItem> {}

/**
 * Represents Shop Database (Items Array).
 */
export interface ShopDatabase extends Array<ShopItem> {}

/**
 * Represents Configuration File (config.json).
 */
export interface ConfigurationFile {
	/**
	 * Represents internal configuration of the application.
	 */

	internal: {
		/**
		 * Token of the application.
		 */

		token: string;

		/**
		 * Owner ID of the application.
		 */
		owner_id: Discord.Snowflake;

		/**
		 * Client ID of the application.
		 */
		client_id: Discord.Snowflake;

		/**
		 * Guild ID of the application.
		 */
		guild_id: Discord.Snowflake;

		/**
		 * Channel ID for logging purposes.
		 */
		log_channel_id?: Discord.Snowflake;
	};

	/**
	 * Represents Economy/Bot based configuration of the application.
	 */
	settings: {
		/**
		 * Prefix of the application.
		 */
		prefix: string;

		/**
		 * Amount of maximum heat (trigger).
		 */
		heat_max: number;

		/**
		 * Amount of heat per message (to be added).
		 */
		heat_per_msg: number;

		/**
		 * Cooldown of Legacy Commands (in ms).
		 */
		cooldown: number;

		/**
		 * Chat Channel ID (Heat Channel).
		 */
		chat_channel: Discord.Snowflake;

		/**
		 * Bot Channel ID (Ecoshop Channel).
		 */
		bot_channel: Discord.Snowflake;

		/**
		 * Maximum currency awarded to event winner.
		 */
		win_max: number;

		/**
		 * Minimum currency awarded to event winner.
		 */
		win_min: number;

		/**
		 * Represents bot's currency settings.
		 */
		currency: {
			/**
			 * Name of your server's currency.
			 */
			name: string;

			/**
			 * Emoji (symbol) of your server's currency.
			 */
			emoji: Discord.EmojiResolvable;
		};
	};

	/**
	 * Represents specific command settings for the application.
	 */
	commands: {
		/**
		 * Represents Daily Command Settings.
		 */
		daily: {
			/**
			 * Amount to be credited daily.
			 */
			amount: number;

			/**
			 * Amount to be bonus for daily streaks.
			 */
			streak: number;
		};

		/**
		 * Represents Beg Command Settings.
		 */
		beg: {
			/**
			 * Maximum (Positive) Amount to be added.
			 */
			positive_max: number;

			/**
			 * Minimum (Positive) Amount to be added.
			 */
			positive_min: number;

			/**
			 * Maximum (Negative) Amount to be removed.
			 */
			negative_max: number;

			/**
			 * Minimum (Negative) Amount to be removed.
			 */
			negative_min: number;
		};

		/**
		 * Represents Search Command Settings.
		 */
		search: {
			/**
			 * Maximum (Positive) Amount to be added.
			 */
			positive_max: number;

			/**
			 * Minimum (Positive) Amount to be added.
			 */
			positive_min: number;

			/**
			 * Maximum (Negative) Amount to be removed.
			 */
			negative_max: number;

			/**
			 * Minimum (Negative) Amount to be removed.
			 */
			negative_min: number;
		};

		/**
		 * Represents Work Command Settings.
		 */
		work: {
			/**
			 * Maximum (Positive) Amount to be added.
			 */
			positive_max: number;

			/**
			 * Minimum (Positive) Amount to be added.
			 */
			positive_min: number;

			/**
			 * Maximum (Negative) Amount to be removed.
			 */
			negative_max: number;

			/**
			 * Minimum (Negative) Amount to be removed.
			 */
			negative_min: number;
		};

		/**
		 * Represents Transfer Command Settings.
		 */
		transfer: {
			/**
			 * Tax percent on each transfer.
			 */
			tax: number;
		};
	};

	/**
	 * Represents API Link/Keys for the application.
	 */
	apis: {
		/**
		 * API Link for Wordnik (Unscramble The Word)
		 */
		wordnik: string;

		/**
		 * API Link for Open Trivia Database (Trivia Night)
		 */
		opentdb: string;
	};

	/**
	 * Represents Modules toggles (enabled or disabled).
	 */
	modules: {
		/**
		 * Whether Math Equation Module is enabled or not.
		 */
		math_equation: boolean;

		/**
		 * Whether Speed Clicker Module is enabled or not.
		 */
		speed_clicker: boolean;

		/**
		 * Whether Speed Typer Module is enabled or not.
		 */
		speed_typer: boolean;

		/**
		 * Whether Unscramble The Word Module is enabled or not.
		 */
		unscramble_the_word: boolean;

		/**
		 * Whether Trivia Night Module is enabled or not.
		 */
		trivia_night: boolean;
	};
}

/**
 * Represents a Wordnik Response Object.
 */
export interface WordnikResponseObject {
	/**
	 * The ID (Index).
	 */
	id: number;

	/**
	 * The Random Word.
	 */
	word: string;
}

/**
 * Represents a Wordnik Response Data.
 */
export interface WordnikResponse extends Array<WordnikResponseObject> {}

/**
 * Represents a OpenTDB Response Object.
 */
export interface OpenTDBResponseObject {
	/**
	 * The category of the question (eg General Knowledge).
	 */
	category: string;

	/**
	 * The type of the question (Multiple Choice).
	 */
	type: string;

	/**
	 * The difficultly of the question (eg Medium).
	 */
	difficulty: string;

	/**
	 * The actual trivia question.
	 */
	question: string;

	/**
	 * The correct answer to the question.
	 */
	correct_answer: string;

	/**
	 * The incorrect answers to the question.
	 */
	incorrect_answers: Array<string>;
}

/**
 * Represents a OpenTDB Response Data.
 */
export interface OpenTDBResponse {
	/**
	 * The Response Code from the API.
	 */
	response_code: number;

	/**
	 * The Results Array Response From the API.
	 */
	results: Array<OpenTDBResponseObject>;
}

/**
 * Represents a Chat-Event (Trigger).
 */
export interface ChatTriggerEvent {
	/**
	 * The event name of the chat-trigger which was interacted with.
	 */
	name: string;

	/**
	 * The config name of the chat-trigger which was interacted with.
	 * Generally `variable_case` version of `name` property.
	 */
	alias: string;

	/**
	 * The event executor when it is called by the template handler.
	 * @param message The message that triggered this command.
	 */
	execute(
		message: Discord.Message & { client: Client },
	): void | Promise<void>;
}

/**
 * Represents logging types (enum values).
 */
export interface LogTypes extends Constants.LogTypes {}

/**
 * Represents Reason Object for Logging Purposes.
 */
export interface LogReasonData {
	/**
	 * The type of update in the database.
	 */
	type: LogTypes;

	/**
	 * The initiator of this update (a user, if not defined then system).
	 */
	initiator?: Discord.User;

	/**
	 * The comments to this update (make official comments).
	 */
	comments?: string;
}

/**
 * Represents a single logged event entry in database/events.json.
 */
export interface EventLogEntry {
	id: string;
	name: string;
	host_id: Discord.Snowflake;
	role_id: Discord.Snowflake | null;
	participants: Discord.Snowflake[];
	winners: Discord.Snowflake[];
	losers: Discord.Snowflake[];
	pity_awarded: number;
	pity_reset_on_win: boolean;
	notes: string | null;
	timestamp: number;
}

/**
 * Represents per-user event participation and pity stats in database/events.json.
 */
export interface EventUserStats {
	user_id: Discord.Snowflake;
	participated: number;
	won: number;
	lost: number;
	pity_points: number;
	loss_streak: number;
	best_loss_streak: number;
	last_event_id: string | null;
	last_event_at: number | null;
	items?: Record<string, number>;
}

/**
 * Represents the Events & Pity Database (database/events.json).
 */
export interface EventsDatabase {
	events: EventLogEntry[];
	users: Record<Discord.Snowflake, EventUserStats>;
}
