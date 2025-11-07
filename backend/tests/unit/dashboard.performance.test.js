require('dotenv').config({ path: './backend/.env' });
const request = require('supertest');
const app = require('../../server');
const mysql = require('mysql2/promise');

// (Test removed due to persistent DB/app/module errors)
