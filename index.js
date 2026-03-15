require("dotenv").config();

const { Client, GatewayIntentBits } = require("discord.js");
const OpenAI = require("openai");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages
  ],
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://openrouter.ai/api/v1"
});

client.once("clientReady", () => {
  console.log(`Bot ligado como ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  const foiMarcado = message.mentions.users.has(client.user.id);
  console.log("Foi marcado?", foiMarcado);

  if (!foiMarcado) return;

  const pergunta = message.content
    .replace(new RegExp(`<@!?${client.user.id}>`, "g"), "")
    .trim();

  console.log("Pergunta:", pergunta);

  if (!pergunta) {
    await message.reply("Me marque e escreva a pergunta na mesma mensagem.");
    return;
  }

  try {
    await message.channel.sendTyping();

    const resposta = await openai.chat.completions.create({
      model: "deepseek/deepseek-chat",
      messages: [
        {
          role: "system",
          content: "Responda em português do Brasil de forma clara e útil."
        },
        {
          role: "user",
          content: pergunta
        }
      ]
    });

    const texto = resposta.choices?.[0]?.message?.content || "Não consegui responder.";
    const limite = 1900;

    if (texto.length <= limite) {
      await message.reply(texto);
    } else {
      for (let i = 0; i < texto.length; i += limite) {
        const parte = texto.slice(i, i + limite);

        if (i === 0) {
          await message.reply(parte);
        } else {
          await message.channel.send(parte);
        }
      }
    }

  } catch (erro) {
    console.error("ERRO COMPLETO:");
    console.error(erro);
    await message.reply("Erro ao responder.");
  }
});

client.login(process.env.DISCORD_TOKEN).catch(console.error);
