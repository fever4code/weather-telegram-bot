# 🌤️ Weather Telegram Bot

Telegram бот для мониторинга погоды с автоматическими уведомлениями 3 раза в день.

## 📋 Возможности

- 🌡️ Текущая погода по геолокации
- 📊 Прогноз на ближайшие часы
- 🔔 Автоматические уведомления в 08:00, 13:00 и 19:00
- ⚙️ Настройка уведомлений
- 💾 Сохранение локации пользователей

## 🛠️ Требования

- Ubuntu 22.04
- Node.js 18+
- Telegram Bot Token
- OpenWeatherMap API Key

---

## 📝 Шаг 1: Получение API ключей

### 1.1 Telegram Bot Token

1. Откройте Telegram и найдите [@BotFather](https://t.me/BotFather)
2. Отправьте команду `/newbot`
3. Введите имя бота (например: "Мой Погодный Бот")
4. Введите username бота (например: `my_weather_123_bot`)
5. Скопируйте полученный токен

### 1.2 OpenWeatherMap API Key

1. Зарегистрируйтесь на [OpenWeatherMap](https://openweathermap.org/api)
2. Перейдите в [API Keys](https://home.openweathermap.org/api_keys)
3. Создайте новый ключ или скопируйте существующий
4. ⚠️ Ключ активируется в течение 10-30 минут после создания

---

## 🖥️ Шаг 2: Подготовка сервера Ubuntu 22.04

### 2.1 Обновление системы

```bash
sudo apt update && sudo apt upgrade -y
```

### 2.2 Установка Node.js 20 LTS

```bash
# Добавляем репозиторий NodeSource
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -

# Устанавливаем Node.js
sudo apt install -y nodejs

# Проверяем версии
node --version  # Должно быть v20.x.x
npm --version   # Должно быть 10.x.x
```

### 2.3 Установка Git (если нужно)

```bash
sudo apt install -y git
```

---

## 📦 Шаг 3: Установка бота

### 3.1 Копирование файлов на сервер

**Вариант A: Через Git (если есть репозиторий)**
```bash
cd ~
git clone https://github.com/your-username/weather-bot.git
cd weather-bot
```

**Вариант B: Через SCP (копирование с локальной машины)**
```bash
# На локальной машине:
scp -r ./weather-bot ubuntu@your-server-ip:~/
```

**Вариант C: Создать файлы вручную**
```bash
mkdir -p ~/weather-bot/src ~/weather-bot/data
cd ~/weather-bot
# Затем создайте файлы bot.js и package.json вручную
```

### 3.2 Установка зависимостей

```bash
cd ~/weather-bot
npm install
```

### 3.3 Настройка переменных окружения

```bash
# Создаём файл .env
nano ~/.env

# Или через echo:
cat > ~/weather-bot/.env << 'EOF'
TELEGRAM_BOT_TOKEN=ваш_токен_от_botfather
OPENWEATHER_API_KEY=ваш_ключ_openweathermap
EOF

# Защищаем файл
chmod 600 ~/weather-bot/.env
```

---

## 🧪 Шаг 4: Тестирование

### 4.1 Запуск в ручном режиме

```bash
cd ~/weather-bot

# Загружаем переменные окружения
export $(cat .env | xargs)

# Запускаем бота
node src/bot.js
```

Вы должны увидеть:
```
🤖 Запуск Weather Bot...
📅 Расписание уведомлений настроено: 08:00, 13:00, 19:00
✅ Бот успешно запущен!
📊 Активных пользователей: 0
```

### 4.2 Проверка в Telegram

1. Найдите вашего бота в Telegram
2. Отправьте `/start`
3. Отправьте геолокацию
4. Проверьте команды `/weather` и `/forecast`

Нажмите `Ctrl+C` для остановки.

---

## 🚀 Шаг 5: Настройка автозапуска (systemd)

### 5.1 Создание service файла

```bash
sudo nano /etc/systemd/system/weather-bot.service
```

Вставьте содержимое:

```ini
[Unit]
Description=Weather Telegram Bot
Documentation=https://github.com/your-repo/weather-bot
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/weather-bot
ExecStart=/usr/bin/node src/bot.js
Restart=on-failure
RestartSec=10

# Переменные окружения
EnvironmentFile=/home/ubuntu/weather-bot/.env

# Логирование
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=weather-bot

# Безопасность
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
```

⚠️ **Важно:** Замените `ubuntu` на ваше имя пользователя, если отличается.

### 5.2 Активация и запуск сервиса

```bash
# Перезагружаем systemd
sudo systemctl daemon-reload

# Включаем автозапуск при старте системы
sudo systemctl enable weather-bot

# Запускаем бота
sudo systemctl start weather-bot

# Проверяем статус
sudo systemctl status weather-bot
```

---

## 📊 Управление ботом

### Основные команды

```bash
# Статус бота
sudo systemctl status weather-bot

# Запустить бота
sudo systemctl start weather-bot

# Остановить бота
sudo systemctl stop weather-bot

# Перезапустить бота
sudo systemctl restart weather-bot

# Просмотр логов в реальном времени
sudo journalctl -u weather-bot -f

# Просмотр последних 100 строк логов
sudo journalctl -u weather-bot -n 100

# Логи за сегодня
sudo journalctl -u weather-bot --since today
```

---

## 🔧 Настройка часового пояса

Проверьте и установите правильный часовой пояс:

```bash
# Проверить текущий часовой пояс
timedatectl

# Установить часовой пояс (например, Киев)
sudo timedatectl set-timezone Europe/Kiev

# Или Москва
sudo timedatectl set-timezone Europe/Moscow
```

---

## 📁 Структура проекта

```
weather-bot/
├── src/
│   └── bot.js          # Основной код бота
├── data/
│   └── users.json      # Данные пользователей (создаётся автоматически)
├── .env                # Переменные окружения (создаёте вы)
├── .env.example        # Пример переменных окружения
├── package.json        # Зависимости проекта
├── weather-bot.service # Файл systemd сервиса
└── README.md           # Эта инструкция
```

---

## ⚙️ Изменение расписания уведомлений

Откройте файл `src/bot.js` и найдите функцию `setupSchedule()`:

```javascript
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
}
```

**Формат cron:** `минуты часы день месяц день_недели`

Примеры:
- `'0 7 * * *'` - каждый день в 07:00
- `'30 12 * * *'` - каждый день в 12:30
- `'0 9 * * 1-5'` - в 09:00 по будням

После изменения перезапустите бота:
```bash
sudo systemctl restart weather-bot
```

---

## 🔒 Безопасность

### Настройка файрвола (UFW)

```bash
# Включаем файрвол
sudo ufw enable

# Разрешаем SSH
sudo ufw allow ssh

# Проверяем статус
sudo ufw status
```

### Защита .env файла

```bash
chmod 600 ~/weather-bot/.env
```

---

## 🐛 Решение проблем

### Бот не запускается

```bash
# Проверьте логи
sudo journalctl -u weather-bot -n 50

# Проверьте синтаксис .env
cat ~/weather-bot/.env

# Проверьте права доступа
ls -la ~/weather-bot/
```

### Уведомления не приходят

1. Проверьте часовой пояс: `timedatectl`
2. Проверьте, что пользователь отправил геолокацию
3. Проверьте настройки в боте: команда `/settings`

### Ошибка API OpenWeatherMap

- Убедитесь, что ключ активирован (до 30 минут после создания)
- Проверьте лимиты бесплатного плана (1000 запросов/день)

---

## 📞 Команды бота для пользователей

| Команда | Описание |
|---------|----------|
| `/start` | Начать работу с ботом |
| `/weather` | Текущая погода |
| `/forecast` | Прогноз на ближайшие часы |
| `/settings` | Настройки уведомлений |
| `/help` | Справка |

---

## 📄 Лицензия

MIT License
