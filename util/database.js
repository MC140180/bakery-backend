const { Sequelize } = require('sequelize');
const process = require("process");

const sequelize = new Sequelize(process.env.databaseName ?? 'piekarnia', process.env.databaseUser ?? 'root' , process.env.password ?? 'finiszer1', {
        host: process.env.databaseUrl ?? '127.0.0.1',
        dialect: 'mysql'
    })



module.exports = sequelize