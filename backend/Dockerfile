FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
COPY tsconfig.json ./
COPY src ./src
COPY prisma ../prisma
RUN npm install
RUN npx prisma generate --schema=../prisma/schema.prisma
RUN npm run build
EXPOSE 5000
CMD ["npm", "run", "start"]
