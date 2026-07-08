# Shopify Bulk Upload

This project uploads a batch of products to Shopify using the Shopify Admin GraphQL API. It supports creating product variants, tracking inventory, and publishing multi-language translations (English/Arabic).

## What it does

The script reads product data from `products.json` and processes each product in order:

1. Creates a new product in Shopify with base English details.
2. Creates product variants based on provided options (colors and sizes).
3. Updates the price and SKU for each variant.
4. **Enables inventory tracking** for all variants.
5. **Sets the available inventory quantity** (defaulting to 50) for each variant at your specified location.
6. **Registers Arabic translations** for the product's title, description, vendor, and product type.
7. Creates a staged image upload, uploads the local image file, and attaches it to the product.
8. Publishes the product to your storefront.

## Project files

- `index.js`: main entry point that loads products and runs the upload flow.
- `shopify.js`: contains the Shopify GraphQL requests for product creation, variants, inventory, translations, media attachment, and publishing.
- `uploader.js`: uploads the image file to Shopify using the staged upload target.
- `graphql.js`: stores the GraphQL mutation strings.
- `products.json`: list of products to upload in localized format.
- `.env`: environment variables for Shopify credentials and configuration.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file with your Shopify settings:

   ```env
   STORE_URL=your-store-name.myshopify.com
   API_VERSION=2024-10
   ADMIN_TOKEN=your_admin_token
   PUBLICATION_ID=your_publication_id
   LOCATION_ID=your_location_id
   ```

3. Make sure your image files exist in the `images/` folder and are referenced correctly in `products.json`.

## Product data format

Each item in `products.json` should include bilingual fields (`en`/`ar`) and a variants array:

```json
{
  "title": {
    "en": "Classic Cotton T-Shirt",
    "ar": "تيشيرت قطني كلاسيكي"
  },
  "description": {
    "en": "A comfortable 100% cotton t-shirt.",
    "ar": "تيشيرت مريح مصنوع من القطن بنسبة 100%."
  },
  "vendor": {
    "en": "Zara",
    "ar": "زارا"
  },
  "productType": {
    "en": "T-Shirts",
    "ar": "تيشيرتات"
  },
  "colors": ["Black", "White"],
  "sizes": ["S", "M", "L"],
  "variants": [
    {
      "color": "Black",
      "size": "S",
      "price": 19.99,
      "sku": "ZRA-TSH-BLK-S"
    }
  ],
  "image": "./images/tshirt.jpg"
}
```

## Run the upload

Start the process with:

```bash
npm start
```

## Notes

- The script uses the Shopify GraphQL API, so the store must support the configured API version.
- Keep your secrets in the `.env` file and do not commit them to version control.
- The script will stop on errors for an individual product and print the error message.
