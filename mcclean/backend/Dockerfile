FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

RUN mkdir -p /app/uploads/misc /app/uploads/before /app/uploads/after /app/uploads/issue

EXPOSE 3001

CMD ["node", "src/index.js"]
