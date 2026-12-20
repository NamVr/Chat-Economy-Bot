/**
 * @file Application Initialization Build Wizard
 * @author Naman Vrati
 * @since 2.0.0
 * @version 3.0.0
 */

// Import required modules.

const fs = require('fs');
const fileExists = require('./fileExists');
const delay = require('./delay');

// Always read from existing config.json if present, otherwise seed from config-example.json.
// Always write secrets ONLY to ./config.json (gitignored), NEVER back to config-example.json.

const targetConfigPath = './config.json';
const templateConfigPath = fileExists(targetConfigPath)
	? targetConfigPath
	: './config-example.json';

// Import console-related modules.

const readline = require('readline');
const chalk = require('chalk');

// Initialize LeeksLazyLogger

const { Logger } = require('leekslazylogger');
// @ts-ignore
const log = new Logger({ keepSilent: true });

// Create a readline interface.

const rl = readline.createInterface({
	input: process.stdin,
	output: process.stdout,
	terminal: false,
	prompt: ' > ',
});

require('../functions/banner')();
console.log(
	// @ts-ignore
	`${chalk.bgGreenBright.blackBright.bold(
		'**********************************************************************',
	)}\n`,
);

log.info('NamVr Chat Economy | Creation Wizard!');
log.info('Please answer all questions step by step to complete your config!\n');

// Read the required config file.

try {
	var jsonString = fs.readFileSync(templateConfigPath, {
		encoding: 'utf-8',
	});
} catch (error) {
	log.error(`Failed to read template config (${templateConfigPath}):`, error);
	process.exit(1);
}

// Parse the required config file.

try {
	/**
	 * @type {import('../typings').ConfigurationFile}
	 */
	var config = JSON.parse(jsonString);
} catch (error) {
	log.error(error);
	process.exit(1);
}

// Create multiple questions to be asked.

const question1 = () => {
	// @ts-ignore
	return new Promise((resolve, reject) => {
		rl.question(
			// @ts-ignore
			`${chalk.bgWhite.black.bold('[Q]:')} ${chalk.redBright.bold(
				'What is your bot token: ',
			)}`,
			(answer) => {
				config.internal.token = answer;
				resolve();
			},
		);
	});
};

const question2 = () => {
	// @ts-ignore
	return new Promise((resolve, reject) => {
		rl.question(
			// @ts-ignore
			`${chalk.bgWhite.black.bold('[Q]:')} ${chalk.redBright.bold(
				'What is your discord user ID: ',
			)}`,
			(answer) => {
				config.internal.owner_id = answer;
				resolve();
			},
		);
	});
};

const question3 = () => {
	// @ts-ignore
	return new Promise((resolve, reject) => {
		rl.question(
			// @ts-ignore
			`${chalk.bgWhite.black.bold('[Q]:')} ${chalk.redBright.bold(
				'What is your client (bot) ID: ',
			)}`,
			(answer) => {
				config.internal.client_id = answer;
				resolve();
			},
		);
	});
};

const question4 = () => {
	// @ts-ignore
	return new Promise((resolve, reject) => {
		rl.question(
			// @ts-ignore
			`${chalk.bgWhite.black.bold('[Q]:')} ${chalk.redBright.bold(
				'What is your guild (server) ID: ',
			)}`,
			(answer) => {
				config.internal.guild_id = answer;
				resolve();
			},
		);
	});
};

// This will happen when .close() is called.

rl.on('close', async function () {
	// Write secrets ONLY to ./config.json (never to config-example.json) with owner-only permissions.

	try {
		fs.writeFileSync(targetConfigPath, JSON.stringify(config, null, 2), {
			encoding: 'utf-8',
			mode: 0o600,
		});
	} catch (err) {
		// IF ERROR BOT WILL BE TERMINATED!

		log.error('Error writing file:', err);
		return process.exit(1);
	}

	// Shows output!

	console.log('\n');
	console.log(
		// @ts-ignore
		`${chalk.bgGreenBright.blackBright.bold(
			'**********************************************************************',
		)}\n`,
	);
	log.success('Configuration Created Successfully! Good Luck!\n');
	console.log(
		// @ts-ignore
		`${chalk.bgMagenta.black(
			// @ts-ignore
			`Run ${chalk.bold(
				'npm start',
				// @ts-ignore
			)} to start your bot, and setup your server settings using ${chalk.bold(
				'/settings',
				// @ts-ignore
			)} command, or edit ${chalk.bold('config.json')} directly!`,
		)}`,
	);
});

// Happens when exit signal is caught.

process.on('SIGINT', function () {
	console.log('\n');
	log.error('Configuration Wizard was interrupted. Come back anytime! :)');
	process.exit();
});

// Main file function.

const main = async () => {
	// Ensure config.json exists by copying config-example.json (do not overwrite/remove tracked template).

	if (fileExists(targetConfigPath)) {
		log.info('[CHECK] Configuration file already exists.');
	} else if (fileExists('./config-example.json')) {
		fs.copyFileSync('./config-example.json', targetConfigPath);
		fs.chmodSync(targetConfigPath, 0o600);
		log.success('[COPIED] config-example.json >> config.json.');
	} else {
		log.warn('A REQUIRED FILE IS MISSING!');
		log.error(
			`ERROR: CAN'T FIND CONFIGURATION FILE (config-example.json) Please make sure it exists!`,
		);
		process.exit(1);
	}

	// Ensure database folder exists by copying database-example (preserve tracked template).

	if (fileExists('./database')) {
		log.info('[CHECK] Database directory already exists.');
	} else if (fileExists('./database-example')) {
		fs.cpSync('./database-example', './database', { recursive: true });
		log.success('[COPIED] /database-example >> /database.');
	} else {
		log.warn('A REQUIRED FOLDER IS MISSING!');
		log.error(
			`ERROR: CAN'T FIND DATABASE DIRECTORY (/database-example) Please make sure it exists!`,
		);
		process.exit(1);
	}

	// Call out a delay to complete these operations / output.
	await delay(5000);

	// Call out all questions.
	await question1();
	await question2();
	await question3();
	await question4();

	// Close the connection and call rl.close().
	rl.close();
};

// Execute the main function.

main();
