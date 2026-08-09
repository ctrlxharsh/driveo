FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ENV PORT=4000
ENV NODE_ENV=production

RUN npm run build

EXPOSE 4000

CMD ["npm", "start"]
