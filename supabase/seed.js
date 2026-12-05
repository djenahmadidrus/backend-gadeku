require("dotenv").config();
const supabase = require("../supabaseClient");

async function fetchProducts() {
    const res = await fetch("https://dummyjson.com/products?limit=0");
    const json = await res.json();
    return json.products.slice(0, 30);
}

async function seed() {
    console.log("Fetching 30 sample products from dummyjson...");

    const products = await fetchProducts();
    if (!products.length) {
        console.error("Failed to fetch products");
        process.exit(1);
    }

    // Kumpulkan kategori unik
    const categories = [...new Set(products.map(p => p.category))];
    const categoryRows = categories.map(slug => ({ slug, name: slug, url: null }));

    const { error: catErr } = await supabase.from("categories").upsert(categoryRows, { onConflict: "slug" });
    if (catErr) {
        console.error("Categories upsert error:", catErr.message);
        process.exit(1);
    }

    const rows = products.map(p => ({
        id: p.id,
        title: p.title,
        description: p.description,
        category_slug: p.category,
        price: p.price,
        discount_percentage: p.discountPercentage,
        rating: p.rating,
        stock: p.stock,
        tags: p.tags,
        brand: p.brand,
        sku: p.sku,
        weight: p.weight,
        dimensions: p.dimensions,
        warranty_information: p.warrantyInformation,
        shipping_information: p.shippingInformation,
        availability_status: p.availabilityStatus,
        return_policy: p.returnPolicy,
        minimum_order_quantity: p.minimumOrderQuantity,
        meta: p.meta,
        images: p.images,
        thumbnail: p.thumbnail
    }));

    const { error: prodErr } = await supabase
        .from("products")
        .upsert(rows, { onConflict: "id" });

    if (prodErr) {
        console.error("Products upsert error:", prodErr.message);
        process.exit(1);
    }

    console.log(`Inserted ${rows.length} products successfully.`);

    // Insert reviews
    const reviews = [];
    products.forEach(p => {
        (p.reviews || []).forEach(r => {
            reviews.push({
                product_id: p.id,
                rating: r.rating,
                comment: r.comment,
                date: r.date,
                reviewer_name: r.reviewerName,
                reviewer_email: r.reviewerEmail
            });
        });
    });

    if (reviews.length) {
        const { error: revErr } = await supabase
            .from("reviews")
            .delete()
            .in("product_id", products.map(p => p.id));

        if (revErr) {
            console.error("Reviews delete error:", revErr.message);
            process.exit(1);
        }

        const { error: insRevErr } = await supabase.from("reviews").insert(reviews);
        if (insRevErr) {
            console.error("Reviews insert error:", insRevErr.message);
            process.exit(1);
        }

        console.log(`Inserted ${reviews.length} reviews successfully.`);
    }

    console.log("Seeding completed.");
    process.exit(0);
}

seed().catch(err => {
    console.error(err);
    process.exit(1);
});