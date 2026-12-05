const fs = require("fs");
const path = require("path");

const q = (v) => {
    if (v === null || v === undefined) return "NULL";
    return "'" + String(v).replace(/'/g, "''") + "'";
};

const num = (v) => (v === null || v === undefined ? "NULL" : Number(v));

const jsonb = (v) =>
    v === null || v === undefined ? "NULL" : "'" + JSON.stringify(v).replace(/'/g, "''") + "'::jsonb";

const textArray = (v) =>
    v && v.length ? "ARRAY[" + v.map(q).join(", ") + "]" : "NULL";

async function main() {
    const res = await fetch("https://dummyjson.com/products?limit=0");
    const json = await res.json();
    const products = json.products.slice(0, 30);

    const cats = [...new Set(products.map((p) => p.category))];
    const lines = [];

    lines.push("-- ============================================================");
    lines.push("-- Seed 30 produk dari dummyjson.com/products");
    lines.push("-- Jalankan di Supabase SQL Editor (satu file, copy-paste).");
    lines.push("-- Aman dijalankan berulang (upsert by id / slug).");
    lines.push("-- ============================================================");
    lines.push("");

    // Categories
    lines.push("INSERT INTO categories (slug, name, url) VALUES");
    lines.push(cats.map((c) => `  (${q(c)}, ${q(c)}, NULL)`).join(",\n"));
    lines.push("ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name;");
    lines.push("");

    // Products
    lines.push(
        "INSERT INTO products (id, title, description, category_slug, price, discount_percentage, rating, stock, tags, brand, sku, weight, dimensions, warranty_information, shipping_information, availability_status, return_policy, minimum_order_quantity, meta, images, thumbnail) VALUES"
    );
    lines.push(
        products
            .map((p) => {
                return `  (${num(p.id)}, ${q(p.title)}, ${q(p.description)}, ${q(p.category)}, ${num(p.price)}, ${num(p.discountPercentage)}, ${num(p.rating)}, ${num(p.stock)}, ${textArray(p.tags)}, ${q(p.brand)}, ${q(p.sku)}, ${num(p.weight)}, ${jsonb(p.dimensions)}, ${q(p.warrantyInformation)}, ${q(p.shippingInformation)}, ${q(p.availabilityStatus)}, ${q(p.returnPolicy)}, ${num(p.minimumOrderQuantity)}, ${jsonb(p.meta)}, ${textArray(p.images)}, ${q(p.thumbnail)})`;
            })
            .join(",\n")
    );
    lines.push("ON CONFLICT (id) DO UPDATE SET");
    lines.push(
        "  title = EXCLUDED.title, description = EXCLUDED.description, category_slug = EXCLUDED.category_slug, price = EXCLUDED.price, discount_percentage = EXCLUDED.discount_percentage, rating = EXCLUDED.rating, stock = EXCLUDED.stock, tags = EXCLUDED.tags, brand = EXCLUDED.brand, sku = EXCLUDED.sku, weight = EXCLUDED.weight, dimensions = EXCLUDED.dimensions, warranty_information = EXCLUDED.warranty_information, shipping_information = EXCLUDED.shipping_information, availability_status = EXCLUDED.availability_status, return_policy = EXCLUDED.return_policy, minimum_order_quantity = EXCLUDED.minimum_order_quantity, meta = EXCLUDED.meta, images = EXCLUDED.images, thumbnail = EXCLUDED.thumbnail, updated_at = now();"
    );
    lines.push("");

    // Reviews
    lines.push(
        `DELETE FROM reviews WHERE product_id IN (${products.map((p) => num(p.id)).join(", ")});`
    );
    lines.push("");

    const reviewRows = [];
    products.forEach((p) => {
        (p.reviews || []).forEach((r) => {
            reviewRows.push(
                `  (${num(p.id)}, ${num(r.rating)}, ${q(r.comment)}, ${q(r.date)}::timestamptz, ${q(r.reviewerName)}, ${q(r.reviewerEmail)})`
            );
        });
    });

    if (reviewRows.length) {
        lines.push(
            "INSERT INTO reviews (product_id, rating, comment, date, reviewer_name, reviewer_email) VALUES"
        );
        lines.push(reviewRows.join(",\n") + ";");
    }

    const out = lines.join("\n") + "\n";
    fs.writeFileSync(path.join(__dirname, "seed.sql"), out, "utf8");
    console.log(`Wrote supabase/seed.sql (${products.length} products, ${reviewRows.length} reviews).`);
}

main();