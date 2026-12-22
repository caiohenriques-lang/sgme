FROM node:22-alpine

ENV NODE_ENV=production
ENV PORT=8080
ENV CLOUD_RUN_REGION=southamerica-east1

WORKDIR /app

COPY package.json server.js ./

USER node

EXPOSE 8080

CMD ["node", "server.js"]
