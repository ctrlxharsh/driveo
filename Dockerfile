FROM node:22-slim

# Install Python 3, pip, and system utilities
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    python3-venv \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies globally
COPY apps/cardealer/requirements.txt ./apps/cardealer/requirements.txt
COPY services/car-scraper/requirements.txt ./services/car-scraper/requirements.txt
RUN pip3 install --no-cache-dir --break-system-packages -r ./apps/cardealer/requirements.txt -r ./services/car-scraper/requirements.txt

# Install Node.js dependencies for all apps inside the monorepo
COPY apps/cardealer/package*.json ./apps/cardealer/
COPY apps/cardealer/mcp-app-server/package*.json ./apps/cardealer/mcp-app-server/
COPY apps/driveo/package*.json ./apps/driveo/

RUN cd apps/cardealer && npm ci
RUN cd apps/cardealer/mcp-app-server && npm ci
RUN cd apps/driveo && npm ci

# Copy full monorepo codebase
COPY . .

# Expose ports for Next.js (3000), MCP Server (4000), and Driveo Vite UI (5173)
EXPOSE 3000 4000 5173

ENV PORT=3000
ENV DB_PATH=/app/apps/cardealer/car_database.sqlite

RUN chmod +x /app/entrypoint.sh

CMD ["/app/entrypoint.sh"]
