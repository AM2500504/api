FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

# App sourcecod3
COPY . .

RUN mkdir -p uploads

EXPOSE 3000

CMD ["node", "server.js"]
