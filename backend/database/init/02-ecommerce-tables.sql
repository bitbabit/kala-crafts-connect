-- =====================================================
-- E-COMMERCE SPECIFIC TABLES
-- =====================================================

-- =====================================================
-- 11. USERS & AUTHENTICATION
-- =====================================================
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    first_name      VARCHAR(100),
    last_name       VARCHAR(100),
    phone           VARCHAR(20),
    date_of_birth   DATE,
    gender          VARCHAR(10) CHECK (gender IN ('male', 'female', 'other')),
    avatar_id       UUID REFERENCES media_assets(id),
    status          VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended', 'pending')),
    email_verified  BOOLEAN DEFAULT FALSE,
    phone_verified  BOOLEAN DEFAULT FALSE,
    preferences     JSONB DEFAULT '{}',
    metadata        JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    last_login_at   TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_created_at ON users(created_at);

CREATE TRIGGER update_users_updated_at
BEFORE UPDATE ON users FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 12. USER ADDRESSES
-- =====================================================
CREATE TABLE user_addresses (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type            VARCHAR(20) DEFAULT 'shipping' CHECK (type IN ('shipping', 'billing', 'both')),
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    company         VARCHAR(100),
    address_line_1  VARCHAR(255) NOT NULL,
    address_line_2  VARCHAR(255),
    city            VARCHAR(100) NOT NULL,
    state           VARCHAR(100) NOT NULL,
    postal_code     VARCHAR(20) NOT NULL,
    country         VARCHAR(2) DEFAULT 'IN',
    phone           VARCHAR(20),
    is_default      BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_addresses_user_id ON user_addresses(user_id);
CREATE INDEX idx_user_addresses_type ON user_addresses(type);

CREATE TRIGGER update_user_addresses_updated_at
BEFORE UPDATE ON user_addresses FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 13. VENDORS
-- =====================================================
CREATE TABLE vendors (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    business_name   VARCHAR(255) NOT NULL,
    business_type   VARCHAR(50) DEFAULT 'individual' CHECK (business_type IN ('individual', 'company', 'partnership')),
    description     JSONB,
    logo_id         UUID REFERENCES media_assets(id),
    banner_id       UUID REFERENCES media_assets(id),
    contact_email   VARCHAR(255) NOT NULL,
    contact_phone   VARCHAR(20),
    business_address JSONB,
    tax_number      VARCHAR(50),
    bank_details    JSONB,
    commission_rate DECIMAL(5,2) DEFAULT 10.00,
    status          VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'suspended', 'rejected')),
    verification_level VARCHAR(20) DEFAULT 'basic' CHECK (verification_level IN ('basic', 'verified', 'premium')),
    specialties     TEXT[],
    metadata        JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    approved_at     TIMESTAMPTZ
);

CREATE INDEX idx_vendors_user_id ON vendors(user_id);
CREATE INDEX idx_vendors_status ON vendors(status);
CREATE INDEX idx_vendors_business_name ON vendors(business_name);

CREATE TRIGGER update_vendors_updated_at
BEFORE UPDATE ON vendors FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 14. VENDOR PRODUCTS (extends products table)
-- =====================================================
CREATE TABLE vendor_products (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    vendor_id       UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    vendor_sku      VARCHAR(100),
    vendor_price    DECIMAL(12,4),
    vendor_cost     DECIMAL(12,4),
    stock_quantity  INTEGER DEFAULT 0,
    min_order_qty   INTEGER DEFAULT 1,
    max_order_qty   INTEGER,
    production_time_days INTEGER DEFAULT 0,
    is_custom_made  BOOLEAN DEFAULT FALSE,
    customization_options JSONB DEFAULT '{}',
    status          VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'inactive', 'out_of_stock')),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(product_id, vendor_id)
);

CREATE INDEX idx_vendor_products_product_id ON vendor_products(product_id);
CREATE INDEX idx_vendor_products_vendor_id ON vendor_products(vendor_id);
CREATE INDEX idx_vendor_products_status ON vendor_products(status);

CREATE TRIGGER update_vendor_products_updated_at
BEFORE UPDATE ON vendor_products FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 15. ORDERS
-- =====================================================
CREATE TABLE orders (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number    VARCHAR(50) UNIQUE NOT NULL,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    status          VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned')),
    currency        VARCHAR(3) DEFAULT 'INR',
    subtotal        DECIMAL(12,4) NOT NULL,
    tax_amount      DECIMAL(12,4) DEFAULT 0,
    shipping_amount DECIMAL(12,4) DEFAULT 0,
    discount_amount DECIMAL(12,4) DEFAULT 0,
    total_amount    DECIMAL(12,4) NOT NULL,
    payment_status  VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded', 'partial_refund')),
    payment_method  VARCHAR(50),
    payment_details JSONB DEFAULT '{}',
    shipping_address JSONB NOT NULL,
    billing_address JSONB,
    notes           TEXT,
    metadata        JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    confirmed_at    TIMESTAMPTZ,
    shipped_at      TIMESTAMPTZ,
    delivered_at    TIMESTAMPTZ
);

CREATE INDEX idx_orders_order_number ON orders(order_number);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_orders_created_at ON orders(created_at);

CREATE TRIGGER update_orders_updated_at
BEFORE UPDATE ON orders FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 16. ORDER ITEMS
-- =====================================================
CREATE TABLE order_items (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    vendor_id       UUID REFERENCES vendors(id) ON DELETE SET NULL,
    variant_id      UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    sku             VARCHAR(100) NOT NULL,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    quantity        INTEGER NOT NULL CHECK (quantity > 0),
    unit_price      DECIMAL(12,4) NOT NULL,
    total_price     DECIMAL(12,4) NOT NULL,
    cost_price      DECIMAL(12,4),
    customization   JSONB DEFAULT '{}',
    status          VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
    metadata        JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);
CREATE INDEX idx_order_items_vendor_id ON order_items(vendor_id);
CREATE INDEX idx_order_items_status ON order_items(status);

CREATE TRIGGER update_order_items_updated_at
BEFORE UPDATE ON order_items FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 17. SHOPPING CART
-- =====================================================
CREATE TABLE cart_items (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
    session_id      VARCHAR(255),
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id      UUID REFERENCES product_variants(id) ON DELETE CASCADE,
    vendor_id       UUID REFERENCES vendors(id) ON DELETE CASCADE,
    quantity        INTEGER NOT NULL CHECK (quantity > 0),
    customization   JSONB DEFAULT '{}',
    added_at        TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    CHECK ((user_id IS NOT NULL) OR (session_id IS NOT NULL))
);

CREATE INDEX idx_cart_items_user_id ON cart_items(user_id);
CREATE INDEX idx_cart_items_session_id ON cart_items(session_id);
CREATE INDEX idx_cart_items_product_id ON cart_items(product_id);

CREATE TRIGGER update_cart_items_updated_at
BEFORE UPDATE ON cart_items FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 18. WISHLISTS
-- =====================================================
CREATE TABLE wishlists (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(255) DEFAULT 'My Wishlist',
    description     TEXT,
    is_public       BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_wishlists_user_id ON wishlists(user_id);

CREATE TRIGGER update_wishlists_updated_at
BEFORE UPDATE ON wishlists FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


CREATE TABLE wishlist_items (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wishlist_id     UUID NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id      UUID REFERENCES product_variants(id) ON DELETE CASCADE,
    added_at        TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(wishlist_id, product_id, variant_id)
);

CREATE INDEX idx_wishlist_items_wishlist_id ON wishlist_items(wishlist_id);
CREATE INDEX idx_wishlist_items_product_id ON wishlist_items(product_id);


-- =====================================================
-- 19. REVIEWS & RATINGS
-- =====================================================
CREATE TABLE reviews (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    order_item_id   UUID REFERENCES order_items(id) ON DELETE SET NULL,
    vendor_id       UUID REFERENCES vendors(id) ON DELETE SET NULL,
    rating          INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title           VARCHAR(255),
    comment         TEXT,
    images          JSONB DEFAULT '[]',
    is_verified     BOOLEAN DEFAULT FALSE,
    is_approved     BOOLEAN DEFAULT FALSE,
    helpful_count   INTEGER DEFAULT 0,
    reply           TEXT,
    replied_at      TIMESTAMPTZ,
    replied_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, product_id, order_item_id)
);

CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_product_id ON reviews(product_id);
CREATE INDEX idx_reviews_vendor_id ON reviews(vendor_id);
CREATE INDEX idx_reviews_rating ON reviews(rating);
CREATE INDEX idx_reviews_approved ON reviews(is_approved) WHERE is_approved = TRUE;

CREATE TRIGGER update_reviews_updated_at
BEFORE UPDATE ON reviews FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 20. COUPONS & DISCOUNTS
-- =====================================================
CREATE TABLE coupons (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code            VARCHAR(50) UNIQUE NOT NULL,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    type            VARCHAR(20) NOT NULL CHECK (type IN ('percentage', 'fixed', 'free_shipping')),
    value           DECIMAL(12,4) NOT NULL,
    minimum_order   DECIMAL(12,4) DEFAULT 0,
    maximum_discount DECIMAL(12,4),
    usage_limit     INTEGER,
    used_count      INTEGER DEFAULT 0,
    user_limit      INTEGER DEFAULT 1,
    valid_from      TIMESTAMPTZ NOT NULL,
    valid_until     TIMESTAMPTZ NOT NULL,
    applicable_products UUID[],
    applicable_categories UUID[],
    applicable_vendors UUID[],
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_coupons_code ON coupons(code);
CREATE INDEX idx_coupons_active ON coupons(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_coupons_valid_period ON coupons(valid_from, valid_until);

CREATE TRIGGER update_coupons_updated_at
BEFORE UPDATE ON coupons FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 21. COUPON USAGE TRACKING
-- =====================================================
CREATE TABLE coupon_usage (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    coupon_id       UUID NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    order_id        UUID REFERENCES orders(id) ON DELETE SET NULL,
    discount_amount DECIMAL(12,4) NOT NULL,
    used_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_coupon_usage_coupon_id ON coupon_usage(coupon_id);
CREATE INDEX idx_coupon_usage_user_id ON coupon_usage(user_id);
CREATE INDEX idx_coupon_usage_order_id ON coupon_usage(order_id);


-- =====================================================
-- 22. ADMIN USERS & ROLES
-- =====================================================
CREATE TABLE admin_users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    role            VARCHAR(50) DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'manager', 'editor', 'viewer')),
    permissions     JSONB DEFAULT '{}',
    is_active       BOOLEAN DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_admin_users_email ON admin_users(email);
CREATE INDEX idx_admin_users_role ON admin_users(role);
CREATE INDEX idx_admin_users_active ON admin_users(is_active) WHERE is_active = TRUE;

CREATE TRIGGER update_admin_users_updated_at
BEFORE UPDATE ON admin_users FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 23. SYSTEM SETTINGS
-- =====================================================
CREATE TABLE system_settings (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key             VARCHAR(100) UNIQUE NOT NULL,
    value           JSONB NOT NULL,
    description     TEXT,
    type            VARCHAR(50) DEFAULT 'json' CHECK (type IN ('string', 'number', 'boolean', 'json', 'array')),
    is_public       BOOLEAN DEFAULT FALSE,
    group_name      VARCHAR(100) DEFAULT 'general',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_system_settings_key ON system_settings(key);
CREATE INDEX idx_system_settings_group ON system_settings(group_name);
CREATE INDEX idx_system_settings_public ON system_settings(is_public) WHERE is_public = TRUE;

CREATE TRIGGER update_system_settings_updated_at
BEFORE UPDATE ON system_settings FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- =====================================================
-- 24. NOTIFICATIONS
-- =====================================================
CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
    admin_user_id   UUID REFERENCES admin_users(id) ON DELETE CASCADE,
    type            VARCHAR(50) NOT NULL,
    title           VARCHAR(255) NOT NULL,
    message         TEXT NOT NULL,
    data            JSONB DEFAULT '{}',
    is_read         BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    read_at         TIMESTAMPTZ,
    CHECK ((user_id IS NOT NULL) OR (admin_user_id IS NOT NULL))
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_admin_user_id ON notifications(admin_user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_unread ON notifications(is_read) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_created_at ON notifications(created_at);


-- =====================================================
-- 25. AUDIT LOG
-- =====================================================
CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    admin_user_id   UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    action          VARCHAR(100) NOT NULL,
    resource_type   VARCHAR(100) NOT NULL,
    resource_id     UUID,
    old_data        JSONB,
    new_data        JSONB,
    ip_address      INET,
    user_agent      TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_admin_user_id ON audit_logs(admin_user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
