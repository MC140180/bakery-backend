const path = require("path");
const authRouter = require("../routes/auth");
const userRouter = require("../routes/user");
const isAuth = require("../middleware/isAuth");
const shopRouter = require("../routes/shop");
const isOffice = require("../middleware/isOffice");
const officeRouter = require("../routes/office");
const isAdmin = require("../middleware/isAdmin");
const adminRouter = require("../routes/admin");
const process = require("process");
const cookieParser = require("cookie-parser");
const bodyParser = require("body-parser");
const multer = require("multer");
const uuid = require("uuid");
const express = require('express')

const app = express();

var corsOptions = {
    origin: "*",
    credentials: true,
};

const { v4: uuidv4 } = uuid;


const fileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (
            (req.url === "/office/products" && req.method === "POST") ||
            req.method === "PUT"
        ) {
            cb(null, path.join(__dirname, "images", "products"));
        }
        if (req.url === "user/avatar" && req.method === "POST") {
            cb(null, path.join(__dirname, "images", "avatars"));
        }
    },
    filename: (req, file, cb) => {
        if (
            (req.url === "/office/products" && req.method === "POST") ||
            req.method === "PUT"
        ) {
            cb(null, uuidv4() + "." + file.mimetype.split("/")[1]);
        }
        if (req.url === "user/avatar" && req.method === "POST") {
            cb(null, "avatar_" + uuidv4() + "." + file.mimetype.split("/")[1]);
        }
    },
});
const fileFilter = (req, file, cb) => {
    if (
        file.mimetype === "image/png" ||
        file.mimetype === "image/jpg" ||
        file.mimetype === "image/jpeg"
    ) {
        cb(null, true);
    } else {
        cb(null, false);
    }
};


app.use((req, res, next) => {
    res.setHeader(
        "Access-Control-Allow-Origin",
        process.env.frontUrl ?? "http://localhost:4200",
    );
    res.setHeader("Access-Control-Allow-Methods", "*");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("X-Custom-Information", "*");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    next();
});
// app.use(cors(corsOptions));

app.use(cookieParser());
app.use(bodyParser.json());
app.use(
    multer({ storage: fileStorage, fileFilter: fileFilter }).single("picture"),
);

app.use("/images", express.static(path.join(__dirname, "images")));
app.use("/auth", authRouter);
app.use("/user", userRouter);
app.use("/shop", isAuth, shopRouter);
app.use("/office", [isAuth, isOffice], officeRouter);
app.use("/admin", [isAuth, isAdmin], adminRouter);

module.exports = app