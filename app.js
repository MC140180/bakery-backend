const sequelize = require("./util/database");
const User = require("./models/users");
const Address = require("./models/address");
const Token = require("./models/token");
const Cart = require("./models/cart");
const Product = require("./models/products");
const Order = require("./models/order");
const ReturnOrder = require("./models/returnOrder");
const ReturnItems = require("./models/returnItems");
const CartItems = require("./models/cartItems");
const OrderItems = require("./models/orderItems");
const Avatar = require("./models/avatar");
const bcrypt = require("bcrypt");
const app = require("./util/startupApp");

User.hasMany(Product);
Product.belongsTo(User);
User.hasOne(Address);
Address.belongsTo(User);
User.hasMany(Token);
User.hasOne(Cart);
Cart.belongsTo(User);
Cart.belongsToMany(Product, {through: CartItems});
Product.belongsToMany(Cart, {through: CartItems, onDelete: "CASCADE"});
User.hasMany(Order);
Order.belongsTo(User);
Order.belongsToMany(Product, {through: OrderItems});
Product.belongsToMany(Order, {through: OrderItems, onDelete: "CASCADE"});
User.hasMany(ReturnOrder);
User.hasOne(Avatar);
Avatar.belongsTo(User);
ReturnOrder.belongsTo(User);
ReturnOrder.belongsToMany(Product, {through: ReturnItems});
Product.belongsToMany(ReturnOrder, {
    through: ReturnItems,
    onDelete: "CASCADE",
});

sequelize
    .sync()
    .then(() => {
        app.listen(300)
    }).catch(console.error)

async function createAdmin() {
    const user = await User.findOne({where: {email: 'admin'}})
    if (user) {
        return
    }
    await User.create({
        name: 'admin',
        email: 'admin',
        registered: true,
        role: 1,
        password: bcrypt.hashSync('admin', 10)
    }).catch(console.error)
}

