# Shopify Bulk Upload

This project uploads a batch of products to Shopify using the Shopify Admin GraphQL API.

## What it does

The script reads product data from products.json and processes each product in order:

1. Creates a new product in Shopify.
2. Updates the product variant price.
3. Creates a staged image upload.
4. Uploads the image file.
5. Attaches the uploaded image to the product.
6. Publishes the product.

## Project files

- index.js: main entry point that loads products and runs the upload flow.
- shopify.js: contains the Shopify GraphQL requests for product creation, price updates, media attachment, and publishing.
- uploader.js: uploads the image file to Shopify using the staged upload target.
- graphql.js: stores the GraphQL mutation strings.
- products.json: list of products to upload.
- .env: environment variables for Shopify credentials and configuration.

## Setup

1. Install dependencies:

   npm install

2. Create a .env file with your Shopify settings:

   STORE_URL=your-store-name.myshopify.com
   API_VERSION=2024-10
   ADMIN_TOKEN=your_admin_token
   PUBLICATION_ID=your_publication_id

3. Make sure your image files exist and are referenced correctly in products.json.

## Product data format

Each item in products.json should include fields like:

```json
{
  "title": "Example Product",
  "description": "Product description",
  "vendor": "Your Brand",
  "productType": "Example Type",
  "price": 29.99,
  "image": "./images/example.jpg"
}
```

## Run the upload

Start the process with:

npm start

## Notes

- The script uses the Shopify GraphQL API, so the store must support the configured API version.
- Keep your secrets in the .env file and do not commit them to version control.
- The script will stop on errors for an individual product and print the error message.
