const pool = require("./db");

const query = (text, params) => pool.query(text, params);

module.exports = query;