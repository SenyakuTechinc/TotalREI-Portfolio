FROM node:22-alpine AS build

WORKDIR /app

ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_ALLOW_DEV_AUTH=false
ARG NEXT_PUBLIC_USE_SAMPLE_DATA=false

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_ALLOW_DEV_AUTH=$NEXT_PUBLIC_ALLOW_DEV_AUTH
ENV NEXT_PUBLIC_USE_SAMPLE_DATA=$NEXT_PUBLIC_USE_SAMPLE_DATA

COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/database/package.json packages/database/package.json
RUN npm ci

COPY . .
RUN npm run build -w @totalrei/web

FROM node:22-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/apps/web/package.json apps/web/package.json
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/apps/web/.next apps/web/.next
COPY --from=build /app/apps/web/next.config.ts apps/web/next.config.ts

EXPOSE 3000
CMD ["npm", "run", "start", "-w", "@totalrei/web", "--", "--hostname", "0.0.0.0", "--port", "3000"]
