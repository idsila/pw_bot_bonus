require("dotenv").config();

const commands = require("./commands.js");

const DB = require("./connectDB.js");
const dataBase = DB.connect('pw_bot');

const { Telegraf, session } = require("telegraf");
const express = require("express");
const axios = require("axios");
const cors = require("cors");
const app = express();


// Переменные для работы
const ADMIN_ID = process.env.ADMIN_ID;


app.use(cors({ methods: ["GET", "POST"] }));
app.use(express.json());



const bot = new Telegraf(process.env.BOT_TOKEN);

bot.use(
  session({
    defaultSession: () => ({ write_user: false, write_admin: false, order_scena: false })
  })
);


bot.telegram.setMyCommands(commands);




// Комманды
bot.command("start", async (ctx) => {
  const { id, first_name, username } = ctx.from;
  const refHashRaw = ctx.payload;

  console.log(refHashRaw);
  bot.telegram.sendMessage(ADMIN_ID, `<blockquote><b>Пользователь добавился:\n id:<code>${id}</code>  @${username}</b></blockquote>`,{ parse_mode:'HTML' })

  dataBase.findOne({ id, first_name, username }).then(async (res) => {
    if (!res) {
      dataBase.insertOne({
        id, first_name, username, referrals: 0, isBanned: false, isValid: true, 
        percent_ref: 20,
        ref_code: refCode(), id_hash: refCode(),
        subscription: null,  activation_sub: 0,
        prefer: refHashRaw ? refHashRaw.split("_")[1] : 0 , date: dateNow(), balance: 0
      });
      
    }
  });
  
  const response = await axios.post(`https://api.dezcabs.online/getOp`,  { token: "22cedb00f500badf30d701291c40a511", user_id: id, language_code: "ru" }, { headers: { "Content-Type": "application/json" } });

  const userCurrent = await dataBase.findOne({ id });


  console.log(response.data);

  if(response.data?.skip && !userCurrent?.isBux){
    await dataBase.updateOne({ id }, { $set: { isBux: true } });
    await dataBase.updateOne({ id }, { $inc: { balance: 20 } });
    ctx.replyWithPhoto("https://i.ibb.co/5XfFxM16/card-bonus-prime-Wave-1.jpg", {
        caption: `<b>🌊 PrimeWave Bonus</b>
<blockquote><b>🎁 На ваш аккаунт было начислено 20 ₽!</b>
Вы можете использовать их для покупки подписки 🚀
</blockquote>
  `,
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [{ text: "🤖 Открыть бота",  url: "https://t.me/primeWave_bot?start=ref_XRbfiw"  }],
        ],
      },
    });

  }
  else if(response.data?.skip && userCurrent?.isBux){
    ctx.reply('<b>⚠️ Вы уже получали бонус!</b> \n К сожалению, повторно начислить его нельзя.', { parse_mode: "HTML", reply_markup: {
        inline_keyboard: [
          [{ text: "🤖 Открыть бота",  url: "https://t.me/primeWave_bot?start=ref_XRbfiw"  }],
        ],
      } });
  }
  else{
    ctx.reply('<b>🎁 Хочешь получить бонусные средства и полный доступ к боту?</b> \n 👉 Подпишись на наших спонсоров', { parse_mode: "HTML"  });
  }



});





// Дополнительный функционал
function refCode(n = 6) {
  const symbols = "QWERTYUIOPASDFGHJKLZXCVBNMqwertyuiopasdfghjklzxcvbnm1234567890";
  let user_hash = "";
  for (let i = 0; i != n; i++) { user_hash += symbols[Math.floor(Math.random() * symbols.length)]; }
  return user_hash;
}



function dateNow() {
  return new Date().getTime();
}







// Express API
app.post("/send-user", async (req, res) => {
  const { id, msg } = req.body;
  try {
  await bot.telegram.sendMessage(id, msg, { parse_mode: 'HTML'})
  res.send({ type: 200 });
  }
  catch(error){
    if (error.response && error.response.error_code === 403) {
      console.log(`Пользователь ${id} заблокировал бота`);
    } else {
      console.error("Ошибка при отправке:", error);
    }
    res.send({ type: 404 });
  }
});

app.get("/sleep", async (req, res) => {
  res.send({ type: 200 });
});

// Express Telegram API
app.post("/telegram/send-text", async (req, res) => {
  const { id, text } = req.body;
  try {
    await bot.telegram.sendMessage(id, text, { parse_mode: 'HTML'});
    res.json({ type: 200 });
  }
  catch(error){
    if (error.response && error.response.error_code === 403) {
      console.log(`Пользователь ${id} заблокировал бота`);
    } else {
      console.error("Ошибка при отправке:", error);
    }
    res.json({ type: 500 });
  }
}); 

app.post("/telegram/send-photo", async (req, res) => {
  const { id, text, image } = req.body;
  try {
    await bot.telegram.sendPhoto(id, image, { caption: text,  parse_mode: 'HTML'})
    res.json({ type: 200 });
  }
  catch(error){
    if (error.response && error.response.error_code === 403) {
      console.log(`Пользователь ${id} заблокировал бота`);
    } else {
      console.error("Ошибка при отправке:", error);
    }
    res.json({ type: 500 });
  }
}); 




bot.launch();
app.listen(3000, (err) => {
  err ? err : console.log("STARTED SERVER");
});


