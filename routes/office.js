const officeController = require("../controllers/office");
const { Router } = require("express");
const isOffice = require("../middleware/isOffice");
const router = Router();

router.get("/orders-all", officeController.fetchOrders);
router.get("/orders/:dest", officeController.fetchOrdersPerDestination);
router.post(
  "/orders/:realisationDate",
  officeController.updateOrderByRealisationDate,
);
router.delete("/orders/:orderId", officeController.deleteOrder);
router.put("/orders/:orderId", officeController.updateOrderById);

router.get(
  "/orders-prod/:realisationDate",
  officeController.sumProductsPerDayOnDestination,
);

// router.post('/products',isOffice, officeController.createProduct)
router.post("/products", isOffice, officeController.updateProduct);

// router.post("/cart", isOffice, officeController.updateCartForUser);

module.exports = router;
