const express = require("express");
const sql = require("mssql");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();
const PORT = 3000;
const SECRET_KEY = "SWEETVERSE_SECRET_2026";

app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));


const dbConfig = {
  user: "sa",                 
  password: "1",  
  server: "localhost",        
  database: "DBSweetverse",
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "Необходима авторизация" });
  const token = authHeader.split(" ")[1];
  try {
    req.user = jwt.verify(token, SECRET_KEY);
    next();
  } catch (err) {
    return res.status(401).json({ error: "Сессия истекла, войдите заново" });
  }
}

app.get("/api/products", async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT 
        p.ProductId AS dbId,
        p.Slug AS id,
        p.Slug AS slug,
        p.Name AS name,
        m.MoodCode AS mood,
        m.MoodLabel AS moodLabel,
        p.Badge AS badge,
        CAST(p.WeightGrams AS NVARCHAR) + N' г' AS weight,
        CAST(p.Price AS INT) AS price,
        p.Sweetness AS sweetness,
        p.Sourness AS sourness,
        p.Popularity AS popularity,
        p.Description AS [desc],
        p.Ingredients AS ingredients,
        p.Notes AS notesRaw,
        p.ImageUrl AS image,
        p.GalleryImages AS galleryRaw
      FROM Products p
      JOIN Moods m ON p.MoodId = m.MoodId
    `);
    const items = result.recordset.map((row) => ({
      dbId: row.dbId,
      id: row.id,
      slug: row.slug,
      name: row.name,
      mood: row.mood,
      moodLabel: row.moodLabel,
      badge: row.badge,
      weight: row.weight,
      price: row.price,
      sweetness: row.sweetness,
      sourness: row.sourness,
      popularity: row.popularity,
      desc: row.desc,
      ingredients: row.ingredients,
      notes: row.notesRaw ? row.notesRaw.split("|") : [],
      image: row.image,
      images: row.galleryRaw ? row.galleryRaw.split("|") : [row.image]
    }));
    res.json(items);
  } catch (err) {
    console.error("Ошибка БД:", err);
    res.status(500).json({ error: "Ошибка при загрузке товаров" });
  }
});


app.post("/api/auth/register", async (req, res) => {
  const { fullName, phone, email, password } = req.body;
  if (!fullName || !phone || !email || !password) {
    return res.status(400).json({ error: "Заполните все поля" });
  }
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input("FullName", sql.NVarChar, fullName)
      .input("Phone", sql.NVarChar, phone)
      .input("Email", sql.NVarChar, email)
      .input("PasswordHash", sql.NVarChar, hashPassword(password))
      .query(`
        INSERT INTO Users (FullName, Phone, Email, PasswordHash)
        OUTPUT INSERTED.UserId, INSERTED.FullName, INSERTED.Phone, INSERTED.Email
        VALUES (@FullName, @Phone, @Email, @PasswordHash)
      `);
    const user = result.recordset[0];
    const token = jwt.sign({ userId: user.UserId, email: user.Email }, SECRET_KEY, { expiresIn: "7d" });
    res.status(201).json({ token, user });
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ error: "Этот Email уже зарегистрирован" });
    res.status(500).json({ error: "Ошибка регистрации" });
  }
});


app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Введите Email и пароль" });
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input("Email", sql.NVarChar, email)
      .input("PasswordHash", sql.NVarChar, hashPassword(password))
      .query("SELECT UserId, FullName, Phone, Email FROM Users WHERE Email = @Email AND PasswordHash = @PasswordHash");
    if (result.recordset.length === 0) return res.status(401).json({ error: "Неверный Email или пароль" });
    const user = result.recordset[0];
    const token = jwt.sign({ userId: user.UserId, email: user.Email }, SECRET_KEY, { expiresIn: "7d" });
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: "Ошибка входа" });
  }
});


app.get("/api/profile", authMiddleware, async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const userRes = await pool.request()
      .input("UserId", sql.Int, req.user.userId)
      .query("SELECT UserId, FullName, Phone, Email, CreatedAt FROM Users WHERE UserId = @UserId");
    const ordersRes = await pool.request()
      .input("UserId", sql.Int, req.user.userId)
      .query("SELECT OrderId, DeliveryAddress, TotalAmount, Status, CreatedAt FROM Orders WHERE UserId = @UserId ORDER BY CreatedAt DESC");
    res.json({ user: userRes.recordset[0], orders: ordersRes.recordset });
  } catch (err) {
    res.status(500).json({ error: "Ошибка загрузки профиля" });
  }
});


app.post("/api/orders", authMiddleware, async (req, res) => {
  const { deliveryAddress, items } = req.body;
  if (!deliveryAddress || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Укажите адрес доставки и товары" });
  }
  try {
    const pool = await sql.connect(dbConfig);
    const totalAmount = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
    const orderRes = await pool.request()
      .input("UserId", sql.Int, req.user.userId)
      .input("DeliveryAddress", sql.NVarChar, deliveryAddress)
      .input("TotalAmount", sql.Decimal(10, 2), totalAmount)
      .query("INSERT INTO Orders (UserId, DeliveryAddress, TotalAmount) OUTPUT INSERTED.OrderId VALUES (@UserId, @DeliveryAddress, @TotalAmount)");
    const orderId = orderRes.recordset[0].OrderId;
    for (const item of items) {
      await pool.request()
        .input("OrderId", sql.Int, orderId)
        .input("ProductId", sql.Int, Number(item.productId))
        .input("Quantity", sql.Int, Number(item.quantity))
        .input("PriceAtPurchase", sql.Decimal(10, 2), Number(item.price))
        .query("INSERT INTO OrderItems (OrderId, ProductId, Quantity, PriceAtPurchase) VALUES (@OrderId, @ProductId, @Quantity, @PriceAtPurchase)");
    }
    res.status(201).json({ orderId });
  } catch (err) {
    res.status(500).json({ error: "Ошибка оформления заказа" });
  }
});



app.post("/api/subscribe", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Введите Email" });
  try {
    const pool = await sql.connect(dbConfig);
    await pool.request()
      .input("Email", sql.NVarChar, email)
      .query("INSERT INTO ClubSubscribers (Email) VALUES (@Email)");
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(200).json({ ok: true });
  }
});

app.get("/api/test", (req, res) => {
  res.json({ message: "Сервер работает" });
});
app.listen(PORT, () => {
  console.log(`SWEETVERSE запущен: http://localhost:${PORT}/index.html`);
});
