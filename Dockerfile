FROM node:22-alpine

WORKDIR /app
COPY package.json ./
COPY bin ./bin
COPY lib ./lib
COPY SKILL.md README.md server.json ./

RUN chmod +x ./bin/mcp-server.mjs ./bin/agent-loop.mjs

ENTRYPOINT ["node", "/app/bin/mcp-server.mjs"]
