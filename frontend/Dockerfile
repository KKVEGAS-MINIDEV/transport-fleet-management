FROM node:22-alpine

WORKDIR /app

# Install dependencies first (leverage Docker cache)
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy application files
COPY . .

# Expose Next.js port
EXPOSE 3000

# Start in development mode
CMD ["npm", "run", "dev"]
