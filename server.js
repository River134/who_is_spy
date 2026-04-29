const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const games = new Map();

function generateGameId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

const wordPairs = [
    ["苹果", "香蕉"], ["狗", "狼"], ["咖啡", "奶茶"], ["手机", "电脑"],
    ["汽车", "火车"], ["足球", "篮球"], ["飞机", "火箭"], ["大米", "面粉"],
    ["白酒", "啤酒"], ["手表", "时钟"], ["皮鞋", "布鞋"], ["猪肉", "牛肉"],
    ["地铁", "公交"], ["小说", "散文"], ["钢琴", "吉他"], ["相机", "摄像机"],
    ["耳机", "音响"], ["苹果", "梨子"], ["猫", "狗"], ["西瓜", "哈密瓜"],
    ["可乐", "雪碧"], ["电视", "电脑"], ["沙发", "椅子"], ["被子", "毯子"],
    ["飞机", "鸟"], ["火车", "高铁"], ["面包", "蛋糕"], ["米饭", "粥"],
    ["钱包", "卡包"]
];

app.post('/api/create-game', (req, res) => {
    const { civilian, spy, whiteboard, password } = req.body;

    if (civilian < 1 || spy < 1) {
        return res.status(400).json({ error: '人数设置不正确' });
    }

    if (!password || password.length < 4) {
        return res.status(400).json({ error: '密码至少4位' });
    }

    const totalPlayers = civilian + spy + whiteboard;
    const gameId = generateGameId();
    const wordPair = wordPairs[Math.floor(Math.random() * wordPairs.length)];

    const players = [];

    for (let i = 0; i < civilian; i++) {
        players.push({
            number: i + 1,
            role: 'civilian',
            word: wordPair[0],
            revealed: false
        });
    }

    for (let i = 0; i < spy; i++) {
        players.push({
            number: civilian + i + 1,
            role: 'spy',
            word: wordPair[1],
            revealed: false
        });
    }

    for (let i = 0; i < whiteboard; i++) {
        players.push({
            number: civilian + spy + i + 1,
            role: 'whiteboard',
            word: '???',
            revealed: false
        });
    }

    const gameData = {
        gameId,
        password,
        civilians: civilian,
        spies: spy,
        whiteboards: whiteboard,
        totalPlayers,
        civilianWord: wordPair[0],
        spyWord: wordPair[1],
        players: shuffleArray(players),
        createdAt: Date.now()
    };

    games.set(gameId, gameData);

    setTimeout(() => {
        games.delete(gameId);
    }, 24 * 60 * 60 * 1000);

    res.json({
        gameId,
        totalPlayers,
        civilianWord: wordPair[0],
        spyWord: wordPair[1],
        players: gameData.players.map(p => ({
            number: p.number,
            role: p.role,
            revealed: p.revealed
        }))
    });
});

app.post('/api/get-player-card', (req, res) => {
    const { gameId, playerNumber } = req.body;

    const game = games.get(gameId);

    if (!game) {
        return res.status(404).json({ error: '游戏不存在或已过期' });
    }

    const number = parseInt(playerNumber);

    if (number < 1 || number > game.totalPlayers) {
        return res.status(400).json({ error: `玩家号码必须在 1 - ${game.totalPlayers} 之间` });
    }

    const player = game.players.find(p => p.number === number);

    if (!player) {
        return res.status(404).json({ error: '玩家不存在' });
    }

    player.revealed = true;

    res.json({
        number: player.number,
        role: player.role,
        word: player.word
    });
});

app.post('/api/get-game-info', (req, res) => {
    const { gameId, password } = req.body;

    const game = games.get(gameId);

    if (!game) {
        return res.status(404).json({ error: '游戏不存在或已过期' });
    }

    if (game.password !== password) {
        return res.status(401).json({ error: '密码错误' });
    }

    res.json({
        gameId: game.gameId,
        totalPlayers: game.totalPlayers,
        civilianWord: game.civilianWord,
        spyWord: game.spyWord,
        players: game.players.map(p => ({
            number: p.number,
            role: p.role,
            word: p.word,
            revealed: p.revealed
        }))
    });
});

app.get('/api/check-game/:gameId', (req, res) => {
    const { gameId } = req.params;
    const game = games.get(gameId);

    if (!game) {
        return res.json({ exists: false });
    }

    res.json({
        exists: true,
        totalPlayers: game.totalPlayers,
        revealedCount: game.players.filter(p => p.revealed).length
    });
});

app.listen(PORT, () => {
    console.log(`谁是卧底服务器运行在 http://localhost:${PORT}`);
});