const sequelize = require('../util/database')
const Sequelize = require('sequelize')
const expirationDate = new Date()
const Token = sequelize.define('token', {
    id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true
    },
    value: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    expiresIn: {
        type: Sequelize.DATE,
        defaultValue: new Date(expirationDate.setMinutes(expirationDate.getMinutes() + 60))
    }
})

module.exports = Token