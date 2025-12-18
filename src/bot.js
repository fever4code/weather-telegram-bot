const TelegramBot = require('node-telegram-bot-api');
const cron = require('node-cron');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Конфигурация
const config = {
    telegramToken: process.env.TELEGRAM_BOT_TOKEN,
    weatherApiKey: process.env.OPENWEATHER_API_KEY,
    dataFile: path.join(__dirname, '../data/users.json')
};

// Инициализация бота
const bot = new TelegramBot(config.telegramToken, { polling: true });

// Хранилище пользователей
let users = {};

// Загрузка данных пользователей
function loadUsers() {
    try {
        const dataDir = path.dirname(config.dataFile);
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }
        if (fs.existsSync(config.dataFile)) {
            users = JSON.parse(fs.readFileSync(config.dataFile, 'utf8'));
            console.log(`Загружено ${Object.keys(users).length} пользователей`);
        }
    } catch (error) {
        console.error('Ошибка загрузки пользователей:', error);
        users = {};
    }
}

// Сохранение данных пользователей
function saveUsers() {
    try {
        const dataDir = path.dirname(config.dataFile);
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }
        fs.writeFileSync(config.dataFile, JSON.stringify(users, null, 2));
    } catch (error) {
        console.error('Ошибка сохранения пользователей:', error);
    }
}

// Получение погоды по координатам
async function getWeather(lat, lon) {
    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${config.weatherApiKey}&units=metric&lang=ru`;
        const response = await axios.get(url);
        return response.data;
    } catch (error) {
        console.error('Ошибка получения погоды:', error.message);
        return null;
    }
}

// Получение прогноза на день
async function getForecast(lat, lon) {
    try {
        const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${config.weatherApiKey}&units=metric&lang=ru&cnt=8`;
        const response = await axios.get(url);
        return response.data;
    } catch (error) {
        console.error('Ошибка получения прогноза:', error.message);
        return null;
    }
}

// Форматирование сообщения о погоде
function formatWeatherMessage(weather, timeOfDay) {
    if (!weather) return '❌ Не удалось получить данные о погоде';

    const temp = Math.round(weather.main.temp);
    const feelsLike = Math.round(weather.main.feels_like);
    const humidity = weather.main.humidity;
    const windSpeed = weather.wind.speed;
    const description = weather.weather[0].description;
    const cityName = weather.name;

    const weatherEmoji = getWeatherEmoji(weather.weather[0].icon);
    const timeEmoji = getTimeEmoji(timeOfDay);

    return `${timeEmoji} *${getGreeting(timeOfDay)}*

${weatherEmoji} *Погода в ${cityName}*

🌡 Температура: *${temp}°C*
🤔 Ощущается как: *${feelsLike}°C*
💧 Влажность: *${humidity}%*
💨 Ветер: *${windSpeed} м/с*
📝 ${capitalizeFirst(description)}

_Хорошего дня!_ ☀️`;
}

// Эмодзи погоды
function getWeatherEmoji(iconCode) {
    const emojiMap = {
        '01d': '☀️', '01n': '🌙',
        '02d': '⛅', '02n': '☁️',
        '03d': '☁️', '03n': '☁️',
        '04d': '☁️', '04n': '☁️',
        '09d': '🌧', '09n': '🌧',
        '10d': '🌦', '10n': '🌧',
        '11d': '⛈', '11n': '⛈',
        '13d': '❄️', '13n': '❄️',
        '50d': '🌫', '50n': '🌫'
    };
    return emojiMap[iconCode] || '🌤';
}

// Эмодзи времени суток
function getTimeEmoji(timeOfDay) {
    const emojis = {
        morning: '🌅',
        afternoon: '☀️',
        evening: '🌆'
    };
    return emojis[timeOfDay] || '🕐';
}

// Приветствие по времени суток
function getGreeting(timeOfDay) {
    const greetings = {
        morning: 'Доброе утро!',
        afternoon: 'Добрый день!',
        evening: 'Добрый вечер!'
    };
    return greetings[timeOfDay] || 'Привет!';
}

// Капитализация первой буквы
function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Отправка уведомления о погоде
async function sendWeatherNotification(chatId, userData, timeOfDay) {
    try {
        const weather = await getWeather(userData.latitude, userData.longitude);
        const message = formatWeatherMessage(weather, timeOfDay);
        await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
        console.log(`Отправлено уведомление пользователю ${chatId} (${timeOfDay})`);
    } catch (error) {
        console.error(`Ошибка отправки уведомления ${chatId}:`, error.message);
    }
}

// Отправка уведомлений всем пользователям
async function sendAllNotifications(timeOfDay) {
    console.log(`\n📤 Начало рассылки (${timeOfDay}) - ${new Date().toLocaleString('ru-RU')}`);
    
    for (const [chatId, userData] of Object.entries(users)) {
        if (userData.notifications && userData.latitude && userData.longitude) {
            await sendWeatherNotification(chatId, userData, timeOfDay);
            // Небольшая задержка между отправками
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }
    
    console.log(`✅ Рассылка завершена (${timeOfDay})`);
}

// Настройка расписания уведомлений (3 раза в день)
function setupSchedule() {
    // Утро - 08:00
    cron.schedule('0 8 * * *', () => {
        sendAllNotifications('morning');
    }, { timezone: 'Europe/Kiev' });

    // День - 13:00
    cron.schedule('0 13 * * *', () => {
        sendAllNotifications('afternoon');
    }, { timezone: 'Europe/Kiev' });

    // Вечер - 19:00
    cron.schedule('0 19 * * *', () => {
        sendAllNotifications('evening');
    }, { timezone: 'Europe/Kiev' });

    console.log('📅 Расписание уведомлений настроено: 08:00, 13:00, 19:00');
}

// Команда /start
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    const firstName = msg.from.first_name || 'друг';

    if (!users[chatId]) {
        users[chatId] = {
            firstName: firstName,
            notifications: true,
            createdAt: new Date().toISOString()
        };
        saveUsers();
    }

    const welcomeMessage = `👋 Привет, *${firstName}*!

Я бот погоды, который будет отправлять тебе прогноз 3 раза в день.

*Как начать:*
1️⃣ Отправь мне свою геолокацию 📍
2️⃣ Я запомню её и буду присылать погоду

*Команды:*
/weather - текущая погода
/forecast - прогноз на сегодня
/settings - настройки уведомлений
/help - помощь

📍 *Отправь геолокацию, чтобы начать!*`;

    bot.sendMessage(chatId, welcomeMessage, {
        parse_mode: 'Markdown',
        reply_markup: {
            keyboard: [[{
                text: '📍 Отправить геолокацию',
                request_location: true
            }]],
            resize_keyboard: true,
            one_time_keyboard: true
        }
    });
});

// Обработка геолокации
bot.on('location', async (msg) => {
    const chatId = msg.chat.id;
    const { latitude, longitude } = msg.location;

    if (!users[chatId]) {
        users[chatId] = {
            firstName: msg.from.first_name || 'Пользователь',
            notifications: true,
            createdAt: new Date().toISOString()
        };
    }

    users[chatId].latitude = latitude;
    users[chatId].longitude = longitude;
    users[chatId].updatedAt = new Date().toISOString();
    saveUsers();

    // Отправляем текущую погоду
    const weather = await getWeather(latitude, longitude);
    
    if (weather) {
        const cityName = weather.name;
        await bot.sendMessage(chatId, `✅ Локация сохранена: *${cityName}*\n\nТеперь ты будешь получать прогноз погоды 3 раза в день!`, {
            parse_mode: 'Markdown',
            reply_markup: {
                keyboard: [
                    ['🌤 Погода сейчас', '📊 Прогноз'],
                    ['⚙️ Настройки', '❓ Помощь']
                ],
                resize_keyboard: true
            }
        });

        // Сразу показываем погоду
        const message = formatWeatherMessage(weather, getCurrentTimeOfDay());
        await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
    } else {
        await bot.sendMessage(chatId, '❌ Не удалось определить местоположение. Попробуйте ещё раз.');
    }
});

// Определение текущего времени суток
function getCurrentTimeOfDay() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'afternoon';
    return 'evening';
}

// Команда /weather и кнопка "Погода сейчас"
bot.onText(/\/weather|🌤 Погода сейчас/, async (msg) => {
    const chatId = msg.chat.id;
    const userData = users[chatId];

    if (!userData || !userData.latitude || !userData.longitude) {
        return bot.sendMessage(chatId, '📍 Сначала отправь мне свою геолокацию!', {
            reply_markup: {
                keyboard: [[{
                    text: '📍 Отправить геолокацию',
                    request_location: true
                }]],
                resize_keyboard: true
            }
        });
    }

    await bot.sendMessage(chatId, '⏳ Загружаю данные о погоде...');
    const weather = await getWeather(userData.latitude, userData.longitude);
    const message = formatWeatherMessage(weather, getCurrentTimeOfDay());
    await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
});

// Команда /forecast и кнопка "Прогноз"
bot.onText(/\/forecast|📊 Прогноз/, async (msg) => {
    const chatId = msg.chat.id;
    const userData = users[chatId];

    if (!userData || !userData.latitude || !userData.longitude) {
        return bot.sendMessage(chatId, '📍 Сначала отправь мне свою геолокацию!');
    }

    await bot.sendMessage(chatId, '⏳ Загружаю прогноз...');
    const forecast = await getForecast(userData.latitude, userData.longitude);

    if (!forecast) {
        return bot.sendMessage(chatId, '❌ Не удалось получить прогноз');
    }

    let message = `📊 *Прогноз для ${forecast.city.name}*\n\n`;

    forecast.list.forEach((item) => {
        const time = new Date(item.dt * 1000).toLocaleTimeString('ru-RU', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        const temp = Math.round(item.main.temp);
        const emoji = getWeatherEmoji(item.weather[0].icon);
        
        message += `${time} - ${emoji} *${temp}°C* ${item.weather[0].description}\n`;
    });

    await bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
});

// Команда /settings и кнопка "Настройки"
bot.onText(/\/settings|⚙️ Настройки/, (msg) => {
    const chatId = msg.chat.id;
    const userData = users[chatId] || {};
    const notifStatus = userData.notifications !== false ? '✅ Включены' : '❌ Выключены';

    const message = `⚙️ *Настройки*

📬 Уведомления: ${notifStatus}
📍 Локация: ${userData.latitude ? 'Установлена' : 'Не установлена'}

*Расписание уведомлений:*
🌅 Утро: 08:00
☀️ День: 13:00
🌆 Вечер: 19:00`;

    bot.sendMessage(chatId, message, {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: [
                [{ 
                    text: userData.notifications !== false ? '🔕 Выключить уведомления' : '🔔 Включить уведомления', 
                    callback_data: 'toggle_notifications' 
                }],
                [{ text: '📍 Обновить локацию', callback_data: 'update_location' }]
            ]
        }
    });
});

// Обработка inline кнопок
bot.on('callback_query', async (query) => {
    const chatId = query.message.chat.id;
    const data = query.data;

    if (!users[chatId]) {
        users[chatId] = { notifications: true };
    }

    if (data === 'toggle_notifications') {
        users[chatId].notifications = !users[chatId].notifications;
        saveUsers();

        const status = users[chatId].notifications ? '✅ Уведомления включены' : '🔕 Уведомления выключены';
        await bot.answerCallbackQuery(query.id, { text: status });
        
        // Обновляем сообщение настроек
        bot.emit('text', { 
            chat: { id: chatId }, 
            text: '/settings',
            from: query.from
        });
    }

    if (data === 'update_location') {
        await bot.answerCallbackQuery(query.id);
        await bot.sendMessage(chatId, '📍 Отправь новую геолокацию:', {
            reply_markup: {
                keyboard: [[{
                    text: '📍 Отправить геолокацию',
                    request_location: true
                }]],
                resize_keyboard: true,
                one_time_keyboard: true
            }
        });
    }
});

// Команда /help и кнопка "Помощь"
bot.onText(/\/help|❓ Помощь/, (msg) => {
    const chatId = msg.chat.id;

    const helpMessage = `❓ *Помощь*

*Основные команды:*
/start - Начать работу с ботом
/weather - Текущая погода
/forecast - Прогноз на ближайшие часы
/settings - Настройки уведомлений
/help - Это сообщение

*Как это работает:*
1. Отправьте боту свою геолокацию
2. Бот будет присылать погоду 3 раза в день
3. Вы можете запросить погоду в любое время

*Расписание уведомлений:*
🌅 08:00 - Утренний прогноз
☀️ 13:00 - Дневной прогноз
🌆 19:00 - Вечерний прогноз

💡 Вы можете включить/выключить уведомления в настройках.`;

    bot.sendMessage(chatId, helpMessage, { parse_mode: 'Markdown' });
});

// Обработка ошибок
bot.on('polling_error', (error) => {
    console.error('Ошибка polling:', error.message);
});

// Запуск бота
async function start() {
    console.log('🤖 Запуск Weather Bot...');
    
    // Проверка конфигурации
    if (!config.telegramToken) {
        console.error('❌ TELEGRAM_BOT_TOKEN не установлен!');
        process.exit(1);
    }
    if (!config.weatherApiKey) {
        console.error('❌ OPENWEATHER_API_KEY не установлен!');
        process.exit(1);
    }

    loadUsers();
    setupSchedule();
    
    console.log('✅ Бот успешно запущен!');
    console.log(`📊 Активных пользователей: ${Object.keys(users).length}`);
}

start();
