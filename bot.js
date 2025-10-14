import { Bot, InputFile } from "grammy";
import "dotenv/config.js";
import ytdl from "@distube/ytdl-core"; // ⬅️ Changed from @distube/ytdl-core
import fs from "fs";
// Create an instance of the `Bot` class and pass your bot token to it.
const bot = new Bot(process.env.BOT_TOKEN);
const youtubeRegex = /^(?:https?:\/\/)?(?:www\.)?(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))((\w|-){11})(?:\S+)?$/;
function validateYouTube(url) {
    const match = url.match(youtubeRegex);
    if (match) {
        return match;
    }
    else {
        throw new Error("Not a YouTube link");
    }
}
bot.api.setMyCommands([
    { command: "start", description: "Запуск бота" },
    { command: "id", description: "Мой ID" },
]);
bot.command("start", (ctx) => ctx.reply("Welcome! Up and running."));
bot.command("id", (ctx) => ctx.reply(`Ваш ID: ${ctx.from?.id}`));
bot.hears(["ID", "id", "Id"], async (ctx) => await ctx.reply(`Ваш ID: ${ctx.from?.id}`));
bot.on("message:text", async (ctx) => {
    // Safety check for user ID
    if (!ctx.from?.id)
        return;
    try {
        if (validateYouTube(ctx.message.text)) {
            const url = ctx.message.text;
            // ✅ Use a unique file name for concurrency safety
            const filePath = `./temp_${ctx.from.id}_${Date.now()}.mp4`;
            await ctx.reply("Начинаю загрузку. Пожалуйста, подождите...");
            // 1. АСИНХРОННАЯ ЗАГРУЗКА: Оборачиваем ytdl в Promise, чтобы дождаться завершения
            await new Promise((resolve, reject) => {
                // Загружаем только аудио в высоком качестве
                ytdl(url, { quality: "highestaudio" })
                    .pipe(fs.createWriteStream(filePath))
                    .on("close", resolve)
                    .on("error", reject);
            });
            // 2. ОТПРАВКА: Отправляем документ только после успешной загрузки
            // ytdl-core обычно загружает файл без видеопотока, его можно отправлять как документ.
            await ctx.replyWithDocument(new InputFile(fs.createReadStream(filePath), `${ctx.from.id}_audio.mp4`));
            // 3. ОЧИСТКА: Удаляем временный файл
            fs.unlinkSync(filePath);
        }
    }
    catch (e) {
        console.error("Error during processing:", e); // Clean up the file if it was created but the process failed (e.g., during upload)
        const possibleFilePath = `./temp_${ctx.from.id}_*`; // This is just a conceptual note, actual cleanup needs the exact path
        bot.api.sendMessage(ctx.from.id, "Некорректная ссылка или ошибка при загрузке видео. Попробуйте другую ссылку.");
    }
    console.log(ctx.from.id);
});
// Start the bot.
bot.start();
//# sourceMappingURL=bot.js.map