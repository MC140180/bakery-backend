const sequelize = require('../util/database')
const Sequelize = require("sequelize");
const OrderItems = sequelize.define('orderItems', {
    id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
    },
    quantity: {
        type: Sequelize.INTEGER,
        allowNull: false
    }
})

module.exports = OrderItems