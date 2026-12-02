const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { get, run } = require('../database/helpers');
const { verifyToken } = require('../middleware/auth');
const validate = require('../middleware/validate');
const router = express.Router();

function tokenKeszites(felhasznalo) {
  return jwt.sign(
    { id: felhasznalo.id, email: felhasznalo.email, szerepkor: felhasznalo.szerepkor },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
}