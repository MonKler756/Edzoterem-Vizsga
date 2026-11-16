
const express = require('express');
const router = express.Router();
const db = require('../database/database');

router.get('/', (req, res) => {
    try {
        const exercises = db.prepare(
            'SELECT * FROM exercises'
        ).all();

        res.json(exercises);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Hiba a gyakorlatok lekérésekor!'
        });
    }
});

module.exports = router;
