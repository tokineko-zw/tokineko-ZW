FROM node:24-alpine

WORKDIR /app

# Install dependencies first for Docker layer caching
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Copy source and build production frontend bundle
COPY . .
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

# Persistent directory for CMS JSON data store
RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
