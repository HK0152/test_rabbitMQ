const express = require("express");
const amqp = require('amqplib/callback_api');

let channel = null;

// RabbitMQ接続（リトライ機能付き）
function connectRabbitMQ() {
    amqp.connect('amqp://root:password@rabbitmq:5672', (error0, connection) => {
        if (error0) {
            console.log('RabbitMQ接続待機中...');
            setTimeout(connectRabbitMQ, 3000);
            return;
        }

        connection.createChannel((error1, ch) => {
            if (error1) {
                console.error('チャネル作成エラー:', error1);
                return;
            }

            channel = ch;
            channel.assertQueue('message', { durable: true });
            console.log('RabbitMQに接続しました');
        });
    });
}

connectRabbitMQ();


const app = express();

// 接続状態チェック
const checkConnection = (res) => {
    if (!channel) {
        res.status(503).json({ error: "RabbitMQに接続されていません" });
        return false;
    }
    return true;
};

app.get("/", (req, res) => res.send("Hello World"));

// メッセージをキューに追加
app.get('/message', (req, res) => {
    if (!checkConnection(res)) return;

    const message = req.query.message;
    if (!message) {
        return res.status(400).json({ error: "messageパラメータが必要です" });
    }

    channel.sendToQueue('message', Buffer.from(message), { persistent: true });
    res.json({ result: "メッセージキューに追加しました", message });
});

// メッセージを取得
app.get('/check_message', (req, res) => {
    if (!checkConnection(res)) return;

    channel.get('message', { noAck: true }, (err, msg) => {
        if (err) return res.status(500).json({ error: "サーバーエラーが発生しました" });
        res.json({ result: msg ? msg.content.toString() : "メッセージがありません" });
    });
});

app.listen(process.env.PORT || 3000, () => {
    console.log("Express WebApi listening on port " + (process.env.PORT || 3000));
});