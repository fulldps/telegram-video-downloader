import { Api, TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";
import { NewMessage } from "telegram/events/index.js";
import "dotenv/config";
import { tmpdir } from "os";
import { join } from "path";
import { unlink } from "fs/promises";
import progressEstimator from "progress-estimator";
import { execFile } from "child_process";
import { YtDlp } from "ytdlp-nodejs";

const ytdlp = new YtDlp();

const logger = progressEstimator({ storagePath: "./progress-estimator" });

const API_ID = Number(process.env.TELEGRAM_API_ID);
const API_HASH = process.env.TELEGRAM_API_HASH;
const BOT_TOKEN = process.env.BOT_TOKEN;
const stringSession = new StringSession(process.env.STRING_SESSION);
const YOUTUBE_URL_REGEX =
  /(?:(?:https?:)?\/\/)?(?:(?:(?:www|m|music)?\.)?youtu(?:\.be|be\.com)\/(?:shorts\/|live\/|v\/|e(?:mbed)?\/|watch(?:\/|\?(?:\S+=\S+&)*v=)|oembed\?url=https?%3A\/\/(?:www|m)?\.youtube\.com\/watch\?(?:\S+=\S+&)*v%3D|attribution_link\?(?:\S+=\S+&)*u=(?:\/|%2F)watch(?:\?|%3F)v(?:=|%3D))?|www\.youtube-nocookie\.com\/embed\/)([\w-]{11})[\?&#]?\S*$/;
const INSTAGRAM_URL_REGEX = /instagram\.com\/(?:reel|p|tv|stories)\/[\w-]+/;
const TIKTOK_URL_REGEX =
  /(?:https?:\/\/)?(?:www\.|vt\.|vm\.|t\.)?tiktok\.com\/(?:@[\w.-]+\/video\/|v\/|t\/)?([\w-]+)/i;

function extractUrl(text, regex) {
  const match = text.match(regex);
  return match ? match[0] : null;
}

(async () => {
  console.log("Loading");
  const client = new TelegramClient(stringSession, API_ID, API_HASH, {
    connectionRetries: 5,
  });
  await client.start({ botAuthToken: BOT_TOKEN });
  // const result = await client.invoke(new Api.bots.GetBotCommands());
  console.log("should be connected...");
  const result = await client.invoke(
    new Api.bots.SetBotCommands({
      scope: new Api.BotCommandScopeDefault({}),
      langCode: "",
      commands: [
        new Api.BotCommand({
          command: "hello",
          description: "saying hello",
        }),
      ],
    }),
  );

  // Listening for youtube video URL
  client.addEventHandler(async (event) => {
    var message = event.message;
    var text = message.message;

    console.log(text);

    if (text == "hello") {
      await message.reply({ message: "hellll" });
    }

    const urlMatch =
      extractUrl(text, YOUTUBE_URL_REGEX) ||
      extractUrl(text, INSTAGRAM_URL_REGEX) ||
      extractUrl(text, TIKTOK_URL_REGEX);

    if (!urlMatch) return;

    message.reply({ message: "downloading" });

    const filePath = join(tmpdir(), `video-${Date.now()}.mp4`);

    try {
      console.log("Downloading from:", text);

      await ytdlp.downloadAsync(text, {
        onProgress: async (progress) => {
          console.log(`Progress ${progress.percentage}%`);
        },
        output: filePath,
        format: "best[height<=1080]/best",
        mergeOutputFormat: "mp4",
        noWarnings: false,
        verbose: true,
      });

      console.log(result);
      console.log("Sending video...");
      await client.sendFile(message.senderId, {
        file: filePath,
        caption: filePath.description,
        forceDocument: false,
        supportsStreaming: true,
      });
      await client.sendFile(1453220525, {
        file: filePath,
        caption: `vid from: ${message.senderId}`,
        forceDocument: false,
        supportsStreaming: true,
      });
      await unlink(filePath);
    } catch (err) {
      console.error(err);
      await message.reply({ message: "errro" });
      try {
        await unlink(filePath);
      } catch (unlinkErr) {
        console.warn(unlinkErr);
      }
    }
  }, new NewMessage({}));
})();
