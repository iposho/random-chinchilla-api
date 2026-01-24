# 🚀 Руководство по деплою

Это руководство поможет вам завершить настройку и задеплоить Random Chinchilla API на Vercel.

## ✅ Что уже готово

- ✅ Next.js проект настроен с TypeScript и App Router
- ✅ API endpoints реализованы (`/api/random` и `/api/random/info`)
- ✅ Фронтенд с документацией и тестером создан
- ✅ Скрипт загрузки в Cloudinary готов
- ✅ Git репозиторий инициализирован
- ✅ Все файлы закоммичены

## 📋 Оставшиеся шаги

### Шаг 1: Настройка Cloudinary (обязательно)

1. **Зарегистрируйтесь на Cloudinary:**
   - Перейдите на https://cloudinary.com/users/register_free
   - Создайте бесплатный аккаунт (25GB storage бесплатно)

2. **Получите credentials:**
   - После регистрации перейдите в Dashboard
   - Скопируйте:
     - Cloud Name
     - API Key
     - API Secret

3. **Создайте `.env.local` файл:**
   
   ```bash
   cp .env.local.example .env.local
   ```

4. **Заполните `.env.local` вашими credentials:**
   
   ```env
   CLOUDINARY_CLOUD_NAME=your_actual_cloud_name
   CLOUDINARY_API_KEY=your_actual_api_key
   CLOUDINARY_API_SECRET=your_actual_api_secret
   ```

### Шаг 2: Загрузка изображений в Cloudinary

После настройки `.env.local`:

```bash
npm run upload
```

Этот скрипт:
- Загрузит ~37 WebP изображений в Cloudinary
- Обновит `public/metadata.json` с Cloudinary URLs
- Займёт около 5-10 минут

**Примечание:** Вы можете пропустить этот шаг и сначала задеплоить на Vercel для тестирования API (изображения будут недоступны, но структура API будет работать).

### Шаг 3: Тестирование локально (опционально)

Запустите dev сервер:

```bash
npm run dev
```

Откройте http://localhost:3000 и протестируйте API через веб-интерфейс.

### Шаг 4: Push на GitHub

1. **Создайте репозиторий на GitHub:**
   - Перейдите на https://github.com/new
   - Назовите репозиторий (например, `random-chinchilla-api`)
   - **НЕ** добавляйте README, .gitignore или лицензию (они уже есть)

2. **Push кода на GitHub:**

   ```bash
   git remote add origin https://github.com/ваш-username/random-chinchilla-api.git
   git branch -M main
   git push -u origin main
   ```

### Шаг 5: Деплой на Vercel

1. **Зайдите на Vercel:**
   - Перейдите на https://vercel.com
   - Войдите через GitHub

2. **Импортируйте проект:**
   - Нажмите "Add New" → "Project"
   - Выберите ваш GitHub репозиторий `random-chinchilla-api`
   - Vercel автоматически определит Next.js

3. **Настройте Environment Variables:**
   
   Перед деплоем добавьте переменные окружения:
   
   - `CLOUDINARY_CLOUD_NAME` = ваш cloud name
   - `CLOUDINARY_API_KEY` = ваш api key
   - `CLOUDINARY_API_SECRET` = ваш api secret

4. **Деплой:**
   - Нажмите "Deploy"
   - Дождитесь завершения (2-3 минуты)
   - Получите URL вашего сайта (например, `chinchilla-wiki-api.vercel.app`)

### Шаг 6: Проверка работы

1. Откройте ваш Vercel URL
2. Попробуйте тестеры для `/api/random` и `/api/random/info`
3. Убедитесь, что изображения загружаются (если вы выполнили загрузку в Cloudinary)

## 🎉 Готово!

Ваше API теперь доступно по адресу:
- Документация: `https://ваш-домен.vercel.app`
- API: `https://ваш-домен.vercel.app/api/random`
- API Info: `https://ваш-домен.vercel.app/api/random/info`

## 🔄 Обновления

При любых изменениях в коде:

```bash
git add .
git commit -m "Описание изменений"
git push
```

Vercel автоматически задеплоит новую версию!

## 🐛 Troubleshooting

### Проблема: API возвращает 404

**Решение:** Убедитесь, что в `public/metadata.json` есть записи с `webpFile !== null`

### Проблема: Изображения не загружаются

**Решение:** 
1. Проверьте, что вы выполнили `npm run upload`
2. Проверьте Environment Variables в Vercel Dashboard
3. Убедитесь, что Cloudinary credentials правильные

### Проблема: Ошибка при сборке на Vercel

**Решение:**
1. Проверьте логи сборки в Vercel Dashboard
2. Убедитесь, что все зависимости установлены
3. Попробуйте пересобрать локально: `npm run build`

## 📚 Дополнительные ресурсы

- [Next.js Документация](https://nextjs.org/docs)
- [Vercel Документация](https://vercel.com/docs)
- [Cloudinary Документация](https://cloudinary.com/documentation)

## 💡 Следующие шаги

После успешного деплоя вы можете:

1. Добавить свой домен в Vercel
2. Настроить Vercel Analytics
3. Добавить rate limiting
4. Создать OpenAPI/Swagger документацию
5. Добавить больше endpoints (например, список всех изображений)

---

Удачи с деплоем! 🚀
