# Stage 1 — build React app
FROM node:24.22.3-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# Vite inlines import.meta.env.* at build time, so these must be build args,
# not runtime env vars — set them in docker-compose.yml's build.args.
ARG VITE_API_URL
ARG VITE_APP_NAME
# N68: Cloudflare Turnstile site key (public; empty = no human check on the login pages)
ARG VITE_TURNSTILE_SITE_KEY
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_APP_NAME=$VITE_APP_NAME
ENV VITE_TURNSTILE_SITE_KEY=$VITE_TURNSTILE_SITE_KEY
RUN npm run build

# Stage 2 — serve with nginx
FROM nginx:1.31.10-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
