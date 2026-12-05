require("dotenv").config();
const express = require("express");
const cors = require("cors");
const supabase = require("./supabaseClient");

const app = express();
const PORT = process.env.PORT || 3069;
const TABLE = process.env.SUPABASE_TABLE || "products";

app.use(express.json());
app.use(cors());


// Helpers
const handleError = (res, error) => res.status(500).json({ error: error.message });
const notFound = (res) => res.status(404).json({ error: "Product not found" });


// CRUD
// CREATE, READ, UPDATE, DELETE

// GET /products - list with pagination & filters
 
// OPERASI READ|MEMBACA --> BISA CUSTOMER, BISA ADMIN
app.get("/products", async (req, res) => {
    try {

        // VAGINASI
        // 1 orang akses -->  10 juta data
        // 6 orang bersamaan -> servernya mati

        // 1 orang -> 10 data/ 1 halaman

        const {
            page = 1,
            limit = 10,
            category,
            brand,
            minPrice,
            maxPrice,
            search,
            sort = "id",
            order = "asc"
        } = req.query;

        let query = supabase.from(TABLE).select("*", { count: "exact" });

        if (category) query = query.eq("category_slug", category);
        if (brand) query = query.ilike("brand", `%${brand}%`);
        if (minPrice) query = query.gte("price", Number(minPrice));
        if (maxPrice) query = query.lte("price", Number(maxPrice));
        if (search) query = query.ilike("title", `%${search}%`);

        const allowedSort = ["id", "title", "price", "rating", "created_at"];
        const sortBy = allowedSort.includes(sort) ? sort : "id";
        const sortOrder = order === "desc" ? "desc" : "asc";
        query = query.order(sortBy, { ascending: sortOrder === "asc" });

        const from = (Number(page) - 1) * Number(limit);
        const to = from + Number(limit) - 1;
        query = query.range(from, to);

        const { data, error, count } = await query;
        if (error) return handleError(res, error);

        res.json({
            data,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total: count,
                totalPages: Math.ceil(count / Number(limit))
            }
        });
    } catch (err) {
        handleError(res, err);
    }
});

// OPERASI READ|MEMBACA --> BISA CUSTOMER, BISA ADMIN
// GET /products/:id - single product with reviews
app.get("/products/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { data: product, error } = await supabase
            .from(TABLE)
            .select("*")
            .eq("id", id)
            .single();

        if (error || !product) return notFound(res);

        const { data: reviews } = await supabase
            .from("reviews")
            .select("*")
            .eq("product_id", id)
            .order("date", { ascending: false });

        res.json({ ...product, reviews: reviews || [] });
    } catch (err) {
        handleError(res, err);
    }
});

// OPERASI CREATE|MEMBUAT| MENGIRIM DATA BARU -> ADMIN, CUSTOMER ()
// POST /products - create product
app.post("/products", async (req, res) => {
    try {
        const payload = req.body;
        const required = ["title", "price"];
        for (const field of required) {
            if (!payload[field]) {
                return res.status(400).json({ error: `Missing required field: ${field}` });
            }
        }

        const { data, error } = await supabase
            .from(TABLE)
            .insert(payload)
            .select()
            .single();

        if (error) return handleError(res, error);
        res.status(201).json(data);
    } catch (err) {
        handleError(res, err);
    }
});

// OPERASI UPDATE| MEMPERBAHARUI DATA --> ADMIN
// PUT /products/:id - update product (full replace)
app.put("/products/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const payload = req.body;

        const { data, error } = await supabase
            .from(TABLE)
            .update(payload)
            .eq("id", id)
            .select()
            .single();

        if (error || !data) return notFound(res);
        res.json(data);
    } catch (err) {
        handleError(res, err);
    }
});


// OPERASI UPDATE |
// PATCH /products/:id - partial update
app.patch("/products/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const payload = req.body;

        const { data, error } = await supabase
            .from(TABLE)
            .update(payload)
            .eq("id", id)
            .select()
            .single();

        if (error || !data) return notFound(res);
        res.json(data);
    } catch (err) {
        handleError(res, err);
    }
});

// OPERASI MENGHAPUS DATA --> ADMIN
// DELETE /products/:id - delete product
app.delete("/products/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { error } = await supabase.from(TABLE).delete().eq("id", id);

        if (error) return handleError(res, error);
        res.status(204).send();
    } catch (err) {
        handleError(res, err);
    }
});

// Legacy home route
app.get("/", async (req, res) => {
    const { data, error } = await supabase.from(TABLE).select("*").limit(10);
    if (error) return handleError(res, error);
    res.json(data);
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});