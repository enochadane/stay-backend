FROM node:22-alpine AS builder

WORKDIR /usr/src/app

# Install dependencies only (layer caching)
COPY package.json yarn.lock ./
RUN apk add --no-cache git \
    && yarn install --frozen-lockfile --production=false

# Copy source files
COPY . .

# Build the app
RUN NODE_OPTIONS="--max-old-space-size=4096" yarn build

# --- Production image ---
FROM node:22-alpine

WORKDIR /usr/src/app

# Install only production dependencies
COPY package.json yarn.lock ./
RUN apk add --no-cache git \
    && yarn install --frozen-lockfile --production=true

# Copy built files from builder
COPY --from=builder /usr/src/app/dist ./dist

# Copy any other needed files (e.g., migrations, public assets)
# COPY --from=builder /usr/src/app/public ./public

ENV NODE_ENV=production

CMD ["node", "dist/main.js"]