FROM node:18-alpine

# Create app directory
WORKDIR /usr/src/app


# Install app dependencies (all, not just production, for dev/live reload)
COPY package.json ./
RUN npm install

# Bundle app source
COPY . .

EXPOSE 3001
CMD [ "npm", "start" ]
