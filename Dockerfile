FROM node:20-alpine

# Встановлюємо робочу директорію
WORKDIR /usr/src/app

# Копіюємо файли залежностей
COPY package*.json ./

# Встановлюємо лише production-залежності
RUN npm ci --omit=dev

# Копіюємо вихідний код (секрети виключено через .dockerignore)
COPY . .

# Налаштовуємо права доступу для користувача node
RUN chown -R node:node /usr/src/app
USER node

EXPOSE 3000
CMD ["node", "server/index.js"]
