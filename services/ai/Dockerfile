FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY main.js ./
ENV PORT=8000
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://localhost:8000/health || exit 1
CMD ["node", "main.js"]
