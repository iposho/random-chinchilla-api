# 🐭 Random Chinchilla API

API для получения случайных изображений шиншилл из Wikimedia Commons. Построен на Next.js 15 с TypeScript, хостится на Vercel, изображения хранятся в Cloudinary.

## ✨ Особенности

- 🎲 Случайные изображения домашних шиншилл
- 📝 Метаданные с информацией об авторе и ссылкой на Wikimedia
- ⚡ Serverless API на Next.js
- 🖼️ Оптимизированные WebP изображения через Cloudinary
- 📚 Интерактивная документация API
- 🌐 Деплой на Vercel

## 🚀 Быстрый старт

### Локальная разработка

1. **Установите зависимости:**

```bash
npm install
```

2. **Создайте `.env.local` файл:**

```bash
cp .env.local.example .env.local
```

3. **Заполните переменные окружения в `.env.local`:**

Зарегистрируйтесь на [cloudinary.com](https://cloudinary.com) и получите credentials:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

4. **Запустите dev сервер:**

```bash
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000) в браузере.

### Загрузка изображений в Cloudinary

После настройки Cloudinary credentials:

```bash
npm run upload
```

Этот скрипт:
- Загрузит все WebP изображения из `images-webp/` в Cloudinary
- Обновит `public/metadata.json` с Cloudinary URLs
- Создаст чекпоинты каждые 5 загрузок

## 📡 API Endpoints

### GET /api/random

Возвращает случайное изображение шиншиллы с метаданными.

**Response:**
```json
{
  "image": "https://res.cloudinary.com/.../chinchilla.webp",
  "author": "Wikipedia User",
  "mediawikiUrl": "https://commons.wikimedia.org/wiki/File:...",
  "basename": "Chinchilla_1"
}
```

### GET /api/random/info

Возвращает только метаданные без изображения.

**Response:**
```json
{
  "basename": "Chinchilla_1",
  "author": "Wikipedia User",
  "mediawikiUrl": "https://commons.wikimedia.org/wiki/File:...",
  "webpFile": "File_Chinchilla_1_by_User.webp",
  "cloudinaryUrl": "https://res.cloudinary.com/..."
}
```

## 🛠️ Технологический стек

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Image Storage:** Cloudinary
- **Hosting:** Vercel
- **Image Source:** Wikimedia Commons

## 📁 Структура проекта

```
random-chinchilla-api/
├── app/
│   ├── api/
│   │   └── random/           # API endpoints
│   ├── layout.tsx            # Root layout
│   ├── page.tsx              # Главная страница
│   └── globals.css           # Global styles
├── lib/
│   ├── cloudinary.ts         # Cloudinary utilities
│   └── metadata.ts           # Metadata loader
├── types/
│   └── chinchilla.ts         # TypeScript types
├── scripts/
│   ├── index.js              # Wiki parser (original)
│   ├── convert-to-webp.js    # WebP converter (original)
│   └── upload-to-cloudinary.ts # Cloudinary uploader
├── public/
│   └── metadata.json         # Image metadata
└── images-webp/              # Local WebP images
```

## 🚢 Деплой на Vercel

1. **Создайте Git репозиторий:**

```bash
git init
git add .
git commit -m "Initial commit"
```

2. **Push на GitHub:**

   ```bash
   git remote add origin https://github.com/yourusername/random-chinchilla-api.git
   git push -u origin main
   ```

3. **Подключите к Vercel:**

- Зайдите на [vercel.com](https://vercel.com)
- Импортируйте ваш GitHub репозиторий
- Vercel автоматически определит Next.js проект

4. **Настройте Environment Variables в Vercel:**

В настройках проекта добавьте:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

5. **Деплой:**

Vercel автоматически задеплоит ваш проект!

## 🔧 Скрипты

- `npm run dev` - Запуск dev сервера
- `npm run build` - Сборка для продакшена
- `npm start` - Запуск продакшен сервера
- `npm run upload` - Загрузка изображений в Cloudinary

## 📝 Оригинальные скрипты

В директории `scripts/` сохранены оригинальные скрипты:

- `index.js` - Парсер Wikimedia Commons для скачивания изображений
- `convert-to-webp.js` - Конвертер изображений в WebP формат

Используйте их для пополнения коллекции изображений.

## 📊 Статистика

Текущая коллекция: ~100 изображений домашних шиншилл из категории [Domestic_chinchilla](https://commons.wikimedia.org/wiki/Category:Domestic_chinchilla).

## 📄 Лицензия

Изображения из Wikimedia Commons распространяются под различными свободными лицензиями. Каждое изображение содержит ссылку на оригинал с информацией о лицензии и авторе.

## 🤝 Вклад

Contributions are welcome! Feel free to open issues or submit pull requests.

---

Made with ❤️ by [Pavel Kuzyakin](https://kuzyak.in) using Next.js and Cloudinary
