# stage 1: install packages and build the next.js app
FROM node:24-alpine AS build
WORKDIR /app

# install packages first so docker can cache this step when only code changes
COPY package.json package-lock.json ./
# npm ci trips over a known npm bug with some optional wasm packages, so use install
RUN npm install --no-audit --no-fund

# NEXT_PUBLIC_ values get baked into the browser code at build time, so the backend address has to be known now.
# docker compose passes it in as a build arg
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
# tells next.config.ts to make the small standalone server (vercel doesn't need it)
ENV STANDALONE=true

COPY . .
RUN npm run build

# stage 2: only the built app goes in the final image, not node_modules or the source
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production

# standalone has its own server.js, but the static files and images need copying in
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public

# listen on every address so the port works from outside the container
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
