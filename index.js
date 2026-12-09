require('dotenv').config();

const path = require('path');
const express = require('express');
const { MongoClient } = require('mongodb');
const app = express();

app.use(express.json({ limit: '10kb' }));

const allowedOrigins = new Set(
    (process.env.ALLOWED_ORIGINS || 'https://ryleedotcom.github.io')
        .split(',')
        .map(function (origin) { return origin.trim(); })
        .filter(Boolean)
);

app.use(function (request, response, next) {
    if (!request.path.startsWith('/api/')) return next();

    const origin = request.get('Origin');
    if (!origin) {
        return request.method === 'OPTIONS' ? response.sendStatus(204) : next();
    }

    const sameHostOrigin = origin === `http://${request.get('host')}` ||
        origin === `https://${request.get('host')}`;
    if (!sameHostOrigin && !allowedOrigins.has(origin)) {
        return response.status(403).json({ error: 'Origin not allowed.' });
    }

    response.set('Access-Control-Allow-Origin', origin);
    response.vary('Origin');
    if (request.method === 'OPTIONS') {
        response.set('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
        response.set('Access-Control-Allow-Headers', 'Content-Type');
        return response.sendStatus(204);
    }

    next();
});

let mongoClient;
let scoresCollectionPromise;

async function getScoresCollection() {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is not configured');
    }

    if (!mongoClient) {
        mongoClient = new MongoClient(process.env.MONGODB_URI);
    }

    if (!scoresCollectionPromise) {
        scoresCollectionPromise = mongoClient.connect()
            .then(async function () {
                const collection = mongoClient.db('gaytattoo').collection('scores');
                await collection.createIndex({ attemptId: 1 }, { unique: true });
                await collection.createIndex({ points: -1, createdAt: -1 });
                return collection;
            })
            .catch(function (error) {
                scoresCollectionPromise = undefined;
                throw error;
            });
    }

    return scoresCollectionPromise;
}

const validScoreValues = new Set(['67', '420', '69', '222', '11', '50', '88']);

function isValidScore(score) {
    return typeof score === 'string' && validScoreValues.has(score);
}

function hasOneAnswerPerQuestion(answers) {
    if (!Array.isArray(answers) || answers.length !== 7) return false;

    const answeredQuestions = new Set();
    for (const answer of answers) {
        const match = typeof answer === 'string' && answer.match(/^q([1-7])a[1-4]$/);
        if (!match || answeredQuestions.has(match[1])) return false;
        answeredQuestions.add(match[1]);
    }

    return answeredQuestions.size === 7;
}

app.get('/api/scores', async function (request, response) {
    try {
        const collection = await getScoresCollection();
        const scores = await collection.find({}, {
            projection: { _id: 0, name: 1, score: 1, points: 1 }
        })
            .sort({ points: -1, createdAt: -1 })
            .limit(10)
            .toArray();
        response.json({ scores: scores });
    } catch (error) {
        console.error('Could not load score leaderboard:', error.message);
        response.status(503).json({ error: 'Could not load the leaderboard. Check the server MongoDB connection.' });
    }
});

app.put('/api/scores/:attemptId', async function (request, response) {
    const attemptId = request.params.attemptId;
    const { name, score, points, answers } = request.body || {};

    if (!/^[A-Za-z0-9-]{10,80}$/.test(attemptId) ||
        typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 60 ||
        !isValidScore(score) || !Number.isInteger(points) || points < 1 || points > 7 ||
        !hasOneAnswerPerQuestion(answers)) {
        return response.status(400).json({ error: 'Invalid quiz score submission.' });
    }

    try {
        const collection = await getScoresCollection();
        const now = new Date();
        await collection.updateOne(
            { attemptId: attemptId },
            {
                $set: { name: name.trim(), score: score, points: points, answers: answers, updatedAt: now },
                $setOnInsert: { attemptId: attemptId, createdAt: now }
            },
            { upsert: true }
        );
        response.json({ saved: true });
    } catch (error) {
        console.error('Could not save quiz score:', error.message);
        response.status(503).json({ error: 'Could not save the score. Check the server MongoDB connection.' });
    }
});

const publicFiles = {
    '/': 'index.html',
    '/index.html': 'index.html',
    '/camera.html': 'camera.html',
    '/quiz.html': 'quiz.html',
    '/results.html': 'results.html',
    '/script.js': 'script.js',
    '/results-camera.js': 'results-camera.js',
    '/sketch.js': 'sketch.js',
    '/style.css': 'style.css',
    '/api-config.js': 'api-config.js',
    '/music.mp3': 'music.mp3',
    '/dudes.png': 'dudes.png',
    '/tattoos.png': 'tattoos.png'
};

Object.entries(publicFiles).forEach(function ([route, file]) {
    const quizRoute = route === '/' ? ['/quiz', '/quiz/'] : `/quiz${route}`;
    app.get([route, quizRoute].flat(), function (request, response) {
        response.sendFile(path.join(__dirname, file));
    });
});

app.use('/assetts', express.static(path.join(__dirname, 'assetts')));
app.use('/quiz/assetts', express.static(path.join(__dirname, 'assetts')));

let rides = {
    "data" : [
        {
            name : "Pirates of the Caribbean",
            info: "A classic slow dark boat ride through swashbuckling pirate caves and towns."
        },
        {
            name: "Peter Pan’s Flight",
            info: "A suspended dark ride that flies over miniature scenes of London and Neverland."
        },
        {
            name: "Space Mountain",
            info: "An indoor space-themed dark roller coaster in the dark."
        }
    ]
   
}

//app.get('/', (request, response)=> {
    //response.send("boo!");
//})
app.get('/about', (request, response)=> {
    response.send("this page will be your final resting place");
})

app.get('/rides', (req,res)=> {
    res.json(rides);
})

app.get('/rides/:rides', (req,res) => {
    console.log(req.params);
    let user_rides = req.params.rides;
    let user_obj;
    for(let i=0; i<rides.data.length; i++) {
        if(user_rides == rides.data[i].name) {
            user_obj = rides.data[i];
        }
    }
    console.log(user_obj);
    if(user_obj){
        res.json(user_obj);
    } else {
        res.json({status: "sowyy we aint got this one yet"})
    }

    res.send("hi");
})



const port = Number(process.env.PORT) || 4500;
app.listen(port, ()=> {
    console.log(`app is listening on port ${port}`);
})