FROM node:22-alpine

WORKDIR /usr/src/app

COPY package.json ./
COPY yarn.lock ./

ENV NODE_ENV production

RUN apk add git

RUN npm pkg delete scripts.prepare

RUN yarn install --frozen-lockfile --prod

COPY . .

RUN yarn global add @nestjs/cli

RUN yarn build

CMD [ "node", "dist/main.js" ]