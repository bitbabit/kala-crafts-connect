-- =====================================================
-- SEED DATA FOR KALA CRAFTS
-- =====================================================

-- =====================================================
-- 1. SYSTEM SETTINGS
-- =====================================================
INSERT INTO system_settings (key, value, description, type, is_public, group_name) VALUES
('site_name', '"Kala Crafts Connect"', 'Website name', 'string', true, 'general'),
('site_description', '"Discover handcrafted ethnic wear and jewelry from India''s finest artisans"', 'Website description', 'string', true, 'general'),
('default_currency', '"INR"', 'Default currency code', 'string', true, 'general'),
('default_language', '"en"', 'Default language code', 'string', true, 'general'),
('supported_languages', '["en", "hi", "mr", "gu"]', 'Supported language codes', 'array', true, 'general'),
('shipping_free_threshold', '50000', 'Free shipping threshold amount', 'number', true, 'shipping'),
('tax_rate', '18.0', 'Default tax rate percentage', 'number', false, 'tax'),
('vendor_commission_rate', '10.0', 'Default vendor commission rate', 'number', false, 'vendor'),
('order_auto_confirm_hours', '24', 'Hours after which orders auto-confirm', 'number', false, 'orders'),
('review_auto_approve', 'false', 'Auto-approve customer reviews', 'boolean', false, 'reviews'),
('max_cart_items', '50', 'Maximum items allowed in cart', 'number', true, 'cart'),
('session_timeout_hours', '24', 'User session timeout in hours', 'number', false, 'security')
ON CONFLICT (key) DO NOTHING;


-- =====================================================
-- 2. DEFAULT ADMIN USER
-- =====================================================
INSERT INTO admin_users (email, password_hash, first_name, last_name, role, permissions) VALUES
('admin@kalacrafts.com', '$2a$10$wQkOo.HjHJ8J8OBJjQJjfOxGBIqCqAGYxHxs4l5h4k1e3xGQsH3GK', 'Admin', 'User', 'super_admin', 
'{"users": ["create", "read", "update", "delete"], "products": ["create", "read", "update", "delete"], "orders": ["create", "read", "update", "delete"], "vendors": ["create", "read", "update", "delete"], "system": ["create", "read", "update", "delete"]}')
ON CONFLICT (email) DO NOTHING;


-- =====================================================
-- 3. CATEGORY TREES
-- =====================================================
INSERT INTO category_trees (code, name, description, type) VALUES
('main', '{"en": "Main Navigation", "hi": "मुख्य नेवीगेशन"}', '{"en": "Primary website navigation categories"}', 'navigation'),
('seo', '{"en": "SEO Categories", "hi": "SEO श्रेणियां"}', '{"en": "Categories for SEO and search optimization"}', 'seo')
ON CONFLICT (code) DO NOTHING;


-- =====================================================
-- 4. MAIN CATEGORIES
-- =====================================================
WITH main_tree AS (SELECT id FROM category_trees WHERE code = 'main')
INSERT INTO categories (tree_id, code, name, slug, description, path, level, sort_order) VALUES
((SELECT id FROM main_tree), 'women', '{"en": "Women", "hi": "महिला"}', '{"en": "women", "hi": "mahila"}', '{"en": "Ethnic wear for women"}', 'women', 0, 1),
((SELECT id FROM main_tree), 'men', '{"en": "Men", "hi": "पुरुष"}', '{"en": "men", "hi": "purush"}', '{"en": "Traditional wear for men"}', 'men', 0, 2),
((SELECT id FROM main_tree), 'jewelry', '{"en": "Jewelry", "hi": "आभूषण"}', '{"en": "jewelry", "hi": "abhooshan"}', '{"en": "Handcrafted jewelry and accessories"}', 'jewelry', 0, 3),
((SELECT id FROM main_tree), 'accessories', '{"en": "Accessories", "hi": "सहायक उपकरण"}', '{"en": "accessories", "hi": "sahayak-upkaran"}', '{"en": "Traditional accessories and add-ons"}', 'accessories', 0, 4)
ON CONFLICT (tree_id, code) DO NOTHING;


-- =====================================================
-- 5. SUB-CATEGORIES
-- =====================================================
WITH main_tree AS (SELECT id FROM category_trees WHERE code = 'main'),
     women_cat AS (SELECT id FROM categories WHERE code = 'women'),
     men_cat AS (SELECT id FROM categories WHERE code = 'men'),
     jewelry_cat AS (SELECT id FROM categories WHERE code = 'jewelry')
INSERT INTO categories (tree_id, parent_id, code, name, slug, description, path, level, sort_order) VALUES
-- Women subcategories
((SELECT id FROM main_tree), (SELECT id FROM women_cat), 'sarees', '{"en": "Sarees", "hi": "साड़ी"}', '{"en": "sarees", "hi": "saree"}', '{"en": "Traditional Indian sarees"}', 'women.sarees', 1, 1),
((SELECT id FROM main_tree), (SELECT id FROM women_cat), 'lehengas', '{"en": "Lehengas", "hi": "लहंगा"}', '{"en": "lehengas", "hi": "lehenga"}', '{"en": "Designer lehengas and chaniya cholis"}', 'women.lehengas', 1, 2),
((SELECT id FROM main_tree), (SELECT id FROM women_cat), 'suits', '{"en": "Suits & Sets", "hi": "सूट"}', '{"en": "suits-sets", "hi": "suit"}', '{"en": "Salwar suits and kurta sets"}', 'women.suits', 1, 3),
((SELECT id FROM main_tree), (SELECT id FROM women_cat), 'kurtis', '{"en": "Kurtis", "hi": "कुर्ती"}', '{"en": "kurtis", "hi": "kurti"}', '{"en": "Casual and formal kurtis"}', 'women.kurtis', 1, 4),

-- Men subcategories
((SELECT id FROM main_tree), (SELECT id FROM men_cat), 'sherwanis', '{"en": "Sherwanis", "hi": "शेरवानी"}', '{"en": "sherwanis", "hi": "sherwani"}', '{"en": "Traditional sherwanis"}', 'men.sherwanis', 1, 1),
((SELECT id FROM main_tree), (SELECT id FROM men_cat), 'kurtas', '{"en": "Kurtas", "hi": "कुर्ता"}', '{"en": "kurtas", "hi": "kurta"}', '{"en": "Kurtas and kurta sets"}', 'men.kurtas', 1, 2),
((SELECT id FROM main_tree), (SELECT id FROM men_cat), 'nehru_jackets', '{"en": "Nehru Jackets", "hi": "नेहरू जैकेट"}', '{"en": "nehru-jackets", "hi": "nehru-jacket"}', '{"en": "Traditional Nehru jackets"}', 'men.nehru_jackets', 1, 3),

-- Jewelry subcategories
((SELECT id FROM main_tree), (SELECT id FROM jewelry_cat), 'necklaces', '{"en": "Necklaces", "hi": "हार"}', '{"en": "necklaces", "hi": "haar"}', '{"en": "Traditional necklaces"}', 'jewelry.necklaces', 1, 1),
((SELECT id FROM main_tree), (SELECT id FROM jewelry_cat), 'earrings', '{"en": "Earrings", "hi": "कान की बाली"}', '{"en": "earrings", "hi": "kaan-ki-bali"}', '{"en": "Traditional earrings"}', 'jewelry.earrings', 1, 2),
((SELECT id FROM main_tree), (SELECT id FROM jewelry_cat), 'bangles', '{"en": "Bangles", "hi": "चूड़ी"}', '{"en": "bangles", "hi": "choodi"}', '{"en": "Traditional bangles and kadas"}', 'jewelry.bangles', 1, 3)
ON CONFLICT (tree_id, code) DO NOTHING;


-- =====================================================
-- 6. ATTRIBUTE GROUPS
-- =====================================================
INSERT INTO attribute_groups (code, name, description, sort_order) VALUES
('product_info', '{"en": "Product Information", "hi": "उत्पाद की जानकारी"}', '{"en": "Basic product details"}', 1),
('physical', '{"en": "Physical Properties", "hi": "भौतिक गुण"}', '{"en": "Size, weight, dimensions"}', 2),
('material', '{"en": "Material & Craft", "hi": "सामग्री और शिल्प"}', '{"en": "Fabric, material, and craftsmanship details"}', 3),
('design', '{"en": "Design Details", "hi": "डिज़ाइन विवरण"}', '{"en": "Colors, patterns, and design elements"}', 4),
('care', '{"en": "Care Instructions", "hi": "देखभाल के निर्देश"}', '{"en": "Washing and maintenance instructions"}', 5),
('vendor_info', '{"en": "Vendor Information", "hi": "विक्रेता की जानकारी"}', '{"en": "Vendor and artisan details"}', 6)
ON CONFLICT (code) DO NOTHING;


-- =====================================================
-- 7. CORE ATTRIBUTES
-- =====================================================
INSERT INTO attributes (group_id, type_id, code, name, description, is_filterable, is_sortable, is_searchable, is_visible_storefront, sort_order) VALUES
-- Product Info Group
((SELECT id FROM attribute_groups WHERE code = 'product_info'), (SELECT id FROM attribute_types WHERE code = 'text'), 'brand', '{"en": "Brand", "hi": "ब्रांड"}', '{"en": "Product brand or label"}', true, true, true, true, 1),
((SELECT id FROM attribute_groups WHERE code = 'product_info'), (SELECT id FROM attribute_types WHERE code = 'select'), 'product_type', '{"en": "Product Type", "hi": "उत्पाद प्रकार"}', '{"en": "Type of ethnic wear"}', true, false, true, true, 2),
((SELECT id FROM attribute_groups WHERE code = 'product_info'), (SELECT id FROM attribute_types WHERE code = 'boolean'), 'is_customizable', '{"en": "Customizable", "hi": "अनुकूलन योग्य"}', '{"en": "Can this product be customized"}', true, false, false, true, 3),

-- Physical Group
((SELECT id FROM attribute_groups WHERE code = 'physical'), (SELECT id FROM attribute_types WHERE code = 'select'), 'size', '{"en": "Size", "hi": "आकार"}', '{"en": "Garment size"}', true, false, false, true, 1),
((SELECT id FROM attribute_groups WHERE code = 'physical'), (SELECT id FROM attribute_types WHERE code = 'decimal'), 'weight', '{"en": "Weight (kg)", "hi": "वजन (किग्रा)"}', '{"en": "Product weight in kilograms"}', false, true, false, true, 2),

-- Material Group
((SELECT id FROM attribute_groups WHERE code = 'material'), (SELECT id FROM attribute_types WHERE code = 'select'), 'fabric', '{"en": "Fabric", "hi": "कपड़ा"}', '{"en": "Primary fabric material"}', true, false, true, true, 1),
((SELECT id FROM attribute_groups WHERE code = 'material'), (SELECT id FROM attribute_types WHERE code = 'text'), 'craft_technique', '{"en": "Craft Technique", "hi": "शिल्प तकनीक"}', '{"en": "Traditional craft technique used"}', true, false, true, true, 2),
((SELECT id FROM attribute_groups WHERE code = 'material'), (SELECT id FROM attribute_types WHERE code = 'text'), 'origin_state', '{"en": "Origin State", "hi": "मूल राज्य"}', '{"en": "State where the craft originates"}', true, false, true, true, 3),

-- Design Group
((SELECT id FROM attribute_groups WHERE code = 'design'), (SELECT id FROM attribute_types WHERE code = 'select'), 'color', '{"en": "Primary Color", "hi": "मुख्य रंग"}', '{"en": "Primary color of the garment"}', true, false, false, true, 1),
((SELECT id FROM attribute_groups WHERE code = 'design'), (SELECT id FROM attribute_types WHERE code = 'multiselect'), 'occasion', '{"en": "Occasion", "hi": "अवसर"}', '{"en": "Suitable occasions for wearing"}', true, false, true, true, 2),
((SELECT id FROM attribute_groups WHERE code = 'design'), (SELECT id FROM attribute_types WHERE code = 'text'), 'pattern', '{"en": "Pattern", "hi": "पैटर्न"}', '{"en": "Design pattern or motif"}', true, false, true, true, 3),

-- Care Group
((SELECT id FROM attribute_groups WHERE code = 'care'), (SELECT id FROM attribute_types WHERE code = 'select'), 'care_type', '{"en": "Care Type", "hi": "देखभाल प्रकार"}', '{"en": "Washing and care instructions"}', false, false, false, true, 1)
ON CONFLICT (code) DO NOTHING;


-- =====================================================
-- 8. ATTRIBUTE OPTIONS
-- =====================================================

-- Product Type Options
INSERT INTO attribute_options (attribute_id, code, name, sort_order) 
SELECT a.id, v.code, v.name, v.sort_order FROM (VALUES
    ('saree', '{"en": "Saree", "hi": "साड़ी"}', 1),
    ('lehenga', '{"en": "Lehenga", "hi": "लहंगा"}', 2),
    ('suit', '{"en": "Suit", "hi": "सूट"}', 3),
    ('kurti', '{"en": "Kurti", "hi": "कुर्ती"}', 4),
    ('sherwani', '{"en": "Sherwani", "hi": "शेरवानी"}', 5),
    ('kurta', '{"en": "Kurta", "hi": "कुर्ता"}', 6),
    ('dupatta', '{"en": "Dupatta", "hi": "दुपट्टा"}', 7)
) AS v(code, name, sort_order)
JOIN attributes a ON a.code = 'product_type'
ON CONFLICT (attribute_id, code) DO NOTHING;

-- Size Options
INSERT INTO attribute_options (attribute_id, code, name, sort_order)
SELECT a.id, v.code, v.name, v.sort_order FROM (VALUES
    ('xs', '{"en": "XS", "hi": "XS"}', 1),
    ('s', '{"en": "S", "hi": "S"}', 2),
    ('m', '{"en": "M", "hi": "M"}', 3),
    ('l', '{"en": "L", "hi": "L"}', 4),
    ('xl', '{"en": "XL", "hi": "XL"}', 5),
    ('xxl', '{"en": "XXL", "hi": "XXL"}', 6),
    ('xxxl', '{"en": "XXXL", "hi": "XXXL"}', 7),
    ('free_size', '{"en": "Free Size", "hi": "फ्री साइज़"}', 8),
    ('custom', '{"en": "Custom", "hi": "कस्टम"}', 9)
) AS v(code, name, sort_order)
JOIN attributes a ON a.code = 'size'
ON CONFLICT (attribute_id, code) DO NOTHING;

-- Fabric Options
INSERT INTO attribute_options (attribute_id, code, name, sort_order)
SELECT a.id, v.code, v.name, v.sort_order FROM (VALUES
    ('silk', '{"en": "Silk", "hi": "रेशम"}', 1),
    ('cotton', '{"en": "Cotton", "hi": "कपास"}', 2),
    ('chiffon', '{"en": "Chiffon", "hi": "शिफॉन"}', 3),
    ('georgette', '{"en": "Georgette", "hi": "जॉर्जेट"}', 4),
    ('crepe', '{"en": "Crepe", "hi": "क्रेप"}', 5),
    ('net', '{"en": "Net", "hi": "जाल"}', 6),
    ('velvet', '{"en": "Velvet", "hi": "मखमल"}', 7),
    ('brocade', '{"en": "Brocade", "hi": "ब्रोकेड"}', 8),
    ('linen', '{"en": "Linen", "hi": "लिनन"}', 9),
    ('khadi', '{"en": "Khadi", "hi": "खादी"}', 10)
) AS v(code, name, sort_order)
JOIN attributes a ON a.code = 'fabric'
ON CONFLICT (attribute_id, code) DO NOTHING;

-- Color Options
INSERT INTO attribute_options (attribute_id, code, name, hex_color, sort_order)
SELECT a.id, v.code, v.name, v.hex_color, v.sort_order FROM (VALUES
    ('red', '{"en": "Red", "hi": "लाल"}', '#FF0000', 1),
    ('blue', '{"en": "Blue", "hi": "नीला"}', '#0000FF', 2),
    ('green', '{"en": "Green", "hi": "हरा"}', '#00FF00', 3),
    ('yellow', '{"en": "Yellow", "hi": "पीला"}', '#FFFF00', 4),
    ('pink', '{"en": "Pink", "hi": "गुलाबी"}', '#FFC0CB', 5),
    ('purple', '{"en": "Purple", "hi": "बैंगनी"}', '#800080', 6),
    ('orange', '{"en": "Orange", "hi": "नारंगी"}', '#FFA500', 7),
    ('black', '{"en": "Black", "hi": "काला"}', '#000000', 8),
    ('white', '{"en": "White", "hi": "सफेद"}', '#FFFFFF', 9),
    ('gold', '{"en": "Gold", "hi": "सुनहरा"}', '#FFD700', 10),
    ('silver', '{"en": "Silver", "hi": "चांदी"}', '#C0C0C0', 11),
    ('maroon', '{"en": "Maroon", "hi": "मैरून"}', '#800000', 12)
) AS v(code, name, hex_color, sort_order)
JOIN attributes a ON a.code = 'color'
ON CONFLICT (attribute_id, code) DO NOTHING;

-- Occasion Options
INSERT INTO attribute_options (attribute_id, code, name, sort_order)
SELECT a.id, v.code, v.name, v.sort_order FROM (VALUES
    ('wedding', '{"en": "Wedding", "hi": "शादी"}', 1),
    ('festival', '{"en": "Festival", "hi": "त्योहार"}', 2),
    ('party', '{"en": "Party", "hi": "पार्टी"}', 3),
    ('casual', '{"en": "Casual", "hi": "आकस्मिक"}', 4),
    ('formal', '{"en": "Formal", "hi": "औपचारिक"}', 5),
    ('daily_wear', '{"en": "Daily Wear", "hi": "दैनिक पहनावा"}', 6),
    ('traditional', '{"en": "Traditional", "hi": "पारंपरिक"}', 7),
    ('religious', '{"en": "Religious", "hi": "धार्मिक"}', 8)
) AS v(code, name, sort_order)
JOIN attributes a ON a.code = 'occasion'
ON CONFLICT (attribute_id, code) DO NOTHING;

-- Care Type Options
INSERT INTO attribute_options (attribute_id, code, name, sort_order)
SELECT a.id, v.code, v.name, v.sort_order FROM (VALUES
    ('dry_clean_only', '{"en": "Dry Clean Only", "hi": "केवल ड्राई क्लीन"}', 1),
    ('hand_wash', '{"en": "Hand Wash", "hi": "हाथ से धोएं"}', 2),
    ('machine_wash_cold', '{"en": "Machine Wash Cold", "hi": "मशीन से ठंडे पानी में धोएं"}', 3),
    ('gentle_cycle', '{"en": "Gentle Cycle", "hi": "सौम्य चक्र"}', 4)
) AS v(code, name, sort_order)
JOIN attributes a ON a.code = 'care_type'
ON CONFLICT (attribute_id, code) DO NOTHING;


-- =====================================================
-- 9. SAMPLE VENDORS
-- =====================================================
INSERT INTO vendors (business_name, business_type, description, contact_email, contact_phone, status, verification_level, specialties, commission_rate) VALUES
('Jaipur Craft House', 'company', '{"en": "Traditional Rajasthani crafts and ethnic wear", "hi": "पारंपरिक राजस्थानी शिल्प और जातीय परिधान"}', 'contact@jaipurcrafthouse.com', '+91-98765-43210', 'approved', 'verified', ARRAY['block_print', 'mirror_work', 'lehengas'], 8.5),
('Delhi Couture', 'company', '{"en": "Premium designer ethnic wear", "hi": "प्रीमियम डिज़ाइनर जातीय परिधान"}', 'orders@delhicouture.in', '+91-98765-43211', 'approved', 'premium', ARRAY['sherwanis', 'suits', 'custom_tailoring'], 7.0),
('Varanasi Weavers', 'company', '{"en": "Authentic Banarasi silk sarees", "hi": "प्रामाणिक बनारसी रेशम साड़ी"}', 'info@varanasiweaver.com', '+91-98765-43212', 'approved', 'verified', ARRAY['banarasi_silk', 'handloom', 'sarees'], 9.0),
('Heritage Jewels', 'company', '{"en": "Traditional Indian jewelry", "hi": "पारंपरिक भारतीय आभूषण"}', 'sales@heritagejewels.co.in', '+91-98765-43213', 'approved', 'verified', ARRAY['kundan', 'pearl', 'gold_plated'], 10.0),
('Mumbai Designers', 'company', '{"en": "Contemporary ethnic fashion", "hi": "समकालीन जातीय फैशन"}', 'hello@mumbaidesigners.com', '+91-98765-43214', 'approved', 'verified', ARRAY['lehengas', 'designer_wear', 'zari_work'], 8.0)
ON CONFLICT (contact_email) DO NOTHING;


-- =====================================================
-- 10. SAMPLE COUPONS
-- =====================================================
INSERT INTO coupons (code, name, description, type, value, minimum_order, usage_limit, valid_from, valid_until) VALUES
('WELCOME10', 'Welcome Discount', 'Get 10% off on your first order', 'percentage', 10.00, 2000.00, 1000, '2024-01-01 00:00:00+00', '2024-12-31 23:59:59+00'),
('FESTIVE25', 'Festival Sale', 'Celebrate festivals with 25% off', 'percentage', 25.00, 5000.00, 500, '2024-01-01 00:00:00+00', '2024-12-31 23:59:59+00'),
('FREESHIP', 'Free Shipping', 'Free shipping on all orders', 'free_shipping', 0.00, 1000.00, 2000, '2024-01-01 00:00:00+00', '2024-12-31 23:59:59+00'),
('CUSTOM500', 'Custom Order Discount', 'Flat ₹500 off on custom orders', 'fixed', 500.00, 10000.00, 100, '2024-01-01 00:00:00+00', '2024-12-31 23:59:59+00')
ON CONFLICT (code) DO NOTHING;
