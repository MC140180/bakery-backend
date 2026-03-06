const Order = require("../models/order");
const moment = require("moment-timezone");
const Product = require("../models/products");
const Address = require("../models/address");
const User = require("../models/users");
const sequelize = require("../util/database");
const { Op, or } = require("sequelize");
const fsPromises = require("fs").promises;
const path = require("path");
const Cart = require("../models/cart");
const OrderItems = require("../models/orderItems");

exports.fetchOrders = async (req, res, next) => {
  const from = req.query.from;
  const end = req.query.to;
  const userId = req.query.key;
  const orders = await Order.findAll({
    where: {
      ...(end && from
        ? {
            realisationDate: {
              [Op.gte]: new Date(from).toISOString(),
              [Op.lte]: new Date(end).toISOString(),
            },
          }
        : from
          ? {
              realisationDate: {
                [Op.gte]: new Date(from).toISOString(),
              },
            }
          : end
            ? {
                realisationDate: {
                  [Op.lte]: new Date(end).toISOString(),
                },
              }
            : {}),
      ...(userId ? { userId: userId } : {}),
    },
    include: [
      {
        model: Product,
      },
      {
        model: User,
        attributes: ["name", "email"],
        include: {
          model: Address,
        },
      },
    ],
  });
  res.send(orders);
};

exports.fetchOrdersPerDestination = async (req, res, next) => {
  const destination = req.params.dest;
  const from = req.query.from;
  const end = req.query.end;
  const userId = req.query.key;
  const orders = await Order.findAll({
    where: {
      ...(end
        ? {
            realisationDate: {
              [Op.gte]: new Date(from).toISOString(),
              [Op.lt]: new Date(end).toISOString(),
            },
          }
        : from
          ? {
              realisationDate: moment(from).toISOString(),
            }
          : {}),
      ...(userId ? { userId: userId } : {}),
    },
    include: [
      {
        model: Product,
        where: { destination: destination },
      },
      {
        model: User,
        attributes: ["name", "email"],
        include: {
          model: Address,
        },
      },
    ],
  });
  res.send(orders);
};

exports.updateOrderByRealisationDate = async (req, res, next) => {
  const products = req.body.products;
  const userId = req.body.client;
  const realisationDate = moment(req.params.realisationDate);
  if (!products) {
    return res.send("nothing to add");
  }
  try {
    const addedOrder = await sequelize.transaction(async (t) => {
      const user = await User.findByPk(userId);
      const orders = await user.getOrders({
        where: { realisationDate: realisationDate.toISOString() },
        transaction: t,
      });
      let order = orders[0];
      if (!order) {
        order = await user.createOrder({
          realisationDate: realisationDate,
          transaction: t,
        });
      }

      return await Promise.all(
        products.map(async (product) => {
          const productModel = await Product.findByPk(product.id, {
            transaction: t,
          });
          const productsFromOrder = await order.getProducts({
            where: { id: product.id },
            transaction: t,
          });
          const productFromOrder = productsFromOrder[0];

          if (productModel) {
            await order.addProduct(productModel, {
              through: {
                quantity: product.quantity,
              },
              transaction: t,
            });
            return { productModel, quantity: product.quantity };
          }

          return null;
        }),
      );
    });
    res.json({
      addedOrder,
      clientId: userId,
    });
  } catch (err) {
    res.status(500).json({
      error: err,
    });
  }
};

exports.getOrderById = async (req, res, next) => {
  const orderId = req.params.orderId;

  try {
    const order = await Order.findByPk(orderId);
    if (!order) {
      return res.send("order not found");
    }
  } catch (e) {
    res.status(500).send("failed");
  }

  res.send(order);
};

exports.deleteOrder = async (req, res, next) => {
  const orderId = req.params.orderId;

  const order = await Order.findByPk(orderId);
  if (!order) {
    return res.send("invalid order");
  }
  try {
    res.send(await order.destroy());
  } catch (e) {
    res.status(500).send("not deleted");
  }
};

exports.updateOrderById = async (req, res, next) => {
  const orderId = req.params.orderId;
  const products = req.body.products;

  const order = await Order.findByPk(orderId);
  if (!order) {
    res.send("something went wrong");
  }
  try {
    const updatedOrder = await sequelize.transaction(async (t) => {
      return await Promise.all(
        products.map(async (product) => {
          const productModel = await Product.findByPk(product.prodId);

          if (productModel) {
            await order.addProduct(productModel, {
              through: { quantity: product.quantity },
            });
            return { productModel, quantity: product.quantity };
          }

          return null;
        }),
      );
    });
    res.send(updatedOrder);
  } catch (error) {
    res.send(error);
  }
};

exports.createProduct = async (req, res, next) => {
  let product = req.body;
  const creator = req.user;
  if (!req.file) {
    return res.send("no image provided");
  }
  const productExist = await Product.findOne({ where: { name: product.name } });
  if (productExist) {
    return res.send(
      "product with that name is already created click on product to update",
    );
  }
  try {
    const productsAdded = await sequelize.transaction(async (t) => {
      const newProduct = await Product.create(
        { ...product, picture: req.file.filename },
        { transaction: t },
      );
      await creator.addProduct(newProduct, { transaction: t });
    });
    return res.send(productsAdded);
  } catch (e) {
    res.status(500).send("happens shit");
  }
};

exports.updateProduct = async (req, res, next) => {
  const prod = req.body; //{id: productID, price: % dla procentowej zmiany, direct value dla zmiany direct}
  const creator = req.user;
  try {
    let product = await Product.findOne({
      where: { name: prod.name },
    });
    if (!product && prod.price.contains("%")) {
      return res.send("Bad request");
    }
    if (!product) {
      const newProduct = await Product.create(prod);
      if (req.file) {
        newProduct.picture = req.file.filename;
      }
      await creator.addProduct(newProduct);
      product = newProduct;
    }
    if (req.file && !justAddded) {
      await deleteOldProductPicture(product, req);
      product.picture = req.file.filename;
    }
    product.price =
      +prod.price !== 0
        ? prod.price.endsWith("%")
          ? product.price +
            product.price * (parseFloat(prod.price.slice(0, -1)) / 100)
          : +prod.price
        : +product.price;
    product.name = prod.name ? prod.name : product.name;
    product.lastUpdateBy = creator.id;
    await product.save();

    res.send("done");
  } catch (error) {
    res.status(500).send(error);
  }
};

const deleteOldProductPicture = async (product, req) => {
  const picturePath = path.join(
    __dirname,
    "..",
    "images",
    "products",
    product.picture,
  );

  try {
    await fsPromises.unlink(picturePath);
  } catch (err) {
    console.error(err);
    return new Error("Cannot delete old photo: " + err.message);
  }
};

exports.sumProductsPerDayOnDestination = async (req, res, next) => {
  const realisationDate = moment(req.params.realisationDate);
  if (req.query.dest !== "1" && req.query.dest !== "2") {
    res.send("invalid request");
  }

  const orders = await Order.findAll({
    where: { realisationDate: realisationDate.toISOString() },
    include: [
      {
        model: Product,
      },
    ],
  });
  const ordersProducts = await Promise.all(
    orders.map(async (order) => {
      return await order
        .getProducts()
        .then((products) => {
          return products.map((product) => {
            return {
              name: product.name,
              destination: product.destination,
              quantity: product.orderItems.quantity,
            };
          });
        })
        .catch(res.status(500).send);
    }),
  );
  let products = ordersProducts.flat();
  products = products.filter(
    (product) => product.destination === req.query.dest,
  );
  const sumByName = {};

  products.forEach((item) => {
    const { name, quantity } = item;
    sumByName[name] = (sumByName[name] || 0) + quantity;
  });

  const resultArray = Object.entries(sumByName).map(([name, quantity]) => ({
    name,
    quantity,
  }));

  res.send(resultArray);
};

exports.updateCartForUser = async (req, res, next) => {
  const userId = req.body.userId;
  const productsReq = req.body.products;

  try {
    const updatedCart = await sequelize.transaction(async (t) => {
      let user = await User.findOne({
        where: { id: userId },
        include: { model: Cart },
      });

      let cart = await user.getCart();
      if (!cart) {
        user = await user.setCart(cart);
      }
      cart = await user.getCart();

      await Promise.all(
        productsReq.map(async (product) => {
          const productToAdd = await Product.findByPk(product.id);
          await cart.addProduct(productToAdd, {
            through: { quantity: product.quantity },
            transaction: t,
          });
        }),
      );
      return cart;
    });
    return res.send({ ...updatedCart });
  } catch (e) {
    return res.send(e);
  }
};
