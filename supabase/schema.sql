-- Supabase schema mirroring dummyjson.com/products dataset
-- Jalankan di Supabase SQL Editor. Jangan lupa enable RLS sesuai kebutuhan.

-- Kategori produk (dummyjson memiliki endpoint /products/categories)
CREATE TABLE IF NOT EXISTS categories (
    slug text PRIMARY KEY,
    name text NOT NULL,
    url text
);

-- Tabel utama produk
CREATE TABLE IF NOT EXISTS products (
    id integer PRIMARY KEY,
    title text NOT NULL,
    description text,
    category_slug text REFERENCES categories(slug),
    price numeric NOT NULL,
    discount_percentage numeric,
    rating numeric,
    stock integer,
    tags text[],
    brand text,
    sku text UNIQUE,
    weight numeric,
    dimensions jsonb,                 -- { width, height, depth }
    warranty_information text,
    shipping_information text,
    availability_status text,
    return_policy text,
    minimum_order_quantity integer,
    meta jsonb,                        -- { createdAt, updatedAt, barcode, qrCode }
    images text[],                     -- daftar URL gambar
    thumbnail text,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

-- Ulasan produk (normalisasi dari array reviews di JSON)
CREATE TABLE IF NOT EXISTS reviews (
    id bigserial PRIMARY KEY,
    product_id integer REFERENCES products(id) ON DELETE CASCADE,
    rating integer CHECK (rating >= 1 AND rating <= 5),
    comment text,
    date timestamptz,
    reviewer_name text,
    reviewer_email text
);

-- Indeks untuk pencarian umum
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_slug);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_products_rating ON products(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
