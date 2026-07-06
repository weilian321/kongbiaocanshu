FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --production

COPY dist/ ./dist/
COPY agent/config/ ./agent/config/
COPY data/ ./data/

RUN mkdir -p /app/data/reports /app/data/uploads /app/data/logs

EXPOSE 3000

ENV NODE_ENV=production

CMD ["node", "dist/agent/index.js"]
