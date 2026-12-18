FROM node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && mkdir logs && chown node:node logs
COPY --chown=node:node src/ src/
ENV NODE_ENV=production PORT=5000
USER node
EXPOSE 5000
CMD ["node", "--import", "./src/config/preload.js", "src/server.js"]
