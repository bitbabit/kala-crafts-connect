-- =====================================================
-- PIM: CORRECTED & HARDENED POSTGRESQL SCHEMA
-- =====================================================

-- Required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- fast trigram search
CREATE EXTENSION IF NOT EXISTS "btree_gin"; -- composite/GIN helpers
CREATE EXTENSION IF NOT EXISTS "ltree";     -- for category paths

-- =====================================================
-- 0. UTILITY: timestamp trigger function
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- =====================================================
-- 1. MEDIA / DAM: first-class media assets (S3, CDN keys)
-- =====================================================
CREATE TABLE media_assets (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key             TEXT NOT NULL,            -- object key or path, e.g. "products/.../img.jpg"
    storage_provider VARCHAR(50) NOT NULL DEFAULT 's3', -- s3|gcs|local
    mime_type       VARCHAR(100),
    size_bytes      BIGINT,
    metadata        JSONB DEFAULT '{}',        -- width,height,hash,etc.
    alt_text        JSONB,                    -- localized alt text {"en":"..."}
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_media_assets_key ON media_assets(key);


-- =====================================================
-- 2. ATTRIBUTE GROUPS
-- =====================================================
CREATE TABLE attribute_groups (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code            VARCHAR(100) UNIQUE NOT NULL CHECK (code ~ '^[a-z0-9_]+$'),
    name            JSONB NOT NULL, -- localized
    description     JSONB,
    sort_order      INTEGER DEFAULT 0,
    is_system       BOOLEAN DEFAULT FALSE,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_attribute_groups_code ON attribute_groups(code);
CREATE INDEX idx_attribute_groups_active ON attribute_groups(is_active) WHERE is_active = TRUE;


-- trigger
CREATE TRIGGER update_attribute_groups_updated_at
BEFORE UPDATE ON attribute_groups FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 3. ATTRIBUTE TYPES
-- =====================================================
CREATE TABLE attribute_types (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code            VARCHAR(50) UNIQUE NOT NULL,
    name            JSONB NOT NULL,
    backend_type    VARCHAR(50) NOT NULL CHECK (backend_type IN (
        'text', 'integer', 'decimal', 'boolean', 'date', 'datetime',
        'json', 'uuid', 'text_array', 'uuid_array'
    )),
    frontend_widget VARCHAR(50) NOT NULL CHECK (frontend_widget IN (
        'input','textarea','number','decimal','toggle','date','datetime',
        'select','multiselect','radio','checkbox','color','file','image',
        'rich_text','url','email'
    )),
    validation_schema JSONB,
    is_system       BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER update_attribute_types_updated_at
BEFORE UPDATE ON attribute_types FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- seed commonly used types (idempotent insert pattern)
INSERT INTO attribute_types (code, name, backend_type, frontend_widget, is_system)
VALUES
('text', '{"en": "Text"}', 'text', 'input', TRUE),
('textarea', '{"en":"Long Text"}','text','textarea', TRUE),
('integer', '{"en":"Integer"}','integer','number', TRUE),
('decimal', '{"en":"Decimal"}','decimal','decimal', TRUE),
('boolean', '{"en":"Yes/No"}','boolean','toggle', TRUE),
('select', '{"en":"Single Select"}','uuid','select', TRUE),
('multiselect', '{"en":"Multi Select"}','uuid_array','multiselect', TRUE),
('date', '{"en":"Date"}','date','date', TRUE),
('color', '{"en":"Color"}','text','color', TRUE),
('image', '{"en":"Image"}','uuid','image', TRUE)
ON CONFLICT (code) DO NOTHING;


-- =====================================================
-- 4. ATTRIBUTES
-- =====================================================
CREATE TABLE attributes (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id        UUID REFERENCES attribute_groups(id) ON DELETE SET NULL,
    type_id         UUID NOT NULL REFERENCES attribute_types(id) ON DELETE RESTRICT,
    code            VARCHAR(100) UNIQUE NOT NULL CHECK (code ~ '^[a-z0-9_]+$'),
    name            JSONB NOT NULL,
    description     JSONB,
    is_required     BOOLEAN DEFAULT FALSE,
    is_unique       BOOLEAN DEFAULT FALSE,
    is_filterable   BOOLEAN DEFAULT FALSE,
    is_sortable     BOOLEAN DEFAULT FALSE,
    is_searchable   BOOLEAN DEFAULT FALSE,
    is_visible_storefront BOOLEAN DEFAULT TRUE,
    is_visible_admin BOOLEAN DEFAULT TRUE,
    is_variant_defining BOOLEAN DEFAULT FALSE,
    validation_rules JSONB,
    default_value   JSONB,
    sort_order      INTEGER DEFAULT 0,
    is_system       BOOLEAN DEFAULT FALSE,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_attributes_code ON attributes(code);
CREATE INDEX idx_attributes_group_id ON attributes(group_id);
CREATE INDEX idx_attributes_type_id ON attributes(type_id);
CREATE INDEX idx_attributes_filterable ON attributes(is_filterable) WHERE is_filterable = TRUE;
CREATE INDEX idx_attributes_variant_defining ON attributes(is_variant_defining) WHERE is_variant_defining = TRUE;
CREATE INDEX idx_attributes_active ON attributes(is_active) WHERE is_active = TRUE;

CREATE TRIGGER update_attributes_updated_at
BEFORE UPDATE ON attributes FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 5. ATTRIBUTE OPTIONS (for select/multiselect)
-- =====================================================
CREATE TABLE attribute_options (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    attribute_id    UUID NOT NULL REFERENCES attributes(id) ON DELETE CASCADE,
    code            VARCHAR(100) NOT NULL,
    name            JSONB NOT NULL,
    -- link to media asset for swatches
    image_id        UUID REFERENCES media_assets(id),
    hex_color       CHAR(7) CHECK (hex_color ~ '^#[0-9A-Fa-f]{6}$'),
    metadata        JSONB DEFAULT '{}',
    sort_order      INTEGER DEFAULT 0,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(attribute_id, code)
);
CREATE INDEX idx_attribute_options_attribute_id ON attribute_options(attribute_id);
CREATE INDEX idx_attribute_options_active ON attribute_options(is_active) WHERE is_active = TRUE;


CREATE TRIGGER update_attribute_options_updated_at
BEFORE UPDATE ON attribute_options FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 6. PRODUCTS
-- =====================================================
CREATE TABLE products (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku             VARCHAR(100) UNIQUE NOT NULL,
    name            JSONB NOT NULL,
    slug            JSONB NOT NULL,
    description     JSONB,
    short_description JSONB,
    type            VARCHAR(50) NOT NULL DEFAULT 'simple' CHECK (type IN ('simple','configurable','bundle','virtual')),
    status          VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
    visibility      VARCHAR(20) NOT NULL DEFAULT 'visible' CHECK (visibility IN ('visible','hidden','search_only')),
    meta_title      JSONB,
    meta_description JSONB,
    meta_keywords   JSONB,
    brand_id        UUID,
    manufacturer_id UUID,
    weight          DECIMAL(10,4),
    dimensions      JSONB,
    price           DECIMAL(12,4),
    cost            DECIMAL(12,4),
    attributes      JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    published_at    TIMESTAMPTZ,
    version         INTEGER DEFAULT 1
);

CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_type ON products(type);
CREATE INDEX idx_products_published ON products(published_at) WHERE published_at IS NOT NULL;
CREATE INDEX idx_products_brand ON products(brand_id) WHERE brand_id IS NOT NULL;
CREATE INDEX idx_products_visibility_status ON products(visibility, status);

-- JSONB index
CREATE INDEX idx_products_attributes_gin ON products USING GIN (attributes);

-- Full-text search index (example for English; extend for locales as needed)
CREATE INDEX idx_products_search ON products USING GIN (
    (to_tsvector('english', COALESCE(name->>'en','')) ||
     to_tsvector('english', COALESCE(description->>'en','')))
);

CREATE TRIGGER update_products_updated_at
BEFORE UPDATE ON products FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 7. PRODUCT VARIANTS
-- =====================================================
CREATE TABLE product_variants (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_id       UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku             VARCHAR(100) UNIQUE NOT NULL,
    name            JSONB,
    variant_attributes JSONB NOT NULL DEFAULT '{}',
    price           DECIMAL(12,4),
    cost            DECIMAL(12,4),
    weight          DECIMAL(10,4),
    dimensions      JSONB,
    images          JSONB DEFAULT '[]', -- array of media asset IDs or objects
    is_active       BOOLEAN DEFAULT TRUE,
    is_default      BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure at most one default variant per product (partial unique index)
CREATE UNIQUE INDEX ux_product_default_variant_per_parent
ON product_variants(parent_id)
WHERE is_default = TRUE;

CREATE INDEX idx_product_variants_parent_id ON product_variants(parent_id);
CREATE INDEX idx_product_variants_sku ON product_variants(sku);
CREATE INDEX idx_product_variants_active ON product_variants(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_product_variants_attributes ON product_variants USING GIN (variant_attributes);

CREATE TRIGGER update_product_variants_updated_at
BEFORE UPDATE ON product_variants FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 8. STRUCTURED ATTRIBUTE VALUES (optimized hot attributes)
-- =====================================================
CREATE TABLE product_attribute_values (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    attribute_id    UUID NOT NULL REFERENCES attributes(id) ON DELETE CASCADE,
    value_text      TEXT,
    value_integer   BIGINT,
    value_decimal   DECIMAL(20,6),
    value_boolean   BOOLEAN,
    value_date      DATE,
    value_datetime  TIMESTAMPTZ,
    value_json      JSONB,
    value_uuid      UUID,
    value_uuid_array UUID[],
    store_id        UUID,
    locale          VARCHAR(10) DEFAULT 'en',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(product_id, attribute_id, store_id, locale)
);

CREATE INDEX idx_product_attr_values_product_id ON product_attribute_values(product_id);
CREATE INDEX idx_product_attr_values_attribute_id ON product_attribute_values(attribute_id);
CREATE INDEX idx_product_attr_values_composite ON product_attribute_values(attribute_id, product_id);

CREATE INDEX idx_product_attr_values_text ON product_attribute_values(attribute_id, value_text) WHERE value_text IS NOT NULL;
CREATE INDEX idx_product_attr_values_integer ON product_attribute_values(attribute_id, value_integer) WHERE value_integer IS NOT NULL;
CREATE INDEX idx_product_attr_values_decimal ON product_attribute_values(attribute_id, value_decimal) WHERE value_decimal IS NOT NULL;
CREATE INDEX idx_product_attr_values_boolean ON product_attribute_values(attribute_id, value_boolean) WHERE value_boolean IS NOT NULL;
CREATE INDEX idx_product_attr_values_uuid ON product_attribute_values(attribute_id, value_uuid) WHERE value_uuid IS NOT NULL;

CREATE INDEX idx_product_attr_values_uuid_array ON product_attribute_values USING GIN (value_uuid_array) WHERE value_uuid_array IS NOT NULL;
CREATE INDEX idx_product_attr_values_json ON product_attribute_values USING GIN (value_json) WHERE value_json IS NOT NULL;

CREATE TRIGGER update_product_attr_values_updated_at
BEFORE UPDATE ON product_attribute_values FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 9. CATEGORY TREES & CATEGORIES (LTREE materialized path)
-- =====================================================
CREATE TABLE category_trees (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code            VARCHAR(100) UNIQUE NOT NULL,
    name            JSONB NOT NULL,
    description     JSONB,
    type            VARCHAR(50) NOT NULL DEFAULT 'navigation' CHECK (type IN ('navigation','seo','merchandising','system')),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TRIGGER update_category_trees_updated_at
BEFORE UPDATE ON category_trees FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


CREATE TABLE categories (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tree_id         UUID NOT NULL REFERENCES category_trees(id) ON DELETE CASCADE,
    parent_id       UUID REFERENCES categories(id) ON DELETE CASCADE,
    code            VARCHAR(100) NOT NULL,
    name            JSONB NOT NULL,
    slug            JSONB NOT NULL,
    description     JSONB,
    path            LTREE,
    level           INTEGER NOT NULL DEFAULT 0,
    sort_order      INTEGER DEFAULT 0,
    meta_title      JSONB,
    meta_description JSONB,
    image_id        UUID REFERENCES media_assets(id),
    banner_id       UUID REFERENCES media_assets(id),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(tree_id, code)
);

CREATE INDEX idx_categories_tree_id ON categories(tree_id);
CREATE INDEX idx_categories_parent_id ON categories(parent_id);
CREATE INDEX idx_categories_path ON categories USING GIST (path);
CREATE INDEX idx_categories_level ON categories(level);
CREATE INDEX idx_categories_active ON categories(is_active) WHERE is_active = TRUE;

CREATE TRIGGER update_categories_updated_at
BEFORE UPDATE ON categories FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 10. PRODUCT-CATEGORY RELATIONSHIPS
-- =====================================================
CREATE TABLE product_categories (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    category_id     UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    is_primary      BOOLEAN DEFAULT FALSE,
    sort_order      INTEGER DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(product_id, category_id)
);

CREATE INDEX idx_product_categories_product_id ON product_categories(product_id);
CREATE INDEX idx_product_categories_category_id ON product_categories(category_id);
CREATE INDEX idx_product_categories_primary ON product_categories(is_primary) WHERE is_primary = TRUE;
