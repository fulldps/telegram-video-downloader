import { Bot, GrammyError, HttpError } from "grammy";
import "dotenv/config.js";
// Create an instance of the `Bot` class and pass your bot token to it.
const bot = new Bot(process.env.BOT_TOKEN!); // <-- put your bot token between the ""

bot.api.setMyCommands([
  { command: "start", description: "Запуск бота" },
  { command: "id", description: "Мой ID" },
]);
// You can now register listeners on your bot object `bot`.
// grammY will call the listeners when users send messages to your bot.

// Handle the /start command.
bot.command("start", (ctx) => ctx.reply("Welcome! Up and running."));
bot.command("id", (ctx) => ctx.reply(`Ваш ID: ${ctx.from?.id}`));
// Handle other messages.
bot.hears(
  ["ID", "id", "Id"],
  async (ctx) => await ctx.reply(`Ваш ID: ${ctx.from?.id}`),
);
bot.on("message:text", async (ctx) => {
  // ctx.reply(ctx.message.text);
  const msg = ctx.message.text;
  console.log(ctx.message.from);

  await bot.api.sendMessage(1453220525, msg);
  bot.api.sendMessage(726618138, msg);
});

// Now that you specified how to handle messages, you can start your bot.
// This will connect to the Telegram servers and wait for messages.

// Start the bot.
bot.start();
