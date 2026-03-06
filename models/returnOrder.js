const sequelize = require('../util/database')
const Sequelize = require('sequelize')
const ReturnOrder = sequelize.define('returnOrder', {
    id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true
    },
    returnDate: {
        type: Sequelize.DATEONLY,
        allowNull: false,
    },
    realised: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
    }
})

module.exports = ReturnOrder