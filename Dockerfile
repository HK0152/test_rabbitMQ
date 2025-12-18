FROM node:alpine

WORKDIR /app

COPY package*.json ./

RUN npm install 

COPY . .

# package.jsonが更新された場合に備えて、再度npm installを実行
RUN npm install

EXPOSE 3000

CMD [ "node", "index.js" ]