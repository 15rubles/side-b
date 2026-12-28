ALTER TABLE users ADD CONSTRAINT unique_username UNIQUE(username);
ALTER TABLE products ADD CONSTRAINT stock_nonnegative CHECK (stock >= 0);
ALTER TABLE shopping_cart ADD CONSTRAINT quantity_positive CHECK (quantity > 0);
