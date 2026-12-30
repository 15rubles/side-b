UPDATE products
SET featured = 1
WHERE category_id = 1
  AND image_url IN ('husky-partizan-vinyl.jpg', '1klas-sukiny-deti-vinyl.jpg');
